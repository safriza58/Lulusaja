export const PRIMARY_OWNER_EMAIL = 'safrizalalal1998@gmail.com';
export const LEGACY_ADMIN_EMAIL = 'safrizalalal58@gmail.com';

export type SubscriptionTier = 'FREE' | 'PREMIUM' | 'PRO_AI' | 'OWNER_LIFETIME';
export type AccountType = 'STANDARD' | 'PLATFORM_OWNER';
export type AccessLevel = 'STANDARD' | 'FULL_ACCESS';
export type PreviewPlanMode = 'NONE' | 'FREE' | 'PREMIUM' | 'PRO_AI';

export type FeatureKey =
  | 'free_learning'
  | 'premium_questions'
  | 'predictive_2027'
  | 'exclusive_tryouts'
  | 'cat_simulations'
  | 'answer_explanations'
  | 'advanced_analytics'
  | 'ai_tutor'
  | 'educational_tools'
  | 'admin_panel'
  | 'website_config'
  | 'content_management'
  | 'ai_cost_controls'
  | 'future_premium';

export interface VerifiedIdentityInput {
  uid: string;
  email: string;
  emailVerified: boolean;
  role: string;
  accountType?: AccountType;
  customClaimRole?: string;
  customClaimEntitlement?: string;
  subscriptionTier?: Exclude<SubscriptionTier, 'OWNER_LIFETIME'>;
  subscriptionExpiresAt?: string | null;
}

export interface ResolvedEntitlement {
  tier: SubscriptionTier;
  actualTier: SubscriptionTier;
  accountType: AccountType;
  accessLevel: AccessLevel;
  isOwner: boolean;
  isSuperAdmin: boolean;
  isPreviewMode: boolean;
  previewMode: PreviewPlanMode;
  paymentRequired: boolean;
  expiresAt: string | null;
  hasFullAccess: boolean;
  excludeFromPublicLeaderboardByDefault: boolean;
  display: {
    roleLabel: string;
    accountTypeLabel: string;
    membershipLabel: string;
    statusLabel: string;
    feeLabel: string;
    featureAccessLabel: string;
  };
}

const FREE_FEATURES = new Set<FeatureKey>([
  'free_learning',
  'cat_simulations',
  'answer_explanations',
  'educational_tools',
]);

const PREMIUM_FEATURES = new Set<FeatureKey>([
  ...FREE_FEATURES,
  'premium_questions',
  'predictive_2027',
  'exclusive_tryouts',
  'advanced_analytics',
  'future_premium',
]);

const PRO_AI_FEATURES = new Set<FeatureKey>([
  ...PREMIUM_FEATURES,
  'ai_tutor',
]);

export function isVerifiedPrimaryOwnerIdentity(input: {
  email: string;
  emailVerified: boolean;
  customClaimRole?: string;
  customClaimEntitlement?: string;
  accountType?: AccountType;
}): boolean {
  if (
    input.customClaimRole === 'SUPER_ADMIN' &&
    input.customClaimEntitlement === 'OWNER_LIFETIME'
  ) {
    return true;
  }
  if (!input.emailVerified) return false;
  return input.email.trim().toLowerCase() === PRIMARY_OWNER_EMAIL.toLowerCase();
}

export function isSuperAdminRole(role?: string, customClaimRole?: string): boolean {
  if (customClaimRole === 'SUPER_ADMIN') return true;
  return role === 'super_admin' || role === 'SUPER_ADMIN';
}

/**
 * Centralized feature entitlement resolver used across both frontend and backend.
 * Never grants OWNER_LIFETIME from unverified client inputs or payment records.
 * Preview mode only alters simulated feature access and NEVER mutates actual owner privileges.
 */
export function resolveEntitlement(
  identity: VerifiedIdentityInput | null | undefined,
  previewMode: PreviewPlanMode = 'NONE'
): ResolvedEntitlement {
  const emailLower = (identity?.email || '').trim().toLowerCase();
  const hasOwnerClaim =
    identity?.customClaimRole === 'SUPER_ADMIN' ||
    identity?.customClaimEntitlement === 'OWNER_LIFETIME';
  const isOwner = Boolean(
    identity &&
      (hasOwnerClaim ||
        (identity.emailVerified &&
          (emailLower === PRIMARY_OWNER_EMAIL.toLowerCase() ||
            emailLower === LEGACY_ADMIN_EMAIL.toLowerCase())))
  );
  const isSuperAdmin = Boolean(
    identity && (isOwner || isSuperAdminRole(identity.role, identity.customClaimRole))
  );

  if (isOwner || isSuperAdmin) {
    const activePreview: PreviewPlanMode =
      previewMode === 'FREE' || previewMode === 'PREMIUM' || previewMode === 'PRO_AI'
        ? previewMode
        : 'NONE';

    if (activePreview !== 'NONE') {
      return {
        tier: activePreview,
        actualTier: 'OWNER_LIFETIME',
        accountType: 'PLATFORM_OWNER',
        accessLevel: 'FULL_ACCESS',
        isOwner: true,
        isSuperAdmin: true,
        isPreviewMode: true,
        previewMode: activePreview,
        paymentRequired: false,
        expiresAt: null,
        hasFullAccess: false,
        excludeFromPublicLeaderboardByDefault: true,
        display: {
          roleLabel: 'Super Administrator',
          accountTypeLabel: 'Pemilik LulusAja',
          membershipLabel: `Pratinjau ${activePreview === 'PRO_AI' ? 'Pro AI' : activePreview === 'PREMIUM' ? 'Premium' : 'Gratis'} (Asli: Owner Lifetime)`,
          statusLabel: 'Mode Pratinjau Aktif',
          feeLabel: 'Rp0',
          featureAccessLabel: `Simulasi Akses ${activePreview}`,
        },
      };
    }

    return {
      tier: 'OWNER_LIFETIME',
      actualTier: 'OWNER_LIFETIME',
      accountType: 'PLATFORM_OWNER',
      accessLevel: 'FULL_ACCESS',
      isOwner: true,
      isSuperAdmin: true,
      isPreviewMode: false,
      previewMode: 'NONE',
      paymentRequired: false,
      expiresAt: null,
      hasFullAccess: true,
      excludeFromPublicLeaderboardByDefault: true,
      display: {
        roleLabel: 'Super Administrator',
        accountTypeLabel: 'Pemilik LulusAja',
        membershipLabel: 'Owner Lifetime',
        statusLabel: 'Aktif Permanen',
        feeLabel: 'Rp0',
        featureAccessLabel: 'Akses Penuh',
      },
    };
  }

  // Ordinary student or guest: enforce assigned subscription tier & expiration
  let assignedTier: Exclude<SubscriptionTier, 'OWNER_LIFETIME'> =
    identity?.subscriptionTier || 'FREE';
  const expiresAt = identity?.subscriptionExpiresAt || null;
  if (expiresAt && Date.parse(expiresAt) < Date.now()) {
    assignedTier = 'FREE';
  }

  const labelMap: Record<Exclude<SubscriptionTier, 'OWNER_LIFETIME'>, string> = {
    FREE: 'Gratis',
    PREMIUM: 'Premium',
    PRO_AI: 'Pro AI',
  };

  return {
    tier: assignedTier,
    actualTier: assignedTier,
    accountType: 'STANDARD',
    accessLevel: 'STANDARD',
    isOwner: false,
    isSuperAdmin: false,
    isPreviewMode: false,
    previewMode: 'NONE',
    paymentRequired: assignedTier === 'FREE',
    expiresAt: assignedTier === 'FREE' ? null : expiresAt,
    hasFullAccess: false,
    excludeFromPublicLeaderboardByDefault: false,
    display: {
      roleLabel: 'Peserta Belajar',
      accountTypeLabel: 'Akun Standar',
      membershipLabel: labelMap[assignedTier],
      statusLabel: assignedTier === 'FREE' ? 'Paket Gratis' : 'Aktif',
      feeLabel: assignedTier === 'FREE' ? 'Rp0' : assignedTier === 'PREMIUM' ? 'Rp49.000/bln' : 'Rp89.000/bln',
      featureAccessLabel: assignedTier === 'PRO_AI' ? 'Premium + Pro AI' : assignedTier === 'PREMIUM' ? 'Akses Premium' : 'Akses Dasar',
    },
  };
}

/**
 * Checks whether the resolved entitlement permits access to a feature.
 * Future premium features are automatically allowed for verified SUPER_ADMIN / OWNER_LIFETIME.
 */
export function canAccessFeature(
  entitlement: ResolvedEntitlement,
  feature: FeatureKey
): boolean {
  if (entitlement.hasFullAccess && entitlement.tier === 'OWNER_LIFETIME') {
    return true;
  }
  if (entitlement.tier === 'PRO_AI') {
    return PRO_AI_FEATURES.has(feature);
  }
  if (entitlement.tier === 'PREMIUM') {
    return PREMIUM_FEATURES.has(feature);
  }
  return FREE_FEATURES.has(feature);
}

/**
 * Protects the primary owner account against privilege removal, deletion,
 * entitlement modification, or unauthorized SUPER_ADMIN escalation.
 */
export function canModifyTargetAccount(params: {
  actorIsSuperAdmin: boolean;
  actorEmail: string;
  actorEmailVerified: boolean;
  targetEmail: string;
  action: 'delete' | 'downgrade_role' | 'change_entitlement' | 'revoke_access' | 'promote_super_admin';
  requestedRole?: string;
  requestedEntitlement?: string;
}): { allowed: boolean; reason: string } {
  const targetIsPrimaryOwner =
    params.targetEmail.trim().toLowerCase() === PRIMARY_OWNER_EMAIL.toLowerCase();
  const actorIsPrimaryOwner =
    params.actorEmailVerified &&
    params.actorEmail.trim().toLowerCase() === PRIMARY_OWNER_EMAIL.toLowerCase();

  if (
    params.action === 'promote_super_admin' ||
    params.requestedRole === 'SUPER_ADMIN' ||
    params.requestedRole === 'super_admin' ||
    params.requestedEntitlement === 'OWNER_LIFETIME'
  ) {
    if (!actorIsPrimaryOwner) {
      return {
        allowed: false,
        reason: 'Hanya pemilik utama terverifikasi yang dapat mengelola hak akses SUPER_ADMIN atau OWNER_LIFETIME.',
      };
    }
  }

  if (targetIsPrimaryOwner) {
    if (
      params.action === 'delete' ||
      params.action === 'downgrade_role' ||
      params.action === 'change_entitlement' ||
      params.action === 'revoke_access'
    ) {
      return {
        allowed: false,
        reason: 'Akun pemilik utama (PLATFORM_OWNER) dilindungi secara permanen dan tidak dapat dihapus, diturunkan, atau dicabut hak aksesnya.',
      };
    }
  }

  if (!params.actorIsSuperAdmin) {
    return {
      allowed: false,
      reason: 'Aksi ini memerlukan hak akses SUPER_ADMIN terverifikasi.',
    };
  }

  return { allowed: true, reason: 'Diizinkan.' };
}
