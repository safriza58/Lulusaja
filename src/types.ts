export type ExamCategory = 'TWK' | 'TIU' | 'TKP';

export type DifficultyLevel = 'Pemula' | 'Menengah' | 'Lanjutan' | 'Mahir';

export type CurriculumVersion =
  | 'SKD_2024'
  | 'SKD_2026_2027'
  | 'HISTORICAL_PRACTICE'
  | 'LATEST_CURRICULUM_PRACTICE'
  | 'PREDICTIVE_PRACTICE';

export type QuestionType =
  | 'multiple_choice'
  | 'situational_judgment'
  | 'math_word'
  | 'data_interpretation'
  | 'quantitative_comparison'
  | 'inductive_reasoning'
  | 'deductive_syllogism'
  | 'analytical_reasoning'
  | 'reading_comprehension'
  | 'figural_sequence'
  | 'figural_analogy'
  | 'figural_matrix';

export type ContentOrigin =
  | 'Soal Latihan Orisinal'
  | 'Referensi Kisi-kisi 2024'
  | 'Sesuai Kisi-kisi Terbaru'
  | 'Prediksi SKD 2027'
  | 'Contoh Resmi Terpublikasi';

export type VerificationStatus =
  | 'Draft'
  | 'Validation Failed'
  | 'Pending Review'
  | 'Verified'
  | 'Published'
  | 'Requires Update'
  | 'Archived';

export type QuestionStatus =
  | 'Draft'
  | 'Dalam Tinjauan'
  | 'Terverifikasi'
  | 'Dipublikasikan'
  | 'Diarsipkan'
  | VerificationStatus;

export type UserRole =
  | 'student'
  | 'premium_student'
  | 'content_editor'
  | 'admin'
  | 'super_admin';

export type OptionKey = 'A' | 'B' | 'C' | 'D' | 'E';

export type FiguralShapeType =
  | 'triangle'
  | 'square'
  | 'pentagon'
  | 'hexagon'
  | 'circle'
  | 'diamond'
  | 'cross'
  | 'star';

export interface FiguralCellSpec {
  shape: FiguralShapeType;
  rotation: number; // degrees: 0, 45, 90, 135, 180, 225, 270
  count: number; // 1..4 objects arranged cleanly
  fill: 'none' | 'solid' | 'striped' | 'half';
  reflected?: boolean;
  scale?: number; // 0.65..1.05
  dotPosition?: 'top' | 'right' | 'bottom' | 'left' | 'center' | 'none';
}

export interface FiguralQuestionSpec {
  mode: 'sequence' | 'analogy' | 'matrix_3x3';
  ruleDescription: string;
  /** Prompt cells rendered before "?" (length 3 for sequence, 3 for analogy A:B::C:?, 8 for 3x3 matrix) */
  cells: FiguralCellSpec[];
  /** Five visually distinct answer options mapped to stable optionIds */
  optionCells: {
    optionId: string;
    key: OptionKey;
    cell: FiguralCellSpec;
  }[];
  correctOptionId: string;
}

export interface SourceReference {
  title: string;
  url: string;
  section?: string;
  publicationDate?: string;
  verifiedAt: string;
  isOfficialGovernment: boolean;
}

export interface QuestionVersionSnapshot {
  version: number;
  updatedAt: string;
  updatedBy: string;
  note: string;
  prompt: string;
  correctOptionId?: string;
  detailedExplanation: string;
}

export interface QuestionOption {
  optionId?: string; // Stable ID to preserve correct mapping on shuffle
  key: OptionKey;
  text: string;
  score: number;
  explanation: string;
}

export interface Question {
  id: string;
  category: ExamCategory;
  subcategory: string;
  difficulty: DifficultyLevel;
  prompt: string;
  latex?: string;
  tableData?: {
    headers: string[];
    rows: string[][];
  };
  svgDiagramType?: 'figural_sequence' | 'venn_silogisme' | 'bar_chart_ratio';
  figuralSpec?: FiguralQuestionSpec;
  options: QuestionOption[];
  correctKey?: OptionKey; // Defined for TWK/TIU
  correctOptionId?: string; // Stable option ID for TWK/TIU
  detailedExplanation: string;
  stepByStepSolution?: string[];
  alternativeSolution?: string;
  commonMistakes?: string;
  underlyingConcept: string;
  quickTip: string;
  sourceReference: string;
  sourceReferences?: SourceReference[];
  sourcePublicationDate?: string;
  curriculumVersion?: CurriculumVersion;
  questionType?: QuestionType;
  contentOrigin?: ContentOrigin;
  verificationStatus?: VerificationStatus;
  isHots?: boolean;
  tags?: string[];
  estimatedSeconds: number;
  status: QuestionStatus;
  author: string;
  reviewer: string;
  reviewedBy?: string;
  lastVerifiedAt?: string;
  version?: number;
  versionHistory?: QuestionVersionSnapshot[];
  createdAt: string;
  updatedAt: string;
  similarQuestionId?: string;
  outdatedReason?: string;
}

// Public-safe question format delivered during active CAT simulation (no answer keys or scores)
export interface PublicExamQuestion {
  id: string;
  category: ExamCategory;
  subcategory: string;
  difficulty: DifficultyLevel;
  prompt: string;
  latex?: string;
  tableData?: {
    headers: string[];
    rows: string[][];
  };
  svgDiagramType?: 'figural_sequence' | 'venn_silogisme' | 'bar_chart_ratio';
  figuralSpec?: Omit<FiguralQuestionSpec, 'correctOptionId' | 'ruleDescription'>;
  options: { optionId?: string; key: OptionKey; text: string }[];
  curriculumVersion?: CurriculumVersion;
  contentOrigin?: ContentOrigin;
  isHots?: boolean;
  estimatedSeconds: number;
}

export interface OfficialRegulation {
  id: string;
  code: string;
  title: string;
  issuer: string;
  publicationDate: string;
  verifiedAt: string;
  url: string;
  status: 'Berlaku' | 'Referensi Historis' | 'Menunggu Verifikasi';
  curriculumVersion: CurriculumVersion;
  summary: string;
  keyChanges: string[];
  passingGradesUmum: { TWK: number; TIU: number; TKP: number };
  questionCounts: { TWK: number; TIU: number; TKP: number };
  durationMinutesNormal: number;
  durationMinutesDisabilityNetra: number;
  sourceNote: string;
}

export interface QuestionValidationIssue {
  code: string;
  severity: 'error' | 'warning';
  message: string;
}

export interface QuestionValidationResult {
  questionId: string;
  valid: boolean;
  issues: QuestionValidationIssue[];
  checkedMath?: boolean;
  checkedFigural?: boolean;
}

export interface GenerationHistoryEntry {
  id: string;
  createdAt: string;
  requestedBy: string;
  category: ExamCategory;
  subcategory: string;
  curriculumVersion: CurriculumVersion;
  requestedCount: number;
  generatedCount: number;
  status: 'success' | 'error';
  note: string;
}

export interface RegulationScanLog {
  id: string;
  scannedAt: string;
  actor: string;
  sourceCode: string;
  affectedQuestionIds: string[];
  summary: string;
  approved: boolean;
}

export interface CategoryScoringConfig {
  questionCount: number;
  correctPoints: number;
  wrongPoints: number;
  unansweredPoints: number;
  maxScore: number;
  passingThreshold: number;
  useOptionScoreMap?: boolean; // True for TKP (1–5)
}

export interface ExamScoringConfig {
  id: string;
  year: number;
  label: string;
  description: string;
  isHistoricalReference: boolean;
  applicantCategory: 'Umum' | 'Cumlaude / Diaspora' | 'Disabilitas / Putra-Putri Papua';
  durationMinutes: number;
  categories: Record<ExamCategory, CategoryScoringConfig>;
  updatedAt: string;
  updatedBy: string;
}

export interface ExamPackage {
  id: string;
  title: string;
  type: 'Gratis' | 'Harian' | 'Mingguan' | 'Bulanan' | 'Nasional' | 'Premium' | 'Spesialis';
  categoryFocus: 'SKD Lengkap' | ExamCategory;
  description: string;
  durationMinutes: number;
  questionCount: number;
  maxAttempts: number;
  isPremium: boolean;
  randomizeQuestions: boolean;
  randomizeOptions: boolean;
  showLeaderboard: boolean;
  scheduleLabel: string;
  questionIds?: string[];
  countsByCategory: {
    TWK: number;
    TIU: number;
    TKP: number;
  };
}

export interface ExamAnswerRecord {
  questionId: string;
  selectedKey: OptionKey | null;
  uncertain: boolean;
  timeSpentSeconds: number;
  savedAt: string;
}

export interface ExamSessionState {
  sessionId: string;
  packageId: string;
  packageTitle: string;
  startedAtMs: number;
  endsAtMs: number;
  durationSeconds: number;
  configSnapshot: ExamScoringConfig;
  questions: PublicExamQuestion[];
  answers: Record<string, ExamAnswerRecord>;
  currentIndex: number;
  submitted: boolean;
  submittedAtMs?: number;
}

export interface ReviewedQuestionResult {
  questionId: string;
  category: ExamCategory;
  subcategory: string;
  difficulty: DifficultyLevel;
  prompt: string;
  latex?: string;
  options: QuestionOption[];
  selectedKey: OptionKey | null;
  correctKey?: OptionKey;
  earnedScore: number;
  maxQuestionScore: number;
  isCorrect: boolean; // For TKP: score >= 4
  isUnanswered: boolean;
  isLowTkp: boolean; // TKP score <= 3 and answered
  timeSpentSeconds: number;
  detailedExplanation: string;
  underlyingConcept: string;
  quickTip: string;
  sourceReference: string;
}

export interface CategoryResultSummary {
  category: ExamCategory;
  score: number;
  maxScore: number;
  passingThreshold: number;
  passedThreshold: boolean;
  answeredCount: number;
  unansweredCount: number;
  correctCount: number;
  incorrectCount: number;
  accuracyPercent: number;
  tkpDistribution?: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface TopicPerformance {
  category: ExamCategory;
  subcategory: string;
  total: number;
  score: number;
  maxScore: number;
  accuracyPercent: number;
  status: 'Kuat' | 'Cukup' | 'Perlu Latihan';
}

export interface ExamResultSummary {
  resultId: string;
  sessionId: string;
  packageId: string;
  packageTitle: string;
  configYear: number;
  configLabel: string;
  completedAt: string;
  durationSeconds: number;
  timeTakenSeconds: number;
  totalQuestions: number;
  totalScore: number;
  maxScore: number;
  overallPassed: boolean;
  overallAccuracyPercent: number;
  unansweredTotal: number;
  categories: Record<ExamCategory, CategoryResultSummary>;
  topics: TopicPerformance[];
  reviewedQuestions: ReviewedQuestionResult[];
  recommendations: string[];
  disclaimer: string;
  excludeFromPublicLeaderboard?: boolean;
}

export interface LearningModule {
  id: string;
  category: ExamCategory;
  subcategory: string;
  level: DifficultyLevel;
  orderIndex: number;
  title: string;
  estimatedMinutes: number;
  objectives: string[];
  introduction: string;
  sections: {
    heading: string;
    body: string;
    formulaLatex?: string;
    example?: string;
  }[];
  summaryPoints: string[];
  miniQuizQuestionIds: string[];
  isPremium: boolean;
}

export interface UserProfileData {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: UserRole;
  province: string;
  city: string;
  targetFormation: string;
  dailyGoalMinutes: number;
  dailyGoalQuestions: number;
  leaderboardOptIn: boolean;
  xp: number;
  streakDays: number;
  totalStudyMinutes: number;
  isGuest?: boolean;
  accountType?: 'STANDARD' | 'PLATFORM_OWNER';
  customClaimRole?: string;
  customClaimEntitlement?: string;
  subscriptionTier?: 'FREE' | 'PREMIUM' | 'PRO_AI';
  subscriptionExpiresAt?: string | null;
  emailVerified?: boolean;
}

export interface PracticeAttempt {
  questionId: string;
  category: ExamCategory;
  subcategory: string;
  difficulty: DifficultyLevel;
  selectedKey: OptionKey;
  earnedScore: number;
  maxScore: number;
  isCorrect: boolean;
  attemptedAt: string;
  reviewDueAt?: string;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  requirementLabel: string;
  unlocked: boolean;
}

export interface NotificationEntry {
  id: string;
  title: string;
  message: string;
  type:
    | 'reminder'
    | 'tryout'
    | 'result'
    | 'milestone'
    | 'system'
    | 'new_question'
    | 'official_announcement'
    | 'daily_challenge';
  read: boolean;
  createdAt: string;
  targetView?: AppView;
}

export interface NotificationPreferences {
  newQuestions: boolean;
  newTryouts: boolean;
  officialAnnouncements: boolean;
  learningReminders: boolean;
  dailyChallenge: boolean;
  achievements: boolean;
}

export type PrepLevel = 'Pemula' | 'Menengah' | 'Berpengalaman';
export type TargetExamType = 'SKD CPNS 2026' | 'SKD CPNS 2027' | 'Sekolah Kedinasan';

export interface OnboardingPreferences {
  completed: boolean;
  skipped: boolean;
  currentLevel: PrepLevel;
  targetExam: TargetExamType;
  dailyDurationMinutes: 15 | 30 | 45 | 60;
  targetExamDate?: string;
  diagnosticCompletedAt?: string;
  diagnosticScorePercent?: number;
  diagnosticWeakCategory?: ExamCategory;
  updatedAt: string;
}

export interface DailyChallengeAnswer {
  questionId: string;
  selectedKey: OptionKey;
  earnedScore: number;
  isCorrect: boolean;
  answeredAt: string;
}

export interface DailyChallengeState {
  dateKey: string; // YYYY-MM-DD
  questionIds: string[];
  answers: Record<string, DailyChallengeAnswer>;
  completedAt?: string;
  rewardClaimedDate?: string;
  rewardXp?: number;
}

export type MistakeMasteryStatus =
  | 'Perlu Penguatan'
  | 'Sedang Dipelajari'
  | 'Mulai Dikuasai'
  | 'Dikuasai';

export interface MistakeNotebookEntry {
  questionId: string;
  category: ExamCategory;
  subcategory: string;
  previousSelectedKey: OptionKey | null;
  bestOptionKey: OptionKey | null;
  mistakeCount: number;
  consecutiveCorrect: number;
  lastAttemptedAt: string;
  nextReviewDueAt: string;
  isDueToday: boolean;
  masteryStatus: MistakeMasteryStatus;
  reason: 'Salah TWK' | 'Salah TIU' | 'Skor TKP Rendah' | 'Tersimpan';
  isBookmarked: boolean;
}

export interface RoadmapStep {
  stepNumber: number;
  id: string;
  title: string;
  description: string;
  status: 'completed' | 'current' | 'upcoming';
  evidenceText: string;
  targetView: AppView;
  actionLabel: string;
}

export interface StudyInsights {
  weakTopics: { category: ExamCategory; subcategory: string; accuracyPercent: number; attempts: number }[];
  strongTopics: { category: ExamCategory; subcategory: string; accuracyPercent: number; attempts: number }[];
  repeatedMistakeCount: number;
  averageResponseSeconds: number | null;
  consistencyLabel: 'Belum Terbentuk' | 'Mulai Rutin' | 'Konsisten' | 'Sangat Konsisten';
  activeDaysLast7: number;
  recentScoreDelta: number | null;
  dailyRecommendation: string;
  weeklyRecommendation: string;
  readinessScorePercent: number;
  readinessLabel: 'Belum Cukup Data' | 'Tahap Awal' | 'Berkembang' | 'Siap Berlatih Penuh' | 'Siap Evaluasi Akhir';
  readinessDisclaimer: string;
}

export interface OfficialAnnouncement {
  id: string;
  title: string;
  category:
    | 'Pengumuman Resmi'
    | 'Jadwal Seleksi'
    | 'Pendaftaran SSCASN'
    | 'Pembaruan Kurikulum'
    | 'Perubahan Regulasi'
    | 'Prediksi Edukasi';
  sourceName: string;
  sourceUrl: string;
  publicationDate: string;
  verifiedAt: string;
  isOfficialConfirmed: boolean;
  summary: string;
  statusLabel: string;
}

export interface UpdateScheduleConfig {
  dailyOfficialCheck: boolean;
  weeklyQuestionGeneration: boolean;
  weeklyContentReview: boolean;
  monthlyTryoutPrep: boolean;
  regulatoryCurriculumUpdate: boolean;
  maxAiGenerationsPerDay: number;
  maxRetries: number;
  cloudSchedulerConfigured: boolean;
  lastSuccessfulSyncAt: string | null;
  nextScheduledSyncLabel: string;
  aiGenerationsToday: number;
  aiGenerationsDateKey: string;
}

export interface ContentPipelineLog {
  id: string;
  timestamp: string;
  jobType:
    | 'source_check'
    | 'generate_draft'
    | 'validation'
    | 'publish'
    | 'schedule_update'
    | 'import'
    | 'export';
  status: 'success' | 'warning' | 'error' | 'pending_config';
  summary: string;
  actor: string;
}

export interface LeaderboardEntry {
  id: string;
  userId: string;
  publicName: string;
  packageId: string;
  province: string;
  city: string;
  twkScore: number;
  tiuScore: number;
  tkpScore: number;
  totalScore: number;
  durationSeconds: number;
  isPublic: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  detail: string;
  createdAt: string;
}

export interface QuestionReportEntry {
  id: string;
  userId?: string;
  questionId: string;
  userName: string;
  reason: string;
  status: 'open' | 'reviewed' | 'resolved' | 'rejected';
  editorNote?: string;
  revisionVersionId?: string;
  studentNotified?: boolean;
  createdAt: string;
  updatedAt?: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export type AppView =
  | 'landing'
  | 'dashboard'
  | 'smart-learning'
  | 'calendar'
  | 'materials'
  | 'practice'
  | 'daily-challenge'
  | 'flashcards'
  | 'games'
  | 'library'
  | 'mistakes'
  | 'cat'
  | 'tryouts'
  | 'question-bank'
  | 'review'
  | 'ai-tutor'
  | 'analytics'
  | 'intelligence-test'
  | 'history'
  | 'leaderboard'
  | 'bookmarks'
  | 'cpns-info'
  | 'pricing'
  | 'settings'
  | 'admin';
