import type {
  AchievementBadge,
  DifficultyLevel,
  ExamCategory,
  ExamResultSummary,
  PracticeAttempt,
} from '../types';

export type MasteryLabel = 'Belum Dinilai' | 'Pemula' | 'Berkembang' | 'Mahir';

export interface MasteryStat {
  category: ExamCategory;
  attempted: number;
  correct: number;
  earnedScore: number;
  maxScore: number;
  metricLabel: 'Akurasi' | 'Penguasaan Skor';
  accuracyPercent: number;
  masteryLabel: MasteryLabel;
  recommendedDifficulty: DifficultyLevel;
}

export function getMasteryLabel(attempted: number, accuracyPercent: number): MasteryLabel {
  if (attempted <= 0) return 'Belum Dinilai';
  if (accuracyPercent >= 80 && attempted >= 5) return 'Mahir';
  if (accuracyPercent >= 55) return 'Berkembang';
  return 'Pemula';
}

export interface AdaptiveRecommendation {
  title: string;
  category: ExamCategory;
  subcategory: string;
  reason: string;
  actionType: 'practice' | 'material' | 'mistakes';
  priority: 'Tinggi' | 'Sedang' | 'Rutin';
}

export function recommendDifficulty(accuracyPercent: number, sampleCount: number): DifficultyLevel {
  if (sampleCount < 3) return 'Pemula';
  if (accuracyPercent >= 85) return 'Mahir';
  if (accuracyPercent >= 70) return 'Lanjutan';
  if (accuracyPercent >= 50) return 'Menengah';
  return 'Pemula';
}

export function computeMasteryStats(
  attempts: PracticeAttempt[],
  results: ExamResultSummary[]
): MasteryStat[] {
  const buckets: Record<
    ExamCategory,
    { attempted: number; correct: number; earnedScore: number; maxScore: number }
  > = {
    TWK: { attempted: 0, correct: 0, earnedScore: 0, maxScore: 0 },
    TIU: { attempted: 0, correct: 0, earnedScore: 0, maxScore: 0 },
    TKP: { attempted: 0, correct: 0, earnedScore: 0, maxScore: 0 },
  };

  for (const a of attempts) {
    const b = buckets[a.category];
    b.attempted += 1;
    b.earnedScore += Math.max(0, a.earnedScore);
    b.maxScore += Math.max(1, a.maxScore || 5);
    if (a.category === 'TKP' ? a.earnedScore >= 5 : a.isCorrect) b.correct += 1;
  }

  for (const r of results) {
    for (const q of r.reviewedQuestions) {
      if (q.isUnanswered) continue;
      const b = buckets[q.category];
      b.attempted += 1;
      b.earnedScore += Math.max(0, q.earnedScore);
      b.maxScore += Math.max(1, q.maxQuestionScore || 5);
      if (q.category === 'TKP' ? q.earnedScore >= 5 : q.isCorrect) b.correct += 1;
    }
  }

  return (['TWK', 'TIU', 'TKP'] as ExamCategory[]).map((category) => {
    const b = buckets[category];
    // TWK & TIU: accuracy = correct / attempted * 100
    // TKP: mastery = total earned points / maximum possible points * 100 (never conflate 4 and 5)
    const accuracyPercent =
      b.attempted > 0
        ? category === 'TKP'
          ? Math.round((b.earnedScore / Math.max(1, b.maxScore)) * 100)
          : Math.round((b.correct / b.attempted) * 100)
        : 0;
    return {
      category,
      attempted: b.attempted,
      correct: b.correct,
      earnedScore: b.earnedScore,
      maxScore: b.maxScore,
      metricLabel: category === 'TKP' ? 'Penguasaan Skor' : 'Akurasi',
      accuracyPercent,
      masteryLabel: getMasteryLabel(b.attempted, accuracyPercent),
      recommendedDifficulty: recommendDifficulty(accuracyPercent, b.attempted),
    };
  });
}

export function generateAdaptiveRecommendations(
  attempts: PracticeAttempt[],
  results: ExamResultSummary[],
  mistakeIds: string[]
): AdaptiveRecommendation[] {
  const recs: AdaptiveRecommendation[] = [];

  if (mistakeIds.length > 0) {
    recs.push({
      title: 'Tinjau Buku Kesalahan Saya',
      category: 'TIU',
      subcategory: 'Pengulangan Berjarak',
      reason: `Ada ${mistakeIds.length} soal keliru atau skor TKP rendah yang siap diulang hari ini.`,
      actionType: 'mistakes',
      priority: 'Tinggi',
    });
  }

  const topicStats = new Map<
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
    const entry = topicStats.get(key) ?? {
      category: a.category,
      subcategory: a.subcategory,
      total: 0,
      correct: 0,
      earnedScore: 0,
      maxScore: 0,
    };
    entry.total += 1;
    entry.earnedScore += Math.max(0, a.earnedScore);
    entry.maxScore += Math.max(1, a.maxScore || 5);
    if (a.category === 'TKP' ? a.earnedScore >= 5 : a.isCorrect) entry.correct += 1;
    topicStats.set(key, entry);
  }
  for (const r of results) {
    for (const q of r.reviewedQuestions) {
      if (q.isUnanswered) continue;
      const key = `${q.category}::${q.subcategory}`;
      const entry = topicStats.get(key) ?? {
        category: q.category,
        subcategory: q.subcategory,
        total: 0,
        correct: 0,
        earnedScore: 0,
        maxScore: 0,
      };
      entry.total += 1;
      entry.earnedScore += Math.max(0, q.earnedScore);
      entry.maxScore += Math.max(1, q.maxQuestionScore || 5);
      if (q.category === 'TKP' ? q.earnedScore >= 5 : q.isCorrect) entry.correct += 1;
      topicStats.set(key, entry);
    }
  }

  const weakest = Array.from(topicStats.values())
    .map((t) => ({
      ...t,
      pct:
        t.category === 'TKP'
          ? Math.round((t.earnedScore / Math.max(1, t.maxScore)) * 100)
          : Math.round((t.correct / Math.max(1, t.total)) * 100),
    }))
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 2);

  for (const w of weakest) {
    const label = w.category === 'TKP' ? 'Penguasaan skor TKP' : 'Akurasi';
    recs.push({
      title: `Perkuat ${w.category}: ${w.subcategory}`,
      category: w.category,
      subcategory: w.subcategory,
      reason: `${label} tercatat ${w.pct}% dari ${w.total} percobaan. Disarankan latihan fokus bertahap.`,
      actionType: 'practice',
      priority: w.pct < 60 ? 'Tinggi' : 'Sedang',
    });
  }

  if (recs.length === 0) {
    recs.push(
      {
        title: 'Mulai Fondasi TWK: Pancasila & UUD 1945',
        category: 'TWK',
        subcategory: 'Pancasila',
        reason: 'Belum ada riwayat latihan. Mulai dari modul dasar untuk memetakan kemampuan awal.',
        actionType: 'material',
        priority: 'Rutin',
      },
      {
        title: 'Latihan Hitung Cepat TIU',
        category: 'TIU',
        subcategory: 'Persentase',
        reason: 'Latih ketelitian numerik dengan umpan balik langsung dan cara cepat.',
        actionType: 'practice',
        priority: 'Rutin',
      }
    );
  }

  return recs.slice(0, 4);
}

// Simple spaced-repetition next review day offset
export function computeNextSpacedReviewDays(consecutiveCorrect: number): number {
  if (consecutiveCorrect <= 0) return 1;
  if (consecutiveCorrect === 1) return 2;
  if (consecutiveCorrect === 2) return 4;
  if (consecutiveCorrect === 3) return 7;
  return 14;
}

export function computeUserLevel(xp: number): {
  level: number;
  title: string;
  currentXpInLevel: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  const safeXp = Math.max(0, xp);
  const level = Math.floor(safeXp / 200) + 1;
  const currentXpInLevel = safeXp % 200;
  const titles = [
    'Calon Pejuang ASN',
    'Pembelajar Konsisten',
    'Analis Strategis',
    'Siap SKD',
    'Kandidat Unggul',
  ];
  const title = titles[Math.min(titles.length - 1, Math.floor((level - 1) / 2))];
  return {
    level,
    title,
    currentXpInLevel,
    nextLevelXp: 200,
    progressPercent: Math.round((currentXpInLevel / 200) * 100),
  };
}

export function evaluateAchievements(params: {
  totalAnswered: number;
  twkCorrect: number;
  tiuCorrect: number;
  tkpHighScoreCount: number;
  streakDays: number;
  examCount: number;
  bestImprovement: number;
}): AchievementBadge[] {
  return [
    {
      id: 'first-sim',
      title: 'Simulasi Pertama',
      description: 'Menyelesaikan minimal satu simulasi CAT lengkap.',
      requirementLabel: '1 simulasi selesai',
      unlocked: params.examCount >= 1,
    },
    {
      id: 'pejuang-twk',
      title: 'Pejuang TWK',
      description: 'Menjawab benar minimal 5 soal TWK.',
      requirementLabel: '5 benar TWK',
      unlocked: params.twkCorrect >= 5,
    },
    {
      id: 'master-tiu',
      title: 'Master TIU',
      description: 'Menjawab benar minimal 5 soal TIU.',
      requirementLabel: '5 benar TIU',
      unlocked: params.tiuCorrect >= 5,
    },
    {
      id: 'ahli-tkp',
      title: 'Ahli TKP',
      description: 'Meraih skor 4–5 pada minimal 5 soal TKP.',
      requirementLabel: '5 skor tinggi TKP',
      unlocked: params.tkpHighScoreCount >= 5,
    },
    {
      id: 'streak-7',
      title: 'Belajar 7 Hari Berturut-turut',
      description: 'Menjaga konsistensi belajar selama 7 hari.',
      requirementLabel: 'Streak 7 hari',
      unlocked: params.streakDays >= 7,
    },
    {
      id: 'hundred-q',
      title: '100 Soal Diselesaikan',
      description: 'Menyelesaikan total 100 soal latihan atau simulasi.',
      requirementLabel: '100 soal dijawab',
      unlocked: params.totalAnswered >= 100,
    },
    {
      id: 'best-growth',
      title: 'Peningkatan Nilai Terbaik',
      description: 'Meningkatkan skor simulasi dibanding percobaan sebelumnya.',
      requirementLabel: 'Skor naik pada simulasi baru',
      unlocked: params.bestImprovement > 0,
    },
  ];
}
