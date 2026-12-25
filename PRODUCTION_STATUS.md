# Status Produksi LulusAja V4.2 — Final Production Blocker Fixes

Tanggal verifikasi: 2026-12-25  
Proyek Firebase / GCP: `main-falcon-nm2sj` (**Starter Tier**)  
Database Firestore: `ai-studio-2a4f8c1b-f1e2-4128-b95f-ed6fd8b74f9d`

---

## 1. Perbaikan Blocker V4.2 (Terverifikasi)

| Area | Status | Keterangan |
|---|---|---|
| Otorisasi Admin & Pemilik (`server/security.ts`, `src/lib/entitlements.ts`, `firestore.rules`, `src/App.tsx`) | Selesai & Diuji | Bug `\|\| isAdmin` pada `isSuperAdmin` telah diperbaiki sehingga administrator biasa **tidak pernah** otomatis menjadi `SUPER_ADMIN`. Hak istimewa implisit email admin lama (`safrizalalal58@gmail.com`) telah dihapus di server, client, dan `firestore.rules`. Pemilik utama `safrizalalal1998@gmail.com` tetap memiliki `OWNER_LIFETIME` permanen (Rp0, tanpa kedaluwarsa), **Mode Peserta**, **Kembali ke Admin**, dan **Pratinjau Paket Pengguna**. |
| Penyimpanan Persisten Backend (`server/persistentStore.ts`) | Adapter Siap (Blocker IAM di Starter Tier) | Seluruh state kritis (`examSessions`, `results`, `publishedQuestionBank` + versi snapshot, `scoringConfig`, `aiResponseCache`, `aiUsage`, `pipelineSchedule`, `pipelineLogs`, `sourceSnapshots`, `jobRuns`, `distributedLocks`) kini melalui antarmuka `PersistentStore` dengan implementasi `FirestorePersistentStore` (memakai transaksi Firestore Admin SDK). Bila `REQUIRE_PERSISTENT_STORAGE=true` diaktifkan tanpa IAM/Firestore, server **menolak berjalan** (tidak melakukan fallback diam-diam). |
| Penegakan Langganan Sisi Server (`server/accessControl.ts`, `server.ts`) | Selesai & Diuji | Seluruh endpoint terlindungi diperiksa di backend: `GET /api/questions/learning?pool=premium`, `GET /api/analytics/advanced`, `POST /api/exam/start` (paket premium), dan `POST /api/ai/tutor` (`PRO_AI` / `OWNER_LIFETIME`). Pengguna tanpa login menerima `401`, pengguna `FREE`/`PREMIUM` tanpa hak menerima `403`. Batas keamanan & biaya infrastruktur tetap aktif untuk semua akun termasuk pemilik. |
| Integritas Ujian & Pemisahan Pool Soal | Selesai & Diuji | `selectConfidentialExamPool` memisahkan soal terverifikasi dari `Draft`/`Pending Review`. `sanitizeQuestionForPublic` menghapus `correctKey`, bobot skor, dan pembahasan sebelum pengumpulan ujian. `validatePackageCategoryCounts` menolak duplikasi diam-diam (`422` jika bank unik kurang dari kebutuhan paket). |
| Pembaruan Otomatis & Cloud Scheduler | Selesai (Belum Diaktifkan di GCP) | Keberadaan `SCHEDULER_SECRET` **tidak lagi** dianggap bukti bahwa Cloud Scheduler aktif (`cloudSchedulerConfigured` hanya `true` bila `CLOUD_SCHEDULER_ACTIVE=true` dan secret terpasang). `lastSuccessfulSyncAt` dimulai dari `null` (bukan timestamp palsu). Endpoint `/api/jobs/*` memakai `runProtectedScheduledJob` dengan lock terdistribusi ber-TTL, `x-idempotency-key`, retry terbatas, dan catatan eksekusi `jobRuns`. Gemini tidak dipanggil bila tidak ada perubahan sumber resmi. |
| Optimasi Biaya AI | Selesai & Diuji | Cache respons AI (dengan TTL), penghitung anggaran harian global USD, dan kuota per pengguna berjalan melalui `PersistentStore`. Seluruh fitur inti belajar, penilaian ujian, statistik, autentikasi, dan pembahasan tersimpan tetap berjalan 100% tanpa Gemini. |

---

## 2. Hasil Verifikasi Aktual

- **Deploy `firestore.rules`** (`fax.DeployRules`): **Berhasil** (`{}`).
- **Build Produksi** (`compile_applet` / `vite build`): **Berhasil**.
- **Type Check / Lint** (`tsc --noEmit`): **Lulus (0 error)**.
- **Pengujian Otomatis** (`npm test`): **40/40 lulus**, termasuk **9 tes regresi V4.2** (`server/v42Regression.test.ts`):
  1. Admin biasa tidak dapat menjadi `SUPER_ADMIN` & email admin lama tanpa klaim ditolak.
  2. Pemilik utama `safrizalalal1998@gmail.com` mendapat `OWNER_LIFETIME` penuh tanpa pembayaran/kedaluwarsa.
  3. Otorisasi endpoint premium (`PREMIUM`/`PRO_AI`/`OWNER` diizinkan, tamu/`FREE` ditolak).
  4. Otorisasi endpoint Pro AI (`PRO_AI`/`OWNER` diizinkan, tamu/`FREE`/`PREMIUM` ditolak).
  5. Pencegahan bypass langganan, pemisahan pool `Draft`, penghapusan kunci jawaban, dan deteksi kekurangan jumlah soal.
  6. Pemulihan sesi ujian persisten setelah simulasi restart server.
  7. Cache respons AI persisten lintas restart & menghormati TTL.
  8. Penegakan anggaran harian global AI lintas simulasi instance.
  9. Eksekusi job terjadwal idempoten dengan retry, lock terdistribusi, dan catatan `jobRun`.
- **Pemeriksaan Live API (`http://localhost:3000`)**:
  - `GET /api/health` → `200` (`isDurable=false`, `mode=volatile-memory-starter-tier`, `schedulerActive=false`, `lastSync=null`).
  - `GET /api/auth/me`, `GET/POST /api/owner/ai-controls`, `GET /api/questions/learning?pool=premium`, `GET /api/analytics/advanced`, `POST /api/ai/tutor`, `POST /api/exam/start` (premium & 110), `POST /api/jobs/check-sources`, `POST /api/jobs/weekly-drafts` (tanpa token) → semuanya **`401`**.
  - `POST /api/exam/start` (`pkg-skd-kilat-gratis`) → `200`, `leakedKeys=0`, `count=15`.
  - `GET /api/questions/published?limit=5` → `200`, `leakedKeys=0`.
  - `REQUIRE_PERSISTENT_STORAGE=true PORT=3009 node server.ts` → **gagal cepat** (`[STORAGE_BLOCKER]`) menolak fallback diam-diam ke memori volatile.

---

## 3. Blocker Infrastruktur yang Masih Memerlukan Tindakan Manual Pemilik

**Tidak ada layanan berbayar yang diaktifkan secara otomatis dan tidak ada deployment infrastruktur yang diklaim selesai.**

1. **Custom Claims `SUPER_ADMIN` / `OWNER_LIFETIME` (Belum Diprovisioning di Firebase Auth)**  
   Proyek `main-falcon-nm2sj` berada di **Starter Tier** tanpa IAM/billing sehingga `setCustomUserClaims` belum dapat dijalankan dari container.  
   - Aktifkan penyedia **Email/Password** di *Firebase Console → Authentication → Sign-in method*.
   - Buat akun `safrizalalal1998@gmail.com` dengan kata sandi kuat (jangan simpan di kode) dan verifikasi emailnya.
   - Setelah proyek di-upgrade (billing & IAM aktif), jalankan `scripts/provisionOwner.ts` menggunakan kredensial aman lokal.
2. **Persistensi Firestore Sisi Server di Cloud Run (Belum Aktif di Starter Tier)**  
   - `firebase-admin/firestore` membutuhkan proyek ber-IAM dengan role `roles/datastore.user` pada runtime service account.
   - Setelah upgrade & pemberian IAM, set variabel lingkungan:
     - `ENABLE_FIRESTORE_ADMIN=true`
     - `REQUIRE_PERSISTENT_STORAGE=true` (agar produksi gagal cepat bila database tidak dapat diakses)
3. **Cloud Scheduler (Belum Dibuat di GCP)**  
   - Buat job Cloud Scheduler di GCP untuk memanggil `/api/jobs/check-sources`, `/api/jobs/weekly-drafts`, `/api/jobs/review-reminder`, `/api/jobs/monthly-tryout`, dan `/api/jobs/curriculum-watch` dengan header `x-scheduler-secret`.
   - Setelah job aktif dan teruji, set `CLOUD_SCHEDULER_ACTIVE=true`.
4. **Tinjauan `firestore.rules`**  
   Disarankan melakukan tinjauan keamanan akhir pada `firestore.rules` sebelum peluncuran publik skala besar.
