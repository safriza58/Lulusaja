import { useEffect, useState } from 'react';
import {
  Bookmark,
  Crown,
  Search,
  Trophy,
  Trash2,
  CheckCircle2,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type {
  ExamCategory,
  ExamPackage,
  ExamResultSummary,
  LeaderboardEntry,
  NotificationPreferences,
  PracticeAttempt,
  Question,
  StudyInsights,
  UserProfileData,
} from '../types';
import { computeMasteryStats, generateAdaptiveRecommendations } from '../lib/recommendations';
import { formatDurationMMSS, sortLeaderboardEntries } from '../lib/scoring';
import { OwnerProfileCard } from './OwnerControlsPanel';
import type { ResolvedEntitlement } from '../lib/entitlements';

// 1. Bank Soal
export function QuestionBankView({
  questions,
  bookmarkedIds,
  onToggleBookmark,
  onOpenPractice,
}: {
  questions: Question[];
  bookmarkedIds: string[];
  onToggleBookmark: (id: string) => void;
  onOpenPractice: (id: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState<'ALL' | ExamCategory>('ALL');

  const filtered = questions.filter((q) => {
    if (cat !== 'ALL' && q.category !== cat) return false;
    if (search.trim()) {
      const needle = search.toLowerCase();
      return (
        q.prompt.toLowerCase().includes(needle) ||
        q.subcategory.toLowerCase().includes(needle)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 dark:text-white">Bank Soal</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Jelajahi seluruh {questions.length} butir soal terverifikasi berdasarkan kategori, submateri, dan tingkat kesulitan.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kata kunci soal atau submateri..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 self-start">
          {(['ALL', 'TWK', 'TIU', 'TKP'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                cat === c
                  ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {c === 'ALL' ? 'Semua' : c}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            Tidak ada soal ditemukan. Coba ubah kata kunci pencarian.
          </p>
        ) : (
          filtered.map((q) => {
            const saved = bookmarkedIds.includes(q.id);
            return (
              <div key={q.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                    <span className="font-semibold text-[#0F766E] dark:text-[#2DD4BF]">{q.category}</span> · {q.subcategory} · {q.difficulty} · {q.status}
                  </p>
                  <p className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] line-clamp-2">
                    {q.prompt}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    aria-label={saved ? 'Hapus dari soal tersimpan' : 'Simpan soal'}
                    onClick={() => onToggleBookmark(q.id)}
                    className={`rounded-lg border p-2 ${
                      saved
                        ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/50 text-amber-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    <Bookmark className="h-4 w-4" fill={saved ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPractice(q.id)}
                    className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    Kerjakan
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// 2. Tryout Nasional
export function TryoutsView({
  packages,
  onStartPackage,
}: {
  packages: ExamPackage[];
  onStartPackage: (id: string) => void;
}) {
  const [filter, setFilter] = useState('ALL');
  const visible = packages.filter((p) => {
    if (filter === 'FREE') return !p.isPremium;
    if (filter === 'PREMIUM') return p.isPremium;
    if (filter === 'SPECIAL') return p.type === 'Spesialis';
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">Tryout Nasional & Paket Ujian</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Pilih paket tryout gratis, harian, spesialis kategori, atau format referensi SKD lengkap.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 self-start">
          {[
            { id: 'ALL', label: 'Semua' },
            { id: 'FREE', label: 'Gratis' },
            { id: 'SPECIAL', label: 'Spesialis' },
            { id: 'PREMIUM', label: 'Premium' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                filter === t.id
                  ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-[#F8FAFC]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {visible.map((pkg) => (
          <div
            key={pkg.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between"
          >
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                {pkg.type} · {pkg.categoryFocus} · {pkg.scheduleLabel}
              </p>
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-2">{pkg.title}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
                {pkg.description}
              </p>
              <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                TWK {pkg.countsByCategory.TWK} · TIU {pkg.countsByCategory.TIU} · TKP {pkg.countsByCategory.TKP}
              </p>
            </div>
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {pkg.durationMinutes} menit · Maks {pkg.maxAttempts}x coba
              </span>
              <button
                type="button"
                onClick={() => onStartPackage(pkg.id)}
                className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-4 py-2 text-xs font-semibold text-white"
              >
                Ikuti Tryout
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// 3. Statistik Belajar
export function AnalyticsView({
  attempts,
  results,
  mistakeIds,
  insights,
}: {
  attempts: PracticeAttempt[];
  results: ExamResultSummary[];
  mistakeIds: string[];
  insights?: StudyInsights;
}) {
  const mastery = computeMasteryStats(attempts, results);
  const recs = generateAdaptiveRecommendations(attempts, results, mistakeIds);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">Statistik Belajar & Analitik</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Rekomendasi adaptif dihitung transparan dari riwayat pengerjaan dan akurasi nyatamu.
        </p>
      </div>

      {insights && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Estimasi Kesiapan</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC] mt-1">
              {insights.readinessScorePercent > 0 ? `${insights.readinessScorePercent}%` : '—'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{insights.readinessLabel}</p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Rata-rata Waktu Jawab</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC] mt-1">
              {insights.averageResponseSeconds !== null ? `${insights.averageResponseSeconds} dtk` : '—'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Dari simulasi CAT tersimpan (target &le; 54 dtk)</p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Kesalahan Berulang</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400 mt-1">
              {insights.repeatedMistakeCount}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Perlu fokus penguatan</p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Konsistensi 7 Hari</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
              {insights.activeDaysLast7}/7 <span className="text-xs font-normal text-slate-400">hari</span>
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{insights.consistencyLabel}</p>
          </div>
        </div>
      )}

      {insights && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2 text-xs">
          <p className="text-slate-700 dark:text-slate-200">
            <strong>Rekomendasi Harian:</strong> {insights.dailyRecommendation}
          </p>
          <p className="text-slate-700 dark:text-slate-200">
            <strong>Rekomendasi Mingguan:</strong> {insights.weeklyRecommendation}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">{insights.readinessDisclaimer}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-4">
            Akurasi per Kategori (%)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mastery}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.25} />
                <XAxis dataKey="category" tick={{ fill: '#94A3B8', fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="accuracyPercent" name="Akurasi (%)" fill="#0F766E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Level Adaptif yang Disarankan
          </h2>
          {mastery.map((m) => (
            <div
              key={m.category}
              className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex items-center justify-between"
            >
              <div>
                <p className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{m.category}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {m.correct} tepat dari {m.attempted} soal
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                  {m.recommendedDifficulty}
                </p>
                <p className="text-xs font-mono tabular-nums text-slate-500">{m.accuracyPercent}%</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h2 className="text-base font-bold text-navy-900 dark:text-white mb-4">
          Prioritas Latihan Berikutnya
        </h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {recs.map((r) => (
            <div key={r.title} className="py-3">
              <p className="text-xs text-slate-500">Prioritas {r.priority} · {r.category} · {r.subcategory}</p>
              <p className="text-sm font-semibold text-navy-900 dark:text-white mt-0.5">{r.title}</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{r.reason}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// 4. Riwayat Ujian
export function HistoryView({
  results,
  onOpenReview,
  onStartCat,
}: {
  results: ExamResultSummary[];
  onOpenReview: (r: ExamResultSummary) => void;
  onStartCat: () => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 dark:text-white">Riwayat Ujian</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Catatan lengkap setiap simulasi CAT yang pernah Anda selesaikan.
        </p>
      </div>

      {results.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center">
          <p className="font-semibold text-navy-900 dark:text-white mb-1">Belum ada riwayat ujian</p>
          <p className="text-sm text-slate-500 mb-5">Mulai simulasi pertamamu untuk melihat evaluasi otomatis.</p>
          <button
            type="button"
            onClick={onStartCat}
            className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Mulai Simulasi CAT
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-5 py-3.5">Paket</th>
                <th className="px-4 py-3.5 text-right">TWK</th>
                <th className="px-4 py-3.5 text-right">TIU</th>
                <th className="px-4 py-3.5 text-right">TKP</th>
                <th className="px-4 py-3.5 text-right">Total</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {results.map((r) => (
                <tr key={r.resultId}>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{r.packageTitle}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(r.completedAt).toLocaleDateString('id-ID')} · {formatDurationMMSS(r.timeTakenSeconds)}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums">{r.categories.TWK.score}</td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums">{r.categories.TIU.score}</td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums">{r.categories.TKP.score}</td>
                  <td className="px-4 py-3.5 text-right font-mono font-bold tabular-nums">{r.totalScore}/{r.maxScore}</td>
                  <td className="px-4 py-3.5 text-xs font-semibold">
                    <span className={r.overallPassed ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>
                      {r.overallPassed ? 'Lulus PG' : 'Belum PG'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenReview(r)}
                      className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline"
                    >
                      Pembahasan
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// 5. Peringkat (NO fabricated participants)
export function LeaderboardView({
  entries,
  profile,
}: {
  entries: LeaderboardEntry[];
  profile: UserProfileData;
}) {
  const [scope, setScope] = useState<'ALL' | 'PROVINCE'>('ALL');
  const sorted = sortLeaderboardEntries(
    entries.filter((e) => {
      if (!e.isPublic) return false;
      if (scope === 'PROVINCE' && profile.province) {
        return e.province.toLowerCase() === profile.province.toLowerCase();
      }
      return true;
    })
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white">Peringkat Tryout</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Hanya menampilkan hasil simulasi nyata dari pengguna yang memilih tampil secara publik. Aturan tie-breaking: Total Skor → TKP → TIU → TWK → Waktu tercepat.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 self-start">
          <button
            type="button"
            onClick={() => setScope('ALL')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              scope === 'ALL' ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Nasional
          </button>
          <button
            type="button"
            onClick={() => setScope('PROVINCE')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              scope === 'PROVINCE' ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Provinsi Saya
          </button>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center">
          <Trophy className="h-8 w-8 text-slate-400 mx-auto mb-3" />
          <p className="font-semibold text-navy-900 dark:text-white mb-1">
            Belum ada entri peringkat publik
          </p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Kami tidak menampilkan peserta maupun skor fiktif. Selesaikan simulasi CAT dengan opsi tampil publik aktif di Pengaturan agar hasilmu tercatat di sini.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-5 py-3">Peringkat</th>
                <th className="px-4 py-3">Nama Publik</th>
                <th className="px-4 py-3">Wilayah</th>
                <th className="px-4 py-3 text-right">TWK</th>
                <th className="px-4 py-3 text-right">TIU</th>
                <th className="px-4 py-3 text-right">TKP</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sorted.map((entry, idx) => (
                <tr key={entry.id}>
                  <td className="px-5 py-3 font-mono font-bold tabular-nums">#{idx + 1}</td>
                  <td className="px-4 py-3 font-semibold text-navy-900 dark:text-white">{entry.publicName}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{entry.city || entry.province || 'Indonesia'}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{entry.twkScore}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{entry.tiuScore}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{entry.tkpScore}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">{entry.totalScore}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// 6. Soal Tersimpan
export function BookmarksView({
  questions,
  bookmarkedIds,
  onToggleBookmark,
  onOpenPractice,
}: {
  questions: Question[];
  bookmarkedIds: string[];
  onToggleBookmark: (id: string) => void;
  onOpenPractice: (id: string) => void;
}) {
  const saved = questions.filter((q) => bookmarkedIds.includes(q.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 dark:text-white">Soal Tersimpan</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Daftar soal yang Anda tandai untuk dipelajari kembali menjelang simulasi.
        </p>
      </div>

      {saved.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center">
          <Bookmark className="h-8 w-8 text-slate-400 mx-auto mb-3" />
          <p className="font-semibold text-navy-900 dark:text-white mb-1">Belum ada soal tersimpan</p>
          <p className="text-sm text-slate-500">Klik tombol Simpan pada Latihan Soal atau Bank Soal untuk menambah daftar ini.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {saved.map((q) => (
            <div
              key={q.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-xs text-slate-500 mb-1">
                  {q.category} · {q.subcategory} · {q.difficulty}
                </p>
                <p className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] line-clamp-2">{q.prompt}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenPractice(q.id)}
                  className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  Buka
                </button>
                <button
                  type="button"
                  aria-label="Hapus dari bookmark"
                  onClick={() => onToggleBookmark(q.id)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-500 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 7. Paket Premium + Midtrans readiness check
export function PricingView({
  entitlement,
  ownerEmail,
  onOpenAdmin,
}: {
  entitlement?: ResolvedEntitlement;
  ownerEmail?: string;
  onOpenAdmin?: () => void;
} = {}) {
  const [status, setStatus] = useState<{
    configured: boolean;
    mode: string;
    supportedChannels: string[];
    message: string;
  } | null>(null);

  useEffect(() => {
    fetch('/api/payments/midtrans/status')
      .then((r) => r.json())
      .then((d) => setStatus(d))
      .catch(() => setStatus(null));
  }, []);

  if (entitlement?.isSuperAdmin && !entitlement.isPreviewMode) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Status Akses Pemilik LulusAja
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Akun Anda memiliki akses penuh permanen tanpa memerlukan pembayaran atau langganan.
            </p>
          </div>
          {onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
            >
              Kelola Kontrol Admin &amp; Owner
            </button>
          )}
        </div>
        <OwnerProfileCard entitlement={entitlement} ownerEmail={ownerEmail || ''} />
      </div>
    );
  }

  const plans = [
    {
      name: 'Gratis',
      price: 'Rp0',
      period: 'Selamanya',
      desc: 'Mulai membangun kebiasaan belajar terstruktur.',
      features: ['Maksimal 10 soal latihan per hari', 'Modul fondasi SKD', 'Simulasi CAT kilat & harian', 'Buku Kesalahan dasar'],
    },
    {
      name: 'Premium',
      price: 'Rp49.000',
      period: '/ bulan',
      desc: 'Persiapan intensif dengan bank soal lengkap, simulasi 110 soal, dan analitik mendalam.',
      features: ['Latihan soal harian tanpa batas', 'Bank soal & tryout lengkap 110 soal', 'Analitik kelemahan & pace waktu per submateri', 'Buku Kesalahan & rekomendasi belajar personal'],
      highlight: true,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 dark:text-white flex items-center gap-2">
          <Crown className="h-6 w-6 text-amber-500" />
          Paket Langganan
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Pilih antara akses Gratis atau Premium untuk persiapan SKD menyeluruh.
        </p>
      </div>

      {status && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 flex items-start gap-3 text-xs text-slate-700 dark:text-slate-300">
          <Info className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-navy-900 dark:text-white mb-0.5">
              Status Pembayaran: {status.configured ? `Aktif (${status.mode})` : 'Menunggu Konfigurasi Kredensial'}
            </p>
            <p>{status.message}</p>
            <p className="mt-1 text-slate-500">
              Kanal didukung: {status.supportedChannels.join(' · ')}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
        {plans.map((p) => (
          <div
            key={p.name}
            className={`rounded-2xl border bg-white dark:bg-slate-900 p-6 flex flex-col justify-between ${
              p.highlight ? 'border-2 border-[#0F766E] dark:border-[#2DD4BF]' : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <div>
              <h2 className="text-lg font-bold text-navy-900 dark:text-white">{p.name}</h2>
              <p className="text-xs text-slate-500 mt-1">{p.desc}</p>
              <p className="text-3xl font-extrabold font-mono tabular-nums text-navy-900 dark:text-white mt-5 mb-5">
                {p.price} <span className="text-xs font-normal text-slate-500">{p.period}</span>
              </p>
              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              disabled={p.name !== 'Gratis' && !status?.configured}
              className={`mt-6 w-full rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                p.name === 'Gratis'
                  ? 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  : 'bg-[#0F766E] hover:bg-[#115E59] text-white disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500'
              }`}
            >
              {p.name === 'Gratis'
                ? 'Paket Aktif Saat Ini'
                : status?.configured
                  ? 'Pilih Paket Premium'
                  : 'Menunggu Konfigurasi Pembayaran'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// 8. Pengaturan
export function SettingsView({
  profile,
  entitlement,
  darkMode,
  notificationPrefs,
  onToggleDark,
  onSaveProfile,
  onUpdateNotificationPrefs,
  onOpenOnboarding,
  onResetLocalData,
}: {
  profile: UserProfileData;
  entitlement?: ResolvedEntitlement;
  darkMode: boolean;
  notificationPrefs?: NotificationPreferences;
  onToggleDark: () => void;
  onSaveProfile: (updated: Partial<UserProfileData>) => void;
  onUpdateNotificationPrefs?: (prefs: NotificationPreferences) => void;
  onOpenOnboarding?: () => void;
  onResetLocalData: () => void;
}) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [province, setProvince] = useState(profile.province);
  const [city, setCity] = useState(profile.city);
  const [targetFormation, setTargetFormation] = useState(profile.targetFormation);
  const [dailyGoalQuestions, setDailyGoalQuestions] = useState(profile.dailyGoalQuestions);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(profile.dailyGoalMinutes);
  const [leaderboardOptIn, setLeaderboardOptIn] = useState(profile.leaderboardOptIn);
  const [savedToast, setSavedToast] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSaveProfile({
      displayName: displayName.trim() || profile.displayName,
      province: province.trim(),
      city: city.trim(),
      targetFormation: targetFormation.trim(),
      dailyGoalQuestions: Math.max(5, Math.min(200, Number(dailyGoalQuestions) || 15)),
      dailyGoalMinutes: Math.max(10, Math.min(300, Number(dailyGoalMinutes) || 45)),
      leaderboardOptIn,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 dark:text-white">Pengaturan Akun & Privasi</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Kelola profil belajar, target harian, privasi peringkat publik, serta tampilan aplikasi.
        </p>
      </div>

      {entitlement?.isSuperAdmin && (
        <OwnerProfileCard entitlement={entitlement} ownerEmail={profile.email} />
      )}

      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Nama Tampilan
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Target Formasi
            </label>
            <input
              type="text"
              value={targetFormation}
              onChange={(e) => setTargetFormation(e.target.value)}
              placeholder="Contoh: Analis Kebijakan Ahli Pertama"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Provinsi
            </label>
            <input
              type="text"
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              placeholder="Contoh: Jawa Barat"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Kota / Kabupaten
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Contoh: Bandung"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Target Soal Harian
            </label>
            <input
              type="number"
              min={5}
              max={200}
              value={dailyGoalQuestions}
              onChange={(e) => setDailyGoalQuestions(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Target Menit Harian
            </label>
            <input
              type="number"
              min={10}
              max={300}
              value={dailyGoalMinutes}
              onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>

        <label className="flex items-start gap-3 pt-2 cursor-pointer">
          <input
            type="checkbox"
            checked={leaderboardOptIn}
            onChange={(e) => setLeaderboardOptIn(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#0F766E] text-[#0F766E]"
          />
          <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <strong>Tampilkan di Peringkat Publik:</strong> Hanya nama tampilan, kota/provinsi, dan skor simulasi yang terlihat publik. Alamat email dan data sensitif tidak pernah dibagikan.
          </span>
        </label>

        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onToggleDark}
            className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline"
          >
            Tampilan: {darkMode ? 'Mode Gelap (ubah ke Terang)' : 'Mode Terang (ubah ke Gelap)'}
          </button>
          <button
            type="submit"
            className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-5 py-2 text-sm font-semibold text-white"
          >
            Simpan Pengaturan
          </button>
        </div>
        {savedToast && (
          <p className="text-xs font-semibold text-emerald-600">Pengaturan berhasil diperbarui.</p>
        )}
      </form>

      {notificationPrefs && onUpdateNotificationPrefs && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
          <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Preferensi Notifikasi
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Atur jenis pemberitahuan yang ingin kamu terima di pusat notifikasi LulusAja.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1">
            {(
              [
                { key: 'newQuestions', label: 'Soal baru dipublikasikan' },
                { key: 'newTryouts', label: 'Paket tryout baru' },
                { key: 'officialAnnouncements', label: 'Pengumuman resmi CPNS' },
                { key: 'learningReminders', label: 'Pengingat belajar harian' },
                { key: 'dailyChallenge', label: 'Tantangan Soal Harian tersedia' },
                { key: 'achievements', label: 'Pencapaian & lencana belajar' },
              ] as { key: keyof NotificationPreferences; label: string }[]
            ).map((item) => (
              <label
                key={item.key}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 p-3 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={notificationPrefs[item.key]}
                  onChange={(e) =>
                    onUpdateNotificationPrefs({
                      ...notificationPrefs,
                      [item.key]: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-slate-300 accent-[#0F766E] text-[#0F766E]"
                />
                <span className="text-slate-700 dark:text-slate-200">{item.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {onOpenOnboarding && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Preferensi Awal & Tes Diagnostik
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Perbarui level kesiapan, target ujian, durasi harian, atau ulangi tes diagnostik 5 soal.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenOnboarding}
            className="rounded-lg border border-[#0F766E] text-[#0F766E] dark:border-[#2DD4BF] dark:text-[#2DD4BF] hover:bg-[#0F766E] hover:text-white px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            Ubah Rencana Belajar
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-red-200 dark:border-red-900/70 bg-white dark:bg-slate-900 p-6">
        <h2 className="text-sm font-bold text-red-700 dark:text-red-400 mb-1">
          Manajemen Data Pribadi
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
          Sesuai prinsip perlindungan data pribadi, Anda dapat menghapus riwayat belajar lokal yang tersimpan di perangkat ini kapan saja.
        </p>
        <button
          type="button"
          onClick={onResetLocalData}
          className="rounded-lg border border-red-300 dark:border-red-800 px-4 py-2 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
        >
          Reset Data Latihan Lokal
        </button>
      </div>
    </div>
  );
}
