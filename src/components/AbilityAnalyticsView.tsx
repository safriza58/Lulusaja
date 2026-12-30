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
  darkMode?: boolean;
}

function statusClass(status: AbilityStatus): string {
  if (status === 'Dikuasai') return 'text-[#059669] dark:text-[#34D399]';
  if (status === 'Berkembang') return 'text-[#0F766E] dark:text-[#2DD4BF]';
  if (status === 'Perlu Penguatan') return 'text-[#DC2626] dark:text-[#F87171]';
  return 'text-[#64748B] dark:text-[#94A3B8]';
}

export function AbilityAnalyticsView({
  questions,
  attempts,
  results,
  insights,
  darkMode = false,
}: AbilityAnalyticsViewProps) {
  const [catFilter, setCatFilter] = useState<'ALL' | ExamCategory>('ALL');
  const tickColor = darkMode ? '#CBD5E1' : '#475569';
  const gridColor = darkMode ? '#273244' : '#E2E8F0';
  const barColor = darkMode ? '#14B8A6' : '#0F766E';
  const lineColor = darkMode ? '#34D399' : '#059669';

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
        <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#0F766E] dark:text-[#2DD4BF]">
          Analitik Deterministik · Data Riil Pengguna
        </p>
        <h1 className="font-heading text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
          Statistik &amp; Peta Kemampuan
        </h1>
        <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
          Evaluasi tren skor, waktu jawab, tingkat kesulitan, dan topik yang belum dinilai secara jujur tanpa skor rekaan.
        </p>
      </div>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-4">
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">Total Percobaan Dinilai</p>
          <p className="text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] mt-1">
            {report.totalAttempts}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-4">
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">Rata-rata Waktu Jawab</p>
          <p className="text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] mt-1">
            {report.avgAnswerSeconds !== null ? `${report.avgAnswerSeconds} dtk` : '—'}
          </p>
          <p className="text-[11px] text-[#0F766E] dark:text-[#2DD4BF] mt-0.5">Target CAT: ≤ 54 dtk/soal</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-4">
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">Konsistensi 14 Hari</p>
          <p className="text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] mt-1">
            {report.consistencyDaysLast14}/14 hari
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-4">
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">Topik Dikuasai / Lemah</p>
          <p className="text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] mt-1">
            {masteredCount} / {weakCount}
          </p>
        </div>
      </section>

      {/* Time Management Advice */}
      <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5">
        <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Saran Manajemen Waktu
        </h2>
        <p className="text-xs text-[#334155] dark:text-[#CBD5E1] mt-1.5 leading-relaxed">
          {report.timeManagementAdvice}
        </p>
        {insights?.readinessLabel && (
          <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-2">
            Status saat ini: <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{insights.readinessLabel}</strong> — {insights.readinessDisclaimer}
          </p>
        )}
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5">
          <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-4">
            Aktivitas Latihan 7 Hari Terakhir
          </h2>
          {attempts.length === 0 ? (
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] py-14 text-center">
              Belum cukup data latihan untuk menampilkan grafik tren harian.
            </p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: '1px solid #273244',
                      borderRadius: '10px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="attempts" name="Jumlah Soal" fill={barColor} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5">
          <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-4">
            Tren Skor Simulasi CAT
          </h2>
          {report.examScoreTrend.length === 0 ? (
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] py-14 text-center">
              Selesaikan minimal satu simulasi CAT untuk memantau tren skor ujian.
            </p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={report.examScoreTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: '1px solid #273244',
                      borderRadius: '10px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="totalScore" name="Skor Total" stroke={lineColor} strokeWidth={2.5} dot={{ r: 4 }} />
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
