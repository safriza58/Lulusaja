import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Eraser,
  EyeOff,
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
  onFocusModeChange?: (active: boolean) => void;
  onResultCompleted: (result: ExamResultSummary) => void;
  onOpenReview: (result: ExamResultSummary) => void;
  onNavigate: (view: AppView) => void;
}

const ACTIVE_SESSION_STORAGE_KEY = 'lulusaja_active_cat_session_id';
const CAT_DRAFT_PREFIX = 'lulusaja_cat_draft_';

function saveCatDraftSnapshot(session: ExamSessionState) {
  try {
    localStorage.setItem(`${CAT_DRAFT_PREFIX}${session.sessionId}`, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

function readCatDraftSnapshot(sessionId: string): ExamSessionState | null {
  try {
    const raw = localStorage.getItem(`${CAT_DRAFT_PREFIX}${sessionId}`);
    return raw ? (JSON.parse(raw) as ExamSessionState) : null;
  } catch {
    return null;
  }
}

function clearCatDraftSnapshot(sessionId: string) {
  try {
    localStorage.removeItem(`${CAT_DRAFT_PREFIX}${sessionId}`);
  } catch {
    // Ignore
  }
}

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
  onFocusModeChange,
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
  const [navFilter, setNavFilter] = useState<'ALL' | 'UNANSWERED' | 'UNCERTAIN'>('ALL');
  const [eliminatedMap, setEliminatedMap] = useState<Record<string, OptionKey[]>>({});
  const questionEnterRef = useRef<number>(Date.now());
  const autoSubmittedRef = useRef(false);

  // Auto Focus Mode when active exam session is running (distraction-free CAT BKN style)
  useEffect(() => {
    onFocusModeChange?.(Boolean(session && !result));
  }, [session, result, onFocusModeChange]);

  useEffect(() => {
    return () => {
      onFocusModeChange?.(false);
    };
  }, [onFocusModeChange]);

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
      setNavFilter('ALL');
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
        saveCatDraftSnapshot(s);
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
    const localDraft = readCatDraftSnapshot(targetId);
    try {
      const sessionToken = getExamSessionToken(targetId);
      const res = await authorizedFetch(`/api/exam/session/${encodeURIComponent(targetId)}`, {}, sessionToken);
      if (!res.ok) {
        if (res.status === 403 || res.status === 404) {
          localStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
          removeExamSessionToken(targetId);
          clearCatDraftSnapshot(targetId);
        } else if (localDraft && !localDraft.submitted) {
          setSession(localDraft);
          setRemainingSeconds(Math.max(0, Math.round((localDraft.endsAtMs - Date.now()) / 1000)));
          setSavingStatus('offline');
        }
        return;
      }
      const data = await res.json();
      const s = data.session as ExamSessionState & { serverNowMs: number };
      if (s.submitted && data.result) {
        localStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
        removeExamSessionToken(targetId);
        clearCatDraftSnapshot(targetId);
        clearSessionSyncQueue(`cat:${targetId}`);
        setResult(data.result);
        onSessionChanged?.();
        return;
      }
      // Merge any unsynced answers from local draft if newer or offline
      const mergedAnswers: Record<string, ExamAnswerRecord> = { ...(localDraft?.answers || {}), ...s.answers };
      const mergedSession: ExamSessionState = { ...s, answers: mergedAnswers };
      localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, s.sessionId);
      saveCatDraftSnapshot(mergedSession);
      setServerOffsetMs(s.serverNowMs - Date.now());
      setSession(mergedSession);
      setSavingStatus(readPendingQueue(`cat:${s.sessionId}`).length > 0 ? 'offline' : 'saved');
      setRemainingSeconds(Math.max(0, Math.round((s.endsAtMs - s.serverNowMs) / 1000)));
    } catch {
      // Offline: restore from local snapshot so answers and position stay intact
      if (localDraft && !localDraft.submitted) {
        setSession(localDraft);
        setRemainingSeconds(Math.max(0, Math.round((localDraft.endsAtMs - Date.now()) / 1000)));
        setSavingStatus('offline');
      }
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
      clearCatDraftSnapshot(session.sessionId);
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

  const navigateQuestion = useCallback((nextIndex: number) => {
    if (!session) return;
    const bounded = Math.max(0, Math.min(session.questions.length - 1, nextIndex));
    questionEnterRef.current = Date.now();
    setSession((s) => {
      if (!s) return s;
      const updated = { ...s, currentIndex: bounded };
      saveCatDraftSnapshot(updated);
      return updated;
    });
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
  }, [session]);

  const persistAnswer = useCallback(async (
    questionId: string,
    selectedKey: OptionKey | null,
    uncertain: boolean,
    nextIndex?: number
  ) => {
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

    setSession((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        answers: { ...prev.answers, [questionId]: newAnswer },
        currentIndex: typeof nextIndex === 'number' ? nextIndex : prev.currentIndex,
      };
      saveCatDraftSnapshot(updated);
      return updated;
    });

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
  }, [session, sendExamMutation]);

  // Keyboard shortcuts during active exam
  useEffect(() => {
    if (!session || session.submitted || confirmOpen) return;
    const q = session.questions[session.currentIndex];
    if (!q) return;
    const currentAnswer = session.answers[q.id];

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navigateQuestion(session.currentIndex - 1);
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        navigateQuestion(session.currentIndex + 1);
        return;
      }
      if ((e.key === 'Backspace' || e.key === 'Delete') && currentAnswer?.selectedKey) {
        e.preventDefault();
        void persistAnswer(q.id, null, currentAnswer?.uncertain ?? false);
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        void persistAnswer(q.id, currentAnswer?.selectedKey ?? null, !(currentAnswer?.uncertain ?? false));
        return;
      }
      const keyMap: Record<string, OptionKey> = {
        a: 'A', A: 'A', '1': 'A',
        b: 'B', B: 'B', '2': 'B',
        c: 'C', C: 'C', '3': 'C',
        d: 'D', D: 'D', '4': 'D',
        e: 'E', E: 'E', '5': 'E',
      };
      const chosen = keyMap[e.key];
      if (chosen && q.options.some((o) => o.key === chosen)) {
        e.preventDefault();
        void persistAnswer(q.id, chosen, currentAnswer?.uncertain ?? false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session, confirmOpen, navigateQuestion, persistAnswer]);

  function handleToggleEliminate(qid: string, optKey: OptionKey, e: React.MouseEvent) {
    e.stopPropagation();
    setEliminatedMap((prev) => {
      const cur = prev[qid] || [];
      const next = cur.includes(optKey) ? cur.filter((k) => k !== optKey) : [...cur, optKey];
      return { ...prev, [qid]: next };
    });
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
        <div className="rounded-2xl border border-[#1E293B] bg-[#0F172A] dark:bg-[#111E2D] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#2DD4BF] mb-1">
              Hasil Simulasi CAT · {result.configLabel}
            </p>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold">{result.packageTitle}</h1>
            <p className="text-sm text-slate-200 mt-2">
              Status simulasi:{' '}
              <strong className={result.overallPassed ? 'text-[#34D399]' : 'text-[#FBBF24]'}>
                {result.overallPassed
                  ? 'Memenuhi Seluruh Ambang Batas Simulasi'
                  : 'Belum Memenuhi Seluruh Ambang Batas Simulasi'}
              </strong>
            </p>
            <p className="text-xs text-slate-300 mt-2 max-w-2xl leading-relaxed">
              {result.disclaimer}
            </p>
          </div>
          <div className="flex flex-col items-start lg:items-end shrink-0">
            <span className="text-xs text-slate-300">Total Skor</span>
            <span className="text-5xl font-extrabold font-mono tabular-nums">
              {result.totalScore}
              <span className="text-lg font-normal text-slate-300"> / {result.maxScore}</span>
            </span>
            <span className="text-xs font-mono text-[#2DD4BF] mt-1">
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
                className="rounded-xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5"
              >
                <div className="flex items-center justify-between mb-2">
                  <h2 className="font-heading font-bold text-[#0F172A] dark:text-[#F8FAFC]">{cat}</h2>
                  {hasQuestions ? (
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        c.passedThreshold
                          ? 'text-[#059669] dark:text-[#34D399]'
                          : 'text-[#B45309] dark:text-[#FBBF24]'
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
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Tidak diuji</span>
                  )}
                </div>
                <p className="text-3xl font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {c.score}
                  <span className="text-sm font-normal text-[#64748B] dark:text-[#94A3B8]"> / {c.maxScore}</span>
                </p>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
                  Ambang batas simulasi: {c.passingThreshold}
                </p>
                <div className="h-2 rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] mt-3 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${c.passedThreshold ? 'bg-[#059669]' : 'bg-[#D97706]'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-3">
                  Benar/Tinggi: {c.correctCount} · Kurang: {c.incorrectCount} · Kosong: {c.unansweredCount}
                </p>
              </div>
            );
          })}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6">
            <h3 className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-4">
              Perbandingan Skor vs Ambang Batas
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.25} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: '1px solid #273244',
                      borderRadius: '10px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="skor" name="Skor Anda" fill="#0F766E" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="ambang" name="Ambang Batas" fill="#94A3B8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6">
            <h3 className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-4">
              Peta Kekuatan Submateri (%)
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} outerRadius="68%" margin={{ top: 10, right: 24, bottom: 10, left: 24 }}>
                  <PolarGrid stroke="#94A3B8" opacity={0.35} />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar
                    name="Akurasi"
                    dataKey="akurasi"
                    stroke="#0F766E"
                    fill="#14B8A6"
                    fillOpacity={0.35}
                    dot={{ r: 3, fill: '#0F766E' }}
                  />
                  <Tooltip
                    formatter={(value) => [`${value}%`, 'Akurasi']}
                    labelFormatter={(_, payload) =>
                      payload && payload[0]?.payload?.fullName
                        ? String(payload[0].payload.fullName)
                        : ''
                    }
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: '1px solid #273244',
                      borderRadius: '10px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* TKP distribution + Recommendations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {tkpDist && result.categories.TKP.maxScore > 0 && (
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6">
              <h3 className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-4">
                Distribusi Skor TKP (1–5)
              </h3>
              <div className="grid grid-cols-5 gap-2 text-center">
                {([5, 4, 3, 2, 1] as const).map((score) => (
                  <div
                    key={score}
                    className="rounded-lg border border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120]/60 py-3"
                  >
                    <p className="text-xs text-[#475569] dark:text-[#94A3B8]">Skor {score}</p>
                    <p className="text-xl font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC] mt-1">
                      {tkpDist[score]}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6">
            <h3 className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-3">
              Rekomendasi Langkah Selanjutnya
            </h3>
            <ul className="space-y-2 text-sm text-[#334155] dark:text-[#CBD5E1] list-disc pl-5">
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
            className="rounded-[10px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:text-[#042F2E] px-5 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            Lihat Pembahasan
          </button>
          <button
            type="button"
            onClick={() => onOpenReview(result)}
            className="rounded-[10px] border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] px-4 py-2.5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            Pelajari Kesalahan
          </button>
          <button
            type="button"
            onClick={() => startPackage(result.packageId)}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] px-4 py-2.5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            <RotateCcw className="h-4 w-4" />
            Ulangi Ujian
          </button>
          <button
            type="button"
            onClick={() => onNavigate('practice')}
            className="rounded-[10px] border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] px-4 py-2.5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            Latihan Materi Lemah
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] px-4 py-2.5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            <Printer className="h-4 w-4" />
            Unduh Hasil PDF
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#475569] dark:text-[#94A3B8] hover:underline px-2 py-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Dashboard
          </button>
        </div>
      </div>
    );
  }

  // ==================== ACTIVE EXAM WORKSPACE (CLEAN FOCUS UI) ====================
  if (session) {
    const q = session.questions[session.currentIndex];
    const currentAnswer = session.answers[q.id];
    const answeredCount = session.questions.filter((item) => session.answers[item.id]?.selectedKey).length;
    const uncertainCount = session.questions.filter((item) => session.answers[item.id]?.uncertain).length;
    const unansweredCount = Math.max(0, session.questions.length - answeredCount);
    const progressPct = Math.round((answeredCount / session.questions.length) * 100);
    const isLowTime = remainingSeconds <= 120;
    const hasSelected = Boolean(currentAnswer?.selectedKey);

    const getNavCellClass = (itemId: string, idx: number) => {
      const ans = session.answers[itemId];
      const isCur = idx === session.currentIndex;
      if (isCur) {
        return 'bg-[#0F766E] text-white border-[#0F766E] dark:bg-[#14B8A6] dark:text-[#042F2E] dark:border-[#14B8A6] ring-2 ring-[#0F766E]/30';
      }
      if (ans?.uncertain) {
        return 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B] dark:bg-[#B45309]/35 dark:text-[#FCD34D] dark:border-[#F59E0B]';
      }
      if (ans?.selectedKey) {
        return 'bg-[#059669] text-white border-[#059669]';
      }
      return 'bg-[#FFFFFF] dark:bg-[#111827] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#273244] hover:border-[#0F766E]';
    };

    const filteredNavItems = session.questions
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        const ans = session.answers[item.id];
        if (navFilter === 'UNANSWERED') return !ans?.selectedKey;
        if (navFilter === 'UNCERTAIN') return Boolean(ans?.uncertain);
        return true;
      });

    return (
      <div className="space-y-4">
        {/* Clean Single-Row Exam Status Header */}
        <div className="rounded-[16px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <p className="font-heading text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {session.packageTitle}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 mt-1 text-xs font-mono tabular-nums text-[#475569] dark:text-[#CBD5E1]">
              <span>Terjawab: <strong>{answeredCount}/{session.questions.length}</strong></span>
              <span>·</span>
              <span>Kosong: {unansweredCount}</span>
              <span>·</span>
              <span className="text-[#B45309] dark:text-[#FBBF24]">Ragu: {uncertainCount}</span>
              <span>·</span>
              <SaveStatusBadge status={savingStatus} className="font-sans" />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`flex items-center gap-2 rounded-[10px] border px-3.5 py-2 font-mono text-base font-bold tabular-nums ${
                isLowTime
                  ? 'border-[#DC2626] bg-[#FEF2F2] dark:bg-[#DC2626]/20 text-[#DC2626] dark:text-[#F87171]'
                  : 'border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]'
              }`}
              aria-label="Sisa waktu ujian"
            >
              <Clock className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" />
              <span>{formatDurationMMSS(remainingSeconds)}</span>
            </div>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#059669] hover:bg-[#047857] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap transition-colors"
            >
              <Send className="h-4 w-4" />
              Selesai Ujian
            </button>
          </div>
        </div>

        {/* Slim Progress Indicator */}
        <div className="h-1.5 rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden">
          <div
            className="h-full bg-[#0F766E] dark:bg-[#14B8A6] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {error && (
          <div className="rounded-lg border border-[#DC2626]/30 bg-[#FEF2F2] dark:bg-[#DC2626]/15 px-4 py-3 text-sm text-[#DC2626] dark:text-[#F87171]">
            {error}
          </div>
        )}

        {/* Mobile Quick Number Strip 1 2 3 ... */}
        <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-1">
          {session.questions.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateQuestion(idx)}
              className={`h-9 min-w-[36px] px-2 rounded-lg border text-xs font-mono font-bold tabular-nums shrink-0 transition-colors ${getNavCellClass(item.id, idx)}`}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Clean Active Question Panel */}
          <div className="lg:col-span-8 rounded-[18px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-[#E2E8F0] dark:border-[#273244] text-xs text-[#475569] dark:text-[#94A3B8]">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-[#F0FDFA] dark:bg-[#0F766E]/25 px-2 py-0.5 font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                  {q.category}
                </span>
                <span>{q.subcategory} · {q.difficulty}</span>
              </div>
              <span className="font-mono tabular-nums font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Soal {session.currentIndex + 1} dari {session.questions.length}
              </span>
            </div>

            <p className="text-[16px] sm:text-[17px] leading-[1.7] font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-4 whitespace-pre-line">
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
              <div className="my-4 overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-[#273244]">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F1F5F9] dark:bg-[#1E293B] text-xs font-semibold">
                    <tr>
                      {q.tableData.headers.map((h) => (
                        <th key={h} className="px-4 py-2">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#273244]">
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

            {/* Answer Options (Click another option to switch; click EyeOff to cross out distractor) */}
            <div className="space-y-2.5 mt-5">
              {q.options.map((opt) => {
                const selected = currentAnswer?.selectedKey === opt.key;
                const eliminated = (eliminatedMap[q.id] || []).includes(opt.key);
                return (
                  <div
                    key={opt.key}
                    className={`flex items-stretch rounded-xl border transition-colors ${
                      selected
                        ? 'border-[#0F766E] bg-[#F0FDFA] dark:bg-[#0F766E]/25 dark:border-[#2DD4BF] text-[#0F766E] dark:text-[#F8FAFC] font-semibold'
                        : 'border-[#E2E8F0] dark:border-[#273244] hover:border-[#0F766E] text-[#0F172A] dark:text-[#F8FAFC]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        persistAnswer(q.id, opt.key, currentAnswer?.uncertain ?? false)
                      }
                      className="flex-1 flex items-start gap-3 px-4 py-3 text-left text-[14px] leading-relaxed"
                    >
                      <span className="font-mono font-bold mt-0.5 shrink-0">{opt.key}.</span>
                      <span className={!selected && eliminated ? 'line-through opacity-45' : ''}>
                        {opt.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleToggleEliminate(q.id, opt.key, e)}
                      title={eliminated ? 'Batalkan coret opsi' : 'Coret opsi pengecoh'}
                      aria-label={eliminated ? `Batalkan coret ${opt.key}` : `Coret ${opt.key}`}
                      className={`px-3 border-l border-[#E2E8F0] dark:border-[#273244] rounded-r-xl flex items-center justify-center transition-colors ${
                        eliminated
                          ? 'bg-[#FEF3C7]/70 text-[#B45309] dark:bg-[#B45309]/20 dark:text-[#FBBF24]'
                          : 'text-[#94A3B8] hover:text-[#475569] dark:hover:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
                      }`}
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Exam Bottom Controls: Prev | Hapus Jawaban | Tandai Ragu | Simpan & Lanjut / Lewatkan */}
            <div className="mt-6 pt-5 border-t border-[#E2E8F0] dark:border-[#273244] flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                disabled={session.currentIndex === 0}
                onClick={() => navigateQuestion(session.currentIndex - 1)}
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] disabled:opacity-40 hover:border-[#0F766E] transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
                Sebelumnya
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!hasSelected}
                  onClick={() =>
                    persistAnswer(q.id, null, currentAnswer?.uncertain ?? false)
                  }
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#DC2626] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#DC2626]/15 disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
                >
                  <Eraser className="h-4 w-4" />
                  Hapus Jawaban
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
                  className={`inline-flex items-center gap-1.5 rounded-[10px] border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                    currentAnswer?.uncertain
                      ? 'border-[#D97706] bg-[#FEF3C7] dark:bg-[#B45309]/30 text-[#92400E] dark:text-[#FCD34D]'
                      : 'border-[#D97706]/50 text-[#B45309] dark:text-[#FBBF24] hover:bg-[#FEF3C7]/60 dark:hover:bg-[#B45309]/20'
                  }`}
                >
                  <Flag className="h-4 w-4" />
                  {currentAnswer?.uncertain ? 'Batal Ragu' : 'Ragu-ragu'}
                </button>
              </div>

              <button
                type="button"
                disabled={session.currentIndex >= session.questions.length - 1}
                onClick={() => navigateQuestion(session.currentIndex + 1)}
                className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:text-[#042F2E] px-4 py-2 text-xs sm:text-sm font-semibold text-white disabled:opacity-40 transition-colors"
              >
                {hasSelected ? 'Simpan & Lanjut' : 'Lewatkan'}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              Tips CAT: Klik opsi lain untuk mengganti pilihan, klik <strong>Hapus Jawaban</strong> atau tekan <code>Backspace</code> untuk mengosongkan kembali. Shortcut: <code>A–E</code> pilih · <code>R</code> ragu · <code>← →</code> pindah nomor.
            </p>
          </div>

          {/* Question Navigator Grid 1, 2, 3... with Quick Filter */}
          <div className="lg:col-span-4 lg:sticky lg:top-20 rounded-[18px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-heading text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Nomor Soal ({session.questions.length})
              </h2>
              <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] dark:bg-[#1E293B] p-0.5 text-[11px]">
                {[
                  { id: 'ALL', label: 'Semua' },
                  { id: 'UNANSWERED', label: `Kosong (${unansweredCount})` },
                  { id: 'UNCERTAIN', label: `Ragu (${uncertainCount})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setNavFilter(t.id as typeof navFilter)}
                    className={`rounded-md px-2 py-1 font-semibold transition-colors ${
                      navFilter === t.id
                        ? 'bg-[#FFFFFF] dark:bg-[#111827] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                        : 'text-[#475569] dark:text-[#94A3B8]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredNavItems.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] py-8 text-center">
                Tidak ada nomor pada kategori ini.
              </p>
            ) : (
              <div className="grid grid-cols-5 gap-2 max-h-80 overflow-y-auto pr-1">
                {filteredNavItems.map(({ item, idx }) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateQuestion(idx)}
                    className={`h-10 rounded-lg border text-xs font-mono font-bold tabular-nums transition-colors ${getNavCellClass(item.id, idx)}`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-4 pt-4 border-t border-[#E2E8F0] dark:border-[#273244] grid grid-cols-2 gap-y-1.5 gap-x-2 text-[11px] text-[#475569] dark:text-[#94A3B8]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0F766E] dark:bg-[#14B8A6]" /> Aktif
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#059669]" /> Terjawab
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#F59E0B]" /> Ragu-ragu
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs border border-[#CBD5E1] dark:border-[#475569]" /> Belum dijawab
              </span>
            </div>
            <p className="mt-4 text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
              Kunci jawaban tidak ditampilkan selama simulasi. Nilai dihitung aman oleh server setelah selesai ujian.
            </p>
          </div>
        </div>

        {/* Submission Confirmation Dialog */}
        {confirmOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/65 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6 shadow-xl">
              <div className="flex items-start gap-3 mb-4">
                <AlertTriangle className="h-5 w-5 text-[#D97706] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-heading text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Kumpulkan Simulasi CAT?
                  </h3>
                  <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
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
                  className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-4 py-2 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  Kembali ke Ujian
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitExam}
                  className="rounded-lg bg-[#059669] hover:bg-[#047857] disabled:opacity-60 px-4 py-2 text-sm font-semibold text-white transition-colors"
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
        <h1 className="font-heading text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">Simulasi CAT</h1>
        <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
          Layar ujian bebas distraksi dengan timer server, tombol ganti &amp; hapus jawaban, penanda ragu-ragu, serta coret opsi pengecoh.
        </p>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5 text-sm">
        <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] mb-1">
          Konfigurasi Aktif: {activeConfig.label}
        </p>
        <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
          TWK {activeConfig.categories.TWK.questionCount} soal (PG {activeConfig.categories.TWK.passingThreshold}) ·{' '}
          TIU {activeConfig.categories.TIU.questionCount} soal (PG {activeConfig.categories.TIU.passingThreshold}) ·{' '}
          TKP {activeConfig.categories.TKP.questionCount} soal (PG {activeConfig.categories.TKP.passingThreshold}) ·{' '}
          Durasi {activeConfig.durationMinutes} menit.{' '}
          Catatan: konfigurasi ini adalah acuan simulasi yang dapat diperbarui administrator.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-[#DC2626]/30 bg-[#FEF2F2] dark:bg-[#DC2626]/15 px-4 py-3 text-sm text-[#DC2626] dark:text-[#F87171]">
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
              className="rounded-2xl border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    {pkg.type} · {pkg.categoryFocus}
                  </p>
                  {(pkg.isPremium || isFull110) && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#0F172A] dark:bg-[#0F766E] px-2.5 py-0.5 text-[10px] font-bold text-[#FBBF24] dark:text-[#FEF3C7]">
                      <Crown className="h-3 w-3 text-[#FBBF24]" />
                      {isFull110 ? 'Khusus Premium (110 Soal)' : 'Premium'}
                    </span>
                  )}
                </div>
                <h2 className="font-heading text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-2">{pkg.title}</h2>
                <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed mb-3">
                  {pkg.description}
                </p>
                {willBeCapped && (
                  <p className="text-xs font-medium text-[#B45309] dark:text-[#FBBF24] mb-3">
                    Versi gratis menyesuaikan sisa kuota hari ini ({quota?.remaining ?? 10} dari {quota?.limit ?? 10} soal).
                  </p>
                )}
              </div>
              <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#273244] flex items-center justify-between gap-4">
                <span className="text-xs font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
                  {pkg.questionCount} soal · {pkg.durationMinutes} menit
                </span>
                {lockedByPlan ? (
                  <button
                    type="button"
                    onClick={() => onNavigate('pricing')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-4 py-2 text-xs font-semibold text-white transition-colors"
                  >
                    <Crown className="h-3.5 w-3.5 text-[#FBBF24]" />
                    Upgrade ke Premium
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => startPackage(pkg.id)}
                    className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:text-[#042F2E] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white transition-colors"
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

