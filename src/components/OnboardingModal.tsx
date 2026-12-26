import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Compass, X } from 'lucide-react';
import {
  buildDiagnosticQuestions,
  getEligibleDiagnosticSizes,
  type DiagnosticSize,
} from '../lib/learningEngine';
import type {
  ExamCategory,
  OnboardingPreferences,
  OptionKey,
  PrepLevel,
  Question,
  TargetExamType,
} from '../types';

interface OnboardingModalProps {
  open: boolean;
  initialPrefs: OnboardingPreferences;
  questions: Question[];
  onClose: () => void;
  onSkip: () => void;
  onSavePreferences: (prefs: OnboardingPreferences) => void;
}

const LEVELS: { id: PrepLevel; desc: string }[] = [
  { id: 'Pemula', desc: 'Baru mulai mengenal struktur soal TWK, TIU, dan TKP.' },
  { id: 'Menengah', desc: 'Sudah pernah latihan soal, ingin menaikkan akurasi & kecepatan.' },
  { id: 'Berpengalaman', desc: 'Fokus simulasi penuh, soal HOTS, dan evaluasi kesalahan.' },
];

const TARGET_EXAMS: TargetExamType[] = [
  'SKD CPNS 2026',
  'SKD CPNS 2027',
  'Sekolah Kedinasan',
];

const DURATIONS: (15 | 30 | 45 | 60)[] = [15, 30, 45, 60];

export function OnboardingModal({
  open,
  initialPrefs,
  questions,
  onClose,
  onSkip,
  onSavePreferences,
}: OnboardingModalProps) {
  const [step, setStep] = useState<'prefs' | 'diagnostic' | 'result'>('prefs');
  const [currentLevel, setCurrentLevel] = useState<PrepLevel>(initialPrefs.currentLevel);
  const [targetExam, setTargetExam] = useState<TargetExamType>(initialPrefs.targetExam);
  const [dailyDurationMinutes, setDailyDurationMinutes] = useState<15 | 30 | 45 | 60>(
    initialPrefs.dailyDurationMinutes
  );
  const [targetExamDate, setTargetExamDate] = useState(initialPrefs.targetExamDate || '');
  const [diagnosticSize, setDiagnosticSize] = useState<DiagnosticSize>(9);

  const eligibleSizes = useMemo(() => getEligibleDiagnosticSizes(questions), [questions]);
  const diagnosticQuestions = useMemo(
    () => buildDiagnosticQuestions(questions, diagnosticSize),
    [questions, diagnosticSize]
  );

  const [diagIdx, setDiagIdx] = useState(0);
  const [diagAnswers, setDiagAnswers] = useState<Record<string, OptionKey>>({});
  const [diagSummary, setDiagSummary] = useState<{
    scorePct: number;
    weakCategory: ExamCategory;
  } | null>(null);

  if (!open) return null;

  function finishWithoutDiagnostic() {
    onSavePreferences({
      completed: true,
      skipped: false,
      currentLevel,
      targetExam,
      dailyDurationMinutes,
      targetExamDate: targetExamDate || undefined,
      updatedAt: new Date().toISOString(),
    });
    onClose();
  }

  function handleSelectDiagnostic(qid: string, key: OptionKey) {
    const next = { ...diagAnswers, [qid]: key };
    setDiagAnswers(next);
    if (diagIdx < diagnosticQuestions.length - 1) {
      setDiagIdx((i) => i + 1);
      return;
    }

    // Evaluate diagnostic results honestly
    let earned = 0;
    const maxTotal = diagnosticQuestions.length * 5;
    const catScores: Record<ExamCategory, { earned: number; max: number }> = {
      TWK: { earned: 0, max: 0 },
      TIU: { earned: 0, max: 0 },
      TKP: { earned: 0, max: 0 },
    };

    for (const q of diagnosticQuestions) {
      const k = next[q.id];
      const opt = q.options.find((o) => o.key === k);
      const pts = q.category === 'TKP' ? (opt?.score ?? 0) : k === q.correctKey ? 5 : 0;
      earned += pts;
      catScores[q.category].earned += pts;
      catScores[q.category].max += 5;
    }

    const scorePct = maxTotal > 0 ? Math.round((earned / maxTotal) * 100) : 0;
    const weakCategory = (['TWK', 'TIU', 'TKP'] as ExamCategory[]).sort((a, b) => {
      const pa = catScores[a].max > 0 ? catScores[a].earned / catScores[a].max : 1;
      const pb = catScores[b].max > 0 ? catScores[b].earned / catScores[b].max : 1;
      return pa - pb;
    })[0];

    setDiagSummary({ scorePct, weakCategory });
    onSavePreferences({
      completed: true,
      skipped: false,
      currentLevel,
      targetExam,
      dailyDurationMinutes,
      targetExamDate: targetExamDate || undefined,
      diagnosticCompletedAt: new Date().toISOString(),
      diagnosticScorePercent: scorePct,
      diagnosticWeakCategory: weakCategory,
      updatedAt: new Date().toISOString(),
    });
    setStep('result');
  }

  const currentDiagQ = diagnosticQuestions[diagIdx];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pengaturan awal belajar"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Compass className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0" />
            <div>
              <h2 className="text-lg font-bold text-navy-900 dark:text-white">
                {step === 'prefs'
                  ? 'Rencanakan Belajar Anda'
                  : step === 'diagnostic'
                    ? `Tes Diagnostik Singkat (${diagIdx + 1}/${diagnosticQuestions.length})`
                    : 'Peta Jalan Siap Digunakan'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Dapat dilewati dan diubah kapan saja melalui Pengaturan.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup dialog"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === 'prefs' && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                1. Tingkat kesiapan saat ini
              </p>
              <div className="space-y-2">
                {LEVELS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setCurrentLevel(l.id)}
                    className={`w-full text-left rounded-xl border px-4 py-3 transition-colors ${
                      currentLevel === l.id
                        ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <p className="text-sm font-semibold text-navy-900 dark:text-white">{l.id}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{l.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  2. Target ujian
                </label>
                <select
                  value={targetExam}
                  onChange={(e) => setTargetExam(e.target.value as TargetExamType)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  {TARGET_EXAMS.map((ex) => (
                    <option key={ex} value={ex}>{ex}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  3. Durasi belajar harian
                </label>
                <select
                  value={dailyDurationMinutes}
                  onChange={(e) => setDailyDurationMinutes(Number(e.target.value) as 15 | 30 | 45 | 60)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  {DURATIONS.map((d) => (
                    <option key={d} value={d}>{d} menit / hari</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                4. Perkiraan tanggal ujian (opsional)
              </label>
              <input
                type="date"
                value={targetExamDate}
                onChange={(e) => setTargetExamDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <p className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                5. Ukuran tes diagnostik (opsional, diseimbangkan per submateri)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {eligibleSizes.map((s) => (
                  <button
                    key={s.size}
                    type="button"
                    disabled={!s.enabled}
                    onClick={() => setDiagnosticSize(s.size)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      diagnosticSize === s.size && s.enabled
                        ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-200 font-semibold'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    } ${!s.enabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <p>{s.size} soal</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {s.enabled ? 'Tersedia' : `Butuh ${s.size} soal unik`}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  onSkip();
                  onClose();
                }}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 px-2 py-2"
              >
                Lewati dulu
              </button>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={finishWithoutDiagnostic}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Simpan Tanpa Tes
                </button>
                <button
                  type="button"
                  disabled={diagnosticQuestions.length === 0}
                  onClick={() => {
                    setDiagIdx(0);
                    setDiagAnswers({});
                    setStep('diagnostic');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white"
                >
                  Lanjut Tes Diagnostik (5 Soal)
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 'diagnostic' && currentDiagQ && (
          <div className="space-y-4">
            <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-blue-700 transition-all"
                style={{ width: `${((diagIdx + 1) / diagnosticQuestions.length) * 100}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {currentDiagQ.category} · {currentDiagQ.subcategory} · {currentDiagQ.difficulty}
            </p>
            <p className="text-sm font-medium text-navy-900 dark:text-white leading-relaxed">
              {currentDiagQ.prompt}
            </p>
            <div className="space-y-2">
              {currentDiagQ.options.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => handleSelectDiagnostic(currentDiagQ.id, opt.key)}
                  className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-600 hover:bg-blue-50/50 dark:hover:bg-blue-950/40 px-4 py-3 text-sm transition-colors"
                >
                  <span className="font-bold mr-2">{opt.key}.</span>
                  <span>{opt.text}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 'result' && diagSummary && (
          <div className="space-y-4 text-center py-2">
            <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Skor Diagnostik Awal</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-navy-900 dark:text-white mt-1">
                {diagSummary.scorePct}%
              </p>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-md mx-auto">
              Berdasarkan jawabanmu, kami menyarankan memulai penguatan dari kategori{' '}
              <strong>{diagSummary.weakCategory}</strong> dengan target {dailyDurationMinutes} menit per hari.
              Hasil ini adalah estimasi awal untuk menyusun peta jalan belajarmu.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white"
            >
              Buka Dasbor Personal
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
