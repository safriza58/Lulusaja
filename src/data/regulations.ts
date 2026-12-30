import type {
  CurriculumVersion,
  ExamCategory,
  OfficialRegulation,
} from '../types';

export const OFFICIAL_REGULATIONS: OfficialRegulation[] = [
  {
    id: 'reg-kepmenpanrb-321-2024',
    code: 'KepmenPANRB No. 321 Tahun 2024',
    title:
      'Nilai Ambang Batas Seleksi Kompetensi Dasar Pengadaan Pegawai Negeri Sipil Tahun Anggaran 2024',
    issuer: 'Kementerian PANRB Republik Indonesia',
    publicationDate: '2024-07-29',
    verifiedAt: '2026-12-25',
    url: 'https://jdih.menpan.go.id/dokumen-hukum/keputusan-menteri-pendayagunaan-aparatur-negara-dan-reformasi-birokrasi-nomor-321-tahun-2024-tentang-1851',
    status: 'Referensi Historis',
    curriculumVersion: 'SKD_2024',
    summary:
      'Menetapkan ambang batas SKD TA 2024 (110 soal: 30 TWK, 35 TIU, 45 TKP; 100 menit umum / 130 menit disabilitas sensorik netra). Umum: TWK 65, TIU 80, TKP 166. Cumlaude/Diaspora: kumulatif 311, TIU 85. Disabilitas/Papua/Daerah Tertinggal: kumulatif 286, TIU 60.',
    keyChanges: [
      'Istilah TWK mencakup Pilar Negara (Pancasila, UUD 1945, NKRI, Bhinneka Tunggal Ika).',
      'TIU Verbal mencakup Analogi Kata, Silogisme, dan Penalaran Analitis.',
      'TIU Figural mencakup Analogi, Ketidaksamaan, dan Serial.',
      'TKP mencakup Pelayanan Publik, Jejaring Kerja, Sosial Budaya, TIK, Profesionalisme, dan Anti-Radikalisme.',
    ],
    passingGradesUmum: { TWK: 65, TIU: 80, TKP: 166 },
    questionCounts: { TWK: 30, TIU: 35, TKP: 45 },
    durationMinutesNormal: 100,
    durationMinutesDisabilityNetra: 130,
    sourceNote:
      'Referensi historis TA 2024 terverifikasi dari publikasi resmi KemenPANRB (2024-07-29). Disimpan terpisah dari regulasi periode terbaru.',
  },
  {
    id: 'reg-kepmenpanrb-674-2026',
    code: 'KepmenPANRB No. 674 Tahun 2026',
    title:
      'Mekanisme Seleksi Pengadaan Pegawai Negeri Sipil dan Nilai Ambang Batas Seleksi Kompetensi Dasar Tahun Anggaran 2026',
    issuer: 'Kementerian PANRB Republik Indonesia (ditetapkan oleh Menteri PANRB Rini Widyantini)',
    publicationDate: '2026-11-20',
    verifiedAt: '2026-12-26',
    url: 'https://data-jdih.menpan.go.id/dokumen/2026kepmenpanrb674.pdf',
    status: 'Berlaku',
    curriculumVersion: 'SKD_2026_2027',
    summary:
      'Mengatur mekanisme seleksi CPNS dan ambang batas SKD TA 2026 (110 soal: 30 TWK, 35 TIU, 45 TKP; 100 menit umum / 130 menit disabilitas sensorik netra; maks 550). PG Umum: TWK 65, TIU 80, TKP 166. Cumlaude/Diaspora: kumulatif 311, TIU 85. Disabilitas/Papua: kumulatif 286, TIU 60. Olahragawan berprestasi: nilai terendah pelamar kebutuhan khusus tersebut. Tersedia opsi memakai nilai SKD 2024 bagi pelamar memenuhi syarat.',
    keyChanges: [
      'Judul, penandatangan (Rini Widyantini), dan tanggal penetapan (20 November 2026) terverifikasi langsung pada metadata PDF resmi data-jdih.menpan.go.id.',
      'Ambang batas kebutuhan umum (TWK 65, TIU 80, TKP 166) dan format 110 soal / 100 menit terkonfirmasi dari beberapa publikasi.',
      'Rincian redaksi per-submateri baru (mis. Penalaran Induktif, Perbandingan Kuantitatif multi-data, Matriks 3×3, Adaptasi TIK) tetap ditandai Menunggu Verifikasi Lampiran PDF Resmi sebelum diklaim sebagai perubahan resmi penuh.',
    ],
    passingGradesUmum: { TWK: 65, TIU: 80, TKP: 166 },
    questionCounts: { TWK: 30, TIU: 35, TKP: 45 },
    durationMinutesNormal: 100,
    durationMinutesDisabilityNetra: 130,
    sourceNote:
      'Metadata PDF resmi (2026kepmenpanrb674.pdf) terverifikasi pada 2026-12-26 via penelusuran JDIH KemenPANRB. Seluruh lampiran sub-materi terperinci tetap perlu verifikasi editor terhadap teks lengkap PDF resmi sebelum klaim definitif.',
  },
];

export interface OfficialPortalSource {
  id: string;
  name: string;
  agency: string;
  url: string;
  category: 'Pendaftaran & Formasi' | 'Jadwal & Pengumuman' | 'Ujian & Sertifikat' | 'Regulasi' | 'Helpdesk & Pengaduan';
  checkFor: string;
  verifiedAt: string;
}

export const OFFICIAL_PORTAL_SOURCES: OfficialPortalSource[] = [
  {
    id: 'sscasn-main',
    name: 'Portal Pendaftaran SSCASN BKN',
    agency: 'Badan Kepegawaian Negara',
    url: 'https://sscasn.bkn.go.id/',
    category: 'Pendaftaran & Formasi',
    checkFor: 'Cek pembukaan pendaftaran CPNS/CASN resmi, buat akun pelamar, cetak kartu ujian, dan hasil seleksi.',
    verifiedAt: '2026-12-30',
  },
  {
    id: 'sscasn-formasi',
    name: 'Cek Formasi & Instansi CPNS (SSCASN)',
    agency: 'Badan Kepegawaian Negara',
    url: 'https://sscasn.bkn.go.id/daftar-formasi/',
    category: 'Pendaftaran & Formasi',
    checkFor: 'Cari daftar formasi resmi berdasarkan instansi pusat/daerah, jabatan, dan kualifikasi pendidikan.',
    verifiedAt: '2026-12-30',
  },
  {
    id: 'sscasn-panduan',
    name: 'Buku Petunjuk Pendaftaran SSCASN',
    agency: 'Badan Kepegawaian Negara',
    url: 'https://sscasn.bkn.go.id/buku-petunjuk/',
    category: 'Pendaftaran & Formasi',
    checkFor: 'Panduan resmi alur registrasi akun, verifikasi NIK/KK, unggah dokumen, dan tata cara melamar.',
    verifiedAt: '2026-12-30',
  },
  {
    id: 'bkn-pengumuman',
    name: 'Pengumuman Jadwal & Pembukaan CPNS (BKN)',
    agency: 'Badan Kepegawaian Negara',
    url: 'https://www.bkn.go.id/category/publikasi/pengumuman/',
    category: 'Jadwal & Pengumuman',
    checkFor: 'Cek pengumuman resmi kapan CPNS dibuka, jadwal tahapan seleksi nasional, dan surat perpanjangan.',
    verifiedAt: '2026-12-30',
  },
  {
    id: 'bkn-home',
    name: 'Portal Utama BKN RI',
    agency: 'Badan Kepegawaian Negara',
    url: 'https://www.bkn.go.id/',
    category: 'Jadwal & Pengumuman',
    checkFor: 'Siaran pers, informasi resmi kepala BKN, statistik ASN, dan pengumuman kepegawaian nasional.',
    verifiedAt: '2026-12-30',
  },
  {
    id: 'menpan-home',
    name: 'Portal Resmi Kementerian PAN-RB',
    agency: 'Kementerian PANRB RI',
    url: 'https://www.menpan.go.id/',
    category: 'Jadwal & Pengumuman',
    checkFor: 'Cek penetapan total kebutuhan formasi nasional, kebijakan pengadaan CASN, dan info resmi pembukaan.',
    verifiedAt: '2026-12-30',
  },
  {
    id: 'cat-bkn',
    name: 'Portal & Simulasi Resmi CAT BKN',
    agency: 'PPSR BKN RI',
    url: 'https://cat.bkn.go.id/',
    category: 'Ujian & Sertifikat',
    checkFor: 'Jadwal fasilitasi pelaksanaan CAT nasional dan akses simulasi resmi CAT milik BKN.',
    verifiedAt: '2026-12-30',
  },
  {
    id: 'sertificat-bkn',
    name: 'Unduh & Cek Sertifikat SKD CAT BKN',
    agency: 'Badan Kepegawaian Negara',
    url: 'https://sertificat.bkn.go.id/',
    category: 'Ujian & Sertifikat',
    checkFor: 'Cek keaslian skor resmi SKD dan unduh sertifikat nilai CAT BKN menggunakan NIK & nomor peserta.',
    verifiedAt: '2026-12-30',
  },
  {
    id: 'jdih-menpan',
    name: 'JDIH Kementerian PAN-RB',
    agency: 'Kementerian PANRB RI',
    url: 'https://jdih.menpan.go.id/',
    category: 'Regulasi',
    checkFor: 'Cek naskah hukum KepmenPANRB/PermenPANRB terkait mekanisme seleksi & Nilai Ambang Batas SKD/SKB.',
    verifiedAt: '2026-12-30',
  },
  {
    id: 'jdih-bkn',
    name: 'JDIH BKN RI',
    agency: 'Badan Kepegawaian Negara',
    url: 'https://jdih.bkn.go.id/',
    category: 'Regulasi',
    checkFor: 'Basis data peraturan kepegawaian resmi, Peraturan BKN, dan dokumen hukum manajemen ASN.',
    verifiedAt: '2026-12-30',
  },
  {
    id: 'bkn-regulasi',
    name: 'Arsip Regulasi & Surat Jadwal BKN',
    agency: 'Badan Kepegawaian Negara',
    url: 'https://www.bkn.go.id/regulasi/',
    category: 'Regulasi',
    checkFor: 'Surat edaran resmi Kepala BKN & Deputi mengenai jadwal penyesuaian pengadaan CASN.',
    verifiedAt: '2026-12-30',
  },
  {
    id: 'helpdesk-sscasn',
    name: 'Helpdesk Resmi SSCASN BKN',
    agency: 'Badan Kepegawaian Negara',
    url: 'https://helpdesk-sscasn.bkn.go.id/',
    category: 'Helpdesk & Pengaduan',
    checkFor: 'Bantuan kendala akun SSCASN, lupa password, reset MFA, verifikasi perguruan tinggi/prodi, & tiket aduan.',
    verifiedAt: '2026-12-30',
  },
  {
    id: 'support-siasn',
    name: 'Helpdesk SIASN & SP4N-LAPOR! Nasional',
    agency: 'BKN & KemenPANRB',
    url: 'https://support-siasn.bkn.go.id/',
    category: 'Helpdesk & Pengaduan',
    checkFor: 'Konsultasi teknis kendala pelaksanaan seleksi CPNS dan kanal pengaduan resmi pemerintah.',
    verifiedAt: '2026-12-30',
  },
  {
    id: 'lapor-go-id',
    name: 'SP4N-LAPOR! Pengaduan Layanan Publik',
    agency: 'Pemerintah RI (KemenPANRB)',
    url: 'https://www.lapor.go.id/',
    category: 'Helpdesk & Pengaduan',
    checkFor: 'Kanal resmi aspirasi & pengaduan masyarakat untuk pelaksanaan seleksi CASN/CPNS di instansi.',
    verifiedAt: '2026-12-30',
  },
];

export const CURRICULUM_VERSIONS: {
  id: CurriculumVersion;
  label: string;
  shortLabel: string;
  badgeText: string;
  description: string;
  regulationCode: string;
}[] = [
  {
    id: 'SKD_2024',
    label: 'SKD CPNS 2024',
    shortLabel: 'SKD 2024',
    badgeText: 'Referensi Kisi-kisi 2024',
    description:
      'Mengacu pada KepmenPANRB No. 321 Tahun 2024 (Pilar Negara, Analogi Verbal, Ketidaksamaan Figural, dll.). Disimpan terpisah untuk arsip latihan historis.',
    regulationCode: 'KepmenPANRB No. 321 Tahun 2024',
  },
  {
    id: 'SKD_2026_2027',
    label: 'SKD CPNS 2026–2027',
    shortLabel: 'SKD 2026–2027',
    badgeText: 'Sesuai Kisi-kisi Terbaru',
    description:
      'Disusun berdasarkan pembaruan KepmenPANRB No. 674 Tahun 2026: Penalaran Induktif, Perbandingan Kuantitatif Multi-Data, Matriks 3×3, Empat Konsensus Kebangsaan, dan Adaptasi TIK.',
    regulationCode: 'KepmenPANRB No. 674 Tahun 2026',
  },
  {
    id: 'HISTORICAL_PRACTICE',
    label: 'Latihan Historis',
    shortLabel: 'Historis',
    badgeText: 'Referensi Kisi-kisi 2024',
    description:
      'Kumpulan soal latihan berbasis pola ujian tahun-tahun sebelumnya untuk membangun fondasi konsep.',
    regulationCode: 'Referensi Historis',
  },
  {
    id: 'LATEST_CURRICULUM_PRACTICE',
    label: 'Latihan Kisi-kisi Terbaru',
    shortLabel: 'Kisi Terbaru',
    badgeText: 'Sesuai Kisi-kisi Terbaru',
    description:
      'Latihan terarah mengikuti penekanan kompetensi terbaru pada SKD 2026–2027.',
    regulationCode: 'KepmenPANRB No. 674 Tahun 2026',
  },
  {
    id: 'PREDICTIVE_PRACTICE',
    label: 'Latihan Prediksi SKD 2027',
    shortLabel: 'Prediksi 2027',
    badgeText: 'Prediksi SKD 2027',
    description:
      'Latihan HOTS dan skenario kontekstual mutakhir untuk antisipasi tren soal. Bukan soal bocoran dan tidak menjamin muncul di ujian resmi.',
    regulationCode: 'Analisis Tren Internal',
  },
];

export const BANK_TARGETS = {
  phase1InitialBatch: { total: 330, TWK: 90, TIU: 105, TKP: 135 },
  phase2MidTerm: { total: 1000, TWK: 300, TIU: 350, TKP: 350 },
  longTerm: { total: 5000, TWK: 1500, TIU: 1750, TKP: 1750 },
  difficultyDistributionPercent: {
    Pemula: 25,
    Menengah: 35,
    Lanjutan: 30,
    Mahir: 10,
  },
  note: 'Target jumlah soal dan proporsi kesulitan merupakan target edukasi internal LulusAja, bukan alokasi resmi pemerintah.',
};

export const UPDATED_2026_TAXONOMY: Record<ExamCategory, string[]> = {
  TWK: [
    'Nasionalisme',
    'Integritas & Akuntabilitas',
    'Bela Negara',
    'Empat Konsensus Kebangsaan (Pancasila)',
    'Empat Konsensus Kebangsaan (UUD 1945)',
    'Empat Konsensus Kebangsaan (NKRI)',
    'Empat Konsensus Kebangsaan (Bhinneka Tunggal Ika)',
    'Bahasa Indonesia & EYD V',
    'Pemahaman Bacaan',
    'Evaluasi & Refleksi Informasi',
    'Pengetahuan Konstitusi & Peran Warga',
  ],
  TIU: [
    'Penalaran Induktif',
    'Silogisme & Penalaran Deduktif',
    'Penalaran Analitis',
    'Berhitung & Pecahan',
    'Persentase & Perbandingan',
    'Deret Angka & Tabel Pola',
    'Perbandingan Kuantitatif Multi-Data',
    'Pekerjaan & Waktu',
    'Jarak & Kecepatan',
    'Interpretasi Data',
    'Penalaran Figural (Serial)',
    'Penalaran Figural (Analogi)',
    'Penalaran Matriks 3×3',
  ],
  TKP: [
    'Pelayanan Publik Digital',
    'Profesionalisme',
    'Integritas & Konflik Kepentingan',
    'Sosial & Budaya',
    'Jejaring Kerja & Kolaborasi Lintas Instansi',
    'Adaptasi Digital & Transformasi',
    'Keamanan Informasi & Perlindungan Data',
    'Etika Penggunaan Teknologi & AI',
    'Anti-Radikalisme',
    'Resolusi Konflik & Akuntabilitas',
  ],
};
