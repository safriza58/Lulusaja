import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { ExamCategory, ExamResultSummary, PracticeAttempt, Question, StudyInsights } from '../types';
import {
  buildAdvancedAnalyticsReport,
  buildStudentAbilityMap,
  type AbilityStatus,
} from '../lib/smartLearning';

interface AbilityAnalyticsViewProps {
  questions: Question[];
  attempts: PracticeAttempt[];
  results: ExamResultSummary[];
  insights?: StudyInsights;
}

function statusClass(status: AbilityStatus): string {
  if (status === 'Dikuasai') return 'text-emerald-700 dark:text-emerald-400';
  if (status === 'Berkembang') return 'text-blue-700 dark:text-blue-400';
  if (status === 'Perlu Penguatan') return 'text-red-700 dark:text-red-400';
  return 'text-slate-500 dark:text-slate-400';
}

export function AbilityAnalyticsView({
  questions,
  attempts,
  results,
  insights,
}: AbilityAnalyticsViewProps) {
  const [catFilter, setCatFilter] = useState<'ALL' | ExamCategory>('ALL');

  const abilityMap = useMemo(
    () => buildStudentAbilityMap(questions, attempts, results),
    [questions, attempts, results]
  );
  const report = useMemo(
    () => buildAdvancedAnalyticsReport(attempts, results),
    [attempts, results]
  );

  const visibleAbility = abilityMap.filter((row) =>
    catFilter === 'ALL' ? true : row.category === catFilter
  );

  const masteredCount = abilityMap.filter((a) => a.status === 'Dikuasai').length;
  const weakCount = abilityMap.filter((a) => a.status === 'Perlu Penguatan').length;
  const developingCount = abilityMap.filter((a) => a.status === 'Berkembang').length;
  const unassessedCount = abilityMap.filter((a) => a.status === 'Belum Dinilai').length;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
          Analitik Deterministik · Data Riil Pengguna
        </p>
        <h1 className="text-2xl font-bold text-navy-900 dark:text-white mt-0.5">
          Statistik & Peta Kemampuan
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Evaluasi tren skor, waktu jawab, tingkat kesulitan, dan topik yang belum dinilai secara jujur tanpa skor rekaan.
        </p>
      </div>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Percobaan Dinilai</p>
          <p className="text-2xl font-bold tabular-nums text-navy-900 dark:text-white mt-1">
            {report.totalAttempts}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Rata-rata Waktu Jawab</p>
          <p className="text-2xl font-bold tabular-nums text-navy-900 dark:text-white mt-1">
            {report.avgAnswerSeconds !== null ? `${report.avgAnswerSeconds} dtk` : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Konsistensi 14 Hari</p>
          <p className="text-2xl font-bold tabular-nums text-navy-900 dark:text-white mt-1">
            {report.consistencyDaysLast14}/14 hari
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Topik Dikuasai / Lemah</p>
          <p className="text-2xl font-bold tabular-nums text-navy-900 dark:text-white mt-1">
            {masteredCount} / {weakCount}
          </p>
        </div>
      </section>

      {/* Time Management Advice */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <h2 className="text-sm font-bold text-navy-900 dark:text-white">
          Saran Manajemen Waktu
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
          {report.timeManagementAdvice}
        </p>
        {insights?.readinessLabel && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
            Status saat ini: <strong>{insights.readinessLabel}</strong> — {insights.readinessDisclaimer}
          </p>
        )}
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="text-sm font-bold text-navy-900 dark:text-white mb-4">
            Aktivitas Latihan 7 Hari Terakhir
          </h2>
          {attempts.length === 0 ? (
            <p className="text-xs text-slate-500 py-14 text-center">
              Belum cukup data latihan untuk menampilkan grafik tren harian.
            </p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="attempts" name="Jumlah Soal" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="text-sm font-bold text-navy-900 dark:text-white mb-4">
            Tren Skor Simulasi CAT
          </h2>
          {report.examScoreTrend.length === 0 ? (
            <p className="text-xs text-slate-500 py-14 text-center">
              Selesaikan minimal satu simulasi CAT untuk memantau tren skor ujian.
            </p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={report.examScoreTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="totalScore" name="Skor Total" stroke="#059669" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Difficulty & Slow Questions */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="text-sm font-bold text-navy-900 dark:text-white mb-3">
            Akurasi per Tingkat Kesulitan
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {report.difficultyBreakdown.map((d) => (
              <div key={d.difficulty} className="py-2.5 flex items-center justify-between tabular-nums">
                <span className="font-semibold text-navy-900 dark:text-white">{d.difficulty}</span>
                <span className="text-slate-600 dark:text-slate-300">
                  {d.attempts > 0 ? `${d.accuracyPercent}% · ${d.attempts} soal` : 'Belum dinilai'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="text-sm font-bold text-navy-900 dark:text-white mb-3">
            Konsep Paling Sering Keliru & Soal Lambat
          </h2>
          {report.frequentlyIncorrectConcepts.length === 0 && report.slowQuestions.length === 0 ? (
            <p className="text-xs text-slate-500 py-6">
              Belum ada pola kesalahan berulang atau soal lambat (&ge; 75 detik) yang tercatat.
            </p>
          ) : (
            <div className="space-y-3 text-xs">
              {report.frequentlyIncorrectConcepts.slice(0, 4).map((c) => (
                <div key={`${c.category}-${c.subcategory}`} className="flex items-center justify-between tabular-nums">
                  <span className="text-navy-900 dark:text-white font-medium">
                    {c.category} · {c.subcategory}
                  </span>
                  <span className="text-red-700 dark:text-red-400 font-semibold">
                    {c.wrongCount}x keliru
                  </span>
                </div>
              ))}
              {report.slowQuestions.slice(0, 3).map((sq) => (
                <div key={sq.questionId} className="flex items-center justify-between tabular-nums pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">
                    Soal lambat · {sq.category} ({sq.subcategory})
                  </span>
                  <span className="text-amber-700 dark:text-amber-400 font-semibold">
                    {sq.timeSpentSeconds} dtk
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Student Ability Map */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-navy-900 dark:text-white">
              Peta Kemampuan Siswa per Submateri
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              Dikuasai {masteredCount} · Berkembang {developingCount} · Perlu Penguatan {weakCount} · Belum Dinilai {unassessedCount}
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 self-start">
            {(['ALL', 'TWK', 'TIU', 'TKP'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCatFilter(c)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  catFilter === c
                    ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {c === 'ALL' ? 'Semua' : c}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {visibleAbility.map((row) => (
            <div
              key={`${row.category}-${row.subcategory}`}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-navy-900 dark:text-white">
                  {row.category} · {row.subcategory}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {row.recommendation}
                </p>
              </div>
              <div className="text-left sm:text-right shrink-0 tabular-nums">
                <p className={`text-xs font-semibold ${statusClass(row.status)}`}>
                  {row.status}
                </p>
                <p className="text-[11px] text-slate-500">
                  {row.accuracyPercent !== null ? `${row.accuracyPercent}% · ${row.attempts} soal` : '0 percobaan'}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
