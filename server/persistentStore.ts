import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getApps, getApp, initializeApp } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import type {
  ContentPipelineLog,
  ExamAnswerRecord,
  ExamResultSummary,
  ExamScoringConfig,
  PublicExamQuestion,
  Question,
  UpdateScheduleConfig,
} from '../src/types.ts';
import type { SourceSnapshotRecord } from './sourceMonitor.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface StoredExamSession {
  sessionId: string;
  sessionAccessToken: string;
  packageId: string;
  packageTitle: string;
  userId: string;
  startedAtMs: number;
  endsAtMs: number;
  durationSeconds: number;
  configSnapshot: ExamScoringConfig;
  questionBankVersion: string;
  questions: Question[];
  publicQuestions: PublicExamQuestion[];
  answers: Record<string, ExamAnswerRecord>;
  currentIndex: number;
  submitted: boolean;
  submittedAtMs?: number;
  result?: ExamResultSummary;
}

export interface StoredQuestionBankVersion {
  version: string;
  publishedAt: string;
  questionCount: number;
  actor: string;
  questions: Question[];
}

export interface StoredAiCacheEntry {
  key: string;
  reply: string;
  model: string;
  createdAtMs: number;
  expiresAtMs: number;
}

export interface StoredAiUsageState {
  dateKey: string;
  totalCalls: number;
  cacheHits: number;
  dedupHits: number;
  estimatedInputTokens: number;
  estimatedOutputTokens: number;
  estimatedCostUsd: number;
  userCounts: Record<string, number>;
}

export interface StoredJobRunRecord {
  jobRunId: string;
  jobName: string;
  idempotencyKey?: string;
  actor: string;
  status: 'running' | 'success' | 'warning' | 'failed' | 'skipped_duplicate';
  attempts: number;
  startedAt: string;
  finishedAt?: string;
  changesDetected?: number;
  geminiInvoked?: boolean;
  summary: string;
  error?: string;
}

export interface StoredDistributedLock {
  jobName: string;
  owner: string;
  lockedAtMs: number;
  expiresAtMs: number;
}

export interface PersistentStoreStatus {
  persistenceMode: 'firestore-admin' | 'volatile-memory-starter-tier';
  isDurable: boolean;
  storageBlocker: string | null;
  projectId: string | null;
  databaseId: string | null;
}

export interface PersistentSnapshot {
  sessions: Record<string, StoredExamSession>;
  results: Record<string, ExamResultSummary>;
  publishedBank: Question[];
  publishedBankVersion: string;
  bankVersions: StoredQuestionBankVersion[];
  scoringConfig: ExamScoringConfig | null;
  aiCache: Record<string, StoredAiCacheEntry>;
  aiUsage: StoredAiUsageState;
  pipelineSchedule: UpdateScheduleConfig | null;
  pipelineLogs: ContentPipelineLog[];
  sourceSnapshots: SourceSnapshotRecord[];
  jobRuns: StoredJobRunRecord[];
  locks: Record<string, StoredDistributedLock>;
}

export interface PersistentStore {
  getStatus(): PersistentStoreStatus;

  // Exam sessions & results (confidential exam pool separated from public responses)
  saveExamSession(session: StoredExamSession): Promise<void>;
  getExamSession(sessionId: string): Promise<StoredExamSession | null>;
  saveExamResult(result: ExamResultSummary): Promise<void>;

  // Question bank & immutable version snapshots
  savePublishedBank(
    questions: Question[],
    version: string,
    actor: string
  ): Promise<void>;
  getPublishedBank(): Promise<{ questions: Question[]; version: string } | null>;
  listBankVersions(): Promise<StoredQuestionBankVersion[]>;

  // Scoring config
  saveScoringConfig(config: ExamScoringConfig): Promise<void>;
  getScoringConfig(): Promise<ExamScoringConfig | null>;

  // Persistent AI cache & multi-instance budget/quota tracking
  getAiCache(key: string): Promise<StoredAiCacheEntry | null>;
  setAiCache(entry: StoredAiCacheEntry): Promise<void>;
  getAiCacheCount(): Promise<number>;
  getAiUsage(dateKey: string): Promise<StoredAiUsageState>;
  recordAiUsage(params: {
    dateKey: string;
    userKey: string;
    callsDelta?: number;
    cacheHitsDelta?: number;
    dedupHitsDelta?: number;
    inputTokensDelta?: number;
    outputTokensDelta?: number;
    costUsdDelta?: number;
    userCountDelta?: number;
    globalBudgetUsd?: number;
    userDailyCap?: number;
  }): Promise<{ allowed: boolean; reason?: 'GLOBAL_BUDGET' | 'USER_QUOTA'; state: StoredAiUsageState }>;

  // Pipeline state, snapshots, logs, and scheduler execution records
  savePipelineSchedule(schedule: UpdateScheduleConfig): Promise<void>;
  getPipelineSchedule(): Promise<UpdateScheduleConfig | null>;
  appendPipelineLog(log: ContentPipelineLog): Promise<void>;
  listPipelineLogs(limit?: number): Promise<ContentPipelineLog[]>;
  saveSourceSnapshots(snapshots: SourceSnapshotRecord[]): Promise<void>;
  getSourceSnapshots(): Promise<SourceSnapshotRecord[]>;
  saveJobRun(run: StoredJobRunRecord): Promise<void>;
  findJobRunByIdempotencyKey(jobName: string, idempotencyKey: string): Promise<StoredJobRunRecord | null>;
  listJobRuns(limit?: number): Promise<StoredJobRunRecord[]>;

  // Distributed lock with TTL
  acquireLock(jobName: string, owner: string, ttlMs: number): Promise<boolean>;
  releaseLock(jobName: string, owner?: string): Promise<void>;
  listLocks(): Promise<StoredDistributedLock[]>;
}

function emptyAiUsage(dateKey: string): StoredAiUsageState {
  return {
    dateKey,
    totalCalls: 0,
    cacheHits: 0,
    dedupHits: 0,
    estimatedInputTokens: 0,
    estimatedOutputTokens: 0,
    estimatedCostUsd: 0,
    userCounts: {},
  };
}

/**
 * Explicit in-memory store used ONLY when Firestore Admin SDK is unavailable
 * (e.g., Google-hosted Starter Tier project without IAM/billing).
 * Never claims durability; exposes exact blocker in getStatus().
 */
export class VolatileMemoryStore implements PersistentStore {
  private sessions = new Map<string, StoredExamSession>();
  private results = new Map<string, ExamResultSummary>();
  private publishedBank: Question[] | null = null;
  private publishedBankVersion = '';
  private bankVersions: StoredQuestionBankVersion[] = [];
  private scoringConfig: ExamScoringConfig | null = null;
  private aiCache = new Map<string, StoredAiCacheEntry>();
  private aiUsage: StoredAiUsageState = emptyAiUsage(new Date().toISOString().slice(0, 10));
  private pipelineSchedule: UpdateScheduleConfig | null = null;
  private pipelineLogs: ContentPipelineLog[] = [];
  private sourceSnapshots: SourceSnapshotRecord[] = [];
  private jobRuns: StoredJobRunRecord[] = [];
  private locks = new Map<string, StoredDistributedLock>();

  private readonly status: PersistentStoreStatus;

  constructor(options?: {
    storageBlocker?: string | null;
    projectId?: string | null;
    databaseId?: string | null;
  }) {
    this.status = {
      persistenceMode: 'volatile-memory-starter-tier',
      isDurable: false,
      storageBlocker:
        options?.storageBlocker ??
        'Proyek Firebase berada pada Starter Tier (tanpa IAM/billing untuk firebase-admin Firestore). Aktifkan billing & set ENABLE_FIRESTORE_ADMIN=true untuk persistensi penuh lintas restart/instance Cloud Run.',
      projectId: options?.projectId ?? null,
      databaseId: options?.databaseId ?? null,
    };
  }

  getStatus(): PersistentStoreStatus {
    return { ...this.status };
  }

  exportSnapshot(): PersistentSnapshot {
    return structuredClone({
      sessions: Object.fromEntries(this.sessions.entries()),
      results: Object.fromEntries(this.results.entries()),
      publishedBank: this.publishedBank || [],
      publishedBankVersion: this.publishedBankVersion,
      bankVersions: this.bankVersions,
      scoringConfig: this.scoringConfig,
      aiCache: Object.fromEntries(this.aiCache.entries()),
      aiUsage: this.aiUsage,
      pipelineSchedule: this.pipelineSchedule,
      pipelineLogs: this.pipelineLogs,
      sourceSnapshots: this.sourceSnapshots,
      jobRuns: this.jobRuns,
      locks: Object.fromEntries(this.locks.entries()),
    });
  }

  importSnapshot(snapshot: PersistentSnapshot): void {
    const cloned = structuredClone(snapshot);
    this.sessions = new Map(Object.entries(cloned.sessions));
    this.results = new Map(Object.entries(cloned.results));
    this.publishedBank = cloned.publishedBank.length > 0 ? cloned.publishedBank : null;
    this.publishedBankVersion = cloned.publishedBankVersion;
    this.bankVersions = cloned.bankVersions;
    this.scoringConfig = cloned.scoringConfig;
    this.aiCache = new Map(Object.entries(cloned.aiCache));
    this.aiUsage = cloned.aiUsage;
    this.pipelineSchedule = cloned.pipelineSchedule;
    this.pipelineLogs = cloned.pipelineLogs;
    this.sourceSnapshots = cloned.sourceSnapshots;
    this.jobRuns = cloned.jobRuns;
    this.locks = new Map(Object.entries(cloned.locks));
  }

  async saveExamSession(session: StoredExamSession): Promise<void> {
    this.sessions.set(session.sessionId, structuredClone(session));
  }

  async getExamSession(sessionId: string): Promise<StoredExamSession | null> {
    const found = this.sessions.get(sessionId);
    return found ? structuredClone(found) : null;
  }

  async saveExamResult(result: ExamResultSummary): Promise<void> {
    this.results.set(result.resultId, structuredClone(result));
  }

  async savePublishedBank(questions: Question[], version: string, actor: string): Promise<void> {
    this.publishedBank = structuredClone(questions);
    this.publishedBankVersion = version;
    this.bankVersions.unshift({
      version,
      publishedAt: new Date().toISOString(),
      questionCount: questions.length,
      actor,
      questions: structuredClone(questions),
    });
    if (this.bankVersions.length > 20) this.bankVersions.length = 20;
  }

  async getPublishedBank(): Promise<{ questions: Question[]; version: string } | null> {
    if (!this.publishedBank) return null;
    return {
      questions: structuredClone(this.publishedBank),
      version: this.publishedBankVersion,
    };
  }

  async listBankVersions(): Promise<StoredQuestionBankVersion[]> {
    return structuredClone(this.bankVersions);
  }

  async saveScoringConfig(config: ExamScoringConfig): Promise<void> {
    this.scoringConfig = structuredClone(config);
  }

  async getScoringConfig(): Promise<ExamScoringConfig | null> {
    return this.scoringConfig ? structuredClone(this.scoringConfig) : null;
  }

  async getAiCache(key: string): Promise<StoredAiCacheEntry | null> {
    const entry = this.aiCache.get(key);
    if (!entry) return null;
    if (entry.expiresAtMs <= Date.now()) {
      this.aiCache.delete(key);
      return null;
    }
    return structuredClone(entry);
  }

  async setAiCache(entry: StoredAiCacheEntry): Promise<void> {
    this.aiCache.set(entry.key, structuredClone(entry));
    if (this.aiCache.size > 300) {
      const oldestKey = this.aiCache.keys().next().value;
      if (oldestKey) this.aiCache.delete(oldestKey);
    }
  }

  async getAiCacheCount(): Promise<number> {
    const now = Date.now();
    for (const [k, v] of this.aiCache.entries()) {
      if (v.expiresAtMs <= now) this.aiCache.delete(k);
    }
    return this.aiCache.size;
  }

  async getAiUsage(dateKey: string): Promise<StoredAiUsageState> {
    if (this.aiUsage.dateKey !== dateKey) {
      this.aiUsage = emptyAiUsage(dateKey);
    }
    return structuredClone(this.aiUsage);
  }

  async recordAiUsage(params: {
    dateKey: string;
    userKey: string;
    callsDelta?: number;
    cacheHitsDelta?: number;
    dedupHitsDelta?: number;
    inputTokensDelta?: number;
    outputTokensDelta?: number;
    costUsdDelta?: number;
    userCountDelta?: number;
    globalBudgetUsd?: number;
    userDailyCap?: number;
  }): Promise<{ allowed: boolean; reason?: 'GLOBAL_BUDGET' | 'USER_QUOTA'; state: StoredAiUsageState }> {
    if (this.aiUsage.dateKey !== params.dateKey) {
      this.aiUsage = emptyAiUsage(params.dateKey);
    }
    const currentUserCount = this.aiUsage.userCounts[params.userKey] || 0;
    if (
      typeof params.globalBudgetUsd === 'number' &&
      this.aiUsage.estimatedCostUsd + (params.costUsdDelta || 0) > params.globalBudgetUsd &&
      (params.callsDelta || 0) > 0
    ) {
      return { allowed: false, reason: 'GLOBAL_BUDGET', state: structuredClone(this.aiUsage) };
    }
    if (
      typeof params.globalBudgetUsd === 'number' &&
      this.aiUsage.estimatedCostUsd >= params.globalBudgetUsd &&
      (params.userCountDelta || 0) > 0
    ) {
      return { allowed: false, reason: 'GLOBAL_BUDGET', state: structuredClone(this.aiUsage) };
    }
    if (
      typeof params.userDailyCap === 'number' &&
      (params.userCountDelta || 0) > 0 &&
      currentUserCount + (params.userCountDelta || 0) > params.userDailyCap
    ) {
      return { allowed: false, reason: 'USER_QUOTA', state: structuredClone(this.aiUsage) };
    }

    this.aiUsage.totalCalls += params.callsDelta || 0;
    this.aiUsage.cacheHits += params.cacheHitsDelta || 0;
    this.aiUsage.dedupHits += params.dedupHitsDelta || 0;
    this.aiUsage.estimatedInputTokens += params.inputTokensDelta || 0;
    this.aiUsage.estimatedOutputTokens += params.outputTokensDelta || 0;
    this.aiUsage.estimatedCostUsd = Number(
      (this.aiUsage.estimatedCostUsd + (params.costUsdDelta || 0)).toFixed(6)
    );
    if (params.userCountDelta) {
      this.aiUsage.userCounts[params.userKey] = currentUserCount + params.userCountDelta;
    }
    return { allowed: true, state: structuredClone(this.aiUsage) };
  }

  async savePipelineSchedule(schedule: UpdateScheduleConfig): Promise<void> {
    this.pipelineSchedule = structuredClone(schedule);
  }

  async getPipelineSchedule(): Promise<UpdateScheduleConfig | null> {
    return this.pipelineSchedule ? structuredClone(this.pipelineSchedule) : null;
  }

  async appendPipelineLog(log: ContentPipelineLog): Promise<void> {
    this.pipelineLogs.unshift(structuredClone(log));
    if (this.pipelineLogs.length > 100) this.pipelineLogs.length = 100;
  }

  async listPipelineLogs(limit: number = 25): Promise<ContentPipelineLog[]> {
    return structuredClone(this.pipelineLogs.slice(0, limit));
  }

  async saveSourceSnapshots(snapshots: SourceSnapshotRecord[]): Promise<void> {
    this.sourceSnapshots = structuredClone(snapshots);
  }

  async getSourceSnapshots(): Promise<SourceSnapshotRecord[]> {
    return structuredClone(this.sourceSnapshots);
  }

  async saveJobRun(run: StoredJobRunRecord): Promise<void> {
    const idx = this.jobRuns.findIndex((r) => r.jobRunId === run.jobRunId);
    if (idx >= 0) {
      this.jobRuns[idx] = structuredClone(run);
    } else {
      this.jobRuns.unshift(structuredClone(run));
      if (this.jobRuns.length > 100) this.jobRuns.length = 100;
    }
  }

  async findJobRunByIdempotencyKey(
    jobName: string,
    idempotencyKey: string
  ): Promise<StoredJobRunRecord | null> {
    const found = this.jobRuns.find(
      (r) => r.jobName === jobName && r.idempotencyKey === idempotencyKey && r.status !== 'failed'
    );
    return found ? structuredClone(found) : null;
  }

  async listJobRuns(limit: number = 25): Promise<StoredJobRunRecord[]> {
    return structuredClone(this.jobRuns.slice(0, limit));
  }

  async acquireLock(jobName: string, owner: string, ttlMs: number): Promise<boolean> {
    const now = Date.now();
    const existing = this.locks.get(jobName);
    if (existing && existing.expiresAtMs > now) {
      return false;
    }
    this.locks.set(jobName, {
      jobName,
      owner,
      lockedAtMs: now,
      expiresAtMs: now + ttlMs,
    });
    return true;
  }

  async releaseLock(jobName: string, owner?: string): Promise<void> {
    if (!owner) {
      this.locks.delete(jobName);
      return;
    }
    const existing = this.locks.get(jobName);
    if (existing && existing.owner === owner) {
      this.locks.delete(jobName);
    }
  }

  async listLocks(): Promise<StoredDistributedLock[]> {
    const now = Date.now();
    for (const [k, v] of this.locks.entries()) {
      if (v.expiresAtMs <= now) this.locks.delete(k);
    }
    return Array.from(this.locks.values()).map((l) => structuredClone(l));
  }
}

/**
 * Production Firestore Admin SDK persistent store (requires upgraded GCP project
 * with Cloud Billing & IAM role roles/datastore.user on runtime service account).
 */
export class FirestorePersistentStore implements PersistentStore {
  private readonly db: Firestore;
  private readonly status: PersistentStoreStatus;

  constructor(db: Firestore, projectId: string, databaseId: string) {
    this.db = db;
    this.status = {
      persistenceMode: 'firestore-admin',
      isDurable: true,
      storageBlocker: null,
      projectId,
      databaseId,
    };
  }

  getStatus(): PersistentStoreStatus {
    return { ...this.status };
  }

  async saveExamSession(session: StoredExamSession): Promise<void> {
    await this.db.collection('server_exam_sessions').doc(session.sessionId).set(session);
  }

  async getExamSession(sessionId: string): Promise<StoredExamSession | null> {
    const snap = await this.db.collection('server_exam_sessions').doc(sessionId).get();
    return snap.exists ? (snap.data() as StoredExamSession) : null;
  }

  async saveExamResult(result: ExamResultSummary): Promise<void> {
    await this.db.collection('server_exam_results').doc(result.resultId).set(result);
  }

  async savePublishedBank(questions: Question[], version: string, actor: string): Promise<void> {
    await this.db.runTransaction(async (tx) => {
      const bankRef = this.db.collection('server_state').doc('published_bank');
      tx.set(bankRef, { questions, version, updatedAt: new Date().toISOString(), updatedBy: actor });
      const verRef = this.db.collection('question_bank_versions').doc(version.replace(/[^a-zA-Z0-9_-]/g, '_'));
      tx.set(verRef, {
        version,
        publishedAt: new Date().toISOString(),
        questionCount: questions.length,
        actor,
        questions,
      });
    });
  }

  async getPublishedBank(): Promise<{ questions: Question[]; version: string } | null> {
    const snap = await this.db.collection('server_state').doc('published_bank').get();
    if (!snap.exists) return null;
    const d = snap.data() as { questions?: Question[]; version?: string };
    return Array.isArray(d.questions) && d.version ? { questions: d.questions, version: d.version } : null;
  }

  async listBankVersions(): Promise<StoredQuestionBankVersion[]> {
    const snap = await this.db
      .collection('question_bank_versions')
      .orderBy('publishedAt', 'desc')
      .limit(20)
      .get();
    return snap.docs.map((d) => d.data() as StoredQuestionBankVersion);
  }

  async saveScoringConfig(config: ExamScoringConfig): Promise<void> {
    await this.db.collection('server_state').doc('scoring_config').set(config);
  }

  async getScoringConfig(): Promise<ExamScoringConfig | null> {
    const snap = await this.db.collection('server_state').doc('scoring_config').get();
    return snap.exists ? (snap.data() as ExamScoringConfig) : null;
  }

  async getAiCache(key: string): Promise<StoredAiCacheEntry | null> {
    const snap = await this.db.collection('ai_response_cache').doc(key).get();
    if (!snap.exists) return null;
    const entry = snap.data() as StoredAiCacheEntry;
    if (entry.expiresAtMs <= Date.now()) {
      await this.db.collection('ai_response_cache').doc(key).delete().catch(() => {});
      return null;
    }
    return entry;
  }

  async setAiCache(entry: StoredAiCacheEntry): Promise<void> {
    await this.db.collection('ai_response_cache').doc(entry.key).set(entry);
  }

  async getAiCacheCount(): Promise<number> {
    const agg = await this.db.collection('ai_response_cache').count().get();
    return agg.data().count;
  }

  async getAiUsage(dateKey: string): Promise<StoredAiUsageState> {
    const snap = await this.db.collection('ai_usage_daily').doc(dateKey).get();
    return snap.exists ? (snap.data() as StoredAiUsageState) : emptyAiUsage(dateKey);
  }

  async recordAiUsage(params: {
    dateKey: string;
    userKey: string;
    callsDelta?: number;
    cacheHitsDelta?: number;
    dedupHitsDelta?: number;
    inputTokensDelta?: number;
    outputTokensDelta?: number;
    costUsdDelta?: number;
    userCountDelta?: number;
    globalBudgetUsd?: number;
    userDailyCap?: number;
  }): Promise<{ allowed: boolean; reason?: 'GLOBAL_BUDGET' | 'USER_QUOTA'; state: StoredAiUsageState }> {
    const ref = this.db.collection('ai_usage_daily').doc(params.dateKey);
    return this.db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const state: StoredAiUsageState = snap.exists
        ? (snap.data() as StoredAiUsageState)
        : emptyAiUsage(params.dateKey);
      const currentUserCount = state.userCounts[params.userKey] || 0;

      if (
        typeof params.globalBudgetUsd === 'number' &&
        state.estimatedCostUsd >= params.globalBudgetUsd &&
        ((params.userCountDelta || 0) > 0 || (params.callsDelta || 0) > 0)
      ) {
        return { allowed: false, reason: 'GLOBAL_BUDGET' as const, state };
      }
      if (
        typeof params.userDailyCap === 'number' &&
        (params.userCountDelta || 0) > 0 &&
        currentUserCount + (params.userCountDelta || 0) > params.userDailyCap
      ) {
        return { allowed: false, reason: 'USER_QUOTA' as const, state };
      }

      state.totalCalls += params.callsDelta || 0;
      state.cacheHits += params.cacheHitsDelta || 0;
      state.dedupHits += params.dedupHitsDelta || 0;
      state.estimatedInputTokens += params.inputTokensDelta || 0;
      state.estimatedOutputTokens += params.outputTokensDelta || 0;
      state.estimatedCostUsd = Number(
        (state.estimatedCostUsd + (params.costUsdDelta || 0)).toFixed(6)
      );
      if (params.userCountDelta) {
        state.userCounts[params.userKey] = currentUserCount + params.userCountDelta;
      }
      tx.set(ref, state);
      return { allowed: true, state };
    });
  }

  async savePipelineSchedule(schedule: UpdateScheduleConfig): Promise<void> {
    await this.db.collection('update_schedules').doc('primary').set(schedule);
  }

  async getPipelineSchedule(): Promise<UpdateScheduleConfig | null> {
    const snap = await this.db.collection('update_schedules').doc('primary').get();
    return snap.exists ? (snap.data() as UpdateScheduleConfig) : null;
  }

  async appendPipelineLog(log: ContentPipelineLog): Promise<void> {
    await this.db.collection('pipeline_logs').doc(log.id).set(log);
  }

  async listPipelineLogs(limit: number = 25): Promise<ContentPipelineLog[]> {
    const snap = await this.db
      .collection('pipeline_logs')
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get();
    return snap.docs.map((d) => d.data() as ContentPipelineLog);
  }

  async saveSourceSnapshots(snapshots: SourceSnapshotRecord[]): Promise<void> {
    await this.db.collection('server_state').doc('source_snapshots').set({
      snapshots,
      updatedAt: new Date().toISOString(),
    });
  }

  async getSourceSnapshots(): Promise<SourceSnapshotRecord[]> {
    const snap = await this.db.collection('server_state').doc('source_snapshots').get();
    const data = snap.data() as { snapshots?: SourceSnapshotRecord[] } | undefined;
    return Array.isArray(data?.snapshots) ? data!.snapshots! : [];
  }

  async saveJobRun(run: StoredJobRunRecord): Promise<void> {
    await this.db.collection('scheduler_job_runs').doc(run.jobRunId).set(run);
  }

  async findJobRunByIdempotencyKey(
    jobName: string,
    idempotencyKey: string
  ): Promise<StoredJobRunRecord | null> {
    const snap = await this.db
      .collection('scheduler_job_runs')
      .where('jobName', '==', jobName)
      .where('idempotencyKey', '==', idempotencyKey)
      .limit(5)
      .get();
    const match = snap.docs
      .map((d) => d.data() as StoredJobRunRecord)
      .find((r) => r.status !== 'failed');
    return match || null;
  }

  async listJobRuns(limit: number = 25): Promise<StoredJobRunRecord[]> {
    const snap = await this.db
      .collection('scheduler_job_runs')
      .orderBy('startedAt', 'desc')
      .limit(limit)
      .get();
    return snap.docs.map((d) => d.data() as StoredJobRunRecord);
  }

  async acquireLock(jobName: string, owner: string, ttlMs: number): Promise<boolean> {
    const ref = this.db.collection('distributed_locks').doc(jobName);
    return this.db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const now = Date.now();
      if (snap.exists) {
        const existing = snap.data() as StoredDistributedLock;
        if (existing.expiresAtMs > now) {
          return false;
        }
      }
      tx.set(ref, {
        jobName,
        owner,
        lockedAtMs: now,
        expiresAtMs: now + ttlMs,
      });
      return true;
    });
  }

  async releaseLock(jobName: string, owner?: string): Promise<void> {
    const ref = this.db.collection('distributed_locks').doc(jobName);
    await this.db.runTransaction(async (tx) => {
      if (!owner) {
        tx.delete(ref);
        return;
      }
      const snap = await tx.get(ref);
      if (snap.exists && (snap.data() as StoredDistributedLock).owner === owner) {
        tx.delete(ref);
      }
    });
  }

  async listLocks(): Promise<StoredDistributedLock[]> {
    const snap = await this.db.collection('distributed_locks').get();
    const now = Date.now();
    return snap.docs
      .map((d) => d.data() as StoredDistributedLock)
      .filter((l) => l.expiresAtMs > now);
  }
}

function readFirebaseConfig(): { projectId: string; databaseId: string } | null {
  try {
    const cfgPath = path.resolve(__dirname, '../firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      if (cfg?.projectId && cfg.projectId !== 'remixed-project-id') {
        return {
          projectId: String(cfg.projectId),
          databaseId: String(cfg.firestoreDatabaseId || '(default)'),
        };
      }
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Initializes the configured persistent store.
 * Never silently downgrades if ENABLE_FIRESTORE_ADMIN=true fails or if REQUIRE_PERSISTENT_STORAGE=true.
 */
export async function createPersistentStore(): Promise<PersistentStore> {
  const cfg = readFirebaseConfig();
  const enableFirestoreAdmin = process.env.ENABLE_FIRESTORE_ADMIN === 'true';
  const requirePersistent = process.env.REQUIRE_PERSISTENT_STORAGE === 'true';

  if (enableFirestoreAdmin && cfg) {
    try {
      const app = getApps().length ? getApp() : initializeApp({ projectId: cfg.projectId });
      const db =
        cfg.databaseId && cfg.databaseId !== '(default)'
          ? getFirestore(app, cfg.databaseId)
          : getFirestore(app);
      // Lightweight connectivity/IAM verification ping
      await db.collection('server_state').doc('health_ping').get();
      return new FirestorePersistentStore(db, cfg.projectId, cfg.databaseId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (requirePersistent) {
        throw new Error(
          `[STORAGE_BLOCKER] Gagal terhubung ke Firestore Admin SDK (${cfg.projectId}/${cfg.databaseId}): ${msg}. Periksa billing/IAM roles/datastore.user.`
        );
      }
      console.error(
        `[STORAGE_BLOCKER] Firestore Admin SDK gagal diakses (${msg}). Server berjalan dalam mode terbatas volatile-memory-starter-tier (isDurable=false).`
      );
      return new VolatileMemoryStore({
        projectId: cfg.projectId,
        databaseId: cfg.databaseId,
        storageBlocker: `Firestore Admin SDK gagal diakses: ${msg}. Pastikan billing aktif dan IAM role roles/datastore.user diberikan pada runtime service account.`,
      });
    }
  }

  if (requirePersistent) {
    throw new Error(
      '[STORAGE_BLOCKER] REQUIRE_PERSISTENT_STORAGE=true tetapi ENABLE_FIRESTORE_ADMIN belum diaktifkan pada proyek ber-IAM.'
    );
  }

  return new VolatileMemoryStore({
    projectId: cfg?.projectId ?? null,
    databaseId: cfg?.databaseId ?? null,
  });
}

/**
 * Bounded retry helper for scheduled pipeline jobs.
 */
export async function executeWithRetry<T>(
  fn: (attempt: number) => Promise<T>,
  maxRetries: number = 2,
  delayMs: number = 250
): Promise<{ result: T; attempts: number }> {
  let attempt = 0;
  let lastError: unknown;
  while (attempt <= maxRetries) {
    attempt += 1;
    try {
      const result = await fn(attempt);
      return { result, attempts: attempt };
    } catch (err) {
      lastError = err;
      if (attempt <= maxRetries) {
        await new Promise((r) => setTimeout(r, delayMs * attempt));
      }
    }
  }
  throw lastError;
}

export function createJobRunId(jobName: string): string {
  return `job-${jobName}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
}
