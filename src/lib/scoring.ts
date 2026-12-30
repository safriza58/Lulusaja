import type {
  CategoryResultSummary,
  ExamAnswerRecord,
  ExamCategory,
  ExamResultSummary,
  ExamScoringConfig,
  LeaderboardEntry,
  Question,
  ReviewedQuestionResult,
  TopicPerformance,
} from '../types';

export const DEFAULT_2024_SKD_CONFIG: ExamScoringConfig = {
  id: 'skd-2024-umum',
  year: 2024,
  label: 'Referensi Historis SKD 2024 (Umum)',
  description:
    'Mengacu pada konfigurasi historis penilaian SKD 2024 sebagai referensi latihan awal. Dapat disesuaikan oleh administrator tanpa mengubah kode aplikasi.',
  isHistoricalReference: true,
  applicantCategory: 'Umum',
  durationMinutes: 100,
  categories: {
    TWK: {
      questionCount: 30,
      correctPoints: 5,
      wrongPoints: 0,
      unansweredPoints: 0,
      maxScore: 150,
      passingThreshold: 65,
      useOptionScoreMap: false,
    },
    TIU: {
      questionCount: 35,
      correctPoints: 5,
      wrongPoints: 0,
      unansweredPoints: 0,
      maxScore: 175,
      passingThreshold: 80,
      useOptionScoreMap: false,
    },
    TKP: {
      questionCount: 45,
      correctPoints: 5,
      wrongPoints: 0,
      unansweredPoints: 0,
      maxScore: 225,
      passingThreshold: 166,
      useOptionScoreMap: true,
    },
  },
  updatedAt: '2026-01-01T00:00:00.000Z',
  updatedBy: 'Sistem Referensi Awal',
};

export const SIMULATION_DISCLAIMER =
  'Memenuhi ambang batas pada simulasi ini tidak menjamin kelulusan seleksi CPNS resmi. Konfigurasi nilai mengacu pada referensi historis dan bukan pernyataan regulasi resmi terbaru kecuali telah diverifikasi.';

export function calculateQuestionScore(
  question: Question,
  selectedKey: string | null,
  config: ExamScoringConfig
): number {
  const catConfig = config.categories[question.category];
  if (!selectedKey) {
    return catConfig.unansweredPoints;
  }

  if (question.category === 'TKP' || catConfig.useOptionScoreMap) {
    const matched = question.options.find((opt) => opt.key === selectedKey);
    return matched ? matched.score : catConfig.unansweredPoints;
  }

  if (question.correctKey && selectedKey === question.correctKey) {
    return catConfig.correctPoints;
  }
  return catConfig.wrongPoints;
}

export function getProportionalThreshold(
  category: ExamCategory,
  questionCountInSession: number,
  config: ExamScoringConfig
): { maxScore: number; passingThreshold: number } {
  const cat = config.categories[category];
  if (questionCountInSession === 0) {
    return { maxScore: 0, passingThreshold: 0 };
  }
  if (questionCountInSession === cat.questionCount) {
    return { maxScore: cat.maxScore, passingThreshold: cat.passingThreshold };
  }
  const perQuestionMax = cat.correctPoints || 5;
  const maxScore = questionCountInSession * perQuestionMax;
  const ratio = cat.maxScore > 0 ? cat.passingThreshold / cat.maxScore : 0;
  const passingThreshold = Math.round(maxScore * ratio);
  return { maxScore, passingThreshold };
}

export function evaluateExamSession(params: {
  resultId: string;
  sessionId: string;
  packageId: string;
  packageTitle: string;
  questions: Question[];
  answers: Record<string, ExamAnswerRecord>;
  config: ExamScoringConfig;
  durationSeconds: number;
  timeTakenSeconds: number;
  completedAt?: string;
}): ExamResultSummary {
  const {
    resultId,
    sessionId,
    packageId,
    packageTitle,
    questions,
    answers,
    config,
    durationSeconds,
    timeTakenSeconds,
    completedAt = new Date().toISOString(),
  } = params;

  const reviewedQuestions: ReviewedQuestionResult[] = [];
  const categoryBuckets: Record<
    ExamCategory,
    {
      questions: number;
      score: number;
      answered: number;
      unanswered: number;
      correct: number;
      incorrect: number;
      tkpDistribution: Record<1 | 2 | 3 | 4 | 5, number>;
    }
  > = {
    TWK: {
      questions: 0,
      score: 0,
      answered: 0,
      unanswered: 0,
      correct: 0,
      incorrect: 0,
      tkpDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    },
    TIU: {
      questions: 0,
      score: 0,
      answered: 0,
      unanswered: 0,
      correct: 0,
      incorrect: 0,
      tkpDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    },
    TKP: {
      questions: 0,
      score: 0,
      answered: 0,
      unanswered: 0,
      correct: 0,
      incorrect: 0,
      tkpDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    },
  };

  const topicMap = new Map<
    string,
    { category: ExamCategory; subcategory: string; total: number; score: number; maxScore: number }
  >();

  for (const question of questions) {
    const answer = answers[question.id];
    const selectedKey = answer?.selectedKey ?? null;
    const isUnanswered = selectedKey === null;
    const earnedScore = calculateQuestionScore(question, selectedKey, config);
    const maxQuestionScore = config.categories[question.category].correctPoints || 5;
    const isTkp = question.category === 'TKP';
    const isCorrect = isTkp ? earnedScore >= 4 : selectedKey === question.correctKey;
    const isLowTkp = isTkp && !isUnanswered && earnedScore <= 3;

    const bucket = categoryBuckets[question.category];
    bucket.questions += 1;
    bucket.score += earnedScore;

    if (isUnanswered) {
      bucket.unanswered += 1;
    } else {
      bucket.answered += 1;
      if (isTkp) {
        const clamped = Math.min(5, Math.max(1, Math.round(earnedScore))) as 1 | 2 | 3 | 4 | 5;
        bucket.tkpDistribution[clamped] += 1;
        if (earnedScore >= 4) {
          bucket.correct += 1;
        } else {
          bucket.incorrect += 1;
        }
      } else if (isCorrect) {
        bucket.correct += 1;
      } else {
        bucket.incorrect += 1;
      }
    }

    const topicKey = `${question.category}::${question.subcategory}`;
    const existingTopic = topicMap.get(topicKey) ?? {
      category: question.category,
      subcategory: question.subcategory,
      total: 0,
      score: 0,
      maxScore: 0,
    };
    existingTopic.total += 1;
    existingTopic.score += earnedScore;
    existingTopic.maxScore += maxQuestionScore;
    topicMap.set(topicKey, existingTopic);

    reviewedQuestions.push({
      questionId: question.id,
      category: question.category,
      subcategory: question.subcategory,
      difficulty: question.difficulty,
      prompt: question.prompt,
      latex: question.latex,
      options: question.options,
      selectedKey,
      correctKey: question.correctKey,
      earnedScore,
      maxQuestionScore,
      isCorrect,
      isUnanswered,
      isLowTkp,
      uncertain: Boolean(answer?.uncertain),
      timeSpentSeconds: answer?.timeSpentSeconds ?? 0,
      detailedExplanation: question.detailedExplanation,
      underlyingConcept: question.underlyingConcept,
      quickTip: question.quickTip,
      sourceReference: question.sourceReference,
    });
  }

  const categories = {} as Record<ExamCategory, CategoryResultSummary>;
  let totalScore = 0;
  let maxScore = 0;
  let unansweredTotal = 0;
  let activeCategoryCount = 0;
  let passedCategoryCount = 0;
  let totalCorrectEquiv = 0;

  (['TWK', 'TIU', 'TKP'] as ExamCategory[]).forEach((cat) => {
    const b = categoryBuckets[cat];
    const scaled = getProportionalThreshold(cat, b.questions, config);
    const accuracyPercent =
      b.questions > 0
        ? cat === 'TKP'
          ? Math.round((b.score / Math.max(1, scaled.maxScore)) * 100)
          : Math.round((b.correct / b.questions) * 100)
        : 0;
    const passedThreshold = b.questions === 0 ? true : b.score >= scaled.passingThreshold;

    if (b.questions > 0) {
      activeCategoryCount += 1;
      if (passedThreshold) passedCategoryCount += 1;
    }

    totalScore += b.score;
    maxScore += scaled.maxScore;
    unansweredTotal += b.unanswered;
    totalCorrectEquiv += b.correct;

    categories[cat] = {
      category: cat,
      score: b.score,
      maxScore: scaled.maxScore,
      passingThreshold: scaled.passingThreshold,
      passedThreshold,
      answeredCount: b.answered,
      unansweredCount: b.unanswered,
      correctCount: b.correct,
      incorrectCount: b.incorrect,
      accuracyPercent,
      tkpDistribution: cat === 'TKP' ? b.tkpDistribution : undefined,
    };
  });

  const topics: TopicPerformance[] = Array.from(topicMap.values())
    .map((t) => {
      const accuracyPercent = t.maxScore > 0 ? Math.round((t.score / t.maxScore) * 100) : 0;
      const status: TopicPerformance['status'] =
        accuracyPercent >= 80 ? 'Kuat' : accuracyPercent >= 60 ? 'Cukup' : 'Perlu Latihan';
      return {
        category: t.category,
        subcategory: t.subcategory,
        total: t.total,
        score: t.score,
        maxScore: t.maxScore,
        accuracyPercent,
        status,
      };
    })
    .sort((a, b) => a.accuracyPercent - b.accuracyPercent);

  const recommendations: string[] = [];
  const weakTopics = topics.filter((t) => t.status === 'Perlu Latihan').slice(0, 3);
  weakTopics.forEach((t) => {
    recommendations.push(
      `Prioritaskan latihan ulang pada submateri ${t.category} — ${t.subcategory} (akurasi ${t.accuracyPercent}%).`
    );
  });
  if (unansweredTotal > 0) {
    recommendations.push(
      `Terdapat ${unansweredTotal} soal belum terjawab. Biasakan menandai ragu-ragu lalu kembali sebelum waktu berakhir.`
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      'Hasil simulasi sangat baik. Lanjutkan latihan bertingkat pada tingkat kesulitan Lanjutan dan Mahir.'
    );
  }

  return {
    resultId,
    sessionId,
    packageId,
    packageTitle,
    configYear: config.year,
    configLabel: config.label,
    completedAt,
    durationSeconds,
    timeTakenSeconds: Math.min(durationSeconds, Math.max(0, timeTakenSeconds)),
    totalQuestions: questions.length,
    totalScore,
    maxScore,
    overallPassed: activeCategoryCount > 0 && passedCategoryCount === activeCategoryCount,
    overallAccuracyPercent:
      questions.length > 0 ? Math.round((totalCorrectEquiv / questions.length) * 100) : 0,
    unansweredTotal,
    categories,
    topics,
    reviewedQuestions,
    recommendations,
    disclaimer: SIMULATION_DISCLAIMER,
  };
}

// Transparent tie-breaking rules: Total Score -> TKP -> TIU -> TWK -> Faster completion time
export function sortLeaderboardEntries(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.tkpScore !== a.tkpScore) return b.tkpScore - a.tkpScore;
    if (b.tiuScore !== a.tiuScore) return b.tiuScore - a.tiuScore;
    if (b.twkScore !== a.twkScore) return b.twkScore - a.twkScore;
    return a.durationSeconds - b.durationSeconds;
  });
}

export function formatDurationMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function calculateMaxConfigScore(config: ExamScoringConfig): number {
  return (
    config.categories.TWK.maxScore +
    config.categories.TIU.maxScore +
    config.categories.TKP.maxScore
  );
}
