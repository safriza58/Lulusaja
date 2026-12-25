import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_2024_SKD_CONFIG,
  calculateQuestionScore,
  evaluateExamSession,
  formatDurationMMSS,
  sortLeaderboardEntries,
} from './scoring';
import {
  computeNextSpacedReviewDays,
  computeUserLevel,
  evaluateAchievements,
  recommendDifficulty,
} from './recommendations';
import type { Question } from '../types';

const sampleTwk: Question = {
  id: 'twk-test-1',
  category: 'TWK',
  subcategory: 'Pancasila',
  difficulty: 'Pemula',
  prompt: 'Contoh soal TWK',
  options: [
    { key: 'A', text: 'Benar', score: 5, explanation: 'OK' },
    { key: 'B', text: 'Salah', score: 0, explanation: 'Tidak tepat' },
    { key: 'C', text: 'Salah', score: 0, explanation: 'Tidak tepat' },
    { key: 'D', text: 'Salah', score: 0, explanation: 'Tidak tepat' },
    { key: 'E', text: 'Salah', score: 0, explanation: 'Tidak tepat' },
  ],
  correctKey: 'A',
  detailedExplanation: 'Pembahasan',
  underlyingConcept: 'Konsep',
  quickTip: 'Tip',
  sourceReference: 'Referensi',
  estimatedSeconds: 45,
  status: 'Dipublikasikan',
  author: 'Tim LulusAja',
  reviewer: 'Editor',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const sampleTiu: Question = {
  ...sampleTwk,
  id: 'tiu-test-1',
  category: 'TIU',
  subcategory: 'Persentase',
  correctKey: 'C',
  options: [
    { key: 'A', text: '40', score: 0, explanation: '' },
    { key: 'B', text: '50', score: 0, explanation: '' },
    { key: 'C', text: '60', score: 5, explanation: '' },
    { key: 'D', text: '70', score: 0, explanation: '' },
    { key: 'E', text: '80', score: 0, explanation: '' },
  ],
};

const sampleTkp: Question = {
  ...sampleTwk,
  id: 'tkp-test-1',
  category: 'TKP',
  subcategory: 'Pelayanan Publik',
  correctKey: undefined,
  options: [
    { key: 'A', text: 'Opsi 1', score: 1, explanation: '' },
    { key: 'B', text: 'Opsi 2', score: 2, explanation: '' },
    { key: 'C', text: 'Opsi 3', score: 3, explanation: '' },
    { key: 'D', text: 'Opsi 4', score: 4, explanation: '' },
    { key: 'E', text: 'Opsi 5', score: 5, explanation: '' },
  ],
};

test('TWK and TIU scoring follow configurable rules', () => {
  assert.equal(calculateQuestionScore(sampleTwk, 'A', DEFAULT_2024_SKD_CONFIG), 5);
  assert.equal(calculateQuestionScore(sampleTwk, 'B', DEFAULT_2024_SKD_CONFIG), 0);
  assert.equal(calculateQuestionScore(sampleTwk, null, DEFAULT_2024_SKD_CONFIG), 0);
  assert.equal(calculateQuestionScore(sampleTiu, 'C', DEFAULT_2024_SKD_CONFIG), 5);
});

test('TKP scoring maps options from 1 to 5 and 0 when unanswered', () => {
  assert.equal(calculateQuestionScore(sampleTkp, 'A', DEFAULT_2024_SKD_CONFIG), 1);
  assert.equal(calculateQuestionScore(sampleTkp, 'C', DEFAULT_2024_SKD_CONFIG), 3);
  assert.equal(calculateQuestionScore(sampleTkp, 'E', DEFAULT_2024_SKD_CONFIG), 5);
  assert.equal(calculateQuestionScore(sampleTkp, null, DEFAULT_2024_SKD_CONFIG), 0);
});

test('evaluateExamSession calculates passing status and TKP distribution accurately', () => {
  const result = evaluateExamSession({
    resultId: 'res-1',
    sessionId: 'ses-1',
    packageId: 'pkg-1',
    packageTitle: 'Simulasi Uji',
    questions: [sampleTwk, sampleTiu, sampleTkp],
    answers: {
      'twk-test-1': { questionId: 'twk-test-1', selectedKey: 'A', uncertain: false, timeSpentSeconds: 30, savedAt: '' },
      'tiu-test-1': { questionId: 'tiu-test-1', selectedKey: 'B', uncertain: true, timeSpentSeconds: 40, savedAt: '' },
      'tkp-test-1': { questionId: 'tkp-test-1', selectedKey: 'C', uncertain: false, timeSpentSeconds: 25, savedAt: '' },
    },
    config: DEFAULT_2024_SKD_CONFIG,
    durationSeconds: 600,
    timeTakenSeconds: 95,
  });

  assert.equal(result.totalScore, 8);
  assert.equal(result.maxScore, 15);
  assert.equal(result.categories.TWK.passedThreshold, true);
  assert.equal(result.categories.TIU.passedThreshold, false);
  assert.equal(result.categories.TKP.tkpDistribution?.[3], 1);
  assert.equal(result.overallPassed, false);
  assert.equal(result.reviewedQuestions[2].isLowTkp, true);
});

test('leaderboard tie-breaking respects total -> TKP -> TIU -> TWK -> duration', () => {
  const sorted = sortLeaderboardEntries([
    {
      id: '1', userId: 'u1', publicName: 'A', packageId: 'p', province: '', city: '',
      twkScore: 100, tiuScore: 120, tkpScore: 180, totalScore: 400, durationSeconds: 5000, isPublic: true, createdAt: '',
    },
    {
      id: '2', userId: 'u2', publicName: 'B', packageId: 'p', province: '', city: '',
      twkScore: 95, tiuScore: 120, tkpScore: 185, totalScore: 400, durationSeconds: 5500, isPublic: true, createdAt: '',
    },
    {
      id: '3', userId: 'u3', publicName: 'C', packageId: 'p', province: '', city: '',
      twkScore: 110, tiuScore: 130, tkpScore: 190, totalScore: 430, durationSeconds: 5900, isPublic: true, createdAt: '',
    },
  ]);

  assert.deepEqual(sorted.map((e) => e.id), ['3', '2', '1']);
});

test('duration formatter and adaptive helpers behave predictably', () => {
  assert.equal(formatDurationMMSS(125), '02:05');
  assert.equal(formatDurationMMSS(6000), '01:40:00');
  assert.equal(recommendDifficulty(90, 5), 'Mahir');
  assert.equal(recommendDifficulty(90, 1), 'Pemula');
  assert.equal(computeNextSpacedReviewDays(0), 1);
  assert.equal(computeNextSpacedReviewDays(3), 7);
  assert.equal(computeUserLevel(450).level, 3);
  const badges = evaluateAchievements({
    totalAnswered: 12, twkCorrect: 5, tiuCorrect: 2, tkpHighScoreCount: 5,
    streakDays: 3, examCount: 1, bestImprovement: 10,
  });
  assert.equal(badges.find((b) => b.id === 'first-sim')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'master-tiu')?.unlocked, false);
});
