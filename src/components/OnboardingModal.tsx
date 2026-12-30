import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Compass, X } from 'lucide-react';
import {
  buildDiagnosticQuestions,
  getEligibleDiagnosticSizes,
  type DiagnosticSize,
} from '../lib/learningEngine';
import {
  authorizedFetch,
  getExamSessionToken,
  removeExamSessionToken,
  saveExamSessionToken,
} from '../lib/apiClient';
import type { QuotaStatusDTO } from '../lib/quota';
import {
  clearPendingMutation,
  clearSessionSyncQueue,
  enqueuePendingMutation,
  flushPendingQueue,
  nextClientSeq,
  readPendingQueue,
  type SyncVisualState,
} from '../lib/sessionSync';
import { SaveStatusBadge } from './SaveStatusBadge';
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
  onQuotaExhausted?: (quota: QuotaStatusDTO | null) => void;
  onQuotaUpdated?: (quota: QuotaStatusDTO) => void;
  onSessionChanged?: () => void;
}

const ACTIVE_DIAGNOSTIC_SESSION_KEY = 'lulusaja_active_diagnostic_session_id';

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

interface DiagnosticItem {
  id: string;
  category: ExamCategory;
  subcategory: string;
  difficulty: string;
  prompt: string;
  options: { key: OptionKey; text: string }[];
}

interface DiagnosticCheckItem {
  earnedScore: number;
  maxScore: number;
  isCorrect: boolean;
}

export function OnboardingModal({
  open,
  initialPrefs,
  questions,
  onClose,
  onSkip,
  onSavePreferences,
  onQuotaExhausted,
  onQuotaUpdated,
  onSessionChanged,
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

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionItems, setSessionItems] = useState<DiagnosticItem[]>([]);
  const [diagIdx, setDiagIdx] = useState(0);
  const [diagAnswers, setDiagAnswers] = useState<Record<string, OptionKey>>({});
  const [diagGrades, setDiagGrades] = useState<Record<string, DiagnosticCheckItem>>({});
  const [saveState, setSaveState] = useState<SyncVisualState>('idle');
  const [startingDiag, setStartingDiag] = useState(false);
  const [submittingDiag, setSubmittingDiag] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [restoredOnce, setRestoredOnce] = useState(false);
  const [diagSummary, setDiagSummary] = useState<{
    scorePct: number;
    weakCategory: ExamCategory;
  } | null>(null);

  const activeItems: DiagnosticItem[] = sessionItems.length > 0 ? sessionItems : diagnosticQuestions;

  const flushDiagQueue = useCallback(async (activeId: string) => {
    const token = getExamSessionToken(activeId);
    const key = `diagnostic:${activeId}`;
    const result = await flushPendingQueue(key, async (item) => {
      const headers: Record<string, string> = {};
      if (token) headers['x-exam-session-token'] = token;
      const res = await authorizedFetch(item.endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(item.payload),
      });
      if (res.ok) return { ok: true };
      if (res.status === 400 || res.status === 403 || res.status === 404 || res.status === 409) {
        return { ok: false, permanent: true };
      }
      return { ok: false };
    });
    if (result.state !== 'idle') setSaveState(result.state);
  }, []);

  // Restore active diagnostic session from server when modal opens
  useEffect(() => {
    if (!open || restoredOnce) return;
    setRestoredOnce(true);
    let storedId: string | null = null;
    try {
      storedId = localStorage.getItem(ACTIVE_DIAGNOSTIC_SESSION_KEY);
    } catch {
      storedId = null;
    }
    if (!storedId) return;

    const token = getExamSessionToken(storedId);
    const headers: Record<string, string> = {};
    if (token) headers['x-exam-session-token'] = token;

    authorizedFetch(`/api/practice/session/${encodeURIComponent(storedId)}`, { headers })
      .then(async (res) => {
        if (!res.ok) {
          try {
            localStorage.removeItem(ACTIVE_DIAGNOSTIC_SESSION_KEY);
          } catch {
            // ignore
          }
          return;
        }
        const data = await res.json();
        const s = data?.session;
        if (!s?.sessionId || s.status === 'completed') {
          try {
            localStorage.removeItem(ACTIVE_DIAGNOSTIC_SESSION_KEY);
          } catch {
            // ignore
          }
          return;
        }
        setSessionId(s.sessionId);
        if (Array.isArray(s.questions) && s.questions.length > 0) {
          setSessionItems(
            s.questions.map((q: DiagnosticItem) => ({
              id: q.id,
              category: q.category,
              subcategory: q.subcategory,
              difficulty: q.difficulty,
              prompt: q.prompt,
              options: q.options.map((o) => ({ key: o.key, text: o.text })),
            }))
          );
        }
        const restoredAnswers: Record<string, OptionKey> = {};
        if (s.answers && typeof s.answers === 'object') {
          for (const [qid, rec] of Object.entries(s.answers as Record<string, { selectedKey?: OptionKey }>)) {
            if (rec?.selectedKey) restoredAnswers[qid] = rec.selectedKey;
          }
        }
        setDiagAnswers(restoredAnswers);
        setDiagIdx(Math.max(0, Number(s.currentIndex || 0)));
        setStep('diagnostic');
        setSaveState(readPendingQueue(`diagnostic:${s.sessionId}`).length > 0 ? 'offline' : 'saved');
      })
      .catch(() => {
        // Ignore transient offline error on open
      });
  }, [open, restoredOnce]);

  // Retry pending diagnostic saves on reconnect / visibility / interval
  useEffect(() => {
    if (!open || !sessionId || step !== 'diagnostic') return;
    const onOnline = () => void flushDiagQueue(sessionId);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void flushDiagQueue(sessionId);
    };
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    const interval = window.setInterval(() => {
      if (readPendingQueue(`diagnostic:${sessionId}`).length > 0) {
        void flushDiagQueue(sessionId);
      }
    }, 8000);
    return () => {
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(interval);
    };
  }, [open, sessionId, step, flushDiagQueue]);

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

  async function handleStartDiagnostic() {
    if (diagnosticQuestions.length === 0 || startingDiag) return;
    setStartingDiag(true);
    setErrorMsg(null);
    try {
      const res = await authorizedFetch('/api/practice/start', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'diagnostic',
          questionIds: diagnosticQuestions.map((q) => q.id),
          title: `Tes Diagnostik Awal (${diagnosticQuestions.length} Soal)`,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 403 && data?.code === 'DAILY_QUOTA_EXHAUSTED') {
        onQuotaExhausted?.(data.quota || null);
        setErrorMsg('Kuota 10 soal gratis hari ini sudah habis.');
        setStartingDiag(false);
        return;
      }
      const s = data?.session;
      if (!res.ok || !s?.sessionId) {
        setErrorMsg(data?.error || 'Tidak dapat memulai tes diagnostik saat ini.');
        setStartingDiag(false);
        return;
      }
      if (data.sessionToken) saveExamSessionToken(s.sessionId, data.sessionToken);
      try {
        localStorage.setItem(ACTIVE_DIAGNOSTIC_SESSION_KEY, s.sessionId);
      } catch {
        // ignore
      }
      if (data.quota) onQuotaUpdated?.(data.quota as QuotaStatusDTO);
      onSessionChanged?.();
      setSessionId(s.sessionId);
      setSessionItems(
        Array.isArray(s.questions) && s.questions.length > 0
          ? s.questions.map((q: DiagnosticItem) => ({
              id: q.id,
              category: q.category,
              subcategory: q.subcategory,
              difficulty: q.difficulty,
              prompt: q.prompt,
              options: q.options.map((o) => ({ key: o.key, text: o.text })),
            }))
          : diagnosticQuestions
      );
      setDiagIdx(0);
      setDiagAnswers({});
      setDiagGrades({});
      setSaveState('saved');
      setStep('diagnostic');
    } catch {
      setErrorMsg('Gagal terhubung ke server untuk memulai tes diagnostik.');
    } finally {
      setStartingDiag(false);
    }
  }

  async function persistDiagSave(
    activeId: string,
    payload: { questionId?: string; selectedKey?: OptionKey | null; currentIndex?: number }
  ) {
    const token = getExamSessionToken(activeId);
    const key = `diagnostic:${activeId}`;
    const seq = nextClientSeq(key);
    const body = {
      sessionId: activeId,
      questionId: payload.questionId,
      selectedKey: payload.selectedKey,
      currentIndex: payload.currentIndex,
      clientSeq: seq,
      savedAtMs: Date.now(),
    };
    const mutationId = payload.questionId ? `ans:${payload.questionId}` : 'nav:index';
    setSaveState('saving');
    enqueuePendingMutation({
      id: mutationId,
      sessionKey: key,
      endpoint: '/api/practice/save',
      payload: body,
      clientSeq: seq,
      queuedAtMs: Date.now(),
    });
    try {
      const headers: Record<string, string> = {};
      if (token) headers['x-exam-session-token'] = token;
      const res = await authorizedFetch('/api/practice/save', {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
      if (res.ok) {
        clearPendingMutation(key, mutationId, seq);
        setSaveState(readPendingQueue(key).length > 0 ? 'offline' : 'saved');
      } else {
        setSaveState('error');
      }
    } catch {
      setSaveState('offline');
    }
  }

  async function handleSelectDiagnostic(qid: string, key: OptionKey) {
    if (submittingDiag) return;
    setErrorMsg(null);
    const nextAnswers = { ...diagAnswers, [qid]: key };
    setDiagAnswers(nextAnswers);

    const isLast = diagIdx >= activeItems.length - 1;
    const nextIdx = isLast ? diagIdx : diagIdx + 1;

    if (sessionId) {
      await persistDiagSave(sessionId, {
        questionId: qid,
        selectedKey: key,
        currentIndex: nextIdx,
      });

      const token = getExamSessionToken(sessionId);
      const headers: Record<string, string> = {};
      if (token) headers['x-exam-session-token'] = token;

      try {
        const res = await authorizedFetch('/api/practice/check', {
          method: 'POST',
          headers,
          body: JSON.stringify({ sessionId, questionId: qid, selectedKey: key }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 403 && data?.code === 'DAILY_QUOTA_EXHAUSTED') {
          onQuotaExhausted?.(data.quota || null);
          return;
        }
        if (res.ok && data) {
          if (data.quota) onQuotaUpdated?.(data.quota as QuotaStatusDTO);
          setDiagGrades((prev) => ({
            ...prev,
            [qid]: {
              earnedScore: Number(data.earnedScore ?? 0),
              maxScore: 5,
              isCorrect: Boolean(data.isCorrect),
            },
          }));
        }
      } catch {
        // Keep saved answer queued; summary falls back safely at completion
      }
    }

    if (!isLast) {
      setDiagIdx(nextIdx);
      return;
    }

    // Complete diagnostic session on server
    setSubmittingDiag(true);
    try {
      if (sessionId) {
        const token = getExamSessionToken(sessionId);
        const headers: Record<string, string> = {};
        if (token) headers['x-exam-session-token'] = token;
        await authorizedFetch('/api/practice/complete', {
          method: 'POST',
          headers,
          body: JSON.stringify({ sessionId }),
        }).catch(() => {});
        clearSessionSyncQueue(`diagnostic:${sessionId}`);
        removeExamSessionToken(sessionId);
      }
      try {
        localStorage.removeItem(ACTIVE_DIAGNOSTIC_SESSION_KEY);
      } catch {
        // ignore
      }
      onSessionChanged?.();

      // Compute summary using server grades when present (and local question fallback only if offline)
      let earned = 0;
      const maxTotal = activeItems.length * 5;
      const catScores: Record<ExamCategory, { earned: number; max: number }> = {
        TWK: { earned: 0, max: 0 },
        TIU: { earned: 0, max: 0 },
        TKP: { earned: 0, max: 0 },
      };

      const gradeSnapshot = { ...diagGrades };
      for (const item of activeItems) {
        const graded = gradeSnapshot[item.id];
        if (graded) {
          earned += graded.earnedScore;
          catScores[item.category].earned += graded.earnedScore;
        } else {
          const localQ = questions.find((q) => q.id === item.id);
          const selected = nextAnswers[item.id];
          const opt = localQ?.options.find((o) => o.key === selected);
          const pts = localQ
            ? localQ.category === 'TKP'
              ? (opt?.score ?? 0)
              : selected === localQ.correctKey
                ? 5
                : 0
            : 0;
          earned += pts;
          catScores[item.category].earned += pts;
        }
        catScores[item.category].max += 5;
      }

      const scorePct = maxTotal > 0 ? Math.round((earned / maxTotal) * 100) : 0;
      const weakCategory = (['TWK', 'TIU', 'TKP'] as ExamCategory[]).sort((a, b) => {
        const pa = catScores[a].max > 0 ? catScores[a].earned / catScores[a].max : 1;
        const pb = catScores[b].max > 0 ? catScores[b].earned / catScores[b].max : 1;
        return pa - pb;
      })[0];

      setDiagSummary({ scorePct, weakCategory });
      setSessionId(null);
      setSessionItems([]);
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
    } finally {
      setSubmittingDiag(false);
    }
  }

  function handleNavigateDiag(nextIdx: number) {
    const clamped = Math.max(0, Math.min(activeItems.length - 1, nextIdx));
    setDiagIdx(clamped);
    if (sessionId) {
      void persistDiagSave(sessionId, { currentIndex: clamped });
    }
  }

  const currentDiagQ = activeItems[diagIdx];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pengaturan awal belajar"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#10101A]/60 p-4"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[16px] border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Compass className="h-5 w-5 text-[#5145B8] dark:text-[#A99CFF] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-heading text-lg font-bold text-[#191B30] dark:text-white">
                {step === 'prefs'
                  ? 'Rencanakan Belajar Anda'
                  : step === 'diagnostic'
                    ? `Tes Diagnostik Singkat (${diagIdx + 1}/${activeItems.length})`
                    : 'Peta Jalan Siap Digunakan'}
              </h2>
              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">
                  {step === 'diagnostic'
                    ? 'Progres tersimpan otomatis di server.'
                    : 'Dapat dilewati dan diubah kapan saja melalui Pengaturan.'}
                </p>
                {step === 'diagnostic' && <SaveStatusBadge status={saveState} />}
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup dialog"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#606176] hover:bg-[#F8F8FB] dark:hover:bg-[#212134] shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
            {errorMsg}
          </div>
        )}

        {step === 'prefs' && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-[#191B30] dark:text-[#E5E5EE] mb-2">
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
                        ? 'border-[#5145B8] bg-[#EEEBFF] dark:bg-[#A99CFF]/15 dark:border-[#A99CFF]'
                        : 'border-[#E5E5EE] dark:border-[#303044] hover:bg-[#F8F8FB] dark:hover:bg-[#212134]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#191B30] dark:text-white">{l.id}</p>
                    <p className="text-xs text-[#606176] dark:text-[#B5B5CA] mt-0.5">{l.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#191B30] dark:text-[#E5E5EE] mb-1.5">
                  2. Target ujian
                </label>
                <select
                  value={targetExam}
                  onChange={(e) => setTargetExam(e.target.value as TargetExamType)}
                  className="w-full rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#10101A] px-3 py-2 text-sm text-[#191B30] dark:text-white"
                >
                  {TARGET_EXAMS.map((ex) => (
                    <option key={ex} value={ex}>{ex}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#191B30] dark:text-[#E5E5EE] mb-1.5">
                  3. Durasi belajar harian
                </label>
                <select
                  value={dailyDurationMinutes}
                  onChange={(e) => setDailyDurationMinutes(Number(e.target.value) as 15 | 30 | 45 | 60)}
                  className="w-full rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#10101A] px-3 py-2 text-sm text-[#191B30] dark:text-white"
                >
                  {DURATIONS.map((d) => (
                    <option key={d} value={d}>{d} menit / hari</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191B30] dark:text-[#E5E5EE] mb-1.5">
                4. Perkiraan tanggal ujian (opsional)
              </label>
              <input
                type="date"
                value={targetExamDate}
                onChange={(e) => setTargetExamDate(e.target.value)}
                className="w-full rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#10101A] px-3 py-2 text-sm text-[#191B30] dark:text-white"
              />
            </div>

            <div>
              <p className="block text-xs font-semibold text-[#191B30] dark:text-[#E5E5EE] mb-1.5">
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
                        ? 'border-[#5145B8] bg-[#EEEBFF] dark:bg-[#5145B8]/20 text-[#5145B8] dark:text-[#A99CFF] font-semibold'
                        : 'border-[#E5E5EE] dark:border-[#303044] text-[#606176] dark:text-[#B5B5CA]'
                    } ${!s.enabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <p>{s.size} soal</p>
                    <p className="text-[10px] opacity-80 mt-0.5">
                      {s.enabled ? 'Tersedia' : `Butuh ${s.size} soal unik`}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[#E5E5EE] dark:border-[#303044] flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  onSkip();
                  onClose();
                }}
                className="text-xs font-medium text-[#606176] hover:text-[#191B30] dark:hover:text-white px-2 py-2"
              >
                Lewati dulu
              </button>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={finishWithoutDiagnostic}
                  className="rounded-lg border border-[#E5E5EE] dark:border-[#303044] px-3.5 py-2 text-xs font-semibold text-[#191B30] dark:text-white hover:bg-[#F8F8FB] dark:hover:bg-[#212134]"
                >
                  Simpan Tanpa Tes
                </button>
                <button
                  type="button"
                  disabled={diagnosticQuestions.length === 0 || startingDiag}
                  onClick={() => void handleStartDiagnostic()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#5145B8] hover:bg-[#4338A0] disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white"
                >
                  {startingDiag
                    ? 'Menyiapkan...'
                    : `Mulai Tes Diagnostik (${diagnosticQuestions.length} Soal)`}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 'diagnostic' && currentDiagQ && (
          <div className="space-y-4">
            <div className="h-1.5 rounded-full bg-[#EEEBFF] dark:bg-[#212134] overflow-hidden">
              <div
                className="h-full bg-[#5145B8] transition-all"
                style={{ width: `${((diagIdx + 1) / activeItems.length) * 100}%` }}
              />
            </div>
            <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">
              {currentDiagQ.category} · {currentDiagQ.subcategory} · {currentDiagQ.difficulty}
            </p>
            <p className="text-sm font-medium text-[#191B30] dark:text-white leading-relaxed">
              {currentDiagQ.prompt}
            </p>
            <div className="space-y-2">
              {currentDiagQ.options.map((opt) => {
                const selected = diagAnswers[currentDiagQ.id] === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={submittingDiag}
                    onClick={() => void handleSelectDiagnostic(currentDiagQ.id, opt.key)}
                    className={`w-full text-left rounded-xl border px-4 py-3 text-sm transition-colors disabled:opacity-60 ${
                      selected
                        ? 'border-[#5145B8] bg-[#EEEBFF] dark:bg-[#5145B8]/20 text-[#191B30] dark:text-white'
                        : 'border-[#E5E5EE] dark:border-[#303044] hover:border-[#5145B8] hover:bg-[#EEEBFF]/50 dark:hover:bg-[#5145B8]/10 text-[#191B30] dark:text-white'
                    }`}
                  >
                    <span className="font-bold mr-2">{opt.key}.</span>
                    <span>{opt.text}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#E5E5EE] dark:border-[#303044]">
              <button
                type="button"
                disabled={diagIdx === 0}
                onClick={() => handleNavigateDiag(diagIdx - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5EE] dark:border-[#303044] px-3 py-1.5 text-xs font-medium text-[#191B30] dark:text-white disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Sebelumnya
              </button>
              <button
                type="button"
                onClick={onClose}
                className="text-xs font-medium text-[#606176] dark:text-[#B5B5CA] hover:text-[#191B30] dark:hover:text-white"
              >
                Simpan & Lanjutkan Nanti
              </button>
            </div>
          </div>
        )}

        {step === 'result' && diagSummary && (
          <div className="space-y-4 text-center py-2">
            <CheckCircle2 className="h-10 w-10 text-[#15805D] dark:text-[#34D399] mx-auto" />
            <div>
              <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">Skor Diagnostik Awal</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-[#191B30] dark:text-white mt-1">
                {diagSummary.scorePct}%
              </p>
            </div>
            <p className="text-sm text-[#606176] dark:text-[#B5B5CA] leading-relaxed max-w-md mx-auto">
              Berdasarkan jawabanmu, kami menyarankan memulai penguatan dari kategori{' '}
              <strong className="text-[#191B30] dark:text-white">{diagSummary.weakCategory}</strong> dengan target {dailyDurationMinutes} menit per hari.
              Hasil ini adalah estimasi awal untuk menyusun peta jalan belajarmu.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[#5145B8] hover:bg-[#4338A0] px-6 py-2.5 text-sm font-semibold text-white"
            >
              Buka Dasbor Personal
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
