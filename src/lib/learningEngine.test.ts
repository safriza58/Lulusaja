import test from 'node:test';
import assert from 'node:assert/strict';
import { ENRICHED_INITIAL_QUESTIONS } from '../data/enrichedQuestionBank';
import {
  buildDailyChallengeQuestions,
  buildLearningRoadmap,
  buildMistakeNotebook,
  canClaimDailyReward,
  computeStudyInsights,
  DEFAULT_ONBOARDING_PREFS,
  selectPracticeRoundBatch,
} from './learningEngine';
import type { PracticeAttempt } from '../types';

test('buildDailyChallengeQuestions returns 10 balanced unique verified questions and prioritizes mistakes', () => {
  const targetMistakeId = ENRICHED_INITIAL_QUESTIONS.find((q) => q.category === 'TIU')!.id;
  const attempts: PracticeAttempt[] = [
    {
      questionId: targetMistakeId,
      category: 'TIU',
      subcategory: 'Persentase',
      difficulty: 'Menengah',
      selectedKey: 'A',
      earnedScore: 0,
      maxScore: 5,
      isCorrect: false,
      attemptedAt: '2026-12-24T10:00:00.000Z',
    },
  ];

  const selected = buildDailyChallengeQuestions(
    ENRICHED_INITIAL_QUESTIONS,
    attempts,
    [targetMistakeId],
    '2026-12-25',
    10
  );

  assert.equal(selected.length, 10);
  const uniqueIds = new Set(selected.map((q) => q.id));
  assert.equal(uniqueIds.size, 10);
  assert.ok(uniqueIds.has(targetMistakeId), 'Expected mistake question to be prioritized in daily challenge');
  assert.equal(selected.filter((q) => q.category === 'TWK').length, 3);
  assert.equal(selected.filter((q) => q.category === 'TIU').length, 4);
  assert.equal(selected.filter((q) => q.category === 'TKP').length, 3);
});

test('canClaimDailyReward prevents duplicate daily rewards on the same date', () => {
  const baseState = {
    dateKey: '2026-12-25',
    questionIds: ['q1'],
    answers: {},
    completedAt: '2026-12-25T11:00:00.000Z',
  };
  assert.equal(canClaimDailyReward(baseState, '2026-12-25'), true);
  assert.equal(
    canClaimDailyReward({ ...baseState, rewardClaimedDate: '2026-12-25' }, '2026-12-25'),
    false
  );
  assert.equal(canClaimDailyReward(baseState, '2026-12-26'), false);
});

test('buildMistakeNotebook collects TWK/TIU errors, low TKP scores, repeated errors, and bookmarks', () => {
  const twkQ = ENRICHED_INITIAL_QUESTIONS.find((q) => q.category === 'TWK')!;
  const tkpQ = ENRICHED_INITIAL_QUESTIONS.find((q) => q.category === 'TKP')!;
  const bookmarkQ = ENRICHED_INITIAL_QUESTIONS.find((q) => q.category === 'TIU')!;

  const attempts: PracticeAttempt[] = [
    {
      questionId: twkQ.id,
      category: 'TWK',
      subcategory: twkQ.subcategory,
      difficulty: twkQ.difficulty,
      selectedKey: 'A',
      earnedScore: 0,
      maxScore: 5,
      isCorrect: false,
      attemptedAt: '2026-12-23T08:00:00.000Z',
    },
    {
      questionId: twkQ.id,
      category: 'TWK',
      subcategory: twkQ.subcategory,
      difficulty: twkQ.difficulty,
      selectedKey: 'B',
      earnedScore: 0,
      maxScore: 5,
      isCorrect: false,
      attemptedAt: '2026-12-24T08:00:00.000Z',
    },
    {
      questionId: tkpQ.id,
      category: 'TKP',
      subcategory: tkpQ.subcategory,
      difficulty: tkpQ.difficulty,
      selectedKey: 'C',
      earnedScore: 2,
      maxScore: 5,
      isCorrect: false,
      attemptedAt: '2026-12-24T09:00:00.000Z',
    },
  ];

  const entries = buildMistakeNotebook(
    ENRICHED_INITIAL_QUESTIONS,
    attempts,
    [],
    [twkQ.id, tkpQ.id],
    [bookmarkQ.id],
    new Date('2026-12-25T12:00:00.000Z').getTime()
  );

  const twkEntry = entries.find((e) => e.questionId === twkQ.id);
  const tkpEntry = entries.find((e) => e.questionId === tkpQ.id);
  const bmEntry = entries.find((e) => e.questionId === bookmarkQ.id);

  assert.ok(twkEntry);
  assert.equal(twkEntry!.mistakeCount, 2);
  assert.equal(twkEntry!.reason, 'Salah TWK');
  assert.equal(twkEntry!.masteryStatus, 'Perlu Penguatan');

  assert.ok(tkpEntry);
  assert.equal(tkpEntry!.reason, 'Skor TKP Rendah');

  assert.ok(bmEntry);
  assert.equal(bmEntry!.reason, 'Tersimpan');
  assert.equal(bmEntry!.isBookmarked, true);
});

test('buildLearningRoadmap tracks all 8 guided steps accurately', () => {
  const roadmap = buildLearningRoadmap(
    { ...DEFAULT_ONBOARDING_PREFS, completed: true, diagnosticCompletedAt: '2026-12-25T00:00:00Z', diagnosticScorePercent: 60 },
    [],
    [],
    2,
    ['mod-1', 'mod-2']
  );

  assert.equal(roadmap.length, 8);
  assert.equal(roadmap[0].status, 'completed');
  assert.equal(roadmap[1].status, 'completed');
  assert.equal(roadmap[2].status, 'current');
  assert.equal(roadmap[7].status, 'upcoming');
});

test('computeStudyInsights provides honest empty readiness for new users and real metrics for active users', () => {
  const empty = computeStudyInsights([], [], [], 0, new Date('2026-12-25T12:00:00.000Z'));
  assert.equal(empty.readinessScorePercent, 0);
  assert.equal(empty.readinessLabel, 'Belum Cukup Data');
  assert.ok(empty.readinessDisclaimer.includes('bukan jaminan'));

  const attempts: PracticeAttempt[] = Array.from({ length: 8 }, (_, idx) => ({
    questionId: `q-${idx}`,
    category: idx % 2 === 0 ? 'TWK' : 'TIU',
    subcategory: idx % 2 === 0 ? 'Pancasila' : 'Penalaran Induktif',
    difficulty: 'Menengah',
    selectedKey: 'A',
    earnedScore: idx < 6 ? 5 : 0,
    maxScore: 5,
    isCorrect: idx < 6,
    attemptedAt: '2026-12-25T10:00:00.000Z',
  }));
  const active = computeStudyInsights(attempts, [], [], 3, new Date('2026-12-25T12:00:00.000Z'));
  assert.ok(active.readinessScorePercent > 0);
  assert.notEqual(active.readinessLabel, 'Belum Cukup Data');
  assert.equal(active.activeDaysLast7, 1);
});

test('selectPracticeRoundBatch supplies strictly unseen non-overlapping batches until exhausted, then wraps without repeating the last round', () => {
  const pool = ENRICHED_INITIAL_QUESTIONS.slice(0, 60);
  const first = selectPracticeRoundBatch({
    eligibleQuestions: pool,
    batchSize: 20,
    completedHistoryIds: [],
    lastCompletedBatchIds: [],
  });
  assert.equal(first.questionIds.length, 20);
  assert.equal(first.exhaustedPoolReset, false);

  const second = selectPracticeRoundBatch({
    eligibleQuestions: pool,
    batchSize: 20,
    completedHistoryIds: first.questionIds,
    lastCompletedBatchIds: first.questionIds,
  });
  assert.equal(second.questionIds.length, 20);
  assert.equal(second.exhaustedPoolReset, false);
  const overlap12 = second.questionIds.filter((id) => first.questionIds.includes(id));
  assert.equal(overlap12.length, 0);

  const third = selectPracticeRoundBatch({
    eligibleQuestions: pool,
    batchSize: 20,
    completedHistoryIds: [...first.questionIds, ...second.questionIds],
    lastCompletedBatchIds: second.questionIds,
  });
  assert.equal(third.questionIds.length, 20);
  assert.equal(third.exhaustedPoolReset, false);
  const overlapWithHistory = third.questionIds.filter(
    (id) => first.questionIds.includes(id) || second.questionIds.includes(id)
  );
  assert.equal(overlapWithHistory.length, 0);

  // Pool of 60 exhausted -> fourth round resets cycle while guaranteeing ZERO overlap with third round
  const fourth = selectPracticeRoundBatch({
    eligibleQuestions: pool,
    batchSize: 20,
    completedHistoryIds: [...first.questionIds, ...second.questionIds, ...third.questionIds],
    lastCompletedBatchIds: third.questionIds,
  });
  assert.equal(fourth.questionIds.length, 20);
  assert.equal(fourth.exhaustedPoolReset, true);
  const overlap34 = fourth.questionIds.filter((id) => third.questionIds.includes(id));
  assert.equal(overlap34.length, 0);
});

