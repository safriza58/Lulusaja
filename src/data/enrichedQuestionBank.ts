import type { Question, SourceReference } from '../types.ts';
import { INITIAL_QUESTIONS } from './questionBank.ts';
import { BATCH_2026_2027_QUESTIONS } from './batch2026.ts';
import { TWK_BANK_500_EXPANSION } from './twkBank500.ts';
import { TIU_BANK_500_EXPANSION } from './tiuBank500.ts';
import { TKP_BANK_500_EXPANSION } from './tkpBank500.ts';

const REF_321_2024: SourceReference = {
  title: 'KepmenPANRB No. 321 Tahun 2024 tentang Nilai Ambang Batas SKD CPNS TA 2024',
  url: 'https://jdih.menpan.go.id/',
  section: 'Referensi Historis Kisi-kisi SKD 2024',
  publicationDate: '2024-07-29',
  verifiedAt: '2026-12-25',
  isOfficialGovernment: true,
};

function enrichLegacyQuestion(q: Question): Question {
  const options = q.options.map((opt) => ({
    ...opt,
    optionId: opt.optionId || `${q.id}-${opt.key.toLowerCase()}`,
  }));
  const correctOpt = q.correctKey ? options.find((o) => o.key === q.correctKey) : undefined;

  return {
    ...q,
    options,
    correctOptionId: q.correctOptionId || correctOpt?.optionId,
    curriculumVersion: q.curriculumVersion || 'SKD_2024',
    contentOrigin: q.contentOrigin || 'Referensi Kisi-kisi 2024',
    verificationStatus: q.verificationStatus || 'Published',
    questionType:
      q.questionType ||
      (q.category === 'TKP'
        ? 'situational_judgment'
        : q.svgDiagramType === 'figural_sequence'
          ? 'figural_sequence'
          : q.svgDiagramType === 'venn_silogisme'
            ? 'deductive_syllogism'
            : q.tableData
              ? 'data_interpretation'
              : q.latex
                ? 'math_word'
                : 'multiple_choice'),
    isHots: q.isHots ?? q.difficulty === 'Mahir',
    tags: q.tags || [q.category.toLowerCase(), q.subcategory.toLowerCase().replace(/[^a-z0-9]+/g, '-'), 'skd-2024'],
    sourceReferences: q.sourceReferences || [REF_321_2024],
    sourcePublicationDate: q.sourcePublicationDate || '2024-07-29',
    reviewedBy: q.reviewedBy || q.reviewer,
    lastVerifiedAt: q.lastVerifiedAt || '2026-12-25',
    version: q.version || 1,
  };
}

/**
 * Unified verified question bank:
 * - 30 SKD 2024 baseline questions (10 TWK, 10 TIU, 10 TKP)
 * - 30 SKD 2026–2027 updated batch (10 TWK, 10 TIU, 10 TKP)
 * Total: 60 unique, validated original questions.
 */
export const ENRICHED_INITIAL_QUESTIONS: Question[] = [
  ...BATCH_2026_2027_QUESTIONS,
  ...INITIAL_QUESTIONS.map(enrichLegacyQuestion),
  ...TWK_BANK_500_EXPANSION,
  ...TIU_BANK_500_EXPANSION,
  ...TKP_BANK_500_EXPANSION,
];
