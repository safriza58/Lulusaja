import { useMemo, useState } from 'react';
import { Bookmark, CheckCircle2, NotebookPen, RotateCcw } from 'lucide-react';
import type {
  ExamCategory,
  MistakeNotebookEntry,
  OptionKey,
  Question,
} from '../types';
import { QuestionDiagram } from './QuestionDiagram';

interface MistakeNotebookViewProps {
  entries: MistakeNotebookEntry[];
  questions: Question[];
  onRetryAttempt: (question: Question, selectedKey: OptionKey) => void;
  onToggleBookmark: (id: string) => void;
  onStartPractice: () => void;
}

type FilterMode = 'ALL' | 'DUE' | ExamCategory | 'BOOKMARKED';

export function MistakeNotebookView({
  entries,
  questions,
  onRetryAttempt,
  onToggleBookmark,
  onStartPractice,
}: MistakeNotebookViewProps) {
  const [filter, setFilter] = useState<FilterMode>('ALL');
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [retryFeedback, setRetryFeedback] = useState<
    Record<string, { selectedKey: OptionKey; isCorrect: boolean; score: number }>
  >({});

  const qMap = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  const dueCount = entries.filter((e) => e.isDueToday).length;
  const repeatedCount = entries.filter((e) => e.mistakeCount >= 2).length;
  const masteredCount = entries.filter((e) => e.masteryStatus === 'Dikuasai').length;

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (filter === 'DUE') return e.isDueToday;
      if (filter === 'BOOKMARKED') return e.isBookmarked;
      if (filter === 'TWK' || filter === 'TIU' || filter === 'TKP') return e.category === filter;
      return true;
    });
  }, [entries, filter]);

  function handleRetrySelect(q: Question, key: OptionKey) {
    const opt = q.options.find((o) => o.key === key);
    const score = q.category === 'TKP' ? (opt?.score ?? 0) : key === q.correctKey ? 5 : 0;
    const isCorrect = q.category === 'TKP' ? score >= 4 : key === q.correctKey;
    setRetryFeedback((prev) => ({
      ...prev,
      [q.id]: { selectedKey: key, isCorrect, score },
    }));
    onRetryAttempt(q, key);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 dark:text-white">
          Buku Kesalahan Saya
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Mengumpulkan otomatis jawaban keliru TWK/TIU, skor TKP rendah (1–3), kesalahan berulang, serta soal tersimpan dengan jadwal ulang berjarak.
        </p>
      </div>

      {/* Compact real summary metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Total Catatan</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-navy-900 dark:text-white mt-1">
            {entries.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Jatuh Tempo Hari Ini</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400 mt-1">
            {dueCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Kesalahan Berulang</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-red-700 dark:text-red-400 mt-1">
            {repeatedCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Dikuasai Kembali</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
            {masteredCount}
          </p>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 w-fit max-w-full">
        {(
          [
            { id: 'ALL', label: `Semua (${entries.length})` },
            { id: 'DUE', label: `Perlu Diulang (${dueCount})` },
            { id: 'TWK', label: 'TWK' },
            { id: 'TIU', label: 'TIU' },
            { id: 'TKP', label: 'TKP' },
            { id: 'BOOKMARKED', label: 'Tersimpan' },
          ] as { id: FilterMode; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
              filter === t.id
                ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center">
          <NotebookPen className="h-8 w-8 text-slate-400 mx-auto mb-3" />
          <p className="font-semibold text-navy-900 dark:text-white mb-1">
            {entries.length === 0 ? 'Buku Kesalahan masih kosong' : 'Tidak ada soal di filter ini'}
          </p>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
            {entries.length === 0
              ? 'Jawaban keliru dari Latihan Soal, Tantangan Harian, dan Simulasi CAT akan otomatis masuk ke sini.'
              : 'Pilih kategori lain atau lanjutkan latihan untuk menambah evaluasi.'}
          </p>
          <button
            type="button"
            onClick={onStartPractice}
            className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-5 py-2.5 text-xs font-semibold text-white"
          >
            Mulai Latihan Soal
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((entry) => {
            const q = qMap.get(entry.questionId);
            if (!q) return null;
            const prevOpt = entry.previousSelectedKey
              ? q.options.find((o) => o.key === entry.previousSelectedKey)
              : null;
            const bestOpt = entry.bestOptionKey
              ? q.options.find((o) => o.key === entry.bestOptionKey)
              : null;
            const isRetrying = retryingId === q.id;
            const fb = retryFeedback[q.id];

            return (
              <article
                key={q.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                        {entry.category}
                      </span>{' '}
                      · {entry.subcategory} · {entry.reason} ·{' '}
                      <span
                        className={
                          entry.masteryStatus === 'Dikuasai'
                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                            : entry.isDueToday
                              ? 'text-amber-700 dark:text-amber-400 font-semibold'
                              : ''
                        }
                      >
                        {entry.masteryStatus}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                      Salah {entry.mistakeCount}x · Terakhir:{' '}
                      {new Date(entry.lastAttemptedAt).toLocaleDateString('id-ID')} · Jadwal ulang:{' '}
                      {new Date(entry.nextReviewDueAt).toLocaleDateString('id-ID')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      aria-label={entry.isBookmarked ? 'Hapus bookmark' : 'Simpan bookmark'}
                      onClick={() => onToggleBookmark(q.id)}
                      className={`rounded-lg border p-2 ${
                        entry.isBookmarked
                          ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/50 text-amber-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      <Bookmark className="h-4 w-4" fill={entry.isBookmarked ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isRetrying) {
                          setRetryingId(null);
                        } else {
                          setRetryingId(q.id);
                          setRetryFeedback((prev) => {
                            const next = { ...prev };
                            delete next[q.id];
                            return next;
                          });
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {isRetrying ? 'Tutup Latihan' : 'Latih Ulang'}
                    </button>
                  </div>
                </div>

                <p className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] leading-relaxed">
                  {q.prompt}
                </p>

                {!isRetrying ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3">
                      <p className="text-slate-500 dark:text-slate-400 mb-1">
                        Jawaban Sebelumnya
                      </p>
                      <p className="text-slate-800 dark:text-slate-200 font-medium">
                        {prevOpt ? `${prevOpt.key}. ${prevOpt.text}` : 'Tidak tercatat / dari bookmark'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-3">
                      <p className="text-emerald-700 dark:text-emerald-400 mb-1">
                        {q.category === 'TKP' ? 'Opsi Skor Tertinggi (5)' : 'Jawaban Tepat'}
                      </p>
                      <p className="text-slate-800 dark:text-slate-100 font-medium">
                        {bestOpt ? `${bestOpt.key}. ${bestOpt.text}` : '-'}
                      </p>
                    </div>
                    <div className="md:col-span-2 text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                      <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Pembahasan:</strong>{' '}
                      {q.detailedExplanation}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {(q.figuralSpec || q.svgDiagramType) && (
                      <QuestionDiagram
                        type={q.svgDiagramType}
                        figuralSpec={q.figuralSpec}
                        selectedOptionKey={fb?.selectedKey}
                        correctOptionKey={fb ? q.correctKey : undefined}
                        showAnswerFeedback={Boolean(fb)}
                      />
                    )}
                    <div className="space-y-2">
                      {q.options.map((opt) => {
                        const selected = fb?.selectedKey === opt.key;
                        const isBest =
                          q.category === 'TKP' ? opt.score === 5 : opt.key === q.correctKey;
                        let style =
                          'border-slate-200 dark:border-slate-700 hover:border-[#0F766E]';
                        if (fb) {
                          if (isBest) style = 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30';
                          else if (selected) style = 'border-red-400 bg-red-50/60 dark:bg-red-950/30';
                        }
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            disabled={Boolean(fb)}
                            onClick={() => handleRetrySelect(q, opt.key)}
                            className={`w-full text-left rounded-xl border p-3 text-xs transition-colors ${style}`}
                          >
                            <span className="font-bold mr-1.5">{opt.key}.</span>
                            <span>{opt.text}</span>
                            {fb && (
                              <p className="text-slate-500 dark:text-slate-400 mt-1">
                                {opt.explanation}
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {fb && (
                      <p
                        className={`text-xs font-semibold flex items-center gap-1.5 ${
                          fb.isCorrect
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {fb.isCorrect
                          ? 'Bagus! Progres penguasaan & jadwal ulang berjarak diperbarui.'
                          : 'Masih perlu latihan — soal tetap dijadwalkan untuk diulang besok.'}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
