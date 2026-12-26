import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Layers,
  Moon,
  ShieldCheck,
  Sun,
  XCircle,
  Mail,
  MessageSquare,
} from 'lucide-react';
import { LEARNING_ROADMAP } from '../data/modules';
import { INITIAL_EXAM_PACKAGES } from '../data/packages';
import { DEFAULT_CATEGORIES } from '../data/questionBank';
import { MathFormula } from './MathFormula';

interface LandingPageProps {
  darkMode: boolean;
  onToggleDark: () => void;
  onStartLearning: () => void;
  onTryCat: () => void;
  onOpenAuth: () => void;
}

const FAQS = [
  {
    q: 'Apakah LulusAja merupakan situs resmi pemerintah?',
    a: 'Tidak. LulusAja adalah platform edukasi independen yang dirancang untuk membantu persiapan belajar dan latihan simulasi CAT secara terstruktur. Seluruh materi dan ambang batas disajikan sebagai referensi belajar, bukan pernyataan resmi instansi pemerintah.',
  },
  {
    q: 'Mengapa referensi penilaian memakai format SKD 2024?',
    a: 'Konfigurasi historis SKD 2024 (TWK 30 soal, TIU 35 soal, TKP 45 soal, durasi 100 menit) digunakan sebagai acuan latihan awal. Administrator dapat menyesuaikan jumlah soal, bobot nilai, dan ambang batas kapan saja mengikuti pembaruan regulasi yang telah diverifikasi.',
  },
  {
    q: 'Bagaimana cara kerja Mode Belajar Interaktif?',
    a: 'Setiap kali Anda memilih opsi jawaban pada Latihan Soal, sistem langsung menampilkan hasil evaluasi, konsep dasar, alasan mengapa opsi lain kurang tepat, serta cara cepat penyelesaian. Khusus TKP, setiap opsi menampilkan spektrum nilai 1 hingga 5.',
  },
  {
    q: 'Apakah memenuhi ambang batas simulasi menjamin kelulusan CPNS?',
    a: 'Tidak. Ambang batas pada simulasi berfungsi sebagai tolok ukur evaluasi diri. Kelulusan seleksi CPNS resmi bergantung pada hasil ujian resmi, peringkat formasi, dan ketentuan instansi penyelenggara.',
  },
  {
    q: 'Bagaimana cara kerja fitur AI Tutor?',
    a: 'AI Tutor terhubung secara aman melalui server ke model bahasa untuk membantu menjelaskan langkah matematis, menyederhanakan konsep sulit, atau membuat soal serupa dengan penandaan khusus agar tidak menggantikan kunci jawaban terverifikasi.',
  },
];

function SafePhoto({
  src,
  alt,
  fallbackLabel,
  className = '',
}: {
  src: string;
  alt: string;
  fallbackLabel: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-navy-900 via-blue-900 to-slate-800 text-white p-6 text-center ${className}`}
      >
        <BookOpen className="h-8 w-8 text-emerald-400 mb-2" />
        <span className="text-sm font-medium text-slate-200">{fallbackLabel}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function LandingPage({
  darkMode,
  onToggleDark,
  onStartLearning,
  onTryCat,
  onOpenAuth,
}: LandingPageProps) {
  const [previewSelected, setPreviewSelected] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const previewOptions = [
    { key: 'A', text: '40' },
    { key: 'B', text: '50' },
    { key: 'C', text: '60' },
    { key: 'D', text: '70' },
    { key: 'E', text: '80' },
  ];

  const featuredPackages = INITIAL_EXAM_PACKAGES.slice(0, 3);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-slate-950/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#beranda"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-navy-900 dark:text-white whitespace-nowrap shrink-0"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 dark:bg-blue-600 text-white text-sm font-extrabold">
              LA
            </span>
            <span>LulusAja</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#kategori" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0">
              Kategori
            </a>
            <a href="#pratinjau" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0">
              Simulasi
            </a>
            <a href="#paket" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0">
              Tryout
            </a>
            <a href="#harga" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0">
              Paket
            </a>
            <a href="#faq" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              Mulai Belajar
            </button>
          </div>
        </div>
      </header>

      <main id="beranda">
        {/* Hero Split */}
        <section className="mx-auto max-w-6xl px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wider text-emerald-700 dark:text-emerald-400 mb-4">
                Platform Persiapan Mandiri CPNS & SKD
              </p>
              <h1 className="text-[clamp(2.25rem,3.6vw,3.15rem)] leading-[1.12] font-extrabold tracking-tight text-navy-900 dark:text-white mb-5">
                Belajar CPNS Lebih Terarah, dari Nol hingga Siap Ujian.
              </h1>
              <p className="text-base lg:text-lg leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl mb-8">
                Belajar lebih cerdas, pahami setiap kesalahan, dan tingkatkan kesiapan menghadapi seleksi CPNS dengan latihan soal tervalidasi dan simulasi CAT interaktif.
              </p>

              <div className="flex flex-wrap items-center gap-3 mb-8">
                <button
                  type="button"
                  onClick={onStartLearning}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 px-6 py-3 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Tes Kemampuan Gratis
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onTryCat}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-6 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
                >
                  Coba Simulasi CAT
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>TWK, TIU & TKP Terstruktur</span>
                <span aria-hidden="true">·</span>
                <span>Evaluasi Otomatis & Buku Kesalahan</span>
                <span aria-hidden="true">·</span>
                <span>Bukan Situs Resmi Pemerintah</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900">
                <SafePhoto
                  src="/src/assets/images/hero_cpns_learning_1798213369862.webp"
                  alt="Ruang belajar modern persiapan CPNS dan simulasi CAT LulusAja"
                  fallbackLabel="Ruang Belajar Persiapan CPNS LulusAja"
                  className="h-72 sm:h-96 lg:h-full w-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Factual structural strip (no fabricated user counts or success rates) */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 border-y border-slate-200 dark:border-slate-800 py-6 gap-6">
            <div>
              <p className="text-2xl font-bold font-mono tabular-nums text-navy-900 dark:text-white">3</p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Kategori inti SKD: TWK, TIU, TKP</p>
            </div>
            <div>
              <p className="text-2xl font-bold font-mono tabular-nums text-navy-900 dark:text-white">110 / 100</p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Referensi historis soal & menit SKD 2024</p>
            </div>
            <div>
              <p className="text-2xl font-bold font-mono tabular-nums text-navy-900 dark:text-white">1–5</p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Rubrik efektivitas setiap opsi TKP</p>
            </div>
            <div>
              <p className="text-2xl font-bold font-mono tabular-nums text-navy-900 dark:text-white">550</p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Skor maksimal pada blueprint historis</p>
            </div>
          </div>
        </section>

        {/* SKD Categories */}
        <section id="kategori" className="bg-white dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800 py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-2">
                  Struktur Ujian SKD
                </p>
                <h2 className="text-3xl font-bold tracking-tight text-navy-900 dark:text-white">
                  Tiga kategori utama Seleksi Kompetensi Dasar
                </h2>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
                Komposisi soal dan ambang batas mengacu pada referensi historis 2024 dan dapat dikonfigurasi ulang oleh administrator.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
                <SafePhoto
                  src="/src/assets/images/category_twk_visual_1798213372298.webp"
                  alt="Arsitektur pelayanan publik yang menggambarkan nilai kebangsaan dan integritas"
                  fallbackLabel="Wawasan Kebangsaan & Pelayanan Publik"
                  className="h-64 lg:h-full w-full object-cover"
                />
              </div>

              <div className="lg:col-span-7 divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 px-6">
                {DEFAULT_CATEGORIES.map((cat, idx) => {
                  const meta =
                    cat.id === 'TWK'
                      ? '30 soal · Benar +5 · Maks 150 · PG 65'
                      : cat.id === 'TIU'
                        ? '35 soal · Benar +5 · Maks 175 · PG 80'
                        : '45 soal · Skor 1–5 · Maks 225 · PG 166';
                  return (
                    <div key={cat.id} className="py-6">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                        <h3 className="text-lg font-bold text-navy-900 dark:text-white">
                          0{idx + 1}. {cat.id} — {cat.name}
                        </h3>
                        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {meta}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
                        {cat.shortDesc}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {cat.subcategories.slice(0, 7).join(' · ')}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Exam Preview */}
        <section id="pratinjau" className="mx-auto max-w-6xl px-6 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
                Pratinjau Mode Belajar Interaktif
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-navy-900 dark:text-white mb-4">
                Coba langsung cara sistem membedah setiap jawabanmu
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 mb-6">
                Bukan sekadar menampilkan benar atau salah. Setiap soal dilengkapi konsep dasar, alasan mengapa opsi pilihanmu belum tepat, serta teknik hitung cepat untuk menghemat waktu ujian.
              </p>
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                <SafePhoto
                  src="/src/assets/images/feature_cat_simulation_1798213369750.webp"
                  alt="Simulasi ujian CAT di meja belajar"
                  fallbackLabel="Simulasi CAT Terukur"
                  className="h-48 w-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                <span>TIU · Persentase · Pemula</span>
                <span>Contoh Umpan Balik Instan</span>
              </div>

              <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-3">
                Berapakah 25% dari 240?
              </h3>
              <MathFormula latex="25\% \times 240 = \;?" className="mb-5" />

              <div className="space-y-2.5 mb-5">
                {previewOptions.map((opt) => {
                  const isSelected = previewSelected === opt.key;
                  const isCorrect = opt.key === 'C';
                  let style =
                    'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400 dark:hover:border-blue-500 text-slate-800 dark:text-slate-100';
                  if (previewSelected) {
                    if (isCorrect) {
                      style =
                        'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200';
                    } else if (isSelected && !isCorrect) {
                      style =
                        'border-red-500 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200';
                    } else {
                      style =
                        'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400';
                    }
                  }
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setPreviewSelected(opt.key)}
                      className={`w-full flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left text-sm font-medium transition-colors ${style}`}
                    >
                      <span className="flex items-center gap-3">
                        <span className="font-mono font-semibold w-5">{opt.key}.</span>
                        <span>{opt.text}</span>
                      </span>
                      {previewSelected && isCorrect && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      )}
                      {previewSelected && isSelected && !isCorrect && (
                        <XCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {previewSelected && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-4 text-sm space-y-2">
                  {previewSelected === 'C' ? (
                    <p className="font-bold text-emerald-700 dark:text-emerald-400">
                      Jawaban Kamu Benar!
                    </p>
                  ) : (
                    <p className="font-bold text-red-700 dark:text-red-400">
                      Jawaban Kamu Belum Tepat. Jawaban yang benar adalah C. 60.
                    </p>
                  )}
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                    25% = 25/100 = 1/4, sehingga 240 ÷ 4 = 60.
                    {previewSelected === 'B' && ' Nilai 50 merupakan 25% dari 200, bukan dari 240.'}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Trik cepat: Setiap bertemu 25%, langsung bagi bilangan utama dengan 4 (24 ÷ 4 = 6, tambahkan nol menjadi 60).
                  </p>
                  <button
                    type="button"
                    onClick={() => setPreviewSelected(null)}
                    className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline pt-1"
                  >
                    Coba pilih jawaban lain
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Benefits & Roadmap */}
        <section className="bg-white dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800 py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch mb-16">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-2">
                  Keunggulan Metode Belajar
                </p>
                <h2 className="text-3xl font-bold tracking-tight text-navy-900 dark:text-white mb-6">
                  Dirancang agar setiap kesalahan menjadi bahan kemajuan
                </h2>
                <div className="space-y-5 divide-y divide-slate-100 dark:divide-slate-800">
                  <div className="flex items-start gap-4 pt-1">
                    <Clock className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-navy-900 dark:text-white">Timer CAT Berbasis Server</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                        Sisa waktu disinkronkan dari server dan jawaban tersimpan otomatis agar simulasi tetap adil meski halaman dimuat ulang.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4 pt-5">
                    <Layers className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-navy-900 dark:text-white">Buku Kesalahan Saya & Pengulangan</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                        Semua soal keliru dan skor TKP rendah otomatis dikumpulkan untuk diulang kembali secara terjadwal.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4 pt-5">
                    <ShieldCheck className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-navy-900 dark:text-white">Transparan & Tanpa Data Fiktif</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                        Peringkat hanya menampilkan peserta nyata yang memilih tampil publik, dan seluruh skor dihitung oleh backend.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
                <SafePhoto
                  src="/src/assets/images/feature_study_modules_1798213372106.webp"
                  alt="Modul belajar terstruktur LulusAja"
                  fallbackLabel="Modul Digital Terstruktur"
                  className="h-64 lg:h-full w-full object-cover"
                />
              </div>
            </div>

            {/* Learning Roadmap */}
            <div>
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-2">
                Peta Jalan Belajar 8 Minggu
              </p>
              <h3 className="text-2xl font-bold text-navy-900 dark:text-white mb-8">
                Tahapan belajar sistematis dari konsep dasar hingga simulasi penuh
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {LEARNING_ROADMAP.map((stage) => (
                  <div
                    key={stage.step}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 p-5"
                  >
                    <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400 mb-2">
                      Tahap 0{stage.step} · {stage.duration}
                    </p>
                    <h4 className="font-bold text-navy-900 dark:text-white mb-2">
                      {stage.title}
                    </h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {stage.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Available Tryout Packages */}
        <section id="paket" className="mx-auto max-w-6xl px-6 py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-2">
                Paket Simulasi & Tryout
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-navy-900 dark:text-white">
                Pilihan latihan sesuai ritme belajarmu
              </h2>
            </div>
            <button
              type="button"
              onClick={onTryCat}
              className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline self-start sm:self-auto"
            >
              Lihat semua paket di dasbor →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredPackages.map((pkg) => (
              <div
                key={pkg.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6"
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    {pkg.type} · {pkg.categoryFocus}
                  </p>
                  <h3 className="text-lg font-bold text-navy-900 dark:text-white mb-2">
                    {pkg.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
                    {pkg.description}
                  </p>
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-4 mb-4">
                    <span>{pkg.questionCount} soal</span>
                    <span>{pkg.durationMinutes} menit</span>
                  </div>
                  <button
                    type="button"
                    onClick={onTryCat}
                    className="w-full rounded-lg border border-blue-700 dark:border-blue-500 text-blue-700 dark:text-blue-400 hover:bg-blue-700 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white px-4 py-2.5 text-sm font-semibold transition-colors"
                  >
                    Buka Simulasi
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section id="harga" className="bg-white dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800 py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-2">
                Paket Langganan Fleksibel
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-navy-900 dark:text-white mb-3">
                Mulai gratis, tingkatkan saat siap fokus penuh
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Harga dan kuota dapat disesuaikan oleh administrator. Pembayaran online mendukung integrasi Midtrans (QRIS, Virtual Account, e-wallet) setelah kredensial diaktifkan.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 p-6">
                <div>
                  <h3 className="text-lg font-bold text-navy-900 dark:text-white">Gratis</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Untuk pemula yang memulai latihan</p>
                  <p className="text-3xl font-extrabold font-mono tabular-nums text-navy-900 dark:text-white mt-5 mb-6">
                    Rp0
                  </p>
                  <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                    <li>Latihan soal TWK, TIU, TKP pilihan</li>
                    <li>Modul belajar fondasi</li>
                    <li>Simulasi CAT kilat & harian</li>
                    <li>Pembahasan dan Buku Kesalahan dasar</li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={onStartLearning}
                  className="mt-8 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-4 py-2.5 text-sm font-semibold transition-colors"
                >
                  Mulai Gratis
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border-2 border-blue-700 dark:border-blue-500 bg-white dark:bg-slate-900 p-6">
                <div>
                  <h3 className="text-lg font-bold text-navy-900 dark:text-white">Premium</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Untuk peserta tryout rutin</p>
                  <p className="text-3xl font-extrabold font-mono tabular-nums text-navy-900 dark:text-white mt-5 mb-6">
                    Rp49.000<span className="text-sm font-normal text-slate-500"> / bulan</span>
                  </p>
                  <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                    <li>Akses penuh bank soal terverifikasi</li>
                    <li>Semua paket tryout mingguan & bulanan</li>
                    <li>Analitik submateri mendalam</li>
                    <li>Rekomendasi belajar adaptif otomatis</li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="mt-8 w-full rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
                >
                  Lihat Detail Paket
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 p-6">
                <div>
                  <h3 className="text-lg font-bold text-navy-900 dark:text-white">Pro AI</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Untuk pendampingan belajar intensif</p>
                  <p className="text-3xl font-extrabold font-mono tabular-nums text-navy-900 dark:text-white mt-5 mb-6">
                    Rp89.000<span className="text-sm font-normal text-slate-500"> / bulan</span>
                  </p>
                  <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                    <li>Seluruh fitur paket Premium</li>
                    <li>Akses AI Tutor Gemini dengan kuota terukur</li>
                    <li>Penyusunan rencana belajar personal</li>
                    <li>Latihan soal serupa berbasis AI (berlabel)</li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="mt-8 w-full rounded-lg border border-blue-700 dark:border-blue-500 text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 px-4 py-2.5 text-sm font-semibold transition-colors"
                >
                  Pelajari Pro AI
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-4xl px-6 py-20">
          <div className="text-center mb-10">
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-2">
              Pertanyaan Umum
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-navy-900 dark:text-white">
              Hal yang sering ditanyakan
            </h2>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="px-6 py-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 py-1 text-left font-semibold text-navy-900 dark:text-white"
                  >
                    <span>{item.q}</span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="pt-2 pb-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-navy-950 text-slate-300">
        <div className="mx-auto max-w-6xl px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 text-lg font-bold text-white mb-3">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white text-sm font-extrabold">
                LA
              </span>
              <span>LulusAja</span>
            </div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed mb-4">
              Platform belajar mandiri CPNS, SKD, dan simulasi CAT berbasis analitik kesalahan. LulusAja tidak berafiliasi dengan instansi pemerintah mana pun.
            </p>
            <button
              type="button"
              onClick={onToggleDark}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{darkMode ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}</span>
            </button>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Navigasi</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><a href="#kategori" className="hover:text-white transition-colors">Kategori SKD</a></li>
              <li><a href="#pratinjau" className="hover:text-white transition-colors">Mode Interaktif</a></li>
              <li><a href="#paket" className="hover:text-white transition-colors">Paket Tryout</a></li>
              <li><a href="#harga" className="hover:text-white transition-colors">Paket Langganan</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Bantuan & Kontak</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-slate-500" />
                <span>dukungan@lulusaja.id</span>
              </li>
              <li className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-slate-500" />
                <span>Senin–Sabtu, 08.00–17.00 WIB</span>
              </li>
              <li className="pt-2 text-xs text-slate-500">
                Kebijakan Privasi · Syarat & Ketentuan
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-800/80 py-5 text-center text-xs text-slate-500">
          © 2026 LulusAja. Platform edukasi mandiri persiapan seleksi ASN.
        </div>
      </footer>
    </div>
  );
}
