import crypto from 'node:crypto';
import type {
  ExamCategory,
  OptionKey,
  PublicExamQuestion,
  Question,
  QuestionOption,
} from '../src/types.ts';
import { validateQuestion } from '../src/lib/questionValidator.ts';

export type QuestionPoolType = 'public' | 'premium' | 'confidential';

export interface QuestionMetadataDoc {
  id: string;
  category: ExamCategory;
  subcategory: string;
  difficulty: Question['difficulty'];
  curriculumVersion: NonNullable<Question['curriculumVersion']>;
  contentOrigin: NonNullable<Question['contentOrigin']>;
  questionType?: Question['questionType'];
  verificationStatus: NonNullable<Question['verificationStatus']>;
  status: Question['status'];
  poolType: QuestionPoolType;
  isHots: boolean;
  tags: string[];
  estimatedSeconds: number;
  sourceReference: string;
  sourcePublicationDate?: string;
  author: string;
  reviewer: string;
  reviewedBy?: string;
  lastVerifiedAt?: string;
  version: number;
  currentVersionId: string;
  promptHash: string;
  similarQuestionId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionPublicContentDoc {
  id: string;
  versionId: string;
  poolType: QuestionPoolType;
  publicQuestion: PublicExamQuestion;
  updatedAt: string;
}

/**
 * Restricted server-only document containing answer keys, TKP scoring weights,
 * and solutions. Client Firestore rules strictly deny read/write access.
 */
export interface QuestionAnswerKeyDoc {
  id: string;
  versionId: string;
  category: ExamCategory;
  correctKey: OptionKey | null;
  correctOptionId: string | null;
  optionScores: Record<string, number>;
  optionExplanations: Record<string, string>;
  detailedExplanation: string;
  stepByStepSolution: string[];
  alternativeSolution?: string;
  commonMistakes?: string;
  underlyingConcept: string;
  quickTip: string;
  figuralRuleDescription?: string;
  figuralCorrectOptionId?: string;
  updatedAt: string;
}

export interface PerQuestionVersionDoc {
  versionId: string;
  questionId: string;
  version: number;
  publishedAt: string;
  actor: string;
  note: string;
  question: Question;
}

export interface CatalogMetaDoc {
  catalogVersion: string;
  catalogSeq: number;
  readMode: 'per-question' | 'legacy';
  totalQuestions: number;
  publishedQuestions: number;
  byCategory: Record<ExamCategory, number>;
  updatedAt: string;
  updatedBy: string;
}

export function normalizePromptHash(prompt: string): string {
  const normalized = prompt
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .trim();
  return crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 20);
}

export function buildQuestionVersionId(questionId: string, version: number): string {
  const safeId = questionId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
  return `${safeId}__v${Math.max(1, Math.round(version))}`;
}

export function classifyQuestionPool(q: Question): QuestionPoolType {
  if (q.tags?.includes('confidential_exam')) return 'confidential';
  if (
    q.isHots ||
    q.curriculumVersion === 'SKD_2026_2027' ||
    q.curriculumVersion === 'PREDICTIVE_PRACTICE'
  ) {
    return 'premium';
  }
  return 'public';
}

export function splitQuestionForStorage(
  q: Question,
  actor: string,
  note: string = 'Publikasi / migrasi per-soal'
): {
  metadata: QuestionMetadataDoc;
  publicContent: QuestionPublicContentDoc;
  answerKey: QuestionAnswerKeyDoc;
  versionDoc: PerQuestionVersionDoc;
} {
  const version = Math.max(1, Math.round(q.version || 1));
  const versionId = buildQuestionVersionId(q.id, version);
  const nowIso = q.updatedAt || new Date().toISOString();
  const poolType = classifyQuestionPool(q);

  const publicFigural = q.figuralSpec
    ? {
        mode: q.figuralSpec.mode,
        cells: q.figuralSpec.cells,
        optionCells: q.figuralSpec.optionCells.map((oc) => ({
          optionId: oc.optionId,
          key: oc.key,
          cell: oc.cell,
        })),
      }
    : undefined;

  const publicQuestion: PublicExamQuestion = {
    id: q.id,
    category: q.category,
    subcategory: q.subcategory,
    difficulty: q.difficulty,
    prompt: q.prompt,
    ...(q.latex ? { latex: q.latex } : {}),
    ...(q.tableData ? { tableData: q.tableData } : {}),
    ...(q.svgDiagramType ? { svgDiagramType: q.svgDiagramType } : {}),
    ...(publicFigural ? { figuralSpec: publicFigural } : {}),
    options: q.options.map((o) => ({
      ...(o.optionId ? { optionId: o.optionId } : {}),
      key: o.key,
      text: o.text,
    })),
    curriculumVersion: q.curriculumVersion || 'SKD_2024',
    contentOrigin: q.contentOrigin || 'Soal Latihan Orisinal',
    isHots: Boolean(q.isHots),
    estimatedSeconds: q.estimatedSeconds || 50,
  };

  const optionScores: Record<string, number> = {};
  const optionExplanations: Record<string, string> = {};
  for (const o of q.options) {
    optionScores[o.key] = o.score;
    optionExplanations[o.key] = o.explanation || '';
  }

  const metadata: QuestionMetadataDoc = {
    id: q.id,
    category: q.category,
    subcategory: q.subcategory,
    difficulty: q.difficulty,
    curriculumVersion: q.curriculumVersion || 'SKD_2024',
    contentOrigin: q.contentOrigin || 'Soal Latihan Orisinal',
    ...(q.questionType ? { questionType: q.questionType } : {}),
    verificationStatus: q.verificationStatus || 'Pending Review',
    status: q.status,
    poolType,
    isHots: Boolean(q.isHots),
    tags: Array.isArray(q.tags) ? q.tags.slice(0, 20) : [],
    estimatedSeconds: q.estimatedSeconds || 50,
    sourceReference: q.sourceReference || '',
    ...(q.sourcePublicationDate ? { sourcePublicationDate: q.sourcePublicationDate } : {}),
    author: q.author || 'Tim Kurikulum LulusAja',
    reviewer: q.reviewer || '-',
    ...(q.reviewedBy ? { reviewedBy: q.reviewedBy } : {}),
    ...(q.lastVerifiedAt ? { lastVerifiedAt: q.lastVerifiedAt } : {}),
    version,
    currentVersionId: versionId,
    promptHash: normalizePromptHash(q.prompt),
    ...(q.similarQuestionId ? { similarQuestionId: q.similarQuestionId } : {}),
    createdAt: q.createdAt || nowIso,
    updatedAt: nowIso,
  };

  const publicContent: QuestionPublicContentDoc = {
    id: q.id,
    versionId,
    poolType,
    publicQuestion,
    updatedAt: nowIso,
  };

  const answerKey: QuestionAnswerKeyDoc = {
    id: q.id,
    versionId,
    category: q.category,
    correctKey: q.correctKey ?? null,
    correctOptionId: q.correctOptionId ?? null,
    optionScores,
    optionExplanations,
    detailedExplanation: q.detailedExplanation || '',
    stepByStepSolution: Array.isArray(q.stepByStepSolution) ? q.stepByStepSolution : [],
    ...(q.alternativeSolution ? { alternativeSolution: q.alternativeSolution } : {}),
    ...(q.commonMistakes ? { commonMistakes: q.commonMistakes } : {}),
    underlyingConcept: q.underlyingConcept || '',
    quickTip: q.quickTip || '',
    ...(q.figuralSpec?.ruleDescription ? { figuralRuleDescription: q.figuralSpec.ruleDescription } : {}),
    ...(q.figuralSpec?.correctOptionId ? { figuralCorrectOptionId: q.figuralSpec.correctOptionId } : {}),
    updatedAt: nowIso,
  };

  const versionDoc: PerQuestionVersionDoc = {
    versionId,
    questionId: q.id,
    version,
    publishedAt: nowIso,
    actor,
    note,
    question: structuredClone(q),
  };

  return { metadata, publicContent, answerKey, versionDoc };
}

export function reassembleQuestionFromSplit(
  meta: QuestionMetadataDoc,
  pub: QuestionPublicContentDoc,
  key: QuestionAnswerKeyDoc
): Question {
  const options: QuestionOption[] = pub.publicQuestion.options.map((opt) => ({
    ...(opt.optionId ? { optionId: opt.optionId } : {}),
    key: opt.key,
    text: opt.text,
    score: key.optionScores[opt.key] ?? 0,
    explanation: key.optionExplanations[opt.key] ?? '',
  }));

  const figuralSpec = pub.publicQuestion.figuralSpec
    ? {
        ...pub.publicQuestion.figuralSpec,
        ruleDescription: key.figuralRuleDescription || '',
        correctOptionId: key.figuralCorrectOptionId || '',
      }
    : undefined;

  return {
    id: meta.id,
    category: meta.category,
    subcategory: meta.subcategory,
    difficulty: meta.difficulty,
    prompt: pub.publicQuestion.prompt,
    ...(pub.publicQuestion.latex ? { latex: pub.publicQuestion.latex } : {}),
    ...(pub.publicQuestion.tableData ? { tableData: pub.publicQuestion.tableData } : {}),
    ...(pub.publicQuestion.svgDiagramType ? { svgDiagramType: pub.publicQuestion.svgDiagramType } : {}),
    ...(figuralSpec ? { figuralSpec } : {}),
    options,
    ...(key.correctKey ? { correctKey: key.correctKey } : {}),
    ...(key.correctOptionId ? { correctOptionId: key.correctOptionId } : {}),
    detailedExplanation: key.detailedExplanation,
    stepByStepSolution: key.stepByStepSolution,
    ...(key.alternativeSolution ? { alternativeSolution: key.alternativeSolution } : {}),
    ...(key.commonMistakes ? { commonMistakes: key.commonMistakes } : {}),
    underlyingConcept: key.underlyingConcept,
    quickTip: key.quickTip,
    sourceReference: meta.sourceReference,
    ...(meta.sourcePublicationDate ? { sourcePublicationDate: meta.sourcePublicationDate } : {}),
    curriculumVersion: meta.curriculumVersion,
    ...(meta.questionType ? { questionType: meta.questionType } : {}),
    contentOrigin: meta.contentOrigin,
    verificationStatus: meta.verificationStatus,
    isHots: meta.isHots,
    tags: meta.tags,
    estimatedSeconds: meta.estimatedSeconds,
    status: meta.status,
    author: meta.author,
    reviewer: meta.reviewer,
    ...(meta.reviewedBy ? { reviewedBy: meta.reviewedBy } : {}),
    ...(meta.lastVerifiedAt ? { lastVerifiedAt: meta.lastVerifiedAt } : {}),
    version: meta.version,
    createdAt: meta.createdAt,
    updatedAt: meta.updatedAt,
    ...(meta.similarQuestionId ? { similarQuestionId: meta.similarQuestionId } : {}),
  };
}

export interface MigrationPlanReport {
  totalInput: number;
  uniqueValidCount: number;
  duplicateIds: string[];
  duplicatePromptGroups: { hash: string; ids: string[] }[];
  invalidQuestions: { id: string; issues: string[] }[];
  byCategory: Record<ExamCategory, number>;
  poolBreakdown: Record<QuestionPoolType, number>;
  readyToApply: boolean;
}

export function buildPerQuestionMigrationPlan(questions: Question[]): MigrationPlanReport {
  const seenIds = new Set<string>();
  const duplicateIds: string[] = [];
  const promptMap = new Map<string, string[]>();
  const invalidQuestions: { id: string; issues: string[] }[] = [];
  const byCategory: Record<ExamCategory, number> = { TWK: 0, TIU: 0, TKP: 0 };
  const poolBreakdown: Record<QuestionPoolType, number> = {
    public: 0,
    premium: 0,
    confidential: 0,
  };
  let uniqueValidCount = 0;

  for (const q of questions) {
    if (seenIds.has(q.id)) {
      duplicateIds.push(q.id);
      continue;
    }
    seenIds.add(q.id);

    const hash = normalizePromptHash(q.prompt || '');
    const list = promptMap.get(hash) ?? [];
    list.push(q.id);
    promptMap.set(hash, list);

    const check = validateQuestion(q, []);
    if (!check.valid) {
      invalidQuestions.push({
        id: q.id,
        issues: check.issues.filter((i) => i.severity === 'error').map((i) => i.message),
      });
      continue;
    }

    uniqueValidCount += 1;
    byCategory[q.category] = (byCategory[q.category] || 0) + 1;
    poolBreakdown[classifyQuestionPool(q)] += 1;
  }

  const duplicatePromptGroups = Array.from(promptMap.entries())
    .filter(([, ids]) => ids.length > 1)
    .map(([hash, ids]) => ({ hash, ids }));

  return {
    totalInput: questions.length,
    uniqueValidCount,
    duplicateIds,
    duplicatePromptGroups,
    invalidQuestions,
    byCategory,
    poolBreakdown,
    readyToApply:
      uniqueValidCount > 0 && duplicateIds.length === 0 && invalidQuestions.length === 0,
  };
}

export function computeCatalogCounts(questions: Question[]): {
  totalQuestions: number;
  publishedQuestions: number;
  byCategory: Record<ExamCategory, number>;
} {
  const byCategory: Record<ExamCategory, number> = { TWK: 0, TIU: 0, TKP: 0 };
  let publishedQuestions = 0;
  for (const q of questions) {
    byCategory[q.category] = (byCategory[q.category] || 0) + 1;
    if (
      q.status === 'Published' ||
      q.status === 'Dipublikasikan' ||
      q.verificationStatus === 'Published'
    ) {
      publishedQuestions += 1;
    }
  }
  return {
    totalQuestions: questions.length,
    publishedQuestions,
    byCategory,
  };
}

export function encodeCursor(lastId: string): string {
  return Buffer.from(lastId, 'utf8').toString('base64url');
}

export function decodeCursor(cursor: string | undefined): string | null {
  if (!cursor) return null;
  try {
    const decoded = Buffer.from(cursor, 'base64url').toString('utf8').trim();
    return decoded.length > 0 && decoded.length <= 160 ? decoded : null;
  } catch {
    return null;
  }
}

export function hashUserKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey).digest('hex').slice(0, 24);
}
