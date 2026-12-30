import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAnalogyTransformSpec,
  buildMatrixProgressionSpec,
  buildRotationSequenceSpec,
  validateFiguralSpec,
} from './figuralEngine';
import {
  computeBankCoverage,
  detectOutdatedQuestions,
  generateBalancedPackageQuestions,
  validateQuestion,
  validateQuestionBank,
} from './questionValidator';
import { ENRICHED_INITIAL_QUESTIONS } from '../data/enrichedQuestionBank';
import { BATCH_2026_2027_QUESTIONS } from '../data/batch2026';

test('all 540+ enriched bank questions pass automated quality validation with zero errors', () => {
  const report = validateQuestionBank(ENRICHED_INITIAL_QUESTIONS);
  const failedDetails = Object.values(report.resultsById)
    .filter((r) => !r.valid)
    .map((r) => ({ id: r.questionId, issues: r.issues.filter((i) => i.severity === 'error') }));

  assert.equal(report.total, ENRICHED_INITIAL_QUESTIONS.length);
  assert.ok(report.total >= 500, `Expected >= 500 questions, got ${report.total}`);
  assert.equal(BATCH_2026_2027_QUESTIONS.length, 30);
  assert.deepEqual(failedDetails, [], `Validation errors found: ${JSON.stringify(failedDetails)}`);
  assert.equal(report.validCount, report.total);
  assert.equal(report.invalidCount, 0);
});

test('bank coverage matches expected 160/180/200 distribution and curriculum split', () => {
  const cov = computeBankCoverage(ENRICHED_INITIAL_QUESTIONS);
  assert.equal(cov.byCategory.TWK, 160);
  assert.equal(cov.byCategory.TIU, 180);
  assert.equal(cov.byCategory.TKP, 200);
  assert.ok(cov.hotsCount >= 80);
  assert.ok(cov.visualCount >= 18);
});

test('programmatic SVG figural engine builds unique, valid 5-option problems', () => {
  const mat = buildMatrixProgressionSpec({ correctKey: 'C', idPrefix: 't-mat' });
  const seq = buildRotationSequenceSpec({ correctKey: 'D', idPrefix: 't-seq' });
  const ana = buildAnalogyTransformSpec({ correctKey: 'B', idPrefix: 't-ana' });

  assert.equal(validateFiguralSpec(mat).valid, true);
  assert.equal(validateFiguralSpec(seq).valid, true);
  assert.equal(validateFiguralSpec(ana).valid, true);
  assert.equal(mat.cells.length, 8);
  assert.equal(seq.cells.length, 3);
  assert.equal(ana.cells.length, 3);
});

test('validator rejects invalid TKP weights, math mismatch, and forbidden claims', () => {
  const base = BATCH_2026_2027_QUESTIONS[20]; // TKP item
  const badTkp = {
    ...base,
    id: 'bad-tkp',
    options: base.options.map((o, i) => ({ ...o, score: i === 0 ? 5 : 4 })),
  };
  const tkpRes = validateQuestion(badTkp);
  assert.equal(tkpRes.valid, false);
  assert.ok(tkpRes.issues.some((i) => i.code === 'INVALID_TKP_SCORES'));

  const badMath = {
    id: 'bad-math-1',
    category: 'TIU' as const,
    subcategory: 'Persentase',
    difficulty: 'Pemula' as const,
    prompt: 'Berapakah 25% dari 240 dalam perhitungan anggaran berikut?',
    options: [
      { key: 'A' as const, text: '40', score: 0, explanation: 'Salah hitung.' },
      { key: 'B' as const, text: '50', score: 5, explanation: 'Salah sengaja untuk uji.' },
      { key: 'C' as const, text: '60', score: 0, explanation: 'Harusnya ini.' },
      { key: 'D' as const, text: '70', score: 0, explanation: 'Salah hitung.' },
      { key: 'E' as const, text: '80', score: 0, explanation: 'Salah hitung.' },
    ],
    correctKey: 'B' as const,
    detailedExplanation: 'Penjelasan pengujian validator deterministik matematika.',
    underlyingConcept: 'Persentase dasar untuk pengujian.',
    quickTip: 'Bagi empat.',
    sourceReference: 'Uji internal',
    estimatedSeconds: 30,
    status: 'Draft' as const,
    author: 'Tester',
    reviewer: '-',
    createdAt: '2026-12-25T00:00:00Z',
    updatedAt: '2026-12-25T00:00:00Z',
  };
  const mathRes = validateQuestion(badMath);
  assert.equal(mathRes.valid, false);
  assert.ok(mathRes.issues.some((i) => i.code === 'MATH_CHECK_FAILED'));

  const badIntegrity = {
    ...badMath,
    id: 'bad-int',
    prompt: 'Ini adalah bocoran soal ujian tahun depan untuk latihan.',
    correctKey: 'C' as const,
    options: badMath.options.map((o) => ({ ...o, score: o.key === 'C' ? 5 : 0 })),
  };
  const intRes = validateQuestion(badIntegrity);
  assert.equal(intRes.valid, false);
  assert.ok(intRes.issues.some((i) => i.code === 'INTEGRITY_VIOLATION'));
});

test('detectOutdatedQuestions flags SKD 2024 Analogi Verbal under KepmenPANRB 674/2026', () => {
  const affected = detectOutdatedQuestions(ENRICHED_INITIAL_QUESTIONS, 'KepmenPANRB No. 674 Tahun 2026');
  assert.ok(affected.length >= 1);
  assert.ok(affected.some((a) => a.reason.includes('Penalaran Induktif')));
});

test('generateBalancedPackageQuestions returns unique questions honoring requested counts', () => {
  const picked = generateBalancedPackageQuestions(
    ENRICHED_INITIAL_QUESTIONS,
    { TWK: 10, TIU: 10, TKP: 10 },
    'SKD_2026_2027',
    false
  );
  assert.equal(picked.length, 30);
  const uniqueIds = new Set(picked.map((q) => q.id));
  assert.equal(uniqueIds.size, 30);
});
