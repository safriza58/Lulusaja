import { useMemo, useState } from 'react';
import { BookOpenCheck, CheckCircle2, Clock, Flag, RotateCcw, XCircle } from 'lucide-react';
import type { ExamResultSummary, Question } from '../types';
import { MathFormula } from './MathFormula';

interface ReviewViewProps {
  latestResult: ExamResultSummary | null;
  questions: Question[];
  mistakeIds: string[];
  onPracticeMistake: (questionId: string) => void;
  onStartCat: () => void;
}

type ReviewFilter =
  | 'ALL'
  | 'NEEDS_ATTENTION'
  | 'CORRECT'
  | 'WRONG'
  | 'UNANSWERED'
  | 'LOW_TKP'
  | 'UNCERTAIN'
  | 'TWK'
  | 'TIU'
  | 'TKP'
  | 'HARD';

export function ReviewView({
  latestResult,
  questions,
  mistakeIds,
  onPracticeMistake,
  onStartCat,
}: ReviewViewProps) {
  const [tab, setTab] = useState<'exam-review' | 'mistake-book'>(
    latestResult ? 'exam-review' : 'mistake-book'
  );
  const [filter, setFilter] = useState<ReviewFilter>('ALL');

  const filteredReview = useMemo(() => {
    if (!latestResult) return [];
    return latestResult.reviewedQuestions.filter((q) => {
      if (filter === 'NEEDS_ATTENTION') return !q.isCorrect || q.isLowTkp || q.uncertain || q.isUnanswered;
      if (filter === 'CORRECT') return q.isCorrect && !q.isUnanswered;
      if (filter === 'WRONG') return !q.isCorrect && !q.isUnanswered;
      if (filter === 'UNANSWERED') return q.isUnanswered;
      if (filter === 'LOW_TKP') return q.isLowTkp;
      if (filter === 'UNCERTAIN') return Boolean(q.uncertain);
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
    { id: 'NEEDS_ATTENTION', label: 'Review Kilat (Salah & Ragu)' },
    { id: 'WRONG', label: 'Jawaban Salah' },
    { id: 'UNCERTAIN', label: 'Ditandai Ragu' },
    { id: 'UNANSWERED', label: 'Kosong' },
    { id: 'LOW_TKP', label: 'TKP <= 3' },
    { id: 'CORRECT', label: 'Benar' },
    { id: 'TWK', label: 'TWK' },
    { id: 'TIU', label: 'TIU' },
    { id: 'TKP', label: 'TKP' },
    { id: 'HARD', label: 'Soal Sulit' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#0F766E] dark:text-[#2DD4BF]">
            Evaluasi Pasca Ujian
          </p>
          <h1 className="font-heading text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
            Pembahasan &amp; Buku Kesalahan Saya
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
            Tinjau kembali setiap jawaban simulasi lengkap dengan tempo 54 dtk/soal serta kumpulkan soal keliru untuk latihan ulang.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#273244] p-1 self-start">
          <button
            type="button"
            onClick={() => setTab('exam-review')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              tab === 'exam-review'
                ? 'bg-[#FFFFFF] dark:bg-[#111827] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                : 'text-[#475569] dark:text-[#94A3B8]'
            }`}
          >
            Pembahasan Ujian
          </button>
          <button
            type="button"
            onClick={() => setTab('mistake-book')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              tab === 'mistake-book'
                ? 'bg-[#FFFFFF] dark:bg-[#111827] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                : 'text-[#475569] dark:text-[#94A3B8]'
            }`}
          >
            Buku Kesalahan ({mistakeQuestions.length})
          </button>
        </div>
      </div>

      {tab === 'exam-review' ? (
        !latestResult ? (
          <div className="rounded-2xl border border-dashed border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] p-12 text-center">
            <BookOpenCheck className="h-8 w-8 text-[#0F766E] dark:text-[#2DD4BF] mx-auto mb-3" />
            <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] mb-1">
              Belum ada hasil simulasi untuk dibahas
            </p>
            <p className="text-sm text-[#475569] dark:text-[#94A3B8] mb-5">
              Selesaikan satu simulasi CAT terlebih dahulu agar seluruh soal, pace waktu, dan pembahasannya terbuka di sini.
            </p>
            <button
              type="button"
              onClick={onStartCat}
              className="rounded-[10px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:text-[#042F2E] px-5 py-2.5 text-sm font-semibold text-white transition-colors"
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
                      ? 'border-[#0F766E] bg-[#0F766E] text-white dark:border-[#14B8A6] dark:bg-[#14B8A6] dark:text-[#042F2E]'
                      : 'border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] text-[#334155] dark:text-[#CBD5E1] hover:border-[#0F766E]'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            {filteredReview.length === 0 ? (
              <div className="rounded-xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-8 text-center text-sm text-[#475569] dark:text-[#94A3B8]">
                Tidak ada soal pada kategori filter ini.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredReview.map((item, idx) => {
                  const paceFast = item.timeSpentSeconds <= 54;
                  const paceSlow = item.timeSpentSeconds > 75;
                  return (
                    <article
                      key={`${item.questionId}-${idx}`}
                      className="rounded-2xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#0F766E] dark:text-[#2DD4BF]">{item.category}</span>
                          <span>· {item.subcategory} · {item.difficulty}</span>
                          {item.uncertain && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] dark:bg-[#B45309]/25 px-2 py-0.5 text-[10px] font-semibold text-[#92400E] dark:text-[#FBBF24]">
                              <Flag className="h-2.5 w-2.5" /> Ragu-ragu
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                          <span>Poin: {item.earnedScore}/{item.maxQuestionScore}</span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              paceFast
                                ? 'bg-[#ECFDF5] text-[#059669] dark:bg-[#059669]/20 dark:text-[#34D399]'
                                : paceSlow
                                  ? 'bg-[#FEF2F2] text-[#DC2626] dark:bg-[#DC2626]/20 dark:text-[#F87171]'
                                  : 'bg-[#FEF3C7] text-[#B45309] dark:bg-[#B45309]/20 dark:text-[#FBBF24]'
                            }`}
                          >
                            <Clock className="h-3 w-3" />
                            {item.timeSpentSeconds} dtk ({paceFast ? 'Ideal ≤54d' : paceSlow ? 'Lambat' : 'Sedang'})
                          </span>
                        </div>
                      </div>

                      <p className="font-medium text-[#0F172A] dark:text-[#F8FAFC] leading-relaxed">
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
                          let style = 'border-[#E2E8F0] dark:border-[#273244] text-[#475569] dark:text-[#94A3B8]';
                          if (isBest) {
                            style = 'border-[#059669] bg-[#ECFDF5]/70 dark:bg-[#059669]/15 text-[#065F46] dark:text-[#A7F3D0]';
                          } else if (isChosen && !isBest) {
                            style = 'border-[#DC2626] bg-[#FEF2F2]/70 dark:bg-[#DC2626]/15 text-[#991B1B] dark:text-[#FCA5A5]';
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
                                  {isBest && <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />}
                                  {isChosen && !isBest && item.category !== 'TKP' && (
                                    <XCircle className="h-3.5 w-3.5 text-[#DC2626]" />
                                  )}
                                </span>
                              </div>
                              <p className="mt-1 opacity-90">{opt.explanation}</p>
                            </div>
                          );
                        })}
                      </div>

                      <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120]/60 border border-[#E2E8F0] dark:border-[#273244] p-4 text-xs space-y-1.5 text-[#334155] dark:text-[#CBD5E1]">
                        <p className="whitespace-pre-line leading-relaxed">{item.detailedExplanation}</p>
                        <p className="text-[#475569] dark:text-[#94A3B8]">
                          Tips cepat: {item.quickTip} · Referensi: {item.sourceReference}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onPracticeMistake(item.questionId.replace(/-r\d+$/, ''))}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F766E] dark:border-[#14B8A6] px-3 py-1.5 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:bg-[#F0FDFA] dark:hover:bg-[#0F766E]/20 transition-colors"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Latih Ulang Soal Ini
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )
      ) : mistakeQuestions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] p-12 text-center">
          <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] mb-1">
            Buku Kesalahan masih kosong
          </p>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
            Saat Anda menjawab salah atau memperoleh skor TKP ≤ 3, soal otomatis dicatat di sini agar mudah diulang.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {mistakeQuestions.map((q) => (
            <div
              key={q.id}
              className="rounded-xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] mb-1">
                  {q.category} · {q.subcategory} · {q.difficulty}
                </p>
                <p className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] line-clamp-2">
                  {q.prompt}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onPracticeMistake(q.id)}
                  className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:text-[#042F2E] px-3.5 py-2 text-xs font-semibold text-white transition-colors"
                >
                  Latih Ulang
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

