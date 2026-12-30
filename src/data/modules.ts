import type { LearningModule } from '../types';

export const LEARNING_MODULES: LearningModule[] = [
  {
    id: 'mod-twk-pancasila',
    category: 'TWK',
    subcategory: 'Pancasila',
    level: 'Pemula',
    orderIndex: 1,
    title: 'Fondasi & Pengamalan Nilai Pancasila dalam Pelayanan ASN',
    estimatedMinutes: 15,
    objectives: [
      'Memahami perbedaan penekanan Sila ke-1 hingga Sila ke-5 dalam studi kasus sehari-hari.',
      'Mampu mengidentifikasi butir pengamalan Pancasila pada situasi birokrasi dan kemasyarakatan.',
      'Menghindari jebakan opsi yang mirip antara Sila ke-2 dan Sila ke-5.',
    ],
    introduction:
      'Soal Pancasila pada TWK modern jarang sekadar menghafal teks sila. Penilaian berfokus pada penalaran kasus: bagaimana seorang warga negara dan ASN menerapkan nilai luhur Pancasila saat menghadapi dilema layanan.',
    sections: [
      {
        heading: 'Membedakan Sila ke-2 dan Sila ke-5',
        body: 'Sila ke-2 (Kemanusiaan yang Adil dan Beradab) menekankan martabat manusia, empati, dan perlakuan tanpa diskriminasi antarindividu. Sementara Sila ke-5 (Keadilan Sosial) berfokus pada pemerataan hak, kesejahteraan publik, hemat sumber daya, serta keseimbangan hak dan kewajiban sosial.',
        example:
          'Melayani warga lansia tanpa membedakan status sosial → Sila ke-2. Mengalokasikan anggaran desa untuk fasilitas umum merata → Sila ke-5.',
      },
      {
        heading: 'Kaitan dengan Integritas & Anti-Radikalisme',
        body: 'Nilai Persatuan (Sila ke-3) dan Musyawarah (Sila ke-4) menjadi benteng terhadap ego kelompok serta mendorong pengambilan keputusan yang inklusif.',
      },
    ],
    summaryPoints: [
      'Sila 1: Toleransi dan kebebasan beragama tanpa paksaan.',
      'Sila 2: Persamaan derajat dan martabat kemanusiaan.',
      'Sila 3: Kepentingan bangsa di atas kepentingan golongan.',
      'Sila 4: Musyawarah mufakat dan tanggung jawab atas hasil bersama.',
      'Sila 5: Keadilan distributif, gaya hidup sederhana, dan penghargaan karya.',
    ],
    miniQuizQuestionIds: ['twk-001', 'twk-003'],
    isPremium: false,
  },
  {
    id: 'mod-twk-uud',
    category: 'TWK',
    subcategory: 'UUD 1945',
    level: 'Menengah',
    orderIndex: 2,
    title: 'Konstitusi, Pasal Kunci UUD 1945, dan Lembaga Negara',
    estimatedMinutes: 20,
    objectives: [
      'Mengingat peta pasal penting UUD NRI 1945 yang sering diujikan.',
      'Membedakan kewenangan Mahkamah Konstitusi, Mahkamah Agung, dan Komisi Yudisial.',
    ],
    introduction:
      'Memahami alur bab dalam UUD 1945 mempermudah Anda menjawab soal tata negara tanpa harus menghafal seluruh ayat secara kaku.',
    sections: [
      {
        heading: 'Peta Cepat Pasal Kesejahteraan & Pendidikan',
        body: 'Pasal 27 mengatur kesamaan hukum & hak pekerjaan. Pasal 31 mengatur hak pendidikan. Pasal 32 membahas kebudayaan nasional. Pasal 33 mengatur perekonomian nasional dan SDA. Pasal 34 memuat jaminan negara bagi fakir miskin dan anak terlantar.',
      },
      {
        heading: 'Perbedaan MK vs MA',
        body: 'Mahkamah Konstitusi (Pasal 24C) menguji Undang-Undang terhadap UUD 1945, sedangkan Mahkamah Agung (Pasal 24A) menguji peraturan perundang-undangan di bawah Undang-Undang terhadap Undang-Undang.',
      },
    ],
    summaryPoints: [
      'Pasal 18: Pemerintahan daerah & otonomi dalam NKRI.',
      'Pasal 34 Ayat (1): Pemeliharaan fakir miskin & anak terlantar.',
      'Pengujian UU terhadap UUD → MK; Peraturan di bawah UU terhadap UU → MA.',
    ],
    miniQuizQuestionIds: ['twk-002', 'twk-009'],
    isPremium: false,
  },
  {
    id: 'mod-tiu-persentase',
    category: 'TIU',
    subcategory: 'Persentase',
    level: 'Pemula',
    orderIndex: 3,
    title: 'Trik Hitung Cepat Persentase, Pecahan Istimewa, dan Diskon',
    estimatedMinutes: 15,
    objectives: [
      'Mengonversi persen umum menjadi pecahan sederhana secara otomatis.',
      'Menghitung diskon dan perbandingan persentase tanpa kalkulator.',
    ],
    introduction:
      'Kecepatan dan akurasi adalah kunci di TIU. Menggunakan pecahan istimewa dan dekomposisi persen (misalnya 15% = 10% + 5%) menghemat banyak waktu saat simulasi CAT.',
    sections: [
      {
        heading: 'Rumus Inti Persentase',
        body: 'Setiap persentase dapat langsung diubah menjadi pembagi bulat yang mudah dihitung di kepala.',
        formulaLatex: '25\\% = \\frac{25}{100} = \\frac{1}{4}, \\qquad 20\\% = \\frac{1}{5}, \\qquad 12{,}5\\% = \\frac{1}{8}',
        example: 'Untuk menghitung 25% dari 240, cukup bagi 240 dengan 4 → hasil langsung 60.',
      },
      {
        heading: 'Strategi Dekomposisi Diskon',
        body: 'Jika persentase bukan kelipatan bulat sederhana, pecah menjadi penjumlahan 10%, 5%, atau 1%. Misalnya diskon 15% dari Rp160.000: 10% = Rp16.000, lalu 5% = Rp8.000, total diskon Rp24.000.',
        formulaLatex: '\\text{Harga Akhir} = \\text{Harga Awal} \\times (1 - d)',
      },
    ],
    summaryPoints: [
      'Hafalkan 10% (÷10), 20% (÷5), 25% (÷4), 50% (÷2), 12,5% (÷8).',
      'Periksa kembali apakah soal menanyakan "besar diskon" atau "harga setelah diskon".',
    ],
    miniQuizQuestionIds: ['tiu-001', 'tiu-002'],
    isPremium: false,
  },
  {
    id: 'mod-tiu-logika',
    category: 'TIU',
    subcategory: 'Silogisme & Logika',
    level: 'Menengah',
    orderIndex: 4,
    title: 'Silogisme, Diagram Venn, dan Deret Bertingkat',
    estimatedMinutes: 20,
    objectives: [
      'Menarik simpulan valid dari premis "semua" dan "sebagian".',
      'Mengenali pola deret aritmetika bertingkat dua dan rotasi figural.',
    ],
    introduction:
      'Banyak peserta keliru karena menggunakan asumsi pribadi pada soal logika. Gunakan diagram himpunan sederhana agar simpulan selalu berdasar pada premis yang tertulis.',
    sections: [
      {
        heading: 'Aturan Emas Premis "Semua" + "Sebagian"',
        body: 'Jika premis menyatakan himpunan A berada di dalam B, dan sebagian B memiliki sifat C, maka tidak otomatis sebagian A memiliki sifat C—simpulan paling aman adalah "sebagian A mungkin memiliki sifat C".',
      },
      {
        heading: 'Perbandingan Berbalik Nilai',
        body: 'Semakin banyak pekerja dengan laju sama, semakin singkat waktu pengerjaan. Gunakan persamaan total beban kerja konstan.',
        formulaLatex: 'P_1 \\times W_1 = P_2 \\times W_2',
      },
    ],
    summaryPoints: [
      'Jangan berasumsi di luar premis.',
      'Pada deret angka, uji baris selisih pertama terlebih dahulu.',
      'Cek kata kunci "pekerja tambahan" vs "total pekerja".',
    ],
    miniQuizQuestionIds: ['tiu-003', 'tiu-005', 'tiu-006'],
    isPremium: true,
  },
  {
    id: 'mod-tkp-pelayanan',
    category: 'TKP',
    subcategory: 'Pelayanan Publik',
    level: 'Pemula',
    orderIndex: 5,
    title: 'Strategi Menilai Opsi Skor 1–5 pada TKP BerAKHLAK',
    estimatedMinutes: 15,
    objectives: [
      'Memahami bahwa opsi TKP bukan sekadar benar atau salah, melainkan spektrum efektivitas 1 sampai 5.',
      'Menerapkan kerangka keputusan cepat pada pelayanan publik, TIK, dan anti-radikalisme.',
    ],
    introduction:
      'Setiap soal TKP memiliki bobot nilai 1 hingga 5 pada setiap opsi A–E. Kunci meraih skor tinggi (di atas 166 pada referensi historis 2024) adalah memilih tindakan paling solutif, empatik, tuntas, dan sesuai kewenangan.',
    sections: [
      {
        heading: 'Rumus Eliminasi Opsi Skor Rendah',
        body: 'Opsi bernilai 1–2 umumnya bersifat pasif, menunda tanpa alasan, menyalahkan pihak lain, atau bersikap emosional. Opsi bernilai 4 biasanya sudah benar namun kurang satu unsur penting seperti koordinasi, transparansi, atau kepastian waktu.',
      },
      {
        heading: 'Kerangka 4 Langkah Menangani Keluhan',
        body: 'Saat warga menyampaikan keluhan: (1) dengarkan dengan tenang, (2) sampaikan empati/permohonan maaf atas ketidaknyamanan, (3) jelaskan fakta kendala secara jujur, (4) berikan kepastian waktu atau solusi tindak lanjut.',
      },
    ],
    summaryPoints: [
      'Pelayanan Publik: proaktif, ramah, empatik, dan tuntas.',
      'Profesionalisme: akurat, kolaboratif, dan menjaga tenggat.',
      'Anti-Radikalisme: tegas menolak dengan tenang dan melalui jalur pelaporan resmi.',
    ],
    miniQuizQuestionIds: ['tkp-001', 'tkp-002', 'tkp-010'],
    isPremium: false,
  },
];

export const LEARNING_ROADMAP = [
  {
    step: 1,
    title: 'Pemetaan Awal & Dasar Konsep',
    desc: 'Pelajari modul fondasi TWK, trik persen TIU, dan rubrik skor 1–5 TKP.',
    duration: 'Minggu 1–2',
  },
  {
    step: 2,
    title: 'Latihan Interaktif Terarah',
    desc: 'Kerjakan soal harian dengan umpan balik langsung dan catat kekeliruan di Buku Kesalahan.',
    duration: 'Minggu 3–4',
  },
  {
    step: 3,
    title: 'Penguatan Submateri Lemah',
    desc: 'Fokuskan latihan adaptif dan pengulangan Buku Kesalahan pada topik dengan akurasi di bawah 65%.',
    duration: 'Minggu 5–6',
  },
  {
    step: 4,
    title: 'Simulasi CAT & Manajemen Waktu',
    desc: 'Uji ketahanan fokus dengan timer server-authoritative dan evaluasi hasil menyeluruh.',
    duration: 'Minggu 7–8',
  },
];
