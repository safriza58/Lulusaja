import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildQuotaStatus,
  formatTimeUntilResetWib,
  getNextWibResetIso,
  getWibDateKey,
  isFull110Package,
  planQuotaConsumption,
} from './quota';

test('getWibDateKey rolls over strictly at 00:00 WIB (17:00:00Z)', () => {
  const beforeMidnight = Date.parse('2026-12-29T16:59:59.000Z');
  const atMidnight = Date.parse('2026-12-29T17:00:00.000Z');
  assert.equal(getWibDateKey(beforeMidnight), '2026-12-29');
  assert.equal(getWibDateKey(atMidnight), '2026-12-30');
});

test('getNextWibResetIso and formatTimeUntilResetWib compute exact next WIB midnight', () => {
  const nowMs = Date.parse('2026-12-29T15:30:00.000Z'); // 22:30 WIB
  const resetIso = getNextWibResetIso(nowMs);
  assert.equal(resetIso, '2026-12-29T17:00:00.000Z'); // 00:00 WIB next day
  assert.equal(formatTimeUntilResetWib(resetIso, nowMs), '1 jam 30 menit lagi (00.00 WIB)');

  const nearMidnight = Date.parse('2026-12-29T16:45:00.000Z'); // 23:45 WIB
  assert.equal(formatTimeUntilResetWib(resetIso, nearMidnight), '15 menit lagi (00.00 WIB)');
});

test('planQuotaConsumption deduplicates already served IDs and blocks past limit', () => {
  const step1 = planQuotaConsumption({
    alreadyServedIds: ['q1', 'q2', 'q3'],
    requestedIds: ['q2', 'q4', 'q4', 'q5'],
    limit: 10,
  });
  assert.deepEqual(step1.alreadyCountedIds, ['q2']);
  assert.deepEqual(step1.newIdsToCharge, ['q4', 'q5']);
  assert.deepEqual(step1.blockedIds, []);
  assert.equal(step1.remainingBefore, 7);
  assert.equal(step1.remainingAfter, 5);

  const step2 = planQuotaConsumption({
    alreadyServedIds: ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9'],
    requestedIds: ['q5', 'q10', 'q11', 'q12'],
    limit: 10,
  });
  assert.deepEqual(step2.alreadyCountedIds, ['q5']);
  assert.deepEqual(step2.newIdsToCharge, ['q10']);
  assert.deepEqual(step2.blockedIds, ['q11', 'q12']);
  assert.equal(step2.remainingAfter, 0);
});

test('isFull110Package gates official 110-question simulation cleanly', () => {
  assert.equal(isFull110Package('pkg-full-skd-ref', 30), true);
  assert.equal(isFull110Package('custom-sim', 110), true);
  assert.equal(isFull110Package('pkg-mini-30', 30), false);
});

test('buildQuotaStatus differentiates FREE vs unlimited tiers', () => {
  const freeExhausted = buildQuotaStatus({
    actorType: 'guest',
    actorKeyHash: 'abc123',
    servedCountToday: 10,
    dailyFreeLimit: 10,
    tier: 'FREE',
    nowMs: Date.parse('2026-12-29T10:00:00.000Z'),
  });
  assert.equal(freeExhausted.isUnlimited, false);
  assert.equal(freeExhausted.remaining, 0);
  assert.equal(freeExhausted.isExhausted, true);

  const prem = buildQuotaStatus({
    actorType: 'user',
    actorKeyHash: 'u123',
    servedCountToday: 42,
    dailyFreeLimit: 10,
    tier: 'PREMIUM',
    subscriptionExpiresAt: '2027-01-29T00:00:00.000Z',
  });
  assert.equal(prem.isUnlimited, true);
  assert.equal(prem.remaining, null);
  assert.equal(prem.isExhausted, false);
});
