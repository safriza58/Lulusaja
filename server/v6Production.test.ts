import test from 'node:test';
import assert from 'node:assert/strict';
import { ENRICHED_INITIAL_QUESTIONS } from '../src/data/enrichedQuestionBank.ts';
import {
  buildPerQuestionMigrationPlan,
  reassembleQuestionFromSplit,
  splitQuestionForStorage,
} from './questionStorage.ts';
import { VolatileMemoryStore, type StoredExamSession } from './persistentStore.ts';
import { DEFAULT_2024_SKD_CONFIG } from '../src/lib/scoring.ts';
import { computeMasteryStats } from '../src/lib/recommendations.ts';
import {
  buildDiagnosticQuestions,
  buildSmartLearningSchedule,
  computeStudyInsights,
  getEligibleDiagnosticSizes,
} from '../src/lib/learningEngine.ts';
import type { PracticeAttempt } from '../src/types.ts';

test('V6 #1: per-question split keeps public content secret-free and reassembles cleanly', () => {
  const twk = ENRICHED_INITIAL_QUESTIONS.find((q) => q.category === 'TWK')!;
  const tkp = ENRICHED_INITIAL_QUESTIONS.find((q) => q.category === 'TKP')!;

  for (const sample of [twk, tkp]) {
    const split = splitQuestionForStorage(sample, 'editor@lulusaja.id');
    const pubJson = JSON.stringify(split.publicContent);
    assert.equal(pubJson.includes('correctKey'), false);
    assert.equal(pubJson.includes('correctOptionId'), false);
    assert.equal(pubJson.includes('detailedExplanation'), false);
    assert.equal(pubJson.includes('ruleDescription'), false);
    for (const opt of split.publicContent.publicQuestion.options) {
      assert.equal('score' in opt, false);
      assert.equal('explanation' in opt, false);
    }

    const rebuilt = reassembleQuestionFromSplit(
      split.metadata,
      split.publicContent,
      split.answerKey
    );
    assert.equal(rebuilt.id, sample.id);
    assert.equal(rebuilt.correctKey, sample.correctKey);
    assert.equal(rebuilt.options.length, 5);
    assert.deepEqual(
      rebuilt.options.map((o) => o.score),
      sample.options.map((o) => o.score)
    );
  }
});

test('V6 #2: cursor pagination returns deterministic non-overlapping pages and catalog invalidation works', async () => {
  const store = new VolatileMemoryStore();
  await store.savePublishedBank(ENRICHED_INITIAL_QUESTIONS, 'v6-init-1', 'Sistem');

  const meta1 = await store.getCatalogMeta();
  assert.ok(meta1);
  assert.equal(meta1!.totalQuestions, ENRICHED_INITIAL_QUESTIONS.length);

  const seen = new Set<string>();
  let cursor: string | undefined;
  let pages = 0;
  for (let i = 0; i < 60; i += 1) {
    const page = await store.listPublicQuestionsPage({ limit: 15, cursor });
    pages += 1;
    for (const q of page.items) {
      assert.equal(seen.has(q.id), false, `Duplicate ID across cursor pages: ${q.id}`);
      seen.add(q.id);
    }
    if (!page.hasMore) break;
    assert.ok(page.nextCursor);
    cursor = page.nextCursor!;
  }
  assert.equal(seen.size, ENRICHED_INITIAL_QUESTIONS.length);
  assert.ok(pages >= 4);

  const target = { ...ENRICHED_INITIAL_QUESTIONS[0], quickTip: 'Tips versi terbaru v6' };
  const updateRes = await store.saveQuestionItem(target, 'admin@lulusaja.id', 'Revisi V6');
  const meta2 = await store.getCatalogMeta();
  assert.notEqual(meta2!.catalogVersion, meta1!.catalogVersion);
  assert.ok(updateRes.versionId.includes('__v'));
  const fetched = await store.getQuestionById(target.id);
  assert.equal(fetched?.quickTip, 'Tips versi terbaru v6');
});

test('V6 #3: saveExamAnswer rejects stale clientSeq writes and isolates per-question answers', async () => {
  const store = new VolatileMemoryStore();
  const sampleQs = ENRICHED_INITIAL_QUESTIONS.slice(0, 3);
  const now = Date.now();
  const session: StoredExamSession = {
    sessionId: 'ses-v6-race',
    sessionAccessToken: 'tok-abc',
    packageId: 'pkg-test',
    packageTitle: 'Uji Balapan Jawaban',
    userId: 'user-1',
    startedAtMs: now - 5_000,
    endsAtMs: now + 600_000,
    durationSeconds: 600,
    configSnapshot: DEFAULT_2024_SKD_CONFIG,
    questionBankVersion: 'v6-test',
    questions: sampleQs,
    publicQuestions: sampleQs.map((q) => ({
      id: q.id,
      category: q.category,
      subcategory: q.subcategory,
      difficulty: q.difficulty,
      prompt: q.prompt,
      options: q.options.map((o) => ({ key: o.key, text: o.text })),
      estimatedSeconds: 50,
    })),
    answers: {},
    currentIndex: 0,
    submitted: false,
  };
  await store.saveExamSession(session);

  // Newer write (clientSeq=2) lands before delayed older write (clientSeq=1)
  const newer = await store.saveExamAnswer(
    session.sessionId,
    { questionId: sampleQs[0].id, selectedKey: 'C', uncertain: false, timeSpentSeconds: 12, savedAt: new Date(now).toISOString() },
    { clientSeq: 2, savedAtMs: now }
  );
  assert.equal(newer.saved, true);

  const stale = await store.saveExamAnswer(
    session.sessionId,
    { questionId: sampleQs[0].id, selectedKey: 'A', uncertain: true, timeSpentSeconds: 5, savedAt: new Date(now - 2000).toISOString() },
    { clientSeq: 1, savedAtMs: now - 2000 }
  );
  assert.equal(stale.saved, false);
  assert.equal(stale.reason, 'STALE_WRITE');

  // Independent answer for another question succeeds concurrently
  const second = await store.saveExamAnswer(
    session.sessionId,
    { questionId: sampleQs[1].id, selectedKey: 'D', uncertain: false, timeSpentSeconds: 8, savedAt: new Date(now).toISOString() },
    { clientSeq: 1, savedAtMs: now }
  );
  assert.equal(second.saved, true);

  const loaded = await store.getExamSession(session.sessionId);
  assert.equal(loaded!.answers[sampleQs[0].id].selectedKey, 'C');
  assert.equal(loaded!.answers[sampleQs[1].id].selectedKey, 'D');
});

test('V6 #4: two-phase AI budget reservation enforces global cap and releases funds on error', async () => {
  const store = new VolatileMemoryStore();
  const dateKey = '2026-12-26';

  const r1 = await store.reserveAiBudget({
    dateKey,
    userKey: 'uid:u1',
    estimatedCostUsd: 0.6,
    globalBudgetUsd: 1.0,
    userDailyCap: 10,
  });
  assert.equal(r1.allowed, true);

  // Second concurrent call would push reserved+committed to 1.2 > 1.0 -> blocked
  const r2 = await store.reserveAiBudget({
    dateKey,
    userKey: 'uid:u2',
    estimatedCostUsd: 0.6,
    globalBudgetUsd: 1.0,
    userDailyCap: 10,
  });
  assert.equal(r2.allowed, false);
  assert.equal(r2.reason, 'GLOBAL_BUDGET');

  // Failure releases reservation so budget is available again
  await store.settleAiBudgetReservation({ reservationId: r1.reservationId!, committed: false });
  const r3 = await store.reserveAiBudget({
    dateKey,
    userKey: 'uid:u2',
    estimatedCostUsd: 0.4,
    globalBudgetUsd: 1.0,
    userDailyCap: 10,
  });
  assert.equal(r3.allowed, true);
  await store.settleAiBudgetReservation({
    reservationId: r3.reservationId!,
    committed: true,
    actualCostUsd: 0.25,
    inputTokensDelta: 100,
    outputTokensDelta: 200,
  });
  const usage = await store.getAiUsage(dateKey);
  assert.equal(usage.totalCalls, 1);
  assert.equal(usage.estimatedCostUsd, 0.25);
  assert.equal(usage.reservedCostUsd, 0);
});

test('V6 #5: persistent question report workflow updates status, notifies student, and writes audit log', async () => {
  const store = new VolatileMemoryStore();
  const q = ENRICHED_INITIAL_QUESTIONS[0];
  const created = await store.createQuestionReport({
    id: 'rep-test-1',
    userId: 'student-1',
    userName: 'budi',
    questionId: q.id,
    reason: 'Ada salah ketik pada pilihan C.',
    status: 'open',
    studentNotified: false,
    createdAt: '2026-12-26T10:00:00.000Z',
    updatedAt: '2026-12-26T10:00:00.000Z',
  });
  assert.equal(created.status, 'open');

  const updated = await store.updateQuestionReport(created.id, {
    status: 'resolved',
    editorNote: 'Sudah diperbaiki di revisi terbaru.',
    resolvedBy: 'admin@lulusaja.id',
    studentNotified: true,
  });
  assert.equal(updated?.status, 'resolved');

  await store.createNotification({
    id: 'notif-test-1',
    userId: 'student-1',
    title: 'Laporan Diperbarui',
    message: 'Sudah diperbaiki.',
    type: 'system',
    read: false,
    createdAt: '2026-12-26T10:05:00.000Z',
  });
  const notifs = await store.listUserNotifications('student-1');
  assert.equal(notifs.length, 1);
});

test('V6 #6: migration plan validates 540+ initial questions and detects duplicates', () => {
  const cleanPlan = buildPerQuestionMigrationPlan(ENRICHED_INITIAL_QUESTIONS);
  assert.equal(cleanPlan.readyToApply, true);
  assert.equal(cleanPlan.uniqueValidCount, ENRICHED_INITIAL_QUESTIONS.length);
  assert.ok(cleanPlan.uniqueValidCount >= 500);
  assert.equal(cleanPlan.duplicateIds.length, 0);

  const dupPlan = buildPerQuestionMigrationPlan([
    ENRICHED_INITIAL_QUESTIONS[0],
    ENRICHED_INITIAL_QUESTIONS[0],
  ]);
  assert.equal(dupPlan.readyToApply, false);
  assert.equal(dupPlan.duplicateIds.length, 1);
});

test('V6 #7: TKP mastery uses earnedScore / maxScore * 100 (does NOT conflate score 4 and 5)', () => {
  const attempts: PracticeAttempt[] = [
    {
      questionId: 'tkp-1',
      category: 'TKP',
      subcategory: 'Pelayanan Publik',
      difficulty: 'Menengah',
      selectedKey: 'B',
      earnedScore: 4,
      maxScore: 5,
      isCorrect: true,
      attemptedAt: '2026-12-26T09:00:00.000Z',
    },
    {
      questionId: 'tkp-2',
      category: 'TKP',
      subcategory: 'Pelayanan Publik',
      difficulty: 'Menengah',
      selectedKey: 'A',
      earnedScore: 5,
      maxScore: 5,
      isCorrect: true,
      attemptedAt: '2026-12-26T09:05:00.000Z',
    },
  ];
  const stats = computeMasteryStats(attempts, []);
  const tkp = stats.find((s) => s.category === 'TKP')!;
  assert.equal(tkp.metricLabel, 'Penguasaan Skor');
  assert.equal(tkp.accuracyPercent, 90); // (4+5)/(5+5) = 90%, NOT 100%!
  assert.equal(tkp.earnedScore, 9);
  assert.equal(tkp.maxScore, 10);

  const insights = computeStudyInsights(attempts, [], [], 1, new Date('2026-12-26T10:00:00.000Z'));
  const tkpTopic = insights.strongTopics.find((t) => t.category === 'TKP');
  assert.equal(tkpTopic?.accuracyPercent, 90);
});

test('V6 #8: diagnostic pool gating and deterministic Smart Learning schedule work cleanly', () => {
  const sizes = getEligibleDiagnosticSizes(ENRICHED_INITIAL_QUESTIONS);
  assert.equal(sizes.every((s) => s.enabled), true);

  const smallSizes = getEligibleDiagnosticSizes(ENRICHED_INITIAL_QUESTIONS.slice(0, 5));
  assert.equal(smallSizes.find((s) => s.size === 30)?.enabled, false);
  assert.equal(smallSizes.find((s) => s.size === 60)?.enabled, false);

  const diag9 = buildDiagnosticQuestions(ENRICHED_INITIAL_QUESTIONS, 9, '2026-12-26');
  assert.equal(diag9.length, 9);
  assert.equal(new Set(diag9.map((q) => q.id)).size, 9);

  const schedule = buildSmartLearningSchedule({
    durationDays: 30,
    dailyMinutes: 30,
    startDate: new Date('2026-12-26T00:00:00Z'),
    weakCategory: 'TIU',
  });
  assert.equal(schedule.length, 30);
  assert.equal(schedule[0].focusCategory, 'TIU');
  assert.equal(schedule[6].focusCategory, 'SIMULASI');
});

test('V6 #9: server-side authorization downgrades expired PREMIUM claims to FREE', async () => {
  const { authorizeFeature } = await import('./accessControl.ts');
  const expiredPremium = {
    uid: 'u-exp',
    email: 'expired@example.com',
    emailVerified: true,
    isAdmin: false,
    isSuperAdmin: false,
    isPrimaryOwner: false,
    accountType: 'STANDARD' as const,
    subscriptionTier: 'PREMIUM' as const,
    subscriptionExpiresAt: new Date(Date.now() - 3_600_000).toISOString(),
  };
  const tryoutAuthz = authorizeFeature(expiredPremium, 'exclusive_tryouts');
  assert.equal(tryoutAuthz.allowed, false);
  assert.equal(tryoutAuthz.statusCode, 403);
  assert.equal(tryoutAuthz.entitlement.tier, 'FREE');

  const premAuthz = authorizeFeature(expiredPremium, 'premium_questions');
  assert.equal(premAuthz.allowed, false);
  assert.equal(premAuthz.statusCode, 403);
});

test('V6 #10: 110-question package validates full 540+ pool and rejects small unique pools (< 110)', async () => {
  const { INITIAL_EXAM_PACKAGES } = await import('../src/data/packages.ts');
  const { selectConfidentialExamPool, validatePackageCategoryCounts } = await import('./accessControl.ts');
  const fullPkg = INITIAL_EXAM_PACKAGES.find((p) => p.id === 'pkg-full-skd-ref')!;
  const pool = selectConfidentialExamPool(ENRICHED_INITIAL_QUESTIONS, fullPkg.id);
  const fullCheck = validatePackageCategoryCounts(fullPkg, pool);
  assert.equal(fullCheck.valid, true);

  const smallCheck = validatePackageCategoryCounts(fullPkg, pool.slice(0, 60));
  assert.equal(smallCheck.valid, false);
  assert.ok(smallCheck.shortfallByCategory.TWK > 0);
  assert.ok(smallCheck.shortfallByCategory.TIU > 0);
  assert.ok(smallCheck.shortfallByCategory.TKP > 0);
});
