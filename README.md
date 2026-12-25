# LulusAja — Platform Belajar & Simulasi CAT CPNS

LulusAja adalah platform edukasi Bahasa Indonesia untuk persiapan SKD CPNS (TWK, TIU, TKP) yang menggabungkan materi terstruktur, latihan soal adaptif, Buku Kesalahan Saya, Tantangan Harian, Simulasi CAT berbasis server-side scoring, AI Tutor, serta pusat pemantauan regulasi resmi.

## Arsitektur & Persistensi Data

- **Frontend**: React 19 + Vite + TypeScript + Tailwind CSS v4 (dengan route-level `React.lazy` code splitting dan aset gambar WebP terkompresi).
- **Backend**: Express + TypeScript (`server.ts`, dijalankan di port `3000` dengan `"start": "node server.ts"`).
- **Autentikasi & Keamanan**:
  - Client-side Firebase Auth (`Google Sign-In`) + verifikasi Firebase ID token server-side menggunakan `firebase-admin/auth` (`verifyIdToken`).
  - Endpoint administrator (`/api/content-pipeline/*`, `/api/admin/questions/generate`, `POST /api/exam/config`) dilindungi middleware `requireAdmin`. Aktor selalu diturunkan dari token terverifikasi, bukan dari payload klien.
  - Endpoint worker terjadwal (`/api/jobs/*`) dilindungi `x-scheduler-secret` (`SCHEDULER_SECRET`) atau token admin terverifikasi, serta dilengkapi penguncian eksekusi (TTL job lock) agar tidak terjadi proses duplikat.
  - Soal simulasi CAT (`/api/questions/published` dan sesi CAT) dipisahkan dari kunci jawaban, bobot TKP, serta pembahasan. Pembahasan belajar disediakan terpisah di `/api/questions/learning` dan `POST /api/questions/check`.
- **Status Persistensi Database (Penting — Google Cloud Starter Tier)**:
  - Proyek Firebase `main-falcon-nm2sj` (DB `ai-studio-2a4f8c1b-f1e2-4128-b95f-ed6fd8b74f9d`) saat ini berada pada **Starter Tier**.
  - Oleh karena itu, **sinkronisasi lintas perangkat siswa** berjalan nyata melalui **Firebase Client SDK + Firestore Security Rules** (`src/lib/firestoreSync.ts`) untuk profil, progres belajar, riwayat latihan (`learning_progress/{uid}/attempts`), hasil simulasi (`exam_results`), dan leaderboard opt-in.
  - Pada Starter Tier, akses `firebase-admin/firestore` (IAM) dari backend belum tersedia sehingga state server-side sementara (`activeSessions`, jadwal/log pipeline, draf admin) disimpan in-memory pada proses server dan ditandai jujur di `GET /api/health` (`persistenceMode: "in-memory-preview-starter-tier"`).
  - Untuk memigrasikan persistensi server-side penuh ke Cloud Firestore via Admin SDK dan mengaktifkan Cloud Scheduler OIDC, tingkatkan proyek Google Cloud dengan mengaktifkan billing sesuai panduan resmi: https://docs.cloud.google.com/docs/starter-tier

## Pengembangan Lokal

1. Instal dependensi:
   ```bash
   npm install
   ```
2. Salin konfigurasi lingkungan (tanpa menyimpan rahasia di Git):
   ```bash
   cp .env.example .env
   ```
   Variabel penting:
   - `GEMINI_API_KEY`: Kunci API Gemini server-side untuk fitur AI Tutor & draf soal.
   - `APP_URL`: URL aplikasi yang digunakan untuk metadata/self-reference.
   - `SCHEDULER_SECRET`: Rahasia header `x-scheduler-secret` untuk worker `/api/jobs/*`.
   - `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION`: Opsional jika payment gateway diaktifkan.
3. Jalankan pengembangan & pengujian:
   ```bash
   npm run lint
   npm test
   npm run build
   npm run start
   ```

## Deployment Cloud Run

- Perintah build: `npm run build`
- Perintah start: `node server.ts` (Express mendengarkan `process.env.PORT || 3000` dan menyajikan `dist/` saat `NODE_ENV=production` atau `K_SERVICE` aktif).
- Pastikan seluruh import relatif yang dijangkau `server.ts` selalu mencantumkan ekstensi `.ts` eksplisit agar kompatibel dengan runtime Node 22.

## Konfigurasi Google Cloud Scheduler (Opsional, Memerlukan Billing)

Endpoint `/api/jobs/*` sudah siap dipanggil oleh Cloud Scheduler, namun **belum aktif otomatis** sampai Cloud Scheduler dikonfigurasi secara manual di proyek Google Cloud Anda:

```bash
export APP_URL="https://URL-CLOUD-RUN-ANDA"
export SCHEDULER_SECRET="SECRET-YANG-SAMA-DENGAN-ENV"

# Pemantauan sumber resmi harian (06:00 WIB)
gcloud scheduler jobs create http lulusaja-check-sources \
  --schedule="0 6 * * *" --time-zone="Asia/Jakarta" \
  --uri="${APP_URL}/api/jobs/check-sources" --http-method=POST \
  --headers="x-scheduler-secret=${SCHEDULER_SECRET}"

# Pembuatan draf soal mingguan (Senin 07:00 WIB)
gcloud scheduler jobs create http lulusaja-weekly-drafts \
  --schedule="0 7 * * 1" --time-zone="Asia/Jakarta" \
  --uri="${APP_URL}/api/jobs/weekly-drafts" --http-method=POST \
  --headers="x-scheduler-secret=${SCHEDULER_SECRET}"

# Pengingat review admin (Rabu 09:00 WIB)
gcloud scheduler jobs create http lulusaja-review-reminder \
  --schedule="0 9 * * 3" --time-zone="Asia/Jakarta" \
  --uri="${APP_URL}/api/jobs/review-reminder" --http-method=POST \
  --headers="x-scheduler-secret=${SCHEDULER_SECRET}"
```

## Pemantauan Sumber Resmi & Alur Review Soal

- Daftar URL yang boleh dipantau dibatasi ketat ke domain resmi `.go.id` (`bkn.go.id`, `jdih.menpan.go.id`, `menpan.go.id`, `sscasn.bkn.go.id`, `cat.bkn.go.id`) dengan perlindungan SSRF.
- Sistem mengambil konten HTML publik via HTTP `GET` (maksimal 512 KB, timeout 5 detik), mengekstrak judul/rujukan regulasi/tanggal, menghitung sidik jari SHA-256, dan **tidak pernah melewati pembatasan akses (401/403)**.
- **Alur editorial wajib**: `Draft` → validasi otomatis → `Pending Review` → `Verified` (tinjauan manusia) → `Published`. Soal tidak boleh diduplikasi untuk memenuhi paket 110 soal; endpoint `GET /api/bank/summary` menampilkan `eligibleForFull110` sesuai jumlah soal unik terpublikasi saat ini.

## Firestore Security Rules

Aturan keamanan (`firestore.rules`) dan skema (`firebase-blueprint.json`) harus selalu sinkron dan ditinjau ulang sebelum rilis luas:
- Data pengguna (`/users/{uid}`, `/learning_progress/{uid}`, `/learning_progress/{uid}/attempts/{attemptId}`, `/exam_results/{resultId}`) terisolasi per pemilik.
- Regulasi & pengumuman (`/official_regulations`, `/verified_announcements`) dapat dibaca publik dan hanya ditulis admin.
- Jadwal & log pipeline (`/update_schedules`, `/pipeline_logs`) hanya dapat diakses admin.
