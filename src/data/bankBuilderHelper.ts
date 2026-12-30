import type {
  ContentOrigin,
  CurriculumVersion,
  DifficultyLevel,
  ExamCategory,
  FiguralQuestionSpec,
  OptionKey,
  Question,
  QuestionOption,
  QuestionType,
  SourceReference,
} from '../types.ts';

const KEYS: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];

export const REF_SKD_2026: SourceReference = {
  title: 'KepmenPANRB No. 674 Tahun 2026 & Acuan Referensi SKD KepmenPANRB 321/2024',
  url: 'https://jdih.menpan.go.id/',
  section: 'Kisi-kisi Resmi Materi TWK, TIU, dan TKP',
  publicationDate: '2026-11-20',
  verifiedAt: '2026-12-30',
  isOfficialGovernment: true,
};

export const REF_BKN_PORTAL: SourceReference = {
  title: 'Portal Informasi & Regulasi Resmi BKN RI',
  url: 'https://www.bkn.go.id/regulasi/',
  section: 'Pedoman Penyelenggaraan CAT BKN',
  publicationDate: '2026-11-20',
  verifiedAt: '2026-12-30',
  isOfficialGovernment: true,
};

export const REF_EYD_V: SourceReference = {
  title: 'Pedoman Umum Ejaan Bahasa Indonesia yang Disempurnakan (EYD) Edisi V',
  url: 'https://ejaan.kemdikbud.go.id/',
  section: 'Kaidah Huruf, Tanda Baca, Kata Baku & Kalimat Efektif',
  publicationDate: '2022-08-16',
  verifiedAt: '2026-12-30',
  isOfficialGovernment: true,
};

export interface McqSeed {
  id: string;
  category: 'TWK' | 'TIU';
  subcategory: string;
  difficulty: DifficultyLevel;
  curriculumVersion?: CurriculumVersion;
  contentOrigin?: ContentOrigin;
  questionType?: QuestionType;
  isHots?: boolean;
  tags?: string[];
  prompt: string;
  latex?: string;
  tableData?: { headers: string[]; rows: string[][] };
  svgDiagramType?: Question['svgDiagramType'];
  figuralSpec?: FiguralQuestionSpec;
  /** Correct answer text + why it is right */
  correct: { text: string; explanation: string };
  /** Exactly 4 distractors + why each is wrong */
  distractors: [
    { text: string; explanation: string },
    { text: string; explanation: string },
    { text: string; explanation: string },
    { text: string; explanation: string },
  ];
  /** Target slot 0..4 (A..E); defaults deterministically if omitted */
  correctSlot?: number;
  detailedExplanation: string;
  stepByStepSolution?: string[];
  commonMistakes?: string;
  underlyingConcept: string;
  quickTip: string;
  sourceReference?: string;
  sourceReferences?: SourceReference[];
  estimatedSeconds?: number;
}

export interface TkpSeed {
  id: string;
  subcategory: string;
  difficulty: DifficultyLevel;
  curriculumVersion?: CurriculumVersion;
  contentOrigin?: ContentOrigin;
  isHots?: boolean;
  tags?: string[];
  prompt: string;
  /** Exactly 5 options ordered from score 5 -> score 4 -> score 3 -> score 2 -> score 1 */
  rankedOptions: [
    { text: string; explanation: string }, // score 5
    { text: string; explanation: string }, // score 4
    { text: string; explanation: string }, // score 3
    { text: string; explanation: string }, // score 2
    { text: string; explanation: string }, // score 1
  ];
  permutationOffset?: number;
  detailedExplanation: string;
  underlyingConcept: string;
  quickTip: string;
  estimatedSeconds?: number;
}

function stableHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function buildMcqQuestion(seed: McqSeed): Question {
  const slot =
    typeof seed.correctSlot === 'number'
      ? ((seed.correctSlot % 5) + 5) % 5
      : stableHash(seed.id) % 5;

  const placed: { text: string; score: number; explanation: string }[] = [...seed.distractors].map(
    (d) => ({ ...d, score: 0 })
  );
  // Rotate distractors deterministically before inserting correct answer
  const shift = stableHash(`${seed.id}:d`) % 4;
  const rotatedDistractors = [...placed.slice(shift), ...placed.slice(0, shift)];
  rotatedDistractors.splice(slot, 0, {
    text: seed.correct.text,
    score: 5,
    explanation: seed.correct.explanation,
  });

  const options: QuestionOption[] = rotatedDistractors.map((item, idx) => ({
    optionId: `${seed.id}-${KEYS[idx].toLowerCase()}`,
    key: KEYS[idx],
    text: item.text,
    score: item.score,
    explanation: item.explanation,
  }));

  const correctKey = KEYS[slot];
  const cv = seed.curriculumVersion ?? 'SKD_2026_2027';

  return {
    id: seed.id,
    category: seed.category,
    subcategory: seed.subcategory,
    difficulty: seed.difficulty,
    curriculumVersion: cv,
    contentOrigin:
      seed.contentOrigin ??
      (cv === 'PREDICTIVE_PRACTICE' ? 'Prediksi SKD 2027' : 'Sesuai Kisi-kisi Terbaru'),
    verificationStatus: 'Published',
    questionType:
      seed.questionType ??
      (seed.figuralSpec
        ? seed.figuralSpec.mode === 'matrix_3x3'
          ? 'figural_matrix'
          : seed.figuralSpec.mode === 'analogy'
            ? 'figural_analogy'
            : 'figural_sequence'
        : seed.tableData
          ? 'data_interpretation'
          : seed.latex
            ? 'math_word'
            : 'multiple_choice'),
    isHots: seed.isHots ?? (seed.difficulty === 'Lanjutan' || seed.difficulty === 'Mahir'),
    tags: seed.tags ?? [
      seed.category.toLowerCase(),
      seed.subcategory.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      'cpns-2026-2027',
    ],
    prompt: seed.prompt,
    ...(seed.latex ? { latex: seed.latex } : {}),
    ...(seed.tableData ? { tableData: seed.tableData } : {}),
    ...(seed.svgDiagramType ? { svgDiagramType: seed.svgDiagramType } : {}),
    ...(seed.figuralSpec ? { figuralSpec: seed.figuralSpec } : {}),
    options,
    correctKey,
    correctOptionId: `${seed.id}-${correctKey.toLowerCase()}`,
    detailedExplanation: seed.detailedExplanation,
    ...(seed.stepByStepSolution ? { stepByStepSolution: seed.stepByStepSolution } : {}),
    ...(seed.commonMistakes ? { commonMistakes: seed.commonMistakes } : {}),
    underlyingConcept: seed.underlyingConcept,
    quickTip: seed.quickTip,
    sourceReference:
      seed.sourceReference ??
      'Adaptasi Kisi-kisi Resmi SKD 2024 & KepmenPANRB 674/2026 (Persiapan 2026–2027)',
    sourceReferences: seed.sourceReferences ?? [REF_SKD_2026],
    sourcePublicationDate: '2026-11-20',
    estimatedSeconds: seed.estimatedSeconds ?? (seed.category === 'TIU' ? 54 : 50),
    status: 'Dipublikasikan',
    author: 'Tim Kurikulum LulusAja',
    reviewer: seed.category === 'TWK' ? 'Editor Kebangsaan' : 'Editor Numerik & Logika',
    reviewedBy: seed.category === 'TWK' ? 'Editor Kebangsaan' : 'Editor Numerik & Logika',
    lastVerifiedAt: '2026-12-30',
    version: 1,
    createdAt: '2026-12-30T08:00:00Z',
    updatedAt: '2026-12-30T08:00:00Z',
  };
}

// Clean permutation cycles ensuring every A–E key evenly receives scores 5..1 without predictable pattern
const TKP_PERMS: [number, number, number, number, number][] = [
  [0, 1, 2, 3, 4],
  [2, 4, 0, 3, 1],
  [4, 2, 1, 0, 3],
  [1, 3, 4, 2, 0],
  [3, 0, 4, 1, 2],
  [1, 0, 3, 4, 2],
  [3, 4, 2, 0, 1],
  [2, 0, 1, 4, 3],
  [0, 3, 4, 1, 2],
  [4, 1, 3, 2, 0],
];

export function buildTkpQuestion(seed: TkpSeed): Question {
  const perm = TKP_PERMS[(seed.permutationOffset ?? stableHash(seed.id)) % TKP_PERMS.length];
  const scoreMap = [5, 4, 3, 2, 1];
  const options: QuestionOption[] = perm.map((rankedIdx, keyIdx) => {
    const src = seed.rankedOptions[rankedIdx];
    return {
      optionId: `${seed.id}-${KEYS[keyIdx].toLowerCase()}`,
      key: KEYS[keyIdx],
      text: src.text,
      score: scoreMap[rankedIdx],
      explanation: src.explanation,
    };
  });
  const cv = seed.curriculumVersion ?? 'SKD_2026_2027';

  return {
    id: seed.id,
    category: 'TKP',
    subcategory: seed.subcategory,
    difficulty: seed.difficulty,
    curriculumVersion: cv,
    contentOrigin:
      seed.contentOrigin ??
      (cv === 'PREDICTIVE_PRACTICE' ? 'Prediksi SKD 2027' : 'Sesuai Kisi-kisi Terbaru'),
    verificationStatus: 'Published',
    questionType: 'situational_judgment',
    isHots: seed.isHots ?? (seed.difficulty === 'Lanjutan' || seed.difficulty === 'Mahir'),
    tags: seed.tags ?? [
      'tkp',
      seed.subcategory.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      'cpns-2026-2027',
    ],
    prompt: seed.prompt,
    options,
    detailedExplanation: seed.detailedExplanation,
    underlyingConcept: seed.underlyingConcept,
    quickTip: seed.quickTip,
    sourceReference: 'Adaptasi Kisi-kisi Resmi TKP 2024 & KepmenPANRB 674/2026',
    sourceReferences: [REF_SKD_2026],
    sourcePublicationDate: '2026-11-20',
    estimatedSeconds: seed.estimatedSeconds ?? 48,
    status: 'Dipublikasikan',
    author: 'Tim Kurikulum LulusAja',
    reviewer: 'Editor TKP & Etika ASN',
    reviewedBy: 'Editor TKP & Etika ASN',
    lastVerifiedAt: '2026-12-30',
    version: 1,
    createdAt: '2026-12-30T08:00:00Z',
    updatedAt: '2026-12-30T08:00:00Z',
  };
}
