/**
 * LulusAja V5 — Smart Learning (Belajar dari Nol), Study Calendar,
 * Student Ability Map & Advanced Performance Analytics.
 * 100% deterministic TypeScript logic — zero Gemini API calls required.
 */

import type {
  AppView,
  ExamCategory,
  ExamResultSummary,
  PracticeAttempt,
  Question,
} from '../types';

export type SmartLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type TargetPlanDuration = 7 | 30 | 60 | 90 | 'custom';

export interface SmartLearningConfig {
  level: SmartLevel;
  durationChoice: TargetPlanDuration;
  customTargetDate?: string; // YYYY-MM-DD
  dailyMinutes: number; // 15..180
  startDate: string; // YYYY-MM-DD
}

export interface StudyActivityItem {
  id: string;
  dateKey: string; // YYYY-MM-DD
  dayNumber: number;
  title: string;
  category: ExamCategory | 'CAMPURAN' | 'EVALUASI';
  activityType: 'materi' | 'latihan' | 'flashcard' | 'review' | 'game' | 'tryout';
  durationMinutes: number;
  targetView: AppView;
  completed: boolean;
  completedAt?: string;
}

export interface SmartJourneyStep {
  stepNumber: number;
  id: string;
  title: string;
  description: string;
  durationHint: string;
  targetView: AppView;
  actionLabel: string;
  completed: boolean;
}

export const SMART_JOURNEY_TEMPLATE: Omit<SmartJourneyStep, 'completed'>[] = [
  {
    stepNumber: 1,
    id: 'step-orientasi',
    title: 'Kenali Format & Regulasi SKD',
    description: 'Pahami struktur TWK, TIU, TKP serta acuan regulasi resmi terbaru.',
    durationHint: '10 mnt',
    targetView: 'cpns-info',
    actionLabel: 'Baca Info Resmi',
  },
  {
    stepNumber: 2,
    id: 'step-diagnostik',
    title: 'Pemetaan Awal Kemampuan',
    description: 'Kerjakan 10 soal seimbang untuk melihat titik awal tanpa tekanan.',
    durationHint: '15 mnt',
    targetView: 'daily-challenge',
    actionLabel: 'Mulai Pemetaan',
  },
  {
    stepNumber: 3,
    id: 'step-twk-dasar',
    title: 'Fondasi TWK: Pancasila & UUD 1945',
    description: 'Kuasai konsep inti pilar negara dan implementasi nilai kebangsaan.',
    durationHint: '25 mnt',
    targetView: 'materials',
    actionLabel: 'Buka Materi',
  },
  {
    stepNumber: 4,
    id: 'step-tiu-dasar',
    title: 'Fondasi TIU: Berhitung & Deret',
    description: 'Pelajari pola angka, pecahan, persentase, dan perbandingan cepat.',
    durationHint: '30 mnt',
    targetView: 'materials',
    actionLabel: 'Buka Materi',
  },
  {
    stepNumber: 5,
    id: 'step-tkp-dasar',
    title: 'Strategi TKP: Orientasi Skor 5',
    description: 'Latih kepekaan pelayanan publik, jejaring kerja, dan profesionalisme.',
    durationHint: '20 mnt',
    targetView: 'materials',
    actionLabel: 'Buka Materi',
  },
  {
    stepNumber: 6,
    id: 'step-flashcard',
    title: 'Penguatan Memori via Flashcard Pintar',
    description: 'Ulangi rumus cepat TIU, pasal kunci, dan prinsip TKP dengan jeda teratur.',
    durationHint: '15 mnt',
    targetView: 'flashcards',
    actionLabel: 'Buka Flashcard',
  },
  {
    stepNumber: 7,
    id: 'step-latihan-terarah',
    title: 'Latihan Soal Terarah Bertahap',
    description: 'Kerjakan soal dari level Pemula hingga Menengah dengan pembahasan tersimpan.',
    durationHint: '30 mnt',
    targetView: 'practice',
    actionLabel: 'Mulai Latihan',
  },
  {
    stepNumber: 8,
    id: 'step-game-kecepatan',
    title: 'Latih Kecepatan dengan Game Edukasi',
    description: 'Asah refleks berhitung cepat, deret angka, dan kuis kebangsaan.',
    durationHint: '10 mnt',
    targetView: 'games',
    actionLabel: 'Mainkan Game',
  },
  {
    stepNumber: 9,
    id: 'step-buku-kesalahan',
    title: 'Evaluasi Buku Kesalahan Saya',
    description: 'Tuntaskan soal yang pernah keliru agar tidak mengulang pola kesalahan.',
    durationHint: '20 mnt',
    targetView: 'mistakes',
    actionLabel: 'Tinjau Kesalahan',
  },
  {
    stepNumber: 10,
    id: 'step-simulasi-cat',
    title: 'Simulasi CAT Berwaktu',
    description: 'Biasakan manajemen waktu nyata dan navigasi soal layaknya ujian CAT.',
    durationHint: '30 mnt',
    targetView: 'cat',
    actionLabel: 'Mulai Simulasi',
  },
  {
    stepNumber: 11,
    id: 'step-evaluasi-tryout',
    title: 'Evaluasi Akhir & Tryout Nasional',
    description: 'Analisis tren skor, perbaiki topik lemah, dan siapkan ritme menuju hari H.',
    durationHint: '45 mnt',
    targetView: 'tryouts',
    actionLabel: 'Lihat Tryout',
  },
];

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + days);
  return formatDateKey(dt);
}

export function resolvePlanTotalDays(config: SmartLearningConfig): number {
  if (config.durationChoice === 'custom' && config.customTargetDate) {
    const [sy, sm, sd] = config.startDate.split('-').map(Number);
    const [ey, em, ed] = config.customTargetDate.split('-').map(Number);
    const start = new Date(sy, (sm || 1) - 1, sd || 1).getTime();
    const end = new Date(ey, (em || 1) - 1, ed || 1).getTime();
    const diff = Math.round((end - start) / (24 * 60 * 60 * 1000)) + 1;
    return Math.max(3, Math.min(180, diff));
  }
  return typeof config.durationChoice === 'number' ? config.durationChoice : 30;
}

export function generateDeterministicStudySchedule(
  config: SmartLearningConfig,
  weakCategory?: ExamCategory
): StudyActivityItem[] {
  const totalDays = resolvePlanTotalDays(config);
  const dailyMin = Math.max(15, Math.min(180, Math.round(config.dailyMinutes || 30)));
  const focusOrder: ExamCategory[] = weakCategory
    ? [weakCategory, ...(['TWK', 'TIU', 'TKP'] as ExamCategory[]).filter((c) => c !== weakCategory)]
    : ['TWK', 'TIU', 'TKP'];

  const activities: StudyActivityItem[] = [];
  const levelPrefix =
    config.level === 'Beginner' ? 'Dasar' : config.level === 'Intermediate' ? 'Penguatan' : 'HOTS';

  for (let i = 0; i < totalDays; i += 1) {
    const dateKey = addDaysToDateKey(config.startDate, i);
    const dayNumber = i + 1;
    const isWeeklyEval = dayNumber % 7 === 0 || dayNumber === totalDays;
    const cat = focusOrder[i % focusOrder.length];

    if (isWeeklyEval) {
      activities.push({
        id: `act-${dayNumber}-eval`,
        dateKey,
        dayNumber,
        title: dayNumber === totalDays ? 'Simulasi Evaluasi Akhir SKD' : `Evaluasi Mingguan #${Math.ceil(dayNumber / 7)}`,
        category: 'EVALUASI',
        activityType: 'tryout',
        durationMinutes: dailyMin,
        targetView: dayNumber === totalDays ? 'tryouts' : 'cat',
        completed: false,
      });
      continue;
    }

    const primaryMin = Math.round(dailyMin * 0.6);
    const secondaryMin = Math.max(5, dailyMin - primaryMin);
    const slot = i % 3;

    activities.push({
      id: `act-${dayNumber}-a`,
      dateKey,
      dayNumber,
      title:
        slot === 0
          ? `Materi ${levelPrefix} ${cat}`
          : slot === 1
            ? `Latihan Soal ${levelPrefix} ${cat}`
            : `Tinjau Konsep & Soal Sulit ${cat}`,
      category: cat,
      activityType: slot === 0 ? 'materi' : slot === 1 ? 'latihan' : 'review',
      durationMinutes: primaryMin,
      targetView: slot === 0 ? 'materials' : slot === 1 ? 'practice' : 'mistakes',
      completed: false,
    });

    activities.push({
      id: `act-${dayNumber}-b`,
      dateKey,
      dayNumber,
      title: i % 2 === 0 ? `Flashcard Pintar ${cat}` : 'Latihan Cepat (Game Edukasi)',
      category: cat,
      activityType: i % 2 === 0 ? 'flashcard' : 'game',
      durationMinutes: secondaryMin,
      targetView: i % 2 === 0 ? 'flashcards' : 'games',
      completed: false,
    });
  }

  return activities;
}

/**
 * Reschedules missed (incomplete past-date) activities starting from today,
 * keeping all completed activities and progress completely intact.
 */
export function rescheduleMissedActivities(
  activities: StudyActivityItem[],
  todayKey: string
): { updated: StudyActivityItem[]; movedCount: number } {
  const missed = activities.filter((a) => !a.completed && a.dateKey < todayKey);
  if (missed.length === 0) {
    return { updated: activities, movedCount: 0 };
  }

  const kept = activities.filter((a) => a.completed || a.dateKey >= todayKey);
  const perDayCount = new Map<string, number>();
  for (const item of kept) {
    perDayCount.set(item.dateKey, (perDayCount.get(item.dateKey) || 0) + 1);
  }

  let cursorOffset = 0;
  const rescheduled: StudyActivityItem[] = [];
  for (const m of missed) {
    let candidateDate = addDaysToDateKey(todayKey, cursorOffset);
    while ((perDayCount.get(candidateDate) || 0) >= 3) {
      cursorOffset += 1;
      candidateDate = addDaysToDateKey(todayKey, cursorOffset);
    }
    perDayCount.set(candidateDate, (perDayCount.get(candidateDate) || 0) + 1);
    rescheduled.push({
      ...m,
      dateKey: candidateDate,
    });
  }

  const combined = [...kept, ...rescheduled].sort((a, b) =>
    a.dateKey === b.dateKey ? a.id.localeCompare(b.id) : a.dateKey.localeCompare(b.dateKey)
  );
  return { updated: combined, movedCount: missed.length };
}

export function computeSmartJourneyProgress(params: {
  completedStepIds: string[];
  attemptsCount: number;
  resultsCount: number;
  completedModulesCount: number;
  flashcardsReviewedCount?: number;
  gamesPlayedCount?: number;
}): SmartJourneyStep[] {
  const doneSet = new Set(params.completedStepIds);
  if (params.attemptsCount >= 10) doneSet.add('step-diagnostik');
  if (params.completedModulesCount >= 1) doneSet.add('step-twk-dasar');
  if (params.completedModulesCount >= 2) doneSet.add('step-tiu-dasar');
  if (params.completedModulesCount >= 3) doneSet.add('step-tkp-dasar');
  if ((params.flashcardsReviewedCount || 0) >= 5) doneSet.add('step-flashcard');
  if (params.attemptsCount >= 20) doneSet.add('step-latihan-terarah');
  if ((params.gamesPlayedCount || 0) >= 1) doneSet.add('step-game-kecepatan');
  if (params.resultsCount >= 1) doneSet.add('step-simulasi-cat');

  return SMART_JOURNEY_TEMPLATE.map((s) => ({
    ...s,
    completed: doneSet.has(s.id),
  }));
}

// --- Student Ability Map ---

export type AbilityStatus = 'Dikuasai' | 'Berkembang' | 'Perlu Penguatan' | 'Belum Dinilai';

export interface SubcategoryAbilityEntry {
  category: ExamCategory;
  subcategory: string;
  attempts: number;
  correct: number;
  accuracyPercent: number | null;
  status: AbilityStatus;
  recommendation: string;
}

export function buildStudentAbilityMap(
  questions: Question[],
  attempts: PracticeAttempt[],
  results: ExamResultSummary[]
): SubcategoryAbilityEntry[] {
  const stats = new Map<string, { category: ExamCategory; subcategory: string; attempts: number; correct: number }>();

  // Seed all known subcategories from bank so unassessed topics are honestly shown
  for (const q of questions) {
    const key = `${q.category}::${q.subcategory}`;
    if (!stats.has(key)) {
      stats.set(key, { category: q.category, subcategory: q.subcategory, attempts: 0, correct: 0 });
    }
  }

  for (const a of attempts) {
    const key = `${a.category}::${a.subcategory}`;
    const entry = stats.get(key) || { category: a.category, subcategory: a.subcategory, attempts: 0, correct: 0 };
    entry.attempts += 1;
    if (a.isCorrect) entry.correct += 1;
    stats.set(key, entry);
  }

  for (const r of results) {
    for (const q of r.reviewedQuestions) {
      if (q.isUnanswered) continue;
      const key = `${q.category}::${q.subcategory}`;
      const entry = stats.get(key) || { category: q.category, subcategory: q.subcategory, attempts: 0, correct: 0 };
      entry.attempts += 1;
      if (q.isCorrect) entry.correct += 1;
      stats.set(key, entry);
    }
  }

  const rows: SubcategoryAbilityEntry[] = Array.from(stats.values()).map((s) => {
    if (s.attempts === 0) {
      return {
        ...s,
        accuracyPercent: null,
        status: 'Belum Dinilai',
        recommendation: 'Kerjakan minimal 3 soal pada topik ini untuk memetakan penguasaan.',
      };
    }
    const accuracy = Math.round((s.correct / s.attempts) * 100);
    if (s.attempts < 3) {
      return {
        ...s,
        accuracyPercent: accuracy,
        status: 'Berkembang',
        recommendation: 'Data masih terbatas (< 3 soal). Tambahkan latihan agar analisis lebih akurat.',
      };
    }
    if (accuracy >= 80) {
      return {
        ...s,
        accuracyPercent: accuracy,
        status: 'Dikuasai',
        recommendation: 'Pertahankan dengan latihan singkat berkala dan soal tingkat HOTS.',
      };
    }
    if (accuracy >= 55) {
      return {
        ...s,
        accuracyPercent: accuracy,
        status: 'Berkembang',
        recommendation: 'Perkuat dengan flashcard dan evaluasi pembahasan soal yang masih keliru.',
      };
    }
    return {
      ...s,
      accuracyPercent: accuracy,
      status: 'Perlu Penguatan',
      recommendation: 'Ulangi materi dasar topik ini lalu kerjakan latihan bertahap level Pemula.',
    };
  });

  const order: Record<AbilityStatus, number> = {
    'Perlu Penguatan': 0,
    Berkembang: 1,
    'Belum Dinilai': 2,
    Dikuasai: 3,
  };
  return rows.sort((a, b) => order[a.status] - order[b.status] || a.category.localeCompare(b.category));
}

// --- Advanced Performance Analytics ---

export interface PerformanceTrendPoint {
  label: string;
  attempts: number;
  accuracyPercent: number;
}

export interface AdvancedAnalyticsReport {
  hasEnoughData: boolean;
  totalAttempts: number;
  avgAnswerSeconds: number | null;
  slowQuestions: { questionId: string; subcategory: string; category: ExamCategory; timeSpentSeconds: number }[];
  difficultyBreakdown: { difficulty: string; attempts: number; accuracyPercent: number | null }[];
  dailyTrend: PerformanceTrendPoint[];
  examScoreTrend: { label: string; totalScore: number; maxScore: number }[];
  frequentlyIncorrectConcepts: { category: ExamCategory; subcategory: string; wrongCount: number }[];
  consistencyDaysLast14: number;
  timeManagementAdvice: string;
}

export function buildAdvancedAnalyticsReport(
  attempts: PracticeAttempt[],
  results: ExamResultSummary[]
): AdvancedAnalyticsReport {
  const totalExamAnswered = results.reduce(
    (sum, r) => sum + r.reviewedQuestions.filter((q) => !q.isUnanswered).length,
    0
  );
  const totalAttempts = attempts.length + totalExamAnswered;
  const hasEnoughData = totalAttempts >= 5;

  // Avg time & slow question detection from CAT reviewed questions
  const timedQuestions = results.flatMap((r) =>
    r.reviewedQuestions.filter((q) => !q.isUnanswered && q.timeSpentSeconds > 0)
  );
  const avgAnswerSeconds =
    timedQuestions.length > 0
      ? Math.round(timedQuestions.reduce((s, q) => s + q.timeSpentSeconds, 0) / timedQuestions.length)
      : null;

  const slowQuestions = [...timedQuestions]
    .filter((q) => q.timeSpentSeconds >= 75)
    .sort((a, b) => b.timeSpentSeconds - a.timeSpentSeconds)
    .slice(0, 5)
    .map((q) => ({
      questionId: q.questionId,
      subcategory: q.subcategory,
      category: q.category,
      timeSpentSeconds: Math.round(q.timeSpentSeconds),
    }));

  // Difficulty breakdown
  const diffLevels = ['Pemula', 'Menengah', 'Lanjutan', 'Mahir'];
  const difficultyBreakdown = diffLevels.map((diff) => {
    const matchedAttempts = attempts.filter((a) => a.difficulty === diff);
    const matchedExam = results.flatMap((r) =>
      r.reviewedQuestions.filter((q) => !q.isUnanswered && q.difficulty === diff)
    );
    const count = matchedAttempts.length + matchedExam.length;
    const correct =
      matchedAttempts.filter((a) => a.isCorrect).length + matchedExam.filter((q) => q.isCorrect).length;
    return {
      difficulty: diff,
      attempts: count,
      accuracyPercent: count > 0 ? Math.round((correct / count) * 100) : null,
    };
  });

  // 7-day trend
  const today = new Date();
  const dailyTrend: PerformanceTrendPoint[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const dk = formatDateKey(dt);
    const dayAttempts = attempts.filter((a) => a.attemptedAt.slice(0, 10) === dk);
    const dayCorrect = dayAttempts.filter((a) => a.isCorrect).length;
    dailyTrend.push({
      label: dk.slice(5),
      attempts: dayAttempts.length,
      accuracyPercent: dayAttempts.length > 0 ? Math.round((dayCorrect / dayAttempts.length) * 100) : 0,
    });
  }

  // Exam score trend
  const examScoreTrend = [...results]
    .slice(0, 8)
    .reverse()
    .map((r, idx) => ({
      label: `#${idx + 1} ${r.completedAt.slice(5, 10)}`,
      totalScore: r.totalScore,
      maxScore: r.maxScore,
    }));

  // Frequently incorrect concepts
  const wrongMap = new Map<string, { category: ExamCategory; subcategory: string; wrongCount: number }>();
  for (const a of attempts) {
    if (!a.isCorrect) {
      const k = `${a.category}::${a.subcategory}`;
      const cur = wrongMap.get(k) || { category: a.category, subcategory: a.subcategory, wrongCount: 0 };
      cur.wrongCount += 1;
      wrongMap.set(k, cur);
    }
  }
  for (const r of results) {
    for (const q of r.reviewedQuestions) {
      if (!q.isUnanswered && (!q.isCorrect || q.isLowTkp)) {
        const k = `${q.category}::${q.subcategory}`;
        const cur = wrongMap.get(k) || { category: q.category, subcategory: q.subcategory, wrongCount: 0 };
        cur.wrongCount += 1;
        wrongMap.set(k, cur);
      }
    }
  }
  const frequentlyIncorrectConcepts = Array.from(wrongMap.values())
    .sort((a, b) => b.wrongCount - a.wrongCount)
    .slice(0, 6);

  // Active days in last 14 days
  const activeDates = new Set<string>();
  const cutoff = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 13).getTime();
  for (const a of attempts) {
    if (new Date(a.attemptedAt).getTime() >= cutoff) activeDates.add(a.attemptedAt.slice(0, 10));
  }
  for (const r of results) {
    if (new Date(r.completedAt).getTime() >= cutoff) activeDates.add(r.completedAt.slice(0, 10));
  }

  let timeManagementAdvice =
    'Kerjakan minimal satu simulasi CAT berwaktu untuk mendapatkan saran manajemen waktu berdasarkan data nyata.';
  if (avgAnswerSeconds !== null) {
    if (avgAnswerSeconds > 65) {
      timeManagementAdvice = `Rata-rata waktu jawab Anda ${avgAnswerSeconds} detik/soal (ideal SKD ~54 detik/soal untuk 110 soal dalam 100 menit). Tandai ragu-ragu pada soal hitung panjang dan selesaikan TWK/TKP terlebih dahulu.`;
    } else if (avgAnswerSeconds < 25) {
      timeManagementAdvice = `Rata-rata waktu jawab Anda sangat cepat (${avgAnswerSeconds} detik/soal). Pastikan membaca seluruh pilihan TKP dan pengecualian kalimat pada TWK dengan teliti.`;
    } else {
      timeManagementAdvice = `Kecepatan jawab Anda (${avgAnswerSeconds} detik/soal) berada di ritme ideal simulasi SKD. Pertahankan fokus dan sisakan 5–10 menit terakhir untuk memeriksa soal bertanda ragu.`;
    }
  }

  return {
    hasEnoughData,
    totalAttempts,
    avgAnswerSeconds,
    slowQuestions,
    difficultyBreakdown,
    dailyTrend,
    examScoreTrend,
    frequentlyIncorrectConcepts,
    consistencyDaysLast14: activeDates.size,
    timeManagementAdvice,
  };
}
