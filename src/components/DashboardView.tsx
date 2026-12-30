import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Crown,
  ExternalLink,
  Landmark,
  NotebookPen,
  Play,
  Timer,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  AppView,
  DailyChallengeState,
  ExamPackage,
  ExamResultSummary,
  MistakeNotebookEntry,
  OnboardingPreferences,
  PracticeAttempt,
  RoadmapStep,
  StudyInsights,
  UserProfileData,
} from '../types';
import type { ResolvedEntitlement } from '../lib/entitlements';
import {
  formatTimeUntilResetWib,
  type ActiveSessionSummaryDTO,
  type QuotaStatusDTO,
} from '../lib/quota';
import { computeMasteryStats } from '../lib/recommendations';
import { OFFICIAL_PORTAL_SOURCES } from '../data/regulations';
import { DEFAULT_2024_SKD_CONFIG } from '../lib/scoring';

interface DashboardViewProps {
  profile: UserProfileData;
  entitlement?: ResolvedEntitlement;
  quota?: QuotaStatusDTO | null;
  activeSessions?: ActiveSessionSummaryDTO[];
  attempts: PracticeAttempt[];
  results: ExamResultSummary[];
  mistakeEntries: MistakeNotebookEntry[];
  packages: ExamPackage[];
  onboarding: OnboardingPreferences;
  roadmap: RoadmapStep[];
  insights: StudyInsights;
  dailyChallenge: DailyChallengeState | null;
  todayDateKey: string;
  darkMode?: boolean;
  onNavigate: (view: AppView) => void;
  onStartPackage: (pkgId: string) => void;
  onResumeSession?: (session: ActiveSessionSummaryDTO) => void;
  onOpenOnboarding: () => void;
  onSkipOnboarding: () => void;
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 19) return 'Selamat sore';
  return 'Selamat malam';
}

function formatDurationMinutes(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  const m = Math.max(1, Math.round(seconds / 60));
  if (m >= 60) {
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem > 0 ? `${h} jam ${rem} mnt` : `${h} jam`;
  }
  return `${m} mnt`;
}

function formatClockSeconds(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export function DashboardView({
  profile,
  entitlement,
  quota,
  activeSessions = [],
  attempts,
  results,
  mistakeEntries,
  onboarding,
  insights,
  darkMode = false,
  onNavigate,
  onResumeSession,
  onOpenOnboarding,
}: DashboardViewProps) {
  // Live ticking countdown for timed active session card (server-derived endsAtMs)
  const [nowMs, setNowMs] = useState(() => Date.now());
  const hasTimedSession = activeSessions.some((s) => s.isTimed && s.endsAtMs);

  useEffect(() => {
    if (!hasTimedSession) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hasTimedSession]);

  // Real statistics computed strictly from saved records
  const totalPracticeAnswered = attempts.length;
  const totalExamAnswered = results.reduce(
    (acc, r) => acc + Math.max(0, r.totalQuestions - r.unansweredTotal),
    0
  );
  const totalAnswered = totalPracticeAnswered + totalExamAnswered;

  const correctPractice = attempts.filter((a) => a.isCorrect).length;
  const accuracyPercent =
    totalPracticeAnswered > 0 ? Math.round((correctPractice / totalPracticeAnswered) * 100) : null;

  const averageTryoutScore =
    results.length > 0
      ? Math.round((results.reduce((acc, r) => acc + r.totalScore, 0) / results.length) * 10) / 10
      : null;

  const mastery = useMemo(() => computeMasteryStats(attempts, results), [attempts, results]);
  const dueMistakesCount = mistakeEntries.filter((e) => e.isDueToday).length;

  const sortedResultsAsc = useMemo(
    () =>
      [...results].sort(
        (a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime()
      ),
    [results]
  );

  const latestResult =
    sortedResultsAsc.length > 0 ? sortedResultsAsc[sortedResultsAsc.length - 1] : null;

  const skdChartData = useMemo(
    () =>
      (['TWK', 'TIU', 'TKP'] as const).map((cat) => {
        const latestCat = latestResult?.categories[cat];
        const maxScore = latestCat?.maxScore ?? (cat === 'TWK' ? 150 : cat === 'TIU' ? 175 : 225);
        const passing =
          latestCat?.passingThreshold ?? (cat === 'TWK' ? 65 : cat === 'TIU' ? 80 : 166);
        const avgScore =
          results.length > 0
            ? Math.round(
                results.reduce((sum, r) => sum + r.categories[cat].score, 0) / results.length
              )
            : 0;
        const practiceStat = mastery.find((m) => m.category === cat);
        const percentScore =
          latestCat
            ? Math.round((latestCat.score / maxScore) * 100)
            : practiceStat && practiceStat.attempted > 0
              ? practiceStat.accuracyPercent
              : 0;
        return {
          category: cat,
          avgScore,
          passing,
          maxScore,
          percentScore,
          practiceAcc: practiceStat?.accuracyPercent ?? 0,
          practiceCount: practiceStat?.attempted ?? 0,
          hasResult: Boolean(latestCat),
        };
      }),
    [latestResult, results, mastery]
  );

  const recentActivities = useMemo(() => {
    const items: {
      id: string;
      type: 'Simulasi CAT' | 'Latihan Soal';
      title: string;
      date: string;
      scoreLabel: string;
      durationLabel: string;
      status: string;
      positive: boolean;
      targetView: AppView;
    }[] = [];

    for (const r of results.slice(0, 5)) {
      items.push({
        id: r.resultId,
        type: 'Simulasi CAT',
        title: r.packageTitle,
        date: r.completedAt,
        scoreLabel: `${r.totalScore} / ${r.maxScore}`,
        durationLabel: formatDurationMinutes(r.timeTakenSeconds),
        status: r.overallPassed ? 'Lulus Ambang' : 'Perlu Latihan',
        positive: r.overallPassed,
        targetView: 'history',
      });
    }

    for (const a of [...attempts].slice(-5).reverse()) {
      items.push({
        id: `${a.questionId}-${a.attemptedAt}`,
        type: 'Latihan Soal',
        title: `${a.category} · ${a.subcategory}`,
        date: a.attemptedAt,
        scoreLabel: `${a.earnedScore} / ${a.maxScore}`,
        durationLabel: '—',
        status: a.isCorrect ? 'Benar' : 'Perlu Review',
        positive: a.isCorrect,
        targetView: 'practice',
      });
    }

    return items
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 6);
  }, [results, attempts]);

  // Determine plan status faithfully (server quota tier + entitlement preview mode)
  const effectiveTier =
    entitlement?.isPreviewMode && entitlement.tier
      ? entitlement.tier
      : quota?.tier ?? entitlement?.tier ?? 'FREE';

  const isOwner = effectiveTier === 'OWNER_LIFETIME';
  const isPremium = effectiveTier === 'PREMIUM';
  const isFree = effectiveTier === 'FREE';

  const planBadgeLabel = isOwner
    ? 'Owner Lifetime'
    : isPremium
      ? 'Premium'
      : 'Gratis';

  const quotaLimit = quota?.limit ?? 10;
  const quotaUsed = quota?.used ?? 0;
  const quotaRemaining = quota?.remaining ?? Math.max(0, quotaLimit - quotaUsed);
  const quotaPercent = quotaLimit > 0 ? Math.min(100, Math.round((quotaRemaining / quotaLimit) * 100)) : 0;
  const resetText = quota?.resetAtIso ? formatTimeUntilResetWib(quota.resetAtIso, nowMs) : '00.00 WIB';

  const expiryIso = quota?.subscriptionExpiresAt ?? entitlement?.expiresAt ?? null;
  const expiryLabel = isOwner
    ? 'Akses penuh permanen (tanpa masa berakhir)'
    : expiryIso
      ? `Aktif hingga ${formatShortDate(expiryIso)}`
      : 'Status aktif';

  const primaryActiveSession = activeSessions[0] ?? null;
  const remainingSecForPrimary = (() => {
    if (!primaryActiveSession || !primaryActiveSession.isTimed || !primaryActiveSession.endsAtMs) {
      return null;
    }
    const clockDriftMs = primaryActiveSession.serverNowMs - nowMs;
    const approxRemaining = Math.max(
      0,
      Math.floor((primaryActiveSession.endsAtMs - (nowMs + (Math.abs(clockDriftMs) > 60000 ? 0 : 0))) / 1000)
    );
    return approxRemaining;
  })();

  const learningMenus: Array<{
    id: AppView;
    title: string;
    desc: string;
    icon: typeof BookOpen;
    meta: string;
  }> = [
    {
      id: 'materials',
      title: 'Materi Pembelajaran',
      desc: 'Ringkasan konsep inti TWK, TIU, dan TKP terstruktur.',
      icon: BookOpen,
      meta: 'Dasar hingga lanjutan',
    },
    {
      id: 'practice',
      title: 'Latihan Soal',
      desc: 'Pembahasan langsung dengan simpan otomatis anti-reset.',
      icon: CheckCircle2,
      meta: isFree ? `Sisa ${quotaRemaining}/${quotaLimit} soal hari ini` : 'Tanpa batas harian',
    },
    {
      id: 'cat',
      title: 'Simulasi CAT',
      desc: 'Ujian berwaktu dengan timer server & penanda ragu-ragu.',
      icon: Timer,
      meta: isFree ? 'Paket singkat gratis' : 'Termasuk paket 110 soal',
    },
    {
      id: 'tryouts',
      title: 'Tryout',
      desc: 'Evaluasi skor terpadu sesuai ambang batas historis SKD.',
      icon: Award,
      meta: results.length > 0 ? `${results.length} tryout selesai` : 'Siap dimulai',
    },
    {
      id: 'mistakes',
      title: 'Buku Kesalahan',
      desc: 'Ulangi soal yang sempat keliru hingga konsep terkunci.',
      icon: NotebookPen,
      meta: dueMistakesCount > 0 ? `${dueMistakesCount} soal perlu ditinjau` : 'Semua tertangani',
    },
    {
      id: 'cpns-info',
      title: 'Info & Link Resmi CPNS',
      desc: 'Cek jadwal pembukaan, formasi, SSCASN, dan aturan resmi pemerintah.',
      icon: Landmark,
      meta: `${OFFICIAL_PORTAL_SOURCES.length} portal .go.id terverifikasi`,
    },
  ];

  const hasPerformanceData = results.length > 0 || attempts.length > 0;

  return (
    <div className="space-y-6">
      {/* A. Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[#0F172A] dark:text-[#F8FAFC]">
            {getTimeGreeting()}, {profile.displayName}
          </h1>
          <p className="text-[14px] text-[#475569] dark:text-[#CBD5E1] mt-1">
            Target {onboarding.targetExam} · {onboarding.dailyDurationMinutes} mnt/hari
            {profile.streakDays > 0 && (
              <>
                {' '}
                ·{' '}
                <span className="tabular-nums font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  {profile.streakDays} hari beruntun
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold whitespace-nowrap ${
              isOwner
                ? 'bg-[#0F172A] text-white dark:bg-[#0F766E]'
                : isPremium
                  ? 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4] dark:bg-[#0F766E]/25 dark:border-[#14B8A6]/40 dark:text-[#2DD4BF]'
                  : 'border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] text-[#475569] dark:text-[#CBD5E1]'
            }`}
          >
            {(isOwner || isPremium) && <Crown className="h-3.5 w-3.5 text-[#D97706] dark:text-[#FBBF24]" />}
            <span>Paket {planBadgeLabel}</span>
          </span>
        </div>
      </header>

      {/* B. Ringkasan Paket & Kuota */}
      {isFree ? (
        <section className="rounded-[16px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Paket Gratis
                  </span>
                  <span className="text-[12px] text-[#475569] dark:text-[#CBD5E1]">
                    · Reset {resetText}
                  </span>
                </div>
                <span className="text-[13px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                  Sisa latihan hari ini: {quotaRemaining} dari {quotaLimit} soal
                </span>
              </div>

              <div className="h-2.5 w-full rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    quotaRemaining <= 0
                      ? 'bg-[#DC2626]'
                      : quotaRemaining <= 3
                        ? 'bg-[#D97706]'
                        : 'bg-[#0F766E] dark:bg-[#14B8A6]'
                  }`}
                  style={{ width: `${quotaPercent}%` }}
                />
              </div>

              <p className="text-[12px] text-[#475569] dark:text-[#94A3B8]">
                Kuota dipakai {quotaUsed} dari {quotaLimit} soal unik hari ini. Membuka ulang soal yang sudah dikerjakan atau melihat pembahasan tidak mengurangi kuota lagi.
              </p>
            </div>

            <div className="lg:col-span-4 flex lg:justify-end">
              <button
                type="button"
                onClick={() => onNavigate('pricing')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#0D9488] px-5 py-3 text-[14px] font-semibold text-white dark:text-[#042F2E] transition-colors whitespace-nowrap"
              >
                <Crown className="h-4 w-4 text-[#FBBF24] dark:text-[#042F2E]" />
                <span>Upgrade ke Premium</span>
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-[16px] border border-[#0F766E]/30 dark:border-[#14B8A6]/35 bg-[#FFFFFF] dark:bg-[#111827] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-[#0F172A] dark:bg-[#0F766E] text-[#FBBF24] shrink-0">
                <Crown className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-heading text-[16px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Status Paket: {planBadgeLabel} Aktif
                </h2>
                <p className="text-[13px] text-[#475569] dark:text-[#CBD5E1] mt-0.5">
                  {expiryLabel} · Latihan soal harian tanpa batas, Simulasi CAT 110 soal &amp; analitik mendalam aktif.
                </p>
              </div>
            </div>

            {isPremium && !isOwner && (
              <button
                type="button"
                onClick={() => onNavigate('pricing')}
                className="self-start md:self-center text-[13px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap"
              >
                Kelola Paket →
              </button>
            )}
          </div>
        </section>
      )}

      {/* C. Statistik Belajar (4 equal cards in 12-col grid) */}
      <section aria-label="Statistik belajar" className="grid grid-cols-12 gap-4 lg:gap-6">
        <div className="col-span-6 lg:col-span-3 h-full flex flex-col justify-between rounded-[16px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-[13px] font-medium text-[#475569] dark:text-[#94A3B8]">
            Total soal dikerjakan
          </p>
          <p className="font-heading text-[28px] sm:text-[32px] font-bold tabular-nums tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC] mt-2">
            {totalAnswered}
          </p>
          <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] mt-1">
            {totalPracticeAnswered} latihan · {totalExamAnswered} CAT
          </p>
        </div>

        <div className="col-span-6 lg:col-span-3 h-full flex flex-col justify-between rounded-[16px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-[13px] font-medium text-[#475569] dark:text-[#94A3B8]">
            Akurasi jawaban
          </p>
          <p className="font-heading text-[28px] sm:text-[32px] font-bold tabular-nums tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC] mt-2">
            {accuracyPercent !== null ? `${accuracyPercent}%` : '—'}
          </p>
          <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] mt-1">
            {accuracyPercent !== null
              ? `${correctPractice} dari ${totalPracticeAnswered} tepat`
              : 'Belum ada latihan dinilai'}
          </p>
        </div>

        <div className="col-span-6 lg:col-span-3 h-full flex flex-col justify-between rounded-[16px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-[13px] font-medium text-[#475569] dark:text-[#94A3B8]">
            Rata-rata skor
          </p>
          <p className="font-heading text-[28px] sm:text-[32px] font-bold tabular-nums tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC] mt-2">
            {averageTryoutScore !== null ? averageTryoutScore : '—'}
          </p>
          <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] mt-1">
            {results.length > 0 ? `${results.length} simulasi selesai` : 'Belum ada simulasi selesai'}
          </p>
        </div>

        <div className="col-span-6 lg:col-span-3 h-full flex flex-col justify-between rounded-[16px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-[13px] font-medium text-[#475569] dark:text-[#94A3B8]">
            Progres belajar
          </p>
          <p className="font-heading text-[28px] sm:text-[32px] font-bold tabular-nums tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC] mt-2">
            {insights.readinessScorePercent}%
          </p>
          <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] mt-1">
            {insights.readinessLabel}
          </p>
        </div>
      </section>

      {/* D. Lanjutkan Belajar (Priority active session recovery card) */}
      {primaryActiveSession && (
        <section className="rounded-[16px] border-2 border-[#0F766E] dark:border-[#14B8A6] bg-[#F0FDFA] dark:bg-[#0F766E]/15 p-6 shadow-[0_4px_16px_rgba(15,118,110,0.08)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                <Clock className="h-4 w-4" />
                <span>Masih ada latihan yang belum selesai.</span>
              </div>

              <div>
                <h2 className="font-heading text-[20px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {primaryActiveSession.packageTitle}
                </h2>
                <p className="text-[13px] text-[#475569] dark:text-[#94A3B8] mt-1 tabular-nums">
                  {primaryActiveSession.category} · Terjawab {primaryActiveSession.answeredCount} dari{' '}
                  {primaryActiveSession.totalQuestions} soal
                  {primaryActiveSession.isTimed && remainingSecForPrimary !== null && (
                    <>
                      {' '}
                      · Sisa waktu{' '}
                      <strong className="text-[#0F172A] dark:text-[#F8FAFC]">
                        {formatClockSeconds(remainingSecForPrimary)}
                      </strong>
                    </>
                  )}
                </p>
              </div>

              <div className="space-y-1">
                <div className="h-2 w-full rounded-full bg-[#FFFFFF] dark:bg-[#111827] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(0, primaryActiveSession.progressPercent))}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] tabular-nums">
                  Progres sesi: {primaryActiveSession.progressPercent}%
                  {activeSessions.length > 1
                    ? ` · +${activeSessions.length - 1} sesi lain sedang tersimpan`
                    : ''}
                </p>
              </div>
            </div>

            <div className="lg:col-span-4 flex lg:justify-end">
              <button
                type="button"
                onClick={() => {
                  if (onResumeSession) {
                    onResumeSession(primaryActiveSession);
                  } else if (primaryActiveSession.sessionKind === 'practice') {
                    onNavigate('practice');
                  } else if (primaryActiveSession.sessionKind === 'intelligence') {
                    onNavigate('intelligence-test');
                  } else {
                    onNavigate('cat');
                  }
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#0D9488] px-5 py-3 text-[14px] font-semibold text-white dark:text-[#042F2E] transition-colors whitespace-nowrap"
              >
                <Play className="h-4 w-4" />
                <span>Lanjutkan Pengerjaan</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* E. Menu Belajar (6 equal-height cards) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-[18px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Menu Belajar
          </h2>
          {totalAnswered === 0 && !primaryActiveSession && (
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Mulai Tes Diagnostik</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-12 gap-4 lg:gap-6">
          {learningMenus.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="col-span-12 sm:col-span-6 lg:col-span-4 h-full flex flex-col justify-between text-left rounded-[16px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] hover:border-[#0F766E] dark:hover:border-[#2DD4BF] p-6 transition-colors group shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#F0FDFA] dark:bg-[#0F766E]/20 text-[#0F766E] dark:text-[#2DD4BF] mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-heading text-[16px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {item.title}
                  </h3>
                  <p className="text-[13px] leading-[1.6] text-[#475569] dark:text-[#94A3B8] mt-1.5">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[#E2E8F0] dark:border-[#273244] flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-medium text-[#475569] dark:text-[#94A3B8]">
                    {item.meta}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF] group-hover:translate-x-0.5 transition-transform shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* F. Analisis Kemampuan (TWK, TIU, TKP) */}
      <section className="rounded-[16px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-[18px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Analisis Kemampuan
            </h2>
            <p className="text-[13px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
              Performa TWK, TIU, dan TKP berdasarkan hasil latihan serta simulasi yang tersimpan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className="text-[13px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap"
          >
            Lihat Analisis Lengkap →
          </button>
        </div>

        <div className="grid grid-cols-12 gap-6 items-center">
          <div className="col-span-12 lg:col-span-5 space-y-4">
            {skdChartData.map((item) => {
              const catBadge =
                item.category === 'TWK'
                  ? 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                  : item.category === 'TIU'
                    ? 'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#0F766E]/25 dark:text-[#2DD4BF]'
                    : 'bg-[#FEF3C7]/80 text-[#92400E] dark:bg-[#B45309]/25 dark:text-[#FBBF24]';
              const metPassing = item.hasResult && item.avgScore >= item.passing;
              return (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13px] gap-2">
                    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold ${catBadge}`}>
                      {item.category}
                    </span>
                    <span className="tabular-nums text-[#334155] dark:text-[#CBD5E1] font-medium">
                      {item.hasResult ? (
                        <>
                          Rata-rata <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{item.avgScore}</strong> · PG {item.passing}{' '}
                          <span className={metPassing ? 'text-[#059669] dark:text-[#34D399] font-semibold' : 'text-[#B45309] dark:text-[#FBBF24] font-semibold'}>
                            ({metPassing ? 'Aman' : `Kurang ${item.passing - item.avgScore}`})
                          </span>
                        </>
                      ) : item.practiceCount > 0 ? (
                        `Akurasi ${item.practiceAcc}% (${item.practiceCount} soal)`
                      ) : (
                        `PG Resmi: ${item.passing} · Belum diuji`
                      )}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        item.category === 'TWK'
                          ? 'bg-[#0F172A] dark:bg-[#94A3B8]'
                          : item.category === 'TIU'
                            ? 'bg-[#0F766E] dark:bg-[#2DD4BF]'
                            : 'bg-[#D97706] dark:bg-[#FBBF24]'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, item.percentScore))}%` }}
                    />
                  </div>
                </div>
              );
            })}
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] pt-1">
              Acuan Ambang Batas Umum ({DEFAULT_2024_SKD_CONFIG.label}): TWK 65 · TIU 80 · TKP 166.
            </p>
          </div>

          <div className="col-span-12 lg:col-span-7 h-56 w-full">
            {hasPerformanceData ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={skdChartData}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={darkMode ? '#273244' : '#E2E8F0'}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="category"
                    tick={{ fontSize: 12, fill: darkMode ? '#CBD5E1' : '#334155', fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: darkMode ? '#CBD5E1' : '#475569' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: darkMode ? 'rgba(45, 212, 191, 0.08)' : 'rgba(15, 118, 110, 0.06)' }}
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: '1px solid #273244',
                      borderRadius: '10px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  {results.length > 0 ? (
                    <>
                      <Bar
                        dataKey="avgScore"
                        name="Rata-rata Skor"
                        fill={darkMode ? '#14B8A6' : '#0F766E'}
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        dataKey="passing"
                        name="Ambang Acuan"
                        fill={darkMode ? '#475569' : '#CBD5E1'}
                        radius={[6, 6, 0, 0]}
                      />
                    </>
                  ) : (
                    <Bar
                      dataKey="practiceAcc"
                      name="Akurasi Latihan (%)"
                      fill={darkMode ? '#14B8A6' : '#0F766E'}
                      radius={[6, 6, 0, 0]}
                    />
                  )}
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full rounded-[12px] border border-dashed border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120]/40 flex flex-col items-center justify-center p-6 text-center">
                <p className="font-heading text-[14px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Belum ada data grafik kemampuan
                </p>
                <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] mt-1 max-w-xs">
                  Kerjakan beberapa soal latihan atau satu simulasi CAT untuk melihat perbandingan TWK, TIU, dan TKP.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* F2. Portal Resmi Pemerintah (.go.id) — Cek Jadwal, Pendaftaran & Formasi */}
      <section className="rounded-[16px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-[17px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Cek Portal Resmi Pemerintah (Jadwal &amp; Formasi CPNS)
            </h2>
            <p className="text-[13px] text-[#475569] dark:text-[#CBD5E1] mt-0.5">
              Tautan akurat berakhiran <strong>.go.id</strong> untuk mengecek pembukaan seleksi, formasi instansi, ujian CAT, dan sertifikat.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('cpns-info')}
            className="text-[13px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap"
          >
            Semua Portal ({OFFICIAL_PORTAL_SOURCES.length}) →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {OFFICIAL_PORTAL_SOURCES.slice(0, 6).map((src) => (
            <a
              key={src.id}
              href={src.url}
              target="_blank"
              rel="noreferrer"
              className="group rounded-[12px] border border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120]/60 hover:border-[#0F766E] dark:hover:border-[#2DD4BF] p-3.5 transition-colors flex flex-col justify-between gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                  {src.name}
                </p>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#475569] group-hover:text-[#0F766E] dark:text-[#94A3B8] dark:group-hover:text-[#2DD4BF]" />
              </div>
              <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] line-clamp-2 leading-relaxed">
                {src.checkFor}
              </p>
              <p className="text-[11px] font-mono text-[#0F766E] dark:text-[#2DD4BF] truncate">
                {src.url.replace(/^https:\/\//, '')}
              </p>
            </a>
          ))}
        </div>
      </section>

      {/* G. Riwayat Aktivitas */}
      <section className="rounded-[16px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="font-heading text-[18px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Riwayat Aktivitas
          </h2>
          {recentActivities.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-[13px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap"
            >
              Semua Riwayat →
            </button>
          )}
        </div>

        {recentActivities.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120]/40 p-6 text-center">
            <p className="text-[14px] font-medium text-[#0F172A] dark:text-[#F8FAFC]">
              Belum ada riwayat aktivitas selesai
            </p>
            <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] mt-1">
              Mulai latihan soal atau simulasi CAT untuk merekam perkembangan belajarmu.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#273244] text-[#475569] dark:text-[#94A3B8]">
                  <th className="pb-3 pr-4 font-medium">Aktivitas</th>
                  <th className="pb-3 px-4 font-medium whitespace-nowrap">Tanggal</th>
                  <th className="pb-3 px-4 font-medium whitespace-nowrap">Skor</th>
                  <th className="pb-3 px-4 font-medium whitespace-nowrap">Durasi</th>
                  <th className="pb-3 pl-4 font-medium text-right whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#273244]">
                {recentActivities.map((act) => (
                  <tr
                    key={act.id}
                    className="hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60 cursor-pointer transition-colors"
                    onClick={() => onNavigate(act.targetView)}
                  >
                    <td className="py-3.5 pr-4 min-w-[180px]">
                      <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        {act.title}
                      </p>
                      <p className="text-[12px] text-[#475569] dark:text-[#94A3B8]">{act.type}</p>
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] dark:text-[#94A3B8] tabular-nums whitespace-nowrap">
                      {formatShortDate(act.date)}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums whitespace-nowrap">
                      {act.scoreLabel}
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] dark:text-[#94A3B8] tabular-nums whitespace-nowrap">
                      {act.durationLabel}
                    </td>
                    <td
                      className={`py-3.5 pl-4 text-right font-semibold whitespace-nowrap ${
                        act.positive
                          ? 'text-[#059669] dark:text-[#34D399]'
                          : 'text-[#B45309] dark:text-[#FBBF24]'
                      }`}
                    >
                      {act.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
