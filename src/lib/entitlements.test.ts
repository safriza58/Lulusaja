import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRIMARY_OWNER_EMAIL,
  LEGACY_ADMIN_EMAIL,
  resolveEntitlement,
  canAccessFeature,
  canModifyTargetAccount,
  isVerifiedPrimaryOwnerIdentity,
  isSuperAdminRole,
} from './entitlements.ts';

test('verified primary owner email receives OWNER_LIFETIME with exact Indonesian labels', () => {
  const entitlement = resolveEntitlement({
    uid: 'owner-1',
    email: PRIMARY_OWNER_EMAIL,
    emailVerified: true,
    role: 'student',
  });

  assert.equal(entitlement.tier, 'OWNER_LIFETIME');
  assert.equal(entitlement.actualTier, 'OWNER_LIFETIME');
  assert.equal(entitlement.accountType, 'PLATFORM_OWNER');
  assert.equal(entitlement.accessLevel, 'FULL_ACCESS');
  assert.equal(entitlement.isOwner, true);
  assert.equal(entitlement.isSuperAdmin, true);
  assert.equal(entitlement.isPreviewMode, false);
  assert.equal(entitlement.paymentRequired, false);
  assert.equal(entitlement.expiresAt, null);
  assert.equal(entitlement.hasFullAccess, true);
  assert.equal(entitlement.excludeFromPublicLeaderboardByDefault, true);
  assert.deepEqual(entitlement.display, {
    roleLabel: 'Super Administrator',
    accountTypeLabel: 'Pemilik LulusAja',
    membershipLabel: 'Owner Lifetime',
    statusLabel: 'Aktif Permanen',
    feeLabel: 'Rp0',
    featureAccessLabel: 'Akses Penuh',
  });
});

test('verified custom claims grant OWNER_LIFETIME even with secondary email', () => {
  assert.equal(
    isVerifiedPrimaryOwnerIdentity({
      email: 'alias@example.com',
      emailVerified: false,
      customClaimRole: 'SUPER_ADMIN',
      customClaimEntitlement: 'OWNER_LIFETIME',
    }),
    true
  );

  const entitlement = resolveEntitlement({
    uid: 'owner-claims',
    email: 'alias@example.com',
    emailVerified: false,
    role: 'student',
    customClaimRole: 'SUPER_ADMIN',
    customClaimEntitlement: 'OWNER_LIFETIME',
  });

  assert.equal(entitlement.tier, 'OWNER_LIFETIME');
  assert.equal(entitlement.hasFullAccess, true);
  assert.equal(entitlement.isSuperAdmin, true);
});

test('unverified primary owner email without custom claims is DENIED owner privileges', () => {
  assert.equal(
    isVerifiedPrimaryOwnerIdentity({
      email: PRIMARY_OWNER_EMAIL,
      emailVerified: false,
    }),
    false
  );

  const entitlement = resolveEntitlement({
    uid: 'spoof-1',
    email: PRIMARY_OWNER_EMAIL,
    emailVerified: false,
    role: 'student',
  });

  assert.equal(entitlement.tier, 'FREE');
  assert.equal(entitlement.actualTier, 'FREE');
  assert.equal(entitlement.accountType, 'STANDARD');
  assert.equal(entitlement.accessLevel, 'STANDARD');
  assert.equal(entitlement.isOwner, false);
  assert.equal(entitlement.isSuperAdmin, false);
  assert.equal(entitlement.hasFullAccess, false);
  assert.equal(entitlement.excludeFromPublicLeaderboardByDefault, false);
});

test('legacy admin email has NO implicit elevated privileges without explicit custom claims', () => {
  const unverified = resolveEntitlement({
    uid: 'legacy-unv',
    email: LEGACY_ADMIN_EMAIL,
    emailVerified: false,
    role: 'student',
  });
  assert.equal(unverified.isOwner, false);
  assert.equal(unverified.isSuperAdmin, false);
  assert.equal(unverified.tier, 'FREE');

  const verifiedWithoutClaim = resolveEntitlement({
    uid: 'legacy-v',
    email: LEGACY_ADMIN_EMAIL,
    emailVerified: true,
    role: 'admin',
  });
  assert.equal(verifiedWithoutClaim.isOwner, false);
  assert.equal(verifiedWithoutClaim.isSuperAdmin, false);
  assert.equal(verifiedWithoutClaim.tier, 'FREE');

  const withExplicitSuperAdminClaim = resolveEntitlement({
    uid: 'legacy-claim',
    email: LEGACY_ADMIN_EMAIL,
    emailVerified: true,
    role: 'SUPER_ADMIN',
    customClaimRole: 'SUPER_ADMIN',
    customClaimEntitlement: 'OWNER_LIFETIME',
  });
  assert.equal(withExplicitSuperAdminClaim.isOwner, true);
  assert.equal(withExplicitSuperAdminClaim.isSuperAdmin, true);
  assert.equal(withExplicitSuperAdminClaim.tier, 'OWNER_LIFETIME');
});

test('isSuperAdminRole identifies SUPER_ADMIN claims and role variants', () => {
  assert.equal(isSuperAdminRole('student', 'SUPER_ADMIN'), true);
  assert.equal(isSuperAdminRole('SUPER_ADMIN'), true);
  assert.equal(isSuperAdminRole('super_admin'), true);
  assert.equal(isSuperAdminRole('admin'), false);
  assert.equal(isSuperAdminRole('student'), false);
});

test('canAccessFeature grants ALL current and future features for OWNER_LIFETIME and gates standard tiers', () => {
  const owner = resolveEntitlement({
    uid: 'owner-1',
    email: PRIMARY_OWNER_EMAIL,
    emailVerified: true,
    role: 'SUPER_ADMIN',
  });
  assert.equal(canAccessFeature(owner, 'free_learning'), true);
  assert.equal(canAccessFeature(owner, 'premium_questions'), true);
  assert.equal(canAccessFeature(owner, 'ai_tutor'), true);
  assert.equal(canAccessFeature(owner, 'admin_panel'), true);
  assert.equal(canAccessFeature(owner, 'ai_cost_controls'), true);
  assert.equal(canAccessFeature(owner, 'future_premium'), true);

  const freeUser = resolveEntitlement({
    uid: 'free-1',
    email: 'siswa@example.com',
    emailVerified: true,
    role: 'student',
    subscriptionTier: 'FREE',
  });
  assert.equal(canAccessFeature(freeUser, 'free_learning'), true);
  assert.equal(canAccessFeature(freeUser, 'premium_questions'), false);
  assert.equal(canAccessFeature(freeUser, 'ai_tutor'), false);
  assert.equal(canAccessFeature(freeUser, 'admin_panel'), false);

  const premiumUser = resolveEntitlement({
    uid: 'prem-1',
    email: 'premium@example.com',
    emailVerified: true,
    role: 'student',
    subscriptionTier: 'PREMIUM',
    subscriptionExpiresAt: new Date(Date.now() + 86_400_000).toISOString(),
  });
  assert.equal(canAccessFeature(premiumUser, 'premium_questions'), true);
  assert.equal(canAccessFeature(premiumUser, 'future_premium'), true);
  assert.equal(canAccessFeature(premiumUser, 'ai_tutor'), false);
  assert.equal(canAccessFeature(premiumUser, 'admin_panel'), false);

  const proAiUser = resolveEntitlement({
    uid: 'pro-1',
    email: 'pro@example.com',
    emailVerified: true,
    role: 'student',
    subscriptionTier: 'PRO_AI',
    subscriptionExpiresAt: new Date(Date.now() + 86_400_000).toISOString(),
  });
  assert.equal(canAccessFeature(proAiUser, 'premium_questions'), true);
  assert.equal(canAccessFeature(proAiUser, 'ai_tutor'), true);
  assert.equal(canAccessFeature(proAiUser, 'admin_panel'), false);
});

test('preview mode simulates plan restrictions without mutating actual owner privileges', () => {
  const freePreview = resolveEntitlement(
    {
      uid: 'owner-1',
      email: PRIMARY_OWNER_EMAIL,
      emailVerified: true,
      role: 'SUPER_ADMIN',
    },
    'FREE'
  );
  assert.equal(freePreview.isPreviewMode, true);
  assert.equal(freePreview.previewMode, 'FREE');
  assert.equal(freePreview.tier, 'FREE');
  assert.equal(freePreview.actualTier, 'OWNER_LIFETIME');
  assert.equal(freePreview.isSuperAdmin, true);
  assert.equal(freePreview.isOwner, true);
  assert.equal(freePreview.paymentRequired, false);
  assert.equal(freePreview.hasFullAccess, false);
  assert.equal(freePreview.excludeFromPublicLeaderboardByDefault, true);
  assert.equal(canAccessFeature(freePreview, 'premium_questions'), false);
  assert.equal(canAccessFeature(freePreview, 'ai_tutor'), false);

  const premiumPreview = resolveEntitlement(
    {
      uid: 'owner-1',
      email: PRIMARY_OWNER_EMAIL,
      emailVerified: true,
      role: 'SUPER_ADMIN',
    },
    'PREMIUM'
  );
  assert.equal(premiumPreview.tier, 'PREMIUM');
  assert.equal(premiumPreview.actualTier, 'OWNER_LIFETIME');
  assert.equal(canAccessFeature(premiumPreview, 'premium_questions'), true);
  assert.equal(canAccessFeature(premiumPreview, 'ai_tutor'), false);

  const proPreview = resolveEntitlement(
    {
      uid: 'owner-1',
      email: PRIMARY_OWNER_EMAIL,
      emailVerified: true,
      role: 'SUPER_ADMIN',
    },
    'PRO_AI'
  );
  assert.equal(proPreview.tier, 'PRO_AI');
  assert.equal(proPreview.actualTier, 'OWNER_LIFETIME');
  assert.equal(canAccessFeature(proPreview, 'ai_tutor'), true);
  assert.equal(canAccessFeature(proPreview, 'admin_panel'), false);
});

test('ordinary expired subscription downgrades cleanly to FREE', () => {
  const expired = resolveEntitlement({
    uid: 'exp-1',
    email: 'expired@example.com',
    emailVerified: true,
    role: 'student',
    subscriptionTier: 'PRO_AI',
    subscriptionExpiresAt: new Date(Date.now() - 86_400_000).toISOString(),
  });
  assert.equal(expired.tier, 'FREE');
  assert.equal(expired.actualTier, 'FREE');
  assert.equal(expired.paymentRequired, true);
  assert.equal(expired.expiresAt, null);
  assert.equal(canAccessFeature(expired, 'ai_tutor'), false);
  assert.equal(canAccessFeature(expired, 'premium_questions'), false);
});

test('canModifyTargetAccount protects primary owner account and blocks unauthorized SUPER_ADMIN escalation', () => {
  const actions: Array<'delete' | 'downgrade_role' | 'change_entitlement' | 'revoke_access'> = [
    'delete',
    'downgrade_role',
    'change_entitlement',
    'revoke_access',
  ];

  for (const action of actions) {
    const res = canModifyTargetAccount({
      actorIsSuperAdmin: false,
      actorEmail: 'admin-biasa@example.com',
      actorEmailVerified: true,
      targetEmail: PRIMARY_OWNER_EMAIL,
      action,
    });
    assert.equal(res.allowed, false, `Ordinary admin should not perform ${action} on owner`);

    const evenSuperAdmin = canModifyTargetAccount({
      actorIsSuperAdmin: true,
      actorEmail: PRIMARY_OWNER_EMAIL,
      actorEmailVerified: true,
      targetEmail: PRIMARY_OWNER_EMAIL,
      action,
    });
    assert.equal(evenSuperAdmin.allowed, false, `Primary owner account must remain protected from ${action}`);
  }

  const nonOwnerPromote = canModifyTargetAccount({
    actorIsSuperAdmin: true,
    actorEmail: 'admin-lain@example.com',
    actorEmailVerified: true,
    targetEmail: 'teman@example.com',
    action: 'promote_super_admin',
    requestedRole: 'SUPER_ADMIN',
    requestedEntitlement: 'OWNER_LIFETIME',
  });
  assert.equal(nonOwnerPromote.allowed, false);

  const ownerPromote = canModifyTargetAccount({
    actorIsSuperAdmin: true,
    actorEmail: PRIMARY_OWNER_EMAIL,
    actorEmailVerified: true,
    targetEmail: 'staf@example.com',
    action: 'promote_super_admin',
    requestedRole: 'SUPER_ADMIN',
  });
  assert.equal(ownerPromote.allowed, true);
});
