import test from 'node:test';
import assert from 'node:assert/strict';
import { VolatileMemoryStore } from './persistentStore';

test('VolatileMemoryStore enforces atomic 10-question daily quota without double-counting', async () => {
  const store = new VolatileMemoryStore();
  const actorKeyHash = 'actor-hash-1';
  const dateKey = '2026-12-29';

  // Consume 8 unique questions
  const first = await store.consumeDailyQuotaAtomic({
    actorKeyHash,
    actorType: 'guest',
    dateKey,
    requestedIds: ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8'],
    limit: 10,
  });
  assert.equal(first.allowedIds.length, 8);
  assert.equal(first.newlyChargedIds.length, 8);
  assert.equal(first.blockedIds.length, 0);
  assert.equal(first.usedCount, 8);
  assert.equal(first.remaining, 2);

  // Re-reading already served IDs MUST NOT consume additional quota
  const reread = await store.consumeDailyQuotaAtomic({
    actorKeyHash,
    actorType: 'guest',
    dateKey,
    requestedIds: ['q1', 'q2', 'q3'],
    limit: 10,
  });
  assert.equal(reread.allowedIds.length, 3);
  assert.equal(reread.newlyChargedIds.length, 0);
  assert.equal(reread.usedCount, 8);
  assert.equal(reread.remaining, 2);

  // Concurrent requests competing for the last 2 slots cannot exceed 10
  const [c1, c2, c3] = await Promise.all([
    store.consumeDailyQuotaAtomic({ actorKeyHash, actorType: 'guest', dateKey, requestedIds: ['q9'], limit: 10 }),
    store.consumeDailyQuotaAtomic({ actorKeyHash, actorType: 'guest', dateKey, requestedIds: ['q10'], limit: 10 }),
    store.consumeDailyQuotaAtomic({ actorKeyHash, actorType: 'guest', dateKey, requestedIds: ['q11'], limit: 10 }),
  ]);
  const allowedCount = [c1, c2, c3].filter((r) => r.allowedIds.length === 1).length;
  const blockedCount = [c1, c2, c3].filter((r) => r.blockedIds.length === 1).length;
  assert.equal(allowedCount, 2);
  assert.equal(blockedCount, 1);

  const ledger = await store.getDailyQuotaLedger(actorKeyHash, dateKey);
  assert.equal(ledger?.questionIds.length, 10);

  // Next WIB day starts fresh with 0 served
  const nextDay = await store.consumeDailyQuotaAtomic({
    actorKeyHash,
    actorType: 'guest',
    dateKey: '2026-12-30',
    requestedIds: ['q11'],
    limit: 10,
  });
  assert.equal(nextDay.allowedIds.length, 1);
  assert.equal(nextDay.usedCount, 1);
  assert.equal(nextDay.remaining, 9);
});

test('VolatileMemoryStore persists practice sessions and guards against stale clientSeq writes', async () => {
  const store = new VolatileMemoryStore();
  await store.savePracticeSession({
    sessionId: 'prac-test-1',
    sessionAccessToken: 'tok-123',
    mode: 'practice',
    userId: 'guest:abc',
    actorKeyHash: 'abc',
    actorLabel: 'Tamu',
    title: 'Latihan TWK',
    category: 'TWK',
    questionIds: ['q1', 'q2'],
    questionVersions: { q1: 1, q2: 1 },
    answers: {},
    currentIndex: 0,
    status: 'active',
    startedAtMs: 1000,
    updatedAtMs: 1000,
  });

  const newer = await store.savePracticeAnswer(
    'prac-test-1',
    {
      questionId: 'q1',
      selectedKey: 'B',
      flagged: true,
      savedAt: new Date(2000).toISOString(),
      clientSeq: 5,
    },
    1
  );
  assert.equal(newer.saved, true);

  const stale = await store.savePracticeAnswer(
    'prac-test-1',
    {
      questionId: 'q1',
      selectedKey: 'A',
      flagged: false,
      savedAt: new Date(1500).toISOString(),
      clientSeq: 3,
    },
    0
  );
  assert.equal(stale.saved, false);
  assert.equal(stale.reason, 'STALE_WRITE');

  const restored = await store.getPracticeSession('prac-test-1');
  assert.equal(restored?.answers.q1.selectedKey, 'B');
  assert.equal(restored?.answers.q1.flagged, true);
  assert.equal(restored?.currentIndex, 1);
});

test('VolatileMemoryStore guards exam answer writes against stale clientSeq and expired sessions', async () => {
  const store = new VolatileMemoryStore();
  const now = Date.now();
  await store.saveExamSession({
    sessionId: 'exam-test-1',
    sessionAccessToken: 'exam-tok-1',
    userId: 'guest:xyz',
    packageId: 'pkg-mini-30',
    packageTitle: 'Mini CAT',
    startedAtMs: now - 10_000,
    endsAtMs: now + 60_000,
    durationSeconds: 70,
    questionBankVersion: 'v1',
    configSnapshot: {
      id: 'cfg-test-1',
      year: 2024,
      label: 'Test',
      applicantCategory: 'Umum',
      description: 'Test scoring config',
      isHistoricalReference: true,
      durationMinutes: 1,
      updatedBy: 'test',
      updatedAt: new Date(now).toISOString(),
      categories: {
        TWK: { questionCount: 1, maxScore: 5, correctPoints: 5, wrongPoints: 0, unansweredPoints: 0, passingThreshold: 5 },
        TIU: { questionCount: 0, maxScore: 0, correctPoints: 5, wrongPoints: 0, unansweredPoints: 0, passingThreshold: 0 },
        TKP: { questionCount: 0, maxScore: 0, correctPoints: 5, wrongPoints: 1, unansweredPoints: 0, passingThreshold: 0 },
      },
    },
    questions: [],
    publicQuestions: [],
    answers: {},
    currentIndex: 0,
    submitted: false,
  });

  const okWrite = await store.saveExamAnswer(
    'exam-test-1',
    { questionId: 'q1', selectedKey: 'C', uncertain: true, timeSpentSeconds: 5, savedAt: new Date(now).toISOString() },
    { clientSeq: 4, savedAtMs: now, currentIndex: 0 }
  );
  assert.equal(okWrite.saved, true);

  const staleWrite = await store.saveExamAnswer(
    'exam-test-1',
    { questionId: 'q1', selectedKey: 'A', uncertain: false, timeSpentSeconds: 2, savedAt: new Date(now - 5000).toISOString() },
    { clientSeq: 2, savedAtMs: now - 5000, currentIndex: 0 }
  );
  assert.equal(staleWrite.saved, false);
  assert.equal(staleWrite.reason, 'STALE_WRITE');

  // Expired session rejects writes cleanly
  await store.saveExamSession({
    sessionId: 'exam-expired-1',
    sessionAccessToken: 'exam-tok-2',
    userId: 'guest:xyz',
    packageId: 'pkg-mini-30',
    packageTitle: 'Mini CAT Expired',
    startedAtMs: now - 120_000,
    endsAtMs: now - 10_000,
    durationSeconds: 110,
    questionBankVersion: 'v1',
    configSnapshot: {
      id: 'cfg-test-2',
      year: 2024,
      label: 'Test',
      applicantCategory: 'Umum',
      description: 'Test scoring config',
      isHistoricalReference: true,
      durationMinutes: 2,
      updatedBy: 'test',
      updatedAt: new Date(now).toISOString(),
      categories: {
        TWK: { questionCount: 1, maxScore: 5, correctPoints: 5, wrongPoints: 0, unansweredPoints: 0, passingThreshold: 5 },
        TIU: { questionCount: 0, maxScore: 0, correctPoints: 5, wrongPoints: 0, unansweredPoints: 0, passingThreshold: 0 },
        TKP: { questionCount: 0, maxScore: 0, correctPoints: 5, wrongPoints: 1, unansweredPoints: 0, passingThreshold: 0 },
      },
    },
    questions: [],
    publicQuestions: [],
    answers: {},
    currentIndex: 0,
    submitted: false,
  });

  const expiredWrite = await store.saveExamAnswer(
    'exam-expired-1',
    { questionId: 'q1', selectedKey: 'D', uncertain: false, timeSpentSeconds: 8, savedAt: new Date(now).toISOString() },
    { clientSeq: 1, savedAtMs: now, currentIndex: 0 }
  );
  assert.equal(expiredWrite.saved, false);
  assert.equal(expiredWrite.reason, 'EXPIRED');
});
