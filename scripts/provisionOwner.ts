/**
 * One-time secure owner provisioning script for Firebase Auth custom claims.
 *
 * IMPORTANT:
 * - Never hardcode passwords or commit service account keys.
 * - Requires a Google Cloud project with IAM / billing enabled (not Starter Tier).
 *
 * Usage:
 *   export GOOGLE_APPLICATION_CREDENTIALS="/path/to/service-account.json"
 *   export OWNER_EMAIL="safrizalalal1998@gmail.com"
 *   export OWNER_PASSWORD="SET_STRONG_PASSWORD_IN_ENV" # only needed if creating the user for the first time
 *   npx tsx scripts/provisionOwner.ts
 */
import { initializeApp, applicationDefault, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const OWNER_EMAIL = (process.env.OWNER_EMAIL || 'safrizalalal1998@gmail.com').trim().toLowerCase();
const OWNER_PASSWORD = process.env.OWNER_PASSWORD || '';

async function main() {
  if (!OWNER_EMAIL) {
    throw new Error('OWNER_EMAIL wajib diisi.');
  }

  if (getApps().length === 0) {
    initializeApp({ credential: applicationDefault() });
  }
  const auth = getAuth();

  let user;
  try {
    user = await auth.getUserByEmail(OWNER_EMAIL);
    console.log(`Pengguna ditemukan: ${user.uid} (${user.email})`);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === 'auth/user-not-found') {
      if (!OWNER_PASSWORD || OWNER_PASSWORD.length < 10) {
        throw new Error(
          'Pengguna belum ada di Firebase Auth. Set OWNER_PASSWORD (>= 10 karakter) untuk membuat akun secara aman.'
        );
      }
      user = await auth.createUser({
        email: OWNER_EMAIL,
        password: OWNER_PASSWORD,
        emailVerified: true,
        displayName: 'Pemilik LulusAja',
      });
      console.log(`Pengguna pemilik berhasil dibuat: ${user.uid}`);
    } else {
      throw err;
    }
  }

  await auth.setCustomUserClaims(user.uid, {
    role: 'SUPER_ADMIN',
    accountType: 'PLATFORM_OWNER',
    accessLevel: 'FULL_ACCESS',
    entitlement: 'OWNER_LIFETIME',
    admin: true,
  });

  console.log(
    `Custom claims SUPER_ADMIN + OWNER_LIFETIME berhasil ditetapkan untuk ${user.email} (${user.uid}).`
  );
  console.log('Catatan: Pengguna harus keluar dan masuk ulang agar ID token terbaru memuat custom claims.');
}

main().catch((err) => {
  console.error('Provisioning owner gagal:', err instanceof Error ? err.message : err);
  process.exit(1);
});
