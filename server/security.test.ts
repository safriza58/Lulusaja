import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_ADMIN_EMAIL,
  checkSessionAccess,
  isAdminIdentity,
  safeCompareSecret,
  type VerifiedAuthUser,
} from './security.ts';
import {
  acquireJobLock,
  extractDocumentSignals,
  isAllowedOfficialUrl,
  listActiveJobLocks,
  releaseJobLock,
} from './sourceMonitor.ts';

test('isAdminIdentity rejects unverified email, ordinary users, and legacy admin email without claims', () => {
  assert.equal(isAdminIdentity(INITIAL_ADMIN_EMAIL, false, false), false);
  assert.equal(isAdminIdentity('siswa@example.com', true, false), false);
  assert.equal(isAdminIdentity(INITIAL_ADMIN_EMAIL.toUpperCase(), true, false), false);
  assert.equal(isAdminIdentity('editor@lulusaja.id', true, true), true);
  assert.equal(isAdminIdentity('safrizalalal1998@gmail.com', true, false), true);
});

test('safeCompareSecret handles timing-safe equality and mismatches', () => {
  assert.equal(safeCompareSecret('my-secret-123', 'my-secret-123'), true);
  assert.equal(safeCompareSecret('my-secret-123', 'my-secret-124'), false);
  assert.equal(safeCompareSecret('short', 'much-longer-secret'), false);
  assert.equal(safeCompareSecret('', 'my-secret-123'), false);
});

test('checkSessionAccess enforces ownership for signed-in users and token for guests', () => {
  const owner: VerifiedAuthUser = {
    uid: 'owner-uid',
    email: 'owner@example.com',
    emailVerified: true,
    isAdmin: false,
    isSuperAdmin: false,
    isPrimaryOwner: false,
    accountType: 'STANDARD',
    subscriptionTier: 'FREE',
  };
  const stranger: VerifiedAuthUser = {
    uid: 'stranger-uid',
    email: 'stranger@example.com',
    emailVerified: true,
    isAdmin: false,
    isSuperAdmin: false,
    isPrimaryOwner: false,
    accountType: 'STANDARD',
    subscriptionTier: 'FREE',
  };
  const admin: VerifiedAuthUser = {
    uid: 'admin-uid',
    email: INITIAL_ADMIN_EMAIL,
    emailVerified: true,
    isAdmin: true,
    isSuperAdmin: true,
    isPrimaryOwner: true,
    accountType: 'PLATFORM_OWNER',
    customClaimRole: 'SUPER_ADMIN',
    customClaimEntitlement: 'OWNER_LIFETIME',
    subscriptionTier: 'FREE',
  };

  assert.equal(
    checkSessionAccess({
      sessionUserId: 'owner-uid',
      sessionAccessToken: 'tok-owner',
      authUser: owner,
    }),
    true
  );
  assert.equal(
    checkSessionAccess({
      sessionUserId: 'owner-uid',
      sessionAccessToken: 'tok-owner',
      authUser: stranger,
    }),
    false
  );
  assert.equal(
    checkSessionAccess({
      sessionUserId: 'owner-uid',
      sessionAccessToken: 'tok-owner',
      authUser: admin,
    }),
    true
  );
  assert.equal(
    checkSessionAccess({
      sessionUserId: 'guest',
      sessionAccessToken: 'tok-guest-xyz',
    }),
    false
  );
  assert.equal(
    checkSessionAccess({
      sessionUserId: 'guest',
      sessionAccessToken: 'tok-guest-xyz',
      providedSessionToken: 'wrong-token',
    }),
    false
  );
  assert.equal(
    checkSessionAccess({
      sessionUserId: 'guest',
      sessionAccessToken: 'tok-guest-xyz',
      providedSessionToken: 'tok-guest-xyz',
    }),
    true
  );
  assert.equal(
    checkSessionAccess({
      sessionUserId: 'guest',
      sessionAccessToken: 'tok-guest-xyz',
      authUser: stranger,
      providedSessionToken: 'tok-guest-xyz',
    }),
    true
  );
  assert.equal(
    checkSessionAccess({
      sessionUserId: 'guest',
      sessionAccessToken: 'tok-guest-xyz',
      authUser: stranger,
    }),
    false
  );
});

test('isAllowedOfficialUrl only allows allowlisted HTTPS .go.id URLs and blocks SSRF targets', () => {
  assert.equal(isAllowedOfficialUrl('https://www.bkn.go.id/'), true);
  assert.equal(isAllowedOfficialUrl('https://jdih.menpan.go.id/dokumen-hukum'), true);
  assert.equal(isAllowedOfficialUrl('http://www.bkn.go.id/'), false);
  assert.equal(isAllowedOfficialUrl('https://evil.example.com/bkn.go.id'), false);
  assert.equal(isAllowedOfficialUrl('https://127.0.0.1/admin'), false);
  assert.equal(isAllowedOfficialUrl('https://localhost:3000/api/health'), false);
  assert.equal(isAllowedOfficialUrl('https://169.254.169.254/latest/meta-data'), false);
});

test('extractDocumentSignals extracts titles/regulations and detects SHA-256 content changes', () => {
  const htmlV1 = `
    <html>
      <head><title>Portal Resmi BKN</title><script>alert(1)</script></head>
      <body>
        <h1>Pengumuman SKD CPNS 2026</h1>
        <p>Rujukan: KepmenPANRB Nomor 674 Tahun 2026 ditetapkan 20 November 2026.</p>
      </body>
    </html>
  `;
  const htmlV2 = htmlV1.replace('20 November 2026', '25 November 2026');

  const sig1 = extractDocumentSignals(htmlV1);
  const sig2 = extractDocumentSignals(htmlV2);

  assert.equal(sig1.titles[0], 'Portal Resmi BKN');
  assert.ok(sig1.regulationRefs.some((r) => /674/.test(r)));
  assert.ok(sig1.dates.some((d) => /November 2026/i.test(d)));
  assert.equal(sig1.normalizedHash.length, 16);
  assert.notEqual(sig1.normalizedHash, sig2.normalizedHash);
  assert.equal(sig1.titles.join(' ').includes('alert(1)'), false);
});

test('acquireJobLock prevents overlapping duplicate runs until released', () => {
  const jobName = 'test-lock-job-unique';
  releaseJobLock(jobName);

  const first = acquireJobLock(jobName, 'worker-a', 5_000);
  assert.equal(first, true);

  const second = acquireJobLock(jobName, 'worker-b', 5_000);
  assert.equal(second, false);
  assert.ok(listActiveJobLocks().some((l) => l.jobName === jobName));

  releaseJobLock(jobName);
  const third = acquireJobLock(jobName, 'worker-c', 5_000);
  assert.equal(third, true);
  releaseJobLock(jobName);
});
