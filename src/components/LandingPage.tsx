import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Crown,
  Layers,
  LineChart,
  Mail,
  Menu,
  MessageSquare,
  Minus,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
  XCircle,
} from 'lucide-react';
import { DEFAULT_CATEGORIES } from '../data/questionBank';
import {
  createDefaultPlansConfig,
  formatRupiah,
  type SubscriptionPlanConfig,
} from '../lib/commerce';
import { BrandLogo } from './BrandLogo';
import { MathFormula } from './MathFormula';

interface LandingPageProps {
  darkMode: boolean;
  onToggleDark: () => void;
  onStartLearning: () => void;
  onTryCat: () => void;
  onOpenAuth: () => void;
  onSelectPlan?: (planId: 'PREMIUM' | 'PRO_AI') => void;
}

const FAQS = [
  {
    q: 'Apakah LulusAja merupakan situs resmi pemerintah?',
    a: 'Tidak. LulusAja adalah platform edukasi independen yang dirancang untuk membantu persiapan belajar dan latihan simulasi CAT secara terstruktur. Seluruh materi dan ambang batas disajikan sebagai referensi belajar, bukan pernyataan resmi instansi pemerintah.',
  },
  {
    q: 'Bagaimana ketentuan batas 10 soal gratis per hari?',
    a: 'Pengguna paket Gratis dapat mengerjakan hingga 10 soal unik per hari (gabungan TWK, TIU, TKP, latihan soal, tryout, dan simulasi gratis). Kuota direset otomatis setiap pukul 00.00 WIB. Membuka ulang soal yang sudah dikerjakan, berpindah nomor, atau melihat pembahasan tidak memotong kuota lagi.',
  },
  {
    q: 'Apa yang didapat jika upgrade ke LulusAja Premium?',
    a: 'Dengan LulusAja Premium (Rp49.000/bulan), kamu mendapatkan latihan soal harian tanpa batas, akses penuh bank soal dan Simulasi CAT 110 soal, pembahasan lengkap, Buku Kesalahan, serta analisis kemampuan mendalam.',
  },
  {
    q: 'Mengapa referensi penilaian memakai format SKD 2024?',
    a: 'Konfigurasi historis SKD 2024 (TWK 30 soal, TIU 35 soal, TKP 45 soal, durasi 100 menit) digunakan sebagai acuan latihan awal. Komposisi soal, bobot nilai, dan ambang batas dapat diperbarui mengikuti regulasi resmi yang telah diverifikasi.',
  },
  {
    q: 'Apakah progres latihan tersimpan jika halaman di-refresh?',
    a: 'Ya. Jawaban, urutan soal, penanda ragu-ragu, dan sisa waktu simulasi disinkronkan otomatis ke server sehingga progres tidak hilang saat halaman dimuat ulang atau tab berpindah.',
  },
  {
    q: 'Apakah memenuhi ambang batas simulasi menjamin kelulusan CPNS?',
    a: 'Tidak. Ambang batas pada simulasi berfungsi sebagai tolok ukur evaluasi diri. Kelulusan seleksi CPNS resmi bergantung pada hasil ujian resmi, peringkat formasi, dan ketentuan instansi penyelenggara.',
  },
];

const KEY_FEATURES = [
  {
    icon: Clock,
    title: 'Simulasi CAT & Timer Server',
    desc: 'Timer disinkronkan langsung dengan waktu server agar sisa waktu tetap akurat meski halaman dimuat ulang.',
  },
  {
    icon: Layers,
    title: 'Simpan Otomatis Anti-Reset',
    desc: 'Setiap jawaban dan penanda ragu-ragu tersimpan otomatis ke server dengan dukungan antrean offline saat koneksi terputus.',
  },
  {
    icon: LineChart,
    title: 'Analisis Kemampuan Real-Time',
    desc: 'Pantau perkembangan TWK, TIU, dan TKP melalui ringkasan grafik dan riwayat evaluasi berdasarkan hasil latihan nyata.',
  },
  {
    icon: BookOpen,
    title: 'Materi Terstruktur & Ringkas',
    desc: 'Rangkuman konsep inti disusun sistematis dari tingkat pemula hingga lanjutan agar kamu tidak bingung menentukan titik mulai.',
  },
  {
    icon: Brain,
    title: 'Intelligence Test 80 Soal',
    desc: 'Asesmen kognitif lintas lima domain: penalaran logis, numerik, verbal, visual, dan memori kerja.',
  },
  {
    icon: Sparkles,
    title: 'Pendamping Belajar AI Tutor',
    desc: 'Minta penjelasan tambahan langkah demi langkah ketika menemui konsep matematis atau bacaan sulit pada paket Pro AI.',
  },
];

const NAV_LINKS = [
  { href: '#beranda', label: 'Beranda' },
  { href: '#harga', label: 'Premium', isPremium: true },
  { href: '#materi', label: 'Materi' },
  { href: '#simulasi', label: 'Simulasi CAT' },
  { href: '#faq', label: 'FAQ' },
];

function getMonthlyPrice(plan?: SubscriptionPlanConfig, fallback: number = 0): number {
  if (!plan) return fallback;
  const opt30 = plan.options.find((o) => o.durationDays === 30 && o.active);
  if (!opt30) return fallback;
  return opt30.promoPriceIdr && opt30.promoPriceIdr > 0 && opt30.promoPriceIdr < opt30.priceIdr
    ? opt30.promoPriceIdr
    : opt30.priceIdr;
}

export function LandingPage({
  darkMode,
  onToggleDark,
  onStartLearning,
  onTryCat,
  onOpenAuth,
  onSelectPlan,
}: LandingPageProps) {
  const [previewSelected, setPreviewSelected] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [plans, setPlans] = useState<SubscriptionPlanConfig[]>(() => createDefaultPlansConfig());

  useEffect(() => {
    let active = true;
    fetch('/api/plans')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.plans && Array.isArray(data.plans) && data.plans.length > 0) {
          setPlans(data.plans as SubscriptionPlanConfig[]);
        }
      })
      .catch(() => {
        // Fallback smoothly to default plans config
      });
    return () => {
      active = false;
    };
  }, []);

  const freePlan = plans.find((p) => p.id === 'FREE');
  const premiumPlan = plans.find((p) => p.id === 'PREMIUM');
  const proAiPlan = plans.find((p) => p.id === 'PRO_AI');

  const freeLimit = freePlan?.dailyQuestionLimit ?? 10;
  const premiumMonthly = getMonthlyPrice(premiumPlan, 49000);
  const proAiMonthly = getMonthlyPrice(proAiPlan, 89000);

  const previewOptions = [
    { key: 'A', text: '40' },
    { key: 'B', text: '50' },
    { key: 'C', text: '60' },
    { key: 'D', text: '70' },
    { key: 'E', text: '80' },
  ];

  const comparisonRows: Array<{
    feature: string;
    free: string | boolean;
    premium: string | boolean;
    proAi: string | boolean;
  }> = [
    {
      feature: 'Latihan soal harian (TWK, TIU, TKP)',
      free: `Maks ${freeLimit} soal/hari`,
      premium: 'Tanpa batas',
      proAi: 'Tanpa batas',
    },
    {
      feature: 'Reset kuota harian otomatis 00.00 WIB',
      free: true,
      premium: 'Tidak perlu batas',
      proAi: 'Tidak perlu batas',
    },
    {
      feature: 'Simpan otomatis & lanjutkan sesi belajar',
      free: true,
      premium: true,
      proAi: true,
    },
    {
      feature: 'Simulasi CAT penuh 110 soal (100 menit)',
      free: false,
      premium: true,
      proAi: true,
    },
    {
      feature: 'Seluruh paket tryout mingguan & bulanan',
      free: false,
      premium: true,
      proAi: true,
    },
    {
      feature: 'Buku Kesalahan & analisis kemampuan mendalam',
      free: 'Dasar',
      premium: 'Lengkap',
      proAi: 'Lengkap',
    },
    {
      feature: 'Pendamping belajar AI Tutor',
      free: false,
      premium: false,
      proAi: `${proAiPlan?.dailyAiLimit ?? 40} tanya/hari`,
    },
  ];

  const handlePlanClick = (planId: 'PREMIUM' | 'PRO_AI') => {
    if (onSelectPlan) {
      onSelectPlan(planId);
    } else {
      onOpenAuth();
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F8FB] dark:bg-[#10101A] text-[#191B30] dark:text-[#F5F5FA] transition-colors">
      {/* 1. Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#E5E5EE] dark:border-[#303044] bg-[#FFFFFF]/95 dark:bg-[#10101A]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-6 px-4 sm:px-6 h-[72px]">
          <a
            href="#beranda"
            className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5145B8] rounded-lg"
          >
            <BrandLogo size="md" />
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden lg:flex items-center gap-7 text-[14px] font-medium text-[#606176] dark:text-[#B5B5CA]"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  link.isPremium
                    ? 'font-semibold text-[#5145B8] dark:text-[#D4AF6A] hover:text-[#4338A0] dark:hover:text-[#E5C98B]'
                    : 'hover:text-[#191B30] dark:hover:text-[#F5F5FA]'
                }`}
              >
                {link.isPremium && <Crown className="h-3.5 w-3.5 text-[#D4AF6A]" />}
                <span>{link.label}</span>
              </a>
            ))}
          </nav>

          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-[10px] px-4 py-2 text-[14px] font-medium text-[#191B30] dark:text-[#F5F5FA] hover:bg-[#EEEBFF] dark:hover:bg-[#191927] transition-colors whitespace-nowrap shrink-0"
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={onStartLearning}
              className="rounded-[10px] bg-[#5145B8] hover:bg-[#4338A0] dark:bg-[#8073E5] dark:hover:bg-[#6E61D8] px-4 py-2 text-[14px] font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              Mulai Gratis
            </button>
          </div>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden rounded-[10px] p-2 text-[#606176] dark:text-[#B5B5CA] hover:bg-[#EEEBFF] dark:hover:bg-[#191927] transition-colors"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E5E5EE] dark:border-[#303044] bg-[#FFFFFF] dark:bg-[#191927] px-4 py-4 space-y-3">
            <nav className="flex flex-col space-y-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-[14px] font-medium ${
                    link.isPremium
                      ? 'text-[#5145B8] dark:text-[#D4AF6A] bg-[#EEEBFF]/60 dark:bg-[#212134]'
                      : 'text-[#606176] dark:text-[#B5B5CA] hover:bg-[#EEEBFF] dark:hover:bg-[#212134] hover:text-[#191B30] dark:hover:text-[#F5F5FA]'
                  }`}
                >
                  {link.isPremium && <Crown className="h-4 w-4 text-[#D4AF6A]" />}
                  <span>{link.label}</span>
                </a>
              ))}
            </nav>
            <div className="flex items-center gap-2.5 pt-2 border-t border-[#E5E5EE] dark:border-[#303044] sm:hidden">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth();
                }}
                className="flex-1 rounded-[10px] border border-[#E5E5EE] dark:border-[#303044] py-2.5 text-[14px] font-medium text-[#191B30] dark:text-[#F5F5FA]"
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onStartLearning();
                }}
                className="flex-1 rounded-[10px] bg-[#5145B8] hover:bg-[#4338A0] py-2.5 text-[14px] font-semibold text-white"
              >
                Mulai Gratis
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="beranda">
        {/* 2. Hero */}
        <section className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-14 pb-12 sm:pt-20 sm:pb-16 text-center">
          <div className="mx-auto max-w-4xl">
            <p className="inline-flex items-center rounded-full border border-[#E5E5EE] dark:border-[#303044] bg-[#EEEBFF] dark:bg-[#191927] px-3.5 py-1 text-[13px] font-medium text-[#5145B8] dark:text-[#A99CFF] mb-6">
              Platform Belajar CPNS Terintegrasi
            </p>

            <h1 className="font-heading text-[clamp(1.95rem,5vw,4rem)] leading-[1.12] font-bold tracking-[-0.03em] text-[#191B30] dark:text-[#F5F5FA] mb-5">
              Belajar Lebih Terarah.
              <br />
              Selangkah Lebih Dekat
              <br />
              <span className="text-[#5145B8] dark:text-[#A99CFF]">Menuju ASN.</span>
            </h1>

            <p className="mx-auto max-w-2xl text-[15px] sm:text-[17px] leading-[1.65] text-[#606176] dark:text-[#B5B5CA] mb-8">
              Persiapkan dirimu menghadapi seleksi CPNS melalui latihan soal interaktif, simulasi CAT dengan timer server, dan evaluasi kemampuan nyata.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-7">
              <button
                type="button"
                onClick={onStartLearning}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#5145B8] hover:bg-[#4338A0] dark:bg-[#8073E5] dark:hover:bg-[#6E61D8] px-6 py-3 text-[15px] font-semibold text-white transition-colors whitespace-nowrap"
              >
                Mulai Belajar Gratis
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#harga"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#5145B8]/35 dark:border-[#D4AF6A]/45 bg-[#FFFFFF] dark:bg-[#191927] hover:border-[#5145B8] dark:hover:border-[#D4AF6A] px-6 py-3 text-[15px] font-semibold text-[#5145B8] dark:text-[#D4AF6A] transition-colors whitespace-nowrap"
              >
                <Crown className="h-4 w-4 text-[#D4AF6A]" />
                <span>Lihat Premium</span>
              </a>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-[13px] font-medium text-[#606176] dark:text-[#B5B5CA]">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-[#15805D] dark:text-[#34D399]" />
                Gratis hingga {freeLimit} soal/hari
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-[#15805D] dark:text-[#34D399]" />
                Simpan otomatis anti-reset
              </span>
              <button
                type="button"
                onClick={onTryCat}
                className="inline-flex items-center gap-1 font-semibold text-[#5145B8] dark:text-[#A99CFF] hover:underline"
              >
                Coba Simulasi CAT
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* 3. Penawaran Premium (Right after Hero! Mobile: Premium first) */}
        <section
          id="harga"
          className="border-y border-[#E5E5EE] dark:border-[#303044] bg-[#FFFFFF] dark:bg-[#191927] py-16 sm:py-20 scroll-mt-[72px]"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center mb-12">
              <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#5145B8] dark:text-[#D4AF6A] mb-2">
                <Crown className="h-3.5 w-3.5 text-[#D4AF6A]" />
                <span>Penawaran Paket Belajar</span>
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#191B30] dark:text-[#F5F5FA] mb-3">
                Mulai gratis, lanjut tanpa batas dengan Premium
              </h2>
              <p className="text-[15px] text-[#606176] dark:text-[#B5B5CA]">
                Pilih paket sesuai kebutuhan persiapan SKD kamu. Tanpa biaya tersembunyi dan transparan.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {/* GRATIS — Desktop left, Mobile second */}
              {(!freePlan || freePlan.isActive !== false) && (
                <article className="order-2 md:order-1 flex flex-col justify-between rounded-[16px] border border-[#E5E5EE] dark:border-[#303044] bg-[#FFFFFF] dark:bg-[#10101A]/50 p-7 shadow-[0_1px_2px_rgba(25,27,48,0.03)]">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-heading text-[18px] font-bold text-[#191B30] dark:text-[#F5F5FA]">
                        {freePlan?.name || 'Gratis'}
                      </h3>
                      <span className="text-[12px] font-medium text-[#606176] dark:text-[#B5B5CA]">
                        Maks {freeLimit} soal/hari
                      </span>
                    </div>
                    <p className="text-[13px] text-[#606176] dark:text-[#B5B5CA] mt-1.5">
                      {freePlan?.tagline || 'Untuk mulai mengenal pola soal SKD'}
                    </p>
                    <p className="font-heading text-[34px] font-bold tabular-nums text-[#191B30] dark:text-[#F5F5FA] mt-6 mb-6">
                      Rp0
                      <span className="font-sans text-[13px] font-normal text-[#606176] dark:text-[#B5B5CA]">
                        {' '}
                        / selamanya
                      </span>
                    </p>
                    <ul className="space-y-3 text-[14px] text-[#606176] dark:text-[#B5B5CA]">
                      {(freePlan?.benefits || [
                        `Maksimal ${freeLimit} soal gratis per hari (reset 00.00 WIB)`,
                        'Materi fondasi TWK, TIU, dan TKP',
                        'Simulasi CAT singkat sesuai sisa kuota harian',
                        'Pembahasan dan Buku Kesalahan dasar',
                      ]).map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <Check className="h-4 w-4 text-[#15805D] dark:text-[#34D399] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={onStartLearning}
                    className="mt-8 w-full rounded-[12px] border border-[#E5E5EE] dark:border-[#303044] bg-[#FFFFFF] dark:bg-[#191927] hover:border-[#5145B8] hover:text-[#5145B8] dark:hover:border-[#A99CFF] dark:hover:text-[#A99CFF] px-4 py-3 text-[14px] font-semibold text-[#191B30] dark:text-[#F5F5FA] transition-colors"
                  >
                    Mulai Gratis
                  </button>
                </article>
              )}

              {/* PREMIUM — Desktop center, Mobile FIRST */}
              {(!premiumPlan || premiumPlan.isActive !== false) && (
                <article className="order-1 md:order-2 flex flex-col justify-between rounded-[20px] bg-[#5145B8] p-7 sm:p-8 text-white shadow-[0_20px_50px_rgba(81,69,184,0.28)] ring-1 ring-[#D4AF6A]/45">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="inline-flex items-center gap-2 font-heading text-[20px] font-bold text-white">
                        <Crown className="h-5 w-5 text-[#D4AF6A]" />
                        <span>{premiumPlan?.name || 'Premium'}</span>
                      </h3>
                      <span className="rounded-full border border-[#D4AF6A]/55 bg-[#D4AF6A]/18 px-3 py-0.5 text-[11px] font-bold tracking-[0.06em] text-[#F2D59B] uppercase">
                        {premiumPlan?.badgeText || 'REKOMENDASI'}
                      </span>
                    </div>
                    <p className="text-[13px] text-white/85 mt-1.5">
                      {premiumPlan?.tagline || 'Latihan tanpa batas & simulasi CAT penuh'}
                    </p>
                    <p className="font-heading text-[36px] font-bold tabular-nums text-white mt-6 mb-6">
                      {formatRupiah(premiumMonthly)}
                      <span className="font-sans text-[14px] font-normal text-white/80">
                        {' '}
                        / bulan
                      </span>
                    </p>
                    <ul className="space-y-3 text-[14px] text-white/95">
                      {(premiumPlan?.benefits || [
                        'Latihan soal harian tanpa batas (TWK, TIU, TKP)',
                        'Akses penuh bank soal & Simulasi CAT 110 soal',
                        'Seluruh paket tryout mingguan & bulanan',
                        'Pembahasan lengkap & analisis kemampuan mendalam',
                        'Buku Kesalahan & rekomendasi belajar personal',
                      ]).map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <Check className="h-4 w-4 text-[#D4AF6A] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePlanClick('PREMIUM')}
                    className="mt-8 w-full rounded-[12px] bg-[#FFFFFF] hover:bg-[#EEEBFF] px-4 py-3 text-[14px] font-bold text-[#5145B8] transition-colors"
                  >
                    Upgrade ke Premium
                  </button>
                </article>
              )}

              {/* PRO AI — Desktop right, Mobile third */}
              {(!proAiPlan || proAiPlan.isActive !== false) && (
                <article className="order-3 flex flex-col justify-between rounded-[16px] border border-[#5145B8]/25 dark:border-[#8073E5]/35 bg-[#EEEBFF]/45 dark:bg-[#212134]/75 p-7 shadow-[0_1px_2px_rgba(25,27,48,0.03)]">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-heading text-[18px] font-bold text-[#191B30] dark:text-[#F5F5FA]">
                        {proAiPlan?.name || 'Pro AI'}
                      </h3>
                      <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#5145B8] dark:text-[#A99CFF]">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>AI Tutor</span>
                      </span>
                    </div>
                    <p className="text-[13px] text-[#606176] dark:text-[#B5B5CA] mt-1.5">
                      {proAiPlan?.tagline || 'Untuk pendampingan belajar intensif'}
                    </p>
                    <p className="font-heading text-[34px] font-bold tabular-nums text-[#191B30] dark:text-[#F5F5FA] mt-6 mb-6">
                      {formatRupiah(proAiMonthly)}
                      <span className="font-sans text-[13px] font-normal text-[#606176] dark:text-[#B5B5CA]">
                        {' '}
                        / bulan
                      </span>
                    </p>
                    <ul className="space-y-3 text-[14px] text-[#191B30] dark:text-[#F5F5FA]">
                      {(proAiPlan?.benefits || [
                        'Semua fitur paket Premium tanpa batas',
                        `Pendamping belajar AI Tutor (${proAiPlan?.dailyAiLimit ?? 40} pertanyaan/hari)`,
                        'Penjelasan langkah demi langkah & cara cepat',
                        'Rekomendasi jadwal belajar personal',
                      ]).map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <Check className="h-4 w-4 text-[#5145B8] dark:text-[#A99CFF] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePlanClick('PRO_AI')}
                    className="mt-8 w-full rounded-[12px] border border-[#5145B8] dark:border-[#A99CFF] bg-[#FFFFFF] dark:bg-[#191927] hover:bg-[#5145B8] hover:text-white dark:hover:bg-[#8073E5] dark:hover:text-[#10101A] px-4 py-3 text-[14px] font-semibold text-[#5145B8] dark:text-[#A99CFF] transition-colors"
                  >
                    Pilih Pro AI
                  </button>
                </article>
              )}
            </div>
          </div>
        </section>

        {/* 4. Perbandingan Paket */}
        <section className="mx-auto max-w-[1200px] px-4 sm:px-6 py-16 sm:py-20">
          <div className="max-w-2xl mb-8">
            <p className="text-[13px] font-semibold text-[#5145B8] dark:text-[#A99CFF] mb-2">
              Perbandingan Paket
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#191B30] dark:text-[#F5F5FA]">
              Ringkasan akses tiap paket secara transparan
            </h2>
          </div>

          <div className="overflow-x-auto rounded-[16px] border border-[#E5E5EE] dark:border-[#303044] bg-[#FFFFFF] dark:bg-[#191927]">
            <table className="w-full min-w-[600px] text-left border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-[#E5E5EE] dark:border-[#303044] bg-[#F8F8FB] dark:bg-[#10101A]/60">
                  <th className="py-4 px-5 font-semibold text-[#191B30] dark:text-[#F5F5FA]">
                    Fitur
                  </th>
                  <th className="py-4 px-4 font-semibold text-[#606176] dark:text-[#B5B5CA] text-center w-[140px]">
                    Gratis
                  </th>
                  <th className="py-4 px-4 font-bold text-[#5145B8] dark:text-[#D4AF6A] text-center bg-[#EEEBFF]/50 dark:bg-[#5145B8]/15 w-[160px]">
                    <span className="inline-flex items-center gap-1.5">
                      <Crown className="h-3.5 w-3.5 text-[#D4AF6A]" />
                      Premium
                    </span>
                  </th>
                  <th className="py-4 px-4 font-semibold text-[#191B30] dark:text-[#F5F5FA] text-center w-[150px]">
                    Pro AI
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EE] dark:divide-[#303044]">
                {comparisonRows.map((row) => {
                  const renderCell = (val: string | boolean, highlight = false) => {
                    if (val === true) {
                      return (
                        <Check
                          className={`mx-auto h-4.5 w-4.5 ${
                            highlight
                              ? 'text-[#5145B8] dark:text-[#D4AF6A]'
                              : 'text-[#15805D] dark:text-[#34D399]'
                          }`}
                          aria-label="Tersedia"
                        />
                      );
                    }
                    if (val === false) {
                      return (
                        <Minus
                          className="mx-auto h-4 w-4 text-[#B5B5CA] dark:text-[#606176]"
                          aria-label="Tidak termasuk"
                        />
                      );
                    }
                    return (
                      <span
                        className={`text-[13px] ${
                          highlight
                            ? 'font-semibold text-[#5145B8] dark:text-[#F2D59B]'
                            : 'text-[#606176] dark:text-[#B5B5CA]'
                        }`}
                      >
                        {val}
                      </span>
                    );
                  };

                  return (
                    <tr key={row.feature}>
                      <td className="py-3.5 px-5 font-medium text-[#191B30] dark:text-[#F5F5FA]">
                        {row.feature}
                      </td>
                      <td className="py-3.5 px-4 text-center">{renderCell(row.free)}</td>
                      <td className="py-3.5 px-4 text-center bg-[#EEEBFF]/35 dark:bg-[#5145B8]/10">
                        {renderCell(row.premium, true)}
                      </td>
                      <td className="py-3.5 px-4 text-center">{renderCell(row.proAi)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* 5. Demo Soal Interaktif */}
        <section
          id="simulasi"
          className="border-t border-[#E5E5EE] dark:border-[#303044] mx-auto max-w-[1200px] px-4 sm:px-6 py-16 sm:py-20 scroll-mt-[72px]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5 lg:pt-2">
              <p className="text-[13px] font-semibold text-[#5145B8] dark:text-[#A99CFF] mb-2.5">
                Demo Soal Interaktif
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#191B30] dark:text-[#F5F5FA] mb-4">
                Rasakan alur belajar yang langsung menjelaskan inti konsep
              </h2>
              <p className="text-[15px] leading-[1.65] text-[#606176] dark:text-[#B5B5CA] mb-6">
                Bukan sekadar benar atau salah. Setiap soal menampilkan konsep dasar, alasan mengapa opsi pilihanmu belum tepat, serta langkah hitung cepat untuk menghemat waktu ujian.
              </p>
              <div className="space-y-3 text-[14px] text-[#606176] dark:text-[#B5B5CA] border-t border-[#E5E5EE] dark:border-[#303044] pt-5">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#15805D] dark:text-[#34D399] shrink-0 mt-0.5" />
                  <span>Umpan balik instan pada setiap opsi jawaban</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#15805D] dark:text-[#34D399] shrink-0 mt-0.5" />
                  <span>Penjelasan singkat mudah dipahami pemula</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#15805D] dark:text-[#34D399] shrink-0 mt-0.5" />
                  <span>Trik efisiensi waktu untuk simulasi CAT</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-[16px] border border-[#E5E5EE] dark:border-[#303044] bg-[#FFFFFF] dark:bg-[#191927] p-6 sm:p-8 shadow-[0_1px_2px_rgba(25,27,48,0.04)]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#606176] dark:text-[#B5B5CA] mb-5 pb-4 border-b border-[#E5E5EE] dark:border-[#303044]">
                <span className="font-medium text-[#191B30] dark:text-[#F5F5FA]">
                  TIU · Persentase · Pemula
                </span>
                <span>Coba pilih satu jawaban</span>
              </div>

              <h3 className="font-heading text-lg sm:text-xl font-semibold text-[#191B30] dark:text-[#F5F5FA] mb-3">
                Berapakah 25% dari 240?
              </h3>
              <MathFormula latex="25\% \times 240 = \;?" className="mb-6" />

              <div className="space-y-2.5 mb-5">
                {previewOptions.map((opt) => {
                  const isSelected = previewSelected === opt.key;
                  const isCorrect = opt.key === 'C';
                  let style =
                    'border-[#E5E5EE] dark:border-[#303044] bg-[#FFFFFF] dark:bg-[#191927] hover:border-[#8073E5] dark:hover:border-[#A99CFF] text-[#191B30] dark:text-[#F5F5FA]';
                  if (previewSelected) {
                    if (isCorrect) {
                      style =
                        'border-[#15805D] bg-[#15805D]/8 dark:bg-[#15805D]/20 text-[#15805D] dark:text-[#6EE7B7]';
                    } else if (isSelected && !isCorrect) {
                      style =
                        'border-[#DC2626] bg-[#DC2626]/8 dark:bg-[#DC2626]/20 text-[#DC2626] dark:text-[#FCA5A5]';
                    } else {
                      style =
                        'border-[#E5E5EE] dark:border-[#303044] bg-[#F8F8FB] dark:bg-[#10101A]/40 text-[#606176] dark:text-[#B5B5CA]';
                    }
                  }
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setPreviewSelected(opt.key)}
                      className={`w-full flex items-center justify-between gap-3 rounded-[10px] border px-4 py-3 text-left text-[15px] font-medium transition-colors ${style}`}
                    >
                      <span className="flex items-center gap-3">
                        <span className="font-mono text-[13px] font-semibold w-5">{opt.key}.</span>
                        <span className="tabular-nums">{opt.text}</span>
                      </span>
                      {previewSelected && isCorrect && (
                        <CheckCircle2 className="h-4.5 w-4.5 text-[#15805D] dark:text-[#34D399] shrink-0" />
                      )}
                      {previewSelected && isSelected && !isCorrect && (
                        <XCircle className="h-4.5 w-4.5 text-[#DC2626] dark:text-[#F87171] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {previewSelected && (
                <div className="rounded-[12px] border border-[#E5E5EE] dark:border-[#303044] bg-[#F8F8FB] dark:bg-[#10101A]/60 p-4 sm:p-5 text-[14px] space-y-2">
                  {previewSelected === 'C' ? (
                    <p className="font-semibold text-[#15805D] dark:text-[#34D399]">
                      Jawaban kamu benar.
                    </p>
                  ) : (
                    <p className="font-semibold text-[#DC2626] dark:text-[#F87171]">
                      Jawaban belum tepat. Pilihan yang benar adalah C. 60.
                    </p>
                  )}
                  <p className="text-[#191B30] dark:text-[#F5F5FA] leading-relaxed">
                    25% = 25/100 = 1/4, sehingga 240 ÷ 4 = 60.
                    {previewSelected === 'B' && ' Nilai 50 merupakan 25% dari 200, bukan dari 240.'}
                  </p>
                  <p className="text-[13px] text-[#606176] dark:text-[#B5B5CA]">
                    Trik cepat: Setiap bertemu 25%, langsung bagi bilangan utama dengan 4 (24 ÷ 4 = 6, lalu tambahkan nol menjadi 60).
                  </p>
                  <button
                    type="button"
                    onClick={() => setPreviewSelected(null)}
                    className="text-[13px] font-semibold text-[#5145B8] dark:text-[#A99CFF] hover:underline pt-1"
                  >
                    Coba pilih jawaban lain
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 6. Kategori TWK, TIU, TKP */}
        <section
          id="materi"
          className="border-y border-[#E5E5EE] dark:border-[#303044] bg-[#FFFFFF] dark:bg-[#191927] py-16 sm:py-20 scroll-mt-[72px]"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div className="max-w-2xl">
                <p className="text-[13px] font-semibold text-[#5145B8] dark:text-[#A99CFF] mb-2">
                  Cakupan Materi SKD
                </p>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#191B30] dark:text-[#F5F5FA]">
                  Tiga kategori utama yang disusun sistematis
                </h2>
              </div>
              <p className="text-[14px] text-[#606176] dark:text-[#B5B5CA] max-w-sm">
                Komposisi soal dan ambang batas mengacu pada referensi historis SKD 2024 sebagai tolok ukur latihan.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {DEFAULT_CATEGORIES.map((cat, idx) => {
                const meta =
                  cat.id === 'TWK'
                    ? '30 soal · Benar +5 · Maks 150 · PG 65'
                    : cat.id === 'TIU'
                      ? '35 soal · Benar +5 · Maks 175 · PG 80'
                      : '45 soal · Skor 1–5 · Maks 225 · PG 166';
                return (
                  <div
                    key={cat.id}
                    className="flex flex-col justify-between rounded-[16px] border border-[#E5E5EE] dark:border-[#303044] bg-[#F8F8FB] dark:bg-[#10101A]/50 p-6 sm:p-7"
                  >
                    <div>
                      <p className="text-[13px] font-mono tabular-nums text-[#5145B8] dark:text-[#A99CFF] font-semibold mb-3">
                        0{idx + 1} · {cat.id}
                      </p>
                      <h3 className="font-heading text-xl font-bold text-[#191B30] dark:text-[#F5F5FA] mb-2.5">
                        {cat.name}
                      </h3>
                      <p className="text-[14px] leading-[1.6] text-[#606176] dark:text-[#B5B5CA] mb-5">
                        {cat.shortDesc}
                      </p>
                      <p className="text-[13px] leading-relaxed text-[#606176] dark:text-[#B5B5CA]">
                        {cat.subcategories.slice(0, 6).join(' · ')}
                      </p>
                    </div>
                    <p className="mt-6 pt-4 border-t border-[#E5E5EE] dark:border-[#303044] text-[12px] font-mono tabular-nums text-[#191B30] dark:text-[#F5F5FA]">
                      {meta}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. Keunggulan Platform */}
        <section className="mx-auto max-w-[1200px] px-4 sm:px-6 py-16 sm:py-20">
          <div className="max-w-2xl mb-10">
            <p className="text-[13px] font-semibold text-[#5145B8] dark:text-[#A99CFF] mb-2">
              Keunggulan Platform
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#191B30] dark:text-[#F5F5FA]">
              Fokus pada alat belajar yang benar-benar membantu
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {KEY_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-[16px] border border-[#E5E5EE] dark:border-[#303044] bg-[#FFFFFF] dark:bg-[#191927] p-6 space-y-3"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#EEEBFF] dark:bg-[#212134] text-[#5145B8] dark:text-[#A99CFF]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-heading text-[17px] font-semibold text-[#191B30] dark:text-[#F5F5FA]">
                    {feat.title}
                  </h3>
                  <p className="text-[14px] leading-[1.65] text-[#606176] dark:text-[#B5B5CA]">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 8. FAQ */}
        <section
          id="faq"
          className="border-t border-[#E5E5EE] dark:border-[#303044] bg-[#FFFFFF] dark:bg-[#191927] py-16 sm:py-20 scroll-mt-[72px]"
        >
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="text-center mb-10">
              <p className="text-[13px] font-semibold text-[#5145B8] dark:text-[#A99CFF] mb-2">
                Pertanyaan Umum
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#191B30] dark:text-[#F5F5FA]">
                Hal yang sering ditanyakan
              </h2>
            </div>

            <div className="divide-y divide-[#E5E5EE] dark:divide-[#303044] rounded-[16px] border border-[#E5E5EE] dark:border-[#303044] bg-[#F8F8FB] dark:bg-[#10101A]/50">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="px-6 py-4">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 py-1.5 text-left text-[15px] font-semibold text-[#191B30] dark:text-[#F5F5FA]"
                    >
                      <span>{item.q}</span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-[#606176] dark:text-[#B5B5CA] shrink-0" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[#606176] dark:text-[#B5B5CA] shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="pt-2 pb-2 text-[14px] leading-[1.65] text-[#606176] dark:text-[#B5B5CA]">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* 9. Footer */}
      <footer className="border-t border-[#E5E5EE] dark:border-[#303044] bg-[#FFFFFF] dark:bg-[#10101A]">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2">
            <BrandLogo size="md" className="mb-4" />
            <p className="text-[14px] text-[#606176] dark:text-[#B5B5CA] max-w-md leading-[1.65] mb-5">
              Platform belajar mandiri CPNS, latihan soal SKD, dan simulasi CAT berbasis evaluasi data nyata. LulusAja bukan situs resmi pemerintah.
            </p>
            <button
              type="button"
              onClick={onToggleDark}
              className="inline-flex items-center gap-2 rounded-[10px] border border-[#E5E5EE] dark:border-[#303044] bg-[#F8F8FB] dark:bg-[#191927] hover:border-[#8073E5] dark:hover:border-[#A99CFF] px-3.5 py-2 text-[13px] font-medium text-[#191B30] dark:text-[#F5F5FA] transition-colors"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span>{darkMode ? 'Mode Terang' : 'Mode Gelap'}</span>
            </button>
          </div>

          <div>
            <h4 className="font-heading text-[14px] font-semibold text-[#191B30] dark:text-[#F5F5FA] mb-3.5">
              Navigasi
            </h4>
            <ul className="space-y-2.5 text-[14px] text-[#606176] dark:text-[#B5B5CA]">
              <li><a href="#beranda" className="hover:text-[#191B30] dark:hover:text-[#F5F5FA] transition-colors">Beranda</a></li>
              <li><a href="#harga" className="hover:text-[#191B30] dark:hover:text-[#F5F5FA] transition-colors">Premium &amp; Harga</a></li>
              <li><a href="#materi" className="hover:text-[#191B30] dark:hover:text-[#F5F5FA] transition-colors">Materi SKD</a></li>
              <li><a href="#simulasi" className="hover:text-[#191B30] dark:hover:text-[#F5F5FA] transition-colors">Simulasi CAT</a></li>
              <li><a href="#faq" className="hover:text-[#191B30] dark:hover:text-[#F5F5FA] transition-colors">FAQ</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-[14px] font-semibold text-[#191B30] dark:text-[#F5F5FA] mb-3.5">
              Bantuan
            </h4>
            <ul className="space-y-2.5 text-[14px] text-[#606176] dark:text-[#B5B5CA]">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0" />
                <span>dukungan@lulusaja.id</span>
              </li>
              <li className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 shrink-0" />
                <span>Senin–Sabtu, 08.00–17.00 WIB</span>
              </li>
              <li className="flex items-center gap-2 pt-1 text-[13px]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#15805D] dark:text-[#34D399]" />
                <span>Platform Edukasi Independen</span>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[#E5E5EE] dark:border-[#303044] py-5 px-4 text-center text-[13px] text-[#606176] dark:text-[#B5B5CA]">
          © 2026 LulusAja. Platform edukasi mandiri persiapan seleksi ASN.
        </div>
      </footer>
    </div>
  );
}
