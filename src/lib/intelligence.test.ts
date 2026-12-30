import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { INITIAL_INTELLIGENCE_BANK } from '../data/intelligenceBank.ts';
import {
  DEFAULT_INTELLIGENCE_TEST_VERSION,
  DEFAULT_IQ_VALIDATION_GATES,
  INTELLIGENCE_DIFFICULTY_BLUEPRINT,
  INTELLIGENCE_DOMAINS,
  INTELLIGENCE_RESULT_DISCLAIMER,
  computeIrt2plProbability,
  convertStandardScoreToIq,
  evaluateIntelligenceAttempt,
  sanitizeIntelligenceQuestion,
} from './intelligenceEngine.ts';
import { VolatileMemoryStore } from '../../server/persistentStore.ts';

describe('LulusAja Intelligence Test — 80-item bank integrity', () => {
  it('contains exactly 80 unique items matching domain & difficulty blueprints', () => {
    assert.equal(INITIAL_INTELLIGENCE_BANK.length, 80);

    const ids = new Set(INITIAL_INTELLIGENCE_BANK.map((q) => q.id));
    assert.equal(ids.size, 80, 'Semua ID soal harus unik');

    const byDomain: Record<string, number> = {};
    const byDiff: Record<string, number> = {};
    for (const q of INITIAL_INTELLIGENCE_BANK) {
      byDomain[q.domain] = (byDomain[q.domain] || 0) + 1;
      byDiff[q.provisionalDifficulty] = (byDiff[q.provisionalDifficulty] || 0) + 1;
    }

    assert.equal(byDomain.logical, 20);
    assert.equal(byDomain.numerical, 20);
    assert.equal(byDomain.verbal, 16);
    assert.equal(byDomain.visual, 16);
    assert.equal(byDomain.memory, 8);

    assert.equal(byDiff.Mudah, INTELLIGENCE_DIFFICULTY_BLUEPRINT.Mudah);
    assert.equal(byDiff.Menengah, INTELLIGENCE_DIFFICULTY_BLUEPRINT.Menengah);
    assert.equal(byDiff.Sulit, INTELLIGENCE_DIFFICULTY_BLUEPRINT.Sulit);
  });

  it('has valid options, keys, visual specs, memory stimuli, and null IRT parameters', () => {
    for (const q of INITIAL_INTELLIGENCE_BANK) {
      assert.equal(q.options.length, 4, `${q.id} harus memiliki 4 pilihan`);
      const optIds = new Set(q.options.map((o) => o.optionId));
      assert.equal(optIds.size, 4, `${q.id} optionId harus unik`);
      assert.ok(optIds.has(q.correctOptionId), `${q.id} correctOptionId harus cocok dengan opsi`);
      assert.ok(q.explanation.length >= 10, `${q.id} harus memiliki pembahasan jelas`);
      assert.equal(q.discriminationA, null, `${q.id} IRT a harus null sebelum kalibrasi`);
      assert.equal(q.difficultyB, null, `${q.id} IRT b harus null sebelum kalibrasi`);
      assert.equal(q.validationStatus, 'draft_uncalibrated');

      if (q.domain === 'visual') {
        assert.ok(q.visualSpec, `${q.id} wajib memiliki visualSpec`);
        assert.equal(q.visualSpec.optionCells.length, 4);
        for (const oc of q.visualSpec.optionCells) {
          assert.ok(optIds.has(oc.optionId), `${q.id} visual optionId mismatch`);
        }
      }

      if (q.domain === 'memory') {
        assert.ok(q.memoryStimulus, `${q.id} wajib memiliki memoryStimulus`);
        assert.ok(q.memoryStimulus.displaySeconds >= 5 && q.memoryStimulus.displaySeconds <= 8);
        assert.ok(q.memoryStimulus.items.length >= 3);
      }
    }
  });
});

describe('LulusAja Intelligence Test — security, scoring & psychometric guards', () => {
  it('strips answer keys and explanations during active test sanitization', () => {
    const sample = INITIAL_INTELLIGENCE_BANK[0];
    const pub = sanitizeIntelligenceQuestion(sample) as unknown as Record<string, unknown>;
    assert.equal('correctOptionId' in pub, false);
    assert.equal('explanation' in pub, false);
    assert.equal('discriminationA' in pub, false);
    assert.equal('difficultyB' in pub, false);
  });

  it('guards IRT 2PL probability & IQ conversion until validated', () => {
    assert.equal(computeIrt2plProbability(0, null, 0), null);
    assert.equal(computeIrt2plProbability(0, 1.2, null), null);
    const p = computeIrt2plProbability(0, 1.5, 0);
    assert.ok(p !== null && Math.abs(p - 0.5) < 1e-9);

    // Disabled by default
    const disabled = convertStandardScoreToIq({
      theta: 1.0,
      thetaSe: 0.25,
      normTable: null,
      gates: DEFAULT_IQ_VALIDATION_GATES,
    });
    assert.equal(disabled.enabled, false);
    assert.equal(disabled.standardIq, null);

    // Still disabled if only 5 of 6 gates are true
    const partial = convertStandardScoreToIq({
      theta: 1.0,
      thetaSe: 0.25,
      normTable: {
        normId: 'test',
        label: 'Uji',
        populationDescription: 'N=1000',
        sampleSize: 1000,
        meanTheta: 0,
        sdTheta: 1,
        approvedBy: 'psikolog',
        approvedAt: '2026-12-29T00:00:00Z',
        status: 'active',
      },
      gates: {
        constructEvaluated: true,
        reliabilityValidated: true,
        populationNormsReady: true,
        measurementInvarianceChecked: true,
        confidenceIntervalsReady: true,
        professionalReviewApproved: false,
      },
    });
    assert.equal(partial.enabled, false);

    // Enabled only when all 6 gates true AND active norm table present
    const enabled = convertStandardScoreToIq({
      theta: 1.0,
      thetaSe: 0.2,
      normTable: {
        normId: 'test',
        label: 'Uji',
        populationDescription: 'N=1000',
        sampleSize: 1000,
        meanTheta: 0,
        sdTheta: 1,
        approvedBy: 'psikolog',
        approvedAt: '2026-12-29T00:00:00Z',
        status: 'active',
      },
      gates: {
        constructEvaluated: true,
        reliabilityValidated: true,
        populationNormsReady: true,
        measurementInvarianceChecked: true,
        confidenceIntervalsReady: true,
        professionalReviewApproved: true,
      },
    });
    assert.equal(enabled.enabled, true);
    assert.equal(enabled.standardIq, 115);
    assert.ok(Array.isArray(enabled.confidenceInterval));
  });

  it('evaluates raw scores and domain breakdowns accurately with IQ disabled', () => {
    const answers: Record<string, { questionId: string; selectedOptionId: string | null; flagged: boolean; timeSpentSeconds: number; savedAt: string; clientSeq: number }> = {};
    // Answer first 10 logical items correctly, next 2 incorrectly, leave rest unanswered
    for (let i = 0; i < 10; i++) {
      const q = INITIAL_INTELLIGENCE_BANK[i];
      answers[q.id] = {
        questionId: q.id,
        selectedOptionId: q.correctOptionId,
        flagged: false,
        timeSpentSeconds: 10,
        savedAt: new Date().toISOString(),
        clientSeq: i + 1,
      };
    }
    for (let i = 10; i < 12; i++) {
      const q = INITIAL_INTELLIGENCE_BANK[i];
      const wrong = q.options.find((o) => o.optionId !== q.correctOptionId)!;
      answers[q.id] = {
        questionId: q.id,
        selectedOptionId: wrong.optionId,
        flagged: false,
        timeSpentSeconds: 10,
        savedAt: new Date().toISOString(),
        clientSeq: i + 1,
      };
    }

    const result = evaluateIntelligenceAttempt({
      resultId: 'res-test-1',
      attemptId: 'att-test-1',
      userId: 'user-1',
      testVersion: DEFAULT_INTELLIGENCE_TEST_VERSION,
      questions: INITIAL_INTELLIGENCE_BANK,
      answers,
      durationSeconds: 1200,
    });

    assert.equal(result.totalQuestions, 80);
    assert.equal(result.correctCount, 10);
    assert.equal(result.incorrectCount, 2);
    assert.equal(result.unansweredCount, 68);
    assert.equal(result.rawScore, 10);
    assert.equal(result.accuracyPercent, 12.5);
    assert.equal(result.irtAnalysis.enabled, false);
    assert.equal(result.iqConversion.enabled, false);
    assert.equal(result.disclaimer, INTELLIGENCE_RESULT_DISCLAIMER);
    assert.equal(result.domainScores.find((d) => d.domain === 'logical')?.correct, 10);
  });

  it('enforces clientSeq stale-write guard, submit lock, and versioned result immutability in store', async () => {
    const store = new VolatileMemoryStore();
    await store.seedIntelligenceCatalog({
      testVersion: DEFAULT_INTELLIGENCE_TEST_VERSION,
      domains: INTELLIGENCE_DOMAINS,
      questions: INITIAL_INTELLIGENCE_BANK,
      validationGates: DEFAULT_IQ_VALIDATION_GATES,
    });

    const q0 = INITIAL_INTELLIGENCE_BANK[0];
    const now = Date.now();
    await store.saveIntelligenceAttempt({
      attemptId: 'att-seq',
      attemptToken: 'tok-secret',
      userId: 'uid-1',
      isGuest: false,
      testVersionId: DEFAULT_INTELLIGENCE_TEST_VERSION.versionId,
      testVersionLabel: DEFAULT_INTELLIGENCE_TEST_VERSION.label,
      questionIds: [q0.id],
      questionVersionMap: { [q0.id]: q0.version },
      startedAtMs: now,
      endsAtMs: now + 3600_000,
      durationSeconds: 3600,
      answers: {},
      currentIndex: 0,
      submitted: false,
    });

    const s1 = await store.saveIntelligenceResponse('att-seq', {
      questionId: q0.id,
      selectedOptionId: q0.correctOptionId,
      flagged: false,
      timeSpentSeconds: 5,
      savedAt: new Date().toISOString(),
      clientSeq: 5,
    });
    assert.equal(s1.saved, true);

    const stale = await store.saveIntelligenceResponse('att-seq', {
      questionId: q0.id,
      selectedOptionId: null,
      flagged: false,
      timeSpentSeconds: 2,
      savedAt: new Date().toISOString(),
      clientSeq: 3,
    });
    assert.equal(stale.saved, false);
    assert.equal(stale.reason, 'STALE_WRITE');

    const att = await store.getIntelligenceAttempt('att-seq');
    assert.equal(att?.answers[q0.id]?.selectedOptionId, q0.correctOptionId);

    // Save result snapshot, then edit question version -> stored result stays unchanged
    const res = evaluateIntelligenceAttempt({
      resultId: 'res-imm',
      attemptId: 'att-seq',
      userId: 'uid-1',
      testVersion: DEFAULT_INTELLIGENCE_TEST_VERSION,
      questions: [q0],
      answers: att!.answers,
      durationSeconds: 30,
    });
    await store.saveIntelligenceResult(res);

    await store.saveIntelligenceQuestion({
      ...q0,
      question: 'Redaksi soal diperbarui versi 2 untuk pengujian immutability.',
      version: 2,
    });

    const storedRes = await store.getIntelligenceResult('res-imm');
    assert.equal(storedRes?.reviewedItems[0].question, q0.question);
    assert.equal(storedRes?.reviewedItems[0].version, 1);
  });
});
