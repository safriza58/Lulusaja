import test from 'node:test';
import assert from 'node:assert/strict';
import { ENRICHED_INITIAL_QUESTIONS } from '../src/data/enrichedQuestionBank.ts';
import { INITIAL_EXAM_PACKAGES } from '../src/data/packages.ts';
import { LEGACY_ADMIN_EMAIL, PRIMARY_OWNER_EMAIL, canModifyTargetAccount } from '../src/lib/entitlements.ts';
import { isAdminIdentity, type VerifiedAuthUser } from './security.ts';
import {
  authorizeExamPackage,
  authorizeFeature,
  runProtectedScheduledJob,
  sanitizeQuestionForPublic,
  selectConfidentialExamPool,
  validatePackageCategoryCounts,
} from './accessControl.ts';
import { VolatileMemoryStore } from './persistentStore.ts';
import { DEFAULT_2024_SKD_CONFIG } from '../src/lib/scoring.ts';

function makeUser(overrides: Partial<VerifiedAuthUser>): VerifiedAuthUser {
  return {
    uid: 'u-default',
    email: 'siswa@example.com',
    emailVerified: true,
    isAdmin: false,
    isSuperAdmin: false,
    isPrimaryOwner: false,
    accountType: 'STANDARD',
    subscriptionTier: 'FREE',
    ...overrides,
  };
}

test('V4.2 #1: ordinary administrator cannot become SUPER_ADMIN and legacy email has no implicit privilege', () => {
  const ordinaryAdmin = makeUser({
    uid: 'adm-ordinary',
    email: 'admin-biasa@lulusaja.id',
    isAdmin: true,
    isSuperAdmin: false,
    isPrimaryOwner: false,
  });

  // Legacy admin email without custom claim must NOT be implicitly treated as admin/SUPER_ADMIN
  assert.equal(isAdminIdentity(LEGACY_ADMIN_EMAIL, true, false, undefined), false);
  // Explicit admin claim grants admin only, not SUPER_ADMIN
  assert.equal(isAdminIdentity('admin-biasa@lulusaja.id', true, true, undefined), true);

  // Ordinary admin cannot promote self or others to SUPER_ADMIN or delete owner
  const promoteAttempt = canModifyTargetAccount({
    actorIsSuperAdmin: ordinaryAdmin.isSuperAdmin,
    actorEmail: ordinaryAdmin.email,
    actorEmailVerified: ordinaryAdmin.emailVerified,
    targetEmail: ordinaryAdmin.email,
    action: 'promote_super_admin',
    requestedRole: 'SUPER_ADMIN',
  });
  assert.equal(promoteAttempt.allowed, false);

  const deleteOwnerAttempt = canModifyTargetAccount({
    actorIsSuperAdmin: ordinaryAdmin.isSuperAdmin,
    actorEmail: ordinaryAdmin.email,
    actorEmailVerified: ordinaryAdmin.emailVerified,
    targetEmail: PRIMARY_OWNER_EMAIL,
    action: 'delete',
  });
  assert.equal(deleteOwnerAttempt.allowed, false);
});

test('V4.2 #2: verified primary owner gets permanent OWNER_LIFETIME access across all features', () => {
  const owner = makeUser({
    uid: 'owner-primary',
    email: PRIMARY_OWNER_EMAIL,
    emailVerified: true,
    isAdmin: true,
    isSuperAdmin: true,
    isPrimaryOwner: true,
    accountType: 'PLATFORM_OWNER',
    customClaimRole: 'SUPER_ADMIN',
    customClaimEntitlement: 'OWNER_LIFETIME',
    subscriptionTier: 'FREE',
  });

  for (const feature of ['premium_questions', 'exclusive_tryouts', 'advanced_analytics', 'ai_tutor', 'future_premium'] as const) {
    const res = authorizeFeature(owner, feature);
    assert.equal(res.allowed, true, `Owner must bypass ${feature}`);
    assert.equal(res.entitlement.tier, 'OWNER_LIFETIME');
    assert.equal(res.entitlement.paymentRequired, false);
    assert.equal(res.entitlement.expiresAt, null);
  }
});

test('V4.2 #3: premium endpoints allow PREMIUM/PRO_AI/OWNER and deny guest/FREE', () => {
  const freeUser = makeUser({ subscriptionTier: 'FREE' });
  const premiumUser = makeUser({ uid: 'u-prem', subscriptionTier: 'PREMIUM' });
  const proAiUser = makeUser({ uid: 'u-pro', subscriptionTier: 'PRO_AI' });
  const premiumPkg = INITIAL_EXAM_PACKAGES.find((p) => p.isPremium)!;

  assert.equal(authorizeFeature(undefined, 'premium_questions').statusCode, 401);
  assert.equal(authorizeFeature(freeUser, 'premium_questions').statusCode, 403);
  assert.equal(authorizeFeature(premiumUser, 'premium_questions').allowed, true);
  assert.equal(authorizeFeature(proAiUser, 'advanced_analytics').allowed, true);

  assert.equal(authorizeExamPackage(premiumPkg, undefined).statusCode, 401);
  assert.equal(authorizeExamPackage(premiumPkg, freeUser).statusCode, 403);
  assert.equal(authorizeExamPackage(premiumPkg, premiumUser).allowed, true);
});

test('V4.2 #4: Pro AI endpoint allows PRO_AI and OWNER_LIFETIME, denies guest/FREE/PREMIUM', () => {
  const freeUser = makeUser({ subscriptionTier: 'FREE' });
  const premiumUser = makeUser({ uid: 'u-prem', subscriptionTier: 'PREMIUM' });
  const proAiUser = makeUser({ uid: 'u-pro', subscriptionTier: 'PRO_AI' });
  const owner = makeUser({
    uid: 'owner-1',
    email: PRIMARY_OWNER_EMAIL,
    isAdmin: true,
    isSuperAdmin: true,
    isPrimaryOwner: true,
    accountType: 'PLATFORM_OWNER',
    customClaimRole: 'SUPER_ADMIN',
    customClaimEntitlement: 'OWNER_LIFETIME',
  });

  assert.equal(authorizeFeature(undefined, 'ai_tutor').statusCode, 401);
  assert.equal(authorizeFeature(freeUser, 'ai_tutor').statusCode, 403);
  assert.equal(authorizeFeature(premiumUser, 'ai_tutor').statusCode, 403);
  assert.equal(authorizeFeature(proAiUser, 'ai_tutor').allowed, true);
  assert.equal(authorizeFeature(owner, 'ai_tutor').allowed, true);
});

test('V4.2 #5: unauthorized subscription bypass and confidential answer leakage are blocked', () => {
  const spoofedOwner = makeUser({
    uid: 'attacker',
    email: PRIMARY_OWNER_EMAIL,
    emailVerified: false,
    isAdmin: false,
    isSuperAdmin: false,
    isPrimaryOwner: false,
    subscriptionTier: 'FREE',
  });
  assert.equal(authorizeFeature(spoofedOwner, 'ai_tutor').allowed, false);
  assert.equal(authorizeFeature(spoofedOwner, 'premium_questions').allowed, false);

  // Draft items must never enter the confidential exam pool
  const draftQ = {
    ...ENRICHED_INITIAL_QUESTIONS[0],
    id: 'draft-secret-1',
    status: 'Draft' as const,
    verificationStatus: 'Draft' as const,
  };
  const examPool = selectConfidentialExamPool([draftQ, ...ENRICHED_INITIAL_QUESTIONS]);
  assert.equal(examPool.some((q) => q.id === 'draft-secret-1'), false);

  // Sanitized public exam question must never expose correctKey, score, or explanations
  const { publicQuestion } = sanitizeQuestionForPublic(ENRICHED_INITIAL_QUESTIONS[0], true);
  assert.equal('correctKey' in publicQuestion, false);
  assert.equal('detailedExplanation' in publicQuestion, false);
  assert.equal(publicQuestion.options.every((o) => !('score' in o) && !('explanation' in o)), true);

  // Shortfall validation rejects 110-question package when verified unique pool < 110
  const full110 = INITIAL_EXAM_PACKAGES.find((p) => p.id === 'pkg-full-skd-ref')!;
  const check = validatePackageCategoryCounts(full110, examPool);
  assert.equal(check.valid, false);
  assert.ok(check.shortfallByCategory.TWK > 0 || check.shortfallByCategory.TIU > 0 || check.shortfallByCategory.TKP > 0);
});

test('V4.2 #6: persistent examination session recovers intact after simulated server restart', async () => {
  const instanceA = new VolatileMemoryStore();
  const q = ENRICHED_INITIAL_QUESTIONS[0];
  const { internalQuestion, publicQuestion } = sanitizeQuestionForPublic(q, false);

  await instanceA.saveExamSession({
    sessionId: 'ses-persist-1',
    sessionAccessToken: 'tok-secret-123',
    packageId: 'pkg-skd-kilat-gratis',
    packageTitle: 'Simulasi SKD Kilat (Gratis)',
    userId: 'uid-siswa-1',
    startedAtMs: 1_700_000_000_000,
    endsAtMs: 1_700_000_900_000,
    durationSeconds: 900,
    configSnapshot: DEFAULT_2024_SKD_CONFIG,
    questionBankVersion: 'v-2026-12-25',
    questions: [internalQuestion],
    publicQuestions: [publicQuestion],
    answers: {
      [q.id]: {
        questionId: q.id,
        selectedKey: 'A',
        uncertain: true,
        timeSpentSeconds: 25,
        savedAt: '2026-12-25T09:00:00.000Z',
      },
    },
    currentIndex: 0,
    submitted: false,
  });

  // Simulate Cloud Run restart by exporting serialized state to a brand-new store instance
  const snapshot = instanceA.exportSnapshot();
  const instanceB = new VolatileMemoryStore();
  instanceB.importSnapshot(snapshot);

  const recovered = await instanceB.getExamSession('ses-persist-1');
  assert.ok(recovered);
  assert.equal(recovered.userId, 'uid-siswa-1');
  assert.equal(recovered.answers[q.id].selectedKey, 'A');
  assert.equal(recovered.answers[q.id].uncertain, true);
  assert.equal(recovered.endsAtMs, 1_700_000_900_000);
  assert.equal(recovered.submitted, false);
});

test('V4.2 #7: persistent AI response cache survives simulated restart and respects TTL', async () => {
  const instanceA = new VolatileMemoryStore();
  await instanceA.setAiCache({
    key: 'hash-abc',
    reply: 'Penjelasan tersimpan dari cache.',
    model: 'gemini-helium',
    createdAtMs: Date.now(),
    expiresAtMs: Date.now() + 60_000,
  });
  await instanceA.setAiCache({
    key: 'hash-expired',
    reply: 'Sudah kedaluwarsa',
    model: 'gemini-helium',
    createdAtMs: Date.now() - 120_000,
    expiresAtMs: Date.now() - 1_000,
  });

  const instanceB = new VolatileMemoryStore();
  instanceB.importSnapshot(instanceA.exportSnapshot());

  const hit = await instanceB.getAiCache('hash-abc');
  assert.equal(hit?.reply, 'Penjelasan tersimpan dari cache.');
  const miss = await instanceB.getAiCache('hash-expired');
  assert.equal(miss, null);
});

test('V4.2 #8: global AI budget and per-user quotas are enforced across simulated instances', async () => {
  const dateKey = '2026-12-25';
  const instanceA = new VolatileMemoryStore();
  const r1 = await instanceA.recordAiUsage({
    dateKey,
    userKey: 'uid:u1',
    callsDelta: 1,
    costUsdDelta: 0.45,
    userCountDelta: 1,
    globalBudgetUsd: 0.5,
    userDailyCap: 5,
  });
  assert.equal(r1.allowed, true);

  // Move state to second Cloud Run instance
  const instanceB = new VolatileMemoryStore();
  instanceB.importSnapshot(instanceA.exportSnapshot());

  const r2 = await instanceB.recordAiUsage({
    dateKey,
    userKey: 'uid:u2',
    callsDelta: 1,
    costUsdDelta: 0.1,
    userCountDelta: 1,
    globalBudgetUsd: 0.5,
    userDailyCap: 5,
  });
  assert.equal(r2.allowed, false);
  assert.equal(r2.reason, 'GLOBAL_BUDGET');
});

test('V4.2 #9: scheduled jobs enforce idempotency, distributed locks, retries, and persisted records', async () => {
  const store = new VolatileMemoryStore();
  let callCount = 0;

  const first = await runProtectedScheduledJob({
    store,
    jobName: 'check-sources',
    actor: 'cloud-scheduler',
    idempotencyKey: 'sched-2026-12-25-01',
    maxRetries: 1,
    handler: async (attempt) => {
      callCount += 1;
      if (attempt === 1) throw new Error('Transient network glitch');
      return {
        summary: 'Berhasil pada percobaan ke-2',
        status: 'success',
        changesDetected: 0,
        geminiInvoked: false,
        payload: { ok: true },
      };
    },
  });
  assert.equal(first.outcome, 'completed');
  if (first.outcome === 'completed') {
    assert.equal(first.run.attempts, 2);
    assert.equal(first.run.geminiInvoked, false);
  }
  assert.equal(callCount, 2);

  // Duplicate idempotency key skips execution
  const dup = await runProtectedScheduledJob({
    store,
    jobName: 'check-sources',
    actor: 'cloud-scheduler',
    idempotencyKey: 'sched-2026-12-25-01',
    handler: async () => {
      callCount += 1;
      return { summary: 'Seharusnya tidak jalan', status: 'success', payload: { ok: true } };
    },
  });
  assert.equal(dup.outcome, 'duplicate');
  assert.equal(callCount, 2);

  // Distributed lock blocks overlapping run
  await store.acquireLock('weekly-drafts', 'inst-1', 60_000);
  const locked = await runProtectedScheduledJob({
    store,
    jobName: 'weekly-drafts',
    actor: 'inst-2',
    handler: async () => ({ summary: 'x', status: 'success', payload: {} }),
  });
  assert.equal(locked.outcome, 'locked');
});
