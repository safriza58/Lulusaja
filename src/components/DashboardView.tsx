import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Crown,
  ExternalLink,
  Landmark,
  NotebookPen,
  Play,
  ShieldCheck,
  Target,
  Timer,
  TrendingUp,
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
      {/* A. Executive Welcome Header + Verified Bank Chip + Quick Actions */}
      <header className="rounded-[20px] border border-[#E2E8F0] dark:border-[#273244] bg-gradient-to-br from-[#FFFFFF] via-[#FFFFFF] to-[#F0FDFA]/70 dark:from-[#111827] dark:via-[#111827] dark:to-[#042F2E]/35 p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#99F6E4] dark:border-[#0F766E]/60 bg-[#F0FDFA] dark:bg-[#0F766E]/25 px-3 py-0.5 text-[11px] font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                <ShieldCheck className="h-3.5 w-3.5" />
                540 Soal Terverifikasi · Kisi-kisi 2026–2027
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                  isOwner
                    ? 'bg-[#0F172A] text-white dark:bg-[#0F766E]'
                    : isPremium
                      ? 'bg-[#FEF3C7]/90 text-[#92400E] border border-[#FCD34D]/60 dark:bg-[#B45309]/25 dark:border-[#F59E0B]/40 dark:text-[#FBBF24]'
                      : 'border border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#475569] dark:text-[#CBD5E1]'
                }`}
              >
                {(isOwner || isPremium) && <Crown className="h-3 w-3 text-[#D97706] dark:text-[#FBBF24]" />}
                <span>Paket {planBadgeLabel}</span>
              </span>
            </div>

            <h1 className="font-heading text-[24px] sm:text-[28px] font-extrabold tracking-[-0.025em] text-[#0F172A] dark:text-[#F8FAFC]">
              {getTimeGreeting()}, {profile.displayName}
            </h1>
            <p className="text-[13px] text-[#475569] dark:text-[#CBD5E1]">
              Target <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{onboarding.targetExam}</strong> ·{' '}
              <span className="tabular-nums">{onboarding.dailyDurationMinutes} mnt/hari</span>
              {profile.streakDays > 0 && (
                <>
                  {' '}
                  ·{' '}
                  <span className="tabular-nums font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                    {profile.streakDays} hari aktif beruntun
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('practice')}
              className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] px-4 py-2.5 text-[13px] font-semibold text-white dark:text-[#042F2E] shadow-xs transition-colors whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Mulai Latihan</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('cat')}
              className="inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#0B1120] hover:border-[#0F766E] dark:hover:border-[#2DD4BF] px-4 py-2.5 text-[13px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] transition-colors whitespace-nowrap"
            >
              <Timer className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />
              <span>Simulasi CAT</span>
            </button>
          </div>
        </div>
      </header>

      {/* B. Priority Session Recovery + Package Quota Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {primaryActiveSession && (
          <div className="lg:col-span-7 rounded-[18px] border border-[#0F766E]/45 dark:border-[#14B8A6]/45 bg-gradient-to-br from-[#F0FDFA] to-[#FFFFFF] dark:from-[#042F2E]/65 dark:to-[#111827] p-5 shadow-[0_4px_16px_rgba(15,118,110,0.06)] flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Sesi Belajar Tertunda</span>
                </div>
                <h2 className="font-heading text-[18px] font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                  {primaryActiveSession.packageTitle}
                </h2>
                <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] tabular-nums">
                  {primaryActiveSession.category} · Terjawab {primaryActiveSession.answeredCount}/
                  {primaryActiveSession.totalQuestions} soal
                  {primaryActiveSession.isTimed && remainingSecForPrimary !== null && (
                    <>
                      {' '}
                      · Sisa{' '}
                      <strong className="text-[#0F172A] dark:text-[#F8FAFC]">
                        {formatClockSeconds(remainingSecForPrimary)}
                      </strong>
                    </>
                  )}
                </p>
              </div>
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
                className="inline-flex items-center gap-1.5 rounded-[11px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] px-4 py-2 text-[13px] font-semibold text-white dark:text-[#042F2E] shrink-0 transition-colors"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Lanjutkan</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="h-2 w-full rounded-full bg-[#FFFFFF] dark:bg-[#0B1120] overflow-hidden border border-[#E2E8F0] dark:border-[#273244]">
                <div
                  className="h-full rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, primaryActiveSession.progressPercent))}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#475569] dark:text-[#94A3B8] tabular-nums">
                <span>Progres {primaryActiveSession.progressPercent}%</span>
                {activeSessions.length > 1 && (
                  <span>+{activeSessions.length - 1} sesi tersimpan lainnya</span>
                )}
              </div>
            </div>
          </div>
        )}

        <div
          className={`${
            primaryActiveSession ? 'lg:col-span-5' : 'lg:col-span-12'
          } rounded-[18px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-4`}
        >
          {isFree ? (
            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row sm:items-center justify-between gap-4 h-full">
              <div className="flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Kuota Harian Gratis
                    </span>
                    <span className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                      · Reset {resetText}
                    </span>
                  </div>
                  <span className="text-[12px] font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                    Sisa {quotaRemaining}/{quotaLimit} soal
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] overflow-hidden">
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
                <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                  {quotaUsed} soal dipakai hari ini. Membuka ulang soal terjawab &amp; pembahasan tidak memotong kuota lagi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('pricing')}
                className="inline-flex items-center justify-center gap-2 rounded-[11px] bg-[#0F172A] hover:bg-[#1E293B] dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] px-4 py-2.5 text-[13px] font-semibold text-white dark:text-[#042F2E] transition-colors whitespace-nowrap shrink-0"
              >
                <Crown className="h-3.5 w-3.5 text-[#FBBF24] dark:text-[#042F2E]" />
                <span>Upgrade Premium</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 h-full">
              <div className="flex items-start gap-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#0F172A] dark:bg-[#0F766E] text-[#FBBF24] shrink-0">
                  <Crown className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-heading text-[15px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Akses Penuh {planBadgeLabel} Aktif
                  </h2>
                  <p className="text-[12px] text-[#475569] dark:text-[#CBD5E1] mt-0.5">
                    {expiryLabel} · Bebas akses 540 soal terverifikasi &amp; Simulasi CAT 110 soal.
                  </p>
                </div>
              </div>
              {isPremium && !isOwner && (
                <button
                  type="button"
                  onClick={() => onNavigate('pricing')}
                  className="text-[12px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap"
                >
                  Kelola Paket →
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* C. 4 Balanced KPI Cards */}
      <section aria-label="Statistik belajar" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-[18px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#0F766E]/35 transition-colors flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#64748B] dark:text-[#94A3B8]">
              Soal Dikerjakan
            </span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F0FDFA] dark:bg-[#0F766E]/25 text-[#0F766E] dark:text-[#2DD4BF]">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="font-heading text-[28px] font-extrabold tabular-nums tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC] mt-3">
            {totalAnswered}
          </p>
          <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] mt-1 tabular-nums">
            {totalPracticeAnswered} latihan · {totalExamAnswered} CAT
          </p>
        </div>

        <div className="rounded-[18px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#0F766E]/35 transition-colors flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#64748B] dark:text-[#94A3B8]">
              Akurasi Jawaban
            </span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#ECFDF5] dark:bg-[#059669]/20 text-[#059669] dark:text-[#34D399]">
              <Target className="h-4 w-4" />
            </span>
          </div>
          <p className="font-heading text-[28px] font-extrabold tabular-nums tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC] mt-3">
            {accuracyPercent !== null ? `${accuracyPercent}%` : '—'}
          </p>
          <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] mt-1 tabular-nums">
            {accuracyPercent !== null
              ? `${correctPractice} dari ${totalPracticeAnswered} tepat`
              : 'Belum ada latihan dinilai'}
          </p>
        </div>

        <div className="rounded-[18px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#0F766E]/35 transition-colors flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#64748B] dark:text-[#94A3B8]">
              Rata-Rata CAT
            </span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF3C7]/80 dark:bg-[#B45309]/25 text-[#B45309] dark:text-[#FBBF24]">
              <BarChart3 className="h-4 w-4" />
            </span>
          </div>
          <p className="font-heading text-[28px] font-extrabold tabular-nums tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC] mt-3">
            {averageTryoutScore !== null ? averageTryoutScore : '—'}
          </p>
          <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] mt-1 tabular-nums">
            {results.length > 0 ? `${results.length} simulasi selesai` : 'Belum ada simulasi selesai'}
          </p>
        </div>

        <div className="rounded-[18px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#0F766E]/35 transition-colors flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#64748B] dark:text-[#94A3B8]">
              Kesiapan SKD
            </span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1F5F9] dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC]">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="font-heading text-[28px] font-extrabold tabular-nums tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC] mt-3">
            {insights.readinessScorePercent}%
          </p>
          <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] mt-1">
            {insights.readinessLabel}
          </p>
        </div>
      </section>

      {/* D. Asymmetric 7:5 Workspace Core: Analisis Kemampuan + Menu Belajar Terarah */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left 7: Analisis Kemampuan (TWK, TIU, TKP) */}
        <section className="lg:col-span-7 rounded-[20px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-[18px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Analisis Kemampuan &amp; Barometer SKD
              </h2>
              <p className="text-[13px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
                Progres subtes TWK, TIU, dan TKP terhadap ambang batas resmi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-[12px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap"
            >
              Analisis Lengkap →
            </button>
          </div>

          <div className="space-y-4">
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
                    <span className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-[11px] font-bold ${catBadge}`}>
                      {item.category}
                    </span>
                    <span className="tabular-nums text-[#334155] dark:text-[#CBD5E1] font-medium text-[12px]">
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
                        `PG Resmi: ${item.passing} · Siap diuji`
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
          </div>

          <div className="h-52 w-full pt-1">
            {hasPerformanceData ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={skdChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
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
              <div className="h-full rounded-[14px] border border-dashed border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120]/40 flex flex-col items-center justify-center p-5 text-center">
                <p className="font-heading text-[14px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Grafik Kemampuan Siap Merekam Progresmu
                </p>
                <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] mt-1 max-w-sm">
                  Selesaikan minimal beberapa soal latihan atau satu simulasi CAT untuk melihat perbandingan otomatis TWK, TIU, dan TKP.
                </p>
              </div>
            )}
          </div>

          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] pt-1 border-t border-[#E2E8F0] dark:border-[#273244]">
            Acuan Ambang Batas Umum ({DEFAULT_2024_SKD_CONFIG.label}): TWK 65 · TIU 80 · TKP 166.
          </p>
        </section>

        {/* Right 5: Menu Belajar Terarah */}
        <section className="lg:col-span-5 rounded-[20px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-[18px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Menu Belajar Terarah
              </h2>
              <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
                Akses cepat semua modul inti persiapan SKD.
              </p>
            </div>
            {totalAnswered === 0 && !primaryActiveSession && (
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap"
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Diagnostik</span>
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {learningMenus.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className="w-full group flex items-center justify-between gap-3 rounded-[14px] border border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC]/70 dark:bg-[#0B1120]/50 hover:bg-[#FFFFFF] dark:hover:bg-[#1E293B]/60 hover:border-[#0F766E] dark:hover:border-[#2DD4BF] px-4 py-3 text-left transition-all"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#F0FDFA] dark:bg-[#0F766E]/25 text-[#0F766E] dark:text-[#2DD4BF] shrink-0">
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-heading text-[14px] font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] truncate">
                        {item.meta}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#64748B] group-hover:text-[#0F766E] dark:text-[#94A3B8] dark:group-hover:text-[#2DD4BF] group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* E. Bottom 6:6 Split: Portal Resmi Pemerintah (.go.id) + Riwayat Aktivitas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left 6: Portal Resmi Pemerintah (.go.id) */}
        <section className="lg:col-span-6 rounded-[20px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-[17px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Portal Resmi Pemerintah (.go.id)
              </h2>
              <p className="text-[12px] text-[#475569] dark:text-[#CBD5E1] mt-0.5">
                Cek pembukaan CPNS, formasi instansi, &amp; sertifikat CAT langsung.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('cpns-info')}
              className="text-[12px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap"
            >
              Semua Portal ({OFFICIAL_PORTAL_SOURCES.length}) →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {OFFICIAL_PORTAL_SOURCES.slice(0, 6).map((src) => (
              <a
                key={src.id}
                href={src.url}
                target="_blank"
                rel="noreferrer"
                className="group rounded-[12px] border border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120]/60 hover:border-[#0F766E] dark:hover:border-[#2DD4BF] p-3.5 transition-colors flex flex-col justify-between gap-1.5"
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

        {/* Right 6: Riwayat Aktivitas */}
        <section className="lg:col-span-6 rounded-[20px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-[17px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Riwayat Aktivitas Terkini
              </h2>
              <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
                Rekaman simulasi dan evaluasi yang telah diselesaikan.
              </p>
            </div>
            {recentActivities.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-[12px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap"
              >
                Semua Riwayat →
              </button>
            )}
          </div>

          {recentActivities.length === 0 ? (
            <div className="flex-1 rounded-[14px] border border-dashed border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120]/40 p-6 flex flex-col items-center justify-center text-center">
              <p className="text-[14px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Belum ada riwayat aktivitas selesai
              </p>
              <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] mt-1 max-w-xs">
                Mulai latihan soal atau simulasi CAT untuk merekam perkembangan skor belajarmu.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#E2E8F0] dark:border-[#273244] text-[11px] uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                    <th className="pb-2.5 pr-3 font-semibold">Aktivitas</th>
                    <th className="pb-2.5 px-3 font-semibold whitespace-nowrap">Tanggal</th>
                    <th className="pb-2.5 px-3 font-semibold whitespace-nowrap">Skor</th>
                    <th className="pb-2.5 pl-3 font-semibold text-right whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#273244]">
                  {recentActivities.map((act) => (
                    <tr
                      key={act.id}
                      className="hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60 cursor-pointer transition-colors"
                      onClick={() => onNavigate(act.targetView)}
                    >
                      <td className="py-3 pr-3 min-w-[150px]">
                        <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                          {act.title}
                        </p>
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">{act.type}</p>
                      </td>
                      <td className="py-3 px-3 text-[12px] text-[#475569] dark:text-[#94A3B8] tabular-nums whitespace-nowrap">
                        {formatShortDate(act.date)}
                      </td>
                      <td className="py-3 px-3 font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums whitespace-nowrap">
                        {act.scoreLabel}
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            act.positive
                              ? 'bg-[#DCFCE7] text-[#065F46] dark:bg-[#059669]/20 dark:text-[#34D399]'
                              : 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#B45309]/25 dark:text-[#FBBF24]'
                          }`}
                        >
                          {act.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
