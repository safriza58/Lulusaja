/**
 * LulusAja — Pure Daily Free Quota (WIB / Asia/Jakarta) & Active Session Types
 * Shared deterministically between Express backend and React frontend.
 */

export const DAILY_FREE_QUESTION_LIMIT_DEFAULT = 10;
export const WIB_OFFSET_MS = 7 * 60 * 60 * 1000; // UTC+7 (Asia/Jakarta, no DST)

export type QuotaActorType = 'user' | 'guest';

export interface QuotaSettingsConfig {
  dailyFreeQuestionLimit: number;
  maxFreeSimQuestions: number;
  resetTimezone: 'Asia/Jakarta';
  updatedAt: string;
  updatedBy: string;
}

export interface QuotaStatusDTO {
  actorType: QuotaActorType;
  actorKeyHash: string;
  dateKey: string; // YYYY-MM-DD in WIB (Asia/Jakarta)
  limit: number | null; // null = unlimited (Premium / Pro AI / Owner Lifetime)
  used: number;
  remaining: number | null; // null = unlimited
  resetAtIso: string; // UTC ISO of next 00:00:00 WIB
  resetLabelWib: string; // e.g. "00.00 WIB"
  isUnlimited: boolean;
  isExhausted: boolean;
  tier: 'FREE' | 'PREMIUM' | 'PRO_AI' | 'OWNER_LIFETIME';
  subscriptionExpiresAt: string | null;
  anonToken?: string;
}

export type ActiveSessionKind = 'cat' | 'tryout' | 'practice' | 'diagnostic' | 'intelligence';

export interface ActiveSessionSummaryDTO {
  sessionId: string;
  sessionKind: ActiveSessionKind;
  packageId: string;
  packageTitle: string;
  category: string;
  answeredCount: number;
  totalQuestions: number;
  flaggedCount: number;
  currentIndex: number;
  isTimed: boolean;
  startedAtMs: number;
  endsAtMs: number | null;
  remainingSeconds: number | null;
  serverNowMs: number;
  updatedAtMs: number;
  progressPercent: number;
}

export interface DailyQuotaUsageAdminRow {
  actorKeyHash: string;
  actorType: QuotaActorType;
  userEmail?: string;
  dateKey: string;
  usedCount: number;
  limit: number;
  updatedAt: string;
}

export interface RecentExamSessionAdminRow {
  sessionId: string;
  sessionKind: ActiveSessionKind;
  userId: string;
  actorLabel: string;
  packageTitle: string;
  answeredCount: number;
  totalQuestions: number;
  status: 'active' | 'submitted' | 'expired';
  startedAt: string;
  updatedAt: string;
  endsAt: string | null;
}

export function createDefaultQuotaSettings(): QuotaSettingsConfig {
  return {
    dailyFreeQuestionLimit: DAILY_FREE_QUESTION_LIMIT_DEFAULT,
    maxFreeSimQuestions: DAILY_FREE_QUESTION_LIMIT_DEFAULT,
    resetTimezone: 'Asia/Jakarta',
    updatedAt: new Date().toISOString(),
    updatedBy: 'Sistem',
  };
}

/**
 * Returns the YYYY-MM-DD calendar date in Asia/Jakarta (WIB, UTC+7).
 * Example: 2026-12-29T16:59:59Z -> "2026-12-29", 2026-12-29T17:00:00Z -> "2026-12-30".
 */
export function getWibDateKey(nowMs: number = Date.now()): string {
  const shifted = new Date(nowMs + WIB_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns the exact UTC ISO timestamp for the next 00:00:00 WIB rollover.
 */
export function getNextWibResetIso(nowMs: number = Date.now()): string {
  const shifted = new Date(nowMs + WIB_OFFSET_MS);
  const nextMidnightShiftedMs = Date.UTC(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate() + 1,
    0,
    0,
    0,
    0
  );
  return new Date(nextMidnightShiftedMs - WIB_OFFSET_MS).toISOString();
}

export function formatTimeUntilResetWib(resetAtIso: string, nowMs: number = Date.now()): string {
  const diffMs = Math.max(0, Date.parse(resetAtIso) - nowMs);
  const totalMinutes = Math.ceil(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours <= 0) return `${minutes} menit lagi (00.00 WIB)`;
  return `${hours} jam ${minutes} menit lagi (00.00 WIB)`;
}

/**
 * Computes how many new question IDs can be served under a user's daily quota.
 * Already-served IDs on the same WIB day are NEVER counted again.
 */
export function planQuotaConsumption(params: {
  alreadyServedIds: string[];
  requestedIds: string[];
  limit: number;
}): {
  newIdsToCharge: string[];
  alreadyCountedIds: string[];
  blockedIds: string[];
  remainingBefore: number;
  remainingAfter: number;
} {
  const servedSet = new Set(params.alreadyServedIds);
  const safeLimit = Math.max(0, Math.floor(params.limit));
  const remainingBefore = Math.max(0, safeLimit - servedSet.size);

  const newIdsToCharge: string[] = [];
  const alreadyCountedIds: string[] = [];
  const blockedIds: string[] = [];
  const seenRequested = new Set<string>();

  for (const id of params.requestedIds) {
    if (!id || seenRequested.has(id)) continue;
    seenRequested.add(id);
    if (servedSet.has(id)) {
      alreadyCountedIds.push(id);
    } else if (newIdsToCharge.length < remainingBefore) {
      newIdsToCharge.push(id);
    } else {
      blockedIds.push(id);
    }
  }

  return {
    newIdsToCharge,
    alreadyCountedIds,
    blockedIds,
    remainingBefore,
    remainingAfter: Math.max(0, remainingBefore - newIdsToCharge.length),
  };
}

export function isFull110Package(packageId: string, questionCount: number): boolean {
  return questionCount >= 110 || packageId === 'pkg-full-skd-ref';
}

export function buildQuotaStatus(params: {
  actorType: QuotaActorType;
  actorKeyHash: string;
  servedCountToday: number;
  dailyFreeLimit: number;
  tier: 'FREE' | 'PREMIUM' | 'PRO_AI' | 'OWNER_LIFETIME';
  subscriptionExpiresAt?: string | null;
  nowMs?: number;
  anonToken?: string;
}): QuotaStatusDTO {
  const nowMs = params.nowMs ?? Date.now();
  const isUnlimited = params.tier !== 'FREE';
  const safeLimit = Math.max(0, Math.floor(params.dailyFreeLimit));
  const used = Math.max(0, Math.floor(params.servedCountToday));
  const remaining = isUnlimited ? null : Math.max(0, safeLimit - used);
  return {
    actorType: params.actorType,
    actorKeyHash: params.actorKeyHash,
    dateKey: getWibDateKey(nowMs),
    limit: isUnlimited ? null : safeLimit,
    used,
    remaining,
    resetAtIso: getNextWibResetIso(nowMs),
    resetLabelWib: '00.00 WIB',
    isUnlimited,
    isExhausted: !isUnlimited && (remaining ?? 0) <= 0,
    tier: params.tier,
    subscriptionExpiresAt: params.subscriptionExpiresAt ?? null,
    ...(params.anonToken ? { anonToken: params.anonToken } : {}),
  };
}
