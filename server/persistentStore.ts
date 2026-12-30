import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getApps, getApp, initializeApp } from 'firebase-admin/app';
import { FieldPath, Timestamp, getFirestore, type Firestore } from 'firebase-admin/firestore';
import type {
  AuditLogEntry,
  ContentPipelineLog,
  ExamAnswerRecord,
  ExamCategory,
  ExamResultSummary,
  ExamScoringConfig,
  OptionKey,
  PublicExamQuestion,
  Question,
  UpdateScheduleConfig,
} from '../src/types.ts';
import type {
  InvoiceRecord,
  PaymentSettingsConfig,
  SubscriptionPlanConfig,
  UserSubscriptionEntitlement,
} from '../src/lib/commerce.ts';
import type { QuotaActorType, QuotaSettingsConfig } from '../src/lib/quota.ts';
import type { DigitalLibraryItem } from '../src/data/digitalLibrary.ts';
import type { SourceSnapshotRecord } from './sourceMonitor.ts';
import type {
  IntelligenceAnswerRecord,
  IntelligenceAttemptRecord,
  IntelligenceDomainSpec,
  IntelligenceItemParameter,
  IntelligenceNormTable,
  IntelligenceQuestion,
  IntelligenceResultRecord,
  IntelligenceTestVersionRecord,
  IqValidationGates,
} from '../src/lib/intelligenceTypes.ts';
import {
  buildQuestionVersionId,
  classifyQuestionPool,
  computeCatalogCounts,
  decodeCursor,
  encodeCursor,
  hashUserKey,
  reassembleQuestionFromSplit,
  splitQuestionForStorage,
  type CatalogMetaDoc,
  type PerQuestionVersionDoc,
  type QuestionAnswerKeyDoc,
  type QuestionMetadataDoc,
  type QuestionPoolType,
  type QuestionPublicContentDoc,
} from './questionStorage.ts';

export interface TryoutEventConfig {
  id: string;
  title: string;
  packageId: string;
  scheduleLabel: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  isPremium: boolean;
  description: string;
  updatedAt: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface StoredExamQuestionRef {
  questionId: string;
  versionId: string;
  orderIndex: number;
  optionOrder?: OptionKey[];
}

export interface StoredExamSessionMeta {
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
  questionRefs: StoredExamQuestionRef[];
  currentIndex: number;
  submitted: boolean;
  submittedAtMs?: number;
  updatedAtMs?: number;
  resultId?: string;
}

export interface StoredDailyQuotaLedger {
  actorKeyHash: string;
  actorType: QuotaActorType;
  userEmail?: string;
  dateKey: string; // YYYY-MM-DD in Asia/Jakarta (WIB)
  questionIds: string[];
  updatedAt: string;
}

export interface StoredPracticeSessionAnswer {
  questionId: string;
  selectedKey: OptionKey | null;
  flagged: boolean;
  isCorrect?: boolean;
  earnedScore?: number;
  savedAt: string;
  clientSeq: number;
}

export interface StoredPracticeSession {
  sessionId: string;
  sessionAccessToken: string;
  mode: 'practice' | 'diagnostic';
  actorKeyHash: string;
  userId: string;
  actorLabel: string;
  title: string;
  category: string;
  questionIds: string[];
  questionVersions: Record<string, number>;
  currentIndex: number;
  answers: Record<string, StoredPracticeSessionAnswer>;
  status: 'active' | 'completed';
  startedAtMs: number;
  updatedAtMs: number;
  completedAtMs?: number;
}

export interface ConsumeDailyQuotaOutcome {
  allowedIds: string[];
  newlyChargedIds: string[];
  blockedIds: string[];
  usedCount: number;
  remaining: number;
}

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
  questions?: Question[];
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
  reservedCostUsd?: number;
  userCounts: Record<string, number>;
}

export interface StoredAiBudgetReservation {
  reservationId: string;
  dateKey: string;
  userKeyHash: string;
  reservedCostUsd: number;
  actualCostUsd?: number;
  status: 'reserved' | 'committed' | 'released';
  createdAtMs: number;
  expiresAtMs: number;
}

export interface StoredQuestionReport {
  id: string;
  userId: string;
  userName: string;
  questionId: string;
  reason: string;
  status: 'open' | 'reviewed' | 'resolved' | 'rejected';
  editorNote?: string;
  revisionVersionId?: string;
  studentNotified?: boolean;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface StoredNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'reminder' | 'tryout' | 'result' | 'milestone' | 'system';
  read: boolean;
  createdAt: string;
}

export interface StoredAuditLog {
  id: string;
  actorUid: string;
  actorEmail?: string;
  action: string;
  detail: string;
  createdAt: string;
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
  schemaMode: 'per-question-v6';
}

export interface QuestionPageResult<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
  catalogVersion: string;
}

export interface SaveAnswerResult {
  saved: boolean;
  reason?: 'STALE_WRITE' | 'SUBMITTED' | 'NOT_FOUND' | 'EXPIRED';
  clientSeq?: number;
}

export interface PersistentSnapshot {
  sessions: Record<string, StoredExamSession>;
  results: Record<string, ExamResultSummary>;
  publishedBank: Question[];
  publishedBankVersion: string;
  catalogMeta?: CatalogMetaDoc;
  bankVersions: StoredQuestionBankVersion[];
  scoringConfig: ExamScoringConfig | null;
  aiCache: Record<string, StoredAiCacheEntry>;
  aiUsage: StoredAiUsageState;
  aiReservations?: Record<string, StoredAiBudgetReservation>;
  pipelineSchedule: UpdateScheduleConfig | null;
  pipelineLogs: ContentPipelineLog[];
  sourceSnapshots: SourceSnapshotRecord[];
  jobRuns: StoredJobRunRecord[];
  locks: Record<string, StoredDistributedLock>;
  questionReports?: StoredQuestionReport[];
  notifications?: StoredNotification[];
  auditLogs?: StoredAuditLog[];
}

export interface PersistentStore {
  getStatus(): PersistentStoreStatus;

  // Exam sessions, independent answers & immutable results
  saveExamSession(session: StoredExamSession): Promise<void>;
  getExamSession(sessionId: string): Promise<StoredExamSession | null>;
  saveExamAnswer(
    sessionId: string,
    answer: ExamAnswerRecord,
    options?: { clientSeq?: number; savedAtMs?: number; currentIndex?: number }
  ): Promise<SaveAnswerResult>;
  saveExamResult(result: ExamResultSummary, userId?: string): Promise<void>;
  getExamResult(resultId: string): Promise<ExamResultSummary | null>;

  // Per-question catalog, immutable version snapshots & cross-instance cache metadata
  savePublishedBank(questions: Question[], version: string, actor: string): Promise<void>;
  saveQuestionItem(
    question: Question,
    actor: string,
    note?: string
  ): Promise<{ versionId: string; catalogVersion: string }>;
  getCatalogMeta(): Promise<CatalogMetaDoc | null>;
  getPublishedBank(): Promise<{ questions: Question[]; version: string } | null>;
  getQuestionById(questionId: string): Promise<Question | null>;
  getPublicQuestionById(questionId: string): Promise<PublicExamQuestion | null>;
  getQuestionVersion(versionId: string): Promise<PerQuestionVersionDoc | null>;
  listPublicQuestionsPage(params: {
    category?: ExamCategory;
    pool?: QuestionPoolType;
    limit?: number;
    cursor?: string;
  }): Promise<QuestionPageResult<PublicExamQuestion>>;
  listQuestionsPage(params: {
    category?: ExamCategory;
    pool?: QuestionPoolType;
    limit?: number;
    cursor?: string;
  }): Promise<QuestionPageResult<Question>>;
  listBankVersions(): Promise<StoredQuestionBankVersion[]>;

  // Scoring config
  saveScoringConfig(config: ExamScoringConfig): Promise<void>;
  getScoringConfig(): Promise<ExamScoringConfig | null>;

  // Persistent AI cache, bounded per-user usage & two-phase budget reservations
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
  reserveAiBudget(params: {
    dateKey: string;
    userKey: string;
    estimatedCostUsd: number;
    globalBudgetUsd: number;
    userDailyCap: number;
    ttlMs?: number;
  }): Promise<{ allowed: boolean; reason?: 'GLOBAL_BUDGET' | 'USER_QUOTA'; reservationId?: string }>;
  settleAiBudgetReservation(params: {
    reservationId: string;
    committed: boolean;
    actualCostUsd?: number;
    inputTokensDelta?: number;
    outputTokensDelta?: number;
  }): Promise<void>;

  // Question reports, notifications & audit logs
  createQuestionReport(report: StoredQuestionReport): Promise<StoredQuestionReport>;
  listQuestionReports(params?: {
    status?: StoredQuestionReport['status'];
    userId?: string;
    limit?: number;
  }): Promise<StoredQuestionReport[]>;
  updateQuestionReport(
    reportId: string,
    patch: Partial<
      Pick<
        StoredQuestionReport,
        'status' | 'editorNote' | 'revisionVersionId' | 'resolvedAt' | 'resolvedBy' | 'studentNotified'
      >
    >
  ): Promise<StoredQuestionReport | null>;
  createNotification(notification: StoredNotification): Promise<StoredNotification>;
  listUserNotifications(userId: string, limit?: number): Promise<StoredNotification[]>;
  appendAuditLog(log: StoredAuditLog): Promise<void>;
  listAuditLogs(limit?: number): Promise<StoredAuditLog[]>;

  // Pipeline state, per-source snapshots, logs, and scheduler execution records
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

  // V5 Commercial Plans, Payment Config, Invoices & Entitlements
  savePlansConfig(plans: SubscriptionPlanConfig[]): Promise<void>;
  getPlansConfig(): Promise<SubscriptionPlanConfig[] | null>;
  savePaymentConfig(config: PaymentSettingsConfig): Promise<void>;
  getPaymentConfig(): Promise<PaymentSettingsConfig | null>;
  saveInvoice(invoice: InvoiceRecord): Promise<void>;
  getInvoice(invoiceId: string): Promise<InvoiceRecord | null>;
  listInvoices(userId?: string): Promise<InvoiceRecord[]>;
  saveUserEntitlement(ent: UserSubscriptionEntitlement): Promise<void>;
  getUserEntitlement(userId: string): Promise<UserSubscriptionEntitlement | null>;
  appendCommerceAuditLog(entry: AuditLogEntry): Promise<void>;
  listCommerceAuditLogs(limit?: number): Promise<AuditLogEntry[]>;
  saveTryoutEvents(events: TryoutEventConfig[]): Promise<void>;
  getTryoutEvents(): Promise<TryoutEventConfig[] | null>;
  saveLibraryItems(items: DigitalLibraryItem[]): Promise<void>;
  getLibraryItems(): Promise<DigitalLibraryItem[] | null>;

  // LulusAja Intelligence Test (normalized psychometric-ready collections)
  seedIntelligenceCatalog(params: {
    testVersion: IntelligenceTestVersionRecord;
    domains: IntelligenceDomainSpec[];
    questions: IntelligenceQuestion[];
    validationGates: IqValidationGates;
  }): Promise<void>;
  getIntelligenceMeta(): Promise<{
    testVersion: IntelligenceTestVersionRecord | null;
    domains: IntelligenceDomainSpec[];
    validationGates: IqValidationGates | null;
    activeNorm: IntelligenceNormTable | null;
  }>;
  listIntelligenceQuestions(params?: { includeInactive?: boolean }): Promise<IntelligenceQuestion[]>;
  getIntelligenceQuestion(questionId: string): Promise<IntelligenceQuestion | null>;
  saveIntelligenceQuestion(question: IntelligenceQuestion): Promise<IntelligenceQuestion>;
  saveIntelligenceAttempt(attempt: IntelligenceAttemptRecord): Promise<void>;
  getIntelligenceAttempt(attemptId: string): Promise<IntelligenceAttemptRecord | null>;
  listIntelligenceAttempts(): Promise<IntelligenceAttemptRecord[]>;
  saveIntelligenceResponse(
    attemptId: string,
    answer: IntelligenceAnswerRecord,
    currentIndex?: number
  ): Promise<{ saved: boolean; reason?: 'NOT_FOUND' | 'SUBMITTED' | 'EXPIRED' | 'STALE_WRITE'; clientSeq?: number }>;
  saveIntelligenceResult(result: IntelligenceResultRecord): Promise<void>;
  getIntelligenceResult(resultId: string): Promise<IntelligenceResultRecord | null>;
  listIntelligenceResults(userId?: string): Promise<IntelligenceResultRecord[]>;
  listIntelligenceItemParameters(): Promise<IntelligenceItemParameter[]>;
  saveIntelligenceItemParameter(param: IntelligenceItemParameter): Promise<void>;
  listIntelligenceNorms(): Promise<IntelligenceNormTable[]>;

  // Daily WIB free quota ledger, settings, persistent practice/diagnostic sessions & admin overviews
  getQuotaSettings(): Promise<QuotaSettingsConfig | null>;
  saveQuotaSettings(cfg: QuotaSettingsConfig): Promise<void>;
  getDailyQuotaLedger(actorKeyHash: string, dateKey: string): Promise<StoredDailyQuotaLedger | null>;
  consumeDailyQuotaAtomic(params: {
    actorKeyHash: string;
    actorType: QuotaActorType;
    userEmail?: string;
    dateKey: string;
    requestedIds: string[];
    limit: number;
  }): Promise<ConsumeDailyQuotaOutcome>;
  listDailyQuotaLedgers(dateKey: string, limit?: number): Promise<StoredDailyQuotaLedger[]>;
  listExamSessionsForUser(userId: string): Promise<StoredExamSession[]>;
  listRecentExamSessions(limit?: number): Promise<StoredExamSession[]>;
  savePracticeSession(session: StoredPracticeSession): Promise<void>;
  getPracticeSession(sessionId: string): Promise<StoredPracticeSession | null>;
  listActivePracticeSessionsForActor(actorKeyHash: string): Promise<StoredPracticeSession[]>;
  listRecentPracticeSessions(limit?: number): Promise<StoredPracticeSession[]>;
  savePracticeAnswer(
    sessionId: string,
    answer: StoredPracticeSessionAnswer,
    currentIndex?: number
  ): Promise<{ saved: boolean; reason?: 'NOT_FOUND' | 'COMPLETED' | 'STALE_WRITE'; clientSeq?: number }>;
  listAllUserEntitlements(): Promise<UserSubscriptionEntitlement[]>;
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
    reservedCostUsd: 0,
    userCounts: {},
  };
}

function applyOptionOrder(
  question: Question,
  optionOrder?: OptionKey[]
): { internalQuestion: Question; publicQuestion: PublicExamQuestion } {
  const keys: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];
  let options = question.options.map((o) => ({ ...o }));
  let figuralOptionCells = question.figuralSpec?.optionCells.map((oc) => ({ ...oc }));
  let correctKey = question.correctKey;

  if (optionOrder && optionOrder.length === 5 && options.length === 5) {
    const byOrigKey = new Map(options.map((o) => [o.key, o]));
    let newCorrect: OptionKey | undefined;
    options = optionOrder.map((origKey, idx) => {
      const matched = byOrigKey.get(origKey) || options[idx];
      const nextKey = keys[idx];
      if (question.correctKey && matched.key === question.correctKey) {
        newCorrect = nextKey;
      }
      return { ...matched, key: nextKey };
    });
    correctKey = newCorrect;
    if (figuralOptionCells && figuralOptionCells.length === 5) {
      const cellMap = new Map(figuralOptionCells.map((c) => [c.key, c]));
      figuralOptionCells = optionOrder.map((origKey, idx) => {
        const matched = cellMap.get(origKey) || figuralOptionCells![idx];
        return { ...matched, key: keys[idx] };
      });
    }
  }

  const internalQuestion: Question = {
    ...question,
    options,
    correctKey,
    figuralSpec:
      question.figuralSpec && figuralOptionCells
        ? { ...question.figuralSpec, optionCells: figuralOptionCells }
        : question.figuralSpec,
  };

  const publicQuestion: PublicExamQuestion = {
    id: internalQuestion.id,
    category: internalQuestion.category,
    subcategory: internalQuestion.subcategory,
    difficulty: internalQuestion.difficulty,
    prompt: internalQuestion.prompt,
    ...(internalQuestion.latex ? { latex: internalQuestion.latex } : {}),
    ...(internalQuestion.tableData ? { tableData: internalQuestion.tableData } : {}),
    ...(internalQuestion.svgDiagramType ? { svgDiagramType: internalQuestion.svgDiagramType } : {}),
    ...(internalQuestion.figuralSpec
      ? {
          figuralSpec: {
            mode: internalQuestion.figuralSpec.mode,
            cells: internalQuestion.figuralSpec.cells,
            optionCells: internalQuestion.figuralSpec.optionCells,
          },
        }
      : {}),
    options: internalQuestion.options.map((o) => ({
      ...(o.optionId ? { optionId: o.optionId } : {}),
      key: o.key,
      text: o.text,
    })),
    curriculumVersion: internalQuestion.curriculumVersion,
    contentOrigin: internalQuestion.contentOrigin,
    isHots: internalQuestion.isHots,
    estimatedSeconds: internalQuestion.estimatedSeconds,
  };

  return { internalQuestion, publicQuestion };
}

/**
 * Explicit in-memory store used ONLY when Firestore Admin SDK is unavailable
 * (e.g., Starter Tier without IAM/billing) or in unit tests.
 * Uses the exact same per-question split, cursor pagination, answer seq guards,
 * and two-phase AI budget reservation semantics as FirestorePersistentStore.
 */
export class VolatileMemoryStore implements PersistentStore {
  private sessions = new Map<string, StoredExamSession>();
  private answerSeqs = new Map<string, number>();
  private answerTimes = new Map<string, number>();
  private results = new Map<string, ExamResultSummary>();

  private questionMeta = new Map<string, QuestionMetadataDoc>();
  private questionPublic = new Map<string, QuestionPublicContentDoc>();
  private questionKeys = new Map<string, QuestionAnswerKeyDoc>();
  private questionVersions = new Map<string, PerQuestionVersionDoc>();
  private catalogMeta: CatalogMetaDoc | null = null;
  private bankVersions: StoredQuestionBankVersion[] = [];

  private scoringConfig: ExamScoringConfig | null = null;
  private aiCache = new Map<string, StoredAiCacheEntry>();
  private aiUsage: StoredAiUsageState = emptyAiUsage(new Date().toISOString().slice(0, 10));
  private aiReservations = new Map<string, StoredAiBudgetReservation>();
  private questionReports = new Map<string, StoredQuestionReport>();
  private notifications = new Map<string, StoredNotification>();
  private auditLogs: StoredAuditLog[] = [];
  private pipelineSchedule: UpdateScheduleConfig | null = null;
  private pipelineLogs: ContentPipelineLog[] = [];
  private sourceSnapshots = new Map<string, SourceSnapshotRecord>();
  private jobRuns: StoredJobRunRecord[] = [];
  private locks = new Map<string, StoredDistributedLock>();
  private plansConfig: SubscriptionPlanConfig[] | null = null;
  private paymentConfig: PaymentSettingsConfig | null = null;
  private invoices = new Map<string, InvoiceRecord>();
  private userEntitlements = new Map<string, UserSubscriptionEntitlement>();
  private commerceAuditLogs: AuditLogEntry[] = [];
  private tryoutEvents: TryoutEventConfig[] | null = null;
  private libraryItems: DigitalLibraryItem[] | null = null;

  // Intelligence Test collections
  private intelTestVersion: IntelligenceTestVersionRecord | null = null;
  private intelDomains: IntelligenceDomainSpec[] = [];
  private intelValidationGates: IqValidationGates | null = null;
  private intelQuestions = new Map<string, IntelligenceQuestion>();
  private intelAttempts = new Map<string, IntelligenceAttemptRecord>();
  private intelResponseSeqs = new Map<string, number>();
  private intelResults = new Map<string, IntelligenceResultRecord>();
  private intelItemParams = new Map<string, IntelligenceItemParameter>();
  private intelNorms = new Map<string, IntelligenceNormTable>();

  // Daily WIB quota & persistent practice/diagnostic sessions
  private quotaSettings: QuotaSettingsConfig | null = null;
  private dailyQuotaLedgers = new Map<string, StoredDailyQuotaLedger>();
  private practiceSessions = new Map<string, StoredPracticeSession>();
  private practiceSeqs = new Map<string, number>();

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
      schemaMode: 'per-question-v6',
    };
  }

  getStatus(): PersistentStoreStatus {
    return { ...this.status };
  }

  private getAllReassembledQuestions(): Question[] {
    const out: Question[] = [];
    const sortedIds = Array.from(this.questionMeta.keys()).sort();
    for (const id of sortedIds) {
      const meta = this.questionMeta.get(id);
      const pub = this.questionPublic.get(id);
      const key = this.questionKeys.get(id);
      if (meta && pub && key) {
        out.push(reassembleQuestionFromSplit(meta, pub, key));
      }
    }
    return out;
  }

  exportSnapshot(): PersistentSnapshot {
    const allQuestions = this.getAllReassembledQuestions();
    return structuredClone({
      sessions: Object.fromEntries(this.sessions.entries()),
      results: Object.fromEntries(this.results.entries()),
      publishedBank: allQuestions,
      publishedBankVersion: this.catalogMeta?.catalogVersion || '',
      catalogMeta: this.catalogMeta || undefined,
      bankVersions: this.bankVersions,
      scoringConfig: this.scoringConfig,
      aiCache: Object.fromEntries(this.aiCache.entries()),
      aiUsage: this.aiUsage,
      aiReservations: Object.fromEntries(this.aiReservations.entries()),
      pipelineSchedule: this.pipelineSchedule,
      pipelineLogs: this.pipelineLogs,
      sourceSnapshots: Array.from(this.sourceSnapshots.values()),
      jobRuns: this.jobRuns,
      locks: Object.fromEntries(this.locks.entries()),
      questionReports: Array.from(this.questionReports.values()),
      notifications: Array.from(this.notifications.values()),
      auditLogs: this.auditLogs,
    });
  }

  importSnapshot(snapshot: PersistentSnapshot): void {
    const cloned = structuredClone(snapshot);
    this.sessions = new Map(Object.entries(cloned.sessions));
    this.results = new Map(Object.entries(cloned.results));
    this.questionMeta.clear();
    this.questionPublic.clear();
    this.questionKeys.clear();
    this.questionVersions.clear();
    for (const q of cloned.publishedBank || []) {
      const split = splitQuestionForStorage(q, 'snapshot-import');
      this.questionMeta.set(q.id, split.metadata);
      this.questionPublic.set(q.id, split.publicContent);
      this.questionKeys.set(q.id, split.answerKey);
      this.questionVersions.set(split.versionDoc.versionId, split.versionDoc);
    }
    if (cloned.catalogMeta) {
      this.catalogMeta = cloned.catalogMeta;
    } else if (cloned.publishedBankVersion) {
      const counts = computeCatalogCounts(cloned.publishedBank || []);
      this.catalogMeta = {
        catalogVersion: cloned.publishedBankVersion,
        catalogSeq: 1,
        readMode: 'per-question',
        ...counts,
        updatedAt: new Date().toISOString(),
        updatedBy: 'snapshot-import',
      };
    }
    this.bankVersions = cloned.bankVersions;
    this.scoringConfig = cloned.scoringConfig;
    this.aiCache = new Map(Object.entries(cloned.aiCache));
    this.aiUsage = cloned.aiUsage;
    this.aiReservations = new Map(Object.entries(cloned.aiReservations || {}));
    this.pipelineSchedule = cloned.pipelineSchedule;
    this.pipelineLogs = cloned.pipelineLogs;
    this.sourceSnapshots = new Map((cloned.sourceSnapshots || []).map((s) => [s.sourceId, s]));
    this.jobRuns = cloned.jobRuns;
    this.locks = new Map(Object.entries(cloned.locks));
    this.questionReports = new Map((cloned.questionReports || []).map((r) => [r.id, r]));
    this.notifications = new Map((cloned.notifications || []).map((n) => [n.id, n]));
    this.auditLogs = cloned.auditLogs || [];
  }

  async saveExamSession(session: StoredExamSession): Promise<void> {
    this.sessions.set(session.sessionId, structuredClone(session));
    for (const q of session.questions) {
      const verId = buildQuestionVersionId(q.id, q.version || 1);
      if (!this.questionVersions.has(verId)) {
        this.questionVersions.set(verId, {
          versionId: verId,
          questionId: q.id,
          version: Math.max(1, Math.round(q.version || 1)),
          publishedAt: q.updatedAt || new Date().toISOString(),
          actor: 'session-snapshot',
          note: 'Immutable session question version',
          question: structuredClone(q),
        });
      }
    }
  }

  async getExamSession(sessionId: string): Promise<StoredExamSession | null> {
    const found = this.sessions.get(sessionId);
    return found ? structuredClone(found) : null;
  }

  async saveExamAnswer(
    sessionId: string,
    answer: ExamAnswerRecord,
    options?: { clientSeq?: number; savedAtMs?: number; currentIndex?: number }
  ): Promise<SaveAnswerResult> {
    const session = this.sessions.get(sessionId);
    if (!session) return { saved: false, reason: 'NOT_FOUND' };
    if (session.submitted) return { saved: false, reason: 'SUBMITTED' };
    if (Date.now() > session.endsAtMs + 2000) return { saved: false, reason: 'EXPIRED' };

    const key = `${sessionId}::${answer.questionId}`;
    const incomingSeq = options?.clientSeq;
    const incomingTimeMs = options?.savedAtMs ?? (Date.parse(answer.savedAt) || Date.now());
    const prevSeq = this.answerSeqs.get(key);
    const prevTimeMs = this.answerTimes.get(key);

    if (typeof incomingSeq === 'number' && typeof prevSeq === 'number' && incomingSeq < prevSeq) {
      return { saved: false, reason: 'STALE_WRITE', clientSeq: prevSeq };
    }
    if (
      typeof incomingSeq !== 'number' &&
      typeof prevTimeMs === 'number' &&
      incomingTimeMs < prevTimeMs
    ) {
      return { saved: false, reason: 'STALE_WRITE' };
    }

    session.answers[answer.questionId] = structuredClone(answer);
    if (typeof options?.currentIndex === 'number') {
      session.currentIndex = Math.min(
        Math.max(0, session.publicQuestions.length - 1),
        Math.max(0, options.currentIndex)
      );
    }
    const nextSeq = typeof incomingSeq === 'number' ? incomingSeq : (prevSeq ?? 0) + 1;
    this.answerSeqs.set(key, nextSeq);
    this.answerTimes.set(key, incomingTimeMs);
    return { saved: true, clientSeq: nextSeq };
  }

  async saveExamResult(result: ExamResultSummary, _userId?: string): Promise<void> {
    this.results.set(result.resultId, structuredClone(result));
  }

  async getExamResult(resultId: string): Promise<ExamResultSummary | null> {
    const found = this.results.get(resultId);
    return found ? structuredClone(found) : null;
  }

  async savePublishedBank(questions: Question[], version: string, actor: string): Promise<void> {
    const nowIso = new Date().toISOString();
    for (const q of questions) {
      const split = splitQuestionForStorage(q, actor, `Batch publish ${version}`);
      this.questionMeta.set(q.id, split.metadata);
      this.questionPublic.set(q.id, split.publicContent);
      this.questionKeys.set(q.id, split.answerKey);
      this.questionVersions.set(split.versionDoc.versionId, split.versionDoc);
    }
    const nextSeq = (this.catalogMeta?.catalogSeq || 0) + 1;
    const allCurrent = this.getAllReassembledQuestions();
    const counts = computeCatalogCounts(allCurrent);
    this.catalogMeta = {
      catalogVersion: version,
      catalogSeq: nextSeq,
      readMode: 'per-question',
      ...counts,
      updatedAt: nowIso,
      updatedBy: actor,
    };
    this.bankVersions.unshift({
      version,
      publishedAt: nowIso,
      questionCount: questions.length,
      actor,
    });
    if (this.bankVersions.length > 20) this.bankVersions.length = 20;
  }

  async saveQuestionItem(
    question: Question,
    actor: string,
    note: string = 'Pembaruan per-soal'
  ): Promise<{ versionId: string; catalogVersion: string }> {
    const existingMeta = this.questionMeta.get(question.id);
    const nextVersion = existingMeta ? existingMeta.version + 1 : Math.max(1, question.version || 1);
    const versionedQuestion: Question = {
      ...structuredClone(question),
      version: nextVersion,
      updatedAt: new Date().toISOString(),
    };
    const split = splitQuestionForStorage(versionedQuestion, actor, note);
    this.questionMeta.set(versionedQuestion.id, split.metadata);
    this.questionPublic.set(versionedQuestion.id, split.publicContent);
    this.questionKeys.set(versionedQuestion.id, split.answerKey);
    this.questionVersions.set(split.versionDoc.versionId, split.versionDoc);

    const nextSeq = (this.catalogMeta?.catalogSeq || 0) + 1;
    const catalogVersion = `${versionedQuestion.updatedAt}#${nextSeq}`;
    const counts = computeCatalogCounts(this.getAllReassembledQuestions());
    this.catalogMeta = {
      catalogVersion,
      catalogSeq: nextSeq,
      readMode: 'per-question',
      ...counts,
      updatedAt: versionedQuestion.updatedAt,
      updatedBy: actor,
    };
    this.bankVersions.unshift({
      version: catalogVersion,
      publishedAt: versionedQuestion.updatedAt,
      questionCount: counts.totalQuestions,
      actor,
    });
    if (this.bankVersions.length > 20) this.bankVersions.length = 20;
    return { versionId: split.versionDoc.versionId, catalogVersion };
  }

  async getCatalogMeta(): Promise<CatalogMetaDoc | null> {
    return this.catalogMeta ? structuredClone(this.catalogMeta) : null;
  }

  async getPublishedBank(): Promise<{ questions: Question[]; version: string } | null> {
    if (this.questionMeta.size === 0 || !this.catalogMeta) return null;
    return {
      questions: structuredClone(this.getAllReassembledQuestions()),
      version: this.catalogMeta.catalogVersion,
    };
  }

  async getQuestionById(questionId: string): Promise<Question | null> {
    const meta = this.questionMeta.get(questionId);
    const pub = this.questionPublic.get(questionId);
    const key = this.questionKeys.get(questionId);
    if (!meta || !pub || !key) return null;
    return structuredClone(reassembleQuestionFromSplit(meta, pub, key));
  }

  async getPublicQuestionById(questionId: string): Promise<PublicExamQuestion | null> {
    const pub = this.questionPublic.get(questionId);
    return pub ? structuredClone(pub.publicQuestion) : null;
  }

  async getQuestionVersion(versionId: string): Promise<PerQuestionVersionDoc | null> {
    const doc = this.questionVersions.get(versionId);
    return doc ? structuredClone(doc) : null;
  }

  async listPublicQuestionsPage(params: {
    category?: ExamCategory;
    pool?: QuestionPoolType;
    limit?: number;
    cursor?: string;
  }): Promise<QuestionPageResult<PublicExamQuestion>> {
    const pageLimit = Math.min(100, Math.max(1, params.limit || 20));
    const afterId = decodeCursor(params.cursor);
    const metas = Array.from(this.questionMeta.values())
      .filter((m) => (!params.category ? true : m.category === params.category))
      .filter((m) => (!params.pool ? true : m.poolType === params.pool))
      .sort((a, b) => a.id.localeCompare(b.id));
    const startIdx = afterId ? metas.findIndex((m) => m.id > afterId) : 0;
    const slice = startIdx < 0 ? [] : metas.slice(startIdx, startIdx + pageLimit + 1);
    const hasMore = slice.length > pageLimit;
    const pageMetas = hasMore ? slice.slice(0, pageLimit) : slice;
    const items = pageMetas
      .map((m) => this.questionPublic.get(m.id)?.publicQuestion)
      .filter((q): q is PublicExamQuestion => Boolean(q))
      .map((q) => structuredClone(q));
    return {
      items,
      hasMore,
      nextCursor: hasMore && pageMetas.length > 0 ? encodeCursor(pageMetas[pageMetas.length - 1].id) : null,
      catalogVersion: this.catalogMeta?.catalogVersion || '',
    };
  }

  async listQuestionsPage(params: {
    category?: ExamCategory;
    pool?: QuestionPoolType;
    limit?: number;
    cursor?: string;
  }): Promise<QuestionPageResult<Question>> {
    const pageLimit = Math.min(100, Math.max(1, params.limit || 20));
    const afterId = decodeCursor(params.cursor);
    const metas = Array.from(this.questionMeta.values())
      .filter((m) => (!params.category ? true : m.category === params.category))
      .filter((m) => (!params.pool ? true : m.poolType === params.pool))
      .sort((a, b) => a.id.localeCompare(b.id));
    const startIdx = afterId ? metas.findIndex((m) => m.id > afterId) : 0;
    const slice = startIdx < 0 ? [] : metas.slice(startIdx, startIdx + pageLimit + 1);
    const hasMore = slice.length > pageLimit;
    const pageMetas = hasMore ? slice.slice(0, pageLimit) : slice;
    const items: Question[] = [];
    for (const m of pageMetas) {
      const pub = this.questionPublic.get(m.id);
      const key = this.questionKeys.get(m.id);
      if (pub && key) items.push(structuredClone(reassembleQuestionFromSplit(m, pub, key)));
    }
    return {
      items,
      hasMore,
      nextCursor: hasMore && pageMetas.length > 0 ? encodeCursor(pageMetas[pageMetas.length - 1].id) : null,
      catalogVersion: this.catalogMeta?.catalogVersion || '',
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
    const projectedCost =
      this.aiUsage.estimatedCostUsd + (this.aiUsage.reservedCostUsd || 0) + (params.costUsdDelta || 0);
    if (
      typeof params.globalBudgetUsd === 'number' &&
      projectedCost > params.globalBudgetUsd &&
      (params.callsDelta || 0) > 0
    ) {
      return { allowed: false, reason: 'GLOBAL_BUDGET', state: structuredClone(this.aiUsage) };
    }
    if (
      typeof params.globalBudgetUsd === 'number' &&
      this.aiUsage.estimatedCostUsd + (this.aiUsage.reservedCostUsd || 0) >= params.globalBudgetUsd &&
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

  async reserveAiBudget(params: {
    dateKey: string;
    userKey: string;
    estimatedCostUsd: number;
    globalBudgetUsd: number;
    userDailyCap: number;
    ttlMs?: number;
  }): Promise<{ allowed: boolean; reason?: 'GLOBAL_BUDGET' | 'USER_QUOTA'; reservationId?: string }> {
    if (this.aiUsage.dateKey !== params.dateKey) {
      this.aiUsage = emptyAiUsage(params.dateKey);
    }
    const now = Date.now();
    // Clean expired reservations automatically
    for (const [id, r] of this.aiReservations.entries()) {
      if (r.status === 'reserved' && r.expiresAtMs <= now) {
        r.status = 'released';
        this.aiUsage.reservedCostUsd = Math.max(
          0,
          Number(((this.aiUsage.reservedCostUsd || 0) - r.reservedCostUsd).toFixed(6))
        );
        this.aiReservations.set(id, r);
      }
    }
    const currentUserCount = this.aiUsage.userCounts[params.userKey] || 0;
    if (currentUserCount + 1 > params.userDailyCap) {
      return { allowed: false, reason: 'USER_QUOTA' };
    }
    const projected =
      this.aiUsage.estimatedCostUsd + (this.aiUsage.reservedCostUsd || 0) + params.estimatedCostUsd;
    if (projected > params.globalBudgetUsd) {
      return { allowed: false, reason: 'GLOBAL_BUDGET' };
    }
    const reservationId = `air-${crypto.randomBytes(6).toString('hex')}`;
    const resRecord: StoredAiBudgetReservation = {
      reservationId,
      dateKey: params.dateKey,
      userKeyHash: hashUserKey(params.userKey),
      reservedCostUsd: Number(params.estimatedCostUsd.toFixed(6)),
      status: 'reserved',
      createdAtMs: now,
      expiresAtMs: now + (params.ttlMs ?? 60_000),
    };
    this.aiReservations.set(reservationId, resRecord);
    this.aiUsage.reservedCostUsd = Number(
      ((this.aiUsage.reservedCostUsd || 0) + resRecord.reservedCostUsd).toFixed(6)
    );
    this.aiUsage.userCounts[params.userKey] = currentUserCount + 1;
    return { allowed: true, reservationId };
  }

  async settleAiBudgetReservation(params: {
    reservationId: string;
    committed: boolean;
    actualCostUsd?: number;
    inputTokensDelta?: number;
    outputTokensDelta?: number;
  }): Promise<void> {
    const r = this.aiReservations.get(params.reservationId);
    if (!r || r.status !== 'reserved') return;
    this.aiUsage.reservedCostUsd = Math.max(
      0,
      Number(((this.aiUsage.reservedCostUsd || 0) - r.reservedCostUsd).toFixed(6))
    );
    if (params.committed) {
      r.status = 'committed';
      r.actualCostUsd = Number((params.actualCostUsd ?? r.reservedCostUsd).toFixed(6));
      this.aiUsage.totalCalls += 1;
      this.aiUsage.estimatedInputTokens += params.inputTokensDelta || 0;
      this.aiUsage.estimatedOutputTokens += params.outputTokensDelta || 0;
      this.aiUsage.estimatedCostUsd = Number(
        (this.aiUsage.estimatedCostUsd + r.actualCostUsd).toFixed(6)
      );
    } else {
      r.status = 'released';
    }
    this.aiReservations.set(params.reservationId, r);
  }

  async createQuestionReport(report: StoredQuestionReport): Promise<StoredQuestionReport> {
    this.questionReports.set(report.id, structuredClone(report));
    return structuredClone(report);
  }

  async listQuestionReports(params?: {
    status?: StoredQuestionReport['status'];
    userId?: string;
    limit?: number;
  }): Promise<StoredQuestionReport[]> {
    const list = Array.from(this.questionReports.values())
      .filter((r) => (!params?.status ? true : r.status === params.status))
      .filter((r) => (!params?.userId ? true : r.userId === params.userId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return structuredClone(list.slice(0, params?.limit ?? 100));
  }

  async updateQuestionReport(
    reportId: string,
    patch: Partial<
      Pick<
        StoredQuestionReport,
        'status' | 'editorNote' | 'revisionVersionId' | 'resolvedAt' | 'resolvedBy' | 'studentNotified'
      >
    >
  ): Promise<StoredQuestionReport | null> {
    const existing = this.questionReports.get(reportId);
    if (!existing) return null;
    const updated: StoredQuestionReport = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.questionReports.set(reportId, updated);
    return structuredClone(updated);
  }

  async createNotification(notification: StoredNotification): Promise<StoredNotification> {
    this.notifications.set(notification.id, structuredClone(notification));
    return structuredClone(notification);
  }

  async listUserNotifications(userId: string, limit: number = 30): Promise<StoredNotification[]> {
    return structuredClone(
      Array.from(this.notifications.values())
        .filter((n) => n.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit)
    );
  }

  async appendAuditLog(log: StoredAuditLog): Promise<void> {
    this.auditLogs.unshift(structuredClone(log));
    if (this.auditLogs.length > 500) this.auditLogs.length = 500;
  }

  async listAuditLogs(limit: number = 50): Promise<StoredAuditLog[]> {
    return structuredClone(this.auditLogs.slice(0, limit));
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
    for (const s of snapshots) {
      this.sourceSnapshots.set(s.sourceId, structuredClone(s));
    }
  }

  async getSourceSnapshots(): Promise<SourceSnapshotRecord[]> {
    return structuredClone(Array.from(this.sourceSnapshots.values()));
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
    if (existing && existing.expiresAtMs > now) return false;
    this.locks.set(jobName, { jobName, owner, lockedAtMs: now, expiresAtMs: now + ttlMs });
    return true;
  }

  async releaseLock(jobName: string, owner?: string): Promise<void> {
    if (!owner) {
      this.locks.delete(jobName);
      return;
    }
    const existing = this.locks.get(jobName);
    if (existing && existing.owner === owner) this.locks.delete(jobName);
  }

  async listLocks(): Promise<StoredDistributedLock[]> {
    const now = Date.now();
    for (const [k, v] of this.locks.entries()) {
      if (v.expiresAtMs <= now) this.locks.delete(k);
    }
    return Array.from(this.locks.values()).map((l) => structuredClone(l));
  }

  async savePlansConfig(plans: SubscriptionPlanConfig[]): Promise<void> {
    this.plansConfig = structuredClone(plans);
  }
  async getPlansConfig(): Promise<SubscriptionPlanConfig[] | null> {
    return this.plansConfig ? structuredClone(this.plansConfig) : null;
  }
  async savePaymentConfig(config: PaymentSettingsConfig): Promise<void> {
    this.paymentConfig = structuredClone(config);
  }
  async getPaymentConfig(): Promise<PaymentSettingsConfig | null> {
    return this.paymentConfig ? structuredClone(this.paymentConfig) : null;
  }
  async saveInvoice(invoice: InvoiceRecord): Promise<void> {
    this.invoices.set(invoice.id, structuredClone(invoice));
  }
  async getInvoice(invoiceId: string): Promise<InvoiceRecord | null> {
    const found = this.invoices.get(invoiceId);
    return found ? structuredClone(found) : null;
  }
  async listInvoices(userId?: string): Promise<InvoiceRecord[]> {
    const all = Array.from(this.invoices.values())
      .filter((inv) => (!userId ? true : inv.userId === userId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return structuredClone(all);
  }
  async saveUserEntitlement(ent: UserSubscriptionEntitlement): Promise<void> {
    this.userEntitlements.set(ent.userId, structuredClone(ent));
  }
  async getUserEntitlement(userId: string): Promise<UserSubscriptionEntitlement | null> {
    const found = this.userEntitlements.get(userId);
    return found ? structuredClone(found) : null;
  }
  async appendCommerceAuditLog(entry: AuditLogEntry): Promise<void> {
    this.commerceAuditLogs.unshift(structuredClone(entry));
    if (this.commerceAuditLogs.length > 200) this.commerceAuditLogs.length = 200;
  }
  async listCommerceAuditLogs(limit: number = 50): Promise<AuditLogEntry[]> {
    return structuredClone(this.commerceAuditLogs.slice(0, limit));
  }
  async saveTryoutEvents(events: TryoutEventConfig[]): Promise<void> {
    this.tryoutEvents = structuredClone(events);
  }
  async getTryoutEvents(): Promise<TryoutEventConfig[] | null> {
    return this.tryoutEvents ? structuredClone(this.tryoutEvents) : null;
  }
  async saveLibraryItems(items: DigitalLibraryItem[]): Promise<void> {
    this.libraryItems = structuredClone(items);
  }
  async getLibraryItems(): Promise<DigitalLibraryItem[] | null> {
    return this.libraryItems ? structuredClone(this.libraryItems) : null;
  }

  async seedIntelligenceCatalog(params: {
    testVersion: IntelligenceTestVersionRecord;
    domains: IntelligenceDomainSpec[];
    questions: IntelligenceQuestion[];
    validationGates: IqValidationGates;
  }): Promise<void> {
    if (!this.intelTestVersion) {
      this.intelTestVersion = structuredClone(params.testVersion);
    }
    if (this.intelDomains.length === 0) {
      this.intelDomains = structuredClone(params.domains);
    }
    if (!this.intelValidationGates) {
      this.intelValidationGates = structuredClone(params.validationGates);
    }
    if (this.intelQuestions.size === 0) {
      for (const q of params.questions) {
        this.intelQuestions.set(q.id, structuredClone(q));
        if (!this.intelItemParams.has(q.id)) {
          this.intelItemParams.set(q.id, {
            questionId: q.id,
            version: q.version,
            model: '2PL',
            a: q.discriminationA,
            b: q.difficultyB,
            seA: null,
            seB: null,
            sampleSize: 0,
            calibratedAt: null,
            status: 'uncalibrated',
          });
        }
      }
    }
  }

  async getIntelligenceMeta(): Promise<{
    testVersion: IntelligenceTestVersionRecord | null;
    domains: IntelligenceDomainSpec[];
    validationGates: IqValidationGates | null;
    activeNorm: IntelligenceNormTable | null;
  }> {
    const activeNorm =
      Array.from(this.intelNorms.values()).find((n) => n.status === 'active') ?? null;
    return {
      testVersion: this.intelTestVersion ? structuredClone(this.intelTestVersion) : null,
      domains: structuredClone(this.intelDomains),
      validationGates: this.intelValidationGates ? structuredClone(this.intelValidationGates) : null,
      activeNorm: activeNorm ? structuredClone(activeNorm) : null,
    };
  }

  async listIntelligenceQuestions(params?: {
    includeInactive?: boolean;
  }): Promise<IntelligenceQuestion[]> {
    const items = Array.from(this.intelQuestions.values())
      .filter((q) => (params?.includeInactive ? true : q.active && q.validationStatus !== 'archived'))
      .sort((a, b) => a.id.localeCompare(b.id));
    return structuredClone(items);
  }

  async getIntelligenceQuestion(questionId: string): Promise<IntelligenceQuestion | null> {
    const found = this.intelQuestions.get(questionId);
    return found ? structuredClone(found) : null;
  }

  async saveIntelligenceQuestion(question: IntelligenceQuestion): Promise<IntelligenceQuestion> {
    const cloned = structuredClone(question);
    this.intelQuestions.set(cloned.id, cloned);
    const existingParam = this.intelItemParams.get(cloned.id);
    if (!existingParam || existingParam.version !== cloned.version) {
      this.intelItemParams.set(cloned.id, {
        questionId: cloned.id,
        version: cloned.version,
        model: '2PL',
        a: cloned.discriminationA,
        b: cloned.difficultyB,
        seA: null,
        seB: null,
        sampleSize: existingParam && existingParam.version === cloned.version ? existingParam.sampleSize : 0,
        calibratedAt: null,
        status:
          cloned.discriminationA !== null && cloned.difficultyB !== null
            ? 'calibrated'
            : 'uncalibrated',
      });
    }
    return structuredClone(cloned);
  }

  async saveIntelligenceAttempt(attempt: IntelligenceAttemptRecord): Promise<void> {
    this.intelAttempts.set(attempt.attemptId, structuredClone(attempt));
  }

  async getIntelligenceAttempt(attemptId: string): Promise<IntelligenceAttemptRecord | null> {
    const found = this.intelAttempts.get(attemptId);
    return found ? structuredClone(found) : null;
  }

  async listIntelligenceAttempts(): Promise<IntelligenceAttemptRecord[]> {
    return structuredClone(Array.from(this.intelAttempts.values()));
  }

  async saveIntelligenceResponse(
    attemptId: string,
    answer: IntelligenceAnswerRecord,
    currentIndex?: number
  ): Promise<{ saved: boolean; reason?: 'NOT_FOUND' | 'SUBMITTED' | 'EXPIRED' | 'STALE_WRITE'; clientSeq?: number }> {
    const attempt = this.intelAttempts.get(attemptId);
    if (!attempt) return { saved: false, reason: 'NOT_FOUND' };
    if (attempt.submitted) return { saved: false, reason: 'SUBMITTED' };
    if (Date.now() > attempt.endsAtMs + 2000) return { saved: false, reason: 'EXPIRED' };

    const seqKey = `${attemptId}::${answer.questionId}`;
    const prevSeq = this.intelResponseSeqs.get(seqKey);
    if (typeof prevSeq === 'number' && answer.clientSeq < prevSeq) {
      return { saved: false, reason: 'STALE_WRITE', clientSeq: prevSeq };
    }
    attempt.answers[answer.questionId] = structuredClone(answer);
    if (typeof currentIndex === 'number' && Number.isFinite(currentIndex)) {
      attempt.currentIndex = Math.max(
        0,
        Math.min(attempt.questionIds.length - 1, Math.round(currentIndex))
      );
    }
    this.intelResponseSeqs.set(seqKey, answer.clientSeq);
    return { saved: true, clientSeq: answer.clientSeq };
  }

  async saveIntelligenceResult(result: IntelligenceResultRecord): Promise<void> {
    this.intelResults.set(result.resultId, structuredClone(result));
  }

  async getIntelligenceResult(resultId: string): Promise<IntelligenceResultRecord | null> {
    const found = this.intelResults.get(resultId);
    return found ? structuredClone(found) : null;
  }

  async listIntelligenceResults(userId?: string): Promise<IntelligenceResultRecord[]> {
    const items = Array.from(this.intelResults.values())
      .filter((r) => (!userId ? true : r.userId === userId))
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
    return structuredClone(items);
  }

  async listIntelligenceItemParameters(): Promise<IntelligenceItemParameter[]> {
    return structuredClone(Array.from(this.intelItemParams.values()));
  }

  async saveIntelligenceItemParameter(param: IntelligenceItemParameter): Promise<void> {
    this.intelItemParams.set(param.questionId, structuredClone(param));
  }

  async listIntelligenceNorms(): Promise<IntelligenceNormTable[]> {
    return structuredClone(Array.from(this.intelNorms.values()));
  }

  async getQuotaSettings(): Promise<QuotaSettingsConfig | null> {
    return this.quotaSettings ? structuredClone(this.quotaSettings) : null;
  }

  async saveQuotaSettings(cfg: QuotaSettingsConfig): Promise<void> {
    this.quotaSettings = structuredClone(cfg);
  }

  async getDailyQuotaLedger(actorKeyHash: string, dateKey: string): Promise<StoredDailyQuotaLedger | null> {
    const found = this.dailyQuotaLedgers.get(`${dateKey}::${actorKeyHash}`);
    return found ? structuredClone(found) : null;
  }

  async consumeDailyQuotaAtomic(params: {
    actorKeyHash: string;
    actorType: QuotaActorType;
    userEmail?: string;
    dateKey: string;
    requestedIds: string[];
    limit: number;
  }): Promise<ConsumeDailyQuotaOutcome> {
    // Synchronous block ensures strict atomicity in single-threaded Node.js runtime
    const key = `${params.dateKey}::${params.actorKeyHash}`;
    const existing = this.dailyQuotaLedgers.get(key) ?? {
      actorKeyHash: params.actorKeyHash,
      actorType: params.actorType,
      userEmail: params.userEmail,
      dateKey: params.dateKey,
      questionIds: [],
      updatedAt: new Date().toISOString(),
    };
    const seen = new Set(existing.questionIds);
    const safeLimit = Math.max(0, Math.floor(params.limit));
    const allowedIds: string[] = [];
    const newlyChargedIds: string[] = [];
    const blockedIds: string[] = [];
    const seenReq = new Set<string>();

    for (const qid of params.requestedIds) {
      if (!qid || seenReq.has(qid)) continue;
      seenReq.add(qid);
      if (seen.has(qid)) {
        allowedIds.push(qid);
      } else if (seen.size < safeLimit) {
        seen.add(qid);
        existing.questionIds.push(qid);
        newlyChargedIds.push(qid);
        allowedIds.push(qid);
      } else {
        blockedIds.push(qid);
      }
    }

    if (params.userEmail && !existing.userEmail) existing.userEmail = params.userEmail;
    existing.updatedAt = new Date().toISOString();
    this.dailyQuotaLedgers.set(key, existing);

    const usedCount = existing.questionIds.length;
    return {
      allowedIds,
      newlyChargedIds,
      blockedIds,
      usedCount,
      remaining: Math.max(0, safeLimit - usedCount),
    };
  }

  async listDailyQuotaLedgers(dateKey: string, limit: number = 100): Promise<StoredDailyQuotaLedger[]> {
    const items = Array.from(this.dailyQuotaLedgers.values())
      .filter((l) => l.dateKey === dateKey)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, limit);
    return structuredClone(items);
  }

  async listExamSessionsForUser(userId: string): Promise<StoredExamSession[]> {
    const items = Array.from(this.sessions.values())
      .filter((s) => s.userId === userId)
      .sort((a, b) => (b.startedAtMs || 0) - (a.startedAtMs || 0));
    return structuredClone(items);
  }

  async listRecentExamSessions(limit: number = 100): Promise<StoredExamSession[]> {
    const items = Array.from(this.sessions.values())
      .sort((a, b) => (b.startedAtMs || 0) - (a.startedAtMs || 0))
      .slice(0, limit);
    return structuredClone(items);
  }

  async savePracticeSession(session: StoredPracticeSession): Promise<void> {
    this.practiceSessions.set(session.sessionId, structuredClone(session));
  }

  async getPracticeSession(sessionId: string): Promise<StoredPracticeSession | null> {
    const found = this.practiceSessions.get(sessionId);
    return found ? structuredClone(found) : null;
  }

  async listActivePracticeSessionsForActor(actorKeyHash: string): Promise<StoredPracticeSession[]> {
    const items = Array.from(this.practiceSessions.values())
      .filter((s) => s.actorKeyHash === actorKeyHash && s.status === 'active')
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return structuredClone(items);
  }

  async listRecentPracticeSessions(limit: number = 100): Promise<StoredPracticeSession[]> {
    const items = Array.from(this.practiceSessions.values())
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
      .slice(0, limit);
    return structuredClone(items);
  }

  async savePracticeAnswer(
    sessionId: string,
    answer: StoredPracticeSessionAnswer,
    currentIndex?: number
  ): Promise<{ saved: boolean; reason?: 'NOT_FOUND' | 'COMPLETED' | 'STALE_WRITE'; clientSeq?: number }> {
    const session = this.practiceSessions.get(sessionId);
    if (!session) return { saved: false, reason: 'NOT_FOUND' };
    if (session.status !== 'active') return { saved: false, reason: 'COMPLETED' };

    const seqKey = `${sessionId}::${answer.questionId}`;
    const prevSeq = this.practiceSeqs.get(seqKey);
    if (typeof prevSeq === 'number' && answer.clientSeq < prevSeq) {
      return { saved: false, reason: 'STALE_WRITE', clientSeq: prevSeq };
    }

    session.answers[answer.questionId] = structuredClone(answer);
    if (typeof currentIndex === 'number' && Number.isFinite(currentIndex)) {
      session.currentIndex = Math.max(0, Math.min(Math.max(0, session.questionIds.length - 1), Math.round(currentIndex)));
    }
    session.updatedAtMs = Date.now();
    this.practiceSeqs.set(seqKey, answer.clientSeq);
    return { saved: true, clientSeq: answer.clientSeq };
  }

  async listAllUserEntitlements(): Promise<UserSubscriptionEntitlement[]> {
    return structuredClone(Array.from(this.userEntitlements.values()));
  }
}

/**
 * Production Firestore Admin SDK persistent store (V6 per-question normalized schema).
 * - Stores each question independently across questions, question_public_content,
 *   question_answer_keys (server-only), and immutable question_versions.
 * - Stores exam sessions lightweight + independent exam_sessions/{id}/answers/{qid} docs
 *   to prevent concurrent answer overwrite races.
 * - Uses bounded ai_usage/{dateKey}/users/{hash} + ai_budget_reservations docs.
 * - Uses system_settings/catalog_meta for cross-instance cache invalidation.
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
      schemaMode: 'per-question-v6',
    };
  }

  getStatus(): PersistentStoreStatus {
    return { ...this.status };
  }

  async saveExamSession(session: StoredExamSession): Promise<void> {
    const questionRefs: StoredExamQuestionRef[] = session.questions.map((q, idx) => ({
      questionId: q.id,
      versionId: buildQuestionVersionId(q.id, q.version || 1),
      orderIndex: idx,
      optionOrder: q.options.map((o) => o.key),
    }));

    const meta: StoredExamSessionMeta = {
      sessionId: session.sessionId,
      sessionAccessToken: session.sessionAccessToken,
      packageId: session.packageId,
      packageTitle: session.packageTitle,
      userId: session.userId,
      startedAtMs: session.startedAtMs,
      endsAtMs: session.endsAtMs,
      durationSeconds: session.durationSeconds,
      configSnapshot: session.configSnapshot,
      questionBankVersion: session.questionBankVersion,
      questionRefs,
      currentIndex: session.currentIndex,
      submitted: session.submitted,
      ...(session.submittedAtMs ? { submittedAtMs: session.submittedAtMs } : {}),
      ...(session.result?.resultId ? { resultId: session.result.resultId } : {}),
    };

    const batch = this.db.batch();
    batch.set(this.db.collection('exam_sessions').doc(session.sessionId), meta);
    for (const q of session.questions) {
      const verId = buildQuestionVersionId(q.id, q.version || 1);
      batch.set(
        this.db.collection('question_versions').doc(verId),
        {
          versionId: verId,
          questionId: q.id,
          version: Math.max(1, Math.round(q.version || 1)),
          publishedAt: q.updatedAt || new Date().toISOString(),
          actor: 'session-snapshot',
          note: 'Immutable exam session snapshot',
          question: q,
        } satisfies PerQuestionVersionDoc,
        { merge: true }
      );
    }
    if (session.result) {
      batch.set(this.db.collection('exam_results').doc(session.result.resultId), {
        ...session.result,
        userId: session.userId,
        twkScore: session.result.categories.TWK.score,
        tiuScore: session.result.categories.TIU.score,
        tkpScore: session.result.categories.TKP.score,
        passedAll: session.result.overallPassed,
        unansweredCount: session.result.unansweredTotal,
        createdAt: Timestamp.fromDate(new Date(session.result.completedAt)),
      });
    }
    await batch.commit();
  }

  async getExamSession(sessionId: string): Promise<StoredExamSession | null> {
    const snap = await this.db.collection('exam_sessions').doc(sessionId).get();
    if (!snap.exists) return null;
    const meta = snap.data() as StoredExamSessionMeta;
    const refs = [...(meta.questionRefs || [])].sort((a, b) => a.orderIndex - b.orderIndex);

    const versionSnaps = await Promise.all(
      refs.map((ref) => this.db.collection('question_versions').doc(ref.versionId).get())
    );
    const questions: Question[] = [];
    const publicQuestions: PublicExamQuestion[] = [];
    refs.forEach((ref, idx) => {
      const vDoc = versionSnaps[idx]?.data() as PerQuestionVersionDoc | undefined;
      if (!vDoc?.question) return;
      const mapped = applyOptionOrder(vDoc.question, ref.optionOrder);
      questions.push(mapped.internalQuestion);
      publicQuestions.push(mapped.publicQuestion);
    });

    const ansSnap = await this.db
      .collection('exam_sessions')
      .doc(sessionId)
      .collection('answers')
      .get();
    const answers: Record<string, ExamAnswerRecord> = {};
    for (const d of ansSnap.docs) {
      const raw = d.data() as ExamAnswerRecord;
      answers[d.id] = {
        questionId: raw.questionId,
        selectedKey: raw.selectedKey,
        uncertain: raw.uncertain,
        timeSpentSeconds: raw.timeSpentSeconds,
        savedAt: raw.savedAt,
      };
    }

    const result = meta.resultId ? await this.getExamResult(meta.resultId) : null;

    return {
      sessionId: meta.sessionId,
      sessionAccessToken: meta.sessionAccessToken,
      packageId: meta.packageId,
      packageTitle: meta.packageTitle,
      userId: meta.userId,
      startedAtMs: meta.startedAtMs,
      endsAtMs: meta.endsAtMs,
      durationSeconds: meta.durationSeconds,
      configSnapshot: meta.configSnapshot,
      questionBankVersion: meta.questionBankVersion,
      questions,
      publicQuestions,
      answers,
      currentIndex: meta.currentIndex,
      submitted: meta.submitted,
      submittedAtMs: meta.submittedAtMs,
      result: result || undefined,
    };
  }

  async saveExamAnswer(
    sessionId: string,
    answer: ExamAnswerRecord,
    options?: { clientSeq?: number; savedAtMs?: number; currentIndex?: number }
  ): Promise<SaveAnswerResult> {
    const sessionRef = this.db.collection('exam_sessions').doc(sessionId);
    const answerRef = sessionRef.collection('answers').doc(answer.questionId);
    const incomingTimeMs = options?.savedAtMs ?? (Date.parse(answer.savedAt) || Date.now());

    return this.db.runTransaction(async (tx) => {
      const sSnap = await tx.get(sessionRef);
      if (!sSnap.exists) return { saved: false, reason: 'NOT_FOUND' as const };
      const sMeta = sSnap.data() as StoredExamSessionMeta;
      if (sMeta.submitted) return { saved: false, reason: 'SUBMITTED' as const };
      if (Date.now() > sMeta.endsAtMs + 2000) return { saved: false, reason: 'EXPIRED' as const };

      const aSnap = await tx.get(answerRef);
      const prev = aSnap.exists
        ? (aSnap.data() as ExamAnswerRecord & { clientSeq?: number; savedAtMs?: number })
        : null;

      if (
        typeof options?.clientSeq === 'number' &&
        typeof prev?.clientSeq === 'number' &&
        options.clientSeq < prev.clientSeq
      ) {
        return { saved: false, reason: 'STALE_WRITE' as const, clientSeq: prev.clientSeq };
      }
      if (
        typeof options?.clientSeq !== 'number' &&
        typeof prev?.savedAtMs === 'number' &&
        incomingTimeMs < prev.savedAtMs
      ) {
        return { saved: false, reason: 'STALE_WRITE' as const };
      }

      const nextSeq = typeof options?.clientSeq === 'number' ? options.clientSeq : (prev?.clientSeq ?? 0) + 1;
      tx.set(answerRef, {
        ...answer,
        clientSeq: nextSeq,
        savedAtMs: incomingTimeMs,
      });
      if (typeof options?.currentIndex === 'number') {
        tx.update(sessionRef, {
          currentIndex: Math.min(Math.max(0, sMeta.questionRefs.length - 1), Math.max(0, options.currentIndex)),
        });
      }
      return { saved: true, clientSeq: nextSeq };
    });
  }

  async saveExamResult(result: ExamResultSummary, userId?: string): Promise<void> {
    await this.db.collection('exam_results').doc(result.resultId).set({
      ...result,
      ...(userId ? { userId } : {}),
      twkScore: result.categories.TWK.score,
      tiuScore: result.categories.TIU.score,
      tkpScore: result.categories.TKP.score,
      passedAll: result.overallPassed,
      unansweredCount: result.unansweredTotal,
      createdAt: Timestamp.fromDate(new Date(result.completedAt)),
    });
  }

  async getExamResult(resultId: string): Promise<ExamResultSummary | null> {
    const snap = await this.db.collection('exam_results').doc(resultId).get();
    return snap.exists ? (snap.data() as ExamResultSummary) : null;
  }

  async savePublishedBank(questions: Question[], version: string, actor: string): Promise<void> {
    const CHUNK = 100; // 4 docs/question = max 400 writes per batch (<500 Firestore limit)
    for (let i = 0; i < questions.length; i += CHUNK) {
      const slice = questions.slice(i, i + CHUNK);
      const batch = this.db.batch();
      for (const q of slice) {
        const split = splitQuestionForStorage(q, actor, `Batch publish ${version}`);
        batch.set(this.db.collection('questions').doc(q.id), split.metadata);
        batch.set(this.db.collection('question_public_content').doc(q.id), split.publicContent);
        batch.set(this.db.collection('question_answer_keys').doc(q.id), split.answerKey);
        batch.set(this.db.collection('question_versions').doc(split.versionDoc.versionId), split.versionDoc);
      }
      await batch.commit();
    }

    const nowIso = new Date().toISOString();
    const counts = computeCatalogCounts(questions);
    const metaRef = this.db.collection('system_settings').doc('catalog_meta');
    await this.db.runTransaction(async (tx) => {
      const prev = await tx.get(metaRef);
      const prevSeq = prev.exists ? Number((prev.data() as CatalogMetaDoc).catalogSeq || 0) : 0;
      const nextMeta: CatalogMetaDoc = {
        catalogVersion: version,
        catalogSeq: prevSeq + 1,
        readMode: 'per-question',
        ...counts,
        updatedAt: nowIso,
        updatedBy: actor,
      };
      tx.set(metaRef, nextMeta);
      tx.set(this.db.collection('question_bank_versions').doc(version.replace(/[^a-zA-Z0-9_-]/g, '_')), {
        version,
        publishedAt: nowIso,
        questionCount: counts.totalQuestions,
        actor,
      });
    });
  }

  async saveQuestionItem(
    question: Question,
    actor: string,
    note: string = 'Pembaruan per-soal'
  ): Promise<{ versionId: string; catalogVersion: string }> {
    const metaDocRef = this.db.collection('questions').doc(question.id);
    const catalogRef = this.db.collection('system_settings').doc('catalog_meta');

    return this.db.runTransaction(async (tx) => {
      const [prevQSnap, prevCatalogSnap] = await Promise.all([
        tx.get(metaDocRef),
        tx.get(catalogRef),
      ]);
      const prevMeta = prevQSnap.exists ? (prevQSnap.data() as QuestionMetadataDoc) : null;
      const prevCatalog = prevCatalogSnap.exists ? (prevCatalogSnap.data() as CatalogMetaDoc) : null;

      const nextVersion = prevMeta ? prevMeta.version + 1 : Math.max(1, question.version || 1);
      const updatedAt = new Date().toISOString();
      const versionedQuestion: Question = {
        ...question,
        version: nextVersion,
        updatedAt,
      };
      const split = splitQuestionForStorage(versionedQuestion, actor, note);

      tx.set(metaDocRef, split.metadata);
      tx.set(this.db.collection('question_public_content').doc(question.id), split.publicContent);
      tx.set(this.db.collection('question_answer_keys').doc(question.id), split.answerKey);
      tx.set(this.db.collection('question_versions').doc(split.versionDoc.versionId), split.versionDoc);

      const nextSeq = (prevCatalog?.catalogSeq || 0) + 1;
      const catalogVersion = `${updatedAt}#${nextSeq}`;
      const byCategory: Record<ExamCategory, number> = {
        TWK: prevCatalog?.byCategory.TWK || 0,
        TIU: prevCatalog?.byCategory.TIU || 0,
        TKP: prevCatalog?.byCategory.TKP || 0,
      };
      if (prevMeta) {
        byCategory[prevMeta.category] = Math.max(0, byCategory[prevMeta.category] - 1);
      }
      byCategory[split.metadata.category] = (byCategory[split.metadata.category] || 0) + 1;

      const totalQuestions = prevMeta ? prevCatalog?.totalQuestions || 1 : (prevCatalog?.totalQuestions || 0) + 1;
      const isPub = (s: string) => s === 'Published' || s === 'Dipublikasikan';
      const prevWasPub = prevMeta ? isPub(prevMeta.verificationStatus) || isPub(prevMeta.status) : false;
      const nextIsPub = isPub(split.metadata.verificationStatus) || isPub(split.metadata.status);
      const publishedQuestions =
        (prevCatalog?.publishedQuestions || 0) + (nextIsPub ? 1 : 0) - (prevWasPub ? 1 : 0);

      tx.set(catalogRef, {
        catalogVersion,
        catalogSeq: nextSeq,
        readMode: prevCatalog?.readMode || 'per-question',
        totalQuestions,
        publishedQuestions: Math.max(0, publishedQuestions),
        byCategory,
        updatedAt,
        updatedBy: actor,
      } satisfies CatalogMetaDoc);

      return { versionId: split.versionDoc.versionId, catalogVersion };
    });
  }

  async getCatalogMeta(): Promise<CatalogMetaDoc | null> {
    const snap = await this.db.collection('system_settings').doc('catalog_meta').get();
    return snap.exists ? (snap.data() as CatalogMetaDoc) : null;
  }

  async getPublishedBank(): Promise<{ questions: Question[]; version: string } | null> {
    const catalog = await this.getCatalogMeta();
    if (!catalog) {
      // Backward-compatible read from legacy single doc during pre-migration window only
      const legacy = await this.db.collection('server_state').doc('published_bank').get();
      if (!legacy.exists) return null;
      const d = legacy.data() as { questions?: Question[]; version?: string };
      return Array.isArray(d.questions) && d.version ? { questions: d.questions, version: d.version } : null;
    }
    const questions: Question[] = [];
    let cursor: string | undefined;
    for (let i = 0; i < 60; i += 1) {
      const page = await this.listQuestionsPage({ limit: 100, cursor });
      questions.push(...page.items);
      if (!page.hasMore || !page.nextCursor) break;
      cursor = page.nextCursor;
    }
    return questions.length > 0 ? { questions, version: catalog.catalogVersion } : null;
  }

  async getQuestionById(questionId: string): Promise<Question | null> {
    const [mSnap, pSnap, kSnap] = await Promise.all([
      this.db.collection('questions').doc(questionId).get(),
      this.db.collection('question_public_content').doc(questionId).get(),
      this.db.collection('question_answer_keys').doc(questionId).get(),
    ]);
    if (!mSnap.exists || !pSnap.exists || !kSnap.exists) return null;
    return reassembleQuestionFromSplit(
      mSnap.data() as QuestionMetadataDoc,
      pSnap.data() as QuestionPublicContentDoc,
      kSnap.data() as QuestionAnswerKeyDoc
    );
  }

  async getPublicQuestionById(questionId: string): Promise<PublicExamQuestion | null> {
    const snap = await this.db.collection('question_public_content').doc(questionId).get();
    return snap.exists ? (snap.data() as QuestionPublicContentDoc).publicQuestion : null;
  }

  async getQuestionVersion(versionId: string): Promise<PerQuestionVersionDoc | null> {
    const snap = await this.db.collection('question_versions').doc(versionId).get();
    return snap.exists ? (snap.data() as PerQuestionVersionDoc) : null;
  }

  async listPublicQuestionsPage(params: {
    category?: ExamCategory;
    pool?: QuestionPoolType;
    limit?: number;
    cursor?: string;
  }): Promise<QuestionPageResult<PublicExamQuestion>> {
    const pageLimit = Math.min(100, Math.max(1, params.limit || 20));
    const afterId = decodeCursor(params.cursor);
    let q = this.db.collection('questions').orderBy(FieldPath.documentId());
    if (params.category) q = q.where('category', '==', params.category);
    if (params.pool) q = q.where('poolType', '==', params.pool);
    if (afterId) q = q.startAfter(afterId);
    const snap = await q.limit(pageLimit + 1).get();
    const hasMore = snap.docs.length > pageLimit;
    const pageDocs = hasMore ? snap.docs.slice(0, pageLimit) : snap.docs;

    const pubSnaps = await Promise.all(
      pageDocs.map((d) => this.db.collection('question_public_content').doc(d.id).get())
    );
    const items = pubSnaps
      .filter((s) => s.exists)
      .map((s) => (s.data() as QuestionPublicContentDoc).publicQuestion);
    const catalog = await this.getCatalogMeta();
    return {
      items,
      hasMore,
      nextCursor: hasMore && pageDocs.length > 0 ? encodeCursor(pageDocs[pageDocs.length - 1].id) : null,
      catalogVersion: catalog?.catalogVersion || '',
    };
  }

  async listQuestionsPage(params: {
    category?: ExamCategory;
    pool?: QuestionPoolType;
    limit?: number;
    cursor?: string;
  }): Promise<QuestionPageResult<Question>> {
    const pageLimit = Math.min(100, Math.max(1, params.limit || 20));
    const afterId = decodeCursor(params.cursor);
    let q = this.db.collection('questions').orderBy(FieldPath.documentId());
    if (params.category) q = q.where('category', '==', params.category);
    if (params.pool) q = q.where('poolType', '==', params.pool);
    if (afterId) q = q.startAfter(afterId);
    const snap = await q.limit(pageLimit + 1).get();
    const hasMore = snap.docs.length > pageLimit;
    const pageDocs = hasMore ? snap.docs.slice(0, pageLimit) : snap.docs;

    const pairs = await Promise.all(
      pageDocs.map(async (d) => {
        const [pSnap, kSnap] = await Promise.all([
          this.db.collection('question_public_content').doc(d.id).get(),
          this.db.collection('question_answer_keys').doc(d.id).get(),
        ]);
        if (!pSnap.exists || !kSnap.exists) return null;
        return reassembleQuestionFromSplit(
          d.data() as QuestionMetadataDoc,
          pSnap.data() as QuestionPublicContentDoc,
          kSnap.data() as QuestionAnswerKeyDoc
        );
      })
    );
    const catalog = await this.getCatalogMeta();
    return {
      items: pairs.filter((x): x is Question => Boolean(x)),
      hasMore,
      nextCursor: hasMore && pageDocs.length > 0 ? encodeCursor(pageDocs[pageDocs.length - 1].id) : null,
      catalogVersion: catalog?.catalogVersion || '',
    };
  }

  async listBankVersions(): Promise<StoredQuestionBankVersion[]> {
    const snap = await this.db
      .collection('question_bank_versions')
      .orderBy('publishedAt', 'desc')
      .limit(20)
      .get();
    return snap.docs.map((d) => {
      const data = d.data() as StoredQuestionBankVersion;
      return {
        version: data.version,
        publishedAt: data.publishedAt,
        questionCount: data.questionCount,
        actor: data.actor,
      };
    });
  }

  async saveScoringConfig(config: ExamScoringConfig): Promise<void> {
    await this.db.collection('system_settings').doc('scoring_config').set(config);
  }

  async getScoringConfig(): Promise<ExamScoringConfig | null> {
    const snap = await this.db.collection('system_settings').doc('scoring_config').get();
    if (snap.exists) return snap.data() as ExamScoringConfig;
    const legacy = await this.db.collection('server_state').doc('scoring_config').get();
    return legacy.exists ? (legacy.data() as ExamScoringConfig) : null;
  }

  async getAiCache(key: string): Promise<StoredAiCacheEntry | null> {
    const snap = await this.db.collection('ai_cache').doc(key).get();
    if (!snap.exists) return null;
    const entry = snap.data() as StoredAiCacheEntry;
    if (entry.expiresAtMs <= Date.now()) {
      await this.db.collection('ai_cache').doc(key).delete().catch(() => {});
      return null;
    }
    return entry;
  }

  async setAiCache(entry: StoredAiCacheEntry): Promise<void> {
    await this.db.collection('ai_cache').doc(entry.key).set(entry);
  }

  async getAiCacheCount(): Promise<number> {
    const agg = await this.db.collection('ai_cache').count().get();
    return agg.data().count;
  }

  async getAiUsage(dateKey: string): Promise<StoredAiUsageState> {
    const snap = await this.db.collection('ai_usage').doc(dateKey).get();
    if (!snap.exists) return emptyAiUsage(dateKey);
    const data = snap.data() as Omit<StoredAiUsageState, 'userCounts'>;
    return { ...data, userCounts: {} };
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
    const dayRef = this.db.collection('ai_usage').doc(params.dateKey);
    const userRef = dayRef.collection('users').doc(hashUserKey(params.userKey));
    return this.db.runTransaction(async (tx) => {
      const [daySnap, userSnap] = await Promise.all([tx.get(dayRef), tx.get(userRef)]);
      const state: StoredAiUsageState = daySnap.exists
        ? { ...(daySnap.data() as Omit<StoredAiUsageState, 'userCounts'>), userCounts: {} }
        : emptyAiUsage(params.dateKey);
      const currentUserCount = userSnap.exists ? Number(userSnap.data()?.count || 0) : 0;
      const totalCommittedAndReserved = state.estimatedCostUsd + (state.reservedCostUsd || 0);

      if (
        typeof params.globalBudgetUsd === 'number' &&
        totalCommittedAndReserved >= params.globalBudgetUsd &&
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

      const nextDay = {
        dateKey: params.dateKey,
        totalCalls: state.totalCalls + (params.callsDelta || 0),
        cacheHits: state.cacheHits + (params.cacheHitsDelta || 0),
        dedupHits: state.dedupHits + (params.dedupHitsDelta || 0),
        estimatedInputTokens: state.estimatedInputTokens + (params.inputTokensDelta || 0),
        estimatedOutputTokens: state.estimatedOutputTokens + (params.outputTokensDelta || 0),
        estimatedCostUsd: Number((state.estimatedCostUsd + (params.costUsdDelta || 0)).toFixed(6)),
        reservedCostUsd: state.reservedCostUsd || 0,
      };
      tx.set(dayRef, nextDay);
      if (params.userCountDelta) {
        tx.set(userRef, {
          userKeyHash: hashUserKey(params.userKey),
          count: currentUserCount + params.userCountDelta,
          updatedAt: new Date().toISOString(),
        });
      }
      return {
        allowed: true,
        state: { ...nextDay, userCounts: { [params.userKey]: currentUserCount + (params.userCountDelta || 0) } },
      };
    });
  }

  async reserveAiBudget(params: {
    dateKey: string;
    userKey: string;
    estimatedCostUsd: number;
    globalBudgetUsd: number;
    userDailyCap: number;
    ttlMs?: number;
  }): Promise<{ allowed: boolean; reason?: 'GLOBAL_BUDGET' | 'USER_QUOTA'; reservationId?: string }> {
    const dayRef = this.db.collection('ai_usage').doc(params.dateKey);
    const userHash = hashUserKey(params.userKey);
    const userRef = dayRef.collection('users').doc(userHash);
    const reservationId = `air-${crypto.randomBytes(6).toString('hex')}`;
    const resRef = this.db.collection('ai_budget_reservations').doc(reservationId);

    return this.db.runTransaction(async (tx) => {
      const [daySnap, userSnap] = await Promise.all([tx.get(dayRef), tx.get(userRef)]);
      const state = daySnap.exists
        ? (daySnap.data() as Omit<StoredAiUsageState, 'userCounts'>)
        : emptyAiUsage(params.dateKey);
      const currentUserCount = userSnap.exists ? Number(userSnap.data()?.count || 0) : 0;
      if (currentUserCount + 1 > params.userDailyCap) {
        return { allowed: false, reason: 'USER_QUOTA' as const };
      }
      const projected = state.estimatedCostUsd + (state.reservedCostUsd || 0) + params.estimatedCostUsd;
      if (projected > params.globalBudgetUsd) {
        return { allowed: false, reason: 'GLOBAL_BUDGET' as const };
      }
      const now = Date.now();
      const reservedCost = Number(params.estimatedCostUsd.toFixed(6));
      tx.set(resRef, {
        reservationId,
        dateKey: params.dateKey,
        userKeyHash: userHash,
        reservedCostUsd: reservedCost,
        status: 'reserved',
        createdAtMs: now,
        expiresAtMs: now + (params.ttlMs ?? 60_000),
      } satisfies StoredAiBudgetReservation);
      tx.set(dayRef, {
        dateKey: params.dateKey,
        totalCalls: state.totalCalls,
        cacheHits: state.cacheHits,
        dedupHits: state.dedupHits,
        estimatedInputTokens: state.estimatedInputTokens,
        estimatedOutputTokens: state.estimatedOutputTokens,
        estimatedCostUsd: state.estimatedCostUsd,
        reservedCostUsd: Number(((state.reservedCostUsd || 0) + reservedCost).toFixed(6)),
      });
      tx.set(userRef, {
        userKeyHash: userHash,
        count: currentUserCount + 1,
        updatedAt: new Date().toISOString(),
      });
      return { allowed: true, reservationId };
    });
  }

  async settleAiBudgetReservation(params: {
    reservationId: string;
    committed: boolean;
    actualCostUsd?: number;
    inputTokensDelta?: number;
    outputTokensDelta?: number;
  }): Promise<void> {
    const resRef = this.db.collection('ai_budget_reservations').doc(params.reservationId);
    await this.db.runTransaction(async (tx) => {
      const rSnap = await tx.get(resRef);
      if (!rSnap.exists) return;
      const r = rSnap.data() as StoredAiBudgetReservation;
      if (r.status !== 'reserved') return;
      const dayRef = this.db.collection('ai_usage').doc(r.dateKey);
      const daySnap = await tx.get(dayRef);
      const state = daySnap.exists
        ? (daySnap.data() as Omit<StoredAiUsageState, 'userCounts'>)
        : emptyAiUsage(r.dateKey);
      const nextReserved = Math.max(0, Number(((state.reservedCostUsd || 0) - r.reservedCostUsd).toFixed(6)));
      if (params.committed) {
        const actual = Number((params.actualCostUsd ?? r.reservedCostUsd).toFixed(6));
        tx.update(resRef, { status: 'committed', actualCostUsd: actual });
        tx.set(dayRef, {
          dateKey: r.dateKey,
          totalCalls: state.totalCalls + 1,
          cacheHits: state.cacheHits,
          dedupHits: state.dedupHits,
          estimatedInputTokens: state.estimatedInputTokens + (params.inputTokensDelta || 0),
          estimatedOutputTokens: state.estimatedOutputTokens + (params.outputTokensDelta || 0),
          estimatedCostUsd: Number((state.estimatedCostUsd + actual).toFixed(6)),
          reservedCostUsd: nextReserved,
        });
      } else {
        tx.update(resRef, { status: 'released' });
        tx.update(dayRef, { reservedCostUsd: nextReserved });
      }
    });
  }

  async createQuestionReport(report: StoredQuestionReport): Promise<StoredQuestionReport> {
    await this.db.collection('question_reports').doc(report.id).set(report);
    return report;
  }

  async listQuestionReports(params?: {
    status?: StoredQuestionReport['status'];
    userId?: string;
    limit?: number;
  }): Promise<StoredQuestionReport[]> {
    let q: FirebaseFirestore.Query = this.db.collection('question_reports');
    if (params?.status) q = q.where('status', '==', params.status);
    if (params?.userId) q = q.where('userId', '==', params.userId);
    const snap = await q.orderBy('createdAt', 'desc').limit(params?.limit ?? 100).get();
    return snap.docs.map((d) => d.data() as StoredQuestionReport);
  }

  async updateQuestionReport(
    reportId: string,
    patch: Partial<
      Pick<
        StoredQuestionReport,
        'status' | 'editorNote' | 'revisionVersionId' | 'resolvedAt' | 'resolvedBy' | 'studentNotified'
      >
    >
  ): Promise<StoredQuestionReport | null> {
    const ref = this.db.collection('question_reports').doc(reportId);
    return this.db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) return null;
      const updated: StoredQuestionReport = {
        ...(snap.data() as StoredQuestionReport),
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      tx.set(ref, updated);
      return updated;
    });
  }

  async createNotification(notification: StoredNotification): Promise<StoredNotification> {
    await this.db.collection('notifications').doc(notification.id).set(notification);
    return notification;
  }

  async listUserNotifications(userId: string, limit: number = 30): Promise<StoredNotification[]> {
    const snap = await this.db
      .collection('notifications')
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();
    return snap.docs.map((d) => d.data() as StoredNotification);
  }

  async appendAuditLog(log: StoredAuditLog): Promise<void> {
    await this.db.collection('audit_logs').doc(log.id).set(log);
  }

  async listAuditLogs(limit: number = 50): Promise<StoredAuditLog[]> {
    const snap = await this.db
      .collection('audit_logs')
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();
    return snap.docs.map((d) => d.data() as StoredAuditLog);
  }

  async savePipelineSchedule(schedule: UpdateScheduleConfig): Promise<void> {
    await this.db.collection('scheduled_jobs').doc('primary').set(schedule);
  }

  async getPipelineSchedule(): Promise<UpdateScheduleConfig | null> {
    const snap = await this.db.collection('scheduled_jobs').doc('primary').get();
    if (snap.exists) return snap.data() as UpdateScheduleConfig;
    const legacy = await this.db.collection('update_schedules').doc('primary').get();
    return legacy.exists ? (legacy.data() as UpdateScheduleConfig) : null;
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
    const batch = this.db.batch();
    for (const s of snapshots) {
      batch.set(this.db.collection('official_sources').doc(s.sourceId), s);
    }
    await batch.commit();
  }

  async getSourceSnapshots(): Promise<SourceSnapshotRecord[]> {
    const snap = await this.db.collection('official_sources').limit(50).get();
    if (!snap.empty) return snap.docs.map((d) => d.data() as SourceSnapshotRecord);
    const legacy = await this.db.collection('server_state').doc('source_snapshots').get();
    const data = legacy.data() as { snapshots?: SourceSnapshotRecord[] } | undefined;
    return Array.isArray(data?.snapshots) ? data!.snapshots! : [];
  }

  async saveJobRun(run: StoredJobRunRecord): Promise<void> {
    await this.db.collection('job_runs').doc(run.jobRunId).set(run);
  }

  async findJobRunByIdempotencyKey(
    jobName: string,
    idempotencyKey: string
  ): Promise<StoredJobRunRecord | null> {
    const snap = await this.db
      .collection('job_runs')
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
      .collection('job_runs')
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
        if (existing.expiresAtMs > now) return false;
      }
      tx.set(ref, { jobName, owner, lockedAtMs: now, expiresAtMs: now + ttlMs });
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

  async savePlansConfig(plans: SubscriptionPlanConfig[]): Promise<void> {
    await this.db.collection('server_state').doc('plans_config').set({ plans, updatedAt: new Date().toISOString() });
  }
  async getPlansConfig(): Promise<SubscriptionPlanConfig[] | null> {
    const snap = await this.db.collection('server_state').doc('plans_config').get();
    const data = snap.data() as { plans?: SubscriptionPlanConfig[] } | undefined;
    return Array.isArray(data?.plans) ? data.plans : null;
  }
  async savePaymentConfig(config: PaymentSettingsConfig): Promise<void> {
    await this.db.collection('server_state').doc('payment_config').set(config);
  }
  async getPaymentConfig(): Promise<PaymentSettingsConfig | null> {
    const snap = await this.db.collection('server_state').doc('payment_config').get();
    return snap.exists ? (snap.data() as PaymentSettingsConfig) : null;
  }
  async saveInvoice(invoice: InvoiceRecord): Promise<void> {
    await this.db.collection('commerce_invoices').doc(invoice.id).set(invoice);
  }
  async getInvoice(invoiceId: string): Promise<InvoiceRecord | null> {
    const snap = await this.db.collection('commerce_invoices').doc(invoiceId).get();
    return snap.exists ? (snap.data() as InvoiceRecord) : null;
  }
  async listInvoices(userId?: string): Promise<InvoiceRecord[]> {
    const base = this.db.collection('commerce_invoices');
    const snap = userId
      ? await base.where('userId', '==', userId).limit(100).get()
      : await base.orderBy('createdAt', 'desc').limit(200).get();
    return snap.docs
      .map((d) => d.data() as InvoiceRecord)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async saveUserEntitlement(ent: UserSubscriptionEntitlement): Promise<void> {
    await this.db.collection('user_entitlements').doc(ent.userId).set(ent);
  }
  async getUserEntitlement(userId: string): Promise<UserSubscriptionEntitlement | null> {
    const snap = await this.db.collection('user_entitlements').doc(userId).get();
    return snap.exists ? (snap.data() as UserSubscriptionEntitlement) : null;
  }
  async appendCommerceAuditLog(entry: AuditLogEntry): Promise<void> {
    await this.db.collection('commerce_audit_logs').doc(entry.id).set(entry);
  }
  async listCommerceAuditLogs(limit: number = 50): Promise<AuditLogEntry[]> {
    const snap = await this.db
      .collection('commerce_audit_logs')
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();
    return snap.docs.map((d) => d.data() as AuditLogEntry);
  }
  async saveTryoutEvents(events: TryoutEventConfig[]): Promise<void> {
    await this.db.collection('server_state').doc('tryout_events').set({ events, updatedAt: new Date().toISOString() });
  }
  async getTryoutEvents(): Promise<TryoutEventConfig[] | null> {
    const snap = await this.db.collection('server_state').doc('tryout_events').get();
    const data = snap.data() as { events?: TryoutEventConfig[] } | undefined;
    return Array.isArray(data?.events) ? data.events : null;
  }
  async saveLibraryItems(items: DigitalLibraryItem[]): Promise<void> {
    await this.db.collection('server_state').doc('digital_library').set({ items, updatedAt: new Date().toISOString() });
  }
  async getLibraryItems(): Promise<DigitalLibraryItem[] | null> {
    const snap = await this.db.collection('server_state').doc('digital_library').get();
    const data = snap.data() as { items?: DigitalLibraryItem[] } | undefined;
    return Array.isArray(data?.items) ? data.items : null;
  }

  async seedIntelligenceCatalog(params: {
    testVersion: IntelligenceTestVersionRecord;
    domains: IntelligenceDomainSpec[];
    questions: IntelligenceQuestion[];
    validationGates: IqValidationGates;
  }): Promise<void> {
    const testDocRef = this.db.collection('intelligence_tests').doc('default');
    const existing = await testDocRef.get();
    if (!existing.exists) {
      await testDocRef.set({
        ...params.testVersion,
        validationGates: params.validationGates,
        updatedAt: new Date().toISOString(),
      });
      await this.db
        .collection('intelligence_test_versions')
        .doc(params.testVersion.versionId)
        .set(params.testVersion);
      const domainBatch = this.db.batch();
      for (const domain of params.domains) {
        domainBatch.set(this.db.collection('intelligence_domains').doc(domain.id), domain);
      }
      await domainBatch.commit();
    }
    const qSnap = await this.db.collection('intelligence_questions').limit(1).get();
    if (qSnap.empty) {
      const batch = this.db.batch();
      for (const q of params.questions) {
        batch.set(this.db.collection('intelligence_questions').doc(q.id), q);
        for (const opt of q.options) {
          batch.set(this.db.collection('intelligence_options').doc(opt.optionId), {
            questionId: q.id,
            ...opt,
          });
        }
        batch.set(this.db.collection('intelligence_item_parameters').doc(q.id), {
          questionId: q.id,
          version: q.version,
          model: '2PL',
          a: q.discriminationA,
          b: q.difficultyB,
          seA: null,
          seB: null,
          sampleSize: 0,
          calibratedAt: null,
          status: 'uncalibrated',
        });
      }
      await batch.commit();
    }
  }

  async getIntelligenceMeta(): Promise<{
    testVersion: IntelligenceTestVersionRecord | null;
    domains: IntelligenceDomainSpec[];
    validationGates: IqValidationGates | null;
    activeNorm: IntelligenceNormTable | null;
  }> {
    const [testSnap, domainsSnap, normsSnap] = await Promise.all([
      this.db.collection('intelligence_tests').doc('default').get(),
      this.db.collection('intelligence_domains').get(),
      this.db.collection('intelligence_norms').where('status', '==', 'active').limit(1).get(),
    ]);
    const testData = testSnap.exists ? (testSnap.data() as IntelligenceTestVersionRecord & { validationGates?: IqValidationGates }) : null;
    const domains = domainsSnap.docs.map((d) => d.data() as IntelligenceDomainSpec);
    const activeNorm = normsSnap.empty ? null : (normsSnap.docs[0].data() as IntelligenceNormTable);
    return {
      testVersion: testData,
      domains,
      validationGates: testData?.validationGates ?? null,
      activeNorm,
    };
  }

  async listIntelligenceQuestions(params?: {
    includeInactive?: boolean;
  }): Promise<IntelligenceQuestion[]> {
    const snap = await this.db.collection('intelligence_questions').get();
    return snap.docs
      .map((d) => d.data() as IntelligenceQuestion)
      .filter((q) => (params?.includeInactive ? true : q.active && q.validationStatus !== 'archived'))
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  async getIntelligenceQuestion(questionId: string): Promise<IntelligenceQuestion | null> {
    const snap = await this.db.collection('intelligence_questions').doc(questionId).get();
    return snap.exists ? (snap.data() as IntelligenceQuestion) : null;
  }

  async saveIntelligenceQuestion(question: IntelligenceQuestion): Promise<IntelligenceQuestion> {
    await this.db.collection('intelligence_questions').doc(question.id).set(question);
    const batch = this.db.batch();
    for (const opt of question.options) {
      batch.set(this.db.collection('intelligence_options').doc(opt.optionId), {
        questionId: question.id,
        ...opt,
      });
    }
    await batch.commit();
    return question;
  }

  async saveIntelligenceAttempt(attempt: IntelligenceAttemptRecord): Promise<void> {
    const { answers, ...meta } = attempt;
    await this.db.collection('intelligence_attempts').doc(attempt.attemptId).set(meta);
    const entries = Object.values(answers);
    if (entries.length > 0) {
      const batch = this.db.batch();
      for (const ans of entries) {
        batch.set(
          this.db
            .collection('intelligence_attempts')
            .doc(attempt.attemptId)
            .collection('responses')
            .doc(ans.questionId),
          ans
        );
      }
      await batch.commit();
    }
  }

  async getIntelligenceAttempt(attemptId: string): Promise<IntelligenceAttemptRecord | null> {
    const snap = await this.db.collection('intelligence_attempts').doc(attemptId).get();
    if (!snap.exists) return null;
    const meta = snap.data() as Omit<IntelligenceAttemptRecord, 'answers'>;
    const respSnap = await this.db
      .collection('intelligence_attempts')
      .doc(attemptId)
      .collection('responses')
      .get();
    const answers: Record<string, IntelligenceAnswerRecord> = {};
    for (const doc of respSnap.docs) {
      const a = doc.data() as IntelligenceAnswerRecord;
      answers[a.questionId] = a;
    }
    return { ...meta, answers };
  }

  async listIntelligenceAttempts(): Promise<IntelligenceAttemptRecord[]> {
    const snap = await this.db.collection('intelligence_attempts').limit(500).get();
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<IntelligenceAttemptRecord, 'answers'>),
      answers: {},
    }));
  }

  async saveIntelligenceResponse(
    attemptId: string,
    answer: IntelligenceAnswerRecord,
    currentIndex?: number
  ): Promise<{ saved: boolean; reason?: 'NOT_FOUND' | 'SUBMITTED' | 'EXPIRED' | 'STALE_WRITE'; clientSeq?: number }> {
    const attemptRef = this.db.collection('intelligence_attempts').doc(attemptId);
    const respRef = attemptRef.collection('responses').doc(answer.questionId);
    return this.db.runTransaction(async (tx) => {
      const attemptSnap = await tx.get(attemptRef);
      if (!attemptSnap.exists) return { saved: false, reason: 'NOT_FOUND' as const };
      const attempt = attemptSnap.data() as Omit<IntelligenceAttemptRecord, 'answers'>;
      if (attempt.submitted) return { saved: false, reason: 'SUBMITTED' as const };
      if (Date.now() > attempt.endsAtMs + 2000) return { saved: false, reason: 'EXPIRED' as const };

      const prevSnap = await tx.get(respRef);
      if (prevSnap.exists) {
        const prev = prevSnap.data() as IntelligenceAnswerRecord;
        if (answer.clientSeq < prev.clientSeq) {
          return { saved: false, reason: 'STALE_WRITE' as const, clientSeq: prev.clientSeq };
        }
      }
      tx.set(respRef, answer);
      if (typeof currentIndex === 'number' && Number.isFinite(currentIndex)) {
        tx.update(attemptRef, {
          currentIndex: Math.max(0, Math.min(attempt.questionIds.length - 1, Math.round(currentIndex))),
        });
      }
      return { saved: true, clientSeq: answer.clientSeq };
    });
  }

  async saveIntelligenceResult(result: IntelligenceResultRecord): Promise<void> {
    await this.db.collection('intelligence_results').doc(result.resultId).set(result);
  }

  async getIntelligenceResult(resultId: string): Promise<IntelligenceResultRecord | null> {
    const snap = await this.db.collection('intelligence_results').doc(resultId).get();
    return snap.exists ? (snap.data() as IntelligenceResultRecord) : null;
  }

  async listIntelligenceResults(userId?: string): Promise<IntelligenceResultRecord[]> {
    const base = this.db.collection('intelligence_results');
    const snap = userId
      ? await base.where('userId', '==', userId).get()
      : await base.limit(500).get();
    return snap.docs
      .map((d) => d.data() as IntelligenceResultRecord)
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  }

  async listIntelligenceItemParameters(): Promise<IntelligenceItemParameter[]> {
    const snap = await this.db.collection('intelligence_item_parameters').get();
    return snap.docs.map((d) => d.data() as IntelligenceItemParameter);
  }

  async saveIntelligenceItemParameter(param: IntelligenceItemParameter): Promise<void> {
    await this.db.collection('intelligence_item_parameters').doc(param.questionId).set(param);
  }

  async listIntelligenceNorms(): Promise<IntelligenceNormTable[]> {
    const snap = await this.db.collection('intelligence_norms').get();
    return snap.docs.map((d) => d.data() as IntelligenceNormTable);
  }

  async getQuotaSettings(): Promise<QuotaSettingsConfig | null> {
    const snap = await this.db.collection('quota_settings').doc('default').get();
    return snap.exists ? (snap.data() as QuotaSettingsConfig) : null;
  }

  async saveQuotaSettings(cfg: QuotaSettingsConfig): Promise<void> {
    await this.db.collection('quota_settings').doc('default').set(cfg);
  }

  async getDailyQuotaLedger(actorKeyHash: string, dateKey: string): Promise<StoredDailyQuotaLedger | null> {
    const snap = await this.db
      .collection('daily_question_quotas')
      .doc(`${dateKey}_${actorKeyHash}`)
      .get();
    return snap.exists ? (snap.data() as StoredDailyQuotaLedger) : null;
  }

  async consumeDailyQuotaAtomic(params: {
    actorKeyHash: string;
    actorType: QuotaActorType;
    userEmail?: string;
    dateKey: string;
    requestedIds: string[];
    limit: number;
  }): Promise<ConsumeDailyQuotaOutcome> {
    const docRef = this.db
      .collection('daily_question_quotas')
      .doc(`${params.dateKey}_${params.actorKeyHash}`);
    return this.db.runTransaction(async (tx) => {
      const snap = await tx.get(docRef);
      const existing: StoredDailyQuotaLedger = snap.exists
        ? (snap.data() as StoredDailyQuotaLedger)
        : {
            actorKeyHash: params.actorKeyHash,
            actorType: params.actorType,
            userEmail: params.userEmail,
            dateKey: params.dateKey,
            questionIds: [],
            updatedAt: new Date().toISOString(),
          };
      const seen = new Set(existing.questionIds);
      const safeLimit = Math.max(0, Math.floor(params.limit));
      const allowedIds: string[] = [];
      const newlyChargedIds: string[] = [];
      const blockedIds: string[] = [];
      const seenReq = new Set<string>();

      for (const qid of params.requestedIds) {
        if (!qid || seenReq.has(qid)) continue;
        seenReq.add(qid);
        if (seen.has(qid)) {
          allowedIds.push(qid);
        } else if (seen.size < safeLimit) {
          seen.add(qid);
          existing.questionIds.push(qid);
          newlyChargedIds.push(qid);
          allowedIds.push(qid);
        } else {
          blockedIds.push(qid);
        }
      }

      if (params.userEmail && !existing.userEmail) existing.userEmail = params.userEmail;
      existing.updatedAt = new Date().toISOString();
      tx.set(docRef, existing);

      const usedCount = existing.questionIds.length;
      return {
        allowedIds,
        newlyChargedIds,
        blockedIds,
        usedCount,
        remaining: Math.max(0, safeLimit - usedCount),
      };
    });
  }

  async listDailyQuotaLedgers(dateKey: string, limit: number = 100): Promise<StoredDailyQuotaLedger[]> {
    const snap = await this.db
      .collection('daily_question_quotas')
      .where('dateKey', '==', dateKey)
      .limit(limit)
      .get();
    return snap.docs
      .map((d) => d.data() as StoredDailyQuotaLedger)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async listExamSessionsForUser(userId: string): Promise<StoredExamSession[]> {
    const snap = await this.db
      .collection('exam_sessions')
      .where('userId', '==', userId)
      .limit(30)
      .get();
    const out: StoredExamSession[] = [];
    for (const doc of snap.docs) {
      const full = await this.getExamSession(doc.id);
      if (full) out.push(full);
    }
    return out.sort((a, b) => (b.startedAtMs || 0) - (a.startedAtMs || 0));
  }

  async listRecentExamSessions(limit: number = 100): Promise<StoredExamSession[]> {
    const snap = await this.db
      .collection('exam_sessions')
      .orderBy('startedAtMs', 'desc')
      .limit(limit)
      .get();
    const out: StoredExamSession[] = [];
    for (const doc of snap.docs) {
      const meta = doc.data() as StoredExamSessionMeta;
      const ansSnap = await doc.ref.collection('answers').get();
      const answers: Record<string, ExamAnswerRecord> = {};
      for (const ad of ansSnap.docs) {
        const a = ad.data() as ExamAnswerRecord;
        answers[a.questionId] = a;
      }
      out.push({
        sessionId: meta.sessionId,
        sessionAccessToken: meta.sessionAccessToken,
        packageId: meta.packageId,
        packageTitle: meta.packageTitle,
        userId: meta.userId,
        startedAtMs: meta.startedAtMs,
        endsAtMs: meta.endsAtMs,
        durationSeconds: meta.durationSeconds,
        configSnapshot: meta.configSnapshot,
        questionBankVersion: meta.questionBankVersion,
        questions: [],
        publicQuestions: meta.questionRefs.map((r) => ({ id: r.questionId } as PublicExamQuestion)),
        answers,
        currentIndex: meta.currentIndex,
        submitted: meta.submitted,
        submittedAtMs: meta.submittedAtMs,
      });
    }
    return out;
  }

  async savePracticeSession(session: StoredPracticeSession): Promise<void> {
    const { answers, ...meta } = session;
    await this.db.collection('practice_sessions').doc(session.sessionId).set(meta);
    const entries = Object.values(answers);
    if (entries.length > 0) {
      const batch = this.db.batch();
      for (const ans of entries) {
        batch.set(
          this.db
            .collection('practice_sessions')
            .doc(session.sessionId)
            .collection('answers')
            .doc(ans.questionId),
          ans
        );
      }
      await batch.commit();
    }
  }

  async getPracticeSession(sessionId: string): Promise<StoredPracticeSession | null> {
    const snap = await this.db.collection('practice_sessions').doc(sessionId).get();
    if (!snap.exists) return null;
    const meta = snap.data() as Omit<StoredPracticeSession, 'answers'>;
    const ansSnap = await snap.ref.collection('answers').get();
    const answers: Record<string, StoredPracticeSessionAnswer> = {};
    for (const d of ansSnap.docs) {
      const a = d.data() as StoredPracticeSessionAnswer;
      answers[a.questionId] = a;
    }
    return { ...meta, answers };
  }

  async listActivePracticeSessionsForActor(actorKeyHash: string): Promise<StoredPracticeSession[]> {
    const snap = await this.db
      .collection('practice_sessions')
      .where('actorKeyHash', '==', actorKeyHash)
      .where('status', '==', 'active')
      .limit(20)
      .get();
    const out: StoredPracticeSession[] = [];
    for (const d of snap.docs) {
      const full = await this.getPracticeSession(d.id);
      if (full) out.push(full);
    }
    return out.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  }

  async listRecentPracticeSessions(limit: number = 100): Promise<StoredPracticeSession[]> {
    const snap = await this.db
      .collection('practice_sessions')
      .orderBy('updatedAtMs', 'desc')
      .limit(limit)
      .get();
    const out: StoredPracticeSession[] = [];
    for (const d of snap.docs) {
      const full = await this.getPracticeSession(d.id);
      if (full) out.push(full);
    }
    return out;
  }

  async savePracticeAnswer(
    sessionId: string,
    answer: StoredPracticeSessionAnswer,
    currentIndex?: number
  ): Promise<{ saved: boolean; reason?: 'NOT_FOUND' | 'COMPLETED' | 'STALE_WRITE'; clientSeq?: number }> {
    const sessionRef = this.db.collection('practice_sessions').doc(sessionId);
    const ansRef = sessionRef.collection('answers').doc(answer.questionId);
    return this.db.runTransaction(async (tx) => {
      const sSnap = await tx.get(sessionRef);
      if (!sSnap.exists) return { saved: false, reason: 'NOT_FOUND' as const };
      const s = sSnap.data() as Omit<StoredPracticeSession, 'answers'>;
      if (s.status !== 'active') return { saved: false, reason: 'COMPLETED' as const };
      const prevSnap = await tx.get(ansRef);
      if (prevSnap.exists) {
        const prev = prevSnap.data() as StoredPracticeSessionAnswer;
        if (answer.clientSeq < prev.clientSeq) {
          return { saved: false, reason: 'STALE_WRITE' as const, clientSeq: prev.clientSeq };
        }
      }
      tx.set(ansRef, answer);
      const patch: Record<string, unknown> = { updatedAtMs: Date.now() };
      if (typeof currentIndex === 'number' && Number.isFinite(currentIndex)) {
        patch.currentIndex = Math.max(0, Math.min(Math.max(0, s.questionIds.length - 1), Math.round(currentIndex)));
      }
      tx.update(sessionRef, patch);
      return { saved: true, clientSeq: answer.clientSeq };
    });
  }

  async listAllUserEntitlements(): Promise<UserSubscriptionEntitlement[]> {
    const snap = await this.db.collection('user_entitlements').limit(200).get();
    return snap.docs.map((d) => d.data() as UserSubscriptionEntitlement);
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
      await db.collection('system_settings').doc('catalog_meta').get();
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

export function createJobRunId(jobName: string): string {
  return `jr-${jobName}-${Date.now()}-${crypto.randomInt(100, 999)}`;
}

export async function executeWithRetry<T>(
  fn: (attempt: number) => Promise<T>,
  maxRetries: number = 2,
  delayMs: number = 150
): Promise<{ result: T; attempts: number }> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= Math.max(1, maxRetries + 1); attempt += 1) {
    try {
      const result = await fn(attempt);
      return { result, attempts: attempt };
    } catch (err) {
      lastError = err;
      if (attempt <= maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
      }
    }
  }
  throw lastError;
}

export { classifyQuestionPool };
