import type {
  IntelligenceDifficulty,
  IntelligenceDomainId,
  IntelligenceOption,
  IntelligenceQuestion,
  IntelligenceVisualSpec,
  IntelligenceMemoryStimulus,
  VisualCellItem,
} from '../lib/intelligenceTypes.ts';

const SEED_TIMESTAMP = '2026-12-29T00:00:00.000Z';
const SEED_ACTOR = 'system-blueprint-v1';

function buildOptions(id: string, texts: [string, string, string, string]): IntelligenceOption[] {
  const keys: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
  return keys.map((key, idx) => ({
    optionId: `${id}-${key}`,
    key,
    text: texts[idx],
  }));
}

function makeQuestion(params: {
  id: string;
  domain: IntelligenceDomainId;
  question: string;
  options: [string, string, string, string];
  correctKey: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  difficulty: IntelligenceDifficulty;
  visualSpec?: IntelligenceVisualSpec;
  memoryStimulus?: IntelligenceMemoryStimulus;
}): IntelligenceQuestion {
  return {
    id: params.id,
    domain: params.domain,
    question: params.question,
    options: buildOptions(params.id, params.options),
    correctOptionId: `${params.id}-${params.correctKey}`,
    explanation: params.explanation,
    provisionalDifficulty: params.difficulty,
    isProvisionalDifficulty: true,
    discriminationA: null,
    difficultyB: null,
    validationStatus: 'draft_uncalibrated',
    version: 1,
    active: true,
    ...(params.visualSpec ? { visualSpec: params.visualSpec } : {}),
    ...(params.memoryStimulus ? { memoryStimulus: params.memoryStimulus } : {}),
    updatedAt: SEED_TIMESTAMP,
    updatedBy: SEED_ACTOR,
  };
}

function cell(
  shape: VisualCellItem['shape'],
  rotation: number,
  fill: VisualCellItem['fill'],
  count = 1,
  dot: VisualCellItem['dot'] = 'none',
  size: VisualCellItem['size'] = 'md'
): VisualCellItem {
  return { shape, rotation, fill, count, dot, size };
}

function visualOpts(
  id: string,
  items: [VisualCellItem, VisualCellItem, VisualCellItem, VisualCellItem],
  labels: [string, string, string, string] = ['Pola A', 'Pola B', 'Pola C', 'Pola D']
) {
  const keys: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
  return {
    optionCells: keys.map((key, idx) => ({
      optionId: `${id}-${key}`,
      key,
      cell: items[idx],
    })),
    textOptions: labels,
  };
}

// ============================================================================
// 1. PENALARAN LOGIS (20 SOAL: 5 Mudah, 9 Menengah, 6 Sulit)
// ============================================================================
const LOGICAL_QUESTIONS: IntelligenceQuestion[] = [
  makeQuestion({
    id: 'INT-LOG-01',
    domain: 'logical',
    difficulty: 'Mudah',
    question: 'Semua peserta pelatihan membawa buku catatan. Raka adalah peserta pelatihan. Simpulan yang tepat adalah...',
    options: [
      'Raka membawa buku catatan',
      'Sebagian peserta tidak membawa buku catatan',
      'Raka membawa lebih dari satu buku catatan',
      'Semua yang membawa buku catatan adalah peserta pelatihan',
    ],
    correctKey: 'A',
    explanation: 'Premis universal "Semua peserta membawa buku catatan" langsung berlaku bagi Raka sebagai anggota himpunan peserta.',
  }),
  makeQuestion({
    id: 'INT-LOG-02',
    domain: 'logical',
    difficulty: 'Mudah',
    question: 'Jika hari hujan, maka lapangan basah. Hari ini lapangan tidak basah. Simpulan yang sah adalah...',
    options: [
      'Hari ini hujan ringan',
      'Hari ini tidak hujan',
      'Besok akan hujan',
      'Tidak dapat disimpulkan',
    ],
    correctKey: 'B',
    explanation: 'Dengan modus tollens (P → Q, ~Q), kesimpulan yang valid adalah ~P: hari ini tidak hujan.',
  }),
  makeQuestion({
    id: 'INT-LOG-03',
    domain: 'logical',
    difficulty: 'Mudah',
    question: 'Tidak ada siswa kelas X yang mengikuti seminar malam. Sinta mengikuti seminar malam. Maka...',
    options: [
      'Sinta adalah ketua kelas X',
      'Sinta bukan siswa kelas X',
      'Semua siswa kelas X ingin mengikuti seminar malam',
      'Seminar malam khusus siswa kelas X',
    ],
    correctKey: 'B',
    explanation: 'Himpunan siswa kelas X dan peserta seminar malam saling lepas, sehingga Sinta tidak mungkin anggota kelas X.',
  }),
  makeQuestion({
    id: 'INT-LOG-04',
    domain: 'logical',
    difficulty: 'Mudah',
    question: 'Dina lebih tinggi daripada Bima. Bima lebih tinggi daripada Caca. Urutan dari yang paling pendek ke paling tinggi adalah...',
    options: [
      'Dina, Bima, Caca',
      'Bima, Caca, Dina',
      'Caca, Bima, Dina',
      'Caca, Dina, Bima',
    ],
    correctKey: 'C',
    explanation: 'Dari Dina > Bima > Caca, urutan naik dari paling pendek ke paling tinggi adalah Caca, Bima, Dina.',
  }),
  makeQuestion({
    id: 'INT-LOG-05',
    domain: 'logical',
    difficulty: 'Mudah',
    question: 'Semua mamalia bernapas dengan paru-paru. Paus adalah mamalia. Simpulan yang benar adalah...',
    options: [
      'Paus bernapas dengan insang',
      'Paus bernapas dengan paru-paru',
      'Sebagian paus tidak bernapas dengan paru-paru',
      'Semua yang bernapas dengan paru-paru adalah paus',
    ],
    correctKey: 'B',
    explanation: 'Silogisme kategorikal dasar: jika seluruh mamalia bernapas dengan paru-paru dan paus termasuk mamalia, maka paus bernapas dengan paru-paru.',
  }),
  makeQuestion({
    id: 'INT-LOG-06',
    domain: 'logical',
    difficulty: 'Menengah',
    question: 'Sebagian karyawan di gedung A menggunakan kereta listrik. Semua pengguna kereta listrik memiliki kartu elektronik. Simpulan yang pasti benar adalah...',
    options: [
      'Semua karyawan di gedung A memiliki kartu elektronik',
      'Sebagian karyawan di gedung A memiliki kartu elektronik',
      'Tidak ada karyawan gedung A yang memakai kartu elektronik',
      'Semua pemilik kartu elektronik bekerja di gedung A',
    ],
    correctKey: 'B',
    explanation: 'Irisan karyawan gedung A yang menggunakan kereta listrik pasti termasuk dalam himpunan pemilik kartu elektronik.',
  }),
  makeQuestion({
    id: 'INT-LOG-07',
    domain: 'logical',
    difficulty: 'Menengah',
    question: 'Jika lampu merah menyala, maka kendaraan berhenti. Jika kendaraan berhenti, maka pejalan kaki menyeberang. Kontraposisi dari pernyataan gabungan tersebut adalah...',
    options: [
      'Jika pejalan kaki tidak menyeberang, maka lampu merah tidak menyala',
      'Jika pejalan kaki menyeberang, maka lampu merah menyala',
      'Jika lampu merah tidak menyala, maka pejalan kaki tidak menyeberang',
      'Jika kendaraan berjalan, maka pejalan kaki menyeberang',
    ],
    correctKey: 'A',
    explanation: 'Silogisme hipotetis menghasilkan (Merah → Menyeberang). Kontraposisinya adalah (~Menyeberang → ~Merah).',
  }),
  makeQuestion({
    id: 'INT-LOG-08',
    domain: 'logical',
    difficulty: 'Menengah',
    question: 'Lima buku disusun dari kiri ke kanan: F, G, H, I, J. H tepat di tengah. F berada di kiri G, dan J berada di kanan I. Jika F bukan di ujung kiri, maka buku di posisi ke-1 (paling kiri) adalah...',
    options: [
      'G',
      'F',
      'I',
      'J',
    ],
    correctKey: 'C',
    explanation: 'Posisi ke-3 adalah H. Karena F di kiri G dan F bukan di posisi 1, pasangan (F,G) harus di posisi 4–5 (atau 2–3 tidak mungkin karena H=3). Maka I dan J harus mengisi posisi 1–2 dengan I di kiri J, sehingga I paling kiri.',
  }),
  makeQuestion({
    id: 'INT-LOG-09',
    domain: 'logical',
    difficulty: 'Menengah',
    question: 'Pernyataan: "Semua peserta yang lulus ujian telah menyelesaikan latihan praktik." Negasi yang benar dari pernyataan tersebut adalah...',
    options: [
      'Tidak ada peserta lulus ujian yang menyelesaikan latihan praktik',
      'Sebagian peserta yang lulus ujian belum menyelesaikan latihan praktik',
      'Semua peserta yang belum lulus tidak menyelesaikan latihan praktik',
      'Sebagian peserta yang belum lulus telah menyelesaikan latihan praktik',
    ],
    correctKey: 'B',
    explanation: 'Negasi dari "Semua A adalah B" adalah "Ada/sebagian A yang bukan B".',
  }),
  makeQuestion({
    id: 'INT-LOG-10',
    domain: 'logical',
    difficulty: 'Menengah',
    question: 'Hanya pelari yang terdaftar secara resmi yang boleh memasuki lintasan utama. Andi berada di luar lintasan utama. Simpulan yang tepat adalah...',
    options: [
      'Andi tidak terdaftar secara resmi',
      'Andi pasti pelari terdaftar yang sedang beristirahat',
      'Andi bukan peserta resmi maupun penonton',
      'Tidak dapat dipastikan apakah Andi terdaftar atau tidak',
    ],
    correctKey: 'D',
    explanation: 'Terdaftar adalah syarat perlu (Masuk → Terdaftar). Berada di luar lintasan (~Masuk) tidak menentukan apakah Andi terdaftar atau tidak.',
  }),
  makeQuestion({
    id: 'INT-LOG-11',
    domain: 'logical',
    difficulty: 'Menengah',
    question: 'Dalam sebuah rapat, kursi A sampai D melingkar. P duduk berhadapan dengan R. Q duduk tepat di sebelah kanan P. Siapa yang duduk tepat di sebelah kiri P?',
    options: [
      'Q',
      'R',
      'S',
      'Tidak dapat ditentukan',
    ],
    correctKey: 'C',
    explanation: 'Empat kursi melingkar: P berhadapan dengan R, kanan P diisi Q, maka satu-satunya kursi tersisa (kiri P) pasti diisi S.',
  }),
  makeQuestion({
    id: 'INT-LOG-12',
    domain: 'logical',
    difficulty: 'Menengah',
    question: 'Semua dokter di klinik sehat wajib mengikuti pelatihan darurat. Tidak ada peserta pelatihan darurat yang absen pada hari Selasa. Simpulan yang sah adalah...',
    options: [
      'Semua dokter di klinik sehat hadir pada hari Selasa',
      'Sebagian dokter klinik sehat absen pada hari Selasa',
      'Semua orang yang hadir Selasa adalah dokter klinik sehat',
      'Tidak ada dokter klinik sehat yang ikut pelatihan darurat',
    ],
    correctKey: 'A',
    explanation: 'Dokter klinik sehat ⊂ peserta pelatihan darurat, dan tidak ada peserta pelatihan darurat yang absen Selasa, jadi semua dokter klinik sehat hadir Selasa.',
  }),
  makeQuestion({
    id: 'INT-LOG-13',
    domain: 'logical',
    difficulty: 'Menengah',
    question: 'Tiga kota X, Y, Z berada dalam satu garis lurus. Jarak X–Y adalah 40 km, jarak Y–Z adalah 65 km, dan jarak X–Z adalah 25 km. Urutan letak ketiga kota tersebut adalah...',
    options: [
      'X – Y – Z',
      'Y – X – Z',
      'X – Z – Y',
      'Z – Y – X',
    ],
    correctKey: 'B',
    explanation: 'Karena Y–X (40) + X–Z (25) = Y–Z (65), kota X berada di antara Y dan Z (urutan Y–X–Z atau Z–X–Y).',
  }),
  makeQuestion({
    id: 'INT-LOG-14',
    domain: 'logical',
    difficulty: 'Menengah',
    question: 'Seseorang berkata: "Saya akan pergi ke perpustakaan atau ke museum." Ternyata ia tidak pergi ke perpustakaan. Simpulan logisnya adalah...',
    options: [
      'Ia tetap berada di rumah',
      'Ia pergi ke museum',
      'Ia pergi ke kedua tempat sekaligus',
      'Tidak dapat disimpulkan',
    ],
    correctKey: 'B',
    explanation: 'Dengan silogisme disjungtif (P ∨ Q, ~P), maka Q harus benar: ia pergi ke museum.',
  }),
  makeQuestion({
    id: 'INT-LOG-15',
    domain: 'logical',
    difficulty: 'Sulit',
    question: 'Enam kandidat (A–F) dijadwalkan wawancara berurutan 1–6. A harus sebelum C. B harus tepat sebelum D. E berada di posisi ke-4. F berada di posisi ke-6. Siapa yang mungkin berada di posisi ke-1?',
    options: [
      'C atau D',
      'A atau B',
      'E atau F',
      'Hanya A',
    ],
    correctKey: 'B',
    explanation: 'E=4, F=6. Pasangan berurutan (B,D) harus di 1–2 atau 2–3. Jika (B,D)=(1,2), maka B=1, A=3, C=5. Jika (B,D)=(2,3), maka A=1, C=5. Jadi kandidat di posisi 1 hanya A atau B.',
  }),
  makeQuestion({
    id: 'INT-LOG-16',
    domain: 'logical',
    difficulty: 'Sulit',
    question: 'Tiga kotak diberi label "Apel", "Jeruk", dan "Campur". Semua label PASTI salah. Anda hanya boleh mengambil satu buah dari kotak berlabel "Campur", dan ternyata terambil apel. Apa isi sebenarnya dari kotak berlabel "Jeruk"?',
    options: [
      'Apel',
      'Jeruk',
      'Campur',
      'Tidak dapat ditentukan',
    ],
    correctKey: 'C',
    explanation: 'Kotak berlabel "Campur" berisi apel (karena label salah dan bukan campur). Kotak berlabel "Jeruk" tidak mungkin berisi jeruk maupun apel, jadi pasti berisi Campur.',
  }),
  makeQuestion({
    id: 'INT-LOG-17',
    domain: 'logical',
    difficulty: 'Sulit',
    question: 'Di antara lima orang (K, L, M, N, O), hanya satu yang jujur (selalu berkata benar) dan lainnya selalu berbohong. K berkata: "M yang mengambil kunci." M berkata: "N yang mengambil kunci." O berkata: "Bukan saya." Jika yang mengambil kunci adalah satu orang dan hanya satu pernyataan benar, siapa yang jujur?',
    options: [
      'K',
      'M',
      'O',
      'Tidak dapat ditentukan',
    ],
    correctKey: 'C',
    explanation: 'Jika O berbohong, berarti O yang mengambil kunci — tetapi saat O mengambil kunci, K dan M sama-sama berbohong sehingga tidak ada yang jujur. Kontradiksi! Jadi O pasti berkata benar (jujur), maka yang lain berbohong (K, M, N bukan benar).',
  }),
  makeQuestion({
    id: 'INT-LOG-18',
    domain: 'logical',
    difficulty: 'Sulit',
    question: 'Jika sistem cadangan aktif dan daya utama terputus, maka alarm darurat berbunyi. Saat ini alarm darurat tidak berbunyi, tetapi daya utama terputus. Simpulan yang paling tepat adalah...',
    options: [
      'Sistem cadangan tidak aktif',
      'Sistem cadangan sedang aktif penuh',
      'Daya utama telah pulih kembali',
      'Alarm darurat selalu berbunyi ketika daya terputus',
    ],
    correctKey: 'A',
    explanation: 'Dari (Cadangan ∧ Terputus) → Alarm, dan ~Alarm, maka ~(Cadangan ∧ Terputus). Karena Terputus benar, maka Cadangan pasti salah (tidak aktif).',
  }),
  makeQuestion({
    id: 'INT-LOG-19',
    domain: 'logical',
    difficulty: 'Sulit',
    question: 'Dalam survei kualitas layanan, argumen: "Setelah aplikasi diperbarui, keluhan pelanggan naik 15%. Oleh karena itu, pembaruan aplikasi pasti menjadi penyebab tunggal kenaikan keluhan." Kelemahan logika utama argumen tersebut adalah...',
    options: [
      'Generalisasi terburu-buru dari dua sampel kecil',
      'Menganggap urutan waktu otomatis membuktikan sebab-akibat tunggal (post hoc)',
      'Argumen melingkar yang mengulang premis',
      'Menyerang karakter pengembang aplikasi',
    ],
    correctKey: 'B',
    explanation: 'Menyimpulkan bahwa peristiwa A yang terjadi sebelum B otomatis menjadi satu-satunya penyebab B merupakan kekeliruan logika post hoc ergo propter hoc.',
  }),
  makeQuestion({
    id: 'INT-LOG-20',
    domain: 'logical',
    difficulty: 'Sulit',
    question: 'Empat tim (P, Q, R, S) bertanding sistem setengah kompetisi (masing-masing bertemu tepat sekali). P mengalahkan Q dan R. S kalah dari semua tim lain. R mengalahkan Q. Urutan peringkat dari kemenangan terbanyak ke paling sedikit adalah...',
    options: [
      'P, R, Q, S',
      'P, Q, R, S',
      'R, P, Q, S',
      'P, R, S, Q',
    ],
    correctKey: 'A',
    explanation: 'S kalah dari semua (0 menang). P mengalahkan Q, R, dan S (3 menang). R mengalahkan Q dan S (2 menang). Q hanya mengalahkan S (1 menang). Urutannya: P, R, Q, S.',
  }),
];

// ============================================================================
// 2. KEMAMPUAN NUMERIK (20 SOAL: 5 Mudah, 9 Menengah, 6 Sulit)
// ============================================================================
const NUMERICAL_QUESTIONS: IntelligenceQuestion[] = [
  makeQuestion({
    id: 'INT-NUM-01',
    domain: 'numerical',
    difficulty: 'Mudah',
    question: 'Lanjutkan deret angka berikut: 4, 9, 14, 19, ...',
    options: ['22', '24', '25', '27'],
    correctKey: 'B',
    explanation: 'Deret aritmatika dengan beda tetap +5. Setelah 19 adalah 19 + 5 = 24.',
  }),
  makeQuestion({
    id: 'INT-NUM-02',
    domain: 'numerical',
    difficulty: 'Mudah',
    question: 'Lanjutkan deret angka berikut: 3, 6, 12, 24, ...',
    options: ['36', '42', '48', '54'],
    correctKey: 'C',
    explanation: 'Deret geometri dengan rasio ×2. Setelah 24 adalah 24 × 2 = 48.',
  }),
  makeQuestion({
    id: 'INT-NUM-03',
    domain: 'numerical',
    difficulty: 'Mudah',
    question: 'Berapakah 15% dari 240?',
    options: ['28', '32', '36', '42'],
    correctKey: 'C',
    explanation: '10% dari 240 adalah 24, dan 5% dari 240 adalah 12. Jumlahnya 24 + 12 = 36.',
  }),
  makeQuestion({
    id: 'INT-NUM-04',
    domain: 'numerical',
    difficulty: 'Mudah',
    question: 'Perbandingan peserta laki-laki dan perempuan di suatu ruang ujian adalah 3 : 5. Jika total peserta 64 orang, berapa jumlah peserta laki-laki?',
    options: ['18', '24', '32', '40'],
    correctKey: 'B',
    explanation: 'Total bagian = 3 + 5 = 8. Peserta laki-laki = (3/8) × 64 = 24 orang.',
  }),
  makeQuestion({
    id: 'INT-NUM-05',
    domain: 'numerical',
    difficulty: 'Mudah',
    question: 'Sebuah buku seharga Rp120.000 mendapat diskon 25%. Berapa harga yang harus dibayar?',
    options: ['Rp85.000', 'Rp90.000', 'Rp95.000', 'Rp96.000'],
    correctKey: 'B',
    explanation: 'Diskon 25% = 1/4 × 120.000 = Rp30.000. Harga akhir = 120.000 − 30.000 = Rp90.000.',
  }),
  makeQuestion({
    id: 'INT-NUM-06',
    domain: 'numerical',
    difficulty: 'Menengah',
    question: 'Lanjutkan deret berikut: 2, 5, 10, 17, 26, ...',
    options: ['35', '37', '39', '41'],
    correctKey: 'B',
    explanation: 'Selisih berturut-turut adalah +3, +5, +7, +9, sehingga selisih berikutnya +11: 26 + 11 = 37.',
  }),
  makeQuestion({
    id: 'INT-NUM-07',
    domain: 'numerical',
    difficulty: 'Menengah',
    question: 'Tentukan suku berikutnya dari deret: 1, 1, 2, 3, 5, 8, ...',
    options: ['11', '12', '13', '15'],
    correctKey: 'C',
    explanation: 'Pola Fibonacci: setiap suku merupakan jumlah dua suku sebelumnya (5 + 8 = 13).',
  }),
  makeQuestion({
    id: 'INT-NUM-08',
    domain: 'numerical',
    difficulty: 'Menengah',
    question: 'Lanjutkan deret angka menurun berikut: 100, 96, 88, 76, 60, ...',
    options: ['40', '42', '44', '48'],
    correctKey: 'A',
    explanation: 'Pengurangan bertambah 4 setiap langkah: −4, −8, −12, −16, sehingga berikutnya −20: 60 − 20 = 40.',
  }),
  makeQuestion({
    id: 'INT-NUM-09',
    domain: 'numerical',
    difficulty: 'Menengah',
    question: 'Sebuah mobil melaju dengan kecepatan tetap 60 km/jam selama 2 jam 30 menit. Jarak yang ditempuh adalah...',
    options: ['120 km', '140 km', '150 km', '165 km'],
    correctKey: 'C',
    explanation: '2 jam 30 menit = 2,5 jam. Jarak = kecepatan × waktu = 60 × 2,5 = 150 km.',
  }),
  makeQuestion({
    id: 'INT-NUM-10',
    domain: 'numerical',
    difficulty: 'Menengah',
    question: 'Empat pekerja mampu menyelesaikan satu proyek dalam 12 hari. Dengan laju kerja yang sama, berapa hari yang dibutuhkan oleh 6 pekerja?',
    options: ['6 hari', '8 hari', '9 hari', '10 hari'],
    correctKey: 'B',
    explanation: 'Total beban kerja = 4 × 12 = 48 orang-hari. Untuk 6 pekerja: 48 / 6 = 8 hari.',
  }),
  makeQuestion({
    id: 'INT-NUM-11',
    domain: 'numerical',
    difficulty: 'Menengah',
    question: 'Rata-rata 4 bilangan adalah 18. Jika satu bilangan bernilai 28 ditambahkan, berapakah rata-rata kelima bilangan tersebut?',
    options: ['19', '20', '21', '22'],
    correctKey: 'B',
    explanation: 'Jumlah 4 bilangan = 4 × 18 = 72. Ditambah 28 menjadi 100. Rata-rata baru = 100 / 5 = 20.',
  }),
  makeQuestion({
    id: 'INT-NUM-12',
    domain: 'numerical',
    difficulty: 'Menengah',
    question: 'Harga awal suatu barang Rp50.000. Harga tersebut dinaikkan 20%, lalu kemudian diberi diskon 10%. Harga akhir barang adalah...',
    options: ['Rp52.000', 'Rp54.000', 'Rp55.000', 'Rp56.000'],
    correctKey: 'B',
    explanation: 'Naik 20%: 50.000 × 1,2 = Rp60.000. Diskon 10%: 60.000 × 0,9 = Rp54.000.',
  }),
  makeQuestion({
    id: 'INT-NUM-13',
    domain: 'numerical',
    difficulty: 'Menengah',
    question: 'Lanjutkan deret berikut: 5, 8, 14, 23, 35, ...',
    options: ['47', '49', '50', '53'],
    correctKey: 'C',
    explanation: 'Selisihnya +3, +6, +9, +12, sehingga langkah selanjutnya +15: 35 + 15 = 50.',
  }),
  makeQuestion({
    id: 'INT-NUM-14',
    domain: 'numerical',
    difficulty: 'Menengah',
    question: 'Sebanyak 40 liter larutan memiliki rasio cairan A dan B sebesar 2 : 3. Jika ditambahkan 8 liter cairan A, perbandingan baru A : B menjadi...',
    options: ['3 : 4', '1 : 1', '5 : 6', '4 : 3'],
    correctKey: 'B',
    explanation: 'Awal: A = (2/5)×40 = 16 L dan B = 24 L. Setelah ditambah 8 L, A = 24 L dan B = 24 L, jadi rasionya 1 : 1.',
  }),
  makeQuestion({
    id: 'INT-NUM-15',
    domain: 'numerical',
    difficulty: 'Sulit',
    question: 'Tentukan angka berikutnya pada pola berikut: 3, 4, 7, 11, 18, 29, ...',
    options: ['43', '45', '47', '51'],
    correctKey: 'C',
    explanation: 'Setiap suku merupakan hasil penjumlahan dua suku sebelumnya: 18 + 29 = 47.',
  }),
  makeQuestion({
    id: 'INT-NUM-16',
    domain: 'numerical',
    difficulty: 'Sulit',
    question: 'Lanjutkan deret berselang-seling berikut: 6, 12, 10, 20, 18, 36, ...',
    options: ['32', '34', '38', '72'],
    correctKey: 'B',
    explanation: 'Pola bergantian ×2 lalu −2. Dari 36 langkah berikutnya adalah 36 − 2 = 34.',
  }),
  makeQuestion({
    id: 'INT-NUM-17',
    domain: 'numerical',
    difficulty: 'Sulit',
    question: 'Jika x = 14 dan y = 6, maka nilai dari (x² − y²) / (x − y) adalah...',
    options: ['8', '16', '20', '28'],
    correctKey: 'C',
    explanation: 'Identitas aljabar: (x² − y²)/(x − y) = x + y = 14 + 6 = 20.',
  }),
  makeQuestion({
    id: 'INT-NUM-18',
    domain: 'numerical',
    difficulty: 'Sulit',
    question: 'Saat ini umur ayah 3 kali umur anaknya. Sepuluh tahun lagi, umur ayah menjadi 2 kali umur anaknya. Jumlah umur keduanya saat ini adalah...',
    options: ['36 tahun', '40 tahun', '44 tahun', '48 tahun'],
    correctKey: 'B',
    explanation: 'A = 3K dan 3K + 10 = 2(K + 10) ⇒ 3K + 10 = 2K + 20 ⇒ K = 10, A = 30. Jumlah = 40 tahun.',
  }),
  makeQuestion({
    id: 'INT-NUM-19',
    domain: 'numerical',
    difficulty: 'Sulit',
    question: 'Kereta A berangkat dengan kecepatan 70 km/jam dan kereta B dari arah berlawanan berkecepatan 50 km/jam. Jika jarak awal 360 km dan berangkat bersamaan, setelah berapa jam keduanya berpapasan?',
    options: ['2,5 jam', '3 jam', '3,5 jam', '4 jam'],
    correctKey: 'B',
    explanation: 'Kecepatan relatif = 70 + 50 = 120 km/jam. Waktu berpapasan = 360 / 120 = 3 jam.',
  }),
  makeQuestion({
    id: 'INT-NUM-20',
    domain: 'numerical',
    difficulty: 'Sulit',
    question: 'Pipa A dapat mengisi penuh bak dalam 6 jam, sedangkan pipa B dalam 3 jam. Jika keduanya dibuka bersama dari bak kosong, berapa lama bak penuh?',
    options: ['1,5 jam', '2 jam', '2,5 jam', '4,5 jam'],
    correctKey: 'B',
    explanation: 'Laju gabungan = 1/6 + 1/3 = 1/6 + 2/6 = 3/6 = 1/2 bak per jam. Jadi penuh dalam 2 jam.',
  }),
];

// ============================================================================
// 3. KEMAMPUAN VERBAL (16 SOAL: 4 Mudah, 7 Menengah, 5 Sulit)
// ============================================================================
const VERBAL_QUESTIONS: IntelligenceQuestion[] = [
  makeQuestion({
    id: 'INT-VRB-01',
    domain: 'verbal',
    difficulty: 'Mudah',
    question: 'Termometer : Suhu = Barometer : ...',
    options: ['Kelembapan', 'Tekanan udara', 'Kecepatan angin', 'Curah hujan'],
    correctKey: 'B',
    explanation: 'Hubungan alat dan besaran yang diukur: termometer mengukur suhu, barometer mengukur tekanan udara.',
  }),
  makeQuestion({
    id: 'INT-VRB-02',
    domain: 'verbal',
    difficulty: 'Mudah',
    question: 'Sinonim yang paling tepat untuk kata "OBJEKTIF" adalah...',
    options: ['Emosional', 'Netral', 'Subjektif', 'Terbatas'],
    correctKey: 'B',
    explanation: 'Objektif bermakna menilai berdasarkan fakta tanpa dipengaruhi prasangka pribadi — paling dekat dengan netral.',
  }),
  makeQuestion({
    id: 'INT-VRB-03',
    domain: 'verbal',
    difficulty: 'Mudah',
    question: 'Antonim yang paling tepat untuk kata "KONVERGEN" adalah...',
    options: ['Sejajar', 'Memusat', 'Divergen', 'Konsisten'],
    correctKey: 'C',
    explanation: 'Konvergen berarti memusat menuju satu titik; lawannya adalah divergen (menyebar menjauh).',
  }),
  makeQuestion({
    id: 'INT-VRB-04',
    domain: 'verbal',
    difficulty: 'Mudah',
    question: 'Arsitek : Rancangan = Komponis : ...',
    options: ['Konduktor', 'Partitur', 'Biola', 'Panggung'],
    correctKey: 'B',
    explanation: 'Profesi dan karya tertulis/cetak biru yang dihasilkan: arsitek membuat rancangan, komponis membuat partitur.',
  }),
  makeQuestion({
    id: 'INT-VRB-05',
    domain: 'verbal',
    difficulty: 'Menengah',
    question: 'Manakah kata yang paling tidak sekelompok dengan kata lainnya?',
    options: ['Segitiga', 'Persegi', 'Trapesium', 'Kubus'],
    correctKey: 'D',
    explanation: 'Segitiga, persegi, dan trapesium adalah bangun datar dua dimensi, sedangkan kubus adalah bangun ruang tiga dimensi.',
  }),
  makeQuestion({
    id: 'INT-VRB-06',
    domain: 'verbal',
    difficulty: 'Menengah',
    question: 'Makna kata "PRAGMATIS" dalam kalimat "Pendekatan pragmatis membantu tim menyelesaikan proyek tepat waktu" adalah...',
    options: ['Berfokus pada hasil praktis dan kebermanfaatan nyata', 'Berpegang kaku pada teori tanpa kompromi', 'Mengutamakan keindahan visual dibanding fungsi', 'Menunda keputusan hingga kondisi sempurna'],
    correctKey: 'A',
    explanation: 'Pragmatis merujuk pada sifat praktis dan mengutamakan kegunaan nyata untuk menyelesaikan persoalan.',
  }),
  makeQuestion({
    id: 'INT-VRB-07',
    domain: 'verbal',
    difficulty: 'Menengah',
    question: 'Karantina : Penularan = Vaksinasi : ...',
    options: ['Diagnosis', 'Kekebalan', 'Perawatan', 'Gejala'],
    correctKey: 'B',
    explanation: 'Hubungan tindakan pencegahan dan tujuan langsung: karantina mencegah penularan, sedangkan vaksinasi membangun kekebalan.',
  }),
  makeQuestion({
    id: 'INT-VRB-08',
    domain: 'verbal',
    difficulty: 'Menengah',
    question: 'Bacalah kalimat berikut: "Kendati data awal menjanjikan, kesimpulan akhir tetap menunggu verifikasi lapangan." Hubungan makna kedua klausa adalah...',
    options: ['Sebab–akibat', 'Pertentangan', 'Penambahan', 'Urutan waktu'],
    correctKey: 'B',
    explanation: 'Kata penghubung "kendati" menandakan hubungan konsesif/pertentangan antara harapan awal dan kehati-hatian akhir.',
  }),
  makeQuestion({
    id: 'INT-VRB-09',
    domain: 'verbal',
    difficulty: 'Menengah',
    question: 'Sinonim yang paling tepat untuk kata "ANOMALI" adalah...',
    options: ['Keteraturan', 'Penyimpangan', 'Kesepakatan', 'Keseimbangan'],
    correctKey: 'B',
    explanation: 'Anomali berarti penyimpangan atau ketidaksesuaian dari pola normal.',
  }),
  makeQuestion({
    id: 'INT-VRB-10',
    domain: 'verbal',
    difficulty: 'Menengah',
    question: 'Akar : Pohon = Fondasi : ...',
    options: ['Atap', 'Gedung', 'Dinding', 'Jendela'],
    correctKey: 'B',
    explanation: 'Bagian penopang dasar terhadap keseluruhan struktur: akar menopang pohon, fondasi menopang gedung.',
  }),
  makeQuestion({
    id: 'INT-VRB-11',
    domain: 'verbal',
    difficulty: 'Menengah',
    question: 'Bacalah teks singkat: "Peningkatan literasi digital mendorong warga memverifikasi sumber informasi sebelum menyebarkannya. Hasilnya, peredaran kabar keliru menurun signifikan di lingkungan komunitas." Gagasan utama teks adalah...',
    options: [
      'Semua kabar di internet pasti keliru',
      'Literasi digital berperan menekan penyebaran informasi keliru',
      'Komunitas lokal menolak menggunakan perangkat digital',
      'Verifikasi informasi memakan waktu terlalu lama',
    ],
    correctKey: 'B',
    explanation: 'Kedua kalimat secara langsung menjelaskan dampak positif literasi digital terhadap penurunan kabar keliru.',
  }),
  makeQuestion({
    id: 'INT-VRB-12',
    domain: 'verbal',
    difficulty: 'Sulit',
    question: 'Antonim yang paling tepat untuk kata "EPHEMERAL" (sementara/fana) adalah...',
    options: ['Rapuh', 'Abadi', 'Singkat', 'Dinamis'],
    correctKey: 'B',
    explanation: 'Ephemeral bermakna berlangsung sangat singkat atau fana; kebalikannya adalah abadi/kekal.',
  }),
  makeQuestion({
    id: 'INT-VRB-13',
    domain: 'verbal',
    difficulty: 'Sulit',
    question: 'Teks: "Penelitian tersebut menunjukkan korelasi kuat antara kualitas tidur dan ketepatan keputusan, tetapi penulis menegaskan rancangan observasional tidak membuktikan hubungan sebab-akibat langsung." Simpulan yang paling akurat adalah...',
    options: [
      'Tidur cukup pasti membuat setiap keputusan selalu benar',
      'Ada keterkaitan statistik, namun bukti kausalitas memerlukan penelitian lebih lanjut',
      'Kualitas tidur tidak ada kaitannya dengan performa kognitif',
      'Penelitian eksperimental tidak pernah berguna',
    ],
    correctKey: 'B',
    explanation: 'Teks membedakan secara tegas antara korelasi (keterkaitan) dan kausalitas (sebab-akibat langsung).',
  }),
  makeQuestion({
    id: 'INT-VRB-14',
    domain: 'verbal',
    difficulty: 'Sulit',
    question: 'Hipotesis : Eksperimen = Tuduhan : ...',
    options: ['Hukuman', 'Pembuktian', 'Saksi', 'Pengacara'],
    correctKey: 'B',
    explanation: 'Sebuah hipotesis diuji kebenarannya melalui eksperimen; sebuah tuduhan diuji kebenarannya melalui pembuktian.',
  }),
  makeQuestion({
    id: 'INT-VRB-15',
    domain: 'verbal',
    difficulty: 'Sulit',
    question: 'Pilih kalimat yang paling efektif dan baku secara struktur bahasa Indonesia:',
    options: [
      'Para hadirin sekalian dimohon untuk segera memasuki ruangan rapat.',
      'Hadirin dimohon segera memasuki ruang rapat.',
      'Bagi para hadirin dipersilakan untuk masuk ke dalam ruang rapat.',
      'Semua hadirin-hadirin diharapkan agar segera memasuki ruangan.',
    ],
    correctKey: 'B',
    explanation: 'Opsi B bebas pleonasme ("para hadirin sekalian", "hadirin-hadirin") dan memakai subjek yang jelas.',
  }),
  makeQuestion({
    id: 'INT-VRB-16',
    domain: 'verbal',
    difficulty: 'Sulit',
    question: 'Teks: "Meskipun anggaran infrastruktur bertambah setiap tahun, pemerataan layanan dasar tetap bergantung pada ketepatan perencanaan dan pengawasan daerah." Asumsi tersirat dalam teks tersebut adalah...',
    options: [
      'Penambahan anggaran saja tidak otomatis menjamin pemerataan layanan dasar',
      'Perencanaan daerah tidak memerlukan anggaran sama sekali',
      'Pengawasan pusat selalu menghambat pembangunan',
      'Layanan dasar hanya dibutuhkan di wilayah perkotaan',
    ],
    correctKey: 'A',
    explanation: 'Penggunaan kata "meskipun" menunjukkan anggaran yang besar belum cukup tanpa perencanaan dan pengawasan yang tepat.',
  }),
];

// ============================================================================
// 4. PENALARAN VISUAL (16 SOAL: 4 Mudah, 7 Menengah, 5 Sulit) — SVG Terstruktur
// ============================================================================
const VISUAL_QUESTIONS: IntelligenceQuestion[] = [
  // VIS-01 (Mudah): Rotation +90°
  (() => {
    const id = 'INT-VIS-01';
    const v = visualOpts(id, [
      cell('arrow', 180, 'solid', 1),
      cell('arrow', 270, 'solid', 1),
      cell('arrow', 0, 'solid', 1),
      cell('arrow', 270, 'none', 1),
    ]);
    return makeQuestion({
      id,
      domain: 'visual',
      difficulty: 'Mudah',
      question: 'Amati urutan arah panah berikut. Gambar manakah yang melanjutkan pola secara tepat?',
      options: v.textOptions,
      correctKey: 'B',
      explanation: 'Panah berputar searah jarum jam sebesar 90° di setiap langkah: 0° → 90° → 180° → 270° (isian tetap padat).',
      visualSpec: {
        mode: 'sequence_4',
        caption: 'Deret rotasi 90° searah jarum jam',
        promptCells: [
          cell('arrow', 0, 'solid', 1),
          cell('arrow', 90, 'solid', 1),
          cell('arrow', 180, 'solid', 1),
        ],
        optionCells: v.optionCells,
      },
    });
  })(),

  // VIS-02 (Mudah): Count progression 1 -> 2 -> 3 -> 4
  (() => {
    const id = 'INT-VIS-02';
    const v = visualOpts(id, [
      cell('circle', 0, 'solid', 2),
      cell('circle', 0, 'solid', 3),
      cell('circle', 0, 'solid', 4),
      cell('square', 0, 'solid', 4),
    ]);
    return makeQuestion({
      id,
      domain: 'visual',
      difficulty: 'Mudah',
      question: 'Perhatikan penambahan jumlah bentuk dari kiri ke kanan. Tentukan gambar keempat.',
      options: v.textOptions,
      correctKey: 'C',
      explanation: 'Jumlah lingkaran bertambah 1 setiap langkah (1 → 2 → 3 → 4) dengan bentuk dan isian padat tetap sama.',
      visualSpec: {
        mode: 'sequence_4',
        caption: 'Penambahan jumlah objek +1',
        promptCells: [
          cell('circle', 0, 'solid', 1),
          cell('circle', 0, 'solid', 2),
          cell('circle', 0, 'solid', 3),
        ],
        optionCells: v.optionCells,
      },
    });
  })(),

  // VIS-03 (Mudah): Odd one out (fill differs)
  (() => {
    const id = 'INT-VIS-03';
    const v = visualOpts(id, [
      cell('square', 0, 'none', 1),
      cell('triangle', 0, 'none', 1),
      cell('hexagon', 0, 'solid', 1),
      cell('pentagon', 0, 'none', 1),
    ]);
    return makeQuestion({
      id,
      domain: 'visual',
      difficulty: 'Mudah',
      question: 'Manakah gambar yang berbeda dari ketiga gambar lainnya?',
      options: v.textOptions,
      correctKey: 'C',
      explanation: 'Tiga gambar lainnya berisian kosong (outline), sedangkan Pola C adalah satu-satunya bangun berisian padat.',
      visualSpec: {
        mode: 'odd_one_out',
        caption: 'Cari satu pola yang berbeda aturan',
        promptCells: [],
        optionCells: v.optionCells,
      },
    });
  })(),

  // VIS-04 (Mudah): Increasing polygon sides (3 -> 4 -> 5 -> 6)
  (() => {
    const id = 'INT-VIS-04';
    const v = visualOpts(id, [
      cell('hexagon', 0, 'none', 1),
      cell('triangle', 0, 'none', 1),
      cell('square', 0, 'solid', 1),
      cell('circle', 0, 'none', 1),
    ]);
    return makeQuestion({
      id,
      domain: 'visual',
      difficulty: 'Mudah',
      question: 'Amati jumlah sisi bangun datar berikut. Bangun manakah yang seharusnya menempati kotak tanda tanya?',
      options: v.textOptions,
      correctKey: 'A',
      explanation: 'Jumlah sisi bertambah satu per langkah: segitiga (3) → persegi (4) → segilima (5) → segienam (6).',
      visualSpec: {
        mode: 'sequence_4',
        caption: 'Pertambahan jumlah sisi +1',
        promptCells: [
          cell('triangle', 0, 'none', 1),
          cell('square', 0, 'none', 1),
          cell('pentagon', 0, 'none', 1),
        ],
        optionCells: v.optionCells,
      },
    });
  })(),

  // VIS-05 (Menengah): Alternating fill + dot moves clockwise
  (() => {
    const id = 'INT-VIS-05';
    const v = visualOpts(id, [
      cell('square', 0, 'solid', 1, 'left'),
      cell('square', 0, 'none', 1, 'left'),
      cell('square', 0, 'solid', 1, 'top'),
      cell('square', 0, 'none', 1, 'bottom'),
    ]);
    return makeQuestion({
      id,
      domain: 'visual',
      difficulty: 'Menengah',
      question: 'Dua aturan berjalan bersamaan: isian bentuk dan posisi titik. Tentukan gambar keempat.',
      options: v.textOptions,
      correctKey: 'B',
      explanation: 'Isian bergantian padat → kosong → padat → kosong. Posisi titik bergerak searah jarum jam: atas → kanan → bawah → kiri.',
      visualSpec: {
        mode: 'sequence_4',
        caption: 'Isian bergantian & rotasi posisi titik',
        promptCells: [
          cell('square', 0, 'solid', 1, 'top'),
          cell('square', 0, 'none', 1, 'right'),
          cell('square', 0, 'solid', 1, 'bottom'),
        ],
        optionCells: v.optionCells,
      },
    });
  })(),

  // VIS-06 (Menengah): Analogy A:B :: C:? (fill inverts & rotate 45°)
  (() => {
    const id = 'INT-VIS-06';
    const v = visualOpts(id, [
      cell('diamond', 45, 'solid', 1),
      cell('diamond', 0, 'solid', 1),
      cell('diamond', 45, 'none', 1),
      cell('square', 45, 'solid', 1),
    ]);
    return makeQuestion({
      id,
      domain: 'visual',
      difficulty: 'Menengah',
      question: 'Analogi bentuk: perubahan dari kotak ke-1 ke kotak ke-2 sama dengan perubahan dari kotak ke-3 ke tanda tanya.',
      options: v.textOptions,
      correctKey: 'A',
      explanation: 'Aturan transformasi: isian berubah dari kosong menjadi padat, dan bangun berputar 45°. Jadi belah ketupat kosong 0° menjadi belah ketupat padat 45°.',
      visualSpec: {
        mode: 'analogy_pair',
        caption: 'A : B :: C : ?',
        promptCells: [
          cell('triangle', 0, 'none', 1),
          cell('triangle', 45, 'solid', 1),
          cell('diamond', 0, 'none', 1),
        ],
        optionCells: v.optionCells,
      },
    });
  })(),

  // VIS-07 (Menengah): 3x3 Matrix — Latin square of shapes + fill by row
  (() => {
    const id = 'INT-VIS-07';
    const v = visualOpts(id, [
      cell('square', 0, 'striped', 1),
      cell('circle', 0, 'striped', 1),
      cell('triangle', 0, 'striped', 1),
      cell('square', 0, 'solid', 1),
    ]);
    return makeQuestion({
      id,
      domain: 'visual',
      difficulty: 'Menengah',
      question: 'Lengkapi sel kanan bawah pada matriks 3×3 berikut.',
      options: v.textOptions,
      correctKey: 'A',
      explanation: 'Setiap baris berisi segitiga, lingkaran, dan persegi masing-masing sekali; isian baris ke-3 seluruhnya bergaris (striped). Yang belum ada adalah persegi bergaris.',
      visualSpec: {
        mode: 'matrix_3x3',
        caption: 'Setiap baris & kolom memiliki 3 bentuk unik',
        promptCells: [
          cell('circle', 0, 'none', 1),
          cell('square', 0, 'none', 1),
          cell('triangle', 0, 'none', 1),
          cell('square', 0, 'solid', 1),
          cell('triangle', 0, 'solid', 1),
          cell('circle', 0, 'solid', 1),
          cell('triangle', 0, 'striped', 1),
          cell('circle', 0, 'striped', 1),
        ],
        optionCells: v.optionCells,
      },
    });
  })(),

  // VIS-08 (Menengah): Count + rotation
  (() => {
    const id = 'INT-VIS-08';
    const v = visualOpts(id, [
      cell('triangle', 270, 'none', 4),
      cell('triangle', 135, 'none', 4),
      cell('triangle', 135, 'none', 3),
      cell('triangle', 90, 'solid', 4),
    ]);
    return makeQuestion({
      id,
      domain: 'visual',
      difficulty: 'Menengah',
      question: 'Tentukan lanjutan deret berikut dengan memperhatikan rotasi dan jumlah objek.',
      options: v.textOptions,
      correctKey: 'B',
      explanation: 'Segitiga berputar +45° setiap langkah (0° → 45° → 90° → 135°) dan jumlah bertambah 1 (1 → 2 → 3 → 4).',
      visualSpec: {
        mode: 'sequence_4',
        caption: 'Rotasi +45° dan jumlah +1',
        promptCells: [
          cell('triangle', 0, 'none', 1),
          cell('triangle', 45, 'none', 2),
          cell('triangle', 90, 'none', 3),
        ],
        optionCells: v.optionCells,
      },
    });
  })(),

  // VIS-09 (Menengah): Odd one out — rotation symmetry / count mismatch
  (() => {
    const id = 'INT-VIS-09';
    const v = visualOpts(id, [
      cell('diamond', 0, 'half', 2),
      cell('hexagon', 0, 'half', 2),
      cell('square', 0, 'half', 3),
      cell('circle', 0, 'half', 2),
    ]);
    return makeQuestion({
      id,
      domain: 'visual',
      difficulty: 'Menengah',
      question: 'Pilih satu gambar yang melanggar kesamaan pola kelompok berikut.',
      options: v.textOptions,
      correctKey: 'C',
      explanation: 'Semua pilihan memakai isian setengah (half), tetapi hanya Pola C yang memiliki 3 objek; lainnya memiliki 2 objek.',
      visualSpec: {
        mode: 'odd_one_out',
        caption: 'Perhatikan jumlah dan atribut isian',
        promptCells: [],
        optionCells: v.optionCells,
      },
    });
  })(),

  // VIS-10 (Menengah): Matrix 3x3 — count progression by column (1, 2, 3) & shape by row
  (() => {
    const id = 'INT-VIS-10';
    const v = visualOpts(id, [
      cell('diamond', 0, 'solid', 2),
      cell('diamond', 0, 'solid', 3),
      cell('diamond', 0, 'none', 3),
      cell('circle', 0, 'solid', 3),
    ]);
    return makeQuestion({
      id,
      domain: 'visual',
      difficulty: 'Menengah',
      question: 'Temukan sel yang tepat untuk melengkapi baris ketiga matriks berikut.',
      options: v.textOptions,
      correctKey: 'B',
      explanation: 'Baris 1: lingkaran, baris 2: segitiga, baris 3: belah ketupat. Kolom menunjukkan jumlah objek (1, 2, 3) dengan isian padat tetap.',
      visualSpec: {
        mode: 'matrix_3x3',
        caption: 'Pola bentuk per baris, jumlah per kolom',
        promptCells: [
          cell('circle', 0, 'solid', 1),
          cell('circle', 0, 'solid', 2),
          cell('circle', 0, 'solid', 3),
          cell('triangle', 0, 'solid', 1),
          cell('triangle', 0, 'solid', 2),
          cell('triangle', 0, 'solid', 3),
          cell('diamond', 0, 'solid', 1),
          cell('diamond', 0, 'solid', 2),
        ],
        optionCells: v.optionCells,
      },
    });
  })(),

  // VIS-11 (Menengah): Analogy — count doubles & dot shifts right -> bottom
  (() => {
    const id = 'INT-VIS-11';
    const v = visualOpts(id, [
      cell('square', 0, 'none', 4, 'bottom'),
      cell('square', 0, 'none', 2, 'bottom'),
      cell('square', 0, 'solid', 4, 'bottom'),
      cell('square', 0, 'none', 4, 'top'),
    ]);
    return makeQuestion({
      id,
      domain: 'visual',
      difficulty: 'Menengah',
      question: 'Ikuti aturan analogi dari pasangan pertama ke pasangan kedua.',
      options: v.textOptions,
      correctKey: 'A',
      explanation: 'Jumlah objek berlipat dua (1→2, sehingga 2→4) dan titik penanda berpindah 90° searah jarum jam (atas→kanan, sehingga kanan→bawah).',
      visualSpec: {
        mode: 'analogy_pair',
        caption: 'Jumlah ×2 dan titik bergeser 90°',
        promptCells: [
          cell('circle', 0, 'none', 1, 'top'),
          cell('circle', 0, 'none', 2, 'right'),
          cell('square', 0, 'none', 2, 'right'),
        ],
        optionCells: v.optionCells,
      },
    });
  })(),

  // VIS-12 (Sulit): Matrix 3x3 — Rotation +90° per column & fill cycle across columns
  (() => {
    const id = 'INT-VIS-12';
    const v = visualOpts(id, [
      cell('arrow', 0, 'striped', 1),
      cell('arrow', 90, 'striped', 1),
      cell('arrow', 270, 'striped', 1),
      cell('arrow', 0, 'solid', 1),
    ]);
    return makeQuestion({
      id,
      domain: 'visual',
      difficulty: 'Sulit',
      question: 'Analisis perubahan arah panah dan jenis isian di setiap baris matriks.',
      options: v.textOptions,
      correctKey: 'A',
      explanation: 'Di tiap baris, panah berputar +90° ke kanan (baris 3: 180° → 270° → 0°). Isian selalu berubah: kosong → padat → bergaris.',
      visualSpec: {
        mode: 'matrix_3x3',
        caption: 'Rotasi baris +90° & siklus isian',
        promptCells: [
          cell('arrow', 0, 'none', 1),
          cell('arrow', 90, 'solid', 1),
          cell('arrow', 180, 'striped', 1),
          cell('arrow', 90, 'none', 1),
          cell('arrow', 180, 'solid', 1),
          cell('arrow', 270, 'striped', 1),
          cell('arrow', 180, 'none', 1),
          cell('arrow', 270, 'solid', 1),
        ],
        optionCells: v.optionCells,
      },
    });
  })(),

  // VIS-13 (Sulit): Complex sequence — shape + dot CCW + fill half/solid/striped cycle
  (() => {
    const id = 'INT-VIS-13';
    const v = visualOpts(id, [
      cell('hexagon', 0, 'none', 1, 'bottom'),
      cell('hexagon', 0, 'none', 1, 'right'),
      cell('pentagon', 0, 'solid', 1, 'right'),
      cell('hexagon', 0, 'half', 1, 'left'),
    ]);
    return makeQuestion({
      id,
      domain: 'visual',
      difficulty: 'Sulit',
      question: 'Tiga atribut berubah simultan: bentuk, isian, dan arah titik. Tentukan pola keempat.',
      options: v.textOptions,
      correctKey: 'B',
      explanation: 'Jumlah sisi bertambah 1 (3→4→5→6 segienam), titik berputar berlawanan arah jarum jam (atas→kiri→bawah→kanan), dan isian mengikuti siklus solid→half→striped→none.',
      visualSpec: {
        mode: 'sequence_4',
        caption: 'Tiga aturan simultan',
        promptCells: [
          cell('triangle', 0, 'solid', 1, 'top'),
          cell('square', 0, 'half', 1, 'left'),
          cell('pentagon', 0, 'striped', 1, 'bottom'),
        ],
        optionCells: v.optionCells,
      },
    });
  })(),

  // VIS-14 (Sulit): Matrix 3x3 — sum of counts across row (col1 + col2 = col3)
  (() => {
    const id = 'INT-VIS-14';
    const v = visualOpts(id, [
      cell('cross', 0, 'solid', 3),
      cell('cross', 0, 'solid', 4),
      cell('cross', 0, 'none', 4),
      cell('diamond', 0, 'solid', 4),
    ]);
    return makeQuestion({
      id,
      domain: 'visual',
      difficulty: 'Sulit',
      question: 'Gunakan aturan penjumlahan horizontal untuk menentukan kotak terakhir pada matriks 3×3.',
      options: v.textOptions,
      correctKey: 'B',
      explanation: 'Pada tiap baris, jumlah objek kolom 3 = kolom 1 + kolom 2 (baris 1: 1+2=3; baris 2: 2+1=3; baris 3: 2+2=4) dengan bentuk baris 3 tanda silang padat.',
      visualSpec: {
        mode: 'matrix_3x3',
        caption: 'Aturan penjumlahan kolom 1 + 2 = 3',
        promptCells: [
          cell('circle', 0, 'solid', 1),
          cell('circle', 0, 'solid', 2),
          cell('circle', 0, 'solid', 3),
          cell('square', 0, 'none', 2),
          cell('square', 0, 'none', 1),
          cell('square', 0, 'none', 3),
          cell('cross', 0, 'solid', 2),
          cell('cross', 0, 'solid', 2),
        ],
        optionCells: v.optionCells,
      },
    });
  })(),

  // VIS-15 (Sulit): Odd one out — composite parity rule (odd sides <-> solid, even sides <-> none)
  (() => {
    const id = 'INT-VIS-15';
    const v = visualOpts(id, [
      cell('triangle', 0, 'solid', 1),
      cell('square', 0, 'none', 1),
      cell('pentagon', 0, 'solid', 1),
      cell('hexagon', 0, 'solid', 1),
    ]);
    return makeQuestion({
      id,
      domain: 'visual',
      difficulty: 'Sulit',
      question: 'Tiga gambar mengikuti hubungan antara paritas jumlah sisi dan jenis isian. Manakah yang menyimpang?',
      options: v.textOptions,
      correctKey: 'D',
      explanation: 'Aturan kelompok: bangun bersisi ganjil (3, 5) berisian padat, sedangkan bangun bersisi genap (4, 6) seharusnya kosong. Segienam padat melanggar aturan.',
      visualSpec: {
        mode: 'odd_one_out',
        caption: 'Hubungan jumlah sisi & jenis isian',
        promptCells: [],
        optionCells: v.optionCells,
      },
    });
  })(),

  // VIS-16 (Sulit): Analogy — count +1, rotation +180°, fill none->half
  (() => {
    const id = 'INT-VIS-16';
    const v = visualOpts(id, [
      cell('arrow', 270, 'half', 2),
      cell('arrow', 90, 'half', 2),
      cell('arrow', 270, 'solid', 2),
      cell('arrow', 270, 'half', 3),
    ]);
    return makeQuestion({
      id,
      domain: 'visual',
      difficulty: 'Sulit',
      question: 'Tentukan hasil transformasi yang setara dengan pasangan pertama.',
      options: v.textOptions,
      correctKey: 'A',
      explanation: 'Tiga transformasi: putar 180° (90° → 270°), ubah isian kosong menjadi setengah (half), dan tambah jumlah objek +1 (1 → 2).',
      visualSpec: {
        mode: 'analogy_pair',
        caption: 'Rotasi 180°, isian half, jumlah +1',
        promptCells: [
          cell('triangle', 0, 'none', 1),
          cell('triangle', 180, 'half', 2),
          cell('arrow', 90, 'none', 1),
        ],
        optionCells: v.optionCells,
      },
    });
  })(),
];

// ============================================================================
// 5. MEMORI KERJA (8 SOAL: 2 Mudah, 4 Menengah, 2 Sulit) — Stimulus Berwaktu
// ============================================================================
const MEMORY_QUESTIONS: IntelligenceQuestion[] = [
  makeQuestion({
    id: 'INT-MEM-01',
    domain: 'memory',
    difficulty: 'Mudah',
    question: 'Tuliskan kembali urutan angka tadi dari BELAKANG ke DEPAN.',
    options: ['6 – 2 – 9 – 4', '6 – 9 – 2 – 4', '4 – 9 – 2 – 6', '9 – 6 – 2 – 4'],
    correctKey: 'A',
    explanation: 'Urutan asli adalah 4 – 9 – 2 – 6. Ketika dibalik dari belakang ke depan menjadi 6 – 2 – 9 – 4.',
    memoryStimulus: {
      displaySeconds: 5,
      kind: 'sequence',
      instruction: 'Hafalkan urutan 4 angka berikut sebelum disembunyikan:',
      items: ['4', '9', '2', '6'],
    },
  }),
  makeQuestion({
    id: 'INT-MEM-02',
    domain: 'memory',
    difficulty: 'Mudah',
    question: 'Buah manakah yang dipasangkan dengan angka 7?',
    options: ['Mangga', 'Apel', 'Jeruk', 'Melon'],
    correctKey: 'C',
    explanation: 'Pasangan stimulus adalah Apel–3, Mangga–5, Jeruk–7. Jadi angka 7 berpasangan dengan Jeruk.',
    memoryStimulus: {
      displaySeconds: 6,
      kind: 'pairs',
      instruction: 'Hafalkan 3 pasangan kata dan angka berikut:',
      items: ['Apel : 3', 'Mangga : 5', 'Jeruk : 7'],
    },
  }),
  makeQuestion({
    id: 'INT-MEM-03',
    domain: 'memory',
    difficulty: 'Menengah',
    question: 'Dari deret angka yang baru Anda lihat, berapakah HASIL PENJUMLAHAN angka pertama dan angka terakhir?',
    options: ['11', '12', '13', '14'],
    correctKey: 'C',
    explanation: 'Deret yang ditampilkan adalah 8 – 3 – 7 – 1 – 5. Angka pertama (8) + angka terakhir (5) = 13.',
    memoryStimulus: {
      displaySeconds: 6,
      kind: 'sequence',
      instruction: 'Perhatikan dan ingat seluruh urutan angka ini:',
      items: ['8', '3', '7', '1', '5'],
    },
  }),
  makeQuestion({
    id: 'INT-MEM-04',
    domain: 'memory',
    difficulty: 'Menengah',
    question: 'Simbol huruf apa yang berada pada baris KEDUA kolom KEDUA (tengah bawah) dalam kisi tadi?',
    options: ['K', 'M', 'R', 'T'],
    correctKey: 'B',
    explanation: 'Isi kisi 2×3: baris 1 (P, R, K) dan baris 2 (T, M, N). Tengah bawah (baris 2 kolom 2) adalah huruf M.',
    memoryStimulus: {
      displaySeconds: 7,
      kind: 'grid',
      instruction: 'Hafalkan posisi huruf dalam kisi 2 baris × 3 kolom:',
      items: ['P', 'R', 'K', 'T', 'M', 'N'],
    },
  }),
  makeQuestion({
    id: 'INT-MEM-05',
    domain: 'memory',
    difficulty: 'Menengah',
    question: 'Jika seluruh angka tadi diurutkan dari yang TERKECIL ke TERBESAR, angka apa yang berada tepat di posisi TENGAH?',
    options: ['4', '5', '6', '7'],
    correctKey: 'B',
    explanation: 'Angka 9, 2, 5, 8, 3 diurutkan menjadi 2, 3, 5, 8, 9. Posisi tengah (ke-3) adalah 5.',
    memoryStimulus: {
      displaySeconds: 6,
      kind: 'sequence',
      instruction: 'Hafalkan lima angka berikut:',
      items: ['9', '2', '5', '8', '3'],
    },
  }),
  makeQuestion({
    id: 'INT-MEM-06',
    domain: 'memory',
    difficulty: 'Menengah',
    question: 'Kota manakah yang berpasangan dengan kode warna "Biru"?',
    options: ['Bandung', 'Medan', 'Makassar', 'Surabaya'],
    correctKey: 'D',
    explanation: 'Pasangan yang tampil adalah Medan–Hijau, Bandung–Merah, Surabaya–Biru, Makassar–Kuning.',
    memoryStimulus: {
      displaySeconds: 7,
      kind: 'pairs',
      instruction: 'Hafalkan keempat pasangan kota dan warna:',
      items: ['Medan : Hijau', 'Bandung : Merah', 'Surabaya : Biru', 'Makassar : Kuning'],
    },
  }),
  makeQuestion({
    id: 'INT-MEM-07',
    domain: 'memory',
    difficulty: 'Sulit',
    question: 'Pilih urutan terbalik yang TEPAT dari kombinasi huruf–angka yang baru ditampilkan.',
    options: ['K – 4 – B – 9 – M – 2', '2 – M – 9 – B – 4 – K', '2 – M – 4 – B – 9 – K', '2 – K – 9 – B – 4 – M'],
    correctKey: 'B',
    explanation: 'Urutan asli adalah K – 4 – B – 9 – M – 2. Ketika dibalik persis dari belakang menjadi 2 – M – 9 – B – 4 – K.',
    memoryStimulus: {
      displaySeconds: 8,
      kind: 'sequence',
      instruction: 'Hafalkan urutan 6 karakter berikut sebelum menghilang:',
      items: ['K', '4', 'B', '9', 'M', '2'],
    },
  }),
  makeQuestion({
    id: 'INT-MEM-08',
    domain: 'memory',
    difficulty: 'Sulit',
    question: 'Berapa selisih antara angka yang dipasangkan dengan "Delta" dan angka yang dipasangkan dengan "Alfa"?',
    options: ['3', '5', '6', '8'],
    correctKey: 'C',
    explanation: 'Pasangan: Alfa–11, Beta–14, Gamma–9, Delta–17. Selisih Delta − Alfa = 17 − 11 = 6.',
    memoryStimulus: {
      displaySeconds: 8,
      kind: 'pairs',
      instruction: 'Hafalkan keempat pasangan kode dan nilai:',
      items: ['Alfa : 11', 'Beta : 14', 'Gamma : 9', 'Delta : 17'],
    },
  }),
];

export const INITIAL_INTELLIGENCE_BANK: IntelligenceQuestion[] = [
  ...LOGICAL_QUESTIONS,
  ...NUMERICAL_QUESTIONS,
  ...VERBAL_QUESTIONS,
  ...VISUAL_QUESTIONS,
  ...MEMORY_QUESTIONS,
];
