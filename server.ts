import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { ENRICHED_INITIAL_QUESTIONS } from './src/data/enrichedQuestionBank.ts';
import { VERIFIED_ANNOUNCEMENTS } from './src/data/announcements.ts';
import { OFFICIAL_REGULATIONS, OFFICIAL_PORTAL_SOURCES, BANK_TARGETS } from './src/data/regulations.ts';
import { INITIAL_EXAM_PACKAGES } from './src/data/packages.ts';
import {
  computeBankCoverage,
  validateQuestion,
  validateQuestionBank,
} from './src/lib/questionValidator.ts';
import {
  DEFAULT_2024_SKD_CONFIG,
  evaluateExamSession,
} from './src/lib/scoring.ts';
import {
  attachOptionalAuth,
  checkSessionAccess,
  hasRecentAuthentication,
  requireAdmin,
  requireAuth,
  requireSchedulerAuth,
  requireSuperAdmin,
  type AuthenticatedRequest,
} from './server/security.ts';
import {
  canAccessFeature,
  canModifyTargetAccount,
  resolveEntitlement,
  type PreviewPlanMode,
} from './src/lib/entitlements.ts';
import {
  ALLOWED_OFFICIAL_SOURCES,
  retrieveOfficialSourceSnapshot,
  type SourceSnapshotRecord,
} from './server/sourceMonitor.ts';
import {
  createPersistentStore,
  type PersistentStore,
  type StoredExamSession,
} from './server/persistentStore.ts';
import {
  authorizeExamPackage,
  authorizeFeature,
  resolveRequestEntitlement,
  runProtectedScheduledJob,
  sanitizeQuestionForPublic,
  selectConfidentialExamPool,
  validatePackageCategoryCounts,
} from './server/accessControl.ts';
import { registerQuestionReportRoutes } from './server/routes/questionReports.ts';
import type {
  ContentPipelineLog,
  ExamAnswerRecord,
  ExamCategory,
  ExamResultSummary,
  ExamScoringConfig,
  OptionKey,
  PublicExamQuestion,
  Question,
  UpdateScheduleConfig,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction =
  process.env.npm_lifecycle_event !== 'dev' &&
  (process.env.NODE_ENV === 'production' ||
    process.env.npm_lifecycle_event === 'start' ||
    Boolean(process.env.K_SERVICE));

// Persistent storage handle (initialized in startServer; Firestore Admin on IAM-enabled GCP,
// explicit volatile-memory-starter-tier with isDurable=false on Starter Tier projects)
let store: PersistentStore;

type ServerExamSession = StoredExamSession;
let activeScoringConfig: ExamScoringConfig = structuredClone(DEFAULT_2024_SKD_CONFIG);

// Active bank cache synchronized with persistent store via catalog_meta version check
let publishedQuestionBank: Question[] = [...ENRICHED_INITIAL_QUESTIONS];
let publishedBankVersion = new Date().toISOString();
let lastCatalogCheckMs = 0;
const CATALOG_META_CHECK_TTL_MS = 5_000;
let lastSourceSnapshots: SourceSnapshotRecord[] = [];

async function syncCatalogIfStale(force: boolean = false): Promise<void> {
  if (!store) return;
  const now = Date.now();
  if (!force && now - lastCatalogCheckMs < CATALOG_META_CHECK_TTL_MS) return;
  lastCatalogCheckMs = now;
  const meta = await store.getCatalogMeta();
  if (meta && meta.catalogVersion && meta.catalogVersion !== publishedBankVersion) {
    const fresh = await store.getPublishedBank();
    if (fresh && fresh.questions.length > 0) {
      publishedQuestionBank = fresh.questions;
      publishedBankVersion = fresh.version;
    }
  }
}

// Owner-configurable AI cost governance & safety controls
const aiGovernanceConfig = {
  ownerModel: 'gemini-helium',
  ownerDailyLimit: 200,
  globalDailyBudgetUsd: 5.0,
  maxOutputTokens: 1024,
  maxConcurrentRequests: 4,
  cachingEnabled: true,
  emergencyDisabled: false,
  updatedBy: 'Sistem',
  updatedAt: new Date().toISOString(),
};
let activeAiRequests = 0;
const aiInFlight = new Map<string, Promise<string>>();

function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

function estimateCostUsd(inputTokens: number, outputTokens: number): number {
  return Number(((inputTokens * 0.15 + outputTokens * 0.6) / 1_000_000).toFixed(6));
}

const todayKeyServer = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const schedulerSecretConfigured = () => Boolean(process.env.SCHEDULER_SECRET);
const cloudSchedulerActive = () =>
  Boolean(process.env.CLOUD_SCHEDULER_ACTIVE === 'true' && process.env.SCHEDULER_SECRET);

let pipelineSchedule: UpdateScheduleConfig = {
  dailyOfficialCheck: true,
  weeklyQuestionGeneration: true,
  weeklyContentReview: true,
  monthlyTryoutPrep: true,
  regulatoryCurriculumUpdate: true,
  maxAiGenerationsPerDay: 20,
  maxRetries: 2,
  cloudSchedulerConfigured: cloudSchedulerActive(),
  lastSuccessfulSyncAt: null,
  nextScheduledSyncLabel: cloudSchedulerActive()
    ? 'Cloud Scheduler aktif — menunggu jadwal eksekusi berikutnya'
    : schedulerSecretConfigured()
      ? 'SCHEDULER_SECRET tersedia, tetapi Cloud Scheduler belum terkonfirmasi aktif (atur CLOUD_SCHEDULER_ACTIVE=true setelah membuat job)'
      : 'Menunggu konfigurasi SCHEDULER_SECRET & job Cloud Scheduler',
  aiGenerationsToday: 0,
  aiGenerationsDateKey: todayKeyServer(),
};

async function recordPipelineLog(entry: Omit<ContentPipelineLog, 'id' | 'timestamp'>) {
  await store.appendPipelineLog({
    id: `plog-${Date.now()}-${crypto.randomInt(100, 999)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  });
}

// Simple per-client rate limiting for AI Tutor endpoint
const aiRateBuckets = new Map<string, { count: number; resetAtMs: number }>();
const AI_RATE_LIMIT_MAX = 20;
const AI_RATE_WINDOW_MS = 60 * 1000;

function checkAiRateLimit(key: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const bucket = aiRateBuckets.get(key);
  if (!bucket || now > bucket.resetAtMs) {
    aiRateBuckets.set(key, { count: 1, resetAtMs: now + AI_RATE_WINDOW_MS });
    return { allowed: true, remaining: AI_RATE_LIMIT_MAX - 1 };
  }
  if (bucket.count >= AI_RATE_LIMIT_MAX) {
    return { allowed: false, remaining: 0 };
  }
  bucket.count += 1;
  return { allowed: true, remaining: AI_RATE_LIMIT_MAX - bucket.count };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const stripQuestionSecrets = sanitizeQuestionForPublic;


function buildQuestionSetForPackage(
  counts: Record<ExamCategory, number>,
  randomizeQuestions: boolean,
  customQuestions?: Question[],
  preferredPackageId?: string
): Question[] {
  const basePool =
    customQuestions && customQuestions.length > 0 ? customQuestions : publishedQuestionBank;
  const pool = selectConfidentialExamPool(basePool, preferredPackageId);
  const selected: Question[] = [];

  (['TWK', 'TIU', 'TKP'] as ExamCategory[]).forEach((cat) => {
    const needed = Math.max(0, counts[cat] || 0);
    if (needed === 0) return;
    const catPool = pool.filter((q) => q.category === cat);
    if (catPool.length === 0) return;
    const ordered = [...catPool];
    if (randomizeQuestions) {
      for (let i = ordered.length - 1; i > 0; i -= 1) {
        const j = crypto.randomInt(0, i + 1);
        [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
      }
    }
    // Never duplicate questions to fill examination packages
    const limitCount = Math.min(needed, ordered.length);
    for (let i = 0; i < limitCount; i += 1) {
      selected.push(ordered[i]);
    }
  });

  return selected;
}

const configUpdateSchema = z.object({
  year: z.number().int().min(2020).max(2040),
  label: z.string().min(2).max(120),
  applicantCategory: z.enum([
    'Umum',
    'Cumlaude / Diaspora',
    'Disabilitas / Putra-Putri Papua',
  ]),
  durationMinutes: z.number().int().min(5).max(300),
  categories: z.object({
    TWK: z.object({
      questionCount: z.number().int().min(0).max(100),
      correctPoints: z.number().int().min(1).max(20),
      wrongPoints: z.number().int().min(-5).max(5),
      unansweredPoints: z.number().int().min(-5).max(5),
      passingThreshold: z.number().int().min(0).max(500),
    }),
    TIU: z.object({
      questionCount: z.number().int().min(0).max(100),
      correctPoints: z.number().int().min(1).max(20),
      wrongPoints: z.number().int().min(-5).max(5),
      unansweredPoints: z.number().int().min(-5).max(5),
      passingThreshold: z.number().int().min(0).max(500),
    }),
    TKP: z.object({
      questionCount: z.number().int().min(0).max(100),
      correctPoints: z.number().int().min(1).max(20),
      wrongPoints: z.number().int().min(-5).max(5),
      unansweredPoints: z.number().int().min(-5).max(5),
      passingThreshold: z.number().int().min(0).max(500),
    }),
  }),
  updatedBy: z.string().min(1).max(80).optional(),
});

const startExamSchema = z.object({
  packageId: z.string().min(1).max(120),
  userId: z.string().min(1).max(128).optional(),
});

const saveAnswerSchema = z.object({
  sessionId: z.string().min(1).max(128),
  questionId: z.string().min(1).max(128),
  selectedKey: z.enum(['A', 'B', 'C', 'D', 'E']).nullable(),
  uncertain: z.boolean().default(false),
  timeSpentSeconds: z.number().min(0).max(18000).default(0),
  currentIndex: z.number().int().min(0).max(300).optional(),
  clientSeq: z.number().int().min(0).max(1_000_000).optional(),
  savedAtMs: z.number().int().min(0).optional(),
});

const submitExamSchema = z.object({
  sessionId: z.string().min(1).max(128),
});

const aiTutorSchema = z.object({
  message: z.string().min(2).max(2000),
  actionType: z
    .enum([
      'chat',
      'simpler',
      'shortcut',
      'why_wrong',
      'another_example',
      'similar_question',
      'from_basics',
      'study_plan',
    ])
    .default('chat'),
  questionId: z.string().max(120).optional(),
  selectedKey: z.enum(['A', 'B', 'C', 'D', 'E']).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(2500),
      })
    )
    .max(12)
    .optional(),
});

async function startServer() {
  store = await createPersistentStore();
  const persistedBank = await store.getPublishedBank();
  if (persistedBank && persistedBank.questions.length > 0) {
    publishedQuestionBank = persistedBank.questions;
    publishedBankVersion = persistedBank.version;
  } else {
    await store.savePublishedBank(publishedQuestionBank, publishedBankVersion, 'Sistem');
  }
  const persistedConfig = await store.getScoringConfig();
  if (persistedConfig) activeScoringConfig = persistedConfig;
  const persistedSchedule = await store.getPipelineSchedule();
  if (persistedSchedule) {
    pipelineSchedule = {
      ...persistedSchedule,
      cloudSchedulerConfigured: cloudSchedulerActive(),
    };
  } else {
    await store.savePipelineSchedule(pipelineSchedule);
  }
  const persistedSnapshots = await store.getSourceSnapshots();
  if (persistedSnapshots.length > 0) lastSourceSnapshots = persistedSnapshots;
  const existingLogs = await store.listPipelineLogs(5);
  if (existingLogs.length === 0) {
    await recordPipelineLog({
      jobType: 'validation',
      status: 'success',
      summary: `Bank awal dimuat: ${publishedQuestionBank.length} soal tervalidasi (SKD 2024 & SKD 2026–2027).`,
      actor: 'Sistem',
    });
  }

  const app = express();
  app.set('trust proxy', true);
  app.disable('x-powered-by');
  const allowedOrigins = new Set(
    (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
  app.use((req: Request, res: Response, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (isProduction) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https:; connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com; frame-src https://*.firebaseapp.com https://accounts.google.com; object-src 'none'; base-uri 'self';"
      );
    }
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, x-exam-session-token, x-idempotency-key');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  registerQuestionReportRoutes(app, {
    getStore: () => store,
    questionExists: async (questionId) => {
      await syncCatalogIfStale();
      const found = await store.getPublicQuestionById(questionId);
      return Boolean(found) || publishedQuestionBank.some((q) => q.id === questionId);
    },
    onPipelineLog: async (entry) => {
      await recordPipelineLog(entry);
    },
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    const storeStatus = store.getStatus();
    res.json({
      ok: true,
      service: 'lulusaja-api',
      persistenceMode: storeStatus.persistenceMode,
      schemaMode: storeStatus.schemaMode,
      isDurable: storeStatus.isDurable,
      storageBlocker: storeStatus.storageBlocker,
      schedulerSecretConfigured: schedulerSecretConfigured(),
      cloudSchedulerConfigured: cloudSchedulerActive(),
      lastSuccessfulSyncAt: pipelineSchedule.lastSuccessfulSyncAt,
      ownerClaimsNote:
        'Custom claims Firebase Admin memerlukan proyek dengan billing/IAM aktif; verifikasi email_verified di Firebase Auth tetap aktif hanya untuk pemilik utama.',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/bank/catalog-status', async (_req: Request, res: Response) => {
    await syncCatalogIfStale();
    const meta = await store.getCatalogMeta();
    res.json({
      schemaMode: store.getStatus().schemaMode,
      readMode: meta?.readMode || 'per-question',
      catalogVersion: meta?.catalogVersion || publishedBankVersion,
      catalogSeq: meta?.catalogSeq || 0,
      totalQuestions: meta?.totalQuestions ?? publishedQuestionBank.length,
      publishedQuestions: meta?.publishedQuestions ?? publishedQuestionBank.length,
      byCategory: meta?.byCategory || computeBankCoverage(publishedQuestionBank).byCategory,
    });
  });

  app.post('/api/account/deletion-request', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    if (user.isPrimaryOwner) {
      res.status(403).json({
        error: 'Akun pemilik utama (PLATFORM_OWNER) dilindungi dan tidak dapat dihapus melalui permintaan mandiri.',
      });
      return;
    }
    const nowIso = new Date().toISOString();
    await store.appendAuditLog({
      id: `aud-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      actorUid: user.uid,
      actorEmail: user.email,
      action: 'ACCOUNT_DELETION_REQUEST',
      detail: `Pengguna meminta penghapusan akun & data pribadi (perlu verifikasi ulang & eksekusi admin).`,
      createdAt: nowIso,
    });
    res.status(202).json({
      ok: true,
      status: 'requested',
      message:
        'Permintaan penghapusan akun Anda telah dicatat dalam log audit untuk diproses dengan verifikasi identitas. Tidak ada data yang dihapus tanpa konfirmasi akhir.',
    });
  });

  // Centralized verified identity & entitlement endpoint (never trusts client-sent role/email)
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const rawPreview = String(req.query.preview || 'NONE').toUpperCase() as PreviewPlanMode;
    const previewMode: PreviewPlanMode =
      user.isSuperAdmin && (rawPreview === 'FREE' || rawPreview === 'PREMIUM' || rawPreview === 'PRO_AI')
        ? rawPreview
        : 'NONE';

    const entitlement = resolveRequestEntitlement(user, previewMode);
    res.json({
      user: {
        uid: user.uid,
        email: user.email,
        emailVerified: user.emailVerified,
        isAdmin: user.isAdmin,
        isSuperAdmin: user.isSuperAdmin,
        isPrimaryOwner: user.isPrimaryOwner,
        accountType: user.accountType,
        signInProvider: user.signInProvider,
        customClaimActive: Boolean(user.customClaimRole || user.customClaimEntitlement),
      },
      entitlement,
    });
  });

  app.get('/api/owner/ai-controls', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
    const usage = await store.getAiUsage(todayKeyServer());
    const cachedEntries = await store.getAiCacheCount();
    res.json({
      config: aiGovernanceConfig,
      usage: {
        dateKey: usage.dateKey,
        totalCalls: usage.totalCalls,
        cacheHits: usage.cacheHits,
        dedupHits: usage.dedupHits,
        estimatedInputTokens: usage.estimatedInputTokens,
        estimatedOutputTokens: usage.estimatedOutputTokens,
        estimatedCostUsd: usage.estimatedCostUsd,
        activeConcurrentRequests: activeAiRequests,
        cachedEntries,
      },
      persistence: store.getStatus(),
      costNotice:
        'Akses aplikasi Owner Lifetime bebas biaya langganan (Rp0), namun pemanggilan API Gemini tetap menggunakan kuota/biaya infrastruktur nyata.',
    });
  });

  const aiControlsSchema = z.object({
    ownerModel: z.enum(['gemini-helium', 'gemini-2.5-flash']).optional(),
    ownerDailyLimit: z.number().int().min(1).max(2000).optional(),
    globalDailyBudgetUsd: z.number().min(0.1).max(500).optional(),
    maxOutputTokens: z.number().int().min(128).max(4096).optional(),
    maxConcurrentRequests: z.number().int().min(1).max(20).optional(),
    cachingEnabled: z.boolean().optional(),
    emergencyDisabled: z.boolean().optional(),
  });

  app.post('/api/owner/ai-controls', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const parsed = aiControlsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Konfigurasi batas AI tidak valid.' });
      return;
    }
    Object.assign(aiGovernanceConfig, parsed.data, {
      updatedBy: req.authUser?.email || 'SUPER_ADMIN',
      updatedAt: new Date().toISOString(),
    });
    recordPipelineLog({
      jobType: 'schedule_update',
      status: aiGovernanceConfig.emergencyDisabled ? 'warning' : 'success',
      summary: `Kontrol biaya AI diperbarui oleh ${aiGovernanceConfig.updatedBy} (model ${aiGovernanceConfig.ownerModel}, limit owner ${aiGovernanceConfig.ownerDailyLimit}/hari, budget $${aiGovernanceConfig.globalDailyBudgetUsd}/hari, darurat=${aiGovernanceConfig.emergencyDisabled}).`,
      actor: aiGovernanceConfig.updatedBy,
    });
    res.json({ config: aiGovernanceConfig });
  });

  const protectCheckSchema = z.object({
    targetEmail: z.string().email(),
    action: z.enum([
      'delete',
      'downgrade_role',
      'change_entitlement',
      'revoke_access',
      'promote_super_admin',
    ]),
    requestedRole: z.string().optional(),
    requestedEntitlement: z.string().optional(),
  });

  app.post('/api/owner/accounts/protect-check', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const parsed = protectCheckSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data verifikasi perlindungan akun tidak valid.' });
      return;
    }
    const verdict = canModifyTargetAccount({
      actorIsSuperAdmin: Boolean(req.authUser?.isSuperAdmin),
      actorEmail: req.authUser?.email || '',
      actorEmailVerified: Boolean(req.authUser?.emailVerified),
      ...parsed.data,
    });
    if (!verdict.allowed) {
      recordPipelineLog({
        jobType: 'validation',
        status: 'warning',
        summary: `Aksi terblokir (${parsed.data.action}) pada ${parsed.data.targetEmail} oleh ${req.authUser?.email}: ${verdict.reason}`,
        actor: req.authUser?.email || 'unknown',
      });
      res.status(403).json({ allowed: false, error: verdict.reason });
      return;
    }
    res.json({ allowed: true, reason: verdict.reason });
  });

  app.post('/api/owner/reauth-check', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const recent = hasRecentAuthentication(req.authUser?.authTimeSeconds, 600);
    if (!recent) {
      res.status(401).json({
        ok: false,
        requiresReauth: true,
        error: 'Operasi sensitif pemilik memerlukan autentikasi ulang (kurang dari 10 menit terakhir).',
      });
      return;
    }
    res.json({ ok: true, requiresReauth: false, verifiedAt: new Date().toISOString() });
  });

  app.get('/api/bank/summary', (_req: Request, res: Response) => {
    const coverage = computeBankCoverage(publishedQuestionBank);
    const validation = validateQuestionBank(publishedQuestionBank);
    res.json({
      bankVersion: publishedBankVersion,
      totalQuestions: coverage.total,
      validQuestions: validation.validCount,
      invalidQuestions: validation.invalidCount,
      warningCount: validation.warningCount,
      eligibleForFull110: coverage.total >= 110,
      byCategory: coverage.byCategory,
      byDifficulty: coverage.byDifficulty,
      byCurriculum: coverage.byCurriculum,
      hotsCount: coverage.hotsCount,
      visualCount: coverage.visualCount,
      targets: BANK_TARGETS,
      regulations: OFFICIAL_REGULATIONS.map((r) => ({
        code: r.code,
        publicationDate: r.publicationDate,
        status: r.status,
        verifiedAt: r.verifiedAt,
        url: r.url,
      })),
    });
  });

  // Public question catalog endpoint — strips confidential answer keys, scoring weights, and explanations!
  app.get('/api/questions/published', async (req: Request, res: Response) => {
    await syncCatalogIfStale();
    const rawCat = String(req.query.category || '').toUpperCase();
    const category =
      rawCat === 'TWK' || rawCat === 'TIU' || rawCat === 'TKP' ? (rawCat as ExamCategory) : undefined;
    const cursor = typeof req.query.cursor === 'string' && req.query.cursor ? req.query.cursor : undefined;
    const page = Math.max(1, Number(req.query.page || 1) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.limit || 20) || 20));

    if (cursor || !req.query.page) {
      const paged = await store.listPublicQuestionsPage({
        category,
        limit: pageSize,
        cursor,
      });
      res.json({
        bankVersion: paged.catalogVersion || publishedBankVersion,
        pool: 'public-catalog-no-keys',
        limit: pageSize,
        count: paged.items.length,
        hasMore: paged.hasMore,
        nextCursor: paged.nextCursor,
        questions: paged.items,
      });
      return;
    }

    const filtered = category
      ? publishedQuestionBank.filter((q) => q.category === category)
      : publishedQuestionBank;

    const total = filtered.length;
    const start = (page - 1) * pageSize;
    const slice = filtered.slice(start, start + pageSize);
    const publicCatalog = slice.map((q) => stripQuestionSecrets(q, false).publicQuestion);

    res.json({
      bankVersion: publishedBankVersion,
      pool: 'public-catalog-no-keys',
      page,
      limit: pageSize,
      total,
      hasMore: start + pageSize < total,
      nextCursor: null,
      count: publicCatalog.length,
      questions: publicCatalog,
    });
  });

  // Separate learning-mode practice endpoint (explicitly labeled non-confidential study pool)
  // Requests for premium pool (?pool=premium) enforce server-side subscription entitlement.
  app.get('/api/questions/learning', attachOptionalAuth, async (req: AuthenticatedRequest, res: Response) => {
    await syncCatalogIfStale();
    const category = String(req.query.category || '').toUpperCase();
    const requestedPool = String(req.query.pool || 'standard').toLowerCase();
    const page = Math.max(1, Number(req.query.page || 1) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.limit || 60) || 60));

    if (requestedPool === 'premium') {
      const authz = authorizeFeature(req.authUser, 'premium_questions');
      if (!authz.allowed) {
        res.status(authz.statusCode).json({ error: authz.reason, requiredTier: 'PREMIUM' });
        return;
      }
    }

    const basePool = selectConfidentialExamPool(publishedQuestionBank);
    const poolFiltered =
      requestedPool === 'premium'
        ? basePool.filter((q) => q.isHots || q.curriculumVersion === 'SKD_2026_2027' || q.curriculumVersion === 'PREDICTIVE_PRACTICE')
        : basePool;
    const filtered =
      category === 'TWK' || category === 'TIU' || category === 'TKP'
        ? poolFiltered.filter((q) => q.category === category)
        : poolFiltered;

    const slice = filtered.slice((page - 1) * pageSize, page * pageSize);
    res.json({
      bankVersion: publishedBankVersion,
      pool: requestedPool === 'premium' ? 'learning-mode-premium' : 'learning-mode',
      page,
      limit: pageSize,
      total: filtered.length,
      count: slice.length,
      questions: slice,
    });
  });

  // Server-side advanced analytics endpoint (PREMIUM, PRO_AI, or OWNER_LIFETIME)
  app.get('/api/analytics/advanced', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const authz = authorizeFeature(req.authUser, 'advanced_analytics');
    if (!authz.allowed) {
      res.status(authz.statusCode).json({ error: authz.reason, requiredTier: 'PREMIUM' });
      return;
    }
    const coverage = computeBankCoverage(selectConfidentialExamPool(publishedQuestionBank));
    res.json({
      ok: true,
      accessLevel: authz.entitlement.tier,
      bankCoverage: coverage,
      persistence: store.getStatus(),
      note: 'Analitik dihitung deterministik di server tanpa menggunakan AI.',
    });
  });

  // Single-question learning-mode grading endpoint (reveals explanation only after student submits an answer)
  app.post('/api/questions/check', (req: Request, res: Response) => {
    const schema = z.object({
      questionId: z.string().min(1).max(128),
      selectedKey: z.enum(['A', 'B', 'C', 'D', 'E']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Permintaan pemeriksaan jawaban tidak valid.' });
      return;
    }
    const q = publishedQuestionBank.find((item) => item.id === parsed.data.questionId);
    if (!q) {
      res.status(404).json({ error: 'Soal tidak ditemukan.' });
      return;
    }
    const opt = q.options.find((o) => o.key === parsed.data.selectedKey);
    if (!opt) {
      res.status(400).json({ error: 'Pilihan jawaban tidak valid.' });
      return;
    }
    const earnedScore = q.category === 'TKP' ? opt.score : opt.key === q.correctKey ? 5 : 0;
    const isCorrect = q.category === 'TKP' ? earnedScore >= 4 : opt.key === q.correctKey;
    res.json({
      questionId: q.id,
      selectedKey: parsed.data.selectedKey,
      earnedScore,
      isCorrect,
      correctKey: q.correctKey ?? null,
      detailedExplanation: q.detailedExplanation,
      quickTip: q.quickTip,
      underlyingConcept: q.underlyingConcept,
      optionFeedback: q.options.map((o) => ({
        key: o.key,
        score: o.score,
        explanation: o.explanation,
      })),
    });
  });

  app.get('/api/content-pipeline/status', async (_req: Request, res: Response) => {
    if (pipelineSchedule.aiGenerationsDateKey !== todayKeyServer()) {
      pipelineSchedule.aiGenerationsDateKey = todayKeyServer();
      pipelineSchedule.aiGenerationsToday = 0;
      await store.savePipelineSchedule(pipelineSchedule);
    }
    const validation = validateQuestionBank(publishedQuestionBank);
    const activeLocks = await store.listLocks();
    const logs = await store.listPipelineLogs(25);
    const jobRuns = await store.listJobRuns(20);
    const storeStatus = store.getStatus();
    res.json({
      schedule: {
        ...pipelineSchedule,
        cloudSchedulerConfigured: cloudSchedulerActive(),
      },
      schedulerSecretConfigured: schedulerSecretConfigured(),
      persistenceMode: storeStatus.persistenceMode,
      isDurable: storeStatus.isDurable,
      storageBlocker: storeStatus.storageBlocker,
      sourceCheckInProgress: activeLocks.some((l) => l.jobName === 'check-sources'),
      activeLocks,
      jobRuns,
      sourceStatuses: lastSourceSnapshots.map((s) => ({
        name: s.name,
        url: s.url,
        status: s.status,
        httpStatus: s.httpStatus,
        changeDetected: s.changeDetected,
        contentHash: s.contentHash,
        extractedTitles: s.extractedTitles,
        extractedRegulationRefs: s.extractedRegulationRefs,
        note: s.note,
        checkedAt: s.checkedAt,
      })),
      officialSources: OFFICIAL_PORTAL_SOURCES,
      announcements: VERIFIED_ANNOUNCEMENTS,
      publishedCount: publishedQuestionBank.length,
      eligibleForFull110: publishedQuestionBank.length >= 110,
      bankVersion: publishedBankVersion,
      validationSummary: {
        validCount: validation.validCount,
        invalidCount: validation.invalidCount,
        warningCount: validation.warningCount,
      },
      logs,
    });
  });

  async function runOfficialSourceCheck(actorLabel: string, idempotencyKey?: string) {
    const jobResult = await runProtectedScheduledJob({
      store,
      jobName: 'check-sources',
      actor: actorLabel,
      idempotencyKey,
      ttlMs: 60_000,
      maxRetries: pipelineSchedule.maxRetries ?? 2,
      handler: async () => {
        const checkedAt = new Date().toISOString();
        const prevById = new Map(lastSourceSnapshots.map((s) => [s.sourceId, s]));
        const snapshots = await Promise.all(
          ALLOWED_OFFICIAL_SOURCES.map((src) =>
            retrieveOfficialSourceSnapshot(src, prevById.get(src.id))
          )
        );
        lastSourceSnapshots = snapshots;
        await store.saveSourceSnapshots(snapshots);
        const retrievedCount = snapshots.filter(
          (s) =>
            s.status === 'content_retrieved' ||
            s.status === 'new_document_detected' ||
            s.status === 'pending_verification'
        ).length;
        const changesCount = snapshots.filter((s) => s.changeDetected).length;
        if (retrievedCount > 0) {
          pipelineSchedule.lastSuccessfulSyncAt = checkedAt;
          await store.savePipelineSchedule(pipelineSchedule);
        }
        const summary = `Pemantauan konten ${snapshots.length} portal resmi: ${retrievedCount} berhasil diambil, ${changesCount} perubahan terdeteksi (menunggu verifikasi editor; Gemini tidak dipanggil jika tidak ada perubahan).`;
        await recordPipelineLog({
          jobType: 'source_check',
          status:
            changesCount > 0
              ? 'warning'
              : retrievedCount === snapshots.length
                ? 'success'
                : retrievedCount > 0
                  ? 'warning'
                  : 'pending_config',
          summary,
          actor: actorLabel,
        });
        return {
          summary,
          status: changesCount > 0 || retrievedCount < snapshots.length ? ('warning' as const) : ('success' as const),
          changesDetected: changesCount,
          geminiInvoked: false,
          payload: {
            conflict: false as const,
            checkedAt,
            retrievedCount,
            changesCount,
            totalSources: snapshots.length,
            sourceStatuses: snapshots,
            announcements: VERIFIED_ANNOUNCEMENTS,
            note: 'Sistem mengambil konten HTML publik domain resmi (.go.id), mengekstrak judul/nomor regulasi, dan membandingkan hash SHA-256. Pembatasan akses tidak dilewati dan verifikasi manual tetap wajib.',
          },
        };
      },
    });
    if (jobResult.outcome === 'locked') return { conflict: true as const };
    if (jobResult.outcome === 'duplicate') {
      return { conflict: false as const, duplicate: true, existingRun: jobResult.existingRun };
    }
    if (jobResult.outcome === 'failed') {
      return { conflict: false as const, error: jobResult.error };
    }
    return { ...jobResult.payload, jobRun: jobResult.run };
  }

  app.post('/api/content-pipeline/check-sources', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const actor = req.authUser?.email || 'Administrator';
    const result = await runOfficialSourceCheck(actor);
    if ('conflict' in result && result.conflict) {
      res.status(409).json({
        error: 'Pemeriksaan sumber resmi sedang berlangsung. Hindari menjalankan tugas ganda.',
      });
      return;
    }
    if ('error' in result && result.error) {
      res.status(502).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  // Cloud Scheduler compatible job endpoints (protected by SCHEDULER_SECRET or verified Admin token)
  app.post('/api/jobs/check-sources', requireSchedulerAuth, async (req: AuthenticatedRequest, res: Response) => {
    const idempotencyKey = String(req.headers['x-idempotency-key'] || '').trim() || undefined;
    const result = await runOfficialSourceCheck(req.authUser?.uid || 'cloud-scheduler', idempotencyKey);
    if ('conflict' in result && result.conflict) {
      res.status(409).json({ error: 'Job check-sources sedang berjalan.' });
      return;
    }
    if ('error' in result && result.error) {
      res.status(502).json({ job: 'check-sources', error: result.error });
      return;
    }
    res.json({ job: 'check-sources', ...result });
  });

  app.post('/api/jobs/weekly-drafts', requireSchedulerAuth, async (req: AuthenticatedRequest, res: Response) => {
    const idempotencyKey = String(req.headers['x-idempotency-key'] || '').trim() || undefined;
    const actor = req.authUser?.uid || 'cloud-scheduler';
    const jobResult = await runProtectedScheduledJob({
      store,
      jobName: 'weekly-drafts',
      actor,
      idempotencyKey,
      ttlMs: 120_000,
      maxRetries: pipelineSchedule.maxRetries ?? 1,
      handler: async () => {
        const changesDetected = lastSourceSnapshots.filter((s) => s.changeDetected).length;
        const summary =
          changesDetected > 0
            ? `Terdeteksi ${changesDetected} perubahan sumber resmi. Antrean pembuatan draf disiapkan untuk tinjauan editor (tidak terbit otomatis).`
            : 'Tidak ada perubahan sumber resmi baru; generasi draf Gemini dilewati untuk menghemat biaya API.';
        await recordPipelineLog({
          jobType: 'generate_draft',
          status: changesDetected > 0 ? 'pending_config' : 'success',
          summary,
          actor,
        });
        return {
          summary,
          status: changesDetected > 0 ? ('warning' as const) : ('success' as const),
          changesDetected,
          geminiInvoked: false,
          payload: {
            ok: true,
            autoPublished: false,
            changesDetected,
            geminiInvoked: false,
            note: 'Soal baru hanya dibuat saat ada perubahan terverifikasi dan tidak pernah dipublikasikan otomatis.',
          },
        };
      },
    });
    if (jobResult.outcome === 'locked') {
      res.status(409).json({ error: 'Job weekly-drafts sedang berjalan.' });
      return;
    }
    if (jobResult.outcome === 'duplicate') {
      res.json({ job: 'weekly-drafts', duplicate: true, existingRun: jobResult.existingRun });
      return;
    }
    if (jobResult.outcome === 'failed') {
      res.status(502).json({ job: 'weekly-drafts', error: jobResult.error });
      return;
    }
    res.json({ job: 'weekly-drafts', ...jobResult.payload, jobRun: jobResult.run });
  });

  app.post('/api/jobs/review-reminder', requireSchedulerAuth, async (req: AuthenticatedRequest, res: Response) => {
    const idempotencyKey = String(req.headers['x-idempotency-key'] || '').trim() || undefined;
    const actor = req.authUser?.uid || 'cloud-scheduler';
    const jobResult = await runProtectedScheduledJob({
      store,
      jobName: 'review-reminder',
      actor,
      idempotencyKey,
      ttlMs: 60_000,
      maxRetries: 1,
      handler: async () => {
        const summary = `Pengingat tinjauan mingguan dicatat. Bank terpublikasi saat ini: ${publishedQuestionBank.length} soal.`;
        await recordPipelineLog({ jobType: 'validation', status: 'success', summary, actor });
        return {
          summary,
          status: 'success' as const,
          geminiInvoked: false,
          payload: { ok: true, publishedCount: publishedQuestionBank.length },
        };
      },
    });
    if (jobResult.outcome === 'locked') {
      res.status(409).json({ error: 'Job review-reminder sedang berjalan.' });
      return;
    }
    if (jobResult.outcome === 'duplicate') {
      res.json({ job: 'review-reminder', duplicate: true, existingRun: jobResult.existingRun });
      return;
    }
    if (jobResult.outcome === 'failed') {
      res.status(502).json({ job: 'review-reminder', error: jobResult.error });
      return;
    }
    res.json({ job: 'review-reminder', ...jobResult.payload, jobRun: jobResult.run });
  });

  app.post('/api/jobs/monthly-tryout', requireSchedulerAuth, async (req: AuthenticatedRequest, res: Response) => {
    const idempotencyKey = String(req.headers['x-idempotency-key'] || '').trim() || undefined;
    const actor = req.authUser?.uid || 'cloud-scheduler';
    const jobResult = await runProtectedScheduledJob({
      store,
      jobName: 'monthly-tryout',
      actor,
      idempotencyKey,
      ttlMs: 60_000,
      maxRetries: 1,
      handler: async () => {
        const pool = selectConfidentialExamPool(publishedQuestionBank);
        const eligibleFor110 = pool.length >= 110;
        const summary = eligibleFor110
          ? 'Audit paket tryout bulanan: soal unik cukup untuk simulasi penuh 110 soal.'
          : `Audit paket tryout bulanan: ${pool.length}/110 soal unik terverifikasi tersedia. Simulasi penuh ditahan agar tidak ada soal duplikat.`;
        await recordPipelineLog({
          jobType: 'validation',
          status: eligibleFor110 ? 'success' : 'warning',
          summary,
          actor,
        });
        return {
          summary,
          status: eligibleFor110 ? ('success' as const) : ('warning' as const),
          geminiInvoked: false,
          payload: { ok: true, eligibleForFull110: eligibleFor110, publishedCount: pool.length },
        };
      },
    });
    if (jobResult.outcome === 'locked') {
      res.status(409).json({ error: 'Job monthly-tryout sedang berjalan.' });
      return;
    }
    if (jobResult.outcome === 'duplicate') {
      res.json({ job: 'monthly-tryout', duplicate: true, existingRun: jobResult.existingRun });
      return;
    }
    if (jobResult.outcome === 'failed') {
      res.status(502).json({ job: 'monthly-tryout', error: jobResult.error });
      return;
    }
    res.json({ job: 'monthly-tryout', ...jobResult.payload, jobRun: jobResult.run });
  });

  app.post('/api/jobs/curriculum-watch', requireSchedulerAuth, async (req: AuthenticatedRequest, res: Response) => {
    const idempotencyKey = String(req.headers['x-idempotency-key'] || '').trim() || undefined;
    const result = await runOfficialSourceCheck(`curriculum-watch:${req.authUser?.uid || 'cloud-scheduler'}`, idempotencyKey);
    if ('conflict' in result && result.conflict) {
      res.status(409).json({ error: 'Job curriculum-watch sedang berjalan.' });
      return;
    }
    if ('error' in result && result.error) {
      res.status(502).json({ job: 'curriculum-watch', error: result.error });
      return;
    }
    res.json({ job: 'curriculum-watch', ...result });
  });

  const scheduleSchema = z.object({
    dailyOfficialCheck: z.boolean(),
    weeklyQuestionGeneration: z.boolean(),
    weeklyContentReview: z.boolean(),
    monthlyTryoutPrep: z.boolean(),
    regulatoryCurriculumUpdate: z.boolean(),
    maxAiGenerationsPerDay: z.number().int().min(1).max(100),
    maxRetries: z.number().int().min(0).max(5),
  });

  app.post('/api/content-pipeline/schedule', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = scheduleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Konfigurasi jadwal pembaruan tidak valid.' });
      return;
    }
    const actor = req.authUser?.email || 'Administrator';
    pipelineSchedule = {
      ...pipelineSchedule,
      ...parsed.data,
      cloudSchedulerConfigured: cloudSchedulerActive(),
      nextScheduledSyncLabel: cloudSchedulerActive()
        ? 'Cloud Scheduler aktif — menunggu jadwal eksekusi berikutnya'
        : schedulerSecretConfigured()
          ? 'SCHEDULER_SECRET tersedia, tetapi Cloud Scheduler belum terkonfirmasi aktif (atur CLOUD_SCHEDULER_ACTIVE=true setelah membuat job)'
          : 'Menunggu konfigurasi SCHEDULER_SECRET & Cloud Scheduler',
    };
    await store.savePipelineSchedule(pipelineSchedule);
    await recordPipelineLog({
      jobType: 'schedule_update',
      status: cloudSchedulerActive() ? 'success' : 'pending_config',
      summary: `Preferensi jadwal diperbarui oleh ${actor} (batas AI ${parsed.data.maxAiGenerationsPerDay}/hari, maks retry ${parsed.data.maxRetries}).`,
      actor,
    });
    res.json({
      schedule: pipelineSchedule,
      note: cloudSchedulerActive()
        ? 'Preferensi disimpan dan Cloud Scheduler terkonfirmasi aktif.'
        : 'Preferensi disimpan. Adanya SCHEDULER_SECRET saja tidak mengaktifkan jadwal — buat job Cloud Scheduler lalu set CLOUD_SCHEDULER_ACTIVE=true.',
    });
  });

  app.post('/api/content-pipeline/publish', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const bodyQuestion = req.body?.question as Question | undefined;
    if (!bodyQuestion || !bodyQuestion.id || !bodyQuestion.prompt || !bodyQuestion.category) {
      res.status(400).json({ error: 'Data soal untuk publikasi tidak lengkap.' });
      return;
    }
    const check = validateQuestion(bodyQuestion, publishedQuestionBank.filter((q) => q.id !== bodyQuestion.id));
    if (!check.valid) {
      res.status(400).json({
        error: 'Soal gagal validasi otomatis sehingga tidak dapat dipublikasikan.',
        issues: check.issues,
      });
      return;
    }
    const actor = req.authUser?.email || 'Administrator';
    const publishedItem: Question = {
      ...bodyQuestion,
      verificationStatus: 'Published',
      status: 'Published',
      reviewer: actor,
      updatedAt: new Date().toISOString(),
    };
    publishedItem.updatedAt = new Date().toISOString();
    const saveRes = await store.saveQuestionItem(
      publishedItem,
      actor,
      `Dipublikasikan melalui content pipeline oleh ${actor}`
    );
    publishedBankVersion = saveRes.catalogVersion;
    const existingIdx = publishedQuestionBank.findIndex((q) => q.id === publishedItem.id);
    if (existingIdx >= 0) {
      publishedQuestionBank[existingIdx] = publishedItem;
    } else {
      publishedQuestionBank = [publishedItem, ...publishedQuestionBank];
    }
    await store.appendAuditLog({
      id: `aud-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      actorUid: req.authUser?.uid || 'admin',
      actorEmail: actor,
      action: 'QUESTION_PUBLISHED',
      detail: `Soal ${publishedItem.id} (${saveRes.versionId}) dipublikasikan ke katalog ${publishedBankVersion}.`,
      createdAt: publishedItem.updatedAt,
    });
    await recordPipelineLog({
      jobType: 'publish',
      status: 'success',
      summary: `Soal ${publishedItem.id} (${publishedItem.category} - ${publishedItem.subcategory}) disetujui & disimpan sebagai versi ${saveRes.versionId}.`,
      actor,
    });
    res.json({
      ok: true,
      bankVersion: publishedBankVersion,
      versionId: saveRes.versionId,
      publishedCount: publishedQuestionBank.length,
      question: publishedItem,
    });
  });

  const generateDraftSchema = z.object({
    category: z.enum(['TWK', 'TIU', 'TKP']),
    subcategory: z.string().min(2).max(120),
    curriculumVersion: z.enum([
      'SKD_2024',
      'SKD_2026_2027',
      'HISTORICAL_PRACTICE',
      'LATEST_CURRICULUM_PRACTICE',
      'PREDICTIVE_PRACTICE',
    ]),
    count: z.number().int().min(1).max(5).default(2),
  });

  app.post('/api/admin/questions/generate', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = generateDraftSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Parameter generasi soal tidak valid.' });
      return;
    }
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Generator draf soal AI memerlukan GEMINI_API_KEY di Settings > Secrets. Tidak ada soal palsu yang dibuat.',
      });
      return;
    }
    if (pipelineSchedule.aiGenerationsDateKey !== todayKeyServer()) {
      pipelineSchedule.aiGenerationsDateKey = todayKeyServer();
      pipelineSchedule.aiGenerationsToday = 0;
    }
    const { category, subcategory, curriculumVersion, count } = parsed.data;
    if (pipelineSchedule.aiGenerationsToday + count > pipelineSchedule.maxAiGenerationsPerDay) {
      res.status(429).json({
        error: `Batas penggunaan AI harian (${pipelineSchedule.maxAiGenerationsPerDay} soal/hari) tercapai.`,
      });
      return;
    }
    const isTkp = category === 'TKP';
    const prompt = [
      `Buat tepat ${count} soal latihan CPNS SKD ORISINAL berbahasa Indonesia dalam format JSON array murni (tanpa markdown fence).`,
      `Kategori: ${category} | Subkategori: ${subcategory} | Kurikulum: ${curriculumVersion}.`,
      isTkp
        ? 'Untuk TKP: setiap soal wajib memiliki tepat 5 opsi A-E dengan bobot unik 1,2,3,4,5 (tanpa correctKey), panjang teks seimbang, dan penjelasan mengapa tiap opsi diberi skor tersebut.'
        : 'Untuk TWK/TIU: setiap soal wajib memiliki tepat 5 opsi A-E dengan tepat satu jawaban benar (score 5 untuk benar, 0 untuk salah) dan correctKey A-E.',
      'Jangan mengklaim soal sebagai bocoran, rahasia, atau dijamin keluar di ujian resmi.',
      'Struktur tiap item JSON: {"prompt":string,"difficulty":"Pemula"|"Menengah"|"Lanjutan"|"Mahir","options":[{"key":"A"|"B"|"C"|"D"|"E","text":string,"score":number,"explanation":string}],"correctKey":"A"|"B"|"C"|"D"|"E"|null,"detailedExplanation":string,"underlyingConcept":string,"quickTip":string,"commonMistakes":string}',
    ].join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'Anda adalah penulis kurikulum CPNS LulusAja. Kembalikan HANYA array JSON valid. Jangan tambahkan teks di luar JSON.',
        generation_config: { thinking_level: 'low' },
        store: false,
      });
      const rawText = (interaction.output_text || '').trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsedItems = JSON.parse(rawText);
      if (!Array.isArray(parsedItems)) {
        res.status(502).json({ error: 'Respons AI tidak berupa daftar JSON soal yang valid.' });
        return;
      }
      const nowIso = new Date().toISOString();
      const questions: Question[] = parsedItems.slice(0, count).map((item: Record<string, unknown>, idx: number) => {
        const id = `ai-${category.toLowerCase()}-${Date.now()}-${idx}`;
        const rawOpts = Array.isArray(item.options) ? item.options : [];
        const options = rawOpts.map((o: Record<string, unknown>, oi: number) => {
          const k = (['A', 'B', 'C', 'D', 'E'] as OptionKey[])[oi] || 'A';
          return {
            optionId: `${id}-${k.toLowerCase()}`,
            key: k,
            text: String(o.text || ''),
            score: Number(o.score || 0),
            explanation: String(o.explanation || ''),
          };
        });
        const ck = !isTkp && typeof item.correctKey === 'string' ? (item.correctKey as OptionKey) : undefined;
        return {
          id,
          category,
          subcategory,
          difficulty: (item.difficulty as Question['difficulty']) || 'Menengah',
          prompt: String(item.prompt || ''),
          options,
          correctKey: ck,
          correctOptionId: ck ? `${id}-${ck.toLowerCase()}` : undefined,
          detailedExplanation: String(item.detailedExplanation || ''),
          underlyingConcept: String(item.underlyingConcept || ''),
          quickTip: String(item.quickTip || ''),
          commonMistakes: String(item.commonMistakes || ''),
          sourceReference: 'Draf AI Gemini (Belum Diverifikasi Editor)',
          curriculumVersion,
          contentOrigin:
            curriculumVersion === 'PREDICTIVE_PRACTICE'
              ? 'Prediksi SKD 2027'
              : curriculumVersion === 'SKD_2026_2027'
                ? 'Sesuai Kisi-kisi Terbaru'
                : 'Soal Latihan Orisinal',
          verificationStatus: 'Pending Review',
          status: 'Pending Review',
          estimatedSeconds: 50,
          author: 'AI Gemini (Draft)',
          reviewer: '-',
          version: 1,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
      });
      pipelineSchedule.aiGenerationsToday += questions.length;
      recordPipelineLog({
        jobType: 'generate_draft',
        status: 'success',
        summary: `${questions.length} draf AI (${category} - ${subcategory}) dimasukkan ke antrean Pending Review.`,
        actor: 'Administrator',
      });
      res.json({ questions, autoVerified: false, aiGenerationsToday: pipelineSchedule.aiGenerationsToday });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal menghasilkan draf AI.';
      console.error('Question Generator Error:', msg);
      res.status(502).json({ error: `Gagal menyusun draf soal dari AI: ${msg}` });
    }
  });

  app.get('/api/exam/config', (_req: Request, res: Response) => {
    res.json({ config: activeScoringConfig });
  });

  app.post('/api/exam/config', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = configUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Konfigurasi penilaian tidak valid.', details: parsed.error.flatten() });
      return;
    }
    const d = parsed.data;
    activeScoringConfig = {
      id: `skd-${d.year}-${d.applicantCategory.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      year: d.year,
      label: d.label,
      description: activeScoringConfig.description,
      isHistoricalReference: d.year <= 2024,
      applicantCategory: d.applicantCategory,
      durationMinutes: d.durationMinutes,
      categories: {
        TWK: {
          ...d.categories.TWK,
          maxScore: d.categories.TWK.questionCount * d.categories.TWK.correctPoints,
          useOptionScoreMap: false,
        },
        TIU: {
          ...d.categories.TIU,
          maxScore: d.categories.TIU.questionCount * d.categories.TIU.correctPoints,
          useOptionScoreMap: false,
        },
        TKP: {
          ...d.categories.TKP,
          maxScore: d.categories.TKP.questionCount * d.categories.TKP.correctPoints,
          useOptionScoreMap: true,
        },
      },
      updatedAt: new Date().toISOString(),
      updatedBy: req.authUser?.email || 'Administrator',
    };
    await store.saveScoringConfig(activeScoringConfig);
    res.json({ config: activeScoringConfig });
  });

  app.post('/api/exam/start', attachOptionalAuth, async (req: AuthenticatedRequest, res: Response) => {
    await syncCatalogIfStale();
    const parsed = startExamSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Permintaan memulai ujian tidak valid.' });
      return;
    }
    const pkg = INITIAL_EXAM_PACKAGES.find((p) => p.id === parsed.data.packageId);
    if (!pkg) {
      res.status(404).json({ error: 'Paket simulasi tidak ditemukan.' });
      return;
    }

    // Server-side package eligibility check (OWNER_LIFETIME bypasses payment/expiration)
    const pkgAuth = authorizeExamPackage(pkg, req.authUser);
    if (!pkgAuth.allowed) {
      res.status(pkgAuth.statusCode).json({ error: pkgAuth.reason, requiredTier: 'PREMIUM' });
      return;
    }

    const confidentialPool = selectConfidentialExamPool(publishedQuestionBank, pkg.id);
    const countCheck = validatePackageCategoryCounts(pkg, confidentialPool);
    if (!countCheck.valid) {
      res.status(422).json({
        error: countCheck.message,
        availableByCategory: countCheck.availableByCategory,
        shortfallByCategory: countCheck.shortfallByCategory,
      });
      return;
    }

    const rawQuestions = buildQuestionSetForPackage(
      pkg.countsByCategory,
      pkg.randomizeQuestions,
      confidentialPool,
      pkg.id
    );
    const internalQuestions: Question[] = [];
    const publicQuestions: PublicExamQuestion[] = [];
    for (const q of rawQuestions) {
      const mapped = stripQuestionSecrets(q, pkg.randomizeOptions);
      internalQuestions.push(mapped.internalQuestion);
      publicQuestions.push(mapped.publicQuestion);
    }

    const sessionId = `ses-${crypto.randomBytes(8).toString('hex')}`;
    const sessionAccessToken = crypto.randomBytes(24).toString('hex');
    const startedAtMs = Date.now();
    const durationSeconds = pkg.durationMinutes * 60;
    const endsAtMs = startedAtMs + durationSeconds * 1000;
    // Always derive session owner from verified Firebase token (never trust client-sent userId)
    const verifiedOwnerId = req.authUser?.uid || 'guest';

    const session: ServerExamSession = {
      sessionId,
      sessionAccessToken,
      packageId: pkg.id,
      packageTitle: pkg.title,
      userId: verifiedOwnerId,
      startedAtMs,
      endsAtMs,
      durationSeconds,
      configSnapshot: structuredClone(activeScoringConfig),
      questionBankVersion: publishedBankVersion,
      questions: internalQuestions,
      publicQuestions,
      answers: {},
      currentIndex: 0,
      submitted: false,
    };

    await store.saveExamSession(session);

    res.json({
      sessionToken: sessionAccessToken,
      persistence: store.getStatus(),
      session: {
        sessionId: session.sessionId,
        packageId: session.packageId,
        packageTitle: session.packageTitle,
        questionBankVersion: session.questionBankVersion,
        startedAtMs: session.startedAtMs,
        endsAtMs: session.endsAtMs,
        serverNowMs: Date.now(),
        durationSeconds: session.durationSeconds,
        configSnapshot: session.configSnapshot,
        questions: session.publicQuestions,
        answers: session.answers,
        currentIndex: session.currentIndex,
        submitted: session.submitted,
      },
    });
  });

  app.get('/api/exam/session/:sessionId', attachOptionalAuth, async (req: AuthenticatedRequest, res: Response) => {
    const session = await store.getExamSession(req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Sesi ujian tidak ditemukan atau sudah berakhir.' });
      return;
    }
    const providedToken = String(req.headers['x-exam-session-token'] || '');
    if (
      !checkSessionAccess({
        sessionUserId: session.userId,
        sessionAccessToken: session.sessionAccessToken,
        authUser: req.authUser,
        providedSessionToken: providedToken,
      })
    ) {
      res.status(403).json({ error: 'Akses ditolak: sesi ujian ini bukan milik Anda.' });
      return;
    }

    // Auto-submit if server clock passed deadline
    if (!session.submitted && Date.now() >= session.endsAtMs) {
      session.submitted = true;
      session.submittedAtMs = session.endsAtMs;
      session.result = evaluateExamSession({
        resultId: `res-${crypto.randomBytes(6).toString('hex')}`,
        sessionId: session.sessionId,
        packageId: session.packageId,
        packageTitle: session.packageTitle,
        questions: session.questions,
        answers: session.answers,
        config: session.configSnapshot,
        durationSeconds: session.durationSeconds,
        timeTakenSeconds: session.durationSeconds,
      });
      await store.saveExamSession(session);
      await store.saveExamResult(session.result, session.userId);
    }

    res.json({
      session: {
        sessionId: session.sessionId,
        packageId: session.packageId,
        packageTitle: session.packageTitle,
        questionBankVersion: session.questionBankVersion,
        startedAtMs: session.startedAtMs,
        endsAtMs: session.endsAtMs,
        serverNowMs: Date.now(),
        durationSeconds: session.durationSeconds,
        configSnapshot: session.configSnapshot,
        questions: session.publicQuestions,
        answers: session.answers,
        currentIndex: session.currentIndex,
        submitted: session.submitted,
      },
      result: session.result,
    });
  });

  app.post('/api/exam/save', attachOptionalAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = saveAnswerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data penyimpanan jawaban tidak valid.' });
      return;
    }
    const session = await store.getExamSession(parsed.data.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Sesi ujian tidak ditemukan.' });
      return;
    }
    const providedToken = String(req.headers['x-exam-session-token'] || '');
    if (
      !checkSessionAccess({
        sessionUserId: session.userId,
        sessionAccessToken: session.sessionAccessToken,
        authUser: req.authUser,
        providedSessionToken: providedToken,
      })
    ) {
      res.status(403).json({ error: 'Akses ditolak: tidak dapat menyimpan ke sesi ujian pengguna lain.' });
      return;
    }
    if (session.submitted) {
      res.status(409).json({ error: 'Ujian sudah dikumpulkan.' });
      return;
    }
    if (Date.now() > session.endsAtMs + 2000) {
      res.status(409).json({ error: 'Waktu ujian telah habis di server.', expired: true });
      return;
    }

    const questionExists = session.publicQuestions.some(
      (q) => q.id === parsed.data.questionId
    );
    if (!questionExists) {
      res.status(400).json({ error: 'ID soal tidak sesuai dengan sesi ini.' });
      return;
    }

    const nowMs = Date.now();
    const answerRecord: ExamAnswerRecord = {
      questionId: parsed.data.questionId,
      selectedKey: parsed.data.selectedKey,
      uncertain: parsed.data.uncertain,
      timeSpentSeconds: parsed.data.timeSpentSeconds,
      savedAt: new Date(nowMs).toISOString(),
    };
    const saveRes = await store.saveExamAnswer(session.sessionId, answerRecord, {
      clientSeq: parsed.data.clientSeq,
      savedAtMs: parsed.data.savedAtMs ?? nowMs,
      currentIndex: parsed.data.currentIndex,
    });
    if (!saveRes.saved) {
      if (saveRes.reason === 'STALE_WRITE') {
        res.json({
          ok: true,
          ignoredStaleWrite: true,
          clientSeq: saveRes.clientSeq,
          serverNowMs: Date.now(),
          endsAtMs: session.endsAtMs,
        });
        return;
      }
      if (saveRes.reason === 'EXPIRED') {
        res.status(409).json({ error: 'Waktu ujian telah habis di server.', expired: true });
        return;
      }
      if (saveRes.reason === 'SUBMITTED') {
        res.status(409).json({ error: 'Ujian sudah dikumpulkan.' });
        return;
      }
      res.status(404).json({ error: 'Sesi ujian tidak ditemukan.' });
      return;
    }
    res.json({
      ok: true,
      clientSeq: saveRes.clientSeq,
      serverNowMs: Date.now(),
      endsAtMs: session.endsAtMs,
    });
  });

  app.post('/api/exam/submit', attachOptionalAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = submitExamSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Permintaan pengumpulan ujian tidak valid.' });
      return;
    }
    const session = await store.getExamSession(parsed.data.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Sesi ujian tidak ditemukan.' });
      return;
    }
    const providedToken = String(req.headers['x-exam-session-token'] || '');
    if (
      !checkSessionAccess({
        sessionUserId: session.userId,
        sessionAccessToken: session.sessionAccessToken,
        authUser: req.authUser,
        providedSessionToken: providedToken,
      })
    ) {
      res.status(403).json({ error: 'Akses ditolak: tidak dapat mengumpulkan sesi ujian pengguna lain.' });
      return;
    }

    if (session.submitted) {
      res.status(200).json({
        result: session.result,
        duplicateSubmission: true,
        note: 'Ujian ini sudah dikumpulkan sebelumnya; menampilkan hasil resmi tersimpan.',
      });
      return;
    }

    const now = Date.now();
    session.submitted = true;
    session.submittedAtMs = now;
    const elapsedSeconds = Math.round((Math.min(now, session.endsAtMs) - session.startedAtMs) / 1000);
    session.result = evaluateExamSession({
      resultId: `res-${crypto.randomBytes(6).toString('hex')}`,
      sessionId: session.sessionId,
      packageId: session.packageId,
      packageTitle: session.packageTitle,
      questions: session.questions,
      answers: session.answers,
      config: session.configSnapshot,
      durationSeconds: session.durationSeconds,
      timeTakenSeconds: elapsedSeconds,
    });
    if (req.authUser?.isPrimaryOwner || req.authUser?.isSuperAdmin) {
      session.result.excludeFromPublicLeaderboard = true;
    }

    await store.saveExamSession(session);
    await store.saveExamResult(session.result, session.userId);
    res.json({ result: session.result, duplicateSubmission: false });
  });

  app.post('/api/ai/tutor', attachOptionalAuth, async (req: AuthenticatedRequest, res: Response) => {
    // Enforce centralized Pro AI / Owner Lifetime authorization (never rely only on frontend paywall)
    const authz = authorizeFeature(req.authUser, 'ai_tutor');
    if (!authz.allowed) {
      res.status(authz.statusCode).json({ error: authz.reason, requiredTier: 'PRO_AI' });
      return;
    }
    const entitlement = authz.entitlement;

    if (aiGovernanceConfig.emergencyDisabled) {
      res.status(503).json({
        error:
          'Layanan AI Tutor sedang dinonaktifkan sementara melalui kontrol darurat biaya infrastruktur pemilik.',
      });
      return;
    }

    const clientKey = `uid:${req.authUser!.uid}`;
    const rate = checkAiRateLimit(clientKey);
    if (!rate.allowed) {
      res.status(429).json({
        error: 'Batas penggunaan AI Tutor sementara tercapai. Silakan tunggu satu menit lalu coba lagi.',
      });
      return;
    }

    const parsed = aiTutorSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Pertanyaan untuk AI Tutor tidak valid.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Layanan AI Tutor Gemini belum dikonfigurasi pada server (GEMINI_API_KEY belum tersedia di Settings > Secrets).',
      });
      return;
    }

    // Owner bypasses subscription paywall, while still respecting configurable infrastructure budget & daily limit
    const dailyCap = entitlement.isSuperAdmin ? aiGovernanceConfig.ownerDailyLimit : 40;
    const dateKey = todayKeyServer();

    const { message, actionType, questionId, selectedKey, history } = parsed.data;
    const verifiedQuestion = questionId
      ? (await store.getQuestionById(questionId)) ||
        publishedQuestionBank.find((q) => q.id === questionId)
      : undefined;

    let contextBlock = '';
    if (verifiedQuestion) {
      const optionsText = verifiedQuestion.options
        .map(
          (o) =>
            `${o.key}. ${o.text} ${verifiedQuestion.category === 'TKP' ? `(Skor ${o.score})` : o.key === verifiedQuestion.correctKey ? '(Kunci Benar)' : ''}`
        )
        .join('\n');
      contextBlock = [
        'DATA SOAL TERVERIFIKASI (gunakan sebagai acuan utama, jangan ubah kunci jawaban):',
        `Kategori: ${verifiedQuestion.category} — ${verifiedQuestion.subcategory} (${verifiedQuestion.difficulty})`,
        `Soal: ${verifiedQuestion.prompt}`,
        verifiedQuestion.latex ? `Rumus: ${verifiedQuestion.latex}` : '',
        `Pilihan:\n${optionsText}`,
        selectedKey ? `Pilihan siswa saat ini: ${selectedKey}` : '',
        `Pembahasan terverifikasi: ${verifiedQuestion.detailedExplanation}`,
        `Cara cepat: ${verifiedQuestion.quickTip}`,
      ]
        .filter(Boolean)
        .join('\n');
    }

    const actionHints: Record<string, string> = {
      simpler: 'Jelaskan konsep ini dengan bahasa yang jauh lebih sederhana dan mudah dipahami pemula.',
      shortcut: 'Berikan cara cepat, pola pikir ringkas, atau trik hitung cepat agar hemat waktu saat CAT.',
      why_wrong: 'Jelaskan secara ramah dan spesifik mengapa pilihan siswa kurang tepat dan bandingkan dengan pilihan terbaik.',
      another_example: 'Berikan satu contoh kasus lain yang masih sejenis beserta penyelesaiannya.',
      similar_question: 'Buat 1 soal latihan baru yang serupa (cantumkan label [Soal Buatan AI - Belum Diverifikasi]) beserta pilihan A-E dan pembahasannya.',
      from_basics: 'Ajari konsep materi ini secara runtut mulai dari dasar paling awal.',
      study_plan: 'Susun rencana belajar CPNS SKD yang realistis, terstruktur per minggu, dan langsung bisa diterapkan.',
      chat: 'Jawab pertanyaan edukasi CPNS siswa secara akurat, ramah, dan terstruktur.',
    };

    const systemInstruction = [
      'Anda adalah Tutor AI LulusAja, asisten belajar CPNS/SKD berbahasa Indonesia yang ramah, sabar, akurat, dan terstruktur.',
      'Gunakan Bahasa Indonesia yang natural dan mudah dibaca (gunakan poin-poin singkat bila membantu).',
      'JANGAN pernah mengubah atau membantah kunci jawaban terverifikasi yang diberikan pada konteks.',
      'Untuk soal TKP, jelaskan spektrum efektivitas skor 1 sampai 5 tanpa menghakimi pilihan skor rendah sebagai "salah total".',
      'Jika membuat soal baru, selalu tandai di awal dengan "[Soal Buatan AI — Perlu Tinjauan Editor]".',
      'Jangan mengklaim bahwa lulus ambang batas simulasi menjamin kelulusan seleksi CPNS resmi.',
      `Fokus respons: ${actionHints[actionType] || actionHints.chat}`,
    ].join('\n');

    const conversationPrefix = (history || [])
      .slice(-6)
      .map((h) => `${h.role === 'user' ? 'Siswa' : 'Tutor'}: ${h.text}`)
      .join('\n');

    const inputPrompt = [
      contextBlock,
      conversationPrefix ? `RIWAYAT SINGKAT:\n${conversationPrefix}` : '',
      `PERTANYAAN SISWA:\n${message}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    // Request deduplication & response caching (checked before reserving budget)
    const cacheKey = crypto
      .createHash('sha256')
      .update(`${aiGovernanceConfig.ownerModel}|${actionType}|${questionId || ''}|${selectedKey || ''}|${message.trim().toLowerCase()}`)
      .digest('hex')
      .slice(0, 24);

    if (aiGovernanceConfig.cachingEnabled && actionType !== 'similar_question') {
      const cached = await store.getAiCache(cacheKey);
      if (cached && cached.expiresAtMs > Date.now()) {
        await store.recordAiUsage({ dateKey, userKey: clientKey, cacheHitsDelta: 1 });
        res.json({
          reply: cached.reply,
          cacheHit: true,
          remainingQuota: rate.remaining,
          groundedQuestionId: verifiedQuestion?.id || null,
          isAiGeneratedQuestion: false,
        });
        return;
      }
    }

    const existingInFlight = aiInFlight.get(cacheKey);
    if (existingInFlight) {
      await store.recordAiUsage({ dateKey, userKey: clientKey, dedupHitsDelta: 1 });
      try {
        const reply = await existingInFlight;
        res.json({
          reply,
          deduplicated: true,
          remainingQuota: rate.remaining,
          groundedQuestionId: verifiedQuestion?.id || null,
          isAiGeneratedQuestion: actionType === 'similar_question',
        });
        return;
      } catch {
        // Fall through to report failure
      }
    }

    if (activeAiRequests >= aiGovernanceConfig.maxConcurrentRequests) {
      res.status(429).json({
        error: 'Server AI sedang memproses batas maksimum permintaan bersamaan. Silakan coba sesaat lagi.',
      });
      return;
    }

    // Two-phase budget reservation before invoking Gemini
    const estInTok = estimateTokens(systemInstruction + inputPrompt);
    const estCost = estimateCostUsd(estInTok, aiGovernanceConfig.maxOutputTokens);
    const reservation = await store.reserveAiBudget({
      dateKey,
      userKey: clientKey,
      estimatedCostUsd: estCost,
      globalBudgetUsd: aiGovernanceConfig.globalDailyBudgetUsd,
      userDailyCap: dailyCap,
    });
    if (!reservation.allowed || !reservation.reservationId) {
      res.status(429).json({
        error:
          reservation.reason === 'GLOBAL_BUDGET'
            ? `Batas anggaran harian AI global ($${aiGovernanceConfig.globalDailyBudgetUsd.toFixed(2)}) telah tercapai untuk melindungi biaya infrastruktur.`
            : entitlement.isSuperAdmin
              ? `Batas infrastruktur AI pemilik (${dailyCap} panggilan/hari) tercapai. Anda dapat menyesuaikannya di Kontrol Owner & AI.`
              : `Kuota AI Tutor harian Anda (${dailyCap} pertanyaan/hari) telah tercapai. Coba lagi besok.`,
      });
      return;
    }
    const reservationId = reservation.reservationId;

    activeAiRequests += 1;
    const callPromise = (async () => {
      try {
        const interaction = await ai.interactions.create({
          model: aiGovernanceConfig.ownerModel,
          input: inputPrompt,
          system_instruction: systemInstruction,
          generation_config: {
            thinking_level: 'low',
            max_output_tokens: aiGovernanceConfig.maxOutputTokens,
          },
          store: false,
        });
        const text = interaction.output_text?.trim();
        if (!text) {
          throw new Error('EMPTY_AI_RESPONSE');
        }
        const outTok = estimateTokens(text);
        await store.settleAiBudgetReservation({
          reservationId,
          committed: true,
          actualCostUsd: estimateCostUsd(estInTok, outTok),
          inputTokensDelta: estInTok,
          outputTokensDelta: outTok,
        });
        if (aiGovernanceConfig.cachingEnabled && actionType !== 'similar_question') {
          await store.setAiCache({
            key: cacheKey,
            reply: text,
            model: aiGovernanceConfig.ownerModel,
            createdAtMs: Date.now(),
            expiresAtMs: Date.now() + 30 * 60 * 1000,
          });
        }
        return text;
      } catch (err) {
        await store.settleAiBudgetReservation({
          reservationId,
          committed: false,
        });
        throw err;
      }
    })();
    aiInFlight.set(cacheKey, callPromise);

    try {
      const reply = await callPromise;
      res.json({
        reply,
        cacheHit: false,
        remainingQuota: rate.remaining,
        groundedQuestionId: verifiedQuestion?.id || null,
        isAiGeneratedQuestion: actionType === 'similar_question',
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Gagal menghubungi layanan AI.';
      console.error('Gemini Tutor API Error:', errMsg);
      if (errMsg === 'EMPTY_AI_RESPONSE') {
        res.status(502).json({
          error: 'Tutor AI tidak mengembalikan teks jawaban. Silakan ulangi pertanyaan.',
        });
        return;
      }
      if (errMsg.includes('API_KEY_INVALID') || errMsg.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error: 'Kunci API Gemini tidak valid atau belum aktif. Periksa pengaturan di panel Settings > Secrets.',
        });
        return;
      }
      if (errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('429')) {
        res.status(429).json({
          error: 'Kuota API Gemini sedang penuh. Silakan coba kembali beberapa saat lagi.',
        });
        return;
      }
      res.status(500).json({
        error: 'Terjadi kendala saat menghubungi AI Tutor. Silakan coba beberapa saat lagi.',
      });
    } finally {
      activeAiRequests = Math.max(0, activeAiRequests - 1);
      aiInFlight.delete(cacheKey);
    }
  });

  // Transparent Midtrans payment gateway status (never simulates fake successful payments)
  app.get('/api/payments/midtrans/status', (_req: Request, res: Response) => {
    const serverKeyConfigured = Boolean(
      process.env.MIDTRANS_SERVER_KEY && process.env.MIDTRANS_SERVER_KEY.trim().length > 0
    );
    const clientKeyConfigured = Boolean(
      process.env.MIDTRANS_CLIENT_KEY && process.env.MIDTRANS_CLIENT_KEY.trim().length > 0
    );
    res.json({
      configured: serverKeyConfigured && clientKeyConfigured,
      mode: process.env.MIDTRANS_IS_PRODUCTION === 'true' ? 'production' : 'sandbox',
      supportedChannels: ['QRIS', 'BCA Virtual Account', 'BNI Virtual Account', 'BRI Virtual Account', 'Mandiri Bill', 'GoPay', 'ShopeePay'],
      message:
        serverKeyConfigured && clientKeyConfigured
          ? 'Integrasi pembayaran Midtrans aktif.'
          : 'Integrasi pembayaran Midtrans belum dikonfigurasi (MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY belum diisi di Settings > Secrets). Aktivasi pembayaran langsung dinonaktifkan agar tidak terjadi simulasi transaksi palsu.',
    });
  });

  app.post('/api/payments/midtrans/webhook', (req: Request, res: Response) => {
    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    if (!serverKey) {
      res.status(503).json({ error: 'Webhook Midtrans belum aktif: MIDTRANS_SERVER_KEY belum dikonfigurasi.' });
      return;
    }
    const { order_id, status_code, gross_amount, signature_key } = req.body || {};
    if (!order_id || !status_code || !gross_amount || !signature_key) {
      res.status(400).json({ error: 'Payload webhook tidak lengkap.' });
      return;
    }
    const expectedSignature = crypto
      .createHash('sha512')
      .update(`${order_id}${status_code}${gross_amount}${serverKey}`)
      .digest('hex');

    const sigBuf = Buffer.from(String(signature_key));
    const expBuf = Buffer.from(expectedSignature);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      res.status(401).json({ error: 'Signature webhook tidak valid.' });
      return;
    }
    res.json({ received: true, verified: true });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const fallbackDistPath = path.resolve(process.cwd(), 'dist');
    const staticRoot = fs.existsSync(path.join(distPath, 'index.html'))
      ? distPath
      : fallbackDistPath;
    if (fs.existsSync(path.join(staticRoot, 'index.html'))) {
      app.use(express.static(staticRoot));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(staticRoot, 'index.html'));
      });
    } else {
      console.warn(`Peringatan: dist/index.html tidak ditemukan di ${distPath} atau ${fallbackDistPath}`);
      app.get('/', (_req, res) => {
        res.status(200).send('LulusAja API aktif (build frontend dist belum tersedia).');
      });
    }
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `LulusAja server (${isProduction ? 'production' : 'development'}) mendengarkan di http://0.0.0.0:${PORT}`
    );
  });
  server.on('error', (err) => {
    console.error('Gagal mengikat port server LulusAja:', err);
    process.exit(1);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server LulusAja:', err);
  process.exit(1);
});
