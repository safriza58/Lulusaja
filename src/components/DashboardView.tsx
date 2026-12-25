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
  Sparkles,
  Timer,
  TrendingUp,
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
import { computeMasteryStats, type MasteryLabel } from '../lib/recommendations';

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
  onOpenPredictionPractice?: () => void;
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

function getMasteryTone(label: MasteryLabel): string {
  if (label === 'Mahir') return 'text-emerald-700 dark:text-emerald-400';
  if (label === 'Berkembang') return 'text-blue-700 dark:text-blue-400';
  if (label === 'Pemula') return 'text-amber-700 dark:text-amber-400';
  return 'text-slate-500 dark:text-slate-400';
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
  onOpenPredictionPractice,
  onOpenOnboarding,
  onSkipOnboarding,
}: DashboardViewProps) {
  const [showAllRoadmap, setShowAllRoadmap] = useState(false);

  const isNewUser = attempts.length === 0 && results.length === 0;
  const totalCorrect = attempts.filter((a) => a.isCorrect).length;
  const totalAnswered =
    attempts.length + results.reduce((acc, r) => acc + Math.max(0, r.totalQuestions - r.unansweredTotal), 0);
  const accuracyPct = attempts.length > 0 ? Math.round((totalCorrect / attempts.length) * 100) : 0;
  const highestScore =
    results.length > 0 ? Math.max(...results.map((r) => r.totalScore)) : null;

  const mastery = computeMasteryStats(attempts, results);
  const evaluatedCategories = mastery.filter((m) => m.attempted > 0);
  const weakestCategory =
    evaluatedCategories.length > 0
      ? [...evaluatedCategories].sort((a, b) => a.accuracyPercent - b.accuracyPercent)[0]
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

  // One clear recommended next action with honest rationale
  const recommendedNextAction = weakestCategory
    ? {
        title: `Perkuat ${weakestCategory.category} (${weakestCategory.masteryLabel})`,
        reason: `Akurasi ${weakestCategory.category} saat ini ${weakestCategory.accuracyPercent}% dari ${weakestCategory.attempted} soal yang pernah dijawab—paling rendah dibanding kategori lain. Latihan bertahap pada level ${weakestCategory.recommendedDifficulty} akan paling cepat mengangkat skor.`,
        cta: `Latih ${weakestCategory.category} Sekarang`,
        onClick: () => onNavigate('practice'),
      }
    : dueMistakesCount > 0
      ? {
          title: `Ulangi ${dueMistakesCount} Soal di Buku Kesalahan`,
          reason:
            'Soal yang pernah keliru sedang jatuh tempo hari ini. Mengulang lebih awal membantu mengunci pemahaman sebelum ujian.',
          cta: 'Buka Buku Kesalahan',
          onClick: () => onNavigate('mistakes'),
        }
      : {
          title: 'Mulai Pemetaan Awal 10 Soal',
          reason:
            'Belum ada riwayat jawaban yang cukup untuk menilai kekuatan TWK, TIU, dan TKP. Kerjakan 10 soal seimbang atau buka Materi Pembelajaran untuk membangun fondasi pertama.',
          cta: 'Mulai 10 Soal Pertama',
          onClick: () => onNavigate('daily-challenge'),
        };

  const primaryActions = [
    {
      id: 'materials',
      title: 'Belajar Materi',
      subtitle: 'Ringkasan TWK, TIU, dan TKP yang terstruktur',
      icon: BookOpen,
      accent: 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60',
      onClick: () => onNavigate('materials'),
    },
    {
      id: 'practice',
      title: 'Latihan Soal',
      subtitle: 'Umpan balik instan & pembahasan bertahap',
      icon: CheckCircle2,
      accent: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60',
      onClick: () => onNavigate('practice'),
    },
    {
      id: 'cat',
      title: 'Simulasi CAT',
      subtitle: 'Timer otomatis & evaluasi skor server-side',
      icon: Timer,
      accent: 'text-navy-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800',
      onClick: () => onNavigate('cat'),
    },
    {
      id: 'prediksi-2027',
      title: 'Prediksi CPNS 2027',
      subtitle: 'Latihan HOTS & pembaruan kisi-kisi terbaru',
      icon: TrendingUp,
      accent: 'text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60',
      onClick: () =>
        onOpenPredictionPractice ? onOpenPredictionPractice() : onNavigate('practice'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* First-time optional onboarding strip (non-blocking) */}
      {!onboarding.completed && !onboarding.skipped && (
        <section className="rounded-2xl border border-blue-200 dark:border-blue-900/70 bg-blue-50/70 dark:bg-blue-950/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Compass className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-navy-900 dark:text-white">
                Sesuaikan Peta Jalan Belajarmu (1 Menit)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                Pilih level awal, target ujian, dan durasi harianmu—plus tes diagnostik opsional agar rekomendasi lebih relevan.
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

      {/* 1. Personalized Welcome Hero (5-second clarity) */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-navy-900 via-navy-900 to-blue-950 text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <p className="text-xs font-medium text-emerald-300">
            {getTimeGreeting()} · {onboarding.targetExam} · Target {onboarding.dailyDurationMinutes} mnt/hari
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
            Halo, {profile.displayName}
          </h1>
          <p className="text-sm text-slate-200/90 leading-relaxed max-w-xl">
            {isNewUser
              ? 'Pilih satu langkah di bawah untuk mulai belajar SKD CPNS secara terarah—tanpa kebingungan.'
              : insights.dailyRecommendation}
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

      {/* 2. Four Primary Learning Actions */}
      <section aria-label="Aksi belajar utama">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {primaryActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                type="button"
                onClick={action.onClick}
                className="group text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400 dark:hover:border-blue-600 p-5 transition-colors flex flex-col justify-between gap-4"
              >
                <div>
                  <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl mb-3.5 ${action.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-base font-bold text-navy-900 dark:text-white leading-snug">
                    {action.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {action.subtitle}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 group-hover:translate-x-0.5 transition-transform">
                  Buka <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. One Clear Primary Recommended Next Action */}
      <section className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 max-w-2xl">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shrink-0 mt-0.5">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              Rekomendasi Langkah Berikutnya
            </p>
            <h2 className="text-base font-bold text-navy-900 dark:text-white mt-0.5">
              {recommendedNextAction.title}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
              {recommendedNextAction.reason}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={recommendedNextAction.onClick}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          {recommendedNextAction.cta}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </section>

      {/* 4. Four Primary Statistics (real values only) */}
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
            {attempts.length > 0 ? `${totalCorrect} benar dari ${attempts.length}` : 'Belum dinilai'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Skor CAT Tertinggi</p>
          <p className="text-2xl font-bold tabular-nums text-navy-900 dark:text-white mt-1.5">
            {highestScore !== null ? highestScore : '—'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            {results.length > 0 ? `Dari ${results.length} simulasi selesai` : 'Belum ada simulasi'}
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

      {/* 5. Secondary Sections: Mastery Progress + Daily Challenge & Shortcuts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-navy-900 dark:text-white">
                Progres Belajar TWK, TIU, dan TKP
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
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {m.category}
                      </span>
                      <span className={`text-xs font-medium ${getMasteryTone(m.masteryLabel)}`}>
                        · {m.masteryLabel}
                      </span>
                    </div>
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

          <p className="pt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Status penguasaan: <strong>{insights.readinessLabel}</strong>
            {insights.readinessScorePercent > 0 ? ` (${insights.readinessScorePercent}%)` : ''} — {insights.readinessDisclaimer}
          </p>
        </div>

        <div className="lg:col-span-5 space-y-4">
          {/* Tantangan Soal Harian */}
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
              10 soal seimbang TWK, TIU, dan TKP yang menyesuaikan topik yang belum kamu kuasai.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('daily-challenge')}
              className="mt-4 w-full rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white px-4 py-2 text-xs font-semibold transition-colors"
            >
              {dailyDone ? 'Lihat Pembahasan Hari Ini' : 'Kerjakan Tantangan Harian'}
            </button>
          </div>

          {/* Buku Kesalahan & AI Tutor & Informasi CPNS */}
          <div className="grid grid-cols-1 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('mistakes')}
              className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-amber-300 dark:hover:border-amber-700 p-4 flex items-center justify-between gap-3 transition-colors"
            >
              <div className="flex items-start gap-3">
                <NotebookPen className="h-4.5 w-4.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-navy-900 dark:text-white">
                    Buku Kesalahan Saya
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {dueMistakesCount > 0
                      ? `${dueMistakesCount} soal perlu diulang hari ini`
                      : mistakeEntries.length > 0
                        ? `${mistakeEntries.length} catatan tersimpan`
                        : 'Otomatis mencatat soal keliru'}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('ai-tutor')}
              className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300 dark:hover:border-indigo-700 p-4 flex items-center justify-between gap-3 transition-colors"
            >
              <div className="flex items-start gap-3">
                <Bot className="h-4.5 w-4.5 text-indigo-700 dark:text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-navy-900 dark:text-white">AI Tutor</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tanya konsep sulit dengan pembahasan bertahap
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('cpns-info')}
              className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-300 dark:hover:border-blue-700 p-4 flex items-center justify-between gap-3 transition-colors"
            >
              <div className="flex items-start gap-3">
                <Newspaper className="h-4.5 w-4.5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-navy-900 dark:text-white">
                    Informasi CPNS Terbaru
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Regulasi resmi BKN & KemenPANRB 2024–2026
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
            </button>
          </div>
        </div>
      </section>

      {/* 6. Guided 8-Step Learning Roadmap (progressive disclosure) */}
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
                        · Sedang dianjurkan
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
      </section>
    </div>
  );
}
