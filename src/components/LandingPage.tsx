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
  ExternalLink,
  Landmark,
  Layers,
  LineChart,
  Mail,
  Menu,
  MessageSquare,
  Moon,
  ShieldCheck,
  Sun,
  Timer,
  X,
  XCircle,
} from 'lucide-react';
import { DEFAULT_CATEGORIES } from '../data/questionBank';
import { OFFICIAL_PORTAL_SOURCES } from '../data/regulations';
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
  onSelectPlan?: (planId: 'PREMIUM') => void;
}

const FAQS = [
  {
    q: 'Apakah LulusAja merupakan situs resmi pemerintah?',
    a: 'Tidak. LulusAja adalah platform edukasi independen yang dirancang untuk membantu persiapan belajar dan latihan simulasi CAT secara terstruktur. Untuk pendaftaran, jadwal pembukaan CPNS, dan informasi resmi pemerintah, pastikan selalu mengecek portal resmi berakhiran .go.id seperti SSCASN BKN (sscasn.bkn.go.id), BKN RI (bkn.go.id), dan KemenPAN-RB (menpan.go.id).',
  },
  {
    q: 'Bagaimana ketentuan batas 10 soal gratis per hari?',
    a: 'Pengguna paket Gratis dapat mengerjakan hingga 10 soal unik per hari (gabungan TWK, TIU, TKP, latihan soal, tryout, dan simulasi gratis). Kuota direset otomatis setiap pukul 00.00 WIB. Membuka ulang soal yang sudah dikerjakan, berpindah nomor, atau melihat pembahasan tidak memotong kuota lagi.',
  },
  {
    q: 'Apa yang didapat jika upgrade ke LulusAja Premium (Rp49.000)?',
    a: 'Dengan LulusAja Premium (Rp49.000/bulan), kamu mendapatkan latihan soal harian tanpa batas, akses penuh seluruh bank soal dan Simulasi CAT 110 soal, pembahasan terstruktur per opsi, Buku Kesalahan, Mode Review Kilat, serta analisis kemampuan dan pace waktu mendalam.',
  },
  {
    q: 'Mengapa referensi penilaian memakai format SKD 2024?',
    a: 'Konfigurasi historis SKD 2024 (TWK 30 soal, TIU 35 soal, TKP 45 soal, durasi 100 menit) digunakan sebagai acuan latihan awal. Komposisi soal, bobot nilai, dan ambang batas selalu dirujuk ke dokumen resmi JDIH KemenPAN-RB.',
  },
  {
    q: 'Apakah progres latihan tersimpan jika halaman di-refresh?',
    a: 'Ya. Jawaban latihan, riwayat soal yang pernah dikerjakan, pilihan simulasi CAT, penanda ragu-ragu, dan sisa waktu tersinkronisasi sehingga progres tidak hilang saat halaman dimuat ulang.',
  },
  {
    q: 'Apakah memenuhi ambang batas simulasi menjamin kelulusan CPNS?',
    a: 'Tidak. Ambang batas pada simulasi berfungsi sebagai tolok ukur evaluasi diri. Kelulusan seleksi CPNS resmi bergantung pada hasil ujian resmi di portal CAT BKN, peringkat formasi, dan ketentuan instansi penyelenggara.',
  },
];

const KEY_FEATURES = [
  {
    icon: Clock,
    title: 'Simulasi CAT & Timer Server',
    desc: 'Timer disinkronkan langsung dengan waktu server agar sisa waktu tetap akurat meski halaman dimuat ulang, lengkap dengan tombol ganti & hapus jawaban.',
  },
  {
    icon: Layers,
    title: 'Simpan Otomatis Anti-Hilang',
    desc: 'Setiap jawaban latihan, soal salah, dan penanda ragu-ragu tersimpan aman sehingga progres tidak hilang saat berpindah halaman atau refresh.',
  },
  {
    icon: LineChart,
    title: 'Analisis Kemampuan & Pace Waktu',
    desc: 'Pantau perkembangan TWK, TIU, TKP serta kecepatan rata-rata menjawab (target 54 detik/soal) berdasarkan hasil latihan nyata.',
  },
  {
    icon: BookOpen,
    title: 'Materi & Pembahasan Terstruktur',
    desc: 'Rangkuman konsep inti beserta alasan mengapa opsi salah kurang tepat dan trik cepat mengerjakannya.',
  },
  {
    icon: Brain,
    title: 'Intelligence Test 80 Soal',
    desc: 'Asesmen kognitif lintas lima domain: penalaran logis, numerik, verbal, visual, dan memori kerja.',
  },
  {
    icon: Landmark,
    title: 'Direktori Link Resmi Pemerintah',
    desc: 'Tautan terverifikasi (.go.id) ke SSCASN, Daftar Formasi, Pengumuman Jadwal BKN, KemenPAN-RB, CAT BKN, Sertifikat SKD, dan Helpdesk.',
  },
];

const NAV_LINKS = [
  { href: '#beranda', label: 'Beranda' },
  { href: '#harga', label: 'Premium', isPremium: true },
  { href: '#simulasi', label: 'Contoh Soal' },
  { href: '#materi', label: 'Materi' },
  { href: '#portal-resmi', label: 'Info Resmi' },
  { href: '#faq', label: 'FAQ' },
];

function getPlanDurationPrice(plan: SubscriptionPlanConfig | undefined, durationDays: 30 | 90 | 365, fallback: number): number {
  if (!plan) return fallback;
  const opt = plan.options.find((o) => o.durationDays === durationDays && o.active);
  if (!opt) return fallback;
  return opt.promoPriceIdr && opt.promoPriceIdr > 0 && opt.promoPriceIdr < opt.priceIdr
    ? opt.promoPriceIdr
    : opt.priceIdr;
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

  const freeLimit = freePlan?.dailyQuestionLimit ?? 10;
  const premiumMonthly = getPlanDurationPrice(premiumPlan, 30, 49000);
  const premium90 = getPlanDurationPrice(premiumPlan, 90, 119000);
  const premium365 = getPlanDurationPrice(premiumPlan, 365, 349000);

  const previewOptions = [
    { key: 'A', text: '40' },
    { key: 'B', text: '50' },
    { key: 'C', text: '60' },
    { key: 'D', text: '70' },
    { key: 'E', text: '80' },
  ];

  const handlePlanClick = () => {
    if (onSelectPlan) {
      onSelectPlan('PREMIUM');
    } else {
      onOpenAuth();
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC] transition-colors">
      {/* 1. Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF]/95 dark:bg-[#0B1120]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 sm:gap-6 px-4 sm:px-6 h-[72px]">
          <a
            href="#beranda"
            className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-lg"
          >
            <BrandLogo size="md" />
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden lg:flex items-center gap-7 text-[14px] font-medium text-[#475569] dark:text-[#94A3B8]"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  link.isPremium
                    ? 'font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:text-[#115E59] dark:hover:text-[#5EEAD4]'
                    : 'hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                }`}
              >
                {link.isPremium && <Crown className="h-3.5 w-3.5 text-[#D97706] dark:text-[#FBBF24]" />}
                <span>{link.label}</span>
              </a>
            ))}
          </nav>

          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              title={darkMode ? 'Mode Terang' : 'Mode Gelap'}
              className="rounded-[10px] border border-[#E2E8F0] dark:border-[#273244] p-2 text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors"
            >
              {darkMode ? <Sun className="h-4 w-4 text-[#FBBF24]" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-[10px] px-4 py-2 text-[14px] font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0"
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={onStartLearning}
              className="rounded-[10px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#0D9488] px-4 py-2 text-[14px] font-semibold text-white dark:text-[#042F2E] transition-colors whitespace-nowrap shrink-0"
            >
              Mulai Gratis
            </button>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="sm:hidden rounded-[10px] border border-[#E2E8F0] dark:border-[#273244] p-2 text-[#475569] dark:text-[#94A3B8]"
            >
              {darkMode ? <Sun className="h-4 w-4 text-[#FBBF24]" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-[10px] p-2 text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] transition-colors"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] px-4 py-4 space-y-3">
            <nav className="flex flex-col space-y-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-[14px] font-medium ${
                    link.isPremium
                      ? 'text-[#0F766E] dark:text-[#2DD4BF] bg-[#F0FDFA] dark:bg-[#0F766E]/20'
                      : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  {link.isPremium && <Crown className="h-4 w-4 text-[#D97706] dark:text-[#FBBF24]" />}
                  <span>{link.label}</span>
                </a>
              ))}
            </nav>
            <div className="flex items-center gap-2.5 pt-2 border-t border-[#E2E8F0] dark:border-[#273244] sm:hidden">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth();
                }}
                className="flex-1 rounded-[10px] border border-[#E2E8F0] dark:border-[#273244] py-2.5 text-[14px] font-medium text-[#0F172A] dark:text-[#F8FAFC]"
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onStartLearning();
                }}
                className="flex-1 rounded-[10px] bg-[#0F766E] hover:bg-[#115E59] py-2.5 text-[14px] font-semibold text-white"
              >
                Mulai Gratis
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="beranda">
        {/* 2. Hero Editorial 12-Col Layout */}
        <section className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-10 pb-14 sm:pt-16 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 text-center lg:text-left">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#99F6E4] dark:border-[#0F766E]/50 bg-[#F0FDFA] dark:bg-[#0F766E]/20 px-3.5 py-1 text-[12px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] mb-5">
                <ShieldCheck className="h-3.5 w-3.5" />
                540+ Bank Soal Terverifikasi SKD CPNS 2026–2027
              </p>

              <h1 className="font-heading text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.12] font-extrabold tracking-[-0.03em] text-[#0F172A] dark:text-[#F8FAFC] mb-5">
                Belajar Lebih Terarah.
                <br />
                Selangkah Lebih Dekat{' '}
                <span className="text-[#0F766E] dark:text-[#2DD4BF]">Menuju ASN.</span>
              </h1>

              <p className="mx-auto lg:mx-0 max-w-xl text-[15px] sm:text-[17px] leading-[1.68] text-[#475569] dark:text-[#94A3B8] mb-7">
                Persiapkan dirimu menghadapi seleksi SKD melalui 540+ soal terverifikasi berpola FR 2024 &amp; kisi-kisi 2026–2027 (TWK, TIU, TKP), simulasi CAT berwaktu, serta analisis performa nyata.
              </p>

              <div className="flex flex-col sm:flex-row items-center lg:items-start justify-center lg:justify-start gap-3 mb-7">
                <button
                  type="button"
                  onClick={onStartLearning}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#0D9488] px-6 py-3.5 text-[15px] font-semibold text-white dark:text-[#042F2E] shadow-[0_8px_20px_rgba(15,118,110,0.22)] transition-all whitespace-nowrap"
                >
                  Mulai Belajar Gratis
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#harga"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] hover:border-[#0F766E] dark:hover:border-[#2DD4BF] px-6 py-3.5 text-[15px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] transition-colors whitespace-nowrap"
                >
                  <Crown className="h-4 w-4 text-[#D97706] dark:text-[#FBBF24]" />
                  <span>Paket Premium {formatRupiah(premiumMonthly)}</span>
                </a>
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 text-[13px] font-medium text-[#475569] dark:text-[#94A3B8]">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-[#059669] dark:text-[#34D399]" />
                  Gratis {freeLimit} soal/hari (reset 00.00 WIB)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-[#059669] dark:text-[#34D399]" />
                  Rotasi soal baru tiap sesi + anti-reset
                </span>
                <button
                  type="button"
                  onClick={onTryCat}
                  className="inline-flex items-center gap-1 font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline"
                >
                  Coba Simulasi CAT
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Right Showcase Card: SKD Readiness & Threshold Reference */}
            <div className="lg:col-span-5">
              <div className="rounded-[20px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] shadow-[0_14px_40px_rgba(15,23,42,0.06)] overflow-hidden">
                <div className="bg-[#0F172A] dark:bg-[#090F1C] px-6 py-4 flex items-center justify-between border-b border-[#1E293B]">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#2DD4BF]">
                      Standar Simulasi CAT SKD
                    </p>
                    <p className="text-[14px] font-semibold text-white mt-0.5">
                      110 Soal Terukur · Bank 540+ Soal
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E293B] px-3 py-1.5 font-mono text-[13px] font-semibold tabular-nums text-[#FBBF24]">
                    <Timer className="h-3.5 w-3.5" />
                    <span>100:00</span>
                  </div>
                </div>

                <div className="p-6 space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        TWK · Wawasan Kebangsaan
                      </span>
                      <span className="font-mono text-[12px] font-semibold tabular-nums text-[#475569] dark:text-[#94A3B8]">
                        30 Soal · PG <strong className="text-[#0F766E] dark:text-[#2DD4BF]">65</strong>/150
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden">
                      <div className="h-full w-[72%] rounded-full bg-[#0F766E] dark:bg-[#14B8A6]" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        TIU · Intelegensia Umum
                      </span>
                      <span className="font-mono text-[12px] font-semibold tabular-nums text-[#475569] dark:text-[#94A3B8]">
                        35 Soal · PG <strong className="text-[#059669] dark:text-[#34D399]">80</strong>/175
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden">
                      <div className="h-full w-[78%] rounded-full bg-[#059669] dark:bg-[#34D399]" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        TKP · Karakteristik Pribadi
                      </span>
                      <span className="font-mono text-[12px] font-semibold tabular-nums text-[#475569] dark:text-[#94A3B8]">
                        45 Soal · PG <strong className="text-[#B45309] dark:text-[#FBBF24]">166</strong>/225
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden">
                      <div className="h-full w-[82%] rounded-full bg-[#D97706] dark:bg-[#F59E0B]" />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#273244] flex items-center justify-between gap-3">
                    <span className="text-[12px] text-[#475569] dark:text-[#94A3B8]">
                      Ingin uji alur pembahasan?
                    </span>
                    <a
                      href="#simulasi"
                      className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap"
                    >
                      Coba Contoh Soal
                      <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Paket Belajar — Clean 2-Card Architecture (Gratis vs Premium Rp49.000) */}
        <section
          id="harga"
          className="border-y border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827]/70 py-16 sm:py-20 scroll-mt-[72px]"
        >
          <div className="mx-auto max-w-[1040px] px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center mb-12">
              <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#0F766E] dark:text-[#2DD4BF] mb-2.5">
                Paket Belajar LulusAja
              </p>
              <h2 className="font-heading text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0F172A] dark:text-[#F8FAFC] mb-3.5">
                Satu Paket Premium Lengkap, Tanpa Rumit
              </h2>
              <p className="text-[15px] leading-[1.65] text-[#475569] dark:text-[#94A3B8]">
                Mulai gratis setiap hari atau aktifkan <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Premium {formatRupiah(premiumMonthly)}/bulan</strong> untuk membuka seluruh bank soal, simulasi CAT 110 soal, pembahasan mendalam, dan analitik performa.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 items-stretch">
              {/* GRATIS */}
              <div className="order-2 md:order-1 flex flex-col justify-between rounded-[20px] border border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120] p-7 sm:p-8">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="font-heading text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {freePlan?.name || 'Gratis'}
                    </h3>
                    <span className="rounded-full border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] px-3 py-1 text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                      Akses Harian
                    </span>
                  </div>
                  <p className="text-[14px] text-[#475569] dark:text-[#94A3B8] mb-5">
                    {freePlan?.tagline || 'Mulai belajar SKD dari nol tanpa biaya'}
                  </p>

                  <div className="pb-6 mb-6 border-b border-[#E2E8F0] dark:border-[#273244]">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-heading text-4xl font-extrabold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                        Rp0
                      </span>
                      <span className="text-[14px] text-[#475569] dark:text-[#94A3B8]">/ selamanya</span>
                    </div>
                    <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8] mt-1.5">
                      Reset kuota otomatis pukul 00.00 WIB setiap hari
                    </p>
                  </div>

                  <ul className="space-y-3 text-[14px] text-[#334155] dark:text-[#CBD5E1]">
                    {(freePlan?.benefits || [
                      `Maksimal ${freeLimit} soal latihan per hari`,
                      'Akses materi dasar TWK, TIU, dan TKP',
                      'Simulasi CAT kilat harian (maks 10 soal)',
                      'Pembahasan dasar & riwayat pengerjaan',
                      'Statistik belajar dasar',
                    ]).map((benefit) => (
                      <li key={benefit} className="flex items-start gap-2.5">
                        <CheckCircle2 className="h-4.5 w-4.5 text-[#059669] dark:text-[#34D399] shrink-0 mt-0.5" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={onStartLearning}
                  className="mt-8 w-full rounded-[12px] border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] hover:border-[#0F766E] dark:hover:border-[#2DD4BF] px-5 py-3.5 text-[14px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] transition-colors"
                >
                  Mulai Belajar Gratis
                </button>
              </div>

              {/* PREMIUM — Highlighted Authoritative Deep Slate Card */}
              <div className="order-1 md:order-2 flex flex-col justify-between rounded-[20px] border-2 border-[#0F766E] dark:border-[#14B8A6] bg-[#0F172A] dark:bg-[#111E2D] text-white p-7 sm:p-8 shadow-[0_20px_50px_rgba(15,23,42,0.16)]">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="font-heading text-xl font-bold text-white flex items-center gap-2">
                      <Crown className="h-5 w-5 text-[#FBBF24]" />
                      <span>{premiumPlan?.name || 'Premium'}</span>
                    </h3>
                    <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#92400E]">
                      {premiumPlan?.badgeText || 'REKOMENDASI'}
                    </span>
                  </div>
                  <p className="text-[14px] text-slate-300 mb-5">
                    {premiumPlan?.tagline || 'Paket lengkap latihan tanpa batas & simulasi CAT 110 soal'}
                  </p>

                  <div className="pb-6 mb-6 border-b border-slate-700/80">
                    <div className="flex items-baseline gap-2">
                      <span className="font-heading text-4xl sm:text-5xl font-extrabold tabular-nums text-white">
                        {formatRupiah(premiumMonthly)}
                      </span>
                      <span className="text-[14px] text-slate-300">/ bulan (30 hari)</span>
                    </div>
                    <p className="text-[12px] font-medium text-[#2DD4BF] mt-2 tabular-nums">
                      Opsi hemat: 90 hari {formatRupiah(premium90)} · 365 hari {formatRupiah(premium365)}
                    </p>
                  </div>

                  <ul className="space-y-3 text-[14px] text-slate-100">
                    {(premiumPlan?.benefits || [
                      'Latihan soal harian tanpa batas',
                      'Akses seluruh bank soal Premium TWK, TIU, TKP',
                      'Simulasi CAT lengkap 110 soal + timer server',
                      'Tryout Nasional & pembahasan mendalam',
                      'Analisis kemampuan & pace waktu per submateri',
                      'Buku Kesalahan, Review Kilat & rekomendasi belajar',
                    ]).map((benefit) => (
                      <li key={benefit} className="flex items-start gap-2.5">
                        <CheckCircle2 className="h-4.5 w-4.5 text-[#2DD4BF] shrink-0 mt-0.5" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={handlePlanClick}
                  className="mt-8 w-full inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#14B8A6] hover:bg-[#0D9488] px-5 py-3.5 text-[15px] font-bold text-[#042F2E] transition-colors"
                >
                  <span>Aktifkan Premium — {formatRupiah(premiumMonthly)}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Demo Soal Interaktif — Refreshed Teal & Oceanic Slate Styling */}
        <section
          id="simulasi"
          className="mx-auto max-w-[1200px] px-4 sm:px-6 py-16 sm:py-20 scroll-mt-[72px]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5 lg:pt-2">
              <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#0F766E] dark:text-[#2DD4BF] mb-2.5">
                Demo Soal Interaktif
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0F172A] dark:text-[#F8FAFC] mb-4">
                Rasakan alur belajar yang langsung menjelaskan inti konsep
              </h2>
              <p className="text-[15px] leading-[1.68] text-[#475569] dark:text-[#94A3B8] mb-6">
                Bukan sekadar benar atau salah. Setiap soal menampilkan konsep dasar, alasan mengapa opsi pilihanmu belum tepat, serta langkah hitung cepat untuk menghemat waktu ujian.
              </p>
              <div className="space-y-3 text-[14px] text-[#475569] dark:text-[#94A3B8] border-t border-[#E2E8F0] dark:border-[#273244] pt-5 mb-7">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-0.5" />
                  <span>Umpan balik instan pada setiap opsi jawaban</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-0.5" />
                  <span>Penjelasan singkat mudah dipahami pemula</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-0.5" />
                  <span>Trik efisiensi waktu untuk simulasi CAT</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onTryCat}
                className="inline-flex items-center gap-2 rounded-[10px] border border-[#0F766E] dark:border-[#2DD4BF] px-4 py-2.5 text-[14px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:bg-[#F0FDFA] dark:hover:bg-[#0F766E]/20 transition-colors"
              >
                <span>Buka Simulasi CAT Langsung</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="lg:col-span-7 rounded-[20px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] shadow-[0_8px_30px_rgba(15,23,42,0.05)] overflow-hidden">
              <div className="bg-[#0F766E] dark:bg-[#134E4A] px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-white">
                <span className="font-semibold">
                  TIU · Persentase · Tingkat Pemula
                </span>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-[#CCFBF1]">
                  Klik salah satu opsi
                </span>
              </div>

              <div className="p-6 sm:p-8">
                <h3 className="font-heading text-lg sm:text-xl font-semibold text-[#0F172A] dark:text-[#F8FAFC] mb-3">
                  Berapakah 25% dari 240?
                </h3>
                <MathFormula latex="25\% \times 240 = \;?" className="mb-6" />

                <div className="space-y-2.5 mb-5">
                  {previewOptions.map((opt) => {
                    const isSelected = previewSelected === opt.key;
                    const isCorrect = opt.key === 'C';
                    let style =
                      'border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120]/50 hover:border-[#0F766E] dark:hover:border-[#2DD4BF] hover:bg-[#F0FDFA] dark:hover:bg-[#0F766E]/15 text-[#0F172A] dark:text-[#F8FAFC]';
                    if (previewSelected) {
                      if (isCorrect) {
                        style =
                          'border-[#059669] bg-[#ECFDF5] dark:bg-[#059669]/20 text-[#065F46] dark:text-[#6EE7B7]';
                      } else if (isSelected && !isCorrect) {
                        style =
                          'border-[#DC2626] bg-[#FEF2F2] dark:bg-[#DC2626]/20 text-[#991B1B] dark:text-[#FCA5A5]';
                      } else {
                        style =
                          'border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120]/40 text-[#64748B] dark:text-[#94A3B8]';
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
                          <CheckCircle2 className="h-4.5 w-4.5 text-[#059669] dark:text-[#34D399] shrink-0" />
                        )}
                        {previewSelected && isSelected && !isCorrect && (
                          <XCircle className="h-4.5 w-4.5 text-[#DC2626] dark:text-[#F87171] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {previewSelected && (
                  <div className="rounded-[12px] border border-[#99F6E4] dark:border-[#0F766E]/50 bg-[#F0FDFA] dark:bg-[#0F766E]/15 p-4 sm:p-5 text-[14px] space-y-2">
                    {previewSelected === 'C' ? (
                      <p className="font-semibold text-[#059669] dark:text-[#34D399]">
                        Jawaban kamu benar.
                      </p>
                    ) : (
                      <p className="font-semibold text-[#DC2626] dark:text-[#F87171]">
                        Jawaban belum tepat. Pilihan yang benar adalah C. 60.
                      </p>
                    )}
                    <p className="text-[#0F172A] dark:text-[#F8FAFC] leading-relaxed">
                      25% = 25/100 = 1/4, sehingga 240 ÷ 4 = 60.
                      {previewSelected === 'B' && ' Nilai 50 merupakan 25% dari 200, bukan dari 240.'}
                    </p>
                    <p className="text-[13px] text-[#475569] dark:text-[#94A3B8]">
                      Trik cepat: Setiap bertemu 25%, langsung bagi bilangan utama dengan 4 (24 ÷ 4 = 6, lalu tambahkan nol menjadi 60).
                    </p>
                    <button
                      type="button"
                      onClick={() => setPreviewSelected(null)}
                      className="text-[13px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline pt-1"
                    >
                      Coba pilih jawaban lain
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 5. Kategori TWK, TIU, TKP */}
        <section
          id="materi"
          className="border-y border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827]/70 py-16 sm:py-20 scroll-mt-[72px]"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div className="max-w-2xl">
                <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#0F766E] dark:text-[#2DD4BF] mb-2">
                  Cakupan Materi SKD
                </p>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0F172A] dark:text-[#F8FAFC]">
                  Tiga kategori utama yang disusun sistematis
                </h2>
              </div>
              <p className="text-[14px] text-[#475569] dark:text-[#94A3B8] max-w-sm">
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
                const accentClass =
                  cat.id === 'TWK'
                    ? 'text-[#0F766E] dark:text-[#2DD4BF]'
                    : cat.id === 'TIU'
                      ? 'text-[#059669] dark:text-[#34D399]'
                      : 'text-[#B45309] dark:text-[#FBBF24]';
                return (
                  <div
                    key={cat.id}
                    className="flex flex-col justify-between rounded-[16px] border border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120] p-6 sm:p-7"
                  >
                    <div>
                      <p className={`text-[13px] font-mono tabular-nums font-bold mb-3 ${accentClass}`}>
                        0{idx + 1} · {cat.id}
                      </p>
                      <h3 className="font-heading text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-2.5">
                        {cat.name}
                      </h3>
                      <p className="text-[14px] leading-[1.6] text-[#475569] dark:text-[#94A3B8] mb-5">
                        {cat.shortDesc}
                      </p>
                      <p className="text-[13px] leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                        {cat.subcategories.slice(0, 6).join(' · ')}
                      </p>
                    </div>
                    <p className="mt-6 pt-4 border-t border-[#E2E8F0] dark:border-[#273244] text-[12px] font-mono tabular-nums font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                      {meta}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. Keunggulan Platform */}
        <section className="mx-auto max-w-[1200px] px-4 sm:px-6 py-16 sm:py-20">
          <div className="max-w-2xl mb-10">
            <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#0F766E] dark:text-[#2DD4BF] mb-2">
              Keunggulan Platform
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0F172A] dark:text-[#F8FAFC]">
              Fokus pada alat belajar yang benar-benar membantu
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {KEY_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-[16px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6 space-y-3"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#F0FDFA] dark:bg-[#0F766E]/25 text-[#0F766E] dark:text-[#2DD4BF]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-heading text-[17px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {feat.title}
                  </h3>
                  <p className="text-[14px] leading-[1.65] text-[#475569] dark:text-[#94A3B8]">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6B. Direktori Link Resmi Pemerintah */}
        <section
          id="portal-resmi"
          className="border-t border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120] py-14 sm:py-18 scroll-mt-[72px]"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div className="max-w-2xl">
                <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#0F766E] dark:text-[#2DD4BF] mb-2">
                  Verifikasi Langsung Pemerintah (.go.id)
                </p>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0F172A] dark:text-[#F8FAFC]">
                  Cek Pendaftaran, Formasi &amp; Kapan CPNS Dibuka Secara Akurat
                </h2>
                <p className="text-[14px] leading-[1.65] text-[#475569] dark:text-[#94A3B8] mt-2">
                  Jangan mengandalkan kabar berantai. Gunakan tautan portal resmi instansi pemerintah Republik Indonesia berikut untuk mengecek jadwal pembukaan seleksi, lowongan formasi, aturan nilai ambang batas, hingga sertifikat SKD Anda.
                </p>
              </div>
              <button
                type="button"
                onClick={onStartLearning}
                className="self-start md:self-end inline-flex items-center gap-1.5 rounded-[10px] border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] hover:border-[#0F766E] px-4 py-2 text-[13px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap transition-colors"
              >
                <Landmark className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" />
                <span>Lihat Seluruh Link Resmi di Aplikasi</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {OFFICIAL_PORTAL_SOURCES.slice(0, 8).map((portal) => (
                <a
                  key={portal.id}
                  href={portal.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group rounded-[16px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] hover:border-[#0F766E] dark:hover:border-[#2DD4BF] p-5 flex flex-col justify-between gap-3 transition-colors"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-[#F0FDFA] dark:bg-[#0F766E]/25 px-2 py-0.5 text-[10px] font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                        {portal.category}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 text-[#64748B] group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] shrink-0" />
                    </div>
                    <h3 className="font-heading text-[15px] font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                      {portal.name}
                    </h3>
                    <p className="text-[12px] leading-[1.6] text-[#475569] dark:text-[#94A3B8]">
                      {portal.checkFor}
                    </p>
                  </div>
                  <p className="text-[11px] font-mono text-[#0F766E] dark:text-[#2DD4BF] truncate">
                    {portal.url.replace(/^https:\/\//, '')}
                  </p>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* 7. FAQ */}
        <section
          id="faq"
          className="border-t border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827]/70 py-16 sm:py-20 scroll-mt-[72px]"
        >
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="text-center mb-10">
              <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#0F766E] dark:text-[#2DD4BF] mb-2">
                Pertanyaan Umum
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0F172A] dark:text-[#F8FAFC]">
                Hal yang sering ditanyakan
              </h2>
            </div>

            <div className="divide-y divide-[#E2E8F0] dark:divide-[#273244] rounded-[16px] border border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120]">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="px-6 py-4">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 py-1.5 text-left text-[15px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
                    >
                      <span>{item.q}</span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[#64748B] dark:text-[#94A3B8] shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="pt-2 pb-2 text-[14px] leading-[1.68] text-[#475569] dark:text-[#94A3B8]">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 8. Bottom Conversion Banner — Oceanic Pine-Teal & Midnight Slate */}
        <section className="mx-auto max-w-[1200px] px-4 sm:px-6 py-14 sm:py-16">
          <div className="rounded-[24px] bg-[#0F172A] dark:bg-[#111E2D] border border-[#0F766E]/40 px-6 py-10 sm:px-12 sm:py-14 text-center">
            <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#2DD4BF] mb-3">
              Siap Latihan Terukur Hari Ini?
            </p>
            <h2 className="font-heading text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-white max-w-2xl mx-auto mb-4">
              Bangun Konsistensi Menuju Skor Ambang Batas SKD
            </h2>
            <p className="text-[15px] text-slate-300 max-w-xl mx-auto mb-8 leading-relaxed">
              Mulai gratis dengan {freeLimit} soal setiap hari atau buka seluruh bank soal, simulasi CAT 110 soal, pembahasan mendalam, dan analitik performa dengan paket Premium {formatRupiah(premiumMonthly)}/bulan.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={onStartLearning}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#14B8A6] hover:bg-[#0D9488] px-6 py-3.5 text-[15px] font-bold text-[#042F2E] transition-colors"
              >
                <span>Mulai Gratis Sekarang</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handlePlanClick}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[12px] border border-slate-600 hover:border-[#2DD4BF] px-6 py-3.5 text-[15px] font-semibold text-white transition-colors"
              >
                <Crown className="h-4 w-4 text-[#FBBF24]" />
                <span>Upgrade Premium {formatRupiah(premiumMonthly)}</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* 9. Footer — Clean Deep Oceanic Slate */}
      <footer className="border-t border-[#1E293B] bg-[#0B1120] text-[#CBD5E1]">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-1">
            <BrandLogo size="md" inverted className="mb-4" />
            <p className="text-[13px] text-[#94A3B8] leading-[1.68] mb-5">
              Platform belajar mandiri CPNS, latihan soal SKD, dan simulasi CAT berbasis evaluasi data nyata. LulusAja bukan situs resmi pemerintah.
            </p>
            <button
              type="button"
              onClick={onToggleDark}
              className="inline-flex items-center gap-2 rounded-[10px] border border-[#273244] bg-[#111827] hover:border-[#2DD4BF] px-3.5 py-2 text-[13px] font-medium text-[#F8FAFC] transition-colors"
            >
              {darkMode ? <Sun className="h-4 w-4 text-[#FBBF24]" /> : <Moon className="h-4 w-4 text-[#2DD4BF]" />}
              <span>{darkMode ? 'Mode Terang' : 'Mode Gelap'}</span>
            </button>
          </div>

          <div>
            <h4 className="font-heading text-[14px] font-semibold text-white mb-3.5">
              Navigasi
            </h4>
            <ul className="space-y-2 text-[13px] text-[#94A3B8]">
              <li><a href="#beranda" className="hover:text-[#2DD4BF] transition-colors">Beranda</a></li>
              <li><a href="#harga" className="hover:text-[#2DD4BF] transition-colors">Premium &amp; Harga</a></li>
              <li><a href="#simulasi" className="hover:text-[#2DD4BF] transition-colors">Contoh Soal</a></li>
              <li><a href="#materi" className="hover:text-[#2DD4BF] transition-colors">Materi SKD</a></li>
              <li><a href="#portal-resmi" className="hover:text-[#2DD4BF] transition-colors">Portal Resmi Pemerintah</a></li>
              <li><a href="#faq" className="hover:text-[#2DD4BF] transition-colors">FAQ</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-[14px] font-semibold text-white mb-3.5">
              Link Resmi Pemerintah
            </h4>
            <ul className="space-y-2 text-[13px] text-[#94A3B8]">
              <li>
                <a href="https://sscasn.bkn.go.id/" target="_blank" rel="noreferrer" className="hover:text-[#2DD4BF] transition-colors inline-flex items-center gap-1">
                  SSCASN BKN (Daftar) <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>
                <a href="https://sscasn.bkn.go.id/daftar-formasi/" target="_blank" rel="noreferrer" className="hover:text-[#2DD4BF] transition-colors inline-flex items-center gap-1">
                  Cek Formasi CPNS <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>
                <a href="https://www.bkn.go.id/category/publikasi/pengumuman/" target="_blank" rel="noreferrer" className="hover:text-[#2DD4BF] transition-colors inline-flex items-center gap-1">
                  Jadwal Pembukaan (BKN) <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>
                <a href="https://www.menpan.go.id/" target="_blank" rel="noreferrer" className="hover:text-[#2DD4BF] transition-colors inline-flex items-center gap-1">
                  Kementerian PAN-RB <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>
                <a href="https://sertificat.bkn.go.id/" target="_blank" rel="noreferrer" className="hover:text-[#2DD4BF] transition-colors inline-flex items-center gap-1">
                  Sertifikat SKD CAT BKN <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>
                <a href="https://helpdesk-sscasn.bkn.go.id/" target="_blank" rel="noreferrer" className="hover:text-[#2DD4BF] transition-colors inline-flex items-center gap-1">
                  Helpdesk SSCASN <ExternalLink className="h-3 w-3" />
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-[14px] font-semibold text-white mb-3.5">
              Bantuan
            </h4>
            <ul className="space-y-2.5 text-[13px] text-[#94A3B8]">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-[#2DD4BF]" />
                <span>dukungan@lulusaja.id</span>
              </li>
              <li className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 shrink-0 text-[#2DD4BF]" />
                <span>Senin–Sabtu, 08.00–17.00 WIB</span>
              </li>
              <li className="flex items-center gap-2 pt-1 text-[13px]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#34D399]" />
                <span>Platform Edukasi Independen</span>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[#1E293B] py-5 px-4 text-center text-[13px] text-[#64748B]">
          © 2026 LulusAja. Platform edukasi mandiri persiapan seleksi ASN.
        </div>
      </footer>
    </div>
  );
}
