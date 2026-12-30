export type IntelligenceDomainId =
  | 'logical'
  | 'numerical'
  | 'verbal'
  | 'visual'
  | 'memory';

export type IntelligenceDifficulty = 'Mudah' | 'Menengah' | 'Sulit';

export type IntelligenceValidationStatus =
  | 'draft_uncalibrated'
  | 'pilot_testing'
  | 'calibrated'
  | 'validated'
  | 'archived';

export interface IntelligenceDomainSpec {
  id: IntelligenceDomainId;
  name: string;
  shortName: string;
  targetCount: number;
  description: string;
  skillsMeasured: string[];
}

export interface IntelligenceOption {
  optionId: string;
  key: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export interface VisualCellItem {
  shape: 'triangle' | 'square' | 'circle' | 'diamond' | 'pentagon' | 'hexagon' | 'arrow' | 'cross' | 'plus_dot';
  rotation: number;
  fill: 'none' | 'solid' | 'striped' | 'half';
  count: number;
  size?: 'sm' | 'md' | 'lg';
  dot?: 'none' | 'top' | 'right' | 'bottom' | 'left' | 'center';
}

export interface IntelligenceVisualSpec {
  mode: 'sequence_4' | 'matrix_3x3' | 'odd_one_out' | 'analogy_pair';
  caption: string;
  promptCells: VisualCellItem[];
  optionCells: {
    optionId: string;
    key: 'A' | 'B' | 'C' | 'D';
    cell: VisualCellItem;
  }[];
}

export interface IntelligenceMemoryStimulus {
  displaySeconds: number;
  instruction: string;
  items: string[];
  kind: 'sequence' | 'pairs' | 'grid';
}

export interface IntelligenceQuestion {
  id: string;
  domain: IntelligenceDomainId;
  question: string;
  options: IntelligenceOption[];
  correctOptionId: string;
  explanation: string;
  provisionalDifficulty: IntelligenceDifficulty;
  isProvisionalDifficulty: boolean;
  /** IRT 2PL empirical parameters — strictly null until empirical calibration completes */
  discriminationA: number | null;
  difficultyB: number | null;
  validationStatus: IntelligenceValidationStatus;
  version: number;
  active: boolean;
  visualSpec?: IntelligenceVisualSpec;
  memoryStimulus?: IntelligenceMemoryStimulus;
  updatedAt: string;
  updatedBy: string;
}

/** Public-safe question delivered during active testing (zero answer keys or explanations) */
export interface PublicIntelligenceQuestion {
  id: string;
  domain: IntelligenceDomainId;
  question: string;
  options: IntelligenceOption[];
  provisionalDifficulty: IntelligenceDifficulty;
  version: number;
  visualSpec?: IntelligenceVisualSpec;
  memoryStimulus?: IntelligenceMemoryStimulus;
}

export interface IntelligenceAnswerRecord {
  questionId: string;
  selectedOptionId: string | null;
  flagged: boolean;
  timeSpentSeconds: number;
  savedAt: string;
  clientSeq: number;
}

export interface IntelligenceTestVersionRecord {
  versionId: string;
  versionNumber: number;
  label: string;
  totalQuestions: number;
  estimatedMinutesMin: number;
  estimatedMinutesMax: number;
  durationMinutesDefault: number;
  status: 'prototype_unstandardized' | 'pilot' | 'standardized';
  createdAt: string;
  notes: string;
}

export interface IntelligenceItemParameter {
  questionId: string;
  version: number;
  model: '2PL';
  a: number | null; // discrimination
  b: number | null; // difficulty
  seA: number | null;
  seB: number | null;
  sampleSize: number;
  calibratedAt: string | null;
  status: 'uncalibrated' | 'calibrated';
}

export interface IntelligenceNormTable {
  normId: string;
  label: string;
  populationDescription: string;
  sampleSize: number;
  meanTheta: number | null;
  sdTheta: number | null;
  approvedBy: string | null;
  approvedAt: string | null;
  status: 'disabled_pending_study' | 'active';
}

export interface IqValidationGates {
  constructEvaluated: boolean;
  reliabilityValidated: boolean;
  populationNormsReady: boolean;
  measurementInvarianceChecked: boolean;
  confidenceIntervalsReady: boolean;
  professionalReviewApproved: boolean;
}

export interface IntelligenceDomainScore {
  domain: IntelligenceDomainId;
  name: string;
  total: number;
  answered: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  accuracyPercent: number;
  levelLabel: 'Perlu Penguatan' | 'Berkembang' | 'Baik' | 'Sangat Baik';
}

export interface IntelligenceReviewedItem {
  questionId: string;
  domain: IntelligenceDomainId;
  provisionalDifficulty: IntelligenceDifficulty;
  question: string;
  options: IntelligenceOption[];
  selectedOptionId: string | null;
  correctOptionId: string;
  isCorrect: boolean;
  isUnanswered: boolean;
  explanation: string;
  version: number;
}

export interface IntelligenceResultRecord {
  resultId: string;
  attemptId: string;
  userId: string;
  testVersionId: string;
  testVersionLabel: string;
  completedAt: string;
  durationSeconds: number;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  rawScore: number;
  accuracyPercent: number;
  domainScores: IntelligenceDomainScore[];
  strengths: string[];
  areasToImprove: string[];
  recommendations: string[];
  reviewedItems: IntelligenceReviewedItem[];
  irtAnalysis: {
    enabled: boolean;
    thetaEstimate: number | null;
    standardError: number | null;
    reason: string;
  };
  iqConversion: {
    enabled: boolean;
    standardIq: number | null;
    confidenceInterval: [number, number] | null;
    reason: string;
  };
  disclaimer: string;
}

export interface IntelligenceAttemptRecord {
  attemptId: string;
  attemptToken: string;
  userId: string;
  isGuest: boolean;
  testVersionId: string;
  testVersionLabel: string;
  questionIds: string[];
  questionVersionMap: Record<string, number>;
  startedAtMs: number;
  endsAtMs: number;
  durationSeconds: number;
  answers: Record<string, IntelligenceAnswerRecord>;
  currentIndex: number;
  submitted: boolean;
  submittedAtMs?: number;
  resultId?: string;
}

export interface IntelligenceAdminOverview {
  totalBankQuestions: number;
  activeQuestions: number;
  draftQuestions: number;
  archivedQuestions: number;
  targetBankSize: number;
  totalParticipants: number;
  completedAttempts: number;
  inProgressAttempts: number;
  averageRawScore: number | null;
  averageAccuracyPercent: number | null;
  domainStats: {
    domain: IntelligenceDomainId;
    name: string;
    totalQuestions: number;
    activeQuestions: number;
    totalResponses: number;
    correctResponses: number;
    accuracyPercent: number | null;
  }[];
  difficultyStats: {
    difficulty: IntelligenceDifficulty;
    count: number;
    targetCount: number;
  }[];
  itemStats: {
    questionId: string;
    domain: IntelligenceDomainId;
    provisionalDifficulty: IntelligenceDifficulty;
    validationStatus: IntelligenceValidationStatus;
    active: boolean;
    version: number;
    attempts: number;
    correct: number;
    incorrect: number;
    pValue: number | null; // empirical proportion correct
    discriminationA: number | null;
    difficultyB: number | null;
  }[];
  calibrationStatus: string;
  validationStatus: string;
  iqConversionEnabled: boolean;
  validationGates: IqValidationGates;
}
