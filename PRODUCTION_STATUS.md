# Status Produksi LulusAja V5 — Smart Learning & Commercial Platform

Tanggal verifikasi: 2026-12-28  
Proyek Firebase / GCP: `main-falcon-nm2sj` (**Starter Tier**)  
Database Firestore: `ai-studio-2a4f8c1b-f1e2-4128-b95f-ed6fd8b74f9d`

---

## 1. Perbaikan Blocker V4.2 (Tetap Dipertahankan)

| Area | Status | Keterangan |
|---|---|---|
| Otorisasi Admin & Pemilik (`server/security.ts`, `src/lib/entitlements.ts`, `firestore.rules`, `src/App.tsx`) | Selesai & Diuji | Bug `\|\| isAdmin` pada `isSuperAdmin` tetap diperbaiki sehingga administrator biasa **tidak pernah** otomatis menjadi `SUPER_ADMIN`. Hak istimewa implisit email admin lama (`safrizalalal58@gmail.com`) tetap dihapus. Pemilik utama `safrizalalal1998@gmail.com` mempertahankan `OWNER_LIFETIME` permanen (Rp0, tanpa kedaluwarsa), **Mode Peserta**, **Kembali ke Admin**, dan **Pratinjau Paket Pengguna**. |
| Penyimpanan Persisten Backend (`server/persistentStore.ts`) | Adapter Siap (Blocker IAM di Starter Tier) | Seluruh state kritis V4.2 + V5 (`plansConfig`, `paymentConfig`, `invoices`, `userEntitlements`, `commerceAuditLogs`, `tryoutEvents`, `libraryItems`) melalui antarmuka `PersistentStore` dengan implementasi `FirestorePersistentStore`. Bila `REQUIRE_PERSISTENT_STORAGE=true` aktif tanpa IAM/Firestore, server menolak berjalan. |
| Penegakan Langganan Sisi Server (`server/accessControl.ts`, `server.ts`) | Selesai & Diuji | Seluruh endpoint terlindungi diperiksa di backend (`401` tanpa token, `403` tanpa hak paket). |
| Integritas Ujian & Pemisahan Pool Soal | Selesai & Diuji | `selectConfidentialExamPool` memisahkan soal terverifikasi dari `Draft`/`Pending Review`, menghapus kunci jawaban sebelum pengumpulan, dan menolak duplikasi diam-diam. |
| Pembaruan Otomatis & Cloud Scheduler | Selesai (Belum Diaktifkan di GCP) | Job memakai lock terdistribusi, `x-idempotency-key`, retry terbatas, dan catatan `jobRuns`. |
| Optimasi Biaya AI | Selesai & Diuji | Cache respons AI, anggaran harian global USD, dan kuota per pengguna. Fitur inti belajar & komersial V5 berjalan **100% deterministik tanpa memanggil Gemini API**. |

---

## 2. Fitur V5 — Smart Learning & Commercial Platform

| Modul | Berkas Utama | Status |
|---|---|---|
| Smart Learning 11 Tahap & Kalender Belajar | `src/lib/smartLearning.ts`, `src/components/SmartLearningView.tsx` | Selesai & Diuji (jadwal deterministik 7/30/60/90 hari, tampilan harian/mingguan/bulanan, penjadwalan ulang aktivitas terlewat tanpa menghapus progres selesai, pengingat dalam aplikasi) |
| Peta Kemampuan & Analitik Lanjutan | `src/lib/smartLearning.ts`, `src/components/AbilityAnalyticsView.tsx` | Selesai & Diuji (status jujur `Belum Dinilai` / `Perlu Penguatan` / `Berkembang` / `Dikuasai`, grafik Recharts, deteksi soal lambat >=75s & kesalahan berulang) |
| Flashcard Pintar (Spaced Repetition) | `src/data/flashcards.ts`, `src/components/FlashcardsView.tsx` | Selesai & Diuji (18 kartu terverifikasi TWK/TIU/TKP, flip card, favorit, rating Sulit/Sedang/Mudah SM-2-lite) |
| Game Edukasi CPNS (8 Mini-Game) | `src/components/EduGamesView.tsx` | Selesai & Diuji (`Tebak Pola Gambar`, `Matematika Cepat`, `Tebak Rumus`, `Kuis Pancasila`, `Deret Angka`, `Benar atau Salah`, `Tantangan 60 Detik`, `Ranking Harian` lokal) |
| Perpustakaan Digital & Dokumen Resmi | `src/data/digitalLibrary.ts`, `src/components/DigitalLibraryView.tsx`, `/api/library` | Selesai & Diuji (8 materi orisinal + tautan `.go.id`, filter kategori, pembaca modal, unduh TXT, validasi HTTPS) |
| Tryout Terjadwal & Sertifikat Digital | `src/lib/certificates.ts`, `src/components/TryoutCertificatesView.tsx`, `/api/tryout-events` | Selesai & Diuji (ID verifikasi deterministik `LA-CERT-YYYY-XXXXXXXX`, unduhan SVG ter-escape XML, disclaimer eksplisit bahwa sertifikat **bukan** dokumen resmi pemerintah) |
| Langganan, Harga Dinamis & Verifikasi Manual | `src/lib/commerce.ts`, `src/components/SubscriptionCheckoutView.tsx`, `src/components/AdminPaymentsPanel.tsx`, `/api/plans`, `/api/payments/config`, `/api/invoices*` | Selesai & Diuji (Gratis Rp0, Premium Rp25.000/Rp59.000/Rp149.000, Pro AI Rp49.000/Rp119.000/Rp299.000, Owner Lifetime Rp0; kunci snapshot harga; cegah duplikasi referensi transaksi merchant; sanitasi injeksi formula CSV; upload bukti maks 2 MB tervalidasi MIME/prefix; auth berjalan **sebelum** parser JSON 4 MB) |
| Perbaikan Body Parser Upload V5 | `server.ts` | Selesai (parser global 1 MB melewati `POST /api/admin/payments/config` dan `POST /api/invoices/:id/proof` agar parser khusus 4 MB sesudah autentikasi tidak gagal `413` untuk file 1–2 MB) |

---

## 3. Hasil Verifikasi Aktual (V5)

- **Build Produksi** (`compile_applet` / `vite build`): **Berhasil**.
- **Type Check / Lint** (`tsc --noEmit`): **Lulus (0 error)**.
- **Pengujian Otomatis** (`npm test`): **48/48 lulus** (40 tes V4.2/bank soal/scoring/entitlements + **8 tes V5** di `src/lib/v5Platform.test.ts`).
- **Pemeriksaan Live API (`http://localhost:3000`)**:
  - `GET /api/health` → `200` (`persistenceMode=volatile-memory-starter-tier`, `isDurable=false`).
  - `GET /api/plans` → `200` (4 tier: `FREE`, `PREMIUM`, `PRO_AI`, `SUPER_ADMIN`).
  - `GET /api/payments/config` → `200` (`merchantName="Safrizal"`, `qris.ready=false`, `bank_transfer.ready=false`).
  - `GET /api/tryout-events` → `200` (`count=1`).
  - `GET /api/library` → `200` (`count=8`).
  - `POST /api/invoices`, `GET /api/invoices/mine`, `POST /api/invoices/fake/proof`, `GET /api/admin/invoices`, `POST /api/admin/plans`, `POST /api/admin/payments/config`, `GET /api/admin/invoices/export` (tanpa token) → semuanya **`401`**.
- **Verifikasi Browser Nyata (`playwright-cli` headless Chromium)**:
  - Desktop `1440×900`: Beranda menampilkan `"Satu Langkah Lebih Dekat Menuju ASN"`, `"Lanjutkan Belajar"`, strip fitur V5; alur **Smart Learning → Kalender Belajar** menyusun 55 aktivitas deterministik; **Flashcard Pintar** flip & rating `Mudah` memperbarui `1/18 dipelajari` / `17 jatuh tempo`; **Game Edukasi** menampilkan 8 game & soal `Matematika Cepat`; **Perpustakaan Digital** membuka modal pembaca; **Paket Premium** menampilkan toggle 30/90/365 hari (`Rp59.000` / `Rp119.000`), banner durabilitas server, dan status jujur **QRIS Merchant: Safrizal** belum dikonfigurasi; **Tryout Nasional** menampilkan agenda terjadwal dan disclaimer sertifikat; **Statistik Belajar** menampilkan `"Statistik & Peta Kemampuan"`.
  - Mobile `390×844`: `overflow: false` (`scrollW: 390`, `innerW: 390`), navigasi bawah `Beranda | Belajar | Tryout | Statistik | Profil` tampil bersih.
  - Console browser: **0 error, 0 warning**.

---

## 4. Blocker & Tindakan Manual Pemilik

**Tidak ada layanan berbayar yang diaktifkan secara otomatis, tidak ada kode QRIS tiruan, dan penerimaan pembayaran langsung tetap dikunci hingga penyimpanan persisten backend aktif.**

1. **Unggah Gambar QRIS Asli (`Merchant: Safrizal`) & Rekening Bank**  
   File gambar QRIS merchant asli belum ada di workspace. QRIS dan transfer bank sengaja dinonaktifkan secara jujur sampai pemilik mengunggah gambar QRIS asli (PNG/JPG/WebP) atau rekening bank resmi melalui **Panel Admin → Pembayaran & Langganan**.
2. **Aktifkan Persistensi Firestore Admin di Cloud Run (Blocker Starter Tier)**  
   Proyek `main-falcon-nm2sj` berada di **Starter Tier** tanpa IAM/billing sehingga `firebase-admin/firestore` belum dapat digunakan dan penerimaan pembayaran langsung (`isDurable`) dinonaktifkan sementara. Setelah upgrade & pemberian `roles/datastore.user`, set `ENABLE_FIRESTORE_ADMIN=true` dan `REQUIRE_PERSISTENT_STORAGE=true`.
3. **Custom Claims `SUPER_ADMIN` / `OWNER_LIFETIME`**  
   Aktifkan penyedia Email/Password di Firebase Console, pastikan `safrizalalal1998@gmail.com` terverifikasi, lalu jalankan `scripts/provisionOwner.ts` secara lokal setelah IAM/billing aktif.
4. **Cloud Scheduler (Belum Dibuat di GCP)**  
   Buat job Cloud Scheduler di GCP untuk memanggil `/api/jobs/*` dengan header `x-scheduler-secret`, lalu set `CLOUD_SCHEDULER_ACTIVE=true`.
5. **Tinjauan `firestore.rules`**  
   Disarankan melakukan tinjauan keamanan akhir pada `firestore.rules` sebelum peluncuran publik skala besar.

---

## 5. Pembaruan V7 — Redesign Dashboard & LulusAja Intelligence Test (2026-12-29)

- **Redesign Sidebar & Dashboard (`src/components/AppShell.tsx`, `src/components/DashboardView.tsx`)**:
  - Palet SaaS EdTech minimalis Navy & Blue (`#0F172A`, `#1D4ED8`, `#60A5FA`, `#F8FAFC`, `#FFFFFF`, `#1E293B`, `#64748B`, `#E2E8F0`), dual-theme gelap/terang.
  - Tanpa foto manusia, tanpa foto avatar peserta (diganti inisial), tanpa ilustrasi dekoratif/3D.
  - 10 menu utama di sidebar (`Dashboard`, `Materi Pembelajaran`, `Latihan Soal`, `Simulasi CAT`, `Analisis Nilai`, `Intelligence Test`, `Ranking Peserta`, `Riwayat Belajar`, `Profil Saya`, `Pengaturan`) plus grup terlipat `Fitur Pendukung` untuk mempertahankan seluruh fitur V5.
  - Navigasi bawah mobile menggunakan label netral `Kognitif` (tidak mengklaim tes IQ formal).
  - Hero card `"Persiapkan dirimu. Dekati kelulusanmu."`, 4 kartu statistik nyata, Analisis Kemampuan SKD (TWK, TIU, TKP + Recharts), rekomendasi data-driven, tabel aktivitas terbaru, dan 4 akses cepat.
- **LulusAja Intelligence Test (80 Soal, Non-IQ Awal)**:
  - Bank soal orisinal: `src/data/intelligenceBank.ts` (20 Logis, 20 Numerik, 16 Verbal, 16 Visual SVG terstruktur, 8 Memori Kerja berwaktu; kesulitan sementara: 20 Mudah, 36 Menengah, 24 Sulit).
  - Engine & garda psikometrik: `src/lib/intelligenceTypes.ts`, `src/lib/intelligenceEngine.ts` (IRT 2PL & konversi IQ `100 + 15Z` **nonaktif** sampai 6 gerbang validasi empiris dan norma populasi disetujui).
  - Backend & penyimpanan: `server/persistentStore.ts`, `server/routes/intelligenceTest.ts`, `server.ts`, `firebase-blueprint.json`, `firestore.rules` (timer server-authoritative, sanitasi kunci jawaban sebelum submit, `clientSeq` stale-write guard, submit idempoten, soft-archive soal, dan 10 koleksi Firestore ter-normalisasi).
  - UI & Admin: `src/components/IntelligenceVisualSvg.tsx`, `src/components/IntelligenceTestView.tsx` (pilihan jawaban Memori Kerja disembunyikan penuh hingga stimulus menghilang), `src/components/AdminIntelligencePanel.tsx` di tab `Intelligence Test` pada `AdminDashboardView.tsx`.
- **Verifikasi Aktual V7**:
  - `compile_applet`, `lint_applet` (`tsc --noEmit`), `npm test` (`54/54` lulus).
  - Live API checks: `GET /api/intelligence/meta` (`80` soal, `irt=false`, `iq=false`), `POST /api/intelligence/attempts/start` (kunci/pembahasan tidak bocor), proteksi token `403`, submit idempoten, serta guard `401` pada seluruh endpoint admin & riwayat privat.
  - Browser verification (`playwright-cli` headless Chromium) desktop `1440×900` & mobile `390×844`: `imgs=0`, `overflow=false`, 0 console error/warning.
- **Masih Memerlukan Validasi Empiris / Pengembangan Lanjutan**:
  - Pengembangan bank soal dari 80 butir awal menuju target 400 butir terkalibrasi.
  - Studi uji coba lapangan, analisis reliabilitas, validitas konstruk, invariansi pengukuran, kalibrasi IRT 2PL, dan penyusunan tabel norma populasi Indonesia bersama psikolog/psikometris profesional sebelum konversi IQ dapat diaktifkan.
  - Persistensi permanen Firestore Admin tetap menunggu upgrade billing/IAM proyek `main-falcon-nm2sj`.

