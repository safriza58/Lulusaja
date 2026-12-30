export type LibraryResourceCategory =
  | 'Panduan Persiapan'
  | 'Ringkasan TWK'
  | 'Rumus TIU'
  | 'Strategi TKP'
  | 'Checklist Belajar'
  | 'Manajemen Waktu'
  | 'Lembar Kerja'
  | 'Dokumen Resmi';

export interface DigitalLibraryItem {
  id: string;
  title: string;
  category: LibraryResourceCategory;
  summary: string;
  content: string;
  estimatedReadMinutes: number;
  officialUrl?: string;
  isPremium: boolean;
  updatedAt: string;
  downloadable: boolean;
}

export const INITIAL_DIGITAL_LIBRARY: DigitalLibraryItem[] = [
  {
    id: 'lib-panduan-skd',
    title: 'Panduan Lengkap Persiapan SKD CPNS dari Nol',
    category: 'Panduan Persiapan',
    summary: 'Peta alur belajar bertahap bagi peserta pemula: pengenalan format CAT, strategi tiga pilar TWK/TIU/TKP, hingga evaluasi mingguan.',
    estimatedReadMinutes: 6,
    isPremium: false,
    downloadable: true,
    updatedAt: '2026-12-01',
    content: `1. Memahami Struktur Seleksi Kompetensi Dasar (SKD)
SKD terdiri atas tiga kelompok uji: Tes Wawasan Kebangsaan (TWK), Tes Intelegensia Umum (TIU), dan Tes Karakteristik Pribadi (TKP). Pada referensi historis SKD 2024 (KepmenPANRB 321/2024), komposisi terdiri dari 110 soal dalam 100 menit (30 TWK, 35 TIU, 45 TKP).

2. Urutan Belajar Efektif
- Minggu 1–2: Pahami konsep dasar TWK (Pancasila, UUD 1945, NKRI, Bhinneka Tunggal Ika) dan kuasai operasi hitung cepat TIU.
- Minggu 3: Latih kepekaan pola jawaban Skor 5 pada soal TKP sambil mengisi Buku Kesalahan Saya.
- Minggu 4+: Rutin simulasi CAT berwaktu untuk mengasah ritme 50–54 detik per soal.

3. Prinsip Evaluasi
Selalu utamakan ketelitian pembahasan dibanding mengejar jumlah soal tanpa refleksi. Catat konsep yang keliru di Buku Kesalahan dan ulangi dalam 1, 3, dan 7 hari berikutnya.`,
  },
  {
    id: 'lib-ringkasan-twk',
    title: 'Ringkasan Inti TWK: Pilar Negara & Bahasa Indonesia',
    category: 'Ringkasan TWK',
    summary: 'Intisari Pancasila, pasal strategis UUD 1945, Bhinneka Tunggal Ika, bela negara, integritas ASN, dan kaidah PUEBI/EYD V.',
    estimatedReadMinutes: 8,
    isPremium: false,
    downloadable: true,
    updatedAt: '2026-12-05',
    content: `A. Pancasila dalam Praktik Pemerintahan
- Sila 1: Kebebasan beragama & toleransi antarumat.
- Sila 2: Penghormatan HAM & persamaan martabat.
- Sila 3: Mengutamakan kepentingan bangsa di atas golongan.
- Sila 4: Musyawarah mufakat & keterbukaan aspirasi.
- Sila 5: Keadilan sosial, pemerataan layanan publik, anti-diskriminasi.

B. Pasal Kunci UUD 1945 (Amandemen)
- Pasal 1 Ayat (3): Negara Indonesia adalah negara hukum.
- Pasal 27 Ayat (3): Hak dan kewajiban bela negara.
- Pasal 28A–28J: Hak Asasi Manusia dan batasannya.
- Pasal 30 Ayat (1): Hak dan kewajiban pertahanan & keamanan.
- Pasal 31: Hak mendapatkan pendidikan.

C. Bahasa Indonesia (EYD V)
Perhatikan penulisan kata baku (risiko, analisis, efektivitas, apotek, izin, praktik), kalimat efektif (subjek-predikat jelas, tidak pleonasme), serta pemakaian huruf kapital pada nama lembaga dan jabatan yang diikuti nama orang.`,
  },
  {
    id: 'lib-rumus-tiu',
    title: 'Buku Saku Rumus Cepat TIU & Penalaran',
    category: 'Rumus TIU',
    summary: 'Kumpulan rumus praktis pecahan, perbandingan senilai/berbalik nilai, kecepatan-jarak-waktu, diskon ganda, dan hukum silogisme.',
    estimatedReadMinutes: 7,
    isPremium: false,
    downloadable: true,
    updatedAt: '2026-12-10',
    content: `1. Pecahan & Persentase Populer
- 1/2 = 50% | 1/4 = 25% | 3/4 = 75%
- 1/8 = 12,5% | 3/8 = 37,5% | 5/8 = 62,5% | 7/8 = 87,5%
- 1/3 ≈ 33,33% | 2/3 ≈ 66,67% | 1/6 ≈ 16,67%

2. Kecepatan, Jarak, Waktu
- s = v × t
- Berpapasan bersamaan: t = s / (v1 + v2)
- Menyusul: t = selisih jarak awal / (v_cepat - v_lambat)

3. Kerja Bersama
- t_gabungan = (A × B) / (A + B)

4. Diskon Ganda
- Diskon total = d1 + d2 - (d1 × d2) / 100

5. Penalaran Logis
- Modus Ponens: (P → Q) dan P ⟹ Q
- Modus Tollens: (P → Q) dan ¬Q ⟹ ¬P
- Silogisme: (P → Q) dan (Q → R) ⟹ (P → R)`,
  },
  {
    id: 'lib-strategi-tkp',
    title: 'Strategi Menjawab TKP Skor Optimal (Skala 1–5)',
    category: 'Strategi TKP',
    summary: 'Panduan mengenali sudut pandang ASN profesional untuk enam aspek TKP: Pelayanan Publik, Jejaring, Sosial Budaya, TIK, Profesionalisme, dan Anti-Radikalisme.',
    estimatedReadMinutes: 5,
    isPremium: false,
    downloadable: true,
    updatedAt: '2026-12-08',
    content: `Enam Indikator Utama TKP:
1. Pelayanan Publik: Utamakan kepuasan masyarakat, kejelasan prosedur, empati, dan kecepatan layanan tanpa melanggar aturan.
2. Jejaring Kerja: Pilih opsi kolaboratif, terbuka menerima masukan, dan berbagi informasi positif antarunit.
3. Sosial Budaya: Hormati perbedaan budaya, agama, dan adat; bersikap inklusif dan menengahi konflik secara damai.
4. TIK: Responsif terhadap digitalisasi, menjaga keamanan data dinas, dan proaktif mempelajari alat baru.
5. Profesionalisme: Tenang di bawah tekanan, jujur, patuh pada tenggat waktu, dan tidak mencampur urusan pribadi dengan dinas.
6. Anti-Radikalisme: Verifikasi fakta, tolak provokasi, utamakan Pancasila & NKRI, dan gunakan jalur pelaporan resmi.`,
  },
  {
    id: 'lib-checklist-belajar',
    title: 'Checklist Mingguan Persiapan SKD',
    category: 'Checklist Belajar',
    summary: 'Daftar periksa mingguan yang dapat diunduh untuk memantau konsistensi materi, latihan soal, flashcard, dan simulasi.',
    estimatedReadMinutes: 3,
    isPremium: false,
    downloadable: true,
    updatedAt: '2026-12-12',
    content: `[ ] Menyelesaikan minimal 2 modul materi dasar (TWK/TIU/TKP)
[ ] Mengerjakan Tantangan Harian minimal 5 dari 7 hari
[ ] Mengulang seluruh soal jatuh tempo di Buku Kesalahan Saya
[ ] Melakukan 2 sesi Flashcard Pintar (rumus TIU & konsep TWK)
[ ] Mencoba 1 permainan kecepatan (Matematika Cepat / Deret Angka)
[ ] Menyelesaikan 1 simulasi CAT berwaktu & meninjau pembahasannya
[ ] Mencatat 3 topik terlemah untuk fokus minggu berikutnya`,
  },
  {
    id: 'lib-manajemen-waktu',
    title: 'Panduan Manajemen Waktu 100 Menit Ujian CAT',
    category: 'Manajemen Waktu',
    summary: 'Strategi alokasi waktu per kategori agar seluruh 110 soal terbaca tanpa panik di menit terakhir.',
    estimatedReadMinutes: 4,
    isPremium: false,
    downloadable: true,
    updatedAt: '2026-12-14',
    content: `Strategi Pembagian Waktu (Referensi 110 Soal / 100 Menit):
- Menit 0–25: Kerjakan TKP (45 soal, ~33 detik/soal). Fokus ambil poin tinggi secara konsisten saat pikiran masih segar.
- Menit 25–50: Kerjakan TWK (30 soal, ~50 detik/soal). Tandai ragu-ragu pada bacaan panjang.
- Menit 50–88: Kerjakan TIU (35 soal, ~65 detik/soal). Dahulukan verbal & deret mudah sebelum soal cerita panjang.
- Menit 88–100: Kembali ke daftar soal bertanda ragu-ragu atau belum terjawab. Jangan biarkan satu pun soal kosong karena tidak ada pengurangan nilai pada referensi historis SKD 2024.`,
  },
  {
    id: 'lib-lembar-kerja',
    title: 'Lembar Kerja Pelacak Skor & Kesalahan Pribadi',
    category: 'Lembar Kerja',
    summary: 'Template cetak sederhana untuk mencatat skor simulasi, durasi per kategori, serta pola kesalahan berulang.',
    estimatedReadMinutes: 3,
    isPremium: false,
    downloadable: true,
    updatedAt: '2026-12-15',
    content: `LEMBAR KERJA EVALUASI SIMULASI SKD — LULUSAJA

Tanggal Simulasi : ____________________
Nama Paket       : ____________________

Skor TWK : _____   Target Referensi 2024 (Umum): 65
Skor TIU : _____   Target Referensi 2024 (Umum): 80
Skor TKP : _____   Target Referensi 2024 (Umum): 166
Total    : _____

3 Topik yang Paling Banyak Salah:
1. _______________________________________
2. _______________________________________
3. _______________________________________

Rencana Perbaikan Minggu Depan:
- ________________________________________
- ________________________________________`,
  },
  {
    id: 'lib-link-resmi-bkn',
    title: 'Tautan Resmi Pemerintah Cek CPNS, Formasi, Jadwal & Sertifikat',
    category: 'Dokumen Resmi',
    summary: 'Kumpulan lengkap tautan portal resmi pemerintah (.go.id) terverifikasi untuk cek pembukaan CPNS, formasi, jadwal, CAT, sertifikat, dan helpdesk.',
    estimatedReadMinutes: 2,
    officialUrl: 'https://sscasn.bkn.go.id/',
    isPremium: false,
    downloadable: false,
    updatedAt: '2026-12-30',
    content: `Selalu verifikasi informasi seleksi CPNS hanya melalui saluran resmi pemerintah (.go.id) berikut:
- Portal Pendaftaran & Akun SSCASN: https://sscasn.bkn.go.id/
- Cek Formasi & Instansi Nasional: https://sscasn.bkn.go.id/daftar-formasi/
- Buku Petunjuk Pendaftaran SSCASN: https://sscasn.bkn.go.id/buku-petunjuk/
- Pengumuman Jadwal & Pembukaan CPNS (BKN): https://www.bkn.go.id/category/publikasi/pengumuman/
- Portal Resmi BKN RI: https://www.bkn.go.id/
- Kebijakan & Formasi Kementerian PAN-RB: https://www.menpan.go.id/
- Portal & Simulasi Resmi CAT BKN: https://cat.bkn.go.id/
- Unduh & Cek Sertifikat SKD CAT BKN: https://sertificat.bkn.go.id/
- JDIH KemenPAN-RB (Regulasi & Passing Grade): https://jdih.menpan.go.id/
- JDIH BKN RI & Arsip Regulasi: https://jdih.bkn.go.id/ | https://www.bkn.go.id/regulasi/
- Helpdesk SSCASN & Pengaduan Resmi: https://helpdesk-sscasn.bkn.go.id/ | https://support-siasn.bkn.go.id/ | https://www.lapor.go.id/

Catatan: LulusAja adalah platform edukasi independen dan bukan portal resmi pemerintah.`,
  },
];
