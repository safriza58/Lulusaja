import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  Flag,
  History,
  Info,
  Play,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { auth } from '../lib/firebase';
import {
  INTELLIGENCE_DOMAINS,
  INTELLIGENCE_RESULT_DISCLAIMER,
  INTELLIGENCE_TEST_TAGLINE,
  INTELLIGENCE_TEST_TITLE,
  getDomainLabel,
} from '../lib/intelligenceEngine';
import type {
  IntelligenceAnswerRecord,
  IntelligenceResultRecord,
  PublicIntelligenceQuestion,
} from '../lib/intelligenceTypes';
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
import { IntelligenceVisualPrompt, VisualCellSvg } from './IntelligenceVisualSvg';

const STORAGE_ACTIVE_KEY = 'lulusaja_intel_active_session_v1';
const STORAGE_HISTORY_KEY = 'lulusaja_intel_history_v1';

interface StoredActiveSession {
  attemptId: string;
  attemptToken: string;
}

interface MetaResponse {
  title: string;
  tagline: string;
  disclaimer: string;
  testVersion: {
    versionId: string;
    label: string;
    totalQuestions: number;
    estimatedMinutesMin: number;
    estimatedMinutesMax: number;
    durationMinutesDefault: number;
    status: string;
  };
  availableQuestionCount: number;
  difficultyBlueprint: { Mudah: number; Menengah: number; Sulit: number };
  domains: {
    id: string;
    name: string;
    shortName: string;
    targetCount: number;
    availableCount: number;
    description: string;
  }[];
  irtEnabled: boolean;
  iqConversionEnabled: boolean;
}

async function getAuthHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(extra || {}) };
  try {
    const user = auth?.currentUser;
    if (user) {
      const token = await user.getIdToken();
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Guest fallback uses x-attempt-token
  }
  return headers;
}

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m} mnt ${s} dtk`;
}

function readLocalHistory(): IntelligenceResultRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalHistory(item: IntelligenceResultRecord) {
  try {
    const existing = readLocalHistory().filter((r) => r.resultId !== item.resultId);
    localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify([item, ...existing].slice(0, 15)));
  } catch {
    // ignore storage quota
  }
}

export function IntelligenceTestView({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [stage, setStage] = useState<'landing' | 'exam' | 'result' | 'history'>('landing');
  const [meta, setMeta] = useState<MetaResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Active exam state
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [attemptToken, setAttemptToken] = useState<string | null>(null);
  const [questions, setQuestions] = useState<PublicIntelligenceQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, IntelligenceAnswerRecord>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [endsAtMs, setEndsAtMs] = useState<number>(0);
  const [serverOffsetMs, setServerOffsetMs] = useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(3600);
  const [saveState, setSaveState] = useState<SyncVisualState>('idle');
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showNavMobile, setShowNavMobile] = useState(false);

  // Working Memory timed stimulus state (tracks per-question revealed/hidden status)
  const [memoryPhase, setMemoryPhase] = useState<
    Record<string, 'ready' | 'showing' | 'hidden'>
  >({});
  const [memoryCountdown, setMemoryCountdown] = useState<number>(0);

  // Results & History
  const [activeResult, setActiveResult] = useState<IntelligenceResultRecord | null>(null);
  const [historyList, setHistoryList] = useState<IntelligenceResultRecord[]>(() =>
    readLocalHistory()
  );
  const [showReview, setShowReview] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'incorrect' | 'unanswered'>('all');

  const clientSeqRef = useRef<number>(1);
  const autoSubmitTriggeredRef = useRef<boolean>(false);

  const loadMeta = useCallback(async () => {
    try {
      const res = await fetch('/api/intelligence/meta');
      if (!res.ok) return;
      const data = (await res.json()) as MetaResponse;
      setMeta(data);
    } catch {
      // silent
    }
  }, []);

  const loadHistory = useCallback(async () => {
    const local = readLocalHistory();
    if (!isAuthenticated) {
      setHistoryList(local);
      return;
    }
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/intelligence/results/mine', { headers });
      if (res.ok) {
        const data = (await res.json()) as { results?: IntelligenceResultRecord[] };
        const serverResults = Array.isArray(data.results) ? data.results : [];
        const mergedMap = new Map<string, IntelligenceResultRecord>();
        for (const r of [...serverResults, ...local]) mergedMap.set(r.resultId, r);
        setHistoryList(
          Array.from(mergedMap.values()).sort((a, b) =>
            b.completedAt.localeCompare(a.completedAt)
          )
        );
      } else {
        setHistoryList(local);
      }
    } catch {
      setHistoryList(local);
    }
  }, [isAuthenticated]);

  const resumeSavedSession = useCallback(async () => {
    try {
      const raw = localStorage.getItem(STORAGE_ACTIVE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as StoredActiveSession;
      if (!saved?.attemptId || !saved?.attemptToken) return;
      const headers = await getAuthHeaders({ 'x-attempt-token': saved.attemptToken });
      const res = await fetch(`/api/intelligence/attempts/${saved.attemptId}`, { headers });
      if (!res.ok) {
        localStorage.removeItem(STORAGE_ACTIVE_KEY);
        return;
      }
      const data = await res.json();
      if (data.submitted) {
        localStorage.removeItem(STORAGE_ACTIVE_KEY);
        return;
      }
      setAttemptId(data.attemptId);
      setAttemptToken(saved.attemptToken);
      setQuestions(data.questions || []);
      setAnswers(data.answers || {});
      setCurrentIndex(data.currentIndex || 0);
      setEndsAtMs(data.endsAtMs);
      setServerOffsetMs((data.serverNowMs || Date.now()) - Date.now());
      const maxSeq = Object.values(data.answers || {}).reduce(
        (m: number, a: unknown) => Math.max(m, (a as IntelligenceAnswerRecord)?.clientSeq || 0),
        0
      );
      clientSeqRef.current = maxSeq + 1;
    } catch {
      // ignore
    }
  }, []);

  const flushIntelQueue = useCallback(async (activeId: string, token: string) => {
    const key = `intel:${activeId}`;
    const result = await flushPendingQueue(key, async (item) => {
      const headers = await getAuthHeaders({ 'x-attempt-token': token });
      const res = await fetch(item.endpoint, {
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

  useEffect(() => {
    loadMeta();
    loadHistory();
    resumeSavedSession();
  }, [loadMeta, loadHistory, resumeSavedSession]);

  useEffect(() => {
    if (!attemptId || !attemptToken || stage !== 'exam') return;
    if (readPendingQueue(`intel:${attemptId}`).length > 0) {
      setSaveState('offline');
      void flushIntelQueue(attemptId, attemptToken);
    }
    const onOnline = () => void flushIntelQueue(attemptId, attemptToken);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void flushIntelQueue(attemptId, attemptToken);
    };
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    const id = window.setInterval(() => {
      if (readPendingQueue(`intel:${attemptId}`).length > 0) {
        void flushIntelQueue(attemptId, attemptToken);
      }
    }, 8000);
    return () => {
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(id);
    };
  }, [attemptId, attemptToken, stage, flushIntelQueue]);

  const handleSubmitAttempt = useCallback(async () => {
    if (!attemptId || !attemptToken || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const headers = await getAuthHeaders({ 'x-attempt-token': attemptToken });
      const res = await fetch(`/api/intelligence/attempts/${attemptId}/submit`, {
        method: 'POST',
        headers,
      });
      const data = await res.json();
      if (!res.ok || !data.result) {
        setErrorMsg(data.error || 'Gagal mengakhiri tes. Silakan coba kembali.');
        setSubmitting(false);
        return;
      }
      const result = data.result as IntelligenceResultRecord;
      clearSessionSyncQueue(`intel:${attemptId}`);
      localStorage.removeItem(STORAGE_ACTIVE_KEY);
      saveLocalHistory(result);
      setActiveResult(result);
      setHistoryList((prev) => [result, ...prev.filter((r) => r.resultId !== result.resultId)]);
      setAttemptId(null);
      setAttemptToken(null);
      setConfirmEndOpen(false);
      setShowReview(false);
      setStage('result');
    } catch {
      setErrorMsg('Koneksi terputus saat menghitung skor. Coba tekan Akhiri Tes kembali.');
    } finally {
      setSubmitting(false);
    }
  }, [attemptId, attemptToken, submitting]);

  // Authoritative server-synced countdown timer
  useEffect(() => {
    if (stage !== 'exam' || !endsAtMs) return;
    const tick = () => {
      const syncedNow = Date.now() + serverOffsetMs;
      const rem = Math.max(0, Math.ceil((endsAtMs - syncedNow) / 1000));
      setRemainingSeconds(rem);
      if (rem <= 0 && !autoSubmitTriggeredRef.current) {
        autoSubmitTriggeredRef.current = true;
        handleSubmitAttempt();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [stage, endsAtMs, serverOffsetMs, handleSubmitAttempt]);

  const currentQuestion = questions[currentIndex] || null;

  // Timed Working Memory stimulus reveal -> hide countdown
  useEffect(() => {
    if (stage !== 'exam' || !currentQuestion?.memoryStimulus) return;
    const qid = currentQuestion.id;
    const phase = memoryPhase[qid] ?? 'ready';
    if (phase !== 'showing') return;

    if (memoryCountdown <= 0) {
      setMemoryPhase((prev) => ({ ...prev, [qid]: 'hidden' }));
      return;
    }
    const timer = window.setTimeout(() => {
      setMemoryCountdown((c) => c - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [stage, currentQuestion, memoryPhase, memoryCountdown]);

  async function handleStartTest() {
    setLoading(true);
    setErrorMsg(null);
    autoSubmitTriggeredRef.current = false;
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/intelligence/attempts/start', {
        method: 'POST',
        headers,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Tidak dapat memulai sesi tes.');
        setLoading(false);
        return;
      }
      localStorage.setItem(
        STORAGE_ACTIVE_KEY,
        JSON.stringify({ attemptId: data.attemptId, attemptToken: data.attemptToken })
      );
      setAttemptId(data.attemptId);
      setAttemptToken(data.attemptToken);
      setQuestions(data.questions || []);
      setAnswers(data.answers || {});
      setCurrentIndex(data.currentIndex || 0);
      setEndsAtMs(data.endsAtMs);
      setServerOffsetMs((data.serverNowMs || Date.now()) - Date.now());
      setMemoryPhase({});
      clientSeqRef.current = 1;
      setStage('exam');
    } catch {
      setErrorMsg('Gagal terhubung ke server untuk memulai tes.');
    } finally {
      setLoading(false);
    }
  }

  function handleResumeActive() {
    if (attemptId && questions.length > 0) {
      setStage('exam');
    }
  }

  async function persistAnswer(
    questionId: string,
    selectedOptionId: string | null,
    flagged: boolean,
    nextIndex?: number
  ) {
    if (!attemptId || !attemptToken) return;
    const key = `intel:${attemptId}`;
    const seq = nextClientSeq(key, clientSeqRef.current - 1);
    clientSeqRef.current = seq + 1;
    const record: IntelligenceAnswerRecord = {
      questionId,
      selectedOptionId,
      flagged,
      timeSpentSeconds: 0,
      savedAt: new Date().toISOString(),
      clientSeq: seq,
    };
    setAnswers((prev) => ({ ...prev, [questionId]: record }));
    setSaveState('saving');

    const payload = {
      questionId,
      selectedOptionId,
      flagged,
      timeSpentSeconds: 0,
      clientSeq: seq,
      currentIndex: nextIndex ?? currentIndex,
    };
    const mutationId = `ans:${questionId}`;
    enqueuePendingMutation({
      id: mutationId,
      sessionKey: key,
      endpoint: `/api/intelligence/attempts/${attemptId}/answer`,
      payload,
      clientSeq: seq,
      queuedAtMs: Date.now(),
    });

    try {
      const headers = await getAuthHeaders({ 'x-attempt-token': attemptToken });
      const res = await fetch(`/api/intelligence/attempts/${attemptId}/answer`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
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

  function handleNavigateQuestion(nextIdx: number) {
    const clamped = Math.max(0, Math.min(questions.length - 1, nextIdx));
    setCurrentIndex(clamped);
    if (attemptId && attemptToken && currentQuestion) {
      const prev = answers[currentQuestion.id];
      void persistAnswer(
        currentQuestion.id,
        prev?.selectedOptionId ?? null,
        Boolean(prev?.flagged),
        clamped
      );
    }
  }

  function handleSelectOption(optionId: string) {
    if (!currentQuestion) return;
    const prev = answers[currentQuestion.id];
    persistAnswer(currentQuestion.id, optionId, Boolean(prev?.flagged));
  }

  function handleToggleFlag() {
    if (!currentQuestion) return;
    const prev = answers[currentQuestion.id];
    persistAnswer(currentQuestion.id, prev?.selectedOptionId ?? null, !prev?.flagged);
  }

  function handleRevealMemoryStimulus() {
    if (!currentQuestion?.memoryStimulus) return;
    const qid = currentQuestion.id;
    setMemoryCountdown(currentQuestion.memoryStimulus.displaySeconds);
    setMemoryPhase((prev) => ({ ...prev, [qid]: 'showing' }));
  }

  const answeredCount = useMemo(
    () => questions.filter((q) => Boolean(answers[q.id]?.selectedOptionId)).length,
    [questions, answers]
  );
  const flaggedCount = useMemo(
    () => questions.filter((q) => Boolean(answers[q.id]?.flagged)).length,
    [questions, answers]
  );
  const unansweredCount = Math.max(0, questions.length - answeredCount);
  const progressPct =
    questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  // ============================================================================
  // STAGE 1: LANDING PAGE
  // ============================================================================
  if (stage === 'landing') {
    const domains = meta?.domains ?? INTELLIGENCE_DOMAINS.map((d) => ({ ...d, availableCount: d.targetCount }));
    const minMin = meta?.testVersion.estimatedMinutesMin ?? 50;
    const maxMin = meta?.testVersion.estimatedMinutesMax ?? 70;
    const totalQ = meta?.availableQuestionCount ?? 80;

    return (
      <div className="space-y-6">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-2xl border border-[#191B30] bg-[#191B30] text-white p-6 sm:p-10">
          <svg
            aria-hidden="true"
            viewBox="0 0 800 280"
            fill="none"
            className="pointer-events-none absolute right-0 top-0 h-full w-auto opacity-[0.14]"
          >
            <circle cx="640" cy="140" r="110" stroke="#2DD4BF" strokeWidth="1" />
            <circle cx="640" cy="140" r="65" stroke="#0F766E" strokeWidth="1.2" />
            <path d="M530 140H750M640 30V250M562 62L718 218M718 62L562 218" stroke="#2DD4BF" strokeWidth="0.9" />
          </svg>
          <div className="relative z-10 max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2DD4BF]">
              {INTELLIGENCE_TEST_TITLE}
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight [text-wrap:balance]">
              Seberapa kuat kemampuan berpikirmu?
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {INTELLIGENCE_TEST_TAGLINE} Asesmen kognitif terstruktur berisi{' '}
              <span className="font-semibold text-white tabular-nums">{totalQ} soal</span> untuk memetakan
              lima dimensi berpikir dengan estimasi waktu{' '}
              <span className="font-semibold text-white tabular-nums">{minMin}–{maxMin} menit</span>.
            </p>

            <div className="pt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={handleStartTest}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 px-6 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                <Play className="h-4 w-4" />
                {loading ? 'Menyiapkan 80 Soal...' : 'Mulai Tes'}
              </button>

              {attemptId && questions.length > 0 && (
                <button
                  type="button"
                  onClick={handleResumeActive}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#14B8A6]/60 bg-[#0F766E]/30 hover:bg-[#0F766E]/50 px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap"
                >
                  <Clock className="h-4 w-4 text-[#2DD4BF]" />
                  Lanjutkan Sesi Aktif
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  loadHistory();
                  setStage('history');
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-600 hover:border-[#2DD4BF] px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                <History className="h-4 w-4" />
                Riwayat Hasil ({historyList.length})
              </button>
            </div>
          </div>
        </section>

        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {errorMsg}
          </div>
        )}

        {/* Quick Specs */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-5">
            <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">Jumlah Soal</p>
            <p className="text-2xl font-bold tabular-nums text-[#191B30] dark:text-white mt-1.5">
              {totalQ}
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-5">
            <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">Estimasi Waktu</p>
            <p className="text-2xl font-bold tabular-nums text-[#191B30] dark:text-white mt-1.5">
              {minMin}–{maxMin} <span className="text-sm font-normal text-[#606176]">mnt</span>
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-5">
            <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">Domain Kognitif</p>
            <p className="text-2xl font-bold tabular-nums text-[#191B30] dark:text-white mt-1.5">
              5 <span className="text-sm font-normal text-[#606176]">aspek</span>
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-5">
            <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">Status Instrumen</p>
            <p className="text-sm font-bold text-[#191B30] dark:text-white mt-2">
              Asesmen Awal (Non-IQ)
            </p>
          </div>
        </section>

        {/* 5 Domains Breakdown */}
        <section className="rounded-2xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-6">
          <h2 className="text-base font-bold text-[#191B30] dark:text-white mb-4">
            Komposisi 5 Kemampuan yang Diukur
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {domains.map((d) => (
              <div
                key={d.id}
                className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#191B30] dark:text-white">{d.name}</h3>
                  <span className="text-xs font-semibold tabular-nums text-[#0F766E] dark:text-[#2DD4BF]">
                    {d.availableCount} soal
                  </span>
                </div>
                <p className="text-xs text-[#606176] dark:text-[#B5B5CA] leading-relaxed">
                  {d.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Honest Instructions & Scientific Disclaimer */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-6 space-y-3">
            <h2 className="text-base font-bold text-[#191B30] dark:text-white">
              Petunjuk Pengerjaan
            </h2>
            <ul className="space-y-2 text-xs text-[#606176] dark:text-[#B5B5CA] leading-relaxed list-disc pl-5">
              <li>Pastikan Anda berada di lingkungan tenang dengan koneksi stabil selama 50–70 menit.</li>
              <li>Jawaban tersimpan otomatis ke server; timer terus berjalan sesuai waktu server walaupun halaman dimuat ulang.</li>
              <li>Pada bagian <strong>Memori Kerja</strong>, stimulus tampil hanya beberapa detik lalu disembunyikan secara otomatis sebelum pertanyaan dijawab.</li>
              <li>Gunakan fitur <strong>Tandai Ragu</strong> dan grid navigasi 80 soal untuk meninjau butir yang belum terjawab sebelum menekan Akhiri Tes.</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-300">
              <Info className="h-4.5 w-4.5 shrink-0" />
              <h2 className="text-sm font-bold">Catatan Transparansi & Batasan Ilmiah</h2>
            </div>
            <p className="text-xs text-amber-950/90 dark:text-amber-100/90 leading-relaxed">
              {INTELLIGENCE_RESULT_DISCLAIMER}
            </p>
            <p className="text-xs text-amber-900/80 dark:text-amber-200/80 leading-relaxed">
              Arsitektur sistem sudah disiapkan untuk kalibrasi Item Response Theory (IRT 2PL) dan norma populasi di masa depan, namun konversi skor IQ (100 + 15Z) tetap <strong>dinonaktifkan</strong> sampai validasi empiris dan tinjauan profesional selesai.
            </p>
          </div>
        </section>
      </div>
    );
  }

  // ============================================================================
  // STAGE 2: ACTIVE 80-ITEM EXAM VIEW
  // ============================================================================
  if (stage === 'exam' && currentQuestion) {
    const currentAns = answers[currentQuestion.id];
    const memStim = currentQuestion.memoryStimulus;
    const memPhase = memStim ? memoryPhase[currentQuestion.id] ?? 'ready' : null;
    const isMemoryLocked = Boolean(memStim && memPhase !== 'hidden');

    return (
      <div className="space-y-4">
        {/* Top Bar */}
        <header className="sticky top-14 z-10 rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white/95 dark:bg-[#191927]/95 backdrop-blur px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-sm font-bold text-[#191B30] dark:text-white tabular-nums whitespace-nowrap">
              Soal {currentIndex + 1} / {questions.length}
            </span>
            <span className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] whitespace-nowrap">
              {getDomainLabel(currentQuestion.domain)}
            </span>
            <SaveStatusBadge status={saveState} className="hidden sm:inline-flex" />
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-mono font-bold tabular-nums ${
                remainingSeconds < 300
                  ? 'border-red-300 bg-red-50 text-red-700'
                  : 'border-[#E5E5EE] dark:border-[#303044] bg-[#F8F8FB] dark:bg-slate-800 text-[#191B30] dark:text-white'
              }`}
            >
              <Clock className="h-4 w-4" />
              {formatTimer(remainingSeconds)}
            </div>
            <button
              type="button"
              onClick={() => setConfirmEndOpen(true)}
              className="rounded-lg bg-[#191B30] hover:bg-slate-800 dark:bg-[#0F766E] dark:hover:bg-[#115E59] px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap"
            >
              Akhiri Tes
            </button>
          </div>
        </header>

        {/* Linear Progress Bar */}
        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-[#0F766E] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Question Card */}
          <article className="lg:col-span-8 rounded-2xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-5 sm:p-6 space-y-5">
            {/* Working Memory Timed Stimulus Box */}
            {memStim && (
              <div className="rounded-xl border border-[#14B8A6]/30 dark:border-[#14B8A6]/35 bg-[#F0FDFA] dark:bg-[#2DD4BF]/12 p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                    {memPhase === 'hidden' ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                    <span>
                      {memPhase === 'ready'
                        ? 'Stimulus Memori Kerja'
                        : memPhase === 'showing'
                          ? `Menghilang dalam ${memoryCountdown} detik`
                          : 'Stimulus telah disembunyikan'}
                    </span>
                  </div>
                  {memPhase === 'hidden' && (
                    <span className="text-[11px] font-medium text-[#606176] dark:text-[#B5B5CA]">
                      Silakan jawab pertanyaan di bawah
                    </span>
                  )}
                </div>

                {memPhase === 'ready' && (
                  <div className="space-y-3">
                    <p className="text-xs text-[#191B30] dark:text-slate-200 leading-relaxed">
                      {memStim.instruction} Stimulus hanya ditampilkan selama{' '}
                      <strong className="tabular-nums">{memStim.displaySeconds} detik</strong> lalu
                      disembunyikan otomatis.
                    </p>
                    <button
                      type="button"
                      onClick={handleRevealMemoryStimulus}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-4 py-2 text-xs font-semibold text-white"
                    >
                      <Eye className="h-4 w-4" />
                      Tampilkan Stimulus ({memStim.displaySeconds} detik)
                    </button>
                  </div>
                )}

                {memPhase === 'showing' && (
                  <div
                    className={
                      memStim.kind === 'grid'
                        ? 'grid grid-cols-3 gap-2.5 max-w-xs mx-auto pt-1'
                        : memStim.kind === 'pairs'
                          ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1'
                          : 'flex flex-wrap items-center justify-center gap-2.5 pt-1'
                    }
                  >
                    {memStim.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-[#0F766E]/30 bg-white dark:bg-[#191927] px-4 py-3 text-center text-base sm:text-lg font-bold tabular-nums text-[#191B30] dark:text-white"
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Question Prompt */}
            <div className="space-y-3">
              <p className="text-[11px] font-medium text-[#606176] dark:text-[#B5B5CA]">
                Kesulitan sementara: {currentQuestion.provisionalDifficulty} · ID {currentQuestion.id}
              </p>
              <h2 className="text-base sm:text-lg font-semibold text-[#191B30] dark:text-white leading-relaxed">
                {memStim && memPhase !== 'hidden'
                  ? 'Tekan "Tampilkan Stimulus" di atas dan hafalkan informasi sebelum pertanyaan dibuka.'
                  : currentQuestion.question}
              </h2>
            </div>

            {/* Visual Reasoning Inline SVG Prompt */}
            {currentQuestion.visualSpec && (
              <IntelligenceVisualPrompt spec={currentQuestion.visualSpec} />
            )}

            {/* Answer Options (A–D) — strictly hidden while Working Memory stimulus is active */}
            {isMemoryLocked ? (
              <div className="rounded-xl border border-dashed border-[#E5E5EE] dark:border-[#303044] bg-[#F8F8FB] dark:bg-slate-800/40 px-4 py-6 text-center text-xs text-[#606176] dark:text-[#B5B5CA]">
                Pilihan jawaban akan dibuka otomatis setelah stimulus disembunyikan.
              </div>
            ) : (
            <div
              className={
                currentQuestion.visualSpec
                  ? 'grid grid-cols-2 sm:grid-cols-4 gap-3'
                  : 'space-y-2.5'
              }
            >
              {currentQuestion.options.map((opt) => {
                const selected = currentAns?.selectedOptionId === opt.optionId;
                const visualOpt = currentQuestion.visualSpec?.optionCells.find(
                  (c) => c.optionId === opt.optionId
                );

                if (visualOpt) {
                  return (
                    <button
                      key={opt.optionId}
                      type="button"
                      disabled={isMemoryLocked}
                      onClick={() => handleSelectOption(opt.optionId)}
                      className={`rounded-xl border p-3 flex flex-col items-center gap-2 transition-colors ${
                        selected
                          ? 'border-[#0F766E] bg-[#F0FDFA] dark:bg-[#2DD4BF]/14 ring-1 ring-[#0F766E]'
                          : 'border-[#E5E5EE] dark:border-[#303044] hover:border-[#2DD4BF]'
                      }`}
                    >
                      <VisualCellSvg item={visualOpt.cell} sizePx={76} label={`Opsi ${opt.key}`} />
                      <span
                        className={`text-xs font-bold ${
                          selected ? 'text-[#0F766E] dark:text-[#2DD4BF]' : 'text-[#191B30] dark:text-white'
                        }`}
                      >
                        Pilihan {opt.key}
                      </span>
                    </button>
                  );
                }

                return (
                  <button
                    key={opt.optionId}
                    type="button"
                    disabled={isMemoryLocked}
                    onClick={() => handleSelectOption(opt.optionId)}
                    className={`w-full text-left rounded-xl border px-4 py-3 flex items-start gap-3 transition-colors disabled:opacity-50 ${
                      selected
                        ? 'border-[#0F766E] bg-[#F0FDFA] dark:bg-[#2DD4BF]/14 ring-1 ring-[#0F766E]'
                        : 'border-[#E5E5EE] dark:border-[#303044] hover:border-[#2DD4BF]'
                    }`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 rounded-md text-xs font-bold items-center justify-center shrink-0 mt-0.5 ${
                        selected
                          ? 'bg-[#0F766E] text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-[#191B30] dark:text-slate-200'
                      }`}
                    >
                      {opt.key}
                    </span>
                    <span className="text-sm text-[#191B30] dark:text-slate-100 leading-relaxed">
                      {opt.text}
                    </span>
                  </button>
                );
              })}
            </div>
            )}

            {/* Footer Controls */}
            <div className="pt-4 border-t border-[#E5E5EE] dark:border-[#303044] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleNavigateQuestion(currentIndex - 1)}
                disabled={currentIndex === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EE] dark:border-[#303044] px-3.5 py-2 text-xs font-semibold text-[#191B30] dark:text-white disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Sebelumnya
              </button>

              <button
                type="button"
                onClick={handleToggleFlag}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  currentAns?.flagged
                    ? 'border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                    : 'border-[#E5E5EE] dark:border-[#303044] text-[#606176] dark:text-[#B5B5CA] hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                {currentAns?.flagged ? 'Ditandai Ragu' : 'Tandai Ragu'}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (currentIndex < questions.length - 1) {
                    handleNavigateQuestion(currentIndex + 1);
                  } else {
                    setConfirmEndOpen(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-4 py-2 text-xs font-semibold text-white"
              >
                {currentIndex < questions.length - 1 ? 'Berikutnya' : 'Selesai'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </article>

          {/* 80-Item Question Navigator */}
          <aside className="lg:col-span-4 rounded-2xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-4">
            <button
              type="button"
              onClick={() => setShowNavMobile((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-bold text-[#191B30] dark:text-white lg:cursor-default"
            >
              <span>Navigasi {questions.length} Soal</span>
              <span className="tabular-nums text-[#606176] dark:text-[#B5B5CA] font-normal lg:hidden">
                {showNavMobile ? 'Tutup' : 'Buka'}
              </span>
            </button>
            <div className="mt-2.5 flex items-center gap-3 text-[11px] text-[#606176] dark:text-[#B5B5CA] tabular-nums">
              <span>Terjawab: {answeredCount}</span>
              <span>Ragu: {flaggedCount}</span>
              <span>Kosong: {unansweredCount}</span>
            </div>

            <div className={`${showNavMobile ? 'grid' : 'hidden'} lg:grid grid-cols-8 sm:grid-cols-10 lg:grid-cols-8 gap-1.5 mt-3 max-h-96 overflow-y-auto pr-1`}>
              {questions.map((q, idx) => {
                const a = answers[q.id];
                const isCurrent = idx === currentIndex;
                const isAnswered = Boolean(a?.selectedOptionId);
                const isFlagged = Boolean(a?.flagged);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => handleNavigateQuestion(idx)}
                    className={`h-8 rounded-md text-xs font-semibold tabular-nums border transition-colors ${
                      isCurrent
                        ? 'border-[#191B30] bg-[#191B30] text-white dark:border-[#2DD4BF] dark:bg-[#0F766E]'
                        : isFlagged
                          ? 'border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                          : isAnswered
                            ? 'border-[#14B8A6] bg-[#F0FDFA] text-[#0F766E] dark:border-[#14B8A6]/60 dark:bg-[#2DD4BF]/14 dark:text-[#2DD4BF]'
                            : 'border-[#E5E5EE] dark:border-[#303044] text-[#606176] hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </aside>
        </div>

        {/* Confirm End Modal */}
        {confirmEndOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#191B30]/60 p-4">
            <div className="w-full max-w-md rounded-2xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-6 space-y-4 shadow-xl">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-base font-bold text-[#191B30] dark:text-white">
                    Akhiri LulusAja Intelligence Test?
                  </h3>
                  <p className="text-xs text-[#606176] dark:text-[#B5B5CA] mt-1 leading-relaxed">
                    Anda telah menjawab <strong className="tabular-nums">{answeredCount}</strong> dari{' '}
                    <strong className="tabular-nums">{questions.length}</strong> soal
                    {unansweredCount > 0 ? ` (${unansweredCount} soal masih kosong)` : ''}. Setelah
                    dikirim, jawaban tidak dapat diubah lagi.
                  </p>
                </div>
              </div>
              {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmEndOpen(false)}
                  className="rounded-lg border border-[#E5E5EE] dark:border-[#303044] px-4 py-2 text-xs font-semibold text-[#191B30] dark:text-white"
                >
                  Kembali Mengerjakan
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitAttempt}
                  className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white"
                >
                  {submitting ? 'Menghitung...' : 'Ya, Akhiri & Lihat Hasil'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // STAGE 3: RESULT REPORT
  // ============================================================================
  if (stage === 'result' && activeResult) {
    const radarData = activeResult.domainScores.map((d) => ({
      domain: d.name.replace('Penalaran ', '').replace('Kemampuan ', ''),
      akurasi: d.accuracyPercent,
      fullMark: 100,
    }));
    const filteredReview = activeResult.reviewedItems.filter((item) => {
      if (reviewFilter === 'incorrect') return !item.isUnanswered && !item.isCorrect;
      if (reviewFilter === 'unanswered') return item.isUnanswered;
      return true;
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
              Laporan Hasil · {activeResult.testVersionLabel}
            </p>
            <h1 className="text-2xl font-bold text-[#191B30] dark:text-white mt-0.5">
              Ringkasan Performa Kognitif
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setStage('history')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] px-3.5 py-2 text-xs font-semibold text-[#191B30] dark:text-white"
            >
              <History className="h-4 w-4" />
              Riwayat
            </button>
            <button
              type="button"
              onClick={() => setStage('landing')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-4 py-2 text-xs font-semibold text-white"
            >
              <RotateCcw className="h-4 w-4" />
              Kembali / Tes Ulang
            </button>
          </div>
        </div>

        {/* Prominent Scientific Disclaimer */}
        <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/25 p-4 flex items-start gap-3">
          <Info className="h-4.5 w-4.5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-950 dark:text-amber-100 leading-relaxed">
            <strong>Disclaimer:</strong> {activeResult.disclaimer}
          </p>
        </div>

        {/* Core Raw Metrics */}
        <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-4">
            <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">Skor Mentah</p>
            <p className="text-2xl font-bold tabular-nums text-[#191B30] dark:text-white mt-1">
              {activeResult.rawScore} <span className="text-sm font-normal text-[#606176]">/ {activeResult.totalQuestions}</span>
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-4">
            <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">Akurasi</p>
            <p className="text-2xl font-bold tabular-nums text-[#0F766E] dark:text-[#2DD4BF] mt-1">
              {activeResult.accuracyPercent}%
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-4">
            <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">Benar</p>
            <p className="text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
              {activeResult.correctCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-4">
            <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">Salah / Kosong</p>
            <p className="text-2xl font-bold tabular-nums text-[#191B30] dark:text-white mt-1">
              {activeResult.incorrectCount} / {activeResult.unansweredCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-4">
            <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">Durasi</p>
            <p className="text-lg font-bold tabular-nums text-[#191B30] dark:text-white mt-1.5">
              {formatDuration(activeResult.durationSeconds)}
            </p>
          </div>
        </section>

        {/* Charts */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-5">
            <h2 className="text-sm font-bold text-[#191B30] dark:text-white mb-3">
              Profil Kemampuan per Domain (%)
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#CBD5E1" />
                  <PolarAngleAxis dataKey="domain" tick={{ fontSize: 11, fill: '#606176' }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <Radar name="Akurasi (%)" dataKey="akurasi" stroke="#0F766E" fill="#0F766E" fillOpacity={0.28} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-5">
            <h2 className="text-sm font-bold text-[#191B30] dark:text-white mb-3">
              Jumlah Benar per Domain
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activeResult.domainScores}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E5EE" />
                  <XAxis
                    dataKey="name"
                    tickFormatter={(v: string) => v.replace('Penalaran ', '').replace('Kemampuan ', '')}
                    tick={{ fontSize: 11, fill: '#606176' }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#606176' }} />
                  <Tooltip />
                  <Bar dataKey="correct" name="Benar" fill="#0F766E" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="total" name="Total Soal" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* Strengths, Areas to Improve, Recommendations */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
              Kekuatan Utama
            </h3>
            <ul className="space-y-1.5 text-xs text-[#191B30] dark:text-[#B5B5CA] leading-relaxed list-disc pl-4">
              {activeResult.strengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-amber-700 dark:text-amber-400">
              Area Perlu Ditingkatkan
            </h3>
            <ul className="space-y-1.5 text-xs text-[#191B30] dark:text-[#B5B5CA] leading-relaxed list-disc pl-4">
              {activeResult.areasToImprove.length > 0 ? (
                activeResult.areasToImprove.map((s, i) => <li key={i}>{s}</li>)
              ) : (
                <li>Seluruh domain berada pada kategori baik/sangat baik pada sesi ini.</li>
              )}
            </ul>
          </div>
          <div className="rounded-2xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-[#0F766E] dark:text-[#2DD4BF]">
              Rekomendasi Pengembangan
            </h3>
            <ul className="space-y-1.5 text-xs text-[#191B30] dark:text-[#B5B5CA] leading-relaxed list-disc pl-4">
              {activeResult.recommendations.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Psychometric / Research Layer Transparency Box (strictly disabled) */}
        <section className="rounded-2xl border border-[#E5E5EE] dark:border-[#303044] bg-[#F8F8FB] dark:bg-[#191927]/60 p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#191B30] dark:text-white">
            <ShieldCheck className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" />
            <span>Status Kalibrasi Psikometrik (IRT 2PL & Konversi Skor IQ)</span>
          </div>
          <p className="text-xs text-[#606176] dark:text-[#B5B5CA] leading-relaxed">
            <strong>Model IRT 2PL:</strong> Nonaktif — {activeResult.irtAnalysis.reason}
          </p>
          <p className="text-xs text-[#606176] dark:text-[#B5B5CA] leading-relaxed">
            <strong>Konversi IQ (100 + 15Z):</strong> Nonaktif — {activeResult.iqConversion.reason}
          </p>
        </section>

        {/* Collapsible Explanation Review */}
        <section className="rounded-2xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-5">
          <button
            type="button"
            onClick={() => setShowReview((v) => !v)}
            className="w-full flex items-center justify-between text-sm font-bold text-[#191B30] dark:text-white"
          >
            <span>Tinjau Pembahasan Jawaban ({activeResult.reviewedItems.length} Soal)</span>
            {showReview ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showReview && (
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ['all', 'Semua'],
                    ['incorrect', 'Salah'],
                    ['unanswered', 'Kosong'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setReviewFilter(key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                      reviewFilter === key
                        ? 'border-[#0F766E] bg-[#0F766E] text-white'
                        : 'border-[#E5E5EE] dark:border-[#303044] text-[#606176]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="divide-y divide-[#E5E5EE] dark:divide-slate-800">
                {filteredReview.map((item) => (
                  <div key={item.questionId} className="py-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#191B30] dark:text-white">
                        {item.questionId} · {getDomainLabel(item.domain)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          item.isCorrect
                            ? 'text-emerald-700'
                            : item.isUnanswered
                              ? 'text-[#606176]'
                              : 'text-red-700'
                        }`}
                      >
                        {item.isCorrect ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" />
                        )}
                        {item.isCorrect ? 'Benar' : item.isUnanswered ? 'Kosong' : 'Salah'}
                      </span>
                    </div>
                    <p className="text-sm text-[#191B30] dark:text-slate-200">{item.question}</p>
                    <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">
                      Kunci:{' '}
                      <strong className="text-[#191B30] dark:text-white">
                        {item.options.find((o) => o.optionId === item.correctOptionId)?.key}
                      </strong>{' '}
                      · Jawaban Anda:{' '}
                      <strong>
                        {item.selectedOptionId
                          ? item.options.find((o) => o.optionId === item.selectedOptionId)?.key
                          : '—'}
                      </strong>
                    </p>
                    <p className="text-xs text-[#606176] dark:text-[#B5B5CA] leading-relaxed">
                      {item.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    );
  }

  // ============================================================================
  // STAGE 4: HISTORY VIEW
  // ============================================================================
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#191B30] dark:text-white">
            Riwayat Hasil Intelligence Test
          </h1>
          <p className="text-xs text-[#606176] dark:text-[#B5B5CA] mt-0.5">
            Setiap hasil menyimpan versi instrumen untuk menjaga konsistensi perbandingan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setStage('landing')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-4 py-2 text-xs font-semibold text-white"
        >
          <Brain className="h-4 w-4" />
          Kembali ke Halaman Tes
        </button>
      </div>

      {historyList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-10 text-center space-y-2">
          <History className="h-6 w-6 text-[#606176] mx-auto" />
          <p className="text-sm font-semibold text-[#191B30] dark:text-white">
            Belum ada riwayat pengerjaan
          </p>
          <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">
            Selesaikan satu sesi LulusAja Intelligence Test untuk melihat laporan performa di sini.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E5EE] dark:border-[#303044] text-[#606176] dark:text-[#B5B5CA]">
                <th className="p-4 font-medium">Tanggal</th>
                <th className="p-4 font-medium">Versi Instrumen</th>
                <th className="p-4 font-medium">Skor Mentah</th>
                <th className="p-4 font-medium">Akurasi</th>
                <th className="p-4 font-medium">Durasi</th>
                <th className="p-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5EE] dark:divide-slate-800">
              {historyList.map((r) => (
                <tr key={r.resultId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="p-4 tabular-nums text-[#191B30] dark:text-white whitespace-nowrap">
                    {new Date(r.completedAt).toLocaleString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="p-4 text-[#606176] dark:text-[#B5B5CA]">{r.testVersionLabel}</td>
                  <td className="p-4 font-bold tabular-nums text-[#191B30] dark:text-white whitespace-nowrap">
                    {r.rawScore}/{r.totalQuestions}
                  </td>
                  <td className="p-4 font-semibold tabular-nums text-[#0F766E] dark:text-[#2DD4BF] whitespace-nowrap">
                    {r.accuracyPercent}%
                  </td>
                  <td className="p-4 tabular-nums text-[#606176] dark:text-[#B5B5CA] whitespace-nowrap">
                    {formatDuration(r.durationSeconds)}
                  </td>
                  <td className="p-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveResult(r);
                        setShowReview(false);
                        setStage('result');
                      }}
                      className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline"
                    >
                      Lihat Laporan →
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
