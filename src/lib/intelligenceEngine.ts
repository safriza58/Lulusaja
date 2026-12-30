import type {
  IntelligenceAnswerRecord,
  IntelligenceDomainId,
  IntelligenceDomainScore,
  IntelligenceDomainSpec,
  IntelligenceItemParameter,
  IntelligenceNormTable,
  IntelligenceQuestion,
  IntelligenceResultRecord,
  IntelligenceReviewedItem,
  IntelligenceTestVersionRecord,
  IqValidationGates,
  PublicIntelligenceQuestion,
} from './intelligenceTypes.ts';

export const INTELLIGENCE_TEST_TITLE = 'LulusAja Intelligence Test';
export const INTELLIGENCE_TEST_TAGLINE = 'Kenali kemampuan berpikirmu. Temukan potensi terbaikmu.';
export const INTELLIGENCE_TOTAL_QUESTIONS = 80;
export const INTELLIGENCE_TARGET_BANK_SIZE = 400;
export const INTELLIGENCE_DURATION_MINUTES_DEFAULT = 60; // midpoint of 50–70 min target

export const INTELLIGENCE_RESULT_DISCLAIMER =
  'Skor ini menggambarkan performa pada tes LulusAja dan belum merupakan skor IQ psikometrik terstandardisasi. Hasil ini bukan diagnosis medis maupun psikologis.';

export const INTELLIGENCE_DOMAINS: IntelligenceDomainSpec[] = [
  {
    id: 'logical',
    name: 'Penalaran Logis',
    shortName: 'Logis',
    targetCount: 20,
    description: 'Menguji deduksi, silogisme, logika kondisional, hubungan urutan, dan analisis argumen.',
    skillsMeasured: ['Silogisme kategorikal', 'Implikasi & kontraposisi', 'Penalaran analitis urutan', 'Evaluasi konsistensi premis'],
  },
  {
    id: 'numerical',
    name: 'Kemampuan Numerik',
    shortName: 'Numerik',
    targetCount: 20,
    description: 'Menguji pola deret angka, rasio, persentase, perbandingan kuantitatif, dan aritmatika penalaran.',
    skillsMeasured: ['Deret aritmatika & geometri', 'Rasio & proporsi', 'Estimasi persentase', 'Pemecahan masalah terstruktur'],
  },
  {
    id: 'verbal',
    name: 'Kemampuan Verbal',
    shortName: 'Verbal',
    targetCount: 16,
    description: 'Menguji analogi hubungan kata, pemahaman makna kontekstual, sinonim/antonim, dan simpulan wacana.',
    skillsMeasured: ['Analogi relasi konsep', 'Kosakata presisi', 'Pemahaman paragraf', 'Penarikan simpulan tekstual'],
  },
  {
    id: 'visual',
    name: 'Penalaran Visual',
    shortName: 'Visual',
    targetCount: 16,
    description: 'Menguji rotasi bentuk, transformasi geometri, deret figuratif, matriks pola, dan identifikasi anomali visual.',
    skillsMeasured: ['Rotasi spasial', 'Aturan matriks 3×3', 'Pola atribut bentuk & isian', 'Pembedaan konfigurasi'],
  },
  {
    id: 'memory',
    name: 'Memori Kerja',
    shortName: 'Memori',
    targetCount: 8,
    description: 'Menguji kemampuan menahan dan memanipulasi informasi singkat setelah stimulus disembunyikan.',
    skillsMeasured: ['Rentang urutan terbalik', 'Asosiasi pasangan sementara', 'Pemutakhiran informasi cepat', 'Ketelitian pemanggilan kembali'],
  },
];

export const INTELLIGENCE_DIFFICULTY_BLUEPRINT = {
  Mudah: 20,
  Menengah: 36,
  Sulit: 24,
} as const;

export const DEFAULT_INTELLIGENCE_TEST_VERSION: IntelligenceTestVersionRecord = {
  versionId: 'intel-v1-prototype-2026',
  versionNumber: 1,
  label: 'Blueprint Awal v1.0 (Belum Terstandardisasi)',
  totalQuestions: INTELLIGENCE_TOTAL_QUESTIONS,
  estimatedMinutesMin: 50,
  estimatedMinutesMax: 70,
  durationMinutesDefault: INTELLIGENCE_DURATION_MINUTES_DEFAULT,
  status: 'prototype_unstandardized',
  createdAt: '2026-12-29T00:00:00.000Z',
  notes:
    'Komposisi awal 80 soal (20 Logis, 20 Numerik, 16 Verbal, 16 Visual, 8 Memori Kerja) dengan kesulitan sementara (20 Mudah, 36 Menengah, 24 Sulit). Belum dikalibrasi secara empiris.',
};

/** All validation gates MUST remain false until empirical psychometric studies are formally approved. */
export const DEFAULT_IQ_VALIDATION_GATES: IqValidationGates = {
  constructEvaluated: false,
  reliabilityValidated: false,
  populationNormsReady: false,
  measurementInvarianceChecked: false,
  confidenceIntervalsReady: false,
  professionalReviewApproved: false,
};

export function areAllIqGatesSatisfied(gates: IqValidationGates): boolean {
  return (
    gates.constructEvaluated &&
    gates.reliabilityValidated &&
    gates.populationNormsReady &&
    gates.measurementInvarianceChecked &&
    gates.confidenceIntervalsReady &&
    gates.professionalReviewApproved
  );
}

/**
 * IRT 2PL probability function:
 * P(X=1|θ) = 1 / (1 + exp[-a(θ - b)])
 * Returns null if parameters are missing or uncalibrated.
 */
export function computeIrt2plProbability(
  theta: number,
  a: number | null,
  b: number | null
): number | null {
  if (a === null || b === null || !Number.isFinite(theta) || !Number.isFinite(a) || !Number.isFinite(b)) {
    return null;
  }
  if (a <= 0) return null;
  const exponent = -a * (theta - b);
  // Clamp extreme exponent to avoid Infinity / NaN
  if (exponent > 35) return 0;
  if (exponent < -35) return 1;
  return 1 / (1 + Math.exp(exponent));
}

/**
 * Guarded IQ conversion layer: IQ = 100 + 15 * Z.
 * Strictly returns disabled unless ALL 6 psychometric validation gates are true AND an active norm table exists.
 * Never converts raw accuracy percentage directly into IQ.
 */
export function convertStandardScoreToIq(params: {
  theta: number | null;
  thetaSe: number | null;
  normTable: IntelligenceNormTable | null;
  gates: IqValidationGates;
}): {
  enabled: boolean;
  standardIq: number | null;
  confidenceInterval: [number, number] | null;
  reason: string;
} {
  if (!areAllIqGatesSatisfied(params.gates)) {
    return {
      enabled: false,
      standardIq: null,
      confidenceInterval: null,
      reason:
        'Konversi skor IQ (100 + 15Z) dinonaktifkan sampai evaluasi konstruk, reliabilitas, validitas, norma populasi, interval kepercayaan, dan tinjauan profesional selesai.',
    };
  }
  if (
    !params.normTable ||
    params.normTable.status !== 'active' ||
    params.normTable.meanTheta === null ||
    params.normTable.sdTheta === null ||
    params.normTable.sdTheta <= 0 ||
    params.theta === null ||
    params.thetaSe === null
  ) {
    return {
      enabled: false,
      standardIq: null,
      confidenceInterval: null,
      reason: 'Norma populasi aktif atau estimasi kemampuan terkalibrasi (θ) belum tersedia.',
    };
  }
  const z = (params.theta - params.normTable.meanTheta) / params.normTable.sdTheta;
  const standardIq = Math.round(100 + 15 * z);
  const margin = Math.round(15 * (params.thetaSe / params.normTable.sdTheta) * 1.96);
  return {
    enabled: true,
    standardIq,
    confidenceInterval: [standardIq - margin, standardIq + margin],
    reason: `Konversi standar berdasarkan norma aktif (${params.normTable.label}, n=${params.normTable.sampleSize}).`,
  };
}

/** Strips answer keys and explanations before sending items to an active test browser session. */
export function sanitizeIntelligenceQuestion(
  q: IntelligenceQuestion
): PublicIntelligenceQuestion {
  return {
    id: q.id,
    domain: q.domain,
    question: q.question,
    options: q.options.map((o) => ({ optionId: o.optionId, key: o.key, text: o.text })),
    provisionalDifficulty: q.provisionalDifficulty,
    version: q.version,
    ...(q.visualSpec ? { visualSpec: q.visualSpec } : {}),
    ...(q.memoryStimulus ? { memoryStimulus: q.memoryStimulus } : {}),
  };
}

export function getDomainLabel(domainId: IntelligenceDomainId): string {
  return INTELLIGENCE_DOMAINS.find((d) => d.id === domainId)?.name || domainId;
}

export function classifyDomainLevel(
  accuracyPercent: number
): IntelligenceDomainScore['levelLabel'] {
  if (accuracyPercent >= 80) return 'Sangat Baik';
  if (accuracyPercent >= 65) return 'Baik';
  if (accuracyPercent >= 45) return 'Berkembang';
  return 'Perlu Penguatan';
}

const DOMAIN_PRACTICE_ADVICE: Record<IntelligenceDomainId, string> = {
  logical: 'Latih penarikan kesimpulan silogisme, pernyataan jika–maka, dan pemetaan urutan posisi agar deduksi lebih cepat.',
  numerical: 'Perkuat pola deret bertingkat, rasio perbandingan, dan perhitungan persentase mental secara rutin 10 menit/hari.',
  verbal: 'Perbanyak latihan analogi hubungan kata dan biasakan membaca ide pokok paragraf sebelum melihat pilihan jawaban.',
  visual: 'Latih pengamatan rotasi 45°/90°, pergantian isian bentuk, dan konsistensi baris–kolom pada matriks 3×3.',
  memory: 'Gunakan strategi pengelompokan (chunking) dan visualisasi urutan terbalik untuk mempertahankan fokus kerja.',
};

/**
 * Computes raw score, domain breakdown, descriptive insights, and guarded IRT/IQ layers.
 * Strictly deterministic — zero AI API calls.
 */
export function evaluateIntelligenceAttempt(params: {
  resultId: string;
  attemptId: string;
  userId: string;
  testVersion: IntelligenceTestVersionRecord;
  questions: IntelligenceQuestion[];
  answers: Record<string, IntelligenceAnswerRecord>;
  durationSeconds: number;
  completedAt?: string;
  itemParameters?: IntelligenceItemParameter[];
  normTable?: IntelligenceNormTable | null;
  gates?: IqValidationGates;
}): IntelligenceResultRecord {
  const gates = params.gates ?? DEFAULT_IQ_VALIDATION_GATES;
  const completedAt = params.completedAt ?? new Date().toISOString();

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  const domainAccum: Record<
    IntelligenceDomainId,
    { total: number; answered: number; correct: number; incorrect: number; unanswered: number }
  > = {
    logical: { total: 0, answered: 0, correct: 0, incorrect: 0, unanswered: 0 },
    numerical: { total: 0, answered: 0, correct: 0, incorrect: 0, unanswered: 0 },
    verbal: { total: 0, answered: 0, correct: 0, incorrect: 0, unanswered: 0 },
    visual: { total: 0, answered: 0, correct: 0, incorrect: 0, unanswered: 0 },
    memory: { total: 0, answered: 0, correct: 0, incorrect: 0, unanswered: 0 },
  };

  const reviewedItems: IntelligenceReviewedItem[] = params.questions.map((q) => {
    const ans = params.answers[q.id];
    const selectedOptionId = ans?.selectedOptionId ?? null;
    const isUnanswered = !selectedOptionId;
    const isCorrect = !isUnanswered && selectedOptionId === q.correctOptionId;

    const acc = domainAccum[q.domain];
    acc.total += 1;
    if (isUnanswered) {
      unansweredCount += 1;
      acc.unanswered += 1;
    } else {
      acc.answered += 1;
      if (isCorrect) {
        correctCount += 1;
        acc.correct += 1;
      } else {
        incorrectCount += 1;
        acc.incorrect += 1;
      }
    }

    return {
      questionId: q.id,
      domain: q.domain,
      provisionalDifficulty: q.provisionalDifficulty,
      question: q.question,
      options: q.options.map((o) => ({ ...o })),
      selectedOptionId,
      correctOptionId: q.correctOptionId,
      isCorrect,
      isUnanswered,
      explanation: q.explanation,
      version: q.version,
    };
  });

  const totalQuestions = params.questions.length;
  const answeredCount = totalQuestions - unansweredCount;
  const accuracyPercent =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 1000) / 10 : 0;

  const domainScores: IntelligenceDomainScore[] = INTELLIGENCE_DOMAINS.map((spec) => {
    const acc = domainAccum[spec.id];
    const pct = acc.total > 0 ? Math.round((acc.correct / acc.total) * 1000) / 10 : 0;
    return {
      domain: spec.id,
      name: spec.name,
      total: acc.total,
      answered: acc.answered,
      correct: acc.correct,
      incorrect: acc.incorrect,
      unanswered: acc.unanswered,
      accuracyPercent: pct,
      levelLabel: classifyDomainLevel(pct),
    };
  });

  const sortedByAccuracy = [...domainScores]
    .filter((d) => d.total > 0)
    .sort((a, b) => b.accuracyPercent - a.accuracyPercent);

  const strengths = sortedByAccuracy
    .slice(0, 2)
    .filter((d) => d.accuracyPercent >= 50)
    .map((d) => `${d.name} (${d.correct}/${d.total} benar · ${d.accuracyPercent}%)`);

  const weakDomains = [...sortedByAccuracy].reverse().slice(0, 2);
  const areasToImprove = weakDomains
    .filter((d) => d.accuracyPercent < 80)
    .map((d) => `${d.name} (${d.correct}/${d.total} benar · ${d.accuracyPercent}%)`);

  const recommendations = weakDomains
    .filter((d) => d.accuracyPercent < 85)
    .map((d) => DOMAIN_PRACTICE_ADVICE[d.domain]);

  if (unansweredCount > 0) {
    recommendations.push(
      `Terdapat ${unansweredCount} soal yang belum terjawab. Atur ritme sekitar 45–50 detik per soal agar seluruh 80 butir terbaca.`
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      'Performa di seluruh lima domain tergolong tinggi pada tes ini. Pertahankan ketelitian dengan simulasi CAT SKD secara berkala.'
    );
  }

  // IRT Layer — strictly disabled unless empirical 2PL item parameters exist for the instrument
  const calibratedCount = (params.itemParameters || []).filter(
    (p) => p.status === 'calibrated' && p.a !== null && p.b !== null
  ).length;
  const irtReady = totalQuestions > 0 && calibratedCount >= totalQuestions;
  const irtAnalysis = irtReady
    ? {
        enabled: false,
        thetaEstimate: null,
        standardError: null,
        reason: 'Layanan kalibrasi IRT MLE/EAP backend belum dihubungkan pada sesi ini.',
      }
    : {
        enabled: false,
        thetaEstimate: null,
        standardError: null,
        reason: `Parameter IRT 2PL belum dikalibrasi (${calibratedCount}/${totalQuestions} soal terkalibrasi). Menampilkan skor mentah dan analisis deskriptif.`,
      };

  const iqConversion = convertStandardScoreToIq({
    theta: irtAnalysis.thetaEstimate,
    thetaSe: irtAnalysis.standardError,
    normTable: params.normTable ?? null,
    gates,
  });

  return {
    resultId: params.resultId,
    attemptId: params.attemptId,
    userId: params.userId,
    testVersionId: params.testVersion.versionId,
    testVersionLabel: params.testVersion.label,
    completedAt,
    durationSeconds: Math.max(0, Math.round(params.durationSeconds)),
    totalQuestions,
    answeredCount,
    correctCount,
    incorrectCount,
    unansweredCount,
    rawScore: correctCount,
    accuracyPercent,
    domainScores,
    strengths:
      strengths.length > 0
        ? strengths
        : ['Seluruh domain masih memiliki ruang penguatan awal — gunakan pembahasan di bawah untuk memulai.'],
    areasToImprove,
    recommendations,
    reviewedItems,
    irtAnalysis,
    iqConversion,
    disclaimer: INTELLIGENCE_RESULT_DISCLAIMER,
  };
}
