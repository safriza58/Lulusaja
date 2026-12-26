# Status Produksi LulusAja V6 — Verifikasi Rilis Akhir

Tanggal verifikasi: 2026-12-26  
Proyek Firebase / GCP: `main-falcon-nm2sj` (**Starter Tier**)  
Database Firestore: `ai-studio-2a4f8c1b-f1e2-4128-b95f-ed6fd8b74f9d`  
Snapshot dasar: commit `e7a2e07`

> **Status rilis:** **Belum siap rilis publik** karena proyek masih di Starter Tier (IAM/billing nonaktif) dan aktivasi langganan Midtrans belum diimplementasikan. Tidak ada persentase kesiapan yang dikarang.

---

## 1. Matriks Verifikasi Rilis Aktual

| Kebutuhan | Status | Bukti Aktual |
|---|---|---|
| Type checking (`tsc --noEmit`) | **PASS** | 0 error setelah perbaikan `subscriptionExpiresAt`, `exam_results`, dan `ErrorBoundary`. |
| Build produksi (`vite build`) | **PASS** | Lulus dalam 1,74 dtk; peringatan ukuran chunk utama `1,84 MB` (seed awal masih terbundel di klien). |
| Tes otomatis (`npm test`) | **PASS** | **50/50 lulus** (mencakup V4.2 + 10 tes V6 termasuk kedaluwarsa klaim server & shortfall paket 110 soal). |
| Skema per-soal & paginasi cursor | **PASS** | Dry-run migrasi 60/60 valid (0 duplikat); `/api/questions/published?limit=12` melintasi 5 halaman, **60 ID unik**, 0 kebocoran kunci jawaban. |
| Skor ujian, anti-overwrite & anti-duplikasi | **PASS** | Live test `:3003`: 15 soal gratis (`examLeak: false`), write lama `clientSeq=1` diabaikan (`ignoredStaleWrite: true`), submit ganda idempoten (`duplicateSubmission: true`, `sameResultId: true`); paket 110 soal menolak duplikasi diam-diam (`V6 #10`). |
| Kedaluwarsa langganan (server & klien) | **PASS** | **Bug diperbaiki:** `subscriptionExpiresAt` kini dibaca di `server/security.ts` & `src/lib/firebase.ts`, diteruskan di `server/accessControl.ts` & `src/App.tsx`; klaim `PRO_AI` kedaluwarsa ditolak `403` (`V6 #9`). |
| Kontrol biaya AI (dua fase & batas harian) | **PASS** (unit/API) / **BLOCKED** (Gemini live) | Reservasi dua fase & pengembalian dana saat error lulus (`V6 #4`); `/api/ai/tutor` & `/api/owner/ai-controls` mengembalikan `401` tanpa token. Uji panggilan Gemini live **BLOCKED** (`GEMINI_API_KEY` belum terpasang). |
| Persistensi database Firestore sisi server | **BLOCKED** | `REQUIRE_PERSISTENT_STORAGE=true` gagal cepat (`[STORAGE_BLOCKER]`); mode saat ini `volatile-memory-starter-tier` (`isDurable: false`). Field kanonis `exam_results` (`userId`, `twkScore`, `tiuScore`, `tkpScore`, `passedAll`, `unansweredCount`, `Timestamp`) sudah diselaraskan. |
| Provisioning Owner & Custom Claims live | **BLOCKED** | Logika `OWNER_LIFETIME` & `provisionOwner.ts` lulus uji unit; eksekusi live `setCustomUserClaims` pada `main-falcon-nm2sj` menunggu aktivasi IAM/billing & `EXPECTED_OWNER_UID`. |
| Aktivasi pembayaran Midtrans | **FAIL** (+ **BLOCKED** kredensial) | `POST /api/payments/midtrans/webhook` hanya memverifikasi signature SHA-512 (saat ini `503`, `configured: false`). Pembuatan order, validasi `gross_amount`, idempotensi event, dan aktivasi langganan otomatis **belum diimplementasikan**. |
| Keamanan `firestore.rules` | **PASS** (audit lokal) / **NOT TESTED** (cloud deploy) | Skor independen `firebase-rules-auditor`: **4/5** (0 critical/major). Belum di-deploy ulang ke cloud pada sesi ini. |
| Layout mobile & desktop (`360/390/768/1440px`) | **PASS** (dengan perbaikan `ErrorBoundary`) | Browser subagent memverifikasi 0 overflow horizontal di landing, dashboard (5 tab bawah), Simulasi CAT, dan tablet; 0 gambar rusak. Overflow ~19px pada `ErrorBoundary.tsx` (URL error panjang) telah diperbaiki (`overflow-hidden` + `break-words [overflow-wrap:anywhere]`) dan di-build ulang. |
| Uji E2E login/auth Google + Cloud Scheduler live | **NOT TESTED** | Belum dijalankan terhadap Firebase Auth live dan job Cloud Scheduler belum dibuat (`CLOUD_SCHEDULER_ACTIVE=false`). |

---

## 2. Perbaikan Defect pada Verifikasi Ini

1. `server/security.ts`, `server/accessControl.ts`, `src/lib/firebase.ts`, `src/App.tsx`: Membaca dan meneruskan `subscriptionExpiresAt` agar langganan kedaluwarsa otomatis turun ke `FREE` di server maupun klien.
2. `server/persistentStore.ts`, `server.ts`: Menyelaraskan dokumen `exam_results` yang ditulis Admin SDK (`userId`, `twkScore`, `tiuScore`, `tkpScore`, `passedAll`, `unansweredCount`, `createdAt: Timestamp`) agar cocok dengan kueri `firestoreSync.ts` dan `firestore.rules`.
3. `src/components/ErrorBoundary.tsx`: Menambahkan `overflow-hidden` dan `break-words [overflow-wrap:anywhere]` untuk mencegah overflow horizontal di mobile saat error chunk panjang terjadi.
4. `server/v6Production.test.ts`: Menambahkan tes regresi `V6 #9` (kedaluwarsa server-side) dan `V6 #10` (shortfall paket 110 soal tanpa duplikasi).

---

## 3. Langkah Konfigurasi Tersisa (Eksak)

1. **Upgrade proyek `main-falcon-nm2sj` dari Starter Tier** (aktifkan Cloud Billing & IAM `roles/datastore.user` pada runtime service account Cloud Run).
2. **Backup Firestore & jalankan migrasi per-soal**:
   - `gcloud firestore export gs://<BUCKET>/lulusaja-pre-v6 --project=main-falcon-nm2sj --database=ai-studio-2a4f8c1b-f1e2-4128-b95f-ed6fd8b74f9d`
   - `npx tsx scripts/migratePerQuestionStore.ts --apply`
3. **Provisioning Owner terverifikasi**: Aktifkan Email/Password/Google Sign-In, verifikasi email `safrizalalal1998@gmail.com`, set `GOOGLE_APPLICATION_CREDENTIALS`, `OWNER_EMAIL`, dan `EXPECTED_OWNER_UID`, lalu jalankan `npx tsx scripts/provisionOwner.ts`.
4. **Deploy aturan keamanan & aktifkan persistensi ketat**: Deploy `firestore.rules`, lalu set `ENABLE_FIRESTORE_ADMIN=true` dan `REQUIRE_PERSISTENT_STORAGE=true`.
5. **Integrasi Midtrans & AI**: Implementasikan alur pembuatan order + aktivasi langganan idempoten pada `/api/payments/midtrans/webhook`, isi `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `GEMINI_API_KEY`, dan opsional `SCHEDULER_SECRET` + `CLOUD_SCHEDULER_ACTIVE=true` setelah job Cloud Scheduler dibuat.
