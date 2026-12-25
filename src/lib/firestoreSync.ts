import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import type {
  DailyChallengeState,
  ExamResultSummary,
  NotificationPreferences,
  OnboardingPreferences,
  PracticeAttempt,
} from '../types';

export interface SyncedLearningBundle {
  completedModuleIds: string[];
  bookmarkedQuestionIds: string[];
  mistakeQuestionIds: string[];
  attempts: PracticeAttempt[];
  results: ExamResultSummary[];
  onboarding?: OnboardingPreferences;
  dailyChallenge?: DailyChallengeState | null;
  notifPrefs?: NotificationPreferences;
}

function makeSafeDocId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

/**
 * Loads authenticated student learning data across devices from Firestore.
 * Uses deterministic IDs and bounded queries to protect read quotas.
 */
export async function loadCrossDeviceLearningData(uid: string): Promise<SyncedLearningBundle | null> {
  try {
    const progressRef = doc(db, 'learning_progress', uid);
    const progressSnap = await getDoc(progressRef);

    let completedModuleIds: string[] = [];
    let bookmarkedQuestionIds: string[] = [];
    let mistakeQuestionIds: string[] = [];
    let onboarding: OnboardingPreferences | undefined;
    let dailyChallenge: DailyChallengeState | null | undefined;
    let notifPrefs: NotificationPreferences | undefined;

    if (progressSnap.exists()) {
      const p = progressSnap.data();
      completedModuleIds = Array.isArray(p.completedModuleIds) ? p.completedModuleIds.map(String) : [];
      bookmarkedQuestionIds = Array.isArray(p.bookmarkedQuestionIds) ? p.bookmarkedQuestionIds.map(String) : [];
      mistakeQuestionIds = Array.isArray(p.mistakeQuestionIds) ? p.mistakeQuestionIds.map(String) : [];
      if (p.onboarding && typeof p.onboarding === 'object') {
        onboarding = p.onboarding as OnboardingPreferences;
      }
      if (p.dailyChallenge && typeof p.dailyChallenge === 'object') {
        dailyChallenge = p.dailyChallenge as DailyChallengeState;
      }
      if (p.notifPrefs && typeof p.notifPrefs === 'object') {
        notifPrefs = p.notifPrefs as NotificationPreferences;
      }
    }

    const attemptsQ = query(
      collection(db, 'learning_progress', uid, 'attempts'),
      orderBy('attemptedAt', 'desc'),
      limit(200)
    );
    const attemptsSnap = await getDocs(attemptsQ).catch(() => null);
    const attempts: PracticeAttempt[] = attemptsSnap
      ? attemptsSnap.docs.map((d) => {
          const v = d.data();
          return {
            questionId: String(v.questionId),
            category: v.category as PracticeAttempt['category'],
            subcategory: String(v.subcategory || ''),
            difficulty: v.difficulty as PracticeAttempt['difficulty'],
            selectedKey: v.selectedKey as PracticeAttempt['selectedKey'],
            earnedScore: Number(v.earnedScore || 0),
            maxScore: Number(v.maxScore || 5),
            isCorrect: Boolean(v.isCorrect),
            attemptedAt: String(v.attemptedAt),
          };
        })
      : [];

    const resultsQ = query(
      collection(db, 'exam_results'),
      where('userId', '==', uid),
      limit(50)
    );
    const resultsSnap = await getDocs(resultsQ).catch(() => null);
    const results: ExamResultSummary[] = resultsSnap
      ? resultsSnap.docs.map((d) => {
          const v = d.data();
          const twkScore = Number(v.twkScore || 0);
          const tiuScore = Number(v.tiuScore || 0);
          const tkpScore = Number(v.tkpScore || 0);
          const totalScore = Number(v.totalScore || 0);
          const maxScore = Number(v.maxScore || 550);
          const totalQuestions = Number(v.totalQuestions || 0);
          const unansweredTotal = Number(v.unansweredCount || 0);
          const durationSeconds = Number(v.durationSeconds || 0);
          const completedAt =
            typeof v.createdAt?.toDate === 'function'
              ? v.createdAt.toDate().toISOString()
              : new Date().toISOString();
          return {
            resultId: d.id,
            sessionId: d.id,
            packageId: String(v.packageId || ''),
            packageTitle: String(v.packageTitle || 'Simulasi CAT'),
            configYear: Number(v.configYear || 2024),
            configLabel: `SKD ${Number(v.configYear || 2024)}`,
            completedAt,
            durationSeconds,
            timeTakenSeconds: durationSeconds,
            totalQuestions,
            totalScore,
            maxScore,
            overallPassed: Boolean(v.passedAll),
            overallAccuracyPercent: maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0,
            unansweredTotal,
            categories: {
              TWK: {
                category: 'TWK',
                score: twkScore,
                maxScore: 150,
                passingThreshold: 65,
                passedThreshold: twkScore >= 65,
                answeredCount: 0,
                unansweredCount: 0,
                correctCount: 0,
                incorrectCount: 0,
                accuracyPercent: Math.round((twkScore / 150) * 100),
              },
              TIU: {
                category: 'TIU',
                score: tiuScore,
                maxScore: 175,
                passingThreshold: 80,
                passedThreshold: tiuScore >= 80,
                answeredCount: 0,
                unansweredCount: 0,
                correctCount: 0,
                incorrectCount: 0,
                accuracyPercent: Math.round((tiuScore / 175) * 100),
              },
              TKP: {
                category: 'TKP',
                score: tkpScore,
                maxScore: 225,
                passingThreshold: 166,
                passedThreshold: tkpScore >= 166,
                answeredCount: 0,
                unansweredCount: 0,
                correctCount: 0,
                incorrectCount: 0,
                accuracyPercent: Math.round((tkpScore / 225) * 100),
              },
            },
            topics: [],
            reviewedQuestions: [],
            recommendations: [],
            disclaimer:
              'Ringkasan skor disinkronkan lintas perangkat. Rincian pembahasan soal tersedia pada perangkat tempat ujian diselesaikan.',
          };
        })
      : [];

    return {
      completedModuleIds,
      bookmarkedQuestionIds,
      mistakeQuestionIds,
      attempts,
      results,
      onboarding,
      dailyChallenge,
      notifPrefs,
    };
  } catch {
    return null;
  }
}

/**
 * Persists a single practice attempt using a deterministic doc ID to prevent duplicate sync records.
 */
export async function syncPracticeAttempt(uid: string, attempt: PracticeAttempt): Promise<void> {
  try {
    const attemptId = makeSafeDocId(`${attempt.questionId}_${attempt.attemptedAt}`);
    await setDoc(
      doc(db, 'learning_progress', uid, 'attempts', attemptId),
      {
        userId: uid,
        questionId: attempt.questionId.slice(0, 120),
        category: attempt.category,
        subcategory: attempt.subcategory.slice(0, 100),
        difficulty: attempt.difficulty,
        selectedKey: attempt.selectedKey,
        earnedScore: Math.round(attempt.earnedScore),
        maxScore: Math.round(attempt.maxScore),
        isCorrect: Boolean(attempt.isCorrect),
        attemptedAt: attempt.attemptedAt,
      },
      { merge: true }
    );
  } catch {
    // Offline or unverified email: remains safely queued in localStorage
  }
}

export async function syncLearningProgressSummary(
  uid: string,
  payload: {
    totalAnswered: number;
    totalCorrect: number;
    totalIncorrect: number;
    completedModuleIds: string[];
    bookmarkedQuestionIds: string[];
    mistakeQuestionIds: string[];
    onboarding?: OnboardingPreferences;
    dailyChallenge?: DailyChallengeState | null;
    notifPrefs?: NotificationPreferences;
  }
): Promise<void> {
  try {
    await setDoc(
      doc(db, 'learning_progress', uid),
      {
        userId: uid,
        totalAnswered: Math.max(0, Math.round(payload.totalAnswered)),
        totalCorrect: Math.max(0, Math.round(payload.totalCorrect)),
        totalIncorrect: Math.max(0, Math.round(payload.totalIncorrect)),
        completedModuleIds: payload.completedModuleIds.slice(0, 100),
        bookmarkedQuestionIds: payload.bookmarkedQuestionIds.slice(0, 200),
        mistakeQuestionIds: payload.mistakeQuestionIds.slice(0, 200),
        ...(payload.onboarding ? { onboarding: payload.onboarding } : {}),
        ...(payload.dailyChallenge ? { dailyChallenge: payload.dailyChallenge } : {}),
        ...(payload.notifPrefs ? { notifPrefs: payload.notifPrefs } : {}),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Graceful offline fallback — localStorage preserves changes
  }
}

export async function syncExamResultRecord(uid: string, res: ExamResultSummary): Promise<void> {
  try {
    const docId = makeSafeDocId(res.resultId || res.sessionId);
    await setDoc(
      doc(db, 'exam_results', docId),
      {
        userId: uid,
        packageId: makeSafeDocId(res.packageId || 'pkg-custom'),
        packageTitle: (res.packageTitle || 'Simulasi CAT').slice(0, 160),
        configYear: Math.max(2020, Math.min(2040, Math.round(res.configYear || 2024))),
        twkScore: Math.max(0, Math.min(500, Math.round(res.categories.TWK.score))),
        tiuScore: Math.max(0, Math.min(500, Math.round(res.categories.TIU.score))),
        tkpScore: Math.max(0, Math.min(500, Math.round(res.categories.TKP.score))),
        totalScore: Math.max(0, Math.min(1500, Math.round(res.totalScore))),
        maxScore: Math.max(1, Math.min(1500, Math.round(res.maxScore || 550))),
        passedAll: Boolean(res.overallPassed),
        durationSeconds: Math.max(0, Math.min(18000, Math.round(res.timeTakenSeconds || 0))),
        totalQuestions: Math.max(1, Math.min(500, Math.round(res.totalQuestions || 1))),
        unansweredCount: Math.max(0, Math.min(500, Math.round(res.unansweredTotal || 0))),
        createdAt: serverTimestamp(),
      },
      { merge: false }
    );
  } catch {
    // Duplicate or offline — local copy retained
  }
}

export function mergeAttemptsUnique(
  remote: PracticeAttempt[],
  local: PracticeAttempt[]
): PracticeAttempt[] {
  const seen = new Set<string>();
  const merged: PracticeAttempt[] = [];
  for (const a of [...remote, ...local]) {
    const key = `${a.questionId}::${a.attemptedAt}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(a);
  }
  return merged.sort((a, b) => b.attemptedAt.localeCompare(a.attemptedAt)).slice(0, 500);
}

export function mergeResultsUnique(
  remote: ExamResultSummary[],
  local: ExamResultSummary[]
): ExamResultSummary[] {
  const map = new Map<string, ExamResultSummary>();
  // Prefer local rich record if it contains reviewedQuestions
  for (const r of remote) map.set(r.resultId, r);
  for (const l of local) {
    const existing = map.get(l.resultId);
    if (!existing || l.reviewedQuestions.length > existing.reviewedQuestions.length) {
      map.set(l.resultId, l);
    }
  }
  return Array.from(map.values()).sort((a, b) => b.completedAt.localeCompare(a.completedAt));
}
