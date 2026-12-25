import type { OfficialAnnouncement } from '../types';

export const VERIFIED_ANNOUNCEMENTS: OfficialAnnouncement[] = [
  {
    id: 'ann-kepmen-674-2026',
    title: 'KepmenPANRB No. 674 Tahun 2026: Mekanisme Seleksi & Nilai Ambang Batas SKD CPNS TA 2026',
    category: 'Perubahan Regulasi',
    sourceName: 'Kementerian PANRB',
    sourceUrl: 'https://www.menpan.go.id/',
    publicationDate: '2026-11-20',
    verifiedAt: '2026-12-25',
    isOfficialConfirmed: true,
    statusLabel: 'Terkonfirmasi Resmi',
    summary:
      'Ambang batas formasi umum tetap TWK 65, TIU 80, dan TKP 166 (110 soal, 100 menit umum / 130 menit disabilitas sensorik netra). Pembaruan penekanan kisi-kisi mencakup Penalaran Induktif (TIU Verbal), Perbandingan Kuantitatif multi-data (TIU Numerik), Penalaran Matriks 3×3 (TIU Figural), serta Adaptasi & Etika TIK (TKP). Peserta juga dapat memilih menggunakan nilai SKD 2024 atau mengikuti SKD 2026 (bukan keduanya).',
  },
  {
    id: 'ann-kepmen-321-2024',
    title: 'KepmenPANRB No. 321 Tahun 2024: Referensi Historis Nilai Ambang Batas SKD CPNS',
    category: 'Pembaruan Kurikulum',
    sourceName: 'JDIH Kementerian PANRB',
    sourceUrl: 'https://jdih.menpan.go.id/',
    publicationDate: '2024-07-29',
    verifiedAt: '2026-12-25',
    isOfficialConfirmed: true,
    statusLabel: 'Referensi Historis',
    summary:
      'Acuan standar historis SKD 2024: 110 soal (30 TWK, 35 TIU, 45 TKP), skor maksimal 550, ambang batas umum 65/80/166, Cumlaude/Diaspora kumulatif 311 (TIU 85), dan Disabilitas/Papua kumulatif 286 (TIU 60). Dipertahankan terpisah di LulusAja untuk latihan perbandingan historis.',
  },
  {
    id: 'ann-sscasn-portal',
    title: 'Pantau Pendaftaran & Pengumuman Formasi di Portal Resmi SSCASN BKN',
    category: 'Pendaftaran SSCASN',
    sourceName: 'SSCASN BKN',
    sourceUrl: 'https://sscasn.bkn.go.id/',
    publicationDate: '2026-12-25',
    verifiedAt: '2026-12-25',
    isOfficialConfirmed: true,
    statusLabel: 'Portal Resmi',
    summary:
      'LulusAja tidak mempublikasikan tanggal pendaftaran atau jadwal ujian CPNS 2027 yang belum diumumkan secara resmi. Seluruh pendaftaran, verifikasi administrasi, dan pengumuman kelulusan hanya dilakukan melalui portal resmi SSCASN BKN.',
  },
  {
    id: 'ann-bkn-official',
    title: 'Pengumuman Teknis Pelaksanaan & Simulasi CAT BKN',
    category: 'Jadwal Seleksi',
    sourceName: 'BKN & CAT BKN',
    sourceUrl: 'https://www.bkn.go.id/',
    publicationDate: '2026-12-25',
    verifiedAt: '2026-12-25',
    isOfficialConfirmed: true,
    statusLabel: 'Portal Resmi',
    summary:
      'Periksa pengumuman resmi Badan Kepegawaian Negara dan simulasi resmi CAT BKN (https://cat.bkn.go.id/) untuk memastikan informasi terbaru terkait jadwal pelaksanaan seleksi di instansi pusat maupun daerah.',
  },
  {
    id: 'ann-edu-prediction-2027',
    title: 'Fokus Latihan 2026–2027: Penalaran HOTS, Literasi Data & Etika Digital',
    category: 'Prediksi Edukasi',
    sourceName: 'Tim Kurikulum LulusAja',
    sourceUrl: 'https://www.menpan.go.id/',
    publicationDate: '2026-12-25',
    verifiedAt: '2026-12-25',
    isOfficialConfirmed: false,
    statusLabel: 'Prediksi Edukasi (Bukan Pengumuman Resmi)',
    summary:
      'Analisis edukasi internal berdasarkan tren kisi-kisi terbaru menyarankan peserta memperbanyak latihan evaluasi & refleksi informasi (TWK/Bahasa Indonesia), penalaran induktif & matriks 3×3 (TIU), serta studi kasus etika TIK dan pelayanan publik inklusif (TKP).',
  },
];
