import { useMemo, useState } from 'react';
import { ArrowRight, CalendarCheck, CheckCircle2, Flame, RotateCcw } from 'lucide-react';
import type {
  DailyChallengeState,
  OptionKey,
  Question,
} from '../types';
import { QuestionDiagram } from './QuestionDiagram';

interface DailyChallengeViewProps {
  dateKey: string;
  questions: Question[];
  challengeQuestions: Question[];
  state: DailyChallengeState;
  streakDays: number;
  onAnswer: (question: Question, selectedKey: OptionKey) => void;
  onClaimReward: () => void;
  onOpenMistakes: () => void;
}

export function DailyChallengeView({
  dateKey,
  challengeQuestions,
  state,
  streakDays,
  onAnswer,
  onClaimReward,
  onOpenMistakes,
}: DailyChallengeViewProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  const answeredCount = useMemo(
    () => challengeQuestions.filter((q) => Boolean(state.answers[q.id])).length,
    [challengeQuestions, state.answers]
  );
  const totalCount = challengeQuestions.length;
  const correctCount = useMemo(
    () => challengeQuestions.filter((q) => state.answers[q.id]?.isCorrect).length,
    [challengeQuestions, state.answers]
  );
  const isCompleted = totalCount > 0 && answeredCount === totalCount;
  const rewardAlreadyClaimed = state.rewardClaimedDate === dateKey;

  const currentQ = challengeQuestions[Math.min(activeIndex, Math.max(0, totalCount - 1))];
  const currentAnswer = currentQ ? state.answers[currentQ.id] : undefined;

  if (totalCount === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center">
        <p className="text-sm font-semibold text-navy-900 dark:text-white">
          Belum ada soal terverifikasi yang tersedia untuk tantangan harian.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {dateKey} · 10 Soal Terverifikasi Seimbang (TWK / TIU / TKP)
          </p>
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white mt-0.5">
            Tantangan Soal Harian
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Memprioritaskan topik yang belum kamu kuasai dan kesalahan sebelumnya dengan pembahasan instan.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs shrink-0">
          <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-semibold">
            <Flame className="h-4 w-4 text-amber-500" />
            <span className="font-mono tabular-nums">{streakDays} hari streak</span>
          </div>
          <div className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {answeredCount}/{totalCount} selesai
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${Math.round((answeredCount / totalCount) * 100)}%` }}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {challengeQuestions.map((q, idx) => {
            const ans = state.answers[q.id];
            const isCurrent = idx === activeIndex;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`h-8 w-8 rounded-lg text-xs font-mono font-semibold transition-colors border ${
                  isCurrent
                    ? 'border-[#0F766E] bg-[#0F766E] text-white'
                    : ans
                      ? ans.isCorrect
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Completion banner */}
      {isCompleted && (
        <div className="rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Tantangan Hari Ini Selesai! ({correctCount}/{totalCount} tepat)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {rewardAlreadyClaimed
                  ? `Hadiah harian (+${state.rewardXp || 40} XP) sudah diklaim untuk tanggal ${dateKey}. Kembali lagi besok untuk tantangan baru.`
                  : 'Klaim bonus +40 XP harianmu (hanya dapat diklaim satu kali per hari).'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!rewardAlreadyClaimed && (
              <button
                type="button"
                onClick={onClaimReward}
                className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
              >
                Klaim +40 XP Harian
              </button>
            )}
            <button
              type="button"
              onClick={onOpenMistakes}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap"
            >
              Tinjau Kesalahan
            </button>
          </div>
        </div>
      )}

      {/* Active Question Card */}
      {currentQ && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              <strong className="text-[#0F766E] dark:text-[#2DD4BF]">{currentQ.category}</strong> · {currentQ.subcategory} · {currentQ.difficulty} · Soal {activeIndex + 1}/{totalCount}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarCheck className="h-3.5 w-3.5 text-emerald-600" />
              {currentQ.contentOrigin || 'Terverifikasi'}
            </span>
          </div>

          <p className="text-base font-medium text-[#0F172A] dark:text-[#F8FAFC] leading-relaxed">
            {currentQ.prompt}
          </p>

          {(currentQ.figuralSpec || currentQ.svgDiagramType) && (
            <QuestionDiagram
              type={currentQ.svgDiagramType}
              figuralSpec={currentQ.figuralSpec}
              selectedOptionKey={currentAnswer?.selectedKey}
              correctOptionKey={currentAnswer ? currentQ.correctKey : undefined}
              showAnswerFeedback={Boolean(currentAnswer)}
            />
          )}

          {currentQ.tableData && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-800">
                  <tr>
                    {currentQ.tableData.headers.map((h) => (
                      <th key={h} className="px-3 py-2 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {currentQ.tableData.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-3 py-2 font-mono tabular-nums">{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="space-y-2.5">
            {currentQ.options.map((opt) => {
              const selected = currentAnswer?.selectedKey === opt.key;
              const isBest =
                currentQ.category === 'TKP'
                  ? opt.score === 5
                  : opt.key === currentQ.correctKey;

              let style =
                'border-slate-200 dark:border-slate-700 hover:border-[#0F766E] hover:bg-[#F0FDFA] dark:hover:bg-[#0F766E]/20';
              if (currentAnswer) {
                if (isBest) {
                  style =
                    'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 dark:border-emerald-600';
                } else if (selected) {
                  style =
                    'border-red-400 bg-red-50/70 dark:bg-red-950/40 dark:border-red-700';
                } else {
                  style = 'border-slate-200 dark:border-slate-800 opacity-75';
                }
              }

              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={Boolean(currentAnswer)}
                  onClick={() => onAnswer(currentQ, opt.key)}
                  className={`w-full text-left rounded-xl border p-4 transition-colors ${style}`}
                >
                  <div className="flex items-start justify-between gap-2 text-sm">
                    <div>
                      <span className="font-bold mr-2">{opt.key}.</span>
                      <span className="text-[#0F172A] dark:text-[#F8FAFC]">{opt.text}</span>
                    </div>
                    {currentAnswer && currentQ.category === 'TKP' && (
                      <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                        Skor {opt.score}
                      </span>
                    )}
                  </div>
                  {currentAnswer && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                      {opt.explanation}
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {currentAnswer && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 space-y-2 text-xs leading-relaxed">
              <p className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {currentAnswer.isCorrect
                  ? currentQ.category === 'TKP'
                    ? `Pilihan sangat baik (Skor ${currentAnswer.earnedScore}/5)`
                    : 'Jawabanmu benar!'
                  : currentQ.category === 'TKP'
                    ? `Skor ${currentAnswer.earnedScore}/5 — masih ada opsi yang lebih efektif`
                    : 'Belum tepat — masuk otomatis ke Buku Kesalahan Saya'}
              </p>
              <p className="text-slate-700 dark:text-slate-300">{currentQ.detailedExplanation}</p>
              {currentQ.quickTip && (
                <p className="text-slate-600 dark:text-slate-300">
                  <strong>Tips cepat:</strong> {currentQ.quickTip}
                </p>
              )}
              {currentQ.category === 'TKP' && (
                <p className="text-[11px] text-slate-500">
                  Catatan: Pembobotan TKP 1–5 merupakan estimasi latihan edukatif LulusAja, bukan kunci resmi pemerintah.
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              className="rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 px-4 py-2 text-xs font-semibold"
            >
              Sebelumnya
            </button>
            {activeIndex < totalCount - 1 ? (
              <button
                type="button"
                onClick={() => setActiveIndex((i) => Math.min(totalCount - 1, i + 1))}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-4 py-2 text-xs font-semibold text-white"
              >
                Berikutnya
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveIndex(0)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Ulangi dari Nomor 1
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
