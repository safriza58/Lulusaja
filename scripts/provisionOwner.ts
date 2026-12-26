/**
 * One-time secure owner provisioning script for Firebase Auth custom claims.
 *
 * IMPORTANT:
 * - Never hardcode passwords or commit service account keys.
 * - Requires a Google Cloud project with IAM / billing enabled (not Starter Tier).
 * - Never marks an unverified email as verified automatically.
 * - Preserves unrelated existing custom claims on the target user.
 * - Requires explicit EXPECTED_OWNER_UID match when provided.
 *
 * Usage:
 *   export GOOGLE_APPLICATION_CREDENTIALS="/path/to/service-account.json"
 *   export OWNER_EMAIL="safrizalalal1998@gmail.com"
 *   export EXPECTED_OWNER_UID="<firebase-uid-verified-in-console>"
 *   npx tsx scripts/provisionOwner.ts
 */
import { initializeApp, applicationDefault, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const OWNER_EMAIL = (process.env.OWNER_EMAIL || 'safrizalalal1998@gmail.com').trim().toLowerCase();
const EXPECTED_OWNER_UID = (process.env.EXPECTED_OWNER_UID || '').trim();
const DRY_RUN = process.argv.includes('--dry-run');

async function main() {
  if (!OWNER_EMAIL) {
    throw new Error('OWNER_EMAIL wajib diisi.');
  }

  if (getApps().length === 0) {
    initializeApp({ credential: applicationDefault() });
  }
  const auth = getAuth();

  const user = await auth.getUserByEmail(OWNER_EMAIL);
  console.log(`Pengguna ditemukan: uid=${user.uid}, email=${user.email}, emailVerified=${user.emailVerified}`);

  if (EXPECTED_OWNER_UID && user.uid !== EXPECTED_OWNER_UID) {
    throw new Error(
      `UID tidak cocok dengan EXPECTED_OWNER_UID (expected=${EXPECTED_OWNER_UID}, actual=${user.uid}). Provisioning dibatalkan.`
    );
  }

  if (!user.emailVerified) {
    throw new Error(
      'Email pengguna belum terverifikasi di Firebase Auth. Selesaikan verifikasi email melalui alur resmi sebelum menetapkan klaim SUPER_ADMIN / OWNER_LIFETIME.'
    );
  }

  const existingClaims = user.customClaims || {};
  const mergedClaims = {
    ...existingClaims,
    role: 'SUPER_ADMIN',
    accountType: 'PLATFORM_OWNER',
    accessLevel: 'FULL_ACCESS',
    entitlement: 'OWNER_LIFETIME',
    admin: true,
  };

  if (DRY_RUN) {
    console.log('[DRY-RUN] Klaim yang akan digabungkan (unrelated claims dipertahankan):', mergedClaims);
    return;
  }

  await auth.setCustomUserClaims(user.uid, mergedClaims);
  console.log(
    `Custom claims SUPER_ADMIN + OWNER_LIFETIME berhasil digabungkan untuk ${user.email} (${user.uid}).`
  );
  console.log('Catatan: Pengguna harus keluar dan masuk ulang (atau refresh token) agar ID token memuat klaim terbaru.');
}

main().catch((err) => {
  console.error('Provisioning owner gagal:', err instanceof Error ? err.message : err);
  process.exit(1);
});
