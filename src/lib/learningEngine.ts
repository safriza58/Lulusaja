import type {
  DailyChallengeState,
  ExamCategory,
  ExamResultSummary,
  MistakeMasteryStatus,
  MistakeNotebookEntry,
  OnboardingPreferences,
  OptionKey,
  PracticeAttempt,
  Question,
  RoadmapStep,
  StudyInsights,
} from '../types';
import { computeNextSpacedReviewDays } from './recommendations';

export const DEFAULT_ONBOARDING_PREFS: OnboardingPreferences = {
  completed: false,
  skipped: false,
  currentLevel: 'Pemula',
  targetExam: 'SKD CPNS 2026',
  dailyDurationMinutes: 30,
  updatedAt: new Date(0).toISOString(),
};

export function computeTodayDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isPublishedQuestion(q: Question): boolean {
  const st = q.verificationStatus || q.status;
  return st === 'Published' || st === 'Dipublikasikan';
}

function deterministicHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Selects up to `count` (default 10) unique verified/published questions
 * with balanced TWK/TIU/TKP distribution, prioritizing unmastered topics and mistakes.
 */
export function buildDailyChallengeQuestions(
  questions: Question[],
  attempts: PracticeAttempt[],
  mistakeIds: string[],
  dateKey: string,
  count: number = 10
): Question[] {
  const eligible = questions.filter((q) => isPublishedQuestion(q));
  const pool = eligible.length >= count ? eligible : questions;
  if (pool.length === 0) return [];

  const mistakeSet = new Set(mistakeIds);
  const attemptsByQ = new Map<string, PracticeAttempt[]>();
  const topicAccuracy = new Map<string, { total: number; correct: number }>();

  for (const a of attempts) {
    const list = attemptsByQ.get(a.questionId) ?? [];
    list.push(a);
    attemptsByQ.set(a.questionId, list);

    const tk = `${a.category}::${a.subcategory}`;
    const stat = topicAccuracy.get(tk) ?? { total: 0, correct: 0 };
    stat.total += 1;
    if (a.isCorrect) stat.correct += 1;
    topicAccuracy.set(tk, stat);
  }

  function priorityScore(q: Question): number {
    let score = 0;
    if (mistakeSet.has(q.id)) score += 100;
    const prev = attemptsByQ.get(q.id) ?? [];
    if (prev.length === 0) score += 45;
    else if (!prev[0].isCorrect) score += 70;
    else score -= 30;

    const tk = `${q.category}::${q.subcategory}`;
    const stat = topicAccuracy.get(tk);
    if (stat && stat.total > 0) {
      const pct = stat.correct / stat.total;
      if (pct < 0.6) score += 40;
      else if (pct < 0.8) score += 15;
    }

    if (q.curriculumVersion === 'SKD_2026_2027') score += 12;
    // Small deterministic daily rotation so same priority ties shift per date
    score += deterministicHash(`${dateKey}::${q.id}`) % 17;
    return score;
  }

  const targetCounts: Record<ExamCategory, number> =
    count === 10
      ? { TWK: 3, TIU: 4, TKP: 3 }
      : {
          TWK: Math.floor(count / 3),
          TIU: Math.ceil(count / 3),
          TKP: count - Math.floor(count / 3) - Math.ceil(count / 3),
        };

  const selected: Question[] = [];
  const selectedIds = new Set<string>();

  for (const cat of ['TWK', 'TIU', 'TKP'] as ExamCategory[]) {
    const candidates = pool
      .filter((q) => q.category === cat)
      .sort((a, b) => priorityScore(b) - priorityScore(a));
    for (const q of candidates.slice(0, targetCounts[cat])) {
      selected.push(q);
      selectedIds.add(q.id);
    }
  }

  if (selected.length < Math.min(count, pool.length)) {
    const extras = pool
      .filter((q) => !selectedIds.has(q.id))
      .sort((a, b) => priorityScore(b) - priorityScore(a));
    for (const q of extras) {
      if (selected.length >= count) break;
      selected.push(q);
      selectedIds.add(q.id);
    }
  }

  return selected;
}

export function canClaimDailyReward(state: DailyChallengeState | null, dateKey: string): boolean {
  if (!state) return false;
  if (state.dateKey !== dateKey) return false;
  if (!state.completedAt) return false;
  return state.rewardClaimedDate !== dateKey;
}

/**
 * Automatically builds the Smart Mistake Notebook from incorrect TWK/TIU attempts,
 * low-scoring TKP responses (score <= 3), exam mistakes, repeated errors, and bookmarks.
 */
export function buildMistakeNotebook(
  questions: Question[],
  attempts: PracticeAttempt[],
  results: ExamResultSummary[],
  mistakeIds: string[],
  bookmarkedIds: string[],
  nowMs: number = Date.now()
): MistakeNotebookEntry[] {
  const qMap = new Map(questions.map((q) => [q.id, q]));
  const bookmarkSet = new Set(bookmarkedIds);
  const explicitMistakeSet = new Set(mistakeIds);

  interface Agg {
    questionId: string;
    previousSelectedKey: OptionKey | null;
    mistakeCount: number;
    consecutiveCorrect: number;
    lastAttemptedAt: string;
    sawMistake: boolean;
  }

  const aggMap = new Map<string, Agg>();

  function getOrCreate(qid: string): Agg {
    const existing = aggMap.get(qid);
    if (existing) return existing;
    const created: Agg = {
      questionId: qid,
      previousSelectedKey: null,
      mistakeCount: 0,
      consecutiveCorrect: 0,
      lastAttemptedAt: new Date(0).toISOString(),
      sawMistake: false,
    };
    aggMap.set(qid, created);
    return created;
  }

  // Combine practice attempts and exam reviewed questions chronologically (oldest -> newest)
  const timeline: {
    qid: string;
    category: ExamCategory;
    selectedKey: OptionKey | null;
    isMistake: boolean;
    attemptedAt: string;
  }[] = [];

  for (const a of attempts) {
    const isMistake = a.category === 'TKP' ? a.earnedScore <= 3 : !a.isCorrect;
    timeline.push({
      qid: a.questionId,
      category: a.category,
      selectedKey: a.selectedKey,
      isMistake,
      attemptedAt: a.attemptedAt,
    });
  }

  for (const r of results) {
    for (const q of r.reviewedQuestions) {
      if (q.isUnanswered) continue;
      const baseId = q.questionId.replace(/-r\d+$/, '');
      const isMistake = q.category === 'TKP' ? q.earnedScore <= 3 : !q.isCorrect;
      timeline.push({
        qid: baseId,
        category: q.category,
        selectedKey: q.selectedKey,
        isMistake,
        attemptedAt: r.completedAt,
      });
    }
  }

  timeline.sort((a, b) => a.attemptedAt.localeCompare(b.attemptedAt));

  for (const ev of timeline) {
    const entry = getOrCreate(ev.qid);
    entry.lastAttemptedAt = ev.attemptedAt;
    if (ev.isMistake) {
      entry.mistakeCount += 1;
      entry.consecutiveCorrect = 0;
      entry.previousSelectedKey = ev.selectedKey;
      entry.sawMistake = true;
    } else if (entry.sawMistake) {
      entry.consecutiveCorrect += 1;
    }
  }

  const candidateIds = new Set<string>([
    ...Array.from(aggMap.values())
      .filter((a) => a.sawMistake)
      .map((a) => a.questionId),
    ...mistakeIds,
    ...bookmarkedIds,
  ]);

  const entries: MistakeNotebookEntry[] = [];

  for (const qid of candidateIds) {
    const q = qMap.get(qid);
    if (!q) continue;
    const agg = aggMap.get(qid);
    const isBookmarked = bookmarkSet.has(qid);
    const mistakeCount = agg?.mistakeCount ?? (explicitMistakeSet.has(qid) ? 1 : 0);
    const consecutiveCorrect = agg?.consecutiveCorrect ?? 0;

    // Derive best option key (correctKey for TWK/TIU, max score option for TKP)
    let bestOptionKey: OptionKey | null = q.correctKey ?? null;
    if (!bestOptionKey && q.options.length > 0) {
      const sortedOpts = [...q.options].sort((a, b) => b.score - a.score);
      bestOptionKey = sortedOpts[0]?.key ?? null;
    }

    let masteryStatus: MistakeMasteryStatus = 'Perlu Penguatan';
    if (mistakeCount === 0 && isBookmarked) {
      masteryStatus = 'Sedang Dipelajari';
    } else if (consecutiveCorrect >= 3) {
      masteryStatus = 'Dikuasai';
    } else if (consecutiveCorrect === 2) {
      masteryStatus = 'Mulai Dikuasai';
    } else if (consecutiveCorrect === 1) {
      masteryStatus = 'Sedang Dipelajari';
    } else {
      masteryStatus = 'Perlu Penguatan';
    }

    const lastIso = agg?.lastAttemptedAt && agg.lastAttemptedAt !== new Date(0).toISOString()
      ? agg.lastAttemptedAt
      : new Date(nowMs).toISOString();
    const daysOffset = mistakeCount === 0 ? 1 : computeNextSpacedReviewDays(consecutiveCorrect);
    const dueMs = new Date(lastIso).getTime() + daysOffset * 24 * 60 * 60 * 1000;
    const isDueToday = mistakeCount > 0 ? dueMs <= nowMs + 24 * 60 * 60 * 1000 : false;

    const reason: MistakeNotebookEntry['reason'] =
      mistakeCount === 0
        ? 'Tersimpan'
        : q.category === 'TWK'
          ? 'Salah TWK'
          : q.category === 'TIU'
            ? 'Salah TIU'
            : 'Skor TKP Rendah';

    entries.push({
      questionId: q.id,
      category: q.category,
      subcategory: q.subcategory,
      previousSelectedKey: agg?.previousSelectedKey ?? null,
      bestOptionKey,
      mistakeCount,
      consecutiveCorrect,
      lastAttemptedAt: lastIso,
      nextReviewDueAt: new Date(dueMs).toISOString(),
      isDueToday,
      masteryStatus,
      reason,
      isBookmarked,
    });
  }

  // Sort: due today & repeated mistakes first, then newest
  return entries.sort((a, b) => {
    if (a.isDueToday !== b.isDueToday) return a.isDueToday ? -1 : 1;
    if (a.mistakeCount !== b.mistakeCount) return b.mistakeCount - a.mistakeCount;
    return b.lastAttemptedAt.localeCompare(a.lastAttemptedAt);
  });
}

export function buildLearningRoadmap(
  onboarding: OnboardingPreferences,
  attempts: PracticeAttempt[],
  results: ExamResultSummary[],
  unresolvedMistakesCount: number,
  completedModuleIds: string[]
): RoadmapStep[] {
  const beginnerDone = attempts.filter((a) => a.difficulty === 'Pemula').length >= 5;
  const intermediateDone = attempts.filter((a) => a.difficulty === 'Menengah').length >= 5;
  const advancedDone = attempts.filter((a) => a.difficulty === 'Lanjutan' || a.difficulty === 'Mahir').length >= 3;
  const assessmentDone =
    Boolean(onboarding.diagnosticCompletedAt) || attempts.length >= 3 || results.length >= 1;
  const fundamentalsDone = completedModuleIds.length >= 2;
  const mistakeReviewDone = (attempts.length >= 5 || results.length >= 1) && unresolvedMistakesCount === 0;
  const fullCatDone = results.some((r) => r.totalQuestions >= 15);
  const readinessDone = results.length >= 2 && attempts.length >= 15;

  const rawSteps: Omit<RoadmapStep, 'status'>[] = [
    {
      stepNumber: 1,
      id: 'initial-assessment',
      title: 'Asesmen Awal',
      description: 'Petakan tingkat kesiapan awalmu agar rekomendasi latihan tepat sasaran.',
      evidenceText: assessmentDone
        ? onboarding.diagnosticCompletedAt
          ? `Tes diagnostik selesai (${onboarding.diagnosticScorePercent ?? 0}%)`
          : 'Data awal tercatat dari latihan'
        : 'Belum dikerjakan',
      targetView: 'dashboard',
      actionLabel: assessmentDone ? 'Lihat Profil' : 'Mulai Diagnostik',
    },
    {
      stepNumber: 2,
      id: 'fundamentals',
      title: 'Materi Pembelajaran Fondasi',
      description: 'Pahami konsep inti TWK, TIU, dan TKP sesuai kisi-kisi terbaru.',
      evidenceText: `${completedModuleIds.length} modul selesai (target awal 2 modul)`,
      targetView: 'materials',
      actionLabel: 'Buka Materi',
    },
    {
      stepNumber: 3,
      id: 'beginner-practice',
      title: 'Latihan Tingkat Pemula',
      description: 'Bangun akurasi dasar tanpa tekanan waktu.',
      evidenceText: `${attempts.filter((a) => a.difficulty === 'Pemula').length}/5 soal Pemula`,
      targetView: 'practice',
      actionLabel: 'Latih Pemula',
    },
    {
      stepNumber: 4,
      id: 'intermediate-practice',
      title: 'Latihan Tingkat Menengah',
      description: 'Percepat analisis soal hitungan, literasi, dan studi kasus TKP.',
      evidenceText: `${attempts.filter((a) => a.difficulty === 'Menengah').length}/5 soal Menengah`,
      targetView: 'practice',
      actionLabel: 'Latih Menengah',
    },
    {
      stepNumber: 5,
      id: 'advanced-practice',
      title: 'Latihan Tingkat Lanjutan & HOTS',
      description: 'Biasakan diri dengan penalaran induktif, matriks 3×3, dan soal analisis.',
      evidenceText: `${attempts.filter((a) => a.difficulty === 'Lanjutan' || a.difficulty === 'Mahir').length}/3 soal Lanjutan/Mahir`,
      targetView: 'practice',
      actionLabel: 'Latih HOTS',
    },
    {
      stepNumber: 6,
      id: 'mistake-review',
      title: 'Tinjauan Buku Kesalahan',
      description: 'Ulangi jawaban keliru & skor TKP rendah dengan metode spaced repetition.',
      evidenceText:
        unresolvedMistakesCount > 0
          ? `${unresolvedMistakesCount} soal perlu ditinjau ulang`
          : attempts.length > 0
            ? 'Semua kesalahan tertinjau'
            : 'Otomatis terisi saat latihan',
      targetView: 'mistakes',
      actionLabel: 'Buka Buku Kesalahan',
    },
    {
      stepNumber: 7,
      id: 'full-cat',
      title: 'Simulasi CAT Terukur',
      description: 'Uji manajemen waktu dan konsistensi dengan timer server-authoritative.',
      evidenceText: `${results.length} simulasi selesai`,
      targetView: 'cat',
      actionLabel: 'Mulai Simulasi CAT',
    },
    {
      stepNumber: 8,
      id: 'readiness-eval',
      title: 'Evaluasi Kesiapan Belajar',
      description: 'Tinjau tren skor, kecepatan jawab, dan topik prioritas menjelang ujian.',
      evidenceText: readinessDone ? 'Evaluasi siap ditinjau' : 'Minimal 2 simulasi & 15 latihan',
      targetView: 'analytics',
      actionLabel: 'Lihat Evaluasi',
    },
  ];

  const completionFlags = [
    assessmentDone,
    fundamentalsDone,
    beginnerDone,
    intermediateDone,
    advancedDone,
    mistakeReviewDone,
    fullCatDone,
    readinessDone,
  ];

  let foundCurrent = false;
  return rawSteps.map((s, idx) => {
    const done = completionFlags[idx];
    let status: RoadmapStep['status'] = 'upcoming';
    if (done) {
      status = 'completed';
    } else if (!foundCurrent) {
      status = 'current';
      foundCurrent = true;
    }
    return { ...s, status };
  });
}

export function computeStudyInsights(
  attempts: PracticeAttempt[],
  results: ExamResultSummary[],
  mistakeEntries: MistakeNotebookEntry[],
  streakDays: number,
  now: Date = new Date()
): StudyInsights {
  const topicMap = new Map<
    string,
    {
      category: ExamCategory;
      subcategory: string;
      total: number;
      correct: number;
      earnedScore: number;
      maxScore: number;
    }
  >();

  for (const a of attempts) {
    const key = `${a.category}::${a.subcategory}`;
    const item = topicMap.get(key) ?? {
      category: a.category,
      subcategory: a.subcategory,
      total: 0,
      correct: 0,
      earnedScore: 0,
      maxScore: 0,
    };
    item.total += 1;
    item.earnedScore += Math.max(0, a.earnedScore);
    item.maxScore += Math.max(1, a.maxScore || 5);
    if (a.category === 'TKP' ? a.earnedScore >= 5 : a.isCorrect) item.correct += 1;
    topicMap.set(key, item);
  }

  for (const r of results) {
    for (const q of r.reviewedQuestions) {
      if (q.isUnanswered) continue;
      const key = `${q.category}::${q.subcategory}`;
      const item = topicMap.get(key) ?? {
        category: q.category,
        subcategory: q.subcategory,
        total: 0,
        correct: 0,
        earnedScore: 0,
        maxScore: 0,
      };
      item.total += 1;
      item.earnedScore += Math.max(0, q.earnedScore);
      item.maxScore += Math.max(1, q.maxQuestionScore || 5);
      if (q.category === 'TKP' ? q.earnedScore >= 5 : q.isCorrect) item.correct += 1;
      topicMap.set(key, item);
    }
  }

  const ranked = Array.from(topicMap.values()).map((t) => ({
    category: t.category,
    subcategory: t.subcategory,
    attempts: t.total,
    accuracyPercent:
      t.category === 'TKP'
        ? Math.round((t.earnedScore / Math.max(1, t.maxScore)) * 100)
        : Math.round((t.correct / Math.max(1, t.total)) * 100),
  }));

  const weakTopics = [...ranked]
    .filter((t) => t.accuracyPercent < 75)
    .sort((a, b) => a.accuracyPercent - b.accuracyPercent || b.attempts - a.attempts)
    .slice(0, 3);

  const strongTopics = [...ranked]
    .filter((t) => t.accuracyPercent >= 75)
    .sort((a, b) => b.accuracyPercent - a.accuracyPercent || b.attempts - a.attempts)
    .slice(0, 3);

  const repeatedMistakeCount = mistakeEntries.filter((e) => e.mistakeCount >= 2).length;

  // Average response time from actual exam results (seconds per answered question)
  let totalSeconds = 0;
  let totalTimedQuestions = 0;
  for (const r of results) {
    const answered = r.totalQuestions - r.unansweredTotal;
    if (answered > 0 && r.timeTakenSeconds > 0) {
      totalSeconds += r.timeTakenSeconds;
      totalTimedQuestions += answered;
    }
  }
  const averageResponseSeconds =
    totalTimedQuestions > 0 ? Math.round(totalSeconds / totalTimedQuestions) : null;

  const activeDates = new Set<string>();
  const cutoffMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  for (const a of attempts) {
    if (new Date(a.attemptedAt).getTime() >= cutoffMs) activeDates.add(a.attemptedAt.slice(0, 10));
  }
  for (const r of results) {
    if (new Date(r.completedAt).getTime() >= cutoffMs) activeDates.add(r.completedAt.slice(0, 10));
  }
  const activeDaysLast7 = activeDates.size;

  const consistencyLabel: StudyInsights['consistencyLabel'] =
    activeDaysLast7 === 0
      ? 'Belum Terbentuk'
      : activeDaysLast7 <= 2
        ? 'Mulai Rutin'
        : activeDaysLast7 <= 4
          ? 'Konsisten'
          : 'Sangat Konsisten';

  const recentScoreDelta =
    results.length >= 2 ? results[0].totalScore - results[1].totalScore : null;

  const totalSamples = attempts.length + results.reduce((acc, r) => acc + (r.totalQuestions - r.unansweredTotal), 0);
  const totalEarned =
    attempts.reduce((acc, a) => acc + Math.max(0, a.earnedScore), 0) +
    results.reduce(
      (acc, r) =>
        acc +
        r.reviewedQuestions
          .filter((q) => !q.isUnanswered)
          .reduce((s, q) => s + Math.max(0, q.earnedScore), 0),
      0
    );
  const totalPossible =
    attempts.reduce((acc, a) => acc + Math.max(1, a.maxScore || 5), 0) +
    results.reduce(
      (acc, r) =>
        acc +
        r.reviewedQuestions
          .filter((q) => !q.isUnanswered)
          .reduce((s, q) => s + Math.max(1, q.maxQuestionScore || 5), 0),
      0
    );
  const overallAcc = totalPossible > 0 ? totalEarned / totalPossible : 0;

  let readinessScorePercent = 0;
  let readinessLabel: StudyInsights['readinessLabel'] = 'Belum Cukup Data';
  if (totalSamples >= 5) {
    const accuracyPart = overallAcc * 55;
    const volumePart = Math.min(1, totalSamples / 60) * 20;
    const examPart = Math.min(1, results.length / 3) * 15;
    const streakPart = Math.min(1, Math.max(streakDays, activeDaysLast7) / 7) * 10;
    readinessScorePercent = Math.round(Math.min(99, accuracyPart + volumePart + examPart + streakPart));

    if (readinessScorePercent >= 80) readinessLabel = 'Siap Evaluasi Akhir';
    else if (readinessScorePercent >= 62) readinessLabel = 'Siap Berlatih Penuh';
    else if (readinessScorePercent >= 40) readinessLabel = 'Berkembang';
    else readinessLabel = 'Tahap Awal';
  }

  const dailyRecommendation =
    totalSamples === 0
      ? 'Mulai dengan Tantangan Soal Harian (10 soal) atau tes diagnostik singkat untuk memetakan kemampuan awalmu.'
      : mistakeEntries.some((e) => e.isDueToday)
        ? `Prioritaskan mengulang ${mistakeEntries.filter((e) => e.isDueToday).length} soal jatuh tempo di Buku Kesalahan Saya, lalu selesaikan Tantangan Soal Harian.`
        : weakTopics.length > 0
          ? `Fokuskan 15–20 menit hari ini pada ${weakTopics[0].category}: ${weakTopics[0].subcategory} (${weakTopics[0].category === 'TKP' ? 'penguasaan' : 'akurasi'} ${weakTopics[0].accuracyPercent}%).`
          : 'Pertahankan momentum dengan 10 soal Tantangan Harian agar penguasaan tetap stabil di semua kategori.';

  const weeklyRecommendation =
    results.length === 0
      ? 'Target minggu ini: selesaikan minimal 1 Simulasi CAT Kilat dan 2 modul fondasi TWK/TIU.'
      : weakTopics.length > 0
        ? `Minggu ini, alokasikan 2 sesi untuk ${weakTopics[0].category} (${weakTopics[0].subcategory}) dan tutup dengan 1 simulasi CAT penuh.`
        : 'Tingkatkan tantangan ke soal SKD 2026–2027 tingkat Lanjutan/HOTS dan tinjau kecepatan jawab rata-ratamu.';

  return {
    weakTopics,
    strongTopics,
    repeatedMistakeCount,
    averageResponseSeconds,
    consistencyLabel,
    activeDaysLast7,
    recentScoreDelta,
    dailyRecommendation,
    weeklyRecommendation,
    readinessScorePercent,
    readinessLabel,
    readinessDisclaimer:
      'Indikator kesiapan merupakan estimasi edukasi internal dari riwayat latihan di LulusAja, bukan jaminan kelulusan seleksi CPNS resmi.',
  };
}

export type DiagnosticSize = 9 | 30 | 60;

export function getEligibleDiagnosticSizes(questions: Question[]): {
  size: DiagnosticSize;
  label: string;
  enabled: boolean;
  availableCount: number;
  requiredPerCategory: Record<ExamCategory, number>;
}[] {
  const published = questions.filter((q) => isPublishedQuestion(q));
  const pool = published.length > 0 ? published : questions;
  const counts: Record<ExamCategory, number> = {
    TWK: pool.filter((q) => q.category === 'TWK').length,
    TIU: pool.filter((q) => q.category === 'TIU').length,
    TKP: pool.filter((q) => q.category === 'TKP').length,
  };
  const specs: { size: DiagnosticSize; label: string; req: Record<ExamCategory, number> }[] = [
    { size: 9, label: 'Asesmen Cepat (9 Soal)', req: { TWK: 3, TIU: 3, TKP: 3 } },
    { size: 30, label: 'Asesmen Standar (30 Soal)', req: { TWK: 10, TIU: 10, TKP: 10 } },
    { size: 60, label: 'Asesmen Lengkap (60 Soal)', req: { TWK: 20, TIU: 20, TKP: 20 } },
  ];
  return specs.map((s) => ({
    size: s.size,
    label: s.label,
    availableCount: pool.length,
    requiredPerCategory: s.req,
    enabled:
      counts.TWK >= s.req.TWK && counts.TIU >= s.req.TIU && counts.TKP >= s.req.TKP,
  }));
}

/**
 * Selects balanced, topic-diverse diagnostic questions (never always taking the first N items).
 */
export function buildDiagnosticQuestions(
  questions: Question[],
  size: DiagnosticSize,
  seed: string = computeTodayDateKey()
): Question[] {
  const sizes = getEligibleDiagnosticSizes(questions);
  const spec = sizes.find((s) => s.size === size);
  if (!spec || !spec.enabled) return [];

  const published = questions.filter((q) => isPublishedQuestion(q));
  const pool = published.length > 0 ? published : questions;
  const chosen: Question[] = [];

  for (const cat of ['TWK', 'TIU', 'TKP'] as ExamCategory[]) {
    const needed = spec.requiredPerCategory[cat];
    const catItems = pool
      .filter((q) => q.category === cat)
      .sort(
        (a, b) =>
          deterministicHash(`${seed}::diag::${a.id}`) -
          deterministicHash(`${seed}::diag::${b.id}`)
      );

    // Round-robin across subcategories for balanced topic coverage
    const bySub = new Map<string, Question[]>();
    for (const q of catItems) {
      const list = bySub.get(q.subcategory) ?? [];
      list.push(q);
      bySub.set(q.subcategory, list);
    }
    const subKeys = Array.from(bySub.keys());
    let picked = 0;
    let round = 0;
    while (picked < needed && subKeys.length > 0) {
      let addedInRound = false;
      for (const sk of subKeys) {
        if (picked >= needed) break;
        const list = bySub.get(sk)!;
        if (round < list.length) {
          chosen.push(list[round]);
          picked += 1;
          addedInRound = true;
        }
      }
      if (!addedInRound) break;
      round += 1;
    }
  }
  return chosen;
}

export interface SmartLearningDay {
  day: number;
  dateKey: string;
  focusCategory: ExamCategory | 'SIMULASI' | 'EVALUASI';
  title: string;
  minutes: number;
  tasks: string[];
}

/**
 * Deterministic "LulusAja Smart Learning" scheduler (7/30/60/90 days or custom) — zero Gemini API calls.
 */
export function buildSmartLearningSchedule(params: {
  durationDays: number;
  dailyMinutes: number;
  startDate?: Date;
  weakCategory?: ExamCategory;
}): SmartLearningDay[] {
  const days = Math.max(7, Math.min(180, Math.round(params.durationDays)));
  const start = params.startDate ? new Date(params.startDate) : new Date();
  const baseOrder: ExamCategory[] = params.weakCategory
    ? [
        params.weakCategory,
        ...(['TWK', 'TIU', 'TKP'] as ExamCategory[]).filter((c) => c !== params.weakCategory),
      ]
    : ['TWK', 'TIU', 'TKP'];

  const schedule: SmartLearningDay[] = [];
  for (let d = 1; d <= days; d += 1) {
    const dt = new Date(start);
    dt.setDate(start.getDate() + (d - 1));
    const dateKey = computeTodayDateKey(dt);

    if (d % 7 === 0) {
      schedule.push({
        day: d,
        dateKey,
        focusCategory: 'SIMULASI',
        title: `Evaluasi Mingguan & Simulasi CAT (Hari ${d})`,
        minutes: Math.max(params.dailyMinutes, 30),
        tasks: [
          'Kerjakan 1 paket simulasi CAT terukur',
          'Tinjau skor TWK/TIU/TKP & pembobotan waktu',
          'Masukkan soal keliru ke Buku Kesalahan Saya',
        ],
      });
    } else if (d % 7 === 6) {
      schedule.push({
        day: d,
        dateKey,
        focusCategory: 'EVALUASI',
        title: `Tinjauan Buku Kesalahan & Pengulangan (Hari ${d})`,
        minutes: params.dailyMinutes,
        tasks: [
          'Ulangi seluruh soal jatuh tempo di Buku Kesalahan Saya',
          'Catat konsep atau rumus yang masih sering tertukar',
        ],
      });
    } else {
      const cat = baseOrder[(d - 1) % baseOrder.length];
      schedule.push({
        day: d,
        dateKey,
        focusCategory: cat,
        title: `Fokus ${cat}: Fondasi & Latihan Bertahap`,
        minutes: params.dailyMinutes,
        tasks: [
          `Pelajari 1 ringkasan materi ${cat}`,
          `Kerjakan minimal ${Math.max(5, Math.round(params.dailyMinutes / 3))} soal latihan ${cat}`,
          'Baca pembahasan untuk setiap opsi jawaban',
        ],
      });
    }
  }
  return schedule;
}

export interface PracticeBatchSelection {
  questionIds: string[];
  exhaustedPoolReset: boolean;
  remainingUnseenCount: number;
}

/**
 * Selects a balanced practice batch across subcategories/difficulties that guarantees:
 * 1) Unseen questions (not in completedHistoryIds) are always chosen first.
 * 2) When repeating after finishing a session, the newly generated batch NEVER repeats questions
 *    from lastCompletedBatchIds unless the total eligible pool itself is <= batchSize.
 * 3) If all eligible questions have been seen in the current cycle, resets cleanly around lastCompletedBatchIds.
 */
export function selectPracticeRoundBatch(params: {
  eligibleQuestions: Question[];
  batchSize: number | 'ALL';
  completedHistoryIds: string[];
  lastCompletedBatchIds: string[];
}): PracticeBatchSelection {
  const { eligibleQuestions, batchSize, completedHistoryIds, lastCompletedBatchIds } = params;
  if (eligibleQuestions.length === 0) {
    return { questionIds: [], exhaustedPoolReset: false, remainingUnseenCount: 0 };
  }

  if (batchSize === 'ALL') {
    return {
      questionIds: eligibleQuestions.map((q) => q.id),
      exhaustedPoolReset: false,
      remainingUnseenCount: 0,
    };
  }

  const targetCount = Math.max(1, Math.min(batchSize, eligibleQuestions.length));
  const completedSet = new Set(completedHistoryIds);
  const lastBatchSet = new Set(lastCompletedBatchIds);

  const pickBalanced = (candidates: Question[], limit: number): Question[] => {
    if (candidates.length <= limit) return [...candidates];
    const buckets = new Map<string, Question[]>();
    for (const q of candidates) {
      const key = `${q.category}::${q.subcategory}`;
      const list = buckets.get(key) || [];
      list.push(q);
      buckets.set(key, list);
    }
    const keys = Array.from(buckets.keys());
    const chosen: Question[] = [];
    const chosenIds = new Set<string>();
    let roundIdx = 0;
    while (chosen.length < limit) {
      let progressed = false;
      for (const k of keys) {
        if (chosen.length >= limit) break;
        const arr = buckets.get(k)!;
        if (roundIdx < arr.length) {
          const item = arr[roundIdx];
          if (!chosenIds.has(item.id)) {
            chosen.push(item);
            chosenIds.add(item.id);
          }
          progressed = true;
        }
      }
      if (!progressed) break;
      roundIdx += 1;
    }
    return chosen;
  };

  // Strict priority 1: unseen in current history AND not in just-completed batch
  const strictUnseen = eligibleQuestions.filter(
    (q) => !completedSet.has(q.id) && !lastBatchSet.has(q.id)
  );

  if (strictUnseen.length >= targetCount) {
    const picked = pickBalanced(strictUnseen, targetCount);
    const totalUnseenNow = eligibleQuestions.filter((q) => !completedSet.has(q.id)).length;
    return {
      questionIds: picked.map((q) => q.id),
      exhaustedPoolReset: false,
      remainingUnseenCount: Math.max(0, totalUnseenNow - picked.length),
    };
  }

  // Priority 2: take any remaining unseen questions, then wrap cycle cleanly excluding lastCompletedBatchIds
  const pickedList: Question[] = [...strictUnseen];
  const pickedIds = new Set(pickedList.map((q) => q.id));

  const fallbackPoolDifferentFromLast = eligibleQuestions.filter(
    (q) => !pickedIds.has(q.id) && !lastBatchSet.has(q.id)
  );
  const need = targetCount - pickedList.length;
  if (need > 0 && fallbackPoolDifferentFromLast.length > 0) {
    const fill = pickBalanced(fallbackPoolDifferentFromLast, need);
    for (const q of fill) {
      pickedList.push(q);
      pickedIds.add(q.id);
    }
  }

  // Priority 3: only if eligibleQuestions.length < targetCount + lastCompletedBatchIds (very narrow filter),
  // top up from remaining candidates so batchSize is still met without duplicate IDs
  const finalNeed = targetCount - pickedList.length;
  if (finalNeed > 0) {
    const tail = eligibleQuestions.filter((q) => !pickedIds.has(q.id));
    for (const q of pickBalanced(tail, finalNeed)) {
      pickedList.push(q);
      pickedIds.add(q.id);
    }
  }

  const exhaustedReset = strictUnseen.length < targetCount;
  const remainingAfterReset = exhaustedReset
    ? Math.max(0, eligibleQuestions.length - pickedList.length)
    : Math.max(0, strictUnseen.length - pickedList.length);

  return {
    questionIds: pickedList.map((q) => q.id),
    exhaustedPoolReset: exhaustedReset,
    remainingUnseenCount: remainingAfterReset,
  };
}

