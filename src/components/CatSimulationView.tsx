import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Flag,
  Printer,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import type {
  AppView,
  ExamAnswerRecord,
  ExamPackage,
  ExamResultSummary,
  ExamScoringConfig,
  ExamSessionState,
  OptionKey,
} from '../types';
import { formatDurationMMSS } from '../lib/scoring';
import { MathFormula } from './MathFormula';
import { QuestionDiagram } from './QuestionDiagram';
import {
  authorizedFetch,
  getExamSessionToken,
  removeExamSessionToken,
  saveExamSessionToken,
} from '../lib/apiClient';
import { isFull110Package, type QuotaStatusDTO } from '../lib/quota';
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

interface CatSimulationViewProps {
  packages: ExamPackage[];
  activeConfig: ExamScoringConfig;
  selectedPackageId: string | null;
  resumeSessionId?: string | null;
  quota?: QuotaStatusDTO | null;
  userId: string;
  onClearSelectedPackage: () => void;
  onClearResumeSession?: () => void;
  onQuotaExhausted?: (quota: QuotaStatusDTO | null) => void;
  onQuotaUpdated?: (quota: QuotaStatusDTO) => void;
  onSessionChanged?: () => void;
  onResultCompleted: (result: ExamResultSummary) => void;
  onOpenReview: (result: ExamResultSummary) => void;
  onNavigate: (view: AppView) => void;
}

const ACTIVE_SESSION_STORAGE_KEY = 'lulusaja_active_cat_session_id';

export function CatSimulationView({
  packages,
  activeConfig,
  selectedPackageId,
  resumeSessionId,
  quota,
  onClearSelectedPackage,
  onClearResumeSession,
  onQuotaExhausted,
  onQuotaUpdated,
  onSessionChanged,
  onResultCompleted,
  onOpenReview,
  onNavigate,
}: CatSimulationViewProps) {
  const [session, setSession] = useState<ExamSessionState | null>(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ExamResultSummary | null>(null);
  const [savingStatus, setSavingStatus] = useState<SyncVisualState>('idle');
  const questionEnterRef = useRef<number>(Date.now());
  const autoSubmittedRef = useRef(false);

  const sendExamMutation = useCallback(
    async (sessionId: string, payload: Record<string, unknown>): Promise<boolean> => {
      const sessionToken = getExamSessionToken(sessionId);
      const res = await authorizedFetch(
        '/api/exam/save',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
        sessionToken
      );
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (typeof data.serverNowMs === 'number') {
          setServerOffsetMs(data.serverNowMs - Date.now());
        }
        return true;
      }
      const data = await res.json().catch(() => ({}));
      if (data.expired) {
        return true;
      }
      return false;
    },
    []
  );

  const startPackage = useCallback(
    async (packageId: string) => {
      setError('');
      setLoading(true);
      setResult(null);
      autoSubmittedRef.current = false;
      try {
        const res = await authorizedFetch('/api/exam/start', {
          method: 'POST',
          body: JSON.stringify({ packageId }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 403 && data.code === 'DAILY_QUOTA_EXHAUSTED') {
          if (data.quota) onQuotaUpdated?.(data.quota as QuotaStatusDTO);
          onQuotaExhausted?.((data.quota as QuotaStatusDTO) ?? quota ?? null);
          return;
        }
        if (res.status === 403 && data.code === 'PREMIUM_REQUIRED') {
          setError(data.error || 'Simulasi penuh 110 soal hanya tersedia untuk paket Premium.');
          return;
        }
        if (!res.ok) throw new Error(data.error || 'Gagal memulai sesi CAT.');
        const s = data.session as ExamSessionState & { serverNowMs: number };
        if (data.sessionToken) saveExamSessionToken(s.sessionId, String(data.sessionToken));
        if (data.quota) onQuotaUpdated?.(data.quota as QuotaStatusDTO);
        setServerOffsetMs(s.serverNowMs - Date.now());
        setSession(s);
        setSavingStatus('saved');
        localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, s.sessionId);
        questionEnterRef.current = Date.now();
        setRemainingSeconds(Math.max(0, Math.round((s.endsAtMs - s.serverNowMs) / 1000)));
        onSessionChanged?.();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memulai simulasi CAT.');
      } finally {
        setLoading(false);
      }
    },
    [onQuotaExhausted, onQuotaUpdated, onSessionChanged, quota]
  );

  const restoreSessionById = useCallback(async (targetId: string) => {
    try {
      const sessionToken = getExamSessionToken(targetId);
      const res = await authorizedFetch(`/api/exam/session/${encodeURIComponent(targetId)}`, {}, sessionToken);
      if (!res.ok) {
        localStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
        removeExamSessionToken(targetId);
        return;
      }
      const data = await res.json();
      const s = data.session as ExamSessionState & { serverNowMs: number };
      if (s.submitted && data.result) {
        localStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
        removeExamSessionToken(targetId);
        clearSessionSyncQueue(`cat:${targetId}`);
        setResult(data.result);
        onSessionChanged?.();
        return;
      }
      localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, s.sessionId);
      setServerOffsetMs(s.serverNowMs - Date.now());
      setSession(s);
      setSavingStatus(readPendingQueue(`cat:${s.sessionId}`).length > 0 ? 'offline' : 'saved');
      setRemainingSeconds(Math.max(0, Math.round((s.endsAtMs - s.serverNowMs) / 1000)));
    } catch {
      // Keep local queue intact when offline so user can retry on reconnect
    }
  }, [onSessionChanged]);

  // Resume active session after refresh or explicit dashboard resume click
  useEffect(() => {
    if (resumeSessionId) {
      restoreSessionById(resumeSessionId);
      onClearResumeSession?.();
      return;
    }
    if (selectedPackageId) {
      startPackage(selectedPackageId);
      onClearSelectedPackage();
      return;
    }
    const savedId = localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
    if (!savedId) return;
    restoreSessionById(savedId);
  }, [resumeSessionId, selectedPackageId, startPackage, restoreSessionById, onClearResumeSession, onClearSelectedPackage]);

  // Flush queued offline mutations on reconnect, focus, and interval
  useEffect(() => {
    if (!session || session.submitted) return;
    const tryFlush = async () => {
      const pending = readPendingQueue(`cat:${session.sessionId}`);
      if (pending.length === 0) return;
      if (!navigator.onLine) {
        setSavingStatus('offline');
        return;
      }
      setSavingStatus('saving');
      const outcome = await flushPendingQueue(`cat:${session.sessionId}`, async (item) => {
        const ok = await sendExamMutation(session.sessionId, item.payload);
        return { ok };
      });
      setSavingStatus(outcome.remaining > 0 ? 'offline' : 'saved');
    };
    window.addEventListener('online', tryFlush);
    document.addEventListener('visibilitychange', tryFlush);
    const interval = window.setInterval(tryFlush, 8000);
    return () => {
      window.removeEventListener('online', tryFlush);
      document.removeEventListener('visibilitychange', tryFlush);
      window.clearInterval(interval);
    };
  }, [session, sendExamMutation]);

  const handleSubmitExam = useCallback(async () => {
    if (!session || submitting) return;
    setSubmitting(true);
    setConfirmOpen(false);
    try {
      // Attempt best-effort flush of any pending offline mutations before final submit
      if (readPendingQueue(`cat:${session.sessionId}`).length > 0 && navigator.onLine) {
        await flushPendingQueue(`cat:${session.sessionId}`, async (item) => {
          const ok = await sendExamMutation(session.sessionId, item.payload);
          return { ok };
        });
      }
      const sessionToken = getExamSessionToken(session.sessionId);
      const res = await authorizedFetch(
        '/api/exam/submit',
        {
          method: 'POST',
          body: JSON.stringify({ sessionId: session.sessionId }),
        },
        sessionToken
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengumpulkan ujian.');
      localStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
      removeExamSessionToken(session.sessionId);
      clearSessionSyncQueue(`cat:${session.sessionId}`);
      setSession(null);
      setResult(data.result);
      onResultCompleted(data.result);
      onSessionChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengumpulkan ujian.');
    } finally {
      setSubmitting(false);
    }
  }, [session, submitting, onResultCompleted, onSessionChanged, sendExamMutation]);

  // Server-authoritative countdown ticker
  useEffect(() => {
    if (!session || session.submitted) return;
    const timer = window.setInterval(() => {
      const estimatedServerNow = Date.now() + serverOffsetMs;
      const left = Math.max(0, Math.ceil((session.endsAtMs - estimatedServerNow) / 1000));
      setRemainingSeconds(left);
      if (left <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        handleSubmitExam();
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [session, serverOffsetMs, handleSubmitExam]);

  function navigateQuestion(nextIndex: number) {
    if (!session) return;
    const bounded = Math.max(0, Math.min(session.questions.length - 1, nextIndex));
    questionEnterRef.current = Date.now();
    setSession((s) => (s ? { ...s, currentIndex: bounded } : s));
    const sessionToken = getExamSessionToken(session.sessionId);
    authorizedFetch(
      '/api/exam/save',
      {
        method: 'POST',
        body: JSON.stringify({ sessionId: session.sessionId, currentIndex: bounded }),
      },
      sessionToken
    ).catch(() => {
      // Non-blocking navigation save
    });
  }

  async function persistAnswer(
    questionId: string,
    selectedKey: OptionKey | null,
    uncertain: boolean,
    nextIndex?: number
  ) {
    if (!session) return;
    const deltaSeconds = Math.max(0, Math.round((Date.now() - questionEnterRef.current) / 1000));
    const prevSpent = session.answers[questionId]?.timeSpentSeconds ?? 0;
    const savedAtMs = Date.now();
    const newAnswer: ExamAnswerRecord = {
      questionId,
      selectedKey,
      uncertain,
      timeSpentSeconds: prevSpent + deltaSeconds,
      savedAt: new Date(savedAtMs).toISOString(),
    };
    questionEnterRef.current = savedAtMs;

    setSession((prev) =>
      prev
        ? {
            ...prev,
            answers: { ...prev.answers, [questionId]: newAnswer },
            currentIndex: typeof nextIndex === 'number' ? nextIndex : prev.currentIndex,
          }
        : prev
    );

    const sessionKey = `cat:${session.sessionId}`;
    const clientSeq = nextClientSeq(sessionKey);
    const payload = {
      sessionId: session.sessionId,
      questionId,
      selectedKey,
      uncertain,
      timeSpentSeconds: newAnswer.timeSpentSeconds,
      currentIndex: nextIndex ?? session.currentIndex,
      clientSeq,
      savedAtMs,
    };
    const mutationId = `ans:${questionId}`;

    enqueuePendingMutation({
      id: mutationId,
      sessionKey,
      endpoint: '/api/exam/save',
      clientSeq,
      payload,
      queuedAtMs: savedAtMs,
    });

    if (!navigator.onLine) {
      setSavingStatus('offline');
      return;
    }

    setSavingStatus('saving');
    try {
      const ok = await sendExamMutation(session.sessionId, payload);
      if (ok) {
        clearPendingMutation(sessionKey, mutationId, clientSeq);
        setSavingStatus(readPendingQueue(sessionKey).length > 0 ? 'offline' : 'saved');
      } else {
        setSavingStatus('offline');
      }
    } catch {
      setSavingStatus('offline');
    }
  }

  // ==================== RESULTS DASHBOARD ====================
  if (result) {
    const barData = (['TWK', 'TIU', 'TKP'] as const).map((cat) => ({
      name: cat,
      skor: result.categories[cat].score,
      ambang: result.categories[cat].passingThreshold,
      maks: result.categories[cat].maxScore,
    }));

    const shortenTopicLabel = (label: string) => {
      if (label === 'Bhinneka Tunggal Ika') return 'Bhinneka';
      if (label.length <= 13) return label;
      const words = label.split(/\s+/);
      if (words.length > 1 && words[0].length <= 12) {
        return words[0];
      }
      return `${label.slice(0, 11)}…`;
    };

    const radarData = result.topics.slice(0, 6).map((t) => ({
      subject: shortenTopicLabel(t.subcategory),
      fullName: t.subcategory,
      akurasi: t.accuracyPercent,
    }));

    const tkpDist = result.categories.TKP.tkpDistribution;

    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-navy-900 text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-emerald-400 mb-1">
              Hasil Simulasi CAT · {result.configLabel}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold">{result.packageTitle}</h1>
            <p className="text-sm text-slate-300 mt-2">
              Status simulasi:{' '}
              <strong className={result.overallPassed ? 'text-emerald-400' : 'text-amber-300'}>
                {result.overallPassed
                  ? 'Memenuhi Seluruh Ambang Batas Simulasi'
                  : 'Belum Memenuhi Seluruh Ambang Batas Simulasi'}
              </strong>
            </p>
            <p className="text-xs text-slate-400 mt-2 max-w-2xl leading-relaxed">
              {result.disclaimer}
            </p>
          </div>
          <div className="flex flex-col items-start lg:items-end shrink-0">
            <span className="text-xs text-slate-400">Total Skor</span>
            <span className="text-5xl font-extrabold font-mono tabular-nums">
              {result.totalScore}
              <span className="text-lg font-normal text-slate-400"> / {result.maxScore}</span>
            </span>
            <span className="text-xs font-mono text-slate-300 mt-1">
              Durasi: {formatDurationMMSS(result.timeTakenSeconds)} · Akurasi {result.overallAccuracyPercent}%
            </span>
          </div>
        </div>

        {/* Category Passing Threshold Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['TWK', 'TIU', 'TKP'] as const).map((cat) => {
            const c = result.categories[cat];
            const hasQuestions = c.maxScore > 0;
            const pct = hasQuestions ? Math.round((c.score / c.maxScore) * 100) : 0;
            return (
              <div
                key={cat}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
              >
                <div className="flex items-center justify-between mb-2">
                  <h2 className="font-bold text-navy-900 dark:text-white">{cat}</h2>
                  {hasQuestions ? (
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        c.passedThreshold
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {c.passedThreshold ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      {c.passedThreshold ? 'Lulus PG' : 'Di Bawah PG'}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">Tidak diuji</span>
                  )}
                </div>
                <p className="text-3xl font-bold font-mono tabular-nums text-navy-900 dark:text-white">
                  {c.score}
                  <span className="text-sm font-normal text-slate-400"> / {c.maxScore}</span>
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Ambang batas simulasi: {c.passingThreshold}
                </p>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 mt-3 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${c.passedThreshold ? 'bg-emerald-600' : 'bg-amber-500'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
                  Benar/Tinggi: {c.correctCount} · Kurang: {c.incorrectCount} · Kosong: {c.unansweredCount}
                </p>
              </div>
            );
          })}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h3 className="text-base font-bold text-navy-900 dark:text-white mb-4">
              Perbandingan Skor vs Ambang Batas
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="skor" name="Skor Anda" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="ambang" name="Ambang Batas" fill="#059669" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h3 className="text-base font-bold text-navy-900 dark:text-white mb-4">
              Peta Kekuatan Submateri (%)
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} outerRadius="68%" margin={{ top: 10, right: 24, bottom: 10, left: 24 }}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar
                    name="Akurasi"
                    dataKey="akurasi"
                    stroke="#1d4ed8"
                    fill="#1d4ed8"
                    fillOpacity={0.35}
                    dot={{ r: 3, fill: '#1d4ed8' }}
                  />
                  <Tooltip
                    formatter={(value) => [`${value}%`, 'Akurasi']}
                    labelFormatter={(_, payload) =>
                      payload && payload[0]?.payload?.fullName
                        ? String(payload[0].payload.fullName)
                        : ''
                    }
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* TKP distribution + Recommendations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {tkpDist && result.categories.TKP.maxScore > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <h3 className="text-base font-bold text-navy-900 dark:text-white mb-4">
                Distribusi Skor TKP (1–5)
              </h3>
              <div className="grid grid-cols-5 gap-2 text-center">
                {([5, 4, 3, 2, 1] as const).map((score) => (
                  <div
                    key={score}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 py-3"
                  >
                    <p className="text-xs text-slate-500">Skor {score}</p>
                    <p className="text-xl font-bold font-mono tabular-nums text-navy-900 dark:text-white mt-1">
                      {tkpDist[score]}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h3 className="text-base font-bold text-navy-900 dark:text-white mb-3">
              Rekomendasi Langkah Selanjutnya
            </h3>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
              {result.recommendations.map((rec) => (
                <li key={rec}>{rec}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <button
            type="button"
            onClick={() => onOpenReview(result)}
            className="rounded-lg bg-blue-700 hover:bg-blue-800 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Lihat Pembahasan
          </button>
          <button
            type="button"
            onClick={() => onOpenReview(result)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold"
          >
            Pelajari Kesalahan
          </button>
          <button
            type="button"
            onClick={() => startPackage(result.packageId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold"
          >
            <RotateCcw className="h-4 w-4" />
            Ulangi Ujian
          </button>
          <button
            type="button"
            onClick={() => onNavigate('practice')}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold"
          >
            Latihan Materi Lemah
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold"
          >
            <Printer className="h-4 w-4" />
            Unduh Hasil PDF
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:underline px-2 py-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Dashboard
          </button>
        </div>
      </div>
    );
  }

  // ==================== ACTIVE EXAM WORKSPACE ====================
  if (session) {
    const q = session.questions[session.currentIndex];
    const currentAnswer = session.answers[q.id];
    const answeredCount = session.questions.filter((item) => session.answers[item.id]?.selectedKey).length;
    const uncertainCount = session.questions.filter((item) => session.answers[item.id]?.uncertain).length;
    const progressPct = Math.round((answeredCount / session.questions.length) * 100);
    const isLowTime = remainingSeconds <= 120;

    return (
      <div className="space-y-5">
        {/* Top CAT Bar */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Simulasi CAT · {session.packageTitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-1 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
              <span>Terjawab: {answeredCount}/{session.questions.length}</span>
              <span>·</span>
              <span>Ragu-ragu: {uncertainCount}</span>
              <span>·</span>
              <SaveStatusBadge status={savingStatus} className="font-sans" />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`flex items-center gap-2 rounded-lg border px-3.5 py-2 font-mono text-base font-bold tabular-nums ${
                isLowTime
                  ? 'border-red-500 bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-navy-900 dark:text-white'
              }`}
              aria-label="Sisa waktu ujian"
            >
              <Clock className="h-4 w-4" />
              <span>{formatDurationMMSS(remainingSeconds)}</span>
            </div>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap"
            >
              <Send className="h-4 w-4" />
              Selesai
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-emerald-600 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Active Question Panel */}
          <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <span>
                <strong className="text-blue-700 dark:text-blue-400">{q.category}</strong> · {q.subcategory} · {q.difficulty}
              </span>
              <span className="font-mono tabular-nums font-semibold">
                Nomor {session.currentIndex + 1} dari {session.questions.length}
              </span>
            </div>

            <p className="text-base sm:text-lg leading-relaxed font-medium text-navy-900 dark:text-slate-100 mb-4">
              {q.prompt}
            </p>
            {q.latex && <MathFormula latex={q.latex} className="mb-4" />}
            {(q.figuralSpec || q.svgDiagramType) && (
              <QuestionDiagram
                type={q.svgDiagramType}
                figuralSpec={q.figuralSpec}
                selectedOptionKey={currentAnswer?.selectedKey ?? undefined}
              />
            )}
            {q.tableData && (
              <div className="my-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
                    <tr>
                      {q.tableData.headers.map((h) => (
                        <th key={h} className="px-4 py-2">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {q.tableData.rows.map((row, idx) => (
                      <tr key={idx}>
                        {row.map((cell, ci) => (
                          <td key={ci} className={`px-4 py-2 ${ci > 0 ? 'font-mono tabular-nums' : ''}`}>
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="space-y-2.5 mt-5">
              {q.options.map((opt) => {
                const selected = currentAnswer?.selectedKey === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() =>
                      persistAnswer(q.id, opt.key, currentAnswer?.uncertain ?? false)
                    }
                    className={`w-full flex items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                      selected
                        ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-200 font-semibold'
                        : 'border-slate-200 dark:border-slate-700 hover:border-blue-400 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    <span className="font-mono font-bold mt-0.5 shrink-0">{opt.key}.</span>
                    <span>{opt.text}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={session.currentIndex === 0}
                onClick={() => navigateQuestion(session.currentIndex - 1)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Sebelumnya
              </button>

              <button
                type="button"
                onClick={() =>
                  persistAnswer(
                    q.id,
                    currentAnswer?.selectedKey ?? null,
                    !(currentAnswer?.uncertain ?? false)
                  )
                }
                className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
                  currentAnswer?.uncertain
                    ? 'border-amber-500 bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300'
                    : 'border-amber-400 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30'
                }`}
              >
                <Flag className="h-4 w-4" />
                {currentAnswer?.uncertain ? 'Batalkan Ragu-ragu' : 'Tandai Ragu-ragu'}
              </button>

              <button
                type="button"
                disabled={session.currentIndex >= session.questions.length - 1}
                onClick={() => navigateQuestion(session.currentIndex + 1)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
              >
                Berikutnya
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Question Navigator Grid */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h2 className="text-sm font-bold text-navy-900 dark:text-white mb-3">
              Navigasi Soal CAT
            </h2>
            <div className="grid grid-cols-5 gap-2 max-h-96 overflow-y-auto pr-1">
              {session.questions.map((item, idx) => {
                const ans = session.answers[item.id];
                const isCur = idx === session.currentIndex;
                let cls = 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700';
                if (isCur) {
                  cls = 'bg-blue-700 text-white border-blue-700';
                } else if (ans?.uncertain) {
                  cls = 'bg-amber-400 text-amber-950 border-amber-500';
                } else if (ans?.selectedKey) {
                  cls = 'bg-emerald-600 text-white border-emerald-600';
                }
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateQuestion(idx)}
                    className={`h-10 rounded-lg border text-xs font-mono font-bold tabular-nums transition-colors ${cls}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span>Biru: Soal aktif</span>
              <span>Hijau: Terjawab</span>
              <span>Kuning: Ragu-ragu</span>
              <span>Abu-abu: Belum</span>
            </div>
            <p className="mt-4 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Kunci jawaban dan pembahasan tidak ditampilkan selama simulasi berlangsung. Penilaian dihitung aman oleh server setelah ujian dikumpulkan.
            </p>
          </div>
        </div>

        {/* Submission Confirmation Dialog */}
        {confirmOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl">
              <div className="flex items-start gap-3 mb-4">
                <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-lg font-bold text-navy-900 dark:text-white">
                    Kumpulkan Simulasi CAT?
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    Anda telah menjawab <strong className="font-mono">{answeredCount}</strong> dari{' '}
                    <strong className="font-mono">{session.questions.length}</strong> soal
                    {uncertainCount > 0 ? ` (${uncertainCount} masih ditandai ragu-ragu)` : ''}.
                    Setelah dikumpulkan, skor akan langsung dihitung oleh server.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium"
                >
                  Kembali ke Ujian
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitExam}
                  className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 px-4 py-2 text-sm font-semibold text-white"
                >
                  {submitting ? 'Menilai...' : 'Ya, Kumpulkan Sekarang'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== LOBBY ====================
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 dark:text-white">Simulasi CAT</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Antarmuka simulasi terinspirasi alur ujian berbasis komputer dengan timer server-authoritative dan penilaian otomatis di backend.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-sm">
        <p className="font-semibold text-navy-900 dark:text-white mb-1">
          Konfigurasi Aktif: {activeConfig.label}
        </p>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          TWK {activeConfig.categories.TWK.questionCount} soal (PG {activeConfig.categories.TWK.passingThreshold}) ·{' '}
          TIU {activeConfig.categories.TIU.questionCount} soal (PG {activeConfig.categories.TIU.passingThreshold}) ·{' '}
          TKP {activeConfig.categories.TKP.questionCount} soal (PG {activeConfig.categories.TKP.passingThreshold}) ·{' '}
          Durasi {activeConfig.durationMinutes} menit.{' '}
          Catatan: konfigurasi ini adalah referensi historis yang dapat diubah administrator.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/50 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {packages.map((pkg) => {
          const isFull110 = isFull110Package(pkg.id, pkg.questionCount);
          const isFreeUser = quota ? !quota.isUnlimited : false;
          const lockedByPlan = isFreeUser && (pkg.isPremium || isFull110);
          const willBeCapped =
            isFreeUser &&
            !lockedByPlan &&
            pkg.questionCount > (quota?.remaining ?? 10);

          return (
            <div
              key={pkg.id}
              className="rounded-2xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {pkg.type} · {pkg.categoryFocus}
                  </p>
                  {(pkg.isPremium || isFull110) && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#5145B8] px-2.5 py-0.5 text-[10px] font-bold text-[#F2D59B]">
                      <Crown className="h-3 w-3 text-[#D4AF6A]" />
                      {isFull110 ? 'Khusus Premium (110 Soal)' : 'Premium'}
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-bold text-navy-900 dark:text-white mb-2">{pkg.title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-3">
                  {pkg.description}
                </p>
                {willBeCapped && (
                  <p className="text-xs font-medium text-[#B45309] dark:text-[#FBBF24] mb-3">
                    Versi gratis menyesuaikan sisa kuota hari ini ({quota?.remaining ?? 10} dari {quota?.limit ?? 10} soal).
                  </p>
                )}
              </div>
              <div className="pt-4 border-t border-slate-100 dark:border-[#303044] flex items-center justify-between gap-4">
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {pkg.questionCount} soal · {pkg.durationMinutes} menit
                </span>
                {lockedByPlan ? (
                  <button
                    type="button"
                    onClick={() => onNavigate('pricing')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#5145B8] hover:bg-[#4338A0] px-4 py-2 text-xs font-semibold text-white transition-colors"
                  >
                    <Crown className="h-3.5 w-3.5 text-[#D4AF6A]" />
                    Upgrade ke Premium
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => startPackage(pkg.id)}
                    className="rounded-lg bg-[#5145B8] hover:bg-[#4338A0] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white transition-colors"
                  >
                    {loading ? 'Menyiapkan...' : 'Mulai Simulasi'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
