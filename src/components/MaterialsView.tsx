import { useState } from 'react';
import { BookOpen, CheckCircle2, Clock, ArrowRight } from 'lucide-react';
import { LEARNING_MODULES, LEARNING_ROADMAP } from '../data/modules';
import type { ExamCategory } from '../types';
import { MathFormula } from './MathFormula';

interface MaterialsViewProps {
  completedModuleIds: string[];
  onToggleComplete: (moduleId: string) => void;
  onPracticeQuestion: (questionId: string) => void;
}

export function MaterialsView({
  completedModuleIds,
  onToggleComplete,
  onPracticeQuestion,
}: MaterialsViewProps) {
  const [filterCat, setFilterCat] = useState<'ALL' | ExamCategory>('ALL');
  const [activeId, setActiveId] = useState<string>(LEARNING_MODULES[0].id);

  const visible = LEARNING_MODULES.filter((m) =>
    filterCat === 'ALL' ? true : m.category === filterCat
  );
  const selected = LEARNING_MODULES.find((m) => m.id === activeId) || visible[0];
  const isDone = selected ? completedModuleIds.includes(selected.id) : false;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white">
            Materi Belajar & Modul Digital
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Pelajari konsep dasar secara terstruktur lengkap dengan rumus, contoh praktis, ringkasan, dan kuis mini.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 self-start">
          {(['ALL', 'TWK', 'TIU', 'TKP'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                filterCat === cat
                  ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {cat === 'ALL' ? 'Semua' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Roadmap strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {LEARNING_ROADMAP.map((r) => (
          <div
            key={r.step}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
          >
            <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
              Tahap 0{r.step} · {r.duration}
            </p>
            <p className="text-sm font-bold text-navy-900 dark:text-white mt-1">{r.title}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-2.5">
          {visible.map((m) => {
            const done = completedModuleIds.includes(m.id);
            const active = selected?.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveId(m.id)}
                className={`w-full text-left rounded-xl border p-4 transition-colors ${
                  active
                    ? 'border-[#0F766E] bg-[#F0FDFA] dark:bg-[#0F766E]/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#0F766E]'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                  <span>{m.category} · {m.level}</span>
                  <span className="flex items-center gap-1 font-mono">
                    {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                    {m.estimatedMinutes} mnt
                  </span>
                </div>
                <p className="text-sm font-semibold text-navy-900 dark:text-white">{m.title}</p>
              </button>
            );
          })}
        </div>

        {selected && (
          <article className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs text-[#0F766E] dark:text-[#2DD4BF] font-semibold mb-1">
                  {selected.category} · {selected.subcategory} · {selected.level}
                </p>
                <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {selected.title}
                </h2>
                <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Estimasi belajar {selected.estimatedMinutes} menit
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleComplete(selected.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  isDone
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {isDone ? 'Selesai Dipelajari' : 'Tandai Selesai'}
              </button>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-2">
                Tujuan Pembelajaran
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700 dark:text-slate-300">
                {selected.objectives.map((obj) => (
                  <li key={obj}>{obj}</li>
                ))}
              </ul>
            </div>

            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {selected.introduction}
            </p>

            <div className="space-y-5">
              {selected.sections.map((sec) => (
                <div key={sec.heading} className="space-y-2">
                  <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {sec.heading}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {sec.body}
                  </p>
                  {sec.formulaLatex && <MathFormula latex={sec.formulaLatex} />}
                  {sec.example && (
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5 text-xs text-slate-700 dark:text-slate-200">
                      <strong>Contoh:</strong> {sec.example}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-[#F0FDFA] dark:bg-[#0F766E]/20 border border-[#99F6E4] dark:border-[#115E59] p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-2">
                <BookOpen className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" />
                Ringkasan Cepat
              </div>
              <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700 dark:text-slate-200">
                {selected.summaryPoints.map((sp) => (
                  <li key={sp}>{sp}</li>
                ))}
              </ul>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 mr-2">Uji Pemahaman:</span>
              {selected.miniQuizQuestionIds.map((qid, i) => (
                <button
                  key={qid}
                  type="button"
                  onClick={() => onPracticeQuestion(qid)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Soal Mini {i + 1}
                  <ArrowRight className="h-3 w-3" />
                </button>
              ))}
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
