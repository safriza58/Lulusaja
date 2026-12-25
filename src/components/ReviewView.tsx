import { useMemo, useState } from 'react';
import { BookOpenCheck, Bot, CheckCircle2, XCircle } from 'lucide-react';
import type { ExamResultSummary, Question } from '../types';
import { MathFormula } from './MathFormula';

interface ReviewViewProps {
  latestResult: ExamResultSummary | null;
  questions: Question[];
  mistakeIds: string[];
  onPracticeMistake: (questionId: string) => void;
  onAskAiTutor: (questionId: string) => void;
  onStartCat: () => void;
}

type ReviewFilter =
  | 'ALL'
  | 'CORRECT'
  | 'WRONG'
  | 'UNANSWERED'
  | 'LOW_TKP'
  | 'TWK'
  | 'TIU'
  | 'TKP'
  | 'HARD';

export function ReviewView({
  latestResult,
  questions,
  mistakeIds,
  onPracticeMistake,
  onAskAiTutor,
  onStartCat,
}: ReviewViewProps) {
  const [tab, setTab] = useState<'exam-review' | 'mistake-book'>(
    latestResult ? 'exam-review' : 'mistake-book'
  );
  const [filter, setFilter] = useState<ReviewFilter>('ALL');

  const filteredReview = useMemo(() => {
    if (!latestResult) return [];
    return latestResult.reviewedQuestions.filter((q) => {
      if (filter === 'CORRECT') return q.isCorrect && !q.isUnanswered;
      if (filter === 'WRONG') return !q.isCorrect && !q.isUnanswered;
      if (filter === 'UNANSWERED') return q.isUnanswered;
      if (filter === 'LOW_TKP') return q.isLowTkp;
      if (filter === 'TWK' || filter === 'TIU' || filter === 'TKP') return q.category === filter;
      if (filter === 'HARD') return q.difficulty === 'Lanjutan' || q.difficulty === 'Mahir';
      return true;
    });
  }, [latestResult, filter]);

  const mistakeQuestions = useMemo(() => {
    return questions.filter((q) => mistakeIds.includes(q.id));
  }, [questions, mistakeIds]);

  const filterButtons: { id: ReviewFilter; label: string }[] = [
    { id: 'ALL', label: 'Semua Soal' },
    { id: 'CORRECT', label: 'Jawaban Benar' },
    { id: 'WRONG', label: 'Jawaban Salah' },
    { id: 'UNANSWERED', label: 'Tidak Dijawab' },
    { id: 'LOW_TKP', label: 'Nilai TKP Rendah' },
    { id: 'TWK', label: 'TWK' },
    { id: 'TIU', label: 'TIU' },
    { id: 'TKP', label: 'TKP' },
    { id: 'HARD', label: 'Soal Sulit' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white">
            Pembahasan & Buku Kesalahan Saya
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Tinjau kembali setiap jawaban simulasi serta kumpulkan soal yang keliru untuk latihan ulang terarah.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 self-start">
          <button
            type="button"
            onClick={() => setTab('exam-review')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
              tab === 'exam-review'
                ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Pembahasan Ujian
          </button>
          <button
            type="button"
            onClick={() => setTab('mistake-book')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
              tab === 'mistake-book'
                ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Buku Kesalahan ({mistakeQuestions.length})
          </button>
        </div>
      </div>

      {tab === 'exam-review' ? (
        !latestResult ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center">
            <BookOpenCheck className="h-8 w-8 text-slate-400 mx-auto mb-3" />
            <p className="font-semibold text-navy-900 dark:text-white mb-1">
              Belum ada hasil simulasi untuk dibahas
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
              Selesaikan satu simulasi CAT terlebih dahulu agar seluruh soal dan pembahasannya terbuka di sini.
            </p>
            <button
              type="button"
              onClick={onStartCat}
              className="rounded-lg bg-blue-700 hover:bg-blue-800 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Mulai Simulasi CAT
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-1.5">
              {filterButtons.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setFilter(b.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    filter === b.id
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-blue-400'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            {filteredReview.length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
                Tidak ada soal pada kategori filter ini.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredReview.map((item, idx) => (
                  <article
                    key={`${item.questionId}-${idx}`}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        <strong className="text-blue-700 dark:text-blue-400">{item.category}</strong> · {item.subcategory} · {item.difficulty}
                      </span>
                      <span className="font-mono tabular-nums">
                        Poin: {item.earnedScore}/{item.maxQuestionScore} · Waktu: {item.timeSpentSeconds} dtk
                      </span>
                    </div>

                    <p className="font-medium text-navy-900 dark:text-white leading-relaxed">
                      {idx + 1}. {item.prompt}
                    </p>
                    {item.latex && <MathFormula latex={item.latex} />}

                    <div className="space-y-1.5">
                      {item.options.map((opt) => {
                        const isChosen = item.selectedKey === opt.key;
                        const isBest =
                          item.category === 'TKP'
                            ? opt.score === 5
                            : opt.key === item.correctKey;
                        let style = 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400';
                        if (isBest) {
                          style = 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200';
                        } else if (isChosen && !isBest) {
                          style = 'border-red-400 bg-red-50/70 dark:bg-red-950/40 text-red-900 dark:text-red-200';
                        }
                        return (
                          <div key={opt.key} className={`rounded-lg border px-3.5 py-2 text-xs ${style}`}>
                            <div className="flex items-center justify-between gap-2 font-medium">
                              <span>
                                <strong className="font-mono">{opt.key}.</strong> {opt.text}
                              </span>
                              <span className="shrink-0 flex items-center gap-1.5 font-mono">
                                {isChosen && <span>(Pilihanmu)</span>}
                                {item.category === 'TKP' && <span>Skor {opt.score}</span>}
                                {isBest && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                                {isChosen && !isBest && item.category !== 'TKP' && (
                                  <XCircle className="h-3.5 w-3.5 text-red-600" />
                                )}
                              </span>
                            </div>
                            <p className="mt-1 opacity-85">{opt.explanation}</p>
                          </div>
                        );
                      })}
                    </div>

                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 text-xs space-y-1.5 text-slate-700 dark:text-slate-200">
                      <p className="whitespace-pre-line leading-relaxed">{item.detailedExplanation}</p>
                      <p className="text-slate-500 dark:text-slate-400">
                        Tips cepat: {item.quickTip} · Referensi: {item.sourceReference}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onAskAiTutor(item.questionId.replace(/-r\d+$/, ''))}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-700 dark:border-blue-500 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                      >
                        <Bot className="h-3.5 w-3.5" />
                        Diskusi dengan AI Tutor
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )
      ) : mistakeQuestions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center">
          <p className="font-semibold text-navy-900 dark:text-white mb-1">
            Buku Kesalahan masih kosong
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Saat Anda menjawab salah atau memperoleh skor TKP ≤ 3, soal otomatis dicatat di sini agar mudah diulang.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {mistakeQuestions.map((q) => (
            <div
              key={q.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {q.category} · {q.subcategory} · {q.difficulty}
                </p>
                <p className="text-sm font-medium text-navy-900 dark:text-white line-clamp-2">
                  {q.prompt}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onPracticeMistake(q.id)}
                  className="rounded-lg bg-blue-700 hover:bg-blue-800 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  Latih Ulang
                </button>
                <button
                  type="button"
                  onClick={() => onAskAiTutor(q.id)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold"
                >
                  AI Tutor
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
