import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { getApps, getApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PRIMARY_OWNER_EMAIL,
  LEGACY_ADMIN_EMAIL,
  type AccountType,
  type SubscriptionTier,
} from '../src/lib/entitlements.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const INITIAL_ADMIN_EMAIL = LEGACY_ADMIN_EMAIL;
export { PRIMARY_OWNER_EMAIL };

// Read only non-secret public projectId from firebase-applet-config.json
function readProjectId(): string {
  try {
    const cfgPath = path.resolve(__dirname, '../firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      if (cfg?.projectId && cfg.projectId !== 'remixed-project-id') {
        return String(cfg.projectId);
      }
    }
  } catch {
    // Fallback to env var if file is unavailable
  }
  return process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT || '';
}

let adminAuthReady = false;
function getAdminAuth() {
  const projectId = readProjectId();
  if (!projectId) return null;
  if (!adminAuthReady) {
    const app = getApps().length ? getApp() : initializeApp({ projectId });
    adminAuthReady = Boolean(app);
  }
  return getAuth(getApp());
}

export interface VerifiedAuthUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isPrimaryOwner: boolean;
  accountType: AccountType;
  customClaimRole?: string;
  customClaimEntitlement?: string;
  subscriptionTier: Exclude<SubscriptionTier, 'OWNER_LIFETIME'>;
  subscriptionExpiresAt?: string | null;
  authTimeSeconds?: number;
  signInProvider?: string;
}

export interface AuthenticatedRequest extends Request {
  authUser?: VerifiedAuthUser;
}

export function extractBearerToken(req: Request): string | null {
  const raw = req.headers.authorization;
  if (!raw || typeof raw !== 'string') return null;
  const match = raw.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export function isAdminIdentity(
  email: string,
  emailVerified: boolean,
  adminClaim?: boolean,
  roleClaim?: string
): boolean {
  if (roleClaim === 'SUPER_ADMIN' || adminClaim === true) {
    return true;
  }
  if (!emailVerified) return false;
  return email.trim().toLowerCase() === PRIMARY_OWNER_EMAIL.toLowerCase();
}

export function isPrimaryOwnerClaimOrVerified(
  email: string,
  emailVerified: boolean,
  roleClaim?: string,
  entitlementClaim?: string
): boolean {
  if (roleClaim === 'SUPER_ADMIN' && entitlementClaim === 'OWNER_LIFETIME') {
    return true;
  }
  if (!emailVerified) return false;
  return email.trim().toLowerCase() === PRIMARY_OWNER_EMAIL.toLowerCase();
}

/**
 * Verifies a Firebase ID token using firebase-admin (no IAM role required).
 * Uses verified server-side custom claims as the authoritative permission source.
 * Never trusts client-supplied roles or emails, and never promotes ordinary admins to SUPER_ADMIN.
 */
export async function verifyBearerIdToken(token: string): Promise<VerifiedAuthUser | null> {
  const auth = getAdminAuth();
  if (!auth || !token) return null;
  try {
    const decoded = await auth.verifyIdToken(token);
    const email = String(decoded.email || '');
    const emailVerified = decoded.email_verified === true;
    const roleClaim = typeof decoded.role === 'string' ? decoded.role : undefined;
    const entitlementClaim =
      typeof decoded.entitlement === 'string' ? decoded.entitlement : undefined;
    const adminClaim = decoded.admin === true;

    const isPrimaryOwner = isPrimaryOwnerClaimOrVerified(
      email,
      emailVerified,
      roleClaim,
      entitlementClaim
    );
    const isAdmin = isAdminIdentity(email, emailVerified, adminClaim, roleClaim);
    // Ordinary admins (admin: true without role: 'SUPER_ADMIN') must NEVER become SUPER_ADMIN.
    const isSuperAdmin = isPrimaryOwner || roleClaim === 'SUPER_ADMIN';

    const firebaseMeta = (decoded.firebase || {}) as { sign_in_provider?: string };
    const claimTier = decoded.subscriptionTier;
    const subscriptionTier: Exclude<SubscriptionTier, 'OWNER_LIFETIME'> =
      claimTier === 'PRO_AI' || claimTier === 'PREMIUM' ? claimTier : 'FREE';
    const subscriptionExpiresAt =
      typeof decoded.subscriptionExpiresAt === 'string'
        ? decoded.subscriptionExpiresAt
        : null;

    return {
      uid: decoded.uid,
      email,
      emailVerified,
      isAdmin,
      isSuperAdmin,
      isPrimaryOwner,
      accountType: isPrimaryOwner || roleClaim === 'SUPER_ADMIN' ? 'PLATFORM_OWNER' : 'STANDARD',
      customClaimRole: roleClaim,
      customClaimEntitlement: entitlementClaim,
      subscriptionTier,
      subscriptionExpiresAt,
      authTimeSeconds: typeof decoded.auth_time === 'number' ? decoded.auth_time : undefined,
      signInProvider: firebaseMeta.sign_in_provider,
    };
  } catch {
    return null;
  }
}

export async function attachOptionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractBearerToken(req);
  if (token) {
    const verified = await verifyBearerIdToken(token);
    if (verified) req.authUser = verified;
  }
  next();
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({
      error: 'Autentikasi diperlukan. Sertakan header Authorization: Bearer <Firebase ID Token>.',
    });
    return;
  }
  const verified = await verifyBearerIdToken(token);
  if (!verified) {
    res.status(401).json({
      error: 'Token autentikasi tidak valid atau telah kedaluwarsa. Silakan masuk ulang.',
    });
    return;
  }
  req.authUser = verified;
  next();
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  await requireAuth(req, res, () => {
    if (!req.authUser?.isAdmin) {
      res.status(403).json({
        error: 'Akses ditolak. Endpoint ini hanya dapat diakses oleh Administrator terverifikasi.',
      });
      return;
    }
    next();
  });
}

export async function requireSuperAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  await requireAuth(req, res, () => {
    if (!req.authUser?.isSuperAdmin) {
      res.status(403).json({
        error: 'Akses ditolak. Endpoint ini khusus untuk SUPER_ADMIN / Pemilik LulusAja.',
      });
      return;
    }
    next();
  });
}

export function hasRecentAuthentication(
  authTimeSeconds: number | undefined,
  maxAgeSeconds: number = 600
): boolean {
  if (!authTimeSeconds) return false;
  const nowSeconds = Math.floor(Date.now() / 1000);
  return nowSeconds - authTimeSeconds <= maxAgeSeconds;
}

export function safeCompareSecret(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Protects Cloud Scheduler job endpoints.
 * Requires either a configured SCHEDULER_SECRET matching `x-scheduler-secret`
 * OR a verified Cloud Scheduler / Admin bearer token.
 */
export async function requireSchedulerAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const expectedSecret = process.env.SCHEDULER_SECRET || '';
  const providedSecret = String(req.headers['x-scheduler-secret'] || '');
  if (expectedSecret && safeCompareSecret(providedSecret, expectedSecret)) {
    req.authUser = {
      uid: 'cloud-scheduler',
      email: 'scheduler@system.internal',
      emailVerified: true,
      isAdmin: true,
      isSuperAdmin: false,
      isPrimaryOwner: false,
      accountType: 'STANDARD',
      subscriptionTier: 'FREE',
    };
    next();
    return;
  }

  const token = extractBearerToken(req);
  if (token) {
    const verified = await verifyBearerIdToken(token);
    if (verified?.isAdmin) {
      req.authUser = verified;
      next();
      return;
    }
  }

  res.status(401).json({
    error:
      'Otorisasi Cloud Scheduler tidak valid. Atur SCHEDULER_SECRET (header x-scheduler-secret) atau gunakan token Administrator terverifikasi.',
  });
}

export function checkSessionAccess(params: {
  sessionUserId: string;
  sessionAccessToken: string;
  authUser?: VerifiedAuthUser;
  providedSessionToken?: string;
}): boolean {
  const { sessionUserId, sessionAccessToken, authUser, providedSessionToken } = params;
  if (authUser?.isAdmin || authUser?.isSuperAdmin) return true;
  if (sessionUserId !== 'guest' && !sessionUserId.startsWith('guest:')) {
    return Boolean(authUser && authUser.uid === sessionUserId);
  }
  if (!providedSessionToken) return false;
  return safeCompareSecret(providedSessionToken, sessionAccessToken);
}
