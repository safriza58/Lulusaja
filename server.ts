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
import {
  computeEffectivePlanPrice,
  createDefaultPaymentConfig,
  createDefaultPlansConfig,
  evaluateInvoiceTransition,
  exportInvoicesToCsv,
  generateInvoiceNumber,
  isPaymentMethodReady,
  validatePaymentProofUpload,
  type InvoiceRecord,
  type PaymentSettingsConfig,
  type SubscriptionPlanConfig,
  type UserSubscriptionEntitlement,
} from './src/lib/commerce.ts';
import { INITIAL_DIGITAL_LIBRARY, type DigitalLibraryItem } from './src/data/digitalLibrary.ts';
import { INITIAL_INTELLIGENCE_BANK } from './src/data/intelligenceBank.ts';
import {
  DEFAULT_INTELLIGENCE_TEST_VERSION,
  DEFAULT_IQ_VALIDATION_GATES,
  INTELLIGENCE_DOMAINS,
} from './src/lib/intelligenceEngine.ts';
import { registerIntelligenceTestRoutes } from './server/routes/intelligenceTest.ts';
import type {
  ActiveSessionSummaryDTO,
  DailyQuotaUsageAdminRow,
  QuotaActorType,
  QuotaSettingsConfig,
  QuotaStatusDTO,
  RecentExamSessionAdminRow,
} from './src/lib/quota.ts';
import {
  DAILY_FREE_QUESTION_LIMIT_DEFAULT,
  buildQuotaStatus,
  createDefaultQuotaSettings,
  getWibDateKey,
  isFull110Package,
} from './src/lib/quota.ts';
import { hashUserKey } from './server/questionStorage.ts';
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
import type {
  StoredPracticeSession,
  StoredPracticeSessionAnswer,
  TryoutEventConfig,
} from './server/persistentStore.ts';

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

// Active bank cache synchronized with persistent store on publish/boot
let publishedQuestionBank: Question[] = [...ENRICHED_INITIAL_QUESTIONS];
let publishedBankVersion = new Date().toISOString();
let lastSourceSnapshots: SourceSnapshotRecord[] = [];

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
  questionId: z.string().min(1).max(128).optional(),
  selectedKey: z.enum(['A', 'B', 'C', 'D', 'E']).nullable().optional(),
  uncertain: z.boolean().default(false),
  timeSpentSeconds: z.number().min(0).max(18000).default(0),
  currentIndex: z.number().int().min(0).max(300).optional(),
  clientSeq: z.number().int().min(1).max(10_000_000).optional(),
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

  await store.seedIntelligenceCatalog({
    testVersion: DEFAULT_INTELLIGENCE_TEST_VERSION,
    domains: INTELLIGENCE_DOMAINS,
    questions: INITIAL_INTELLIGENCE_BANK,
    validationGates: DEFAULT_IQ_VALIDATION_GATES,
  });

  const app = express();
  app.set('trust proxy', true);
  app.disable('x-powered-by');
  app.use((_req: Request, res: Response, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  const defaultJsonParser = express.json({ limit: '1mb' });
  app.use((req: Request, res: Response, next) => {
    const isLargeUploadRoute =
      req.method === 'POST' &&
      (req.path === '/api/admin/payments/config' ||
        /^\/api\/invoices\/[^/]+\/proof$/.test(req.path));
    if (isLargeUploadRoute) {
      next();
      return;
    }
    defaultJsonParser(req, res, next);
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    const storeStatus = store.getStatus();
    res.json({
      ok: true,
      service: 'lulusaja-api',
      persistenceMode: storeStatus.persistenceMode,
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
  app.get('/api/questions/published', (req: Request, res: Response) => {
    const category = String(req.query.category || '').toUpperCase();
    const page = Math.max(1, Number(req.query.page || 1) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.limit || 60) || 60));

    const filtered =
      category === 'TWK' || category === 'TIU' || category === 'TKP'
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
      count: publicCatalog.length,
      questions: publicCatalog,
    });
  });

  // Separate learning-mode practice endpoint (explicitly labeled non-confidential study pool)
  // Requests for premium pool (?pool=premium) enforce server-side subscription entitlement.
  app.get('/api/questions/learning', attachOptionalAuth, (req: AuthenticatedRequest, res: Response) => {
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

  // Daily Free Quota (WIB / Asia/Jakarta) & Actor Identity Helpers
  const ANON_TOKEN_REGEX = /^[a-zA-Z0-9_-]{16,96}$/;

  interface QuotaActor {
    actorType: QuotaActorType;
    actorKeyHash: string;
    ownerUserId: string;
    actorLabel: string;
    userEmail?: string;
    anonToken?: string;
  }

  function resolveQuotaActor(req: AuthenticatedRequest, res?: Response): QuotaActor {
    if (req.authUser?.uid) {
      const hash = hashUserKey(`uid:${req.authUser.uid}`);
      return {
        actorType: 'user',
        actorKeyHash: hash,
        ownerUserId: req.authUser.uid,
        actorLabel: req.authUser.email || `uid:${req.authUser.uid.slice(0, 8)}`,
        userEmail: req.authUser.email,
      };
    }
    const headerToken = String(req.headers['x-anon-session'] || '').trim();
    const anonToken = ANON_TOKEN_REGEX.test(headerToken)
      ? headerToken
      : `anon-${crypto.randomBytes(16).toString('hex')}`;
    if (res && !res.headersSent) {
      res.setHeader('x-anon-session', anonToken);
    }
    const hash = hashUserKey(`anon:${anonToken}`);
    return {
      actorType: 'guest',
      actorKeyHash: hash,
      ownerUserId: `guest:${hash}`,
      actorLabel: `Tamu (${hash.slice(0, 8)})`,
      anonToken,
    };
  }

  async function getEffectiveQuotaConfig(): Promise<QuotaSettingsConfig> {
    const saved = await store.getQuotaSettings();
    const base = saved ?? createDefaultQuotaSettings();
    const plans = await store.getPlansConfig();
    const freePlan = plans?.find((p) => p.id === 'FREE');
    const dailyLimit =
      typeof saved?.dailyFreeQuestionLimit === 'number' && saved.dailyFreeQuestionLimit >= 0
        ? saved.dailyFreeQuestionLimit
        : typeof freePlan?.dailyQuestionLimit === 'number'
          ? freePlan.dailyQuestionLimit
          : DAILY_FREE_QUESTION_LIMIT_DEFAULT;
    const maxFreeSim = Math.max(
      1,
      Math.min(dailyLimit || DAILY_FREE_QUESTION_LIMIT_DEFAULT, base.maxFreeSimQuestions ?? dailyLimit)
    );
    return {
      ...base,
      dailyFreeQuestionLimit: dailyLimit,
      maxFreeSimQuestions: maxFreeSim,
      resetTimezone: 'Asia/Jakarta',
    };
  }

  async function resolveUserTierForQuota(authUser?: AuthenticatedRequest['authUser']): Promise<{
    tier: 'FREE' | 'PREMIUM' | 'PRO_AI' | 'OWNER_LIFETIME';
    subscriptionExpiresAt: string | null;
  }> {
    if (!authUser) {
      return { tier: 'FREE', subscriptionExpiresAt: null };
    }
    if (authUser.isPrimaryOwner || authUser.isSuperAdmin) {
      return { tier: 'OWNER_LIFETIME', subscriptionExpiresAt: null };
    }
    const nowMs = Date.now();
    // 1. Check server-side persistent entitlement (approved invoice or admin activation)
    const persistedEnt = await store.getUserEntitlement(authUser.uid);
    if (
      persistedEnt &&
      persistedEnt.status === 'active' &&
      (persistedEnt.tier === 'PREMIUM' || persistedEnt.tier === 'PRO_AI')
    ) {
      const expMs = persistedEnt.expiresAt ? Date.parse(persistedEnt.expiresAt) : Infinity;
      if (Number.isNaN(expMs) || expMs > nowMs) {
        return {
          tier: persistedEnt.tier,
          subscriptionExpiresAt: persistedEnt.expiresAt || null,
        };
      }
    }
    // 2. Fallback to verified Firebase Auth custom claims
    const baseEnt = resolveRequestEntitlement(authUser);
    if (baseEnt.tier === 'PRO_AI' || baseEnt.tier === 'PREMIUM') {
      return {
        tier: baseEnt.tier,
        subscriptionExpiresAt: authUser.subscriptionExpiresAt ?? null,
      };
    }
    return { tier: 'FREE', subscriptionExpiresAt: null };
  }

  async function buildActorQuotaStatus(actor: QuotaActor, authUser?: AuthenticatedRequest['authUser']): Promise<QuotaStatusDTO> {
    const [cfg, tierInfo] = await Promise.all([
      getEffectiveQuotaConfig(),
      resolveUserTierForQuota(authUser),
    ]);
    const dateKey = getWibDateKey();
    const ledger = await store.getDailyQuotaLedger(actor.actorKeyHash, dateKey);
    return buildQuotaStatus({
      actorType: actor.actorType,
      actorKeyHash: actor.actorKeyHash,
      servedCountToday: ledger?.questionIds.length ?? 0,
      dailyFreeLimit: cfg.dailyFreeQuestionLimit,
      tier: tierInfo.tier,
      subscriptionExpiresAt: tierInfo.subscriptionExpiresAt,
      anonToken: actor.anonToken,
    });
  }

  function sanitizePracticeQuestion(
    q: Question,
    revealedAnswer?: StoredPracticeSessionAnswer
  ) {
    const publicOnly = stripQuestionSecrets(q, false).publicQuestion;
    if (!revealedAnswer || !revealedAnswer.selectedKey) {
      return publicOnly;
    }
    return {
      ...publicOnly,
      correctKey: q.correctKey ?? null,
      detailedExplanation: q.detailedExplanation,
      quickTip: q.quickTip,
      underlyingConcept: q.underlyingConcept,
      optionFeedback: q.options.map((o) => ({
        key: o.key,
        score: o.score,
        explanation: o.explanation,
      })),
    };
  }

  function canAccessPracticeSession(
    req: AuthenticatedRequest,
    actor: QuotaActor,
    session: StoredPracticeSession
  ): boolean {
    if (req.authUser?.isAdmin || req.authUser?.isSuperAdmin) return true;
    if (session.actorKeyHash === actor.actorKeyHash) return true;
    if (req.authUser?.uid && session.userId === req.authUser.uid) return true;
    const providedToken = String(req.headers['x-exam-session-token'] || '');
    if (providedToken) {
      const a = Buffer.from(providedToken, 'utf8');
      const b = Buffer.from(session.sessionAccessToken, 'utf8');
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true;
    }
    return false;
  }

  function capCategoryCounts(
    counts: Record<ExamCategory, number>,
    maxTotal: number
  ): Record<ExamCategory, number> {
    const cap = Math.max(0, Math.floor(maxTotal));
    const total = (counts.TWK || 0) + (counts.TIU || 0) + (counts.TKP || 0);
    if (total <= cap) return { ...counts };
    if (cap === 0) return { TWK: 0, TIU: 0, TKP: 0 };

    const cats: ExamCategory[] = ['TWK', 'TIU', 'TKP'];
    const result: Record<ExamCategory, number> = { TWK: 0, TIU: 0, TKP: 0 };
    const fractions: Array<{ cat: ExamCategory; frac: number }> = [];
    let assigned = 0;

    for (const cat of cats) {
      const exact = ((counts[cat] || 0) * cap) / total;
      const floored = Math.floor(exact);
      result[cat] = floored;
      assigned += floored;
      fractions.push({ cat, frac: exact - floored });
    }
    fractions.sort((a, b) => b.frac - a.frac);
    let idx = 0;
    while (assigned < cap && idx < fractions.length * 3) {
      const c = fractions[idx % fractions.length].cat;
      if (result[c] < (counts[c] || 0)) {
        result[c] += 1;
        assigned += 1;
      }
      idx += 1;
    }
    return result;
  }

  // Real backend quota status endpoint (WIB / Asia/Jakarta reset)
  app.get('/api/quota/status', attachOptionalAuth, async (req: AuthenticatedRequest, res: Response) => {
    const actor = resolveQuotaActor(req, res);
    const quota = await buildActorQuotaStatus(actor, req.authUser);
    res.json({ quota, serverNowMs: Date.now() });
  });

  // Aggregated active/incomplete sessions for Dashboard "Lanjutkan Belajar"
  app.get('/api/sessions/active', attachOptionalAuth, async (req: AuthenticatedRequest, res: Response) => {
    const actor = resolveQuotaActor(req, res);
    const nowMs = Date.now();
    const sessions: ActiveSessionSummaryDTO[] = [];

    // 1. Active CAT / Tryout sessions
    const examSessions = await store.listExamSessionsForUser(actor.ownerUserId);
    for (const s of examSessions) {
      if (s.submitted) continue;
      if (nowMs >= s.endsAtMs) {
        // Lazily auto-finalize expired sessions idempotently
        s.submitted = true;
        s.submittedAtMs = s.endsAtMs;
        s.result = evaluateExamSession({
          resultId: `res-${crypto.randomBytes(6).toString('hex')}`,
          sessionId: s.sessionId,
          packageId: s.packageId,
          packageTitle: s.packageTitle,
          questions: s.questions,
          answers: s.answers,
          config: s.configSnapshot,
          durationSeconds: s.durationSeconds,
          timeTakenSeconds: s.durationSeconds,
        });
        await store.saveExamSession(s);
        await store.saveExamResult(s.result);
        continue;
      }
      const total = s.publicQuestions.length || 1;
      const answerVals = Object.values(s.answers || {});
      const answeredCount = answerVals.filter((a) => Boolean(a.selectedKey)).length;
      const flaggedCount = answerVals.filter((a) => Boolean(a.uncertain)).length;
      const pkg = INITIAL_EXAM_PACKAGES.find((p) => p.id === s.packageId);
      const isTryout = pkg && (pkg.type === 'Nasional' || pkg.type === 'Bulanan' || pkg.type === 'Harian' || pkg.type === 'Premium');
      sessions.push({
        sessionId: s.sessionId,
        sessionKind: isTryout ? 'tryout' : 'cat',
        packageId: s.packageId,
        packageTitle: s.packageTitle,
        category: pkg?.categoryFocus || 'SKD Lengkap',
        answeredCount,
        totalQuestions: s.publicQuestions.length,
        flaggedCount,
        currentIndex: s.currentIndex || 0,
        isTimed: true,
        startedAtMs: s.startedAtMs,
        endsAtMs: s.endsAtMs,
        remainingSeconds: Math.max(0, Math.floor((s.endsAtMs - nowMs) / 1000)),
        serverNowMs: nowMs,
        updatedAtMs: s.startedAtMs,
        progressPercent: Math.round((answeredCount / total) * 100),
      });
    }

    // 2. Active Practice / Diagnostic sessions
    const practiceSessions = await store.listActivePracticeSessionsForActor(actor.actorKeyHash);
    for (const p of practiceSessions) {
      const total = p.questionIds.length || 1;
      const vals = Object.values(p.answers || {});
      const answeredCount = vals.filter((a) => Boolean(a.selectedKey)).length;
      const flaggedCount = vals.filter((a) => Boolean(a.flagged)).length;
      sessions.push({
        sessionId: p.sessionId,
        sessionKind: p.mode,
        packageId: `practice-${p.mode}`,
        packageTitle: p.title,
        category: p.category,
        answeredCount,
        totalQuestions: p.questionIds.length,
        flaggedCount,
        currentIndex: p.currentIndex || 0,
        isTimed: false,
        startedAtMs: p.startedAtMs,
        endsAtMs: null,
        remainingSeconds: null,
        serverNowMs: nowMs,
        updatedAtMs: p.updatedAtMs,
        progressPercent: Math.round((answeredCount / total) * 100),
      });
    }

    // 3. Active Intelligence Test attempt (for signed-in user or matching guest token)
    try {
      const intelAttemptIdQuery = String(req.query.intelAttemptId || '').trim();
      const intelAttemptToken = String(req.headers['x-attempt-token'] || '').trim();
      const candidates = req.authUser?.uid
        ? (await store.listIntelligenceAttempts()).filter((a) => !a.isGuest && a.userId === req.authUser!.uid && !a.submitted)
        : intelAttemptIdQuery
          ? [await store.getIntelligenceAttempt(intelAttemptIdQuery)].filter(
              (a): a is NonNullable<typeof a> =>
                Boolean(a && !a.submitted && intelAttemptToken && a.attemptToken === intelAttemptToken)
            )
          : [];
      for (const a of candidates) {
        const endsMs = a.endsAtMs;
        if (Number.isFinite(endsMs) && nowMs >= endsMs) continue;
        const ansValues = Object.values(a.answers || {});
        const answeredCount = ansValues.filter((r) => Boolean(r.selectedOptionId)).length;
        const flaggedCount = ansValues.filter((r) => Boolean(r.flagged)).length;
        const latestAnsMs = ansValues.reduce((max, r) => Math.max(max, Date.parse(r.savedAt) || 0), 0);
        const total = a.questionIds.length || 1;
        sessions.push({
          sessionId: a.attemptId,
          sessionKind: 'intelligence',
          packageId: 'intelligence-test',
          packageTitle: 'LulusAja Intelligence Test',
          category: 'Asesmen Kognitif',
          answeredCount,
          totalQuestions: a.questionIds.length,
          flaggedCount,
          currentIndex: a.currentIndex || 0,
          isTimed: true,
          startedAtMs: a.startedAtMs || nowMs,
          endsAtMs: Number.isFinite(endsMs) ? endsMs : null,
          remainingSeconds: Number.isFinite(endsMs) ? Math.max(0, Math.floor((endsMs - nowMs) / 1000)) : null,
          serverNowMs: nowMs,
          updatedAtMs: latestAnsMs || a.startedAtMs || nowMs,
          progressPercent: Math.round((answeredCount / total) * 100),
        });
      }
    } catch {
      // Ignore intelligence lookup errors so core sessions still load
    }

    sessions.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    res.json({ sessions, serverNowMs: nowMs, anonToken: actor.anonToken });
  });

  // Persistent Practice & Diagnostic Session APIs (auto-save, anti-reset, atomic daily quota)
  const startPracticeSchema = z.object({
    mode: z.enum(['practice', 'diagnostic']).default('practice'),
    title: z.string().min(2).max(120).optional(),
    category: z.enum(['ALL', 'TWK', 'TIU', 'TKP']).default('ALL'),
    questionIds: z.array(z.string().min(1).max(128)).max(50).optional(),
    desiredCount: z.number().int().min(1).max(30).default(10),
    resumeSessionId: z.string().min(1).max(128).optional(),
  });

  app.post('/api/practice/start', attachOptionalAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = startPracticeSchema.safeParse(req.body || {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Permintaan memulai latihan tidak valid.' });
      return;
    }
    const actor = resolveQuotaActor(req, res);
    const { mode, category, desiredCount, resumeSessionId } = parsed.data;

    // Resume existing session without charging quota again
    if (resumeSessionId) {
      const existing = await store.getPracticeSession(resumeSessionId);
      if (existing && canAccessPracticeSession(req, actor, existing)) {
        const questions = existing.questionIds
          .map((id) => publishedQuestionBank.find((q) => q.id === id))
          .filter((q): q is Question => Boolean(q))
          .map((q) => sanitizePracticeQuestion(q, existing.answers[q.id]));
        const quota = await buildActorQuotaStatus(actor, req.authUser);
        res.json({
          sessionToken: existing.sessionAccessToken,
          resumed: true,
          quota,
          session: {
            sessionId: existing.sessionId,
            mode: existing.mode,
            title: existing.title,
            category: existing.category,
            currentIndex: existing.currentIndex,
            status: existing.status,
            startedAtMs: existing.startedAtMs,
            updatedAtMs: existing.updatedAtMs,
            answers: existing.answers,
            questions,
          },
        });
        return;
      }
    }

    const [cfg, tierInfo] = await Promise.all([
      getEffectiveQuotaConfig(),
      resolveUserTierForQuota(req.authUser),
    ]);
    const isUnlimited = tierInfo.tier !== 'FREE';
    const dateKey = getWibDateKey();
    const ledgerBefore = await store.getDailyQuotaLedger(actor.actorKeyHash, dateKey);
    const alreadyServedSet = new Set(ledgerBefore?.questionIds ?? []);

    const pool = selectConfidentialExamPool(publishedQuestionBank).filter((q) =>
      category === 'ALL' ? true : q.category === category
    );
    let candidateQuestions: Question[] = [];
    if (parsed.data.questionIds && parsed.data.questionIds.length > 0) {
      const idSet = new Set(parsed.data.questionIds);
      candidateQuestions = parsed.data.questionIds
        .map((id) => pool.find((q) => q.id === id) || publishedQuestionBank.find((q) => q.id === id))
        .filter((q): q is Question => Boolean(q && idSet.has(q.id)));
    } else if (mode === 'diagnostic') {
      const twk = pool.filter((q) => q.category === 'TWK').slice(0, 2);
      const tiu = pool.filter((q) => q.category === 'TIU').slice(0, 2);
      const tkp = pool.filter((q) => q.category === 'TKP').slice(0, 2);
      candidateQuestions = [...twk, ...tiu, ...tkp];
    } else {
      // Prioritize already-served questions first only when quota is exhausted? No — for fresh practice,
      // prefer unserved questions while quota remains, and only fall back cleanly.
      const unserved = pool.filter((q) => !alreadyServedSet.has(q.id));
      const served = pool.filter((q) => alreadyServedSet.has(q.id));
      candidateQuestions = [...unserved, ...served].slice(0, Math.max(desiredCount, 1));
    }

    if (candidateQuestions.length === 0) {
      res.status(404).json({ error: 'Tidak ada soal yang tersedia untuk kategori ini.' });
      return;
    }

    let selectedIds = candidateQuestions.map((q) => q.id);
    if (!isUnlimited) {
      const outcome = await store.consumeDailyQuotaAtomic({
        actorKeyHash: actor.actorKeyHash,
        actorType: actor.actorType,
        userEmail: actor.userEmail,
        dateKey,
        requestedIds: selectedIds,
        limit: cfg.dailyFreeQuestionLimit,
      });
      if (outcome.allowedIds.length === 0) {
        const quota = buildQuotaStatus({
          actorType: actor.actorType,
          actorKeyHash: actor.actorKeyHash,
          servedCountToday: outcome.usedCount,
          dailyFreeLimit: cfg.dailyFreeQuestionLimit,
          tier: tierInfo.tier,
          subscriptionExpiresAt: tierInfo.subscriptionExpiresAt,
          anonToken: actor.anonToken,
        });
        res.status(403).json({
          code: 'DAILY_QUOTA_EXHAUSTED',
          error: `Kamu sudah menggunakan ${cfg.dailyFreeQuestionLimit} soal gratis hari ini. Lanjutkan dengan LulusAja Premium atau tunggu reset 00.00 WIB.`,
          quota,
        });
        return;
      }
      selectedIds = outcome.allowedIds;
    }

    const selectedQuestions = selectedIds
      .map((id) => publishedQuestionBank.find((q) => q.id === id))
      .filter((q): q is Question => Boolean(q));

    const nowMs = Date.now();
    const session: StoredPracticeSession = {
      sessionId: `prac-${crypto.randomBytes(8).toString('hex')}`,
      sessionAccessToken: crypto.randomBytes(24).toString('hex'),
      mode,
      actorKeyHash: actor.actorKeyHash,
      userId: actor.ownerUserId,
      actorLabel: actor.actorLabel,
      title:
        parsed.data.title ||
        (mode === 'diagnostic'
          ? 'Tes Diagnostik Awal SKD'
          : category === 'ALL'
            ? 'Latihan Soal Campuran SKD'
            : `Latihan Soal ${category}`),
      category: category === 'ALL' ? 'SKD Lengkap' : category,
      questionIds: selectedQuestions.map((q) => q.id),
      questionVersions: Object.fromEntries(selectedQuestions.map((q) => [q.id, q.version || 1])),
      currentIndex: 0,
      answers: {},
      status: 'active',
      startedAtMs: nowMs,
      updatedAtMs: nowMs,
    };
    await store.savePracticeSession(session);
    const quota = await buildActorQuotaStatus(actor, req.authUser);

    res.json({
      sessionToken: session.sessionAccessToken,
      resumed: false,
      quota,
      session: {
        sessionId: session.sessionId,
        mode: session.mode,
        title: session.title,
        category: session.category,
        currentIndex: session.currentIndex,
        status: session.status,
        startedAtMs: session.startedAtMs,
        updatedAtMs: session.updatedAtMs,
        answers: session.answers,
        questions: selectedQuestions.map((q) => sanitizePracticeQuestion(q)),
      },
    });
  });

  app.get('/api/practice/session/:sessionId', attachOptionalAuth, async (req: AuthenticatedRequest, res: Response) => {
    const actor = resolveQuotaActor(req, res);
    const session = await store.getPracticeSession(req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Sesi latihan tidak ditemukan.' });
      return;
    }
    if (!canAccessPracticeSession(req, actor, session)) {
      res.status(403).json({ error: 'Akses ditolak: sesi latihan ini bukan milik Anda.' });
      return;
    }
    const questions = session.questionIds
      .map((id) => publishedQuestionBank.find((q) => q.id === id))
      .filter((q): q is Question => Boolean(q))
      .map((q) => sanitizePracticeQuestion(q, session.answers[q.id]));
    const quota = await buildActorQuotaStatus(actor, req.authUser);
    res.json({
      quota,
      session: {
        sessionId: session.sessionId,
        mode: session.mode,
        title: session.title,
        category: session.category,
        currentIndex: session.currentIndex,
        status: session.status,
        startedAtMs: session.startedAtMs,
        updatedAtMs: session.updatedAtMs,
        answers: session.answers,
        questions,
      },
    });
  });

  const savePracticeSchema = z.object({
    sessionId: z.string().min(1).max(128),
    questionId: z.string().min(1).max(128).optional(),
    selectedKey: z.enum(['A', 'B', 'C', 'D', 'E']).nullable().optional(),
    flagged: z.boolean().optional(),
    currentIndex: z.number().int().min(0).max(200).optional(),
    clientSeq: z.number().int().min(1).max(10_000_000).optional(),
  });

  app.post('/api/practice/save', attachOptionalAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = savePracticeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data penyimpanan latihan tidak valid.' });
      return;
    }
    const actor = resolveQuotaActor(req, res);
    const session = await store.getPracticeSession(parsed.data.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Sesi latihan tidak ditemukan.' });
      return;
    }
    if (!canAccessPracticeSession(req, actor, session)) {
      res.status(403).json({ error: 'Akses ditolak.' });
      return;
    }
    if (session.status !== 'active') {
      res.status(409).json({ error: 'Sesi latihan sudah selesai.' });
      return;
    }
    if (!parsed.data.questionId) {
      if (typeof parsed.data.currentIndex === 'number') {
        session.currentIndex = Math.max(
          0,
          Math.min(Math.max(0, session.questionIds.length - 1), parsed.data.currentIndex)
        );
        session.updatedAtMs = Date.now();
        await store.savePracticeSession(session);
      }
      res.json({ ok: true, savedAt: new Date().toISOString(), currentIndex: session.currentIndex });
      return;
    }
    if (!session.questionIds.includes(parsed.data.questionId)) {
      res.status(400).json({ error: 'ID soal tidak sesuai dengan sesi latihan ini.' });
      return;
    }
    const existingAns = session.answers[parsed.data.questionId];
    const nowIso = new Date().toISOString();
    const answerRecord: StoredPracticeSessionAnswer = {
      questionId: parsed.data.questionId,
      selectedKey:
        parsed.data.selectedKey !== undefined ? parsed.data.selectedKey : (existingAns?.selectedKey ?? null),
      flagged: parsed.data.flagged !== undefined ? parsed.data.flagged : (existingAns?.flagged ?? false),
      isCorrect: existingAns?.isCorrect,
      earnedScore: existingAns?.earnedScore,
      savedAt: nowIso,
      clientSeq: parsed.data.clientSeq ?? ((existingAns?.clientSeq ?? 0) + 1),
    };
    const saveRes = await store.savePracticeAnswer(
      session.sessionId,
      answerRecord,
      parsed.data.currentIndex
    );
    if (!saveRes.saved && saveRes.reason === 'STALE_WRITE') {
      res.json({ ok: true, staleIgnored: true, clientSeq: saveRes.clientSeq });
      return;
    }
    if (!saveRes.saved) {
      res.status(409).json({ error: 'Gagal menyimpan jawaban latihan.', reason: saveRes.reason });
      return;
    }
    res.json({ ok: true, savedAt: nowIso, clientSeq: saveRes.clientSeq });
  });

  app.post('/api/practice/check', attachOptionalAuth, async (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({
      sessionId: z.string().min(1).max(128).optional(),
      questionId: z.string().min(1).max(128),
      selectedKey: z.enum(['A', 'B', 'C', 'D', 'E']),
      flagged: z.boolean().optional(),
      currentIndex: z.number().int().min(0).max(200).optional(),
      clientSeq: z.number().int().min(1).max(10_000_000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Permintaan pemeriksaan jawaban tidak valid.' });
      return;
    }
    const actor = resolveQuotaActor(req, res);
    const q = publishedQuestionBank.find((item) => item.id === parsed.data.questionId);
    if (!q) {
      res.status(404).json({ error: 'Soal tidak ditemukan.' });
      return;
    }

    const [cfg, tierInfo] = await Promise.all([
      getEffectiveQuotaConfig(),
      resolveUserTierForQuota(req.authUser),
    ]);
    if (tierInfo.tier === 'FREE') {
      const outcome = await store.consumeDailyQuotaAtomic({
        actorKeyHash: actor.actorKeyHash,
        actorType: actor.actorType,
        userEmail: actor.userEmail,
        dateKey: getWibDateKey(),
        requestedIds: [q.id],
        limit: cfg.dailyFreeQuestionLimit,
      });
      if (outcome.allowedIds.length === 0) {
        const quota = buildQuotaStatus({
          actorType: actor.actorType,
          actorKeyHash: actor.actorKeyHash,
          servedCountToday: outcome.usedCount,
          dailyFreeLimit: cfg.dailyFreeQuestionLimit,
          tier: tierInfo.tier,
          subscriptionExpiresAt: tierInfo.subscriptionExpiresAt,
          anonToken: actor.anonToken,
        });
        res.status(403).json({
          code: 'DAILY_QUOTA_EXHAUSTED',
          error: `Kamu sudah menggunakan ${cfg.dailyFreeQuestionLimit} soal gratis hari ini. Lanjutkan persiapan dengan LulusAja Premium.`,
          quota,
        });
        return;
      }
    }

    const opt = q.options.find((o) => o.key === parsed.data.selectedKey);
    if (!opt) {
      res.status(400).json({ error: 'Pilihan jawaban tidak valid.' });
      return;
    }
    const earnedScore = q.category === 'TKP' ? opt.score : opt.key === q.correctKey ? 5 : 0;
    const isCorrect = q.category === 'TKP' ? earnedScore >= 4 : opt.key === q.correctKey;

    if (parsed.data.sessionId) {
      const session = await store.getPracticeSession(parsed.data.sessionId);
      if (session && canAccessPracticeSession(req, actor, session) && session.status === 'active') {
        const prev = session.answers[q.id];
        await store.savePracticeAnswer(
          session.sessionId,
          {
            questionId: q.id,
            selectedKey: parsed.data.selectedKey,
            flagged: parsed.data.flagged ?? prev?.flagged ?? false,
            isCorrect,
            earnedScore,
            savedAt: new Date().toISOString(),
            clientSeq: parsed.data.clientSeq ?? ((prev?.clientSeq ?? 0) + 1),
          },
          parsed.data.currentIndex
        );
      }
    }

    const quota = await buildActorQuotaStatus(actor, req.authUser);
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
      quota,
    });
  });

  app.post('/api/practice/complete', attachOptionalAuth, async (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({ sessionId: z.string().min(1).max(128) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'ID sesi latihan tidak valid.' });
      return;
    }
    const actor = resolveQuotaActor(req, res);
    const session = await store.getPracticeSession(parsed.data.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Sesi latihan tidak ditemukan.' });
      return;
    }
    if (!canAccessPracticeSession(req, actor, session)) {
      res.status(403).json({ error: 'Akses ditolak.' });
      return;
    }
    if (session.status !== 'completed') {
      session.status = 'completed';
      session.completedAtMs = Date.now();
      session.updatedAtMs = Date.now();
      await store.savePracticeSession(session);
    }
    res.json({ ok: true, sessionId: session.sessionId, status: session.status });
  });

  // Single-question learning-mode grading endpoint (enforces daily free quota atomically for FREE users)
  app.post('/api/questions/check', attachOptionalAuth, async (req: AuthenticatedRequest, res: Response) => {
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
    const actor = resolveQuotaActor(req, res);
    const [cfg, tierInfo] = await Promise.all([
      getEffectiveQuotaConfig(),
      resolveUserTierForQuota(req.authUser),
    ]);
    if (tierInfo.tier === 'FREE') {
      const outcome = await store.consumeDailyQuotaAtomic({
        actorKeyHash: actor.actorKeyHash,
        actorType: actor.actorType,
        userEmail: actor.userEmail,
        dateKey: getWibDateKey(),
        requestedIds: [q.id],
        limit: cfg.dailyFreeQuestionLimit,
      });
      if (outcome.allowedIds.length === 0) {
        const quota = buildQuotaStatus({
          actorType: actor.actorType,
          actorKeyHash: actor.actorKeyHash,
          servedCountToday: outcome.usedCount,
          dailyFreeLimit: cfg.dailyFreeQuestionLimit,
          tier: tierInfo.tier,
          subscriptionExpiresAt: tierInfo.subscriptionExpiresAt,
          anonToken: actor.anonToken,
        });
        res.status(403).json({
          code: 'DAILY_QUOTA_EXHAUSTED',
          error: `Kamu sudah menggunakan ${cfg.dailyFreeQuestionLimit} soal gratis hari ini. Lanjutkan persiapan dengan LulusAja Premium.`,
          quota,
        });
        return;
      }
    }
    const opt = q.options.find((o) => o.key === parsed.data.selectedKey);
    if (!opt) {
      res.status(400).json({ error: 'Pilihan jawaban tidak valid.' });
      return;
    }
    const earnedScore = q.category === 'TKP' ? opt.score : opt.key === q.correctKey ? 5 : 0;
    const isCorrect = q.category === 'TKP' ? earnedScore >= 4 : opt.key === q.correctKey;
    const quota = await buildActorQuotaStatus(actor, req.authUser);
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
      quota,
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
    const existingIdx = publishedQuestionBank.findIndex((q) => q.id === publishedItem.id);
    if (existingIdx >= 0) {
      publishedQuestionBank[existingIdx] = publishedItem;
    } else {
      publishedQuestionBank = [publishedItem, ...publishedQuestionBank];
    }
    publishedBankVersion = new Date().toISOString();
    await store.savePublishedBank(publishedQuestionBank, publishedBankVersion, actor);
    await recordPipelineLog({
      jobType: 'publish',
      status: 'success',
      summary: `Soal ${publishedItem.id} (${publishedItem.category} - ${publishedItem.subcategory}) disetujui & disimpan sebagai versi ${publishedBankVersion}.`,
      actor,
    });
    res.json({
      ok: true,
      bankVersion: publishedBankVersion,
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

    const actor = resolveQuotaActor(req, res);
    const [quotaCfg, tierInfo] = await Promise.all([
      getEffectiveQuotaConfig(),
      resolveUserTierForQuota(req.authUser),
    ]);
    const isUnlimited = tierInfo.tier !== 'FREE';

    // Strict full 110-question SKD simulation gate (Premium / Pro AI / Owner Lifetime only)
    if (isFull110Package(pkg.id, pkg.questionCount) && !isUnlimited) {
      res.status(403).json({
        code: 'PREMIUM_REQUIRED',
        error: 'Simulasi penuh 110 soal hanya tersedia untuk pengguna LulusAja Premium, Pro AI, atau Owner Lifetime.',
        requiredTier: 'PREMIUM',
      });
      return;
    }

    // Server-side package eligibility check (respects persisted server entitlements + OWNER_LIFETIME)
    if (pkg.isPremium && !isUnlimited) {
      const pkgAuth = authorizeExamPackage(pkg, req.authUser);
      if (!pkgAuth.allowed) {
        res.status(pkgAuth.statusCode).json({ error: pkgAuth.reason, requiredTier: 'PREMIUM' });
        return;
      }
    }

    const confidentialPool = selectConfidentialExamPool(publishedQuestionBank, pkg.id);
    if (isUnlimited) {
      const countCheck = validatePackageCategoryCounts(pkg, confidentialPool);
      if (!countCheck.valid) {
        res.status(422).json({
          error: countCheck.message,
          availableByCategory: countCheck.availableByCategory,
          shortfallByCategory: countCheck.shortfallByCategory,
        });
        return;
      }
    }

    // Cap free simulation packages to remaining daily WIB quota (max maxFreeSimQuestions, default 10)
    const dateKey = getWibDateKey();
    let targetCounts = { ...pkg.countsByCategory };
    let freeSimulationCapped = false;
    let remainingBefore = quotaCfg.dailyFreeQuestionLimit;

    if (!isUnlimited) {
      const ledgerBefore = await store.getDailyQuotaLedger(actor.actorKeyHash, dateKey);
      const usedBefore = ledgerBefore?.questionIds.length ?? 0;
      remainingBefore = Math.max(0, quotaCfg.dailyFreeQuestionLimit - usedBefore);
      const maxAllowedNow = Math.min(remainingBefore, quotaCfg.maxFreeSimQuestions);
      if (maxAllowedNow <= 0) {
        const quota = buildQuotaStatus({
          actorType: actor.actorType,
          actorKeyHash: actor.actorKeyHash,
          servedCountToday: usedBefore,
          dailyFreeLimit: quotaCfg.dailyFreeQuestionLimit,
          tier: tierInfo.tier,
          subscriptionExpiresAt: tierInfo.subscriptionExpiresAt,
          anonToken: actor.anonToken,
        });
        res.status(403).json({
          code: 'DAILY_QUOTA_EXHAUSTED',
          error: `Kamu sudah menggunakan ${quotaCfg.dailyFreeQuestionLimit} soal gratis hari ini. Upgrade ke LulusAja Premium untuk latihan tanpa batas.`,
          quota,
        });
        return;
      }
      if (pkg.questionCount > maxAllowedNow) {
        targetCounts = capCategoryCounts(pkg.countsByCategory, maxAllowedNow);
        freeSimulationCapped = true;
      }
    }

    let rawQuestions = buildQuestionSetForPackage(
      targetCounts,
      pkg.randomizeQuestions,
      confidentialPool,
      pkg.id
    );

    if (!isUnlimited) {
      const outcome = await store.consumeDailyQuotaAtomic({
        actorKeyHash: actor.actorKeyHash,
        actorType: actor.actorType,
        userEmail: actor.userEmail,
        dateKey,
        requestedIds: rawQuestions.map((q) => q.id),
        limit: quotaCfg.dailyFreeQuestionLimit,
      });
      if (outcome.allowedIds.length === 0) {
        const quota = buildQuotaStatus({
          actorType: actor.actorType,
          actorKeyHash: actor.actorKeyHash,
          servedCountToday: outcome.usedCount,
          dailyFreeLimit: quotaCfg.dailyFreeQuestionLimit,
          tier: tierInfo.tier,
          subscriptionExpiresAt: tierInfo.subscriptionExpiresAt,
          anonToken: actor.anonToken,
        });
        res.status(403).json({
          code: 'DAILY_QUOTA_EXHAUSTED',
          error: `Kamu sudah menggunakan ${quotaCfg.dailyFreeQuestionLimit} soal gratis hari ini. Upgrade ke LulusAja Premium untuk latihan tanpa batas.`,
          quota,
        });
        return;
      }
      const allowedSet = new Set(outcome.allowedIds);
      rawQuestions = rawQuestions.filter((q) => allowedSet.has(q.id));
    }

    if (rawQuestions.length === 0) {
      res.status(422).json({ error: 'Bank soal aktif belum cukup untuk memulai paket simulasi ini.' });
      return;
    }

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
    const durationSeconds = freeSimulationCapped
      ? Math.max(300, Math.round((pkg.durationMinutes * 60 * rawQuestions.length) / Math.max(1, pkg.questionCount)))
      : pkg.durationMinutes * 60;
    const endsAtMs = startedAtMs + durationSeconds * 1000;
    // Always derive session owner from verified Firebase token or hashed anonymous session key
    const verifiedOwnerId = actor.ownerUserId;

    const session: ServerExamSession = {
      sessionId,
      sessionAccessToken,
      packageId: pkg.id,
      packageTitle: freeSimulationCapped
        ? `${pkg.title} (${rawQuestions.length} Soal Gratis)`
        : pkg.title,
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
    const quota = await buildActorQuotaStatus(actor, req.authUser);

    res.json({
      sessionToken: sessionAccessToken,
      freeSimulationCapped,
      quota,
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

    // Auto-submit if server clock passed deadline (idempotent)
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
      await store.saveExamResult(session.result);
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

    // Navigation-only update (persist last viewed question index)
    if (!parsed.data.questionId) {
      if (typeof parsed.data.currentIndex === 'number') {
        session.currentIndex = Math.min(
          Math.max(0, session.publicQuestions.length - 1),
          Math.max(0, parsed.data.currentIndex)
        );
        await store.saveExamSession(session);
      }
      res.json({ ok: true, serverNowMs: Date.now(), endsAtMs: session.endsAtMs, currentIndex: session.currentIndex });
      return;
    }

    const questionExists = session.publicQuestions.some(
      (q) => q.id === parsed.data.questionId
    );
    if (!questionExists) {
      res.status(400).json({ error: 'ID soal tidak sesuai dengan sesi ini.' });
      return;
    }

    const savedAtMs = parsed.data.savedAtMs ?? Date.now();
    const answerRecord: ExamAnswerRecord = {
      questionId: parsed.data.questionId,
      selectedKey: parsed.data.selectedKey ?? null,
      uncertain: parsed.data.uncertain,
      timeSpentSeconds: parsed.data.timeSpentSeconds,
      savedAt: new Date(savedAtMs).toISOString(),
    };

    const result = await store.saveExamAnswer(session.sessionId, answerRecord, {
      clientSeq: parsed.data.clientSeq,
      savedAtMs,
      currentIndex: parsed.data.currentIndex,
    });
    if (!result.saved && result.reason === 'STALE_WRITE') {
      res.json({
        ok: true,
        staleIgnored: true,
        clientSeq: result.clientSeq,
        serverNowMs: Date.now(),
        endsAtMs: session.endsAtMs,
      });
      return;
    }
    if (!result.saved) {
      res.status(409).json({
        error: result.reason === 'EXPIRED' ? 'Waktu ujian telah habis di server.' : 'Ujian sudah dikumpulkan.',
        expired: result.reason === 'EXPIRED',
      });
      return;
    }
    res.json({
      ok: true,
      clientSeq: result.clientSeq,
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
    await store.saveExamResult(session.result);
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

    // Owner bypasses subscription paywall, while still respecting configurable infrastructure budget & daily limit
    const dailyCap = entitlement.isSuperAdmin ? aiGovernanceConfig.ownerDailyLimit : 40;
    const dateKey = todayKeyServer();
    const quotaCheck = await store.recordAiUsage({
      dateKey,
      userKey: clientKey,
      userCountDelta: 1,
      globalBudgetUsd: aiGovernanceConfig.globalDailyBudgetUsd,
      userDailyCap: dailyCap,
    });
    if (!quotaCheck.allowed) {
      res.status(429).json({
        error:
          quotaCheck.reason === 'GLOBAL_BUDGET'
            ? `Batas anggaran harian AI global ($${aiGovernanceConfig.globalDailyBudgetUsd.toFixed(2)}) telah tercapai untuk melindungi biaya infrastruktur.`
            : entitlement.isSuperAdmin
              ? `Batas infrastruktur AI pemilik (${dailyCap} panggilan/hari) tercapai. Anda dapat menyesuaikannya di Kontrol Owner & AI.`
              : `Kuota AI Tutor harian Anda (${dailyCap} pertanyaan/hari) telah tercapai. Coba lagi besok.`,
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

    const { message, actionType, questionId, selectedKey, history } = parsed.data;
    const verifiedQuestion = questionId
      ? publishedQuestionBank.find((q) => q.id === questionId)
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

    // Request deduplication & response caching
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

    activeAiRequests += 1;
    const callPromise = (async () => {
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
      const inTok = estimateTokens(systemInstruction + inputPrompt);
      const outTok = estimateTokens(text);
      await store.recordAiUsage({
        dateKey,
        userKey: clientKey,
        callsDelta: 1,
        inputTokensDelta: inTok,
        outputTokensDelta: outTok,
        costUsdDelta: estimateCostUsd(inTok, outTok),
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

  // --- V5 Commercial Plans, Payment Config, Invoices & Manual Admin Verification ---
  const defaultTryoutEvents: TryoutEventConfig[] = [
    {
      id: 'evt-skd-kilat-mingguan',
      title: 'Tryout SKD Kilat Terjadwal',
      packageId: INITIAL_EXAM_PACKAGES[0].id,
      scheduleLabel: 'Terbuka setiap akhir pekan',
      startsAt: '2026-12-28T00:00:00.000Z',
      endsAt: '2027-01-31T23:59:59.000Z',
      isActive: true,
      isPremium: false,
      description: 'Simulasi berwaktu dengan evaluasi otomatis dan sertifikat partisipasi LulusAja.',
      updatedAt: new Date().toISOString(),
    },
  ];

  async function loadPlans(): Promise<SubscriptionPlanConfig[]> {
    const saved = await store.getPlansConfig();
    if (saved && saved.length > 0) return saved;
    const defaults = createDefaultPlansConfig();
    await store.savePlansConfig(defaults);
    return defaults;
  }

  async function loadPaymentConfig(): Promise<PaymentSettingsConfig> {
    const saved = await store.getPaymentConfig();
    if (saved) return saved;
    const defaults = createDefaultPaymentConfig();
    await store.savePaymentConfig(defaults);
    return defaults;
  }

  async function loadTryoutEvents(): Promise<TryoutEventConfig[]> {
    const saved = await store.getTryoutEvents();
    if (saved && saved.length > 0) return saved;
    await store.saveTryoutEvents(defaultTryoutEvents);
    return defaultTryoutEvents;
  }

  async function loadLibraryItems(): Promise<DigitalLibraryItem[]> {
    const saved = await store.getLibraryItems();
    if (saved && saved.length > 0) return saved;
    await store.saveLibraryItems(INITIAL_DIGITAL_LIBRARY);
    return INITIAL_DIGITAL_LIBRARY;
  }

  const livePaymentsAllowed = () =>
    store.getStatus().isDurable || process.env.ALLOW_NON_DURABLE_PAYMENTS === 'true';

  app.get('/api/plans', async (_req: Request, res: Response) => {
    const plans = await loadPlans();
    res.json({
      plans,
      durableStorageReady: livePaymentsAllowed(),
      storageStatus: store.getStatus(),
    });
  });

  const planOptionSchema = z.object({
    durationDays: z.union([z.literal(0), z.literal(30), z.literal(90), z.literal(365)]),
    label: z.string().min(2).max(40),
    priceIdr: z.number().int().min(0).max(50_000_000),
    promoPriceIdr: z.number().int().min(0).max(50_000_000).nullable().optional(),
    active: z.boolean(),
  });

  const plansUpdateSchema = z.object({
    plans: z.array(
      z.object({
        id: z.enum(['FREE', 'PREMIUM', 'PRO_AI', 'SUPER_ADMIN']),
        name: z.string().min(2).max(60),
        tagline: z.string().min(2).max(160),
        description: z.string().min(2).max(400),
        badgeText: z.string().max(40).nullable().optional(),
        dailyAiLimit: z.number().int().min(0).max(2000),
        dailyQuestionLimit: z.number().int().min(0).max(1000).nullable().optional(),
        isActive: z.boolean().optional(),
        benefits: z.array(z.string().min(2).max(200)).min(1).max(20),
        options: z.array(planOptionSchema).min(1).max(4),
      })
    ).min(1).max(4),
  });

  app.post('/api/admin/plans', requireSuperAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = plansUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Format konfigurasi paket langganan tidak valid.' });
      return;
    }
    const actor = req.authUser?.email || 'SUPER_ADMIN';
    const nowIso = new Date().toISOString();
    const updated: SubscriptionPlanConfig[] = parsed.data.plans.map((p) => ({
      ...p,
      isOwnerOnly: p.id === 'SUPER_ADMIN',
      isActive: p.isActive ?? true,
      dailyQuestionLimit:
        p.id === 'FREE'
          ? (typeof p.dailyQuestionLimit === 'number' ? p.dailyQuestionLimit : DAILY_FREE_QUESTION_LIMIT_DEFAULT)
          : null,
      options: p.id === 'FREE' || p.id === 'SUPER_ADMIN'
        ? [{ durationDays: 0, label: 'Permanen', priceIdr: 0, active: true }]
        : p.options,
      updatedAt: nowIso,
      updatedBy: actor,
    }));
    await store.savePlansConfig(updated);

    // Keep FREE dailyQuestionLimit synced with quota_settings
    const freePlan = updated.find((p) => p.id === 'FREE');
    if (freePlan && typeof freePlan.dailyQuestionLimit === 'number') {
      const currentQuota = await getEffectiveQuotaConfig();
      await store.saveQuotaSettings({
        ...currentQuota,
        dailyFreeQuestionLimit: freePlan.dailyQuestionLimit,
        maxFreeSimQuestions: Math.min(currentQuota.maxFreeSimQuestions, freePlan.dailyQuestionLimit),
        updatedAt: nowIso,
        updatedBy: actor,
      });
    }

    await store.appendCommerceAuditLog({
      id: `caud-${Date.now()}-${crypto.randomInt(100, 999)}`,
      actor,
      action: 'Perbarui Konfigurasi Paket',
      detail: `Harga/benefit/kuota paket diperbarui (${updated.map((u) => u.id).join(', ')}). Invoice lama tetap memakai harga snapshot.`,
      createdAt: nowIso,
    });
    res.json({ ok: true, plans: updated });
  });

  // Admin Quota Settings, Usage Overview, Active/Recent Exam Sessions & Verified Subscription Management
  app.get('/api/admin/quota-settings', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
    const settings = await getEffectiveQuotaConfig();
    res.json({ settings, dateKeyWib: getWibDateKey() });
  });

  app.post('/api/admin/quota-settings', requireSuperAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({
      dailyFreeQuestionLimit: z.number().int().min(1).max(200),
      maxFreeSimQuestions: z.number().int().min(1).max(200),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Pengaturan batas kuota harian tidak valid (1–200).' });
      return;
    }
    const actor = req.authUser?.email || 'SUPER_ADMIN';
    const nowIso = new Date().toISOString();
    const saved: QuotaSettingsConfig = {
      dailyFreeQuestionLimit: parsed.data.dailyFreeQuestionLimit,
      maxFreeSimQuestions: Math.min(parsed.data.dailyFreeQuestionLimit, parsed.data.maxFreeSimQuestions),
      resetTimezone: 'Asia/Jakarta',
      updatedAt: nowIso,
      updatedBy: actor,
    };
    await store.saveQuotaSettings(saved);

    // Mirror dailyFreeQuestionLimit onto FREE plan card config
    const plans = await loadPlans();
    const nextPlans = plans.map((p) =>
      p.id === 'FREE' ? { ...p, dailyQuestionLimit: saved.dailyFreeQuestionLimit, updatedAt: nowIso, updatedBy: actor } : p
    );
    await store.savePlansConfig(nextPlans);

    await store.appendCommerceAuditLog({
      id: `caud-${Date.now()}-${crypto.randomInt(100, 999)}`,
      actor,
      action: 'Perbarui Kuota Harian Gratis',
      detail: `Batas harian: ${saved.dailyFreeQuestionLimit} soal/hari (maks simulasi gratis: ${saved.maxFreeSimQuestions}).`,
      createdAt: nowIso,
    });
    res.json({ ok: true, settings: saved });
  });

  app.get('/api/admin/quota-usage', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const dateKey = String(req.query.dateKey || getWibDateKey()).trim();
    const [cfg, ledgers] = await Promise.all([
      getEffectiveQuotaConfig(),
      store.listDailyQuotaLedgers(dateKey, 200),
    ]);
    const rows: DailyQuotaUsageAdminRow[] = ledgers.map((l) => ({
      actorKeyHash: l.actorKeyHash,
      actorType: l.actorType,
      userEmail: l.userEmail,
      dateKey: l.dateKey,
      usedCount: l.questionIds.length,
      limit: cfg.dailyFreeQuestionLimit,
      updatedAt: l.updatedAt,
    }));
    const exhaustedCount = rows.filter((r) => r.usedCount >= cfg.dailyFreeQuestionLimit).length;
    const totalServed = rows.reduce((sum, r) => sum + r.usedCount, 0);
    res.json({
      dateKey,
      dailyLimit: cfg.dailyFreeQuestionLimit,
      totalActors: rows.length,
      exhaustedCount,
      totalServed,
      rows,
    });
  });

  app.get('/api/admin/sessions', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
    const nowMs = Date.now();
    const [examSessions, practiceSessions] = await Promise.all([
      store.listRecentExamSessions(60),
      store.listRecentPracticeSessions(60),
    ]);
    const rows: RecentExamSessionAdminRow[] = [];
    for (const s of examSessions) {
      const answeredCount = Object.values(s.answers || {}).filter((a) => Boolean(a.selectedKey)).length;
      const status: 'active' | 'submitted' | 'expired' = s.submitted
        ? 'submitted'
        : nowMs >= s.endsAtMs
          ? 'expired'
          : 'active';
      rows.push({
        sessionId: s.sessionId,
        sessionKind: 'cat',
        userId: s.userId,
        actorLabel: s.userId.startsWith('guest:') ? `Tamu (${s.userId.slice(6, 14)})` : s.userId.slice(0, 12),
        packageTitle: s.packageTitle,
        answeredCount,
        totalQuestions: s.publicQuestions.length,
        status,
        startedAt: new Date(s.startedAtMs).toISOString(),
        updatedAt: new Date(s.submittedAtMs ?? s.startedAtMs).toISOString(),
        endsAt: new Date(s.endsAtMs).toISOString(),
      });
    }
    for (const p of practiceSessions) {
      const answeredCount = Object.values(p.answers || {}).filter((a) => Boolean(a.selectedKey)).length;
      rows.push({
        sessionId: p.sessionId,
        sessionKind: p.mode,
        userId: p.userId,
        actorLabel: p.actorLabel,
        packageTitle: p.title,
        answeredCount,
        totalQuestions: p.questionIds.length,
        status: p.status === 'completed' ? 'submitted' : 'active',
        startedAt: new Date(p.startedAtMs).toISOString(),
        updatedAt: new Date(p.updatedAtMs).toISOString(),
        endsAt: null,
      });
    }
    rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    res.json({ rows: rows.slice(0, 100), serverNowMs: nowMs });
  });

  app.get('/api/admin/subscriptions', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
    const entitlements = await store.listAllUserEntitlements();
    res.json({
      entitlements,
      protectedOwnerEmail: 'safrizalalal1998@gmail.com',
    });
  });

  app.post('/api/admin/subscriptions', requireSuperAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({
      userId: z.string().min(2).max(128),
      userEmail: z.string().email().max(160),
      tier: z.enum(['FREE', 'PREMIUM', 'PRO_AI']),
      durationDays: z.number().int().min(0).max(3650).default(30),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data aktivasi langganan pengguna tidak valid.' });
      return;
    }
    const targetEmail = parsed.data.userEmail.trim().toLowerCase();
    if (targetEmail === 'safrizalalal1998@gmail.com') {
      res.status(403).json({
        error: 'Status Owner Lifetime (safrizalalal1998@gmail.com) dilindungi secara permanen dan tidak dapat diubah.',
      });
      return;
    }
    const now = new Date();
    const actor = req.authUser?.email || 'SUPER_ADMIN';
    const expiresAt =
      parsed.data.tier === 'FREE' || parsed.data.durationDays === 0
        ? now.toISOString()
        : new Date(now.getTime() + parsed.data.durationDays * 24 * 60 * 60 * 1000).toISOString();

    const safeDuration: 30 | 90 | 365 =
      parsed.data.durationDays >= 365 ? 365 : parsed.data.durationDays >= 90 ? 90 : 30;
    const manualInvId = `manual-admin-${Date.now()}`;
    const record: UserSubscriptionEntitlement = {
      userId: parsed.data.userId.trim(),
      tier: parsed.data.tier === 'PRO_AI' ? 'PRO_AI' : 'PREMIUM',
      invoiceId: manualInvId,
      invoiceNumber: `MANUAL-${Date.now()}`,
      startsAt: now.toISOString(),
      expiresAt,
      lockedAmountIdr: 0,
      durationDays: safeDuration,
      status: parsed.data.tier === 'FREE' ? 'expired' : 'active',
      updatedAt: now.toISOString(),
    };
    await store.saveUserEntitlement(record);
    await store.appendCommerceAuditLog({
      id: `caud-${Date.now()}-${crypto.randomInt(100, 999)}`,
      actor,
      action: `Aktivasi Langganan Manual: ${parsed.data.tier}`,
      detail: `${targetEmail} (${parsed.data.userId}) — ${parsed.data.durationDays} hari (berakhir ${expiresAt})`,
      createdAt: now.toISOString(),
    });
    res.json({ ok: true, entitlement: record });
  });

  app.get('/api/payments/config', async (_req: Request, res: Response) => {
    const config = await loadPaymentConfig();
    res.json({
      config: {
        ...config,
        bankAccounts: config.bankAccounts.filter((b) => b.enabled),
      },
      readiness: {
        qris: isPaymentMethodReady(config, 'qris'),
        bank_transfer: isPaymentMethodReady(config, 'bank_transfer'),
      },
      durableStorageReady: livePaymentsAllowed(),
      storageBlocker: store.getStatus().storageBlocker,
    });
  });

  app.get('/api/admin/payments/config', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
    const config = await loadPaymentConfig();
    res.json({
      config,
      durableStorageReady: livePaymentsAllowed(),
      storageStatus: store.getStatus(),
    });
  });

  const paymentConfigSchema = z.object({
    merchantName: z.string().min(2).max(80),
    qrisEnabled: z.boolean(),
    qrisImageUrl: z.string().max(3_000_000).nullable(),
    qrisNote: z.string().max(400),
    bankTransferEnabled: z.boolean(),
    bankAccounts: z.array(
      z.object({
        id: z.string().min(1).max(60),
        bankName: z.string().min(2).max(60),
        accountNumber: z.string().min(4).max(40),
        accountHolder: z.string().min(2).max(80),
        enabled: z.boolean(),
      })
    ).max(10),
    invoiceExpiryHours: z.number().int().min(1).max(168),
  });

  app.post(
    '/api/admin/payments/config',
    requireSuperAdmin,
    express.json({ limit: '4mb' }),
    async (req: AuthenticatedRequest, res: Response) => {
      const parsed = paymentConfigSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Konfigurasi metode pembayaran tidak valid.' });
        return;
      }
      const d = parsed.data;
      if (d.qrisImageUrl) {
        const trimmed = d.qrisImageUrl.trim();
        const isSafeHttps = /^https:\/\/[^\s]+$/i.test(trimmed);
        const isSafeDataImg = /^data:image\/(png|jpeg|jpg|webp);base64,[a-zA-Z0-9+/=]+$/.test(trimmed);
        if (!isSafeHttps && !isSafeDataImg) {
          res.status(400).json({
            error: 'Gambar QRIS harus berupa URL HTTPS valid atau unggahan gambar PNG/JPG/WebP asli.',
          });
          return;
        }
      }
      const actor = req.authUser?.email || 'SUPER_ADMIN';
      const nowIso = new Date().toISOString();
      const saved: PaymentSettingsConfig = {
        ...d,
        updatedAt: nowIso,
        updatedBy: actor,
      };
      await store.savePaymentConfig(saved);
      await store.appendCommerceAuditLog({
        id: `caud-${Date.now()}-${crypto.randomInt(100, 999)}`,
        actor,
        action: 'Perbarui Konfigurasi Pembayaran',
        detail: `Merchant "${saved.merchantName}", QRIS=${saved.qrisEnabled ? 'aktif' : 'nonaktif'}, Transfer=${saved.bankTransferEnabled ? 'aktif' : 'nonaktif'}.`,
        createdAt: nowIso,
      });
      res.json({ ok: true, config: saved });
    }
  );

  const createInvoiceSchema = z.object({
    planId: z.enum(['PREMIUM', 'PRO_AI']),
    durationDays: z.union([z.literal(30), z.literal(90), z.literal(365)]),
    paymentMethod: z.enum(['qris', 'bank_transfer']),
    userName: z.string().min(1).max(80).optional(),
  });

  app.post('/api/invoices', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    if (user.isSuperAdmin) {
      res.status(400).json({
        error: 'Akun Owner Lifetime sudah memiliki akses penuh permanen (Rp0) dan tidak memerlukan checkout.',
      });
      return;
    }
    if (!livePaymentsAllowed()) {
      res.status(503).json({
        error:
          'Penerimaan pembayaran langsung sementara dinonaktifkan karena penyimpanan server persisten (Firestore Admin) belum aktif pada Starter Tier. Hubungi administrator setelah billing/IAM diaktifkan.',
        blocker: store.getStatus().storageBlocker,
      });
      return;
    }
    const parsed = createInvoiceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Permintaan pembuatan invoice tidak valid.' });
      return;
    }
    const [plans, paymentConfig] = await Promise.all([loadPlans(), loadPaymentConfig()]);
    const methodCheck = isPaymentMethodReady(paymentConfig, parsed.data.paymentMethod);
    if (!methodCheck.ready) {
      res.status(503).json({ error: methodCheck.reason || 'Metode pembayaran belum tersedia.' });
      return;
    }
    const pricing = computeEffectivePlanPrice(plans, parsed.data.planId, parsed.data.durationDays);
    if (!pricing) {
      res.status(404).json({ error: 'Paket atau durasi langganan tidak ditemukan / sedang tidak aktif.' });
      return;
    }
    const now = new Date();
    const expiresAt = new Date(now.getTime() + paymentConfig.invoiceExpiryHours * 60 * 60 * 1000);
    const id = `inv-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const invoice: InvoiceRecord = {
      id,
      invoiceNumber: generateInvoiceNumber(now, crypto.randomBytes(3).toString('hex')),
      userId: user.uid,
      userEmail: user.email || '',
      userName: parsed.data.userName?.trim() || user.email?.split('@')[0] || 'Peserta LulusAja',
      planId: parsed.data.planId,
      planNameSnapshot: pricing.plan.name,
      durationDaysSnapshot: parsed.data.durationDays,
      amountIdr: pricing.amountIdr,
      originalAmountIdr: pricing.originalAmountIdr,
      discountAppliedIdr: pricing.discountAppliedIdr,
      paymentMethod: parsed.data.paymentMethod,
      merchantNameSnapshot: paymentConfig.merchantName,
      status: 'Pending Payment',
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      updatedAt: now.toISOString(),
    };
    await store.saveInvoice(invoice);
    await store.appendCommerceAuditLog({
      id: `caud-${Date.now()}-${crypto.randomInt(100, 999)}`,
      actor: user.email || user.uid,
      action: 'Buat Invoice',
      detail: `${invoice.invoiceNumber} — ${invoice.planNameSnapshot} ${invoice.durationDaysSnapshot} hari (${invoice.amountIdr} IDR)`,
      createdAt: now.toISOString(),
    });
    res.status(201).json({ invoice });
  });

  app.get('/api/invoices/mine', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const invoices = await store.listInvoices(user.uid);
    const entitlement = await store.getUserEntitlement(user.uid);
    res.json({ invoices, entitlement });
  });

  const proofSchema = z.object({
    fileName: z.string().min(1).max(160),
    mimeType: z.string().min(3).max(60),
    sizeBytes: z.number().int().min(1).max(2 * 1024 * 1024),
    dataUrl: z.string().min(20).max(3_000_000),
    merchantTransactionRef: z.string().max(100).optional(),
  });

  app.post(
    '/api/invoices/:id/proof',
    requireAuth,
    express.json({ limit: '4mb' }),
    async (req: AuthenticatedRequest, res: Response) => {
      const user = req.authUser!;
      const inv = await store.getInvoice(req.params.id);
      if (!inv || (inv.userId !== user.uid && !user.isAdmin)) {
        res.status(404).json({ error: 'Invoice tidak ditemukan.' });
        return;
      }
      if (inv.status !== 'Pending Payment' && inv.status !== 'Rejected') {
        res.status(409).json({
          error: `Bukti pembayaran tidak dapat diunggah untuk invoice berstatus "${inv.status}".`,
        });
        return;
      }
      const parsed = proofSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Data bukti pembayaran tidak valid atau melebihi batas 2 MB.' });
        return;
      }
      const fileCheck = validatePaymentProofUpload(parsed.data);
      if (!fileCheck.valid) {
        res.status(400).json({ error: fileCheck.error });
        return;
      }
      const nowIso = new Date().toISOString();
      const updated: InvoiceRecord = {
        ...inv,
        status: 'Awaiting Verification',
        merchantTransactionRef: parsed.data.merchantTransactionRef?.trim() || inv.merchantTransactionRef,
        proof: {
          fileName: parsed.data.fileName.replace(/[^\w.\- ]/g, '_'),
          mimeType: parsed.data.mimeType.toLowerCase(),
          sizeBytes: parsed.data.sizeBytes,
          dataUrl: parsed.data.dataUrl,
          uploadedAt: nowIso,
        },
        updatedAt: nowIso,
      };
      await store.saveInvoice(updated);
      await store.appendCommerceAuditLog({
        id: `caud-${Date.now()}-${crypto.randomInt(100, 999)}`,
        actor: user.email || user.uid,
        action: 'Unggah Bukti Pembayaran',
        detail: `${updated.invoiceNumber} — status menjadi Awaiting Verification`,
        createdAt: nowIso,
      });
      res.json({ invoice: updated });
    }
  );

  app.get('/api/admin/invoices', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
    const [invoices, auditLogs] = await Promise.all([
      store.listInvoices(),
      store.listCommerceAuditLogs(50),
    ]);
    res.json({
      invoices,
      auditLogs,
      durableStorageReady: livePaymentsAllowed(),
      storageStatus: store.getStatus(),
    });
  });

  const verifyInvoiceSchema = z.object({
    targetStatus: z.enum(['Approved', 'Rejected', 'Cancelled', 'Refunded', 'Expired']),
    merchantTransactionRef: z.string().max(100).optional(),
    adminNote: z.string().max(400).optional(),
  });

  app.post('/api/admin/invoices/:id/verify', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = verifyInvoiceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Permintaan verifikasi invoice tidak valid.' });
      return;
    }
    const existing = await store.getInvoice(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Invoice tidak ditemukan.' });
      return;
    }
    const allInvoices = await store.listInvoices();
    const actor = req.authUser?.email || req.authUser?.uid || 'Administrator';
    const transition = evaluateInvoiceTransition({
      invoice: existing,
      targetStatus: parsed.data.targetStatus,
      existingInvoices: allInvoices,
      merchantTransactionRef: parsed.data.merchantTransactionRef,
      adminNote: parsed.data.adminNote,
      actor,
    });
    if (!transition.ok || !transition.updatedInvoice) {
      res.status(409).json({ error: transition.error || 'Transisi status invoice ditolak.' });
      return;
    }
    await store.saveInvoice(transition.updatedInvoice);
    if (transition.entitlement) {
      await store.saveUserEntitlement(transition.entitlement);
    }
    await store.appendCommerceAuditLog({
      id: `caud-${Date.now()}-${crypto.randomInt(100, 999)}`,
      actor,
      action: `Verifikasi Invoice: ${parsed.data.targetStatus}`,
      detail: `${existing.invoiceNumber} (${existing.planNameSnapshot} ${existing.durationDaysSnapshot}h, ${existing.amountIdr} IDR)${parsed.data.merchantTransactionRef ? ` · Ref: ${parsed.data.merchantTransactionRef}` : ''}`,
      createdAt: new Date().toISOString(),
    });
    res.json({
      ok: true,
      invoice: transition.updatedInvoice,
      entitlement: transition.entitlement || null,
    });
  });

  app.get('/api/admin/invoices/export', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
    const invoices = await store.listInvoices();
    const csv = exportInvoicesToCsv(invoices);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="lulusaja-transaksi.csv"');
    res.send(csv);
  });

  // Tryout Events & Digital Library endpoints
  app.get('/api/tryout-events', async (_req: Request, res: Response) => {
    const events = await loadTryoutEvents();
    res.json({ events });
  });

  app.post('/api/admin/tryout-events', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({
      events: z.array(
        z.object({
          id: z.string().min(1).max(80),
          title: z.string().min(3).max(120),
          packageId: z.string().min(1).max(80),
          scheduleLabel: z.string().min(2).max(120),
          startsAt: z.string().min(8).max(40),
          endsAt: z.string().min(8).max(40),
          isActive: z.boolean(),
          isPremium: z.boolean(),
          description: z.string().max(400),
        })
      ).max(30),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Konfigurasi jadwal tryout tidak valid.' });
      return;
    }
    const nowIso = new Date().toISOString();
    const events = parsed.data.events.map((ev) => ({ ...ev, updatedAt: nowIso }));
    await store.saveTryoutEvents(events);
    res.json({ ok: true, events });
  });

  app.get('/api/library', async (_req: Request, res: Response) => {
    const items = await loadLibraryItems();
    res.json({ items });
  });

  app.post('/api/admin/library', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({
      id: z.string().min(1).max(80).optional(),
      title: z.string().min(3).max(140),
      category: z.enum([
        'Panduan Persiapan',
        'Ringkasan TWK',
        'Rumus TIU',
        'Strategi TKP',
        'Checklist Belajar',
        'Manajemen Waktu',
        'Lembar Kerja',
        'Dokumen Resmi',
      ]),
      summary: z.string().min(5).max(400),
      content: z.string().min(10).max(20000),
      estimatedReadMinutes: z.number().int().min(1).max(120).default(5),
      officialUrl: z.string().url().optional().or(z.literal('')),
      isPremium: z.boolean().default(false),
      downloadable: z.boolean().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data pustaka digital tidak valid.' });
      return;
    }
    const items = await loadLibraryItems();
    const nowDate = new Date().toISOString().slice(0, 10);
    const officialUrl = parsed.data.officialUrl?.trim() || undefined;
    if (officialUrl && !/^https:\/\//i.test(officialUrl)) {
      res.status(400).json({ error: 'URL resmi harus menggunakan protokol HTTPS.' });
      return;
    }
    const newItem: DigitalLibraryItem = {
      id: parsed.data.id || `lib-${Date.now()}`,
      title: parsed.data.title,
      category: parsed.data.category,
      summary: parsed.data.summary,
      content: parsed.data.content,
      estimatedReadMinutes: parsed.data.estimatedReadMinutes,
      officialUrl,
      isPremium: parsed.data.isPremium,
      downloadable: parsed.data.downloadable,
      updatedAt: nowDate,
    };
    const next = [newItem, ...items.filter((x) => x.id !== newItem.id)];
    await store.saveLibraryItems(next);
    res.json({ ok: true, item: newItem, items: next });
  });

  // Mount LulusAja Intelligence Test routes (normalized 80-item cognitive assessment)
  registerIntelligenceTestRoutes(app, {
    getStore: () => store,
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
