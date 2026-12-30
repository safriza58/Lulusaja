import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  RefreshCw,
} from 'lucide-react';
import type { AppView, ExamCategory } from '../types';
import {
  addDaysToDateKey,
  computeSmartJourneyProgress,
  formatDateKey,
  generateDeterministicStudySchedule,
  rescheduleMissedActivities,
  type SmartLearningConfig,
  type SmartLevel,
  type StudyActivityItem,
  type TargetPlanDuration,
} from '../lib/smartLearning';

interface SmartLearningViewProps {
  initialTab?: 'journey' | 'calendar';
  config: SmartLearningConfig;
  activities: StudyActivityItem[];
  completedStepIds: string[];
  attemptsCount: number;
  resultsCount: number;
  completedModulesCount: number;
  flashcardsReviewedCount: number;
  gamesPlayedCount: number;
  weakCategory?: ExamCategory;
  onSaveConfig: (cfg: SmartLearningConfig, generated: StudyActivityItem[]) => void;
  onUpdateActivities: (next: StudyActivityItem[]) => void;
  onToggleJourneyStep: (stepId: string) => void;
  onNavigate: (view: AppView) => void;
}

const DAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function SmartLearningView({
  initialTab = 'journey',
  config,
  activities,
  completedStepIds,
  attemptsCount,
  resultsCount,
  completedModulesCount,
  flashcardsReviewedCount,
  gamesPlayedCount,
  weakCategory,
  onSaveConfig,
  onUpdateActivities,
  onToggleJourneyStep,
  onNavigate,
}: SmartLearningViewProps) {
  const todayKey = formatDateKey(new Date());
  const [tab, setTab] = useState<'journey' | 'calendar'>(initialTab);
  const [calendarMode, setCalendarMode] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [draftConfig, setDraftConfig] = useState<SmartLearningConfig>(config);
  const [rescheduleNotice, setRescheduleNotice] = useState('');
  const [showGenerator, setShowGenerator] = useState(activities.length === 0);

  const journey = useMemo(
    () =>
      computeSmartJourneyProgress({
        completedStepIds,
        attemptsCount,
        resultsCount,
        completedModulesCount,
        flashcardsReviewedCount,
        gamesPlayedCount,
      }),
    [completedStepIds, attemptsCount, resultsCount, completedModulesCount, flashcardsReviewedCount, gamesPlayedCount]
  );

  const completedJourneyCount = journey.filter((s) => s.completed).length;
  const missedCount = activities.filter((a) => !a.completed && a.dateKey < todayKey).length;
  const completedActCount = activities.filter((a) => a.completed).length;
  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysToDateKey(todayKey, i)),
    [todayKey]
  );

  const weekCompleted = activities.filter((a) => a.completed && weekDates.includes(a.dateKey)).length;
  const weekTotal = activities.filter((a) => weekDates.includes(a.dateKey)).length;

  const monthGrid = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const pad = first.getDay();
    const cells: { dateKey: string | null; day: number | null }[] = [];
    for (let i = 0; i < pad; i += 1) cells.push({ dateKey: null, day: null });
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({ dateKey: formatDateKey(new Date(year, month, d)), day: d });
    }
    return {
      label: now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
      cells,
    };
  }, []);

  const todayActivities = activities.filter((a) => a.dateKey === todayKey);

  function handleGeneratePlan(e: React.FormEvent) {
    e.preventDefault();
    const nextCfg: SmartLearningConfig = { ...draftConfig, startDate: todayKey };
    const generated = generateDeterministicStudySchedule(nextCfg, weakCategory);
    onSaveConfig(nextCfg, generated);
    setShowGenerator(false);
    setRescheduleNotice(`Jadwal belajar ${generated.length} aktivitas berhasil disusun secara deterministik.`);
    setTab('calendar');
  }

  function handleRescheduleMissed() {
    const { updated, movedCount } = rescheduleMissedActivities(activities, todayKey);
    onUpdateActivities(updated);
    setRescheduleNotice(
      movedCount > 0
        ? `${movedCount} aktivitas yang terlewat berhasil dipindahkan mulai hari ini tanpa menghapus progres selesai.`
        : 'Tidak ada aktivitas terlewat yang perlu dijadwalkan ulang.'
    );
  }

  function handleToggleActivity(id: string) {
    const next = activities.map((a) =>
      a.id === id
        ? { ...a, completed: !a.completed, completedAt: !a.completed ? new Date().toISOString() : undefined }
        : a
    );
    onUpdateActivities(next);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF]">
            Smart Learning · Belajar dari Nol · Penjadwalan Otomatis Lokal
          </p>
          <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
            {tab === 'journey' ? 'Peta Jalan 11 Tahap CPNS' : 'Jadwal & Kalender Belajar'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Seluruh rencana dan jadwal dihitung secara deterministik untuk memetakan progres belajar Anda. Pengingat bersifat dalam aplikasi.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 self-start">
          <button
            type="button"
            onClick={() => setTab('journey')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
              tab === 'journey'
                ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            11 Tahap Belajar
          </button>
          <button
            type="button"
            onClick={() => setTab('calendar')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
              tab === 'calendar'
                ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Kalender Belajar
          </button>
        </div>
      </div>

      {/* Top Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Tahap Selesai</p>
          <p className="text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] mt-1">
            {completedJourneyCount}/11
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Aktivitas Selesai</p>
          <p className="text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] mt-1">
            {completedActCount}/{activities.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Target Minggu Ini</p>
          <p className="text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] mt-1">
            {weekCompleted}/{weekTotal}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Aktivitas Terlewat</p>
          <p className={`text-2xl font-bold tabular-nums mt-1 ${missedCount > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-[#0F172A] dark:text-[#F8FAFC]'}`}>
            {missedCount}
          </p>
        </div>
      </section>

      {rescheduleNotice && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-xs font-medium text-emerald-900 dark:text-emerald-200">
          {rescheduleNotice}
        </div>
      )}

      {tab === 'journey' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
          {journey.map((step) => (
            <div
              key={step.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <button
                  type="button"
                  aria-label={step.completed ? `Tandai belum selesai: ${step.title}` : `Tandai selesai: ${step.title}`}
                  onClick={() => onToggleJourneyStep(step.id)}
                  className="mt-0.5 shrink-0 text-slate-400 hover:text-emerald-600 transition-colors"
                >
                  {step.completed ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Circle className="h-5 w-5" />
                  )}
                </button>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tahap {step.stepNumber} · {step.durationHint} · {step.completed ? 'Selesai' : 'Belum selesai'}
                  </p>
                  <h2 className="text-base font-bold text-navy-900 dark:text-white mt-0.5">
                    {step.title}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(step.targetView)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#0F766E] px-3.5 py-2 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                {step.actionLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </section>
      )}

      {tab === 'calendar' && (
        <div className="space-y-5">
          {/* Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1">
              {([
                { id: 'daily', label: 'Harian' },
                { id: 'weekly', label: 'Mingguan' },
                { id: 'monthly', label: 'Bulanan' },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCalendarMode(m.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                    calendarMode === m.id
                      ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-[#F8FAFC]'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {missedCount > 0 && (
                <button
                  type="button"
                  onClick={handleRescheduleMissed}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Jadwalkan Ulang ({missedCount})
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowGenerator((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap"
              >
                <Calendar className="h-3.5 w-3.5" />
                {showGenerator ? 'Tutup Pengaturan' : 'Atur / Buat Ulang Jadwal'}
              </button>
            </div>
          </div>

          {showGenerator && (
            <form
              onSubmit={handleGeneratePlan}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
            >
              <h2 className="text-base font-bold text-navy-900 dark:text-white">
                Generator Jadwal Belajar Personal
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label htmlFor="sl-level" className="block text-xs font-semibold mb-1.5">
                    Level Saat Ini
                  </label>
                  <select
                    id="sl-level"
                    value={draftConfig.level}
                    onChange={(e) => setDraftConfig({ ...draftConfig, level: e.target.value as SmartLevel })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  >
                    <option value="Beginner">Pemula (Beginner)</option>
                    <option value="Intermediate">Menengah (Intermediate)</option>
                    <option value="Advanced">Lanjutan (Advanced)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="sl-dur" className="block text-xs font-semibold mb-1.5">
                    Target Durasi Program
                  </label>
                  <select
                    id="sl-dur"
                    value={String(draftConfig.durationChoice)}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraftConfig({
                        ...draftConfig,
                        durationChoice: val === 'custom' ? 'custom' : (Number(val) as TargetPlanDuration),
                      });
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  >
                    <option value="7">7 Hari (Kilat)</option>
                    <option value="30">30 Hari (Fokus)</option>
                    <option value="60">60 Hari (Mantap)</option>
                    <option value="90">90 Hari (Menyeluruh)</option>
                    <option value="custom">Pilih Tanggal Target</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="sl-min" className="block text-xs font-semibold mb-1.5">
                    Durasi per Hari (menit)
                  </label>
                  <input
                    id="sl-min"
                    type="number"
                    min={15}
                    max={180}
                    step={5}
                    value={draftConfig.dailyMinutes}
                    onChange={(e) => setDraftConfig({ ...draftConfig, dailyMinutes: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
                  />
                </div>

                {draftConfig.durationChoice === 'custom' && (
                  <div>
                    <label htmlFor="sl-date" className="block text-xs font-semibold mb-1.5">
                      Tanggal Target Ujian
                    </label>
                    <input
                      id="sl-date"
                      type="date"
                      required
                      min={addDaysToDateKey(todayKey, 3)}
                      value={draftConfig.customTargetDate || addDaysToDateKey(todayKey, 30)}
                      onChange={(e) => setDraftConfig({ ...draftConfig, customTargetDate: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pengingat belajar hanya tersedia di dalam aplikasi (tidak mengirim email atau WhatsApp otomatis).
                  {weakCategory ? ` Prioritas awal diarahkan ke ${weakCategory}.` : ''}
                </p>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-700 hover:bg-emerald-600 px-5 py-2 text-xs font-semibold text-white whitespace-nowrap"
                >
                  Susun Jadwal Belajar
                </button>
              </div>
            </form>
          )}

          {activities.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center">
              <p className="text-sm font-semibold text-navy-900 dark:text-white">
                Belum ada jadwal belajar aktif
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Gunakan formulir di atas untuk membuat rencana 7, 30, 60, atau 90 hari sesuai waktu luang Anda.
              </p>
            </div>
          ) : calendarMode === 'daily' ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
              <div className="px-5 py-4 flex items-center justify-between">
                <h3 className="text-sm font-bold text-navy-900 dark:text-white">
                  Agenda Hari Ini ({todayKey})
                </h3>
                <span className="text-xs tabular-nums text-slate-500">
                  {todayActivities.filter((a) => a.completed).length}/{todayActivities.length} selesai
                </span>
              </div>
              {todayActivities.length === 0 ? (
                <p className="p-6 text-sm text-slate-500">Tidak ada aktivitas terjadwal untuk hari ini.</p>
              ) : (
                todayActivities.map((act) => (
                  <div key={act.id} className="p-5 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        aria-label={act.completed ? `Batalkan selesai ${act.title}` : `Tandai selesai ${act.title}`}
                        onClick={() => handleToggleActivity(act.id)}
                        className="mt-0.5 shrink-0"
                      >
                        {act.completed ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        ) : (
                          <Circle className="h-5 w-5 text-slate-400" />
                        )}
                      </button>
                      <div>
                        <p className={`text-sm font-semibold ${act.completed ? 'line-through text-slate-400' : 'text-navy-900 dark:text-white'}`}>
                          {act.title}
                        </p>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 tabular-nums">
                          <Clock className="h-3 w-3" /> {act.durationMinutes} mnt · {act.category}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(act.targetView)}
                      className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap"
                    >
                      Buka →
                    </button>
                  </div>
                ))
              )}
            </div>
          ) : calendarMode === 'weekly' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {weekDates.map((dk) => {
                const dayItems = activities.filter((a) => a.dateKey === dk);
                const isToday = dk === todayKey;
                return (
                  <div
                    key={dk}
                    className={`rounded-xl border p-4 bg-white dark:bg-slate-900 ${
                      isToday
                        ? 'border-[#0F766E] dark:border-[#2DD4BF]'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums mb-3">
                      {dk} {isToday ? '· Hari Ini' : ''}
                    </p>
                    {dayItems.length === 0 ? (
                      <p className="text-xs text-slate-400">Istirahat / belum ada agenda.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {dayItems.map((act) => (
                          <div key={act.id} className="flex items-start gap-2 text-xs">
                            <button
                              type="button"
                              aria-label={act.completed ? `Batalkan ${act.title}` : `Selesaikan ${act.title}`}
                              onClick={() => handleToggleActivity(act.id)}
                              className="mt-0.5 shrink-0"
                            >
                              {act.completed ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              ) : (
                                <Circle className="h-4 w-4 text-slate-400" />
                              )}
                            </button>
                            <div className="min-w-0 flex-1">
                              <p className={`font-medium leading-snug ${act.completed ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'}`}>
                                {act.title}
                              </p>
                              <p className="text-[11px] text-slate-500 tabular-nums">
                                {act.durationMinutes} mnt · {act.category}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-4 capitalize">
                {monthGrid.label}
              </h3>
              <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-semibold text-slate-500 mb-2">
                {DAY_LABELS.map((l) => (
                  <div key={l}>{l}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {monthGrid.cells.map((cell, idx) => {
                  if (!cell.dateKey) return <div key={`pad-${idx}`} className="h-14 sm:h-16" />;
                  const items = activities.filter((a) => a.dateKey === cell.dateKey);
                  const done = items.filter((a) => a.completed).length;
                  const missed = items.filter((a) => !a.completed && a.dateKey < todayKey).length;
                  const isToday = cell.dateKey === todayKey;
                  return (
                    <div
                      key={cell.dateKey}
                      className={`h-14 sm:h-16 rounded-lg border p-1.5 flex flex-col justify-between text-left ${
                        isToday
                          ? 'border-[#0F766E] bg-[#F0FDFA] dark:border-[#2DD4BF] dark:bg-[#0F766E]/20'
                          : 'border-slate-100 dark:border-slate-800'
                      }`}
                    >
                      <span className="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                        {cell.day}
                      </span>
                      {items.length > 0 && (
                        <span
                          className={`text-[10px] tabular-nums truncate ${
                            done === items.length
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : missed > 0
                                ? 'text-amber-700 dark:text-amber-400 font-semibold'
                                : 'text-slate-500'
                          }`}
                        >
                          {done}/{items.length}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
