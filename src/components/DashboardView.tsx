import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Compass,
  Newspaper,
  NotebookPen,
  Play,
  Timer,
} from 'lucide-react';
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
import { computeMasteryStats } from '../lib/recommendations';

interface DashboardViewProps {
  profile: UserProfileData;
  attempts: PracticeAttempt[];
  results: ExamResultSummary[];
  mistakeEntries: MistakeNotebookEntry[];
  packages: ExamPackage[];
  onboarding: OnboardingPreferences;
  roadmap: RoadmapStep[];
  insights: StudyInsights;
  dailyChallenge: DailyChallengeState | null;
  todayDateKey: string;
  onNavigate: (view: AppView) => void;
  onStartPackage: (pkgId: string) => void;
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

export function DashboardView({
  profile,
  attempts,
  results,
  mistakeEntries,
  packages,
  onboarding,
  roadmap,
  insights,
  dailyChallenge,
  todayDateKey,
  onNavigate,
  onStartPackage,
  onOpenOnboarding,
  onSkipOnboarding,
}: DashboardViewProps) {
  const [showAllRoadmap, setShowAllRoadmap] = useState(false);

  const isNewUser = attempts.length === 0 && results.length === 0;
  const totalCorrect = attempts.filter((a) => a.isCorrect).length;
  const totalAnswered =
    attempts.length + results.reduce((acc, r) => acc + (r.totalQuestions - r.unansweredTotal), 0);
  const accuracyPct = attempts.length > 0 ? Math.round((totalCorrect / attempts.length) * 100) : 0;
  const highestScore =
    results.length > 0 ? Math.max(...results.map((r) => r.totalScore)) : null;

  const mastery = computeMasteryStats(attempts, results);
  const weakestCategory =
    mastery.some((m) => m.attempted > 0)
      ? [...mastery]
          .filter((m) => m.attempted > 0)
          .sort((a, b) => a.accuracyPercent - b.accuracyPercent)[0]
      : null;

  const dueMistakesCount = mistakeEntries.filter((e) => e.isDueToday).length;
  const dailyAnsweredCount =
    dailyChallenge && dailyChallenge.dateKey === todayDateKey
      ? Object.keys(dailyChallenge.answers).length
      : 0;
  const dailyTotalCount =
    dailyChallenge && dailyChallenge.dateKey === todayDateKey
      ? dailyChallenge.questionIds.length
      : 10;
  const dailyDone =
    dailyChallenge?.dateKey === todayDateKey && Boolean(dailyChallenge?.completedAt);

  const completedSteps = roadmap.filter((s) => s.status === 'completed').length;
  const currentStep = roadmap.find((s) => s.status === 'current') || roadmap[0];
  const visibleRoadmap = showAllRoadmap ? roadmap : roadmap.slice(0, 4);

  const shortcuts: {
    id: AppView;
    title: string;
    subtitle: string;
    icon: typeof BookOpen;
    accent: string;
  }[] = [
    {
      id: 'materials',
      title: 'Materi Pembelajaran',
      subtitle: 'Ringkasan konsep inti',
      icon: BookOpen,
      accent: 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60',
    },
    {
      id: 'practice',
      title: 'Latihan Soal',
      subtitle: 'SKD 2024 & 2026–2027',
      icon: CheckCircle2,
      accent: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60',
    },
    {
      id: 'cat',
      title: 'Simulasi CAT',
      subtitle: 'Timer & skor otomatis',
      icon: Timer,
      accent: 'text-navy-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800',
    },
    {
      id: 'mistakes',
      title: 'Buku Kesalahan Saya',
      subtitle:
        dueMistakesCount > 0
          ? `${dueMistakesCount} soal jatuh tempo`
          : mistakeEntries.length > 0
            ? `${mistakeEntries.length} catatan soal`
            : 'Otomatis tercatat',
      icon: NotebookPen,
      accent: 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60',
    },
    {
      id: 'ai-tutor',
      title: 'AI Tutor',
      subtitle: 'Bahas konsep bertahap',
      icon: Bot,
      accent: 'text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60',
    },
  ];

  return (
    <div className="space-y-6">
      {/* First-time optional onboarding strip (non-blocking, progressive disclosure) */}
      {!onboarding.completed && !onboarding.skipped && (
        <section className="rounded-2xl border border-blue-200 dark:border-blue-900/70 bg-blue-50/70 dark:bg-blue-950/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Compass className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-navy-900 dark:text-white">
                Sesuaikan Peta Jalan Belajarmu (1 Menit)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                Pilih level awal, target ujian, dan durasi harianmu—plus tes diagnostik opsional agar rekomendasi lebih akurat.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSkipOnboarding}
              className="rounded-lg px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Lewati
            </button>
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
            >
              Atur Sekarang
            </button>
          </div>
        </section>
      )}

      {/* 1. Personalized Welcome Section (5-second clarity) */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-navy-900 via-navy-900 to-blue-950 text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <p className="text-xs font-medium text-emerald-300">
            {getTimeGreeting()} · {onboarding.targetExam} · Target {onboarding.dailyDurationMinutes} mnt/hari
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
            Halo, {profile.displayName}
          </h1>
          <p className="text-sm text-slate-200/90 leading-relaxed max-w-xl">
            {insights.dailyRecommendation}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate(isNewUser ? 'materials' : 'practice')}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap"
          >
            <Play className="h-4 w-4" />
            {isNewUser ? 'Mulai Belajar' : 'Lanjutkan Belajar'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('daily-challenge')}
            className="inline-flex items-center gap-2 rounded-lg border border-white/25 hover:bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap"
          >
            <CalendarCheck className="h-4 w-4" />
            {dailyDone ? 'Tantangan Selesai' : 'Tantangan Harian'}
          </button>
        </div>
      </section>

      {/* 2. Four Primary Statistics (real database values only) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Soal Selesai</p>
          <p className="text-2xl font-bold tabular-nums text-navy-900 dark:text-white mt-1.5">
            {totalAnswered}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            {isNewUser ? 'Belum ada latihan' : `${attempts.length} latihan · ${results.length} CAT`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Akurasi Jawaban</p>
          <p className="text-2xl font-bold tabular-nums text-navy-900 dark:text-white mt-1.5">
            {attempts.length > 0 ? `${accuracyPct}%` : '—'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            {attempts.length > 0 ? `${totalCorrect} benar dari ${attempts.length}` : 'Mulai latihan untuk mengukur'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Skor Tertinggi</p>
          <p className="text-2xl font-bold tabular-nums text-navy-900 dark:text-white mt-1.5">
            {highestScore !== null ? highestScore : '—'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            {results.length > 0 ? `Dari ${results.length} simulasi CAT` : 'Belum ada simulasi selesai'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Streak Belajar</p>
          <p className="text-2xl font-bold tabular-nums text-navy-900 dark:text-white mt-1.5">
            {profile.streakDays} <span className="text-sm font-medium text-slate-400">hari</span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            {insights.consistencyLabel}
          </p>
        </div>
      </section>

      {/* 3. Five Prominent Learning Shortcuts */}
      <section aria-label="Pintasan belajar utama">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {shortcuts.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onNavigate(s.id)}
                className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-300 dark:hover:border-blue-700 p-4 transition-colors"
              >
                <div className={`inline-flex h-9 w-9 items-center justify-center rounded-lg mb-3 ${s.accent}`}>
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <p className="text-sm font-semibold text-navy-900 dark:text-white leading-snug">
                  {s.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                  {s.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. TWK / TIU / TKP Progress + Personalized Recommendation + Daily Challenge */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-navy-900 dark:text-white">
                Progres TWK, TIU, dan TKP
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                Lihat Statistik →
              </button>
            </div>

            <div className="space-y-4">
              {mastery.map((m) => (
                <div key={m.category}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {m.category}
                    </span>
                    <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {m.attempted > 0 ? `${m.accuracyPercent}% · ${m.attempted} soal` : 'Belum ada data'}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        m.category === 'TWK'
                          ? 'bg-blue-700'
                          : m.category === 'TIU'
                            ? 'bg-emerald-600'
                            : 'bg-amber-500'
                      }`}
                      style={{ width: `${m.attempted > 0 ? Math.max(4, m.accuracyPercent) : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-navy-900 dark:text-white">
                {weakestCategory
                  ? `Fokus Terdekat: ${weakestCategory.category} (${weakestCategory.accuracyPercent}%)`
                  : 'Rekomendasi Awal: Mulai Pemetaan'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                {weakestCategory
                  ? `Akurasi ${weakestCategory.category} paling rendah saat ini. Coba latihan bertahap di level ${weakestCategory.recommendedDifficulty}.`
                  : 'Selesaikan 10 soal pertama atau simulasi kilat untuk mendapatkan rekomendasi berbasis data nyatamu.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(weakestCategory ? 'practice' : 'daily-challenge')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              {weakestCategory ? `Latih ${weakestCategory.category}` : 'Mulai 10 Soal'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          {/* Tantangan Soal Harian Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                  Tantangan Soal Harian
                </p>
                <h3 className="text-base font-bold text-navy-900 dark:text-white mt-0.5">
                  {dailyDone ? 'Target hari ini tercapai' : `${dailyAnsweredCount}/${dailyTotalCount} soal selesai`}
                </h3>
              </div>
              <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
                {todayDateKey}
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mt-3">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all"
                style={{ width: `${Math.round((dailyAnsweredCount / Math.max(1, dailyTotalCount)) * 100)}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2.5 leading-relaxed">
              10 soal seimbang TWK, TIU, dan TKP yang memprioritaskan materi yang belum kamu kuasai.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('daily-challenge')}
              className="mt-4 w-full rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white px-4 py-2 text-xs font-semibold transition-colors"
            >
              {dailyDone ? 'Lihat Pembahasan Hari Ini' : 'Kerjakan Tantangan Harian'}
            </button>
          </div>

          {/* Info CPNS Terbaru shortcut */}
          <button
            type="button"
            onClick={() => onNavigate('cpns-info')}
            className="w-full text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-300 dark:hover:border-blue-700 p-5 flex items-center justify-between gap-3 transition-colors"
          >
            <div className="flex items-start gap-3">
              <Newspaper className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-navy-900 dark:text-white">
                  Informasi CPNS Terbaru
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Pantau regulasi resmi BKN & KemenPANRB 2024–2026
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
          </button>
        </div>
      </section>

      {/* 5. Guided 8-Step Learning Roadmap (progressive disclosure) */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-navy-900 dark:text-white">
              Peta Jalan Belajar Personal
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {completedSteps}/8 tahap selesai · Berikutnya: {currentStep?.title}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAllRoadmap((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
          >
            {showAllRoadmap ? 'Ringkas' : 'Lihat 8 Tahap'}
            {showAllRoadmap ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {visibleRoadmap.map((step) => (
            <div key={step.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                {step.status === 'completed' ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Circle
                    className={`h-5 w-5 shrink-0 mt-0.5 ${
                      step.status === 'current'
                        ? 'text-blue-700 dark:text-blue-400'
                        : 'text-slate-300 dark:text-slate-700'
                    }`}
                  />
                )}
                <div>
                  <p className="text-sm font-semibold text-navy-900 dark:text-white">
                    {step.stepNumber}. {step.title}
                    {step.status === 'current' && (
                      <span className="ml-2 text-xs font-normal text-blue-700 dark:text-blue-400">
                        · Rekomendasi saat ini
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {step.evidenceText}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (step.id === 'initial-assessment' && !onboarding.diagnosticCompletedAt) {
                    onOpenOnboarding();
                  } else if (step.id === 'full-cat') {
                    onStartPackage(packages[0].id);
                  } else {
                    onNavigate(step.targetView);
                  }
                }}
                className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                {step.actionLabel} →
              </button>
            </div>
          ))}
        </div>

        {/* Quiet honesty disclaimer for readiness indicator */}
        <p className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
          Estimasi kesiapan saat ini: <strong>{insights.readinessLabel}</strong>
          {insights.readinessScorePercent > 0 ? ` (${insights.readinessScorePercent}%)` : ''} — {insights.readinessDisclaimer}
        </p>
      </section>
    </div>
  );
}
