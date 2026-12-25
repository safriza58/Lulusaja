import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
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

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Server-side in-memory store for active CAT sessions (authoritative timer & hidden answer keys)
interface ServerExamSession {
  sessionId: string;
  packageId: string;
  packageTitle: string;
  userId: string;
  startedAtMs: number;
  endsAtMs: number;
  durationSeconds: number;
  configSnapshot: ExamScoringConfig;
  questions: Question[];
  publicQuestions: PublicExamQuestion[];
  answers: Record<string, ExamAnswerRecord>;
  currentIndex: number;
  submitted: boolean;
  submittedAtMs?: number;
  result?: ExamResultSummary;
}

const activeSessions = new Map<string, ServerExamSession>();
let activeScoringConfig: ExamScoringConfig = structuredClone(DEFAULT_2024_SKD_CONFIG);

// Live server-side published question bank (never mutates already-started CAT sessions)
let publishedQuestionBank: Question[] = [...ENRICHED_INITIAL_QUESTIONS];
let publishedBankVersion = new Date().toISOString();

// In-memory lock to prevent duplicate concurrent source-check jobs
let sourceCheckInProgress = false;
let lastSourceCheckResults: {
  name: string;
  url: string;
  status: 'terjangkau' | 'tidak_terjangkau' | 'timeout';
  httpStatus?: number;
  checkedAt: string;
}[] = [];

const todayKeyServer = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

let pipelineSchedule: UpdateScheduleConfig = {
  dailyOfficialCheck: true,
  weeklyQuestionGeneration: true,
  weeklyContentReview: true,
  monthlyTryoutPrep: true,
  regulatoryCurriculumUpdate: true,
  maxAiGenerationsPerDay: 20,
  maxRetries: 2,
  cloudSchedulerConfigured: false,
  lastSuccessfulSyncAt: '2026-12-25T08:00:00.000Z',
  nextScheduledSyncLabel: 'Menunggu konfigurasi Cloud Scheduler / worker eksternal',
  aiGenerationsToday: 0,
  aiGenerationsDateKey: todayKeyServer(),
};

const pipelineLogs: ContentPipelineLog[] = [
  {
    id: 'log-init-bank',
    timestamp: '2026-12-25T08:00:00.000Z',
    jobType: 'validation',
    status: 'success',
    summary: `Bank awal dimuat: ${publishedQuestionBank.length} soal tervalidasi (SKD 2024 & SKD 2026–2027).`,
    actor: 'Sistem',
  },
];

function recordPipelineLog(entry: Omit<ContentPipelineLog, 'id' | 'timestamp'>) {
  pipelineLogs.unshift({
    id: `plog-${Date.now()}-${crypto.randomInt(100, 999)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  });
  if (pipelineLogs.length > 50) pipelineLogs.length = 50;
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

function stripQuestionSecrets(
  q: Question,
  randomizeOptions: boolean
): { publicQuestion: PublicExamQuestion; internalQuestion: Question } {
  let optionList = q.options.map((o) => ({ ...o }));
  let figuralOptionCells = q.figuralSpec?.optionCells.map((o) => ({ ...o }));
  const keys: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];

  if (randomizeOptions && optionList.length === 5) {
    // Shuffle index permutation so both text options and figural optionCells remap identically
    const perm = [0, 1, 2, 3, 4];
    for (let i = perm.length - 1; i > 0; i -= 1) {
      const j = crypto.randomInt(0, i + 1);
      [perm[i], perm[j]] = [perm[j], perm[i]];
    }
    let newCorrectKey: OptionKey | undefined;
    optionList = perm.map((origIdx, newIdx) => {
      const opt = optionList[origIdx];
      const newKey = keys[newIdx];
      if (q.correctKey && opt.key === q.correctKey) {
        newCorrectKey = newKey;
      }
      return { ...opt, key: newKey };
    });
    if (figuralOptionCells && figuralOptionCells.length === 5) {
      figuralOptionCells = perm.map((origIdx, newIdx) => ({
        ...figuralOptionCells![origIdx],
        key: keys[newIdx],
      }));
    }

    const remappedInternal: Question = {
      ...q,
      options: optionList,
      correctKey: newCorrectKey,
      figuralSpec: q.figuralSpec && figuralOptionCells
        ? { ...q.figuralSpec, optionCells: figuralOptionCells }
        : q.figuralSpec,
    };

    const publicFigural = remappedInternal.figuralSpec
      ? {
          mode: remappedInternal.figuralSpec.mode,
          cells: remappedInternal.figuralSpec.cells,
          optionCells: remappedInternal.figuralSpec.optionCells,
        }
      : undefined;

    return {
      internalQuestion: remappedInternal,
      publicQuestion: {
        id: remappedInternal.id,
        category: remappedInternal.category,
        subcategory: remappedInternal.subcategory,
        difficulty: remappedInternal.difficulty,
        prompt: remappedInternal.prompt,
        latex: remappedInternal.latex,
        tableData: remappedInternal.tableData,
        svgDiagramType: remappedInternal.svgDiagramType,
        figuralSpec: publicFigural,
        options: remappedInternal.options.map((o) => ({ optionId: o.optionId, key: o.key, text: o.text })),
        curriculumVersion: remappedInternal.curriculumVersion,
        contentOrigin: remappedInternal.contentOrigin,
        isHots: remappedInternal.isHots,
        estimatedSeconds: remappedInternal.estimatedSeconds,
      },
    };
  }

  const publicFigural = q.figuralSpec
    ? {
        mode: q.figuralSpec.mode,
        cells: q.figuralSpec.cells,
        optionCells: q.figuralSpec.optionCells,
      }
    : undefined;

  return {
    internalQuestion: q,
    publicQuestion: {
      id: q.id,
      category: q.category,
      subcategory: q.subcategory,
      difficulty: q.difficulty,
      prompt: q.prompt,
      latex: q.latex,
      tableData: q.tableData,
      svgDiagramType: q.svgDiagramType,
      figuralSpec: publicFigural,
      options: q.options.map((o) => ({ optionId: o.optionId, key: o.key, text: o.text })),
      curriculumVersion: q.curriculumVersion,
      contentOrigin: q.contentOrigin,
      isHots: q.isHots,
      estimatedSeconds: q.estimatedSeconds,
    },
  };
}

function buildQuestionSetForPackage(
  counts: Record<ExamCategory, number>,
  randomizeQuestions: boolean,
  customQuestions?: Question[],
  preferredPackageId?: string
): Question[] {
  const fullPool =
    customQuestions && customQuestions.length > 0 ? customQuestions : publishedQuestionBank;
  const pool =
    preferredPackageId === 'pkg-skd-2026-terbaru'
      ? fullPool.filter(
          (q) =>
            q.curriculumVersion === 'SKD_2026_2027' ||
            q.curriculumVersion === 'PREDICTIVE_PRACTICE'
        )
      : fullPool;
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
    for (let i = 0; i < needed; i += 1) {
      const base = ordered[i % ordered.length];
      if (i < ordered.length) {
        selected.push(base);
      } else {
        selected.push({
          ...base,
          id: `${base.id}-r${i}`,
        });
      }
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
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'lulusaja-api', timestamp: new Date().toISOString() });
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

  app.get('/api/questions/published', (_req: Request, res: Response) => {
    res.json({
      bankVersion: publishedBankVersion,
      count: publishedQuestionBank.length,
      questions: publishedQuestionBank,
    });
  });

  app.get('/api/content-pipeline/status', (_req: Request, res: Response) => {
    if (pipelineSchedule.aiGenerationsDateKey !== todayKeyServer()) {
      pipelineSchedule.aiGenerationsDateKey = todayKeyServer();
      pipelineSchedule.aiGenerationsToday = 0;
    }
    const validation = validateQuestionBank(publishedQuestionBank);
    res.json({
      schedule: pipelineSchedule,
      sourceCheckInProgress,
      sourceStatuses: lastSourceCheckResults,
      officialSources: OFFICIAL_PORTAL_SOURCES,
      announcements: VERIFIED_ANNOUNCEMENTS,
      publishedCount: publishedQuestionBank.length,
      bankVersion: publishedBankVersion,
      validationSummary: {
        validCount: validation.validCount,
        invalidCount: validation.invalidCount,
        warningCount: validation.warningCount,
      },
      logs: pipelineLogs.slice(0, 25),
    });
  });

  app.post('/api/content-pipeline/check-sources', async (_req: Request, res: Response) => {
    if (sourceCheckInProgress) {
      res.status(409).json({ error: 'Pemeriksaan sumber resmi sedang berlangsung. Hindari menjalankan tugas ganda.' });
      return;
    }
    sourceCheckInProgress = true;
    const checkedAt = new Date().toISOString();
    try {
      const results = await Promise.all(
        OFFICIAL_PORTAL_SOURCES.map(async (src) => {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 3500);
          try {
            const response = await fetch(src.url, {
              method: 'HEAD',
              redirect: 'follow',
              signal: controller.signal,
              headers: { 'User-Agent': 'LulusAja-SourceMonitor/1.0' },
            });
            clearTimeout(timer);
            return {
              name: src.name,
              url: src.url,
              status: response.ok || response.status < 500 ? ('terjangkau' as const) : ('tidak_terjangkau' as const),
              httpStatus: response.status,
              checkedAt,
            };
          } catch (err) {
            clearTimeout(timer);
            const isAbort = err instanceof Error && err.name === 'AbortError';
            return {
              name: src.name,
              url: src.url,
              status: isAbort ? ('timeout' as const) : ('tidak_terjangkau' as const),
              checkedAt,
            };
          }
        })
      );
      lastSourceCheckResults = results;
      const reachableCount = results.filter((r) => r.status === 'terjangkau').length;
      if (reachableCount > 0) {
        pipelineSchedule.lastSuccessfulSyncAt = checkedAt;
      }
      recordPipelineLog({
        jobType: 'source_check',
        status: reachableCount === results.length ? 'success' : reachableCount > 0 ? 'warning' : 'pending_config',
        summary: `Pemeriksaan ${results.length} portal resmi selesai: ${reachableCount} terjangkau (verifikasi isi regulasi tetap memerlukan tinjauan editor).`,
        actor: 'Administrator',
      });
      res.json({
        checkedAt,
        reachableCount,
        totalSources: results.length,
        sourceStatuses: results,
        announcements: VERIFIED_ANNOUNCEMENTS,
        note: 'Pemeriksaan otomatis hanya memeriksa keterjangkauan domain resmi (.go.id). Pengumuman baru tetap menunggu verifikasi manual editor agar tidak ada informasi palsu.',
      });
    } finally {
      sourceCheckInProgress = false;
    }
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

  app.post('/api/content-pipeline/schedule', (req: Request, res: Response) => {
    const parsed = scheduleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Konfigurasi jadwal pembaruan tidak valid.' });
      return;
    }
    pipelineSchedule = {
      ...pipelineSchedule,
      ...parsed.data,
      cloudSchedulerConfigured: false,
      nextScheduledSyncLabel: 'Menunggu konfigurasi Cloud Scheduler / worker eksternal',
    };
    recordPipelineLog({
      jobType: 'schedule_update',
      status: 'pending_config',
      summary: `Preferensi jadwal diperbarui (batas AI ${parsed.data.maxAiGenerationsPerDay}/hari, maks retry ${parsed.data.maxRetries}). Cron otomatis menunggu deployment Cloud Scheduler.`,
      actor: 'Administrator',
    });
    res.json({
      schedule: pipelineSchedule,
      note: 'Preferensi disimpan. Penjadwalan otomatis di latar belakang belum aktif sampai Cloud Functions & Cloud Scheduler dikonfigurasi.',
    });
  });

  app.post('/api/content-pipeline/publish', (req: Request, res: Response) => {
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
    const publishedItem: Question = {
      ...bodyQuestion,
      verificationStatus: 'Published',
      status: 'Published',
      updatedAt: new Date().toISOString(),
    };
    const existingIdx = publishedQuestionBank.findIndex((q) => q.id === publishedItem.id);
    if (existingIdx >= 0) {
      publishedQuestionBank[existingIdx] = publishedItem;
    } else {
      publishedQuestionBank = [publishedItem, ...publishedQuestionBank];
    }
    publishedBankVersion = new Date().toISOString();
    recordPipelineLog({
      jobType: 'publish',
      status: 'success',
      summary: `Soal ${publishedItem.id} (${publishedItem.category} - ${publishedItem.subcategory}) disetujui & didistribusikan ke sesi baru.`,
      actor: String(req.body?.actor || 'Administrator'),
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

  app.post('/api/admin/questions/generate', async (req: Request, res: Response) => {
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

  app.post('/api/exam/config', (req: Request, res: Response) => {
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
      updatedBy: d.updatedBy || 'Administrator',
    };
    res.json({ config: activeScoringConfig });
  });

  app.post('/api/exam/start', (req: Request, res: Response) => {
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

    const rawQuestions = buildQuestionSetForPackage(
      pkg.countsByCategory,
      pkg.randomizeQuestions,
      undefined,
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
    const startedAtMs = Date.now();
    const durationSeconds = pkg.durationMinutes * 60;
    const endsAtMs = startedAtMs + durationSeconds * 1000;

    const session: ServerExamSession = {
      sessionId,
      packageId: pkg.id,
      packageTitle: pkg.title,
      userId: parsed.data.userId || 'guest',
      startedAtMs,
      endsAtMs,
      durationSeconds,
      configSnapshot: structuredClone(activeScoringConfig),
      questions: internalQuestions,
      publicQuestions,
      answers: {},
      currentIndex: 0,
      submitted: false,
    };

    activeSessions.set(sessionId, session);

    res.json({
      session: {
        sessionId: session.sessionId,
        packageId: session.packageId,
        packageTitle: session.packageTitle,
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

  app.get('/api/exam/session/:sessionId', (req: Request, res: Response) => {
    const session = activeSessions.get(req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Sesi ujian tidak ditemukan atau sudah berakhir.' });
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
    }

    res.json({
      session: {
        sessionId: session.sessionId,
        packageId: session.packageId,
        packageTitle: session.packageTitle,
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

  app.post('/api/exam/save', (req: Request, res: Response) => {
    const parsed = saveAnswerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data penyimpanan jawaban tidak valid.' });
      return;
    }
    const session = activeSessions.get(parsed.data.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Sesi ujian tidak ditemukan.' });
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

    session.answers[parsed.data.questionId] = {
      questionId: parsed.data.questionId,
      selectedKey: parsed.data.selectedKey,
      uncertain: parsed.data.uncertain,
      timeSpentSeconds: parsed.data.timeSpentSeconds,
      savedAt: new Date().toISOString(),
    };
    if (typeof parsed.data.currentIndex === 'number') {
      session.currentIndex = Math.min(
        session.publicQuestions.length - 1,
        Math.max(0, parsed.data.currentIndex)
      );
    }

    res.json({ ok: true, serverNowMs: Date.now(), endsAtMs: session.endsAtMs });
  });

  app.post('/api/exam/submit', (req: Request, res: Response) => {
    const parsed = submitExamSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Permintaan pengumpulan ujian tidak valid.' });
      return;
    }
    const session = activeSessions.get(parsed.data.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Sesi ujian tidak ditemukan.' });
      return;
    }

    if (!session.submitted) {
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
    }

    res.json({ result: session.result });
  });

  app.post('/api/ai/tutor', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'local';
    const rate = checkAiRateLimit(clientIp);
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

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: inputPrompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'Tutor AI tidak mengembalikan teks jawaban. Silakan ulangi pertanyaan.',
        });
        return;
      }

      res.json({
        reply,
        remainingQuota: rate.remaining,
        groundedQuestionId: verifiedQuestion?.id || null,
        isAiGeneratedQuestion: actionType === 'similar_question',
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Gagal menghubungi layanan AI.';
      console.error('Gemini Tutor API Error:', errMsg);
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
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LulusAja server berjalan di http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server LulusAja:', err);
  process.exit(1);
});
