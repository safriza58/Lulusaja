import type { ExamCategory } from '../types';

export interface FlashcardItem {
  id: string;
  category: ExamCategory;
  topic: string;
  front: string;
  back: string;
  tip: string;
}

export interface FlashcardProgressRecord {
  cardId: string;
  difficulty: 'easy' | 'medium' | 'hard';
  repetitions: number;
  intervalDays: number;
  nextReviewAt: string;
  lastReviewedAt: string;
  favorite: boolean;
}

/**
 * Deterministic SM-2-lite spaced repetition updater (zero AI calls).
 */
export function updateFlashcardProgress(
  existing: FlashcardProgressRecord | undefined,
  cardId: string,
  rating: 'easy' | 'medium' | 'hard',
  now: Date = new Date()
): FlashcardProgressRecord {
  const prevReps = existing?.repetitions ?? 0;
  const prevInterval = existing?.intervalDays ?? 1;

  let nextInterval = 1;
  let nextReps = prevReps;
  if (rating === 'hard') {
    nextReps = 0;
    nextInterval = 1;
  } else if (rating === 'medium') {
    nextReps = prevReps + 1;
    nextInterval = Math.max(2, Math.round(prevInterval * 1.5));
  } else {
    nextReps = prevReps + 1;
    nextInterval = prevReps === 0 ? 3 : Math.min(30, Math.round(prevInterval * 2.5));
  }

  const nextDate = new Date(now.getTime() + nextInterval * 24 * 60 * 60 * 1000);
  return {
    cardId,
    difficulty: rating,
    repetitions: nextReps,
    intervalDays: nextInterval,
    nextReviewAt: nextDate.toISOString(),
    lastReviewedAt: now.toISOString(),
    favorite: existing?.favorite ?? false,
  };
}

export const STATIC_FLASHCARD_DECK: FlashcardItem[] = [
  {
    id: 'fc-twk-1',
    category: 'TWK',
    topic: 'Pancasila',
    front: 'Apa makna utama Sila ke-2 "Kemanusiaan yang Adil dan Beradab"?',
    back: 'Menjunjung tinggi martabat manusia, persamaan hak dan kewajiban tanpa diskriminasi, serta menghormati nilai kemanusiaan universal.',
    tip: 'Kata kunci soal: HAM, empati kemanusiaan, anti-perundungan, kesetaraan derajat.',
  },
  {
    id: 'fc-twk-2',
    category: 'TWK',
    topic: 'UUD 1945',
    front: 'Sebutkan urutan hierarki peraturan perundang-undangan RI menurut UU No. 12 Tahun 2011.',
    back: '1. UUD 1945 · 2. Tap MPR · 3. UU/Perppu · 4. Peraturan Pemerintah (PP) · 5. Peraturan Presiden (Perpres) · 6. Perda Provinsi · 7. Perda Kab/Kota.',
    tip: 'Hafalkan dengan singkatan: UUD - Tap - UU - PP - Perpres - Perda.',
  },
  {
    id: 'fc-twk-3',
    category: 'TWK',
    topic: 'Pilar Negara',
    front: 'Apa perbedaan pokok fungsi MPR setelah amandemen UUD 1945?',
    back: 'MPR tidak lagi menjadi lembaga tertinggi negara maupun menetapkan GBHN, melainkan berwenang mengubah & menetapkan UUD, melantik Presiden/Wapres, dan memberhentikan sesuai putusan MK.',
    tip: 'Setelah amandemen, kedaulatan berada di tangan rakyat dan dilaksanakan menurut UUD.',
  },
  {
    id: 'fc-twk-4',
    category: 'TWK',
    topic: 'Bela Negara',
    front: 'Apa dasar hukum hak dan kewajiban warga negara dalam upaya pembelaan negara?',
    back: 'Pasal 27 Ayat (3) UUD 1945: "Setiap warga negara berhak dan wajib ikut serta dalam upaya pembelaan negara."',
    tip: 'Bedakan dengan Pasal 30 Ayat (1) yang khusus membahas pertahanan dan keamanan negara.',
  },
  {
    id: 'fc-twk-5',
    category: 'TWK',
    topic: 'Integritas',
    front: 'Sebutkan 9 nilai antikorupsi (BerANI + Jujur + Disiplin + Tanggung Jawab + Kerja Keras + Sederhana).',
    back: 'Jujur, Peduli, Mandiri, Disiplin, Tanggung Jawab, Kerja Keras, Sederhana, Berani, dan Adil.',
    tip: 'Dalam soal cerita TWK, pilih tindakan yang tegas menolak gratifikasi dan menjaga transparansi.',
  },
  {
    id: 'fc-twk-6',
    category: 'TWK',
    topic: 'Bahasa Indonesia',
    front: 'Kapan imbuhan "di-" ditulis serangkai vs dipisah?',
    back: 'Serangkai jika membentuk kata kerja pasif (dibaca, ditulis). Dipisah jika berfungsi sebagai kata depan penunjuk tempat/arah (di rumah, di kantor).',
    tip: 'Uji cepat: ubah ke bentuk aktif "me-". Jika bisa (membaca), maka serangkai.',
  },
  {
    id: 'fc-tiu-1',
    category: 'TIU',
    topic: 'Rumus Cepat',
    front: 'Rumus hubungan Kecepatan (v), Jarak (s), dan Waktu (t) saat dua kendaraan berpapasan?',
    back: 'Waktu berpapasan t = Jarak total / (v1 + v2) jika berangkat bersamaan.',
    tip: 'Jika berangkat berbeda waktu, kurangi jarak dengan jarak yang sudah ditempuh kendaraan pertama.',
  },
  {
    id: 'fc-tiu-2',
    category: 'TIU',
    topic: 'Persentase',
    front: 'Berapa nilai desimal dan persen cepat dari 1/8, 3/8, dan 5/8?',
    back: '1/8 = 12,5% · 3/8 = 37,5% · 5/8 = 62,5% · 7/8 = 87,5%.',
    tip: 'Mengingat pecahan kelipatan perdelapan menghemat 15–20 detik per soal hitungan.',
  },
  {
    id: 'fc-tiu-3',
    category: 'TIU',
    topic: 'Silogisme',
    front: 'Apa hukum Modus Tollens pada penalaran logis?',
    back: 'Premis 1: Jika P maka Q (P → Q). Premis 2: Tidak Q (¬Q). Kesimpulan sah: Tidak P (¬P).',
    tip: 'Hati-hati jebakan: "Jika P maka Q" + "¬P" TIDAK dapat disimpulkan "¬Q".',
  },
  {
    id: 'fc-tiu-4',
    category: 'TIU',
    topic: 'Perbandingan',
    front: 'Rumus pekerjaan bersama untuk 2 orang dengan waktu masing-masing A dan B?',
    back: 't_gabungan = (A × B) / (A + B). Contoh: 6 jam & 3 jam → 18 / 9 = 2 jam.',
    tip: 'Konsep ini adalah perbandingan berbalik nilai (laju kerja dijumlahkan).',
  },
  {
    id: 'fc-tiu-5',
    category: 'TIU',
    topic: 'Aritmatika Sosial',
    front: 'Rumus cepat mencari persentase diskon ganda (d1% lalu d2%)?',
    back: 'Diskon total = d1 + d2 − (d1 × d2) / 100. Contoh: 20% + 10% = 30% − 2% = 28%.',
    tip: 'Diskon bertingkat selalu lebih kecil dari penjumlahan langsung.',
  },
  {
    id: 'fc-tiu-6',
    category: 'TIU',
    topic: 'Deret Angka',
    front: 'Langkah sistematis membaca deret angka yang tidak langsung jelas?',
    back: '1. Cek selisih tingkat 1 & 2 · 2. Cek rasio perkalian · 3. Cek pola lompat 1–2 angka · 4. Cek kuadrat/kubik/Fibonacci.',
    tip: 'Jika angka naik-turun, hampir selalu menggunakan pola larik (lompat indeks).',
  },
  {
    id: 'fc-tkp-1',
    category: 'TKP',
    topic: 'Pelayanan Publik',
    front: 'Prinsip utama memilih opsi Skor 5 pada aspek Pelayanan Publik?',
    back: 'Berpihak pada kepentingan masyarakat, ramah, cepat tanggap, sesuai prosedur (SOP), dan proaktif memberi solusi nyata.',
    tip: 'Hindari opsi yang melempar tanggung jawab ke rekan atau meminta warga menunggu tanpa kepastian.',
  },
  {
    id: 'fc-tkp-2',
    category: 'TKP',
    topic: 'Jejaring Kerja',
    front: 'Bagaimana sikap terbaik saat menghadapi perbedaan pendapat dalam tim?',
    back: 'Mendengarkan masukan secara terbuka, bermusyawarah mencari titik temu berbasis tujuan organisasi, dan menjaga kolaborasi.',
    tip: 'Skor 5 menggabungkan ketegasan mencapai target dengan keterbukaan kolaborasi.',
  },
  {
    id: 'fc-tkp-3',
    category: 'TKP',
    topic: 'Profesionalisme',
    front: 'Jika mendapat tugas mendadak di luar rutinitas saat pekerjaan utama hampir tenggat, apa prioritasnya?',
    back: 'Tetap tenang, menyusun prioritas berdasarkan urgensi, berkoordinasi dengan atasan bila perlu, dan menyelesaikan keduanya secara bertanggung jawab.',
    tip: 'Jangan memilih opsi yang mengeluh, menolak langsung, atau menunda salah satu tanpa komunikasi.',
  },
  {
    id: 'fc-tkp-4',
    category: 'TKP',
    topic: 'TIK',
    front: 'Prinsip skor tertinggi pada aspek Teknologi Informasi & Komunikasi (TIK)?',
    back: 'Adaptif terhadap sistem digital baru, aktif belajar mandiri, menjaga keamanan data/privasi, dan memanfaatkan teknologi untuk efisiensi kerja.',
    tip: 'Utamakan solusi digital yang terverifikasi keamanannya.',
  },
  {
    id: 'fc-tkp-5',
    category: 'TKP',
    topic: 'Sosial Budaya',
    front: 'Sikap ASN ideal ketika ditempatkan di daerah dengan budaya & bahasa berbeda?',
    back: 'Menghormati kearifan lokal, beradaptasi aktif, tidak membeda-bedakan layanan, serta menjaga persatuan dan toleransi.',
    tip: 'Pilih respons yang membangun jembatan komunikasi lintas budaya.',
  },
  {
    id: 'fc-tkp-6',
    category: 'TKP',
    topic: 'Anti-Radikalisme',
    front: 'Bagaimana respons terbaik saat menemukan informasi sensitif yang berpotensi memecah belah di grup kerja?',
    back: 'Memverifikasi fakta dari sumber resmi terlebih dahulu, tidak ikut menyebarkan, mengingatkan dengan santun, dan melapor melalui saluran resmi bila berbahaya.',
    tip: 'Fokus pada klarifikasi objektif, edukasi damai, dan kepatuhan hukum.',
  },
];
