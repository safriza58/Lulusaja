import crypto from 'node:crypto';
import {
  canAccessFeature,
  resolveEntitlement,
  type FeatureKey,
  type PreviewPlanMode,
  type ResolvedEntitlement,
} from '../src/lib/entitlements.ts';
import type { VerifiedAuthUser } from './security.ts';
import {
  createJobRunId,
  executeWithRetry,
  type PersistentStore,
  type StoredJobRunRecord,
} from './persistentStore.ts';
import type { ExamCategory, ExamPackage, OptionKey, PublicExamQuestion, Question } from '../src/types.ts';

export function resolveRequestEntitlement(
  authUser: VerifiedAuthUser | undefined,
  previewMode: PreviewPlanMode = 'NONE'
): ResolvedEntitlement {
  if (!authUser) {
    return resolveEntitlement(null, 'NONE');
  }
  return resolveEntitlement(
    {
      uid: authUser.uid,
      email: authUser.email,
      emailVerified: authUser.emailVerified,
      role: authUser.isSuperAdmin ? 'super_admin' : authUser.isAdmin ? 'admin' : 'student',
      accountType: authUser.accountType,
      customClaimRole: authUser.customClaimRole,
      customClaimEntitlement: authUser.customClaimEntitlement,
      subscriptionTier: authUser.subscriptionTier,
      subscriptionExpiresAt: authUser.subscriptionExpiresAt ?? null,
    },
    authUser.isSuperAdmin ? previewMode : 'NONE'
  );
}

export function authorizeFeature(
  authUser: VerifiedAuthUser | undefined,
  feature: FeatureKey
): { allowed: boolean; statusCode: 200 | 401 | 403; entitlement: ResolvedEntitlement; reason: string } {
  const entitlement = resolveRequestEntitlement(authUser);
  if (entitlement.hasFullAccess && entitlement.tier === 'OWNER_LIFETIME') {
    return { allowed: true, statusCode: 200, entitlement, reason: 'OWNER_LIFETIME_BYPASS' };
  }
  if (!authUser) {
    return {
      allowed: false,
      statusCode: 401,
      entitlement,
      reason: 'Autentikasi diperlukan untuk mengakses fitur ini.',
    };
  }
  if (!canAccessFeature(entitlement, feature)) {
    return {
      allowed: false,
      statusCode: 403,
      entitlement,
      reason:
        feature === 'ai_tutor'
          ? 'Fitur AI Tutor memerlukan paket Pro AI aktif atau akses Owner Lifetime.'
          : 'Fitur ini memerlukan paket Premium aktif atau akses Owner Lifetime.',
    };
  }
  return { allowed: true, statusCode: 200, entitlement, reason: 'AUTHORIZED' };
}

export function authorizeExamPackage(
  pkg: ExamPackage,
  authUser: VerifiedAuthUser | undefined
): { allowed: boolean; statusCode: 200 | 401 | 403; entitlement: ResolvedEntitlement; reason: string } {
  const entitlement = resolveRequestEntitlement(authUser);
  if (!pkg.isPremium) {
    return { allowed: true, statusCode: 200, entitlement, reason: 'FREE_PACKAGE' };
  }
  return authorizeFeature(authUser, 'exclusive_tryouts');
}

/**
 * Strips all confidential answer keys, scoring weights, and explanations from a Question
 * so unsubmitted exam sessions and public catalogs never expose answers.
 */
export function sanitizeQuestionForPublic(
  q: Question,
  randomizeOptions: boolean
): { publicQuestion: PublicExamQuestion; internalQuestion: Question } {
  let optionList = q.options.map((o) => ({ ...o }));
  let figuralOptionCells = q.figuralSpec?.optionCells.map((o) => ({ ...o }));
  const keys: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];

  if (randomizeOptions && optionList.length === 5) {
    const perm = [0, 1, 2, 3, 4];
    for (let i = perm.length - 1; i > 0; i -= 1) {
      const j = crypto.randomInt(0, i + 1);
      [perm[i], perm[j]] = [perm[j], perm[i]];
    }
    let newCorrectKey: OptionKey | undefined;
    optionList = perm.map((origIdx, newIdx) => {
      const opt = optionList[origIdx];
      const newKey = keys[newIdx];
      if (q.correctKey && opt.key === q.correctKey) {
        newCorrectKey = newKey;
      }
      return { ...opt, key: newKey };
    });
    if (figuralOptionCells && figuralOptionCells.length === 5) {
      figuralOptionCells = perm.map((origIdx, newIdx) => ({
        ...figuralOptionCells![origIdx],
        key: keys[newIdx],
      }));
    }

    const remappedInternal: Question = {
      ...q,
      options: optionList,
      correctKey: newCorrectKey,
      figuralSpec:
        q.figuralSpec && figuralOptionCells
          ? { ...q.figuralSpec, optionCells: figuralOptionCells }
          : q.figuralSpec,
    };

    const publicFigural = remappedInternal.figuralSpec
      ? {
          mode: remappedInternal.figuralSpec.mode,
          cells: remappedInternal.figuralSpec.cells,
          optionCells: remappedInternal.figuralSpec.optionCells,
        }
      : undefined;

    return {
      internalQuestion: remappedInternal,
      publicQuestion: {
        id: remappedInternal.id,
        category: remappedInternal.category,
        subcategory: remappedInternal.subcategory,
        difficulty: remappedInternal.difficulty,
        prompt: remappedInternal.prompt,
        latex: remappedInternal.latex,
        tableData: remappedInternal.tableData,
        svgDiagramType: remappedInternal.svgDiagramType,
        figuralSpec: publicFigural,
        options: remappedInternal.options.map((o) => ({
          optionId: o.optionId,
          key: o.key,
          text: o.text,
        })),
        curriculumVersion: remappedInternal.curriculumVersion,
        contentOrigin: remappedInternal.contentOrigin,
        isHots: remappedInternal.isHots,
        estimatedSeconds: remappedInternal.estimatedSeconds,
      },
    };
  }

  const publicFigural = q.figuralSpec
    ? {
        mode: q.figuralSpec.mode,
        cells: q.figuralSpec.cells,
        optionCells: q.figuralSpec.optionCells,
      }
    : undefined;

  return {
    internalQuestion: q,
    publicQuestion: {
      id: q.id,
      category: q.category,
      subcategory: q.subcategory,
      difficulty: q.difficulty,
      prompt: q.prompt,
      latex: q.latex,
      tableData: q.tableData,
      svgDiagramType: q.svgDiagramType,
      figuralSpec: publicFigural,
      options: q.options.map((o) => ({ optionId: o.optionId, key: o.key, text: o.text })),
      curriculumVersion: q.curriculumVersion,
      contentOrigin: q.contentOrigin,
      isHots: q.isHots,
      estimatedSeconds: q.estimatedSeconds,
    },
  };
}

/**
 * Separates confidential exam questions (published & verified) from public/draft items.
 * Never returns Draft or Pending Review questions into an official simulation pool.
 */
export function selectConfidentialExamPool(
  bank: Question[],
  preferredPackageId?: string
): Question[] {
  const verifiedOnly = bank.filter(
    (q) =>
      (q.status === 'Published' || q.verificationStatus === 'Published' || q.verificationStatus === 'Verified') &&
      q.status !== 'Draft' &&
      q.status !== 'Pending Review'
  );
  if (preferredPackageId === 'pkg-skd-2026-terbaru') {
    return verifiedOnly.filter(
      (q) =>
        q.curriculumVersion === 'SKD_2026_2027' ||
        q.curriculumVersion === 'PREDICTIVE_PRACTICE'
    );
  }
  return verifiedOnly;
}

export function validatePackageCategoryCounts(
  pkg: ExamPackage,
  pool: Question[]
): {
  valid: boolean;
  availableByCategory: Record<ExamCategory, number>;
  shortfallByCategory: Record<ExamCategory, number>;
  message?: string;
} {
  const availableByCategory: Record<ExamCategory, number> = {
    TWK: pool.filter((q) => q.category === 'TWK').length,
    TIU: pool.filter((q) => q.category === 'TIU').length,
    TKP: pool.filter((q) => q.category === 'TKP').length,
  };
  const shortfallByCategory: Record<ExamCategory, number> = {
    TWK: Math.max(0, (pkg.countsByCategory.TWK || 0) - availableByCategory.TWK),
    TIU: Math.max(0, (pkg.countsByCategory.TIU || 0) - availableByCategory.TIU),
    TKP: Math.max(0, (pkg.countsByCategory.TKP || 0) - availableByCategory.TKP),
  };
  const hasShortfall =
    shortfallByCategory.TWK > 0 || shortfallByCategory.TIU > 0 || shortfallByCategory.TKP > 0;
  return {
    valid: !hasShortfall,
    availableByCategory,
    shortfallByCategory,
    message: hasShortfall
      ? `Bank soal terverifikasi saat ini belum mencukupi jumlah unik paket "${pkg.title}" (tersedia: ${availableByCategory.TWK} TWK, ${availableByCategory.TIU} TIU, ${availableByCategory.TKP} TKP). Soal tidak diduplikasi secara diam-diam.`
      : undefined,
  };
}

export async function runProtectedScheduledJob<T>(params: {
  store: PersistentStore;
  jobName: string;
  actor: string;
  idempotencyKey?: string;
  ttlMs?: number;
  maxRetries?: number;
  handler: (attempt: number) => Promise<{
    summary: string;
    status: 'success' | 'warning';
    changesDetected?: number;
    geminiInvoked?: boolean;
    payload: T;
  }>;
}): Promise<
  | { outcome: 'duplicate'; existingRun: StoredJobRunRecord }
  | { outcome: 'locked' }
  | { outcome: 'completed'; run: StoredJobRunRecord; payload: T }
  | { outcome: 'failed'; run: StoredJobRunRecord; error: string }
> {
  const { store, jobName, actor, idempotencyKey, ttlMs = 120_000, maxRetries = 2, handler } = params;

  if (idempotencyKey) {
    const existing = await store.findJobRunByIdempotencyKey(jobName, idempotencyKey);
    if (existing) {
      return { outcome: 'duplicate', existingRun: existing };
    }
  }

  const lockOwner = `${actor}:${crypto.randomBytes(3).toString('hex')}`;
  const acquired = await store.acquireLock(jobName, lockOwner, ttlMs);
  if (!acquired) {
    return { outcome: 'locked' };
  }

  const jobRunId = createJobRunId(jobName);
  const startedAt = new Date().toISOString();
  const baseRun: StoredJobRunRecord = {
    jobRunId,
    jobName,
    idempotencyKey,
    actor,
    status: 'running',
    attempts: 0,
    startedAt,
    summary: `Menjalankan job ${jobName}...`,
  };
  await store.saveJobRun(baseRun);

  try {
    const { result, attempts } = await executeWithRetry(handler, maxRetries, 200);
    const finishedRun: StoredJobRunRecord = {
      ...baseRun,
      status: result.status,
      attempts,
      finishedAt: new Date().toISOString(),
      changesDetected: result.changesDetected ?? 0,
      geminiInvoked: result.geminiInvoked ?? false,
      summary: result.summary,
    };
    await store.saveJobRun(finishedRun);
    return { outcome: 'completed', run: finishedRun, payload: result.payload };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const failedRun: StoredJobRunRecord = {
      ...baseRun,
      status: 'failed',
      attempts: maxRetries + 1,
      finishedAt: new Date().toISOString(),
      summary: `Job ${jobName} gagal setelah retry.`,
      error: msg,
    };
    await store.saveJobRun(failedRun);
    return { outcome: 'failed', run: failedRun, error: msg };
  } finally {
    await store.releaseLock(jobName, lockOwner);
  }
}
