import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  EyeOff,
  Flag,
  Lightbulb,
  Maximize2,
  Minimize2,
  RotateCcw,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import type {
  CurriculumVersion,
  ExamCategory,
  OptionKey,
  PracticeAttempt,
  Question,
} from '../types';
import {
  authorizedFetch,
  getExamSessionToken,
  saveExamSessionToken,
} from '../lib/apiClient';
import type { QuotaStatusDTO } from '../lib/quota';
import {
  clearPendingMutation,
  enqueuePendingMutation,
  flushPendingQueue,
  nextClientSeq,
  readPendingQueue,
  type SyncVisualState,
} from '../lib/sessionSync';
import { MathFormula } from './MathFormula';
import { QuestionDiagram } from './QuestionDiagram';
import { SaveStatusBadge } from './SaveStatusBadge';

interface PracticeViewProps {
  questions: Question[];
  bookmarkedIds: string[];
  attempts?: PracticeAttempt[];
  mistakeIds?: string[];
  quota?: QuotaStatusDTO | null;
  resumeSessionId?: string | null;
  onClearResumeSession?: () => void;
  onQuotaExhausted?: (quota: QuotaStatusDTO | null) => void;
  onQuotaUpdated?: (quota: QuotaStatusDTO) => void;
  onSessionChanged?: () => void;
  onToggleBookmark: (id: string) => void;
  onRecordAttempt: (question: Question, selectedKey: OptionKey, earnedScore: number, isCorrect: boolean) => void;
  onReportQuestion: (questionId: string, reason: string) => void;
  onOpenMaterials?: () => void;
  onFocusModeChange?: (active: boolean) => void;
  initialCategory?: 'ALL' | ExamCategory;
  initialQuestionId?: string;
  initialPreset?: PracticePreset;
}

const ACTIVE_PRACTICE_SESSION_KEY = 'lulusaja_active_practice_session_id';

export type PracticePreset =
  | 'all'
  | 'skd_2024'
  | 'skd_2026'
  | 'prediksi_2027'
  | 'induktif'
  | 'matriks'
  | 'hots'
  | 'weak'
  | 'daily';

const PRESET_TABS: { id: PracticePreset; label: string }[] = [
  { id: 'all', label: 'Semua Soal' },
  { id: 'skd_2026', label: 'SKD 2026–2027' },
  { id: 'skd_2024', label: 'SKD 2024' },
  { id: 'prediksi_2027', label: 'Prediksi 2027' },
  { id: 'induktif', label: 'Penalaran Induktif' },
  { id: 'matriks', label: 'Penalaran Matriks' },
  { id: 'hots', label: 'Latihan HOTS' },
  { id: 'weak', label: 'Materi Lemah' },
  { id: 'daily', label: 'Tantangan Harian' },
];

export function PracticeView({
  questions,
  bookmarkedIds,
  attempts = [],
  mistakeIds = [],
  quota,
  resumeSessionId,
  onClearResumeSession,
  onQuotaExhausted,
  onQuotaUpdated,
  onSessionChanged,
  onToggleBookmark,
  onRecordAttempt,
  onReportQuestion,
  onOpenMaterials,
  onFocusModeChange,
  initialCategory = 'ALL',
  initialQuestionId,
  initialPreset = 'all',
}: PracticeViewProps) {
  const [preset, setPreset] = useState<PracticePreset>(initialPreset);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ExamCategory>(initialCategory);
  const [curriculumFilter, setCurriculumFilter] = useState<'ALL' | CurriculumVersion>('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'unanswered' | 'wrong' | 'bookmarked' | 'hots' | 'visual'>('ALL');
  const [filtersExpanded, setFiltersExpanded] = useState<boolean>(false);
  const [focusActive, setFocusActive] = useState<boolean>(false);
  const [showAllOptionsDetail, setShowAllOptionsDetail] = useState<boolean>(false);
  const [eliminatedMap, setEliminatedMap] = useState<Record<string, OptionKey[]>>({});

  const [currentIndex, setCurrentIndex] = useState(() => {
    if (initialQuestionId) {
      const idx = questions.findIndex((q) => q.id === initialQuestionId);
      return idx >= 0 ? idx : 0;
    }
    return 0;
  });

  // Build latest persistent attempt map per questionId so answered questions NEVER disappear across refresh/reset
  const latestAttemptByQid = useMemo(() => {
    const map: Record<string, OptionKey> = {};
    // Iterate reverse-chronological or oldest-to-newest safely via timestamp
    const ordered = [...attempts].sort(
      (a, b) => new Date(a.attemptedAt).getTime() - new Date(b.attemptedAt).getTime()
    );
    for (const a of ordered) {
      if (a.questionId && a.selectedKey) {
        map[a.questionId] = a.selectedKey;
      }
    }
    return map;
  }, [attempts]);

  const [retryingIds, setRetryingIds] = useState<Record<string, boolean>>({});
  const [selectedMap, setSelectedMap] = useState<Record<string, OptionKey>>(() => ({
    ...latestAttemptByQid,
  }));
  const [flaggedMap, setFlaggedMap] = useState<Record<string, boolean>>({});
  const [activeSessionId, setActiveSessionId] = useState<string | null>(() =>
    localStorage.getItem(ACTIVE_PRACTICE_SESSION_KEY)
  );
  const [saveStatus, setSaveStatus] = useState<SyncVisualState>('idle');
  const [checkingAnswer, setCheckingAnswer] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportSuccess, setReportSuccess] = useState(false);

  // Continuously merge newly hydrated persistent attempts (e.g. from Firestore login or background sync)
  useEffect(() => {
    setSelectedMap((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const [qid, key] of Object.entries(latestAttemptByQid)) {
        if (!retryingIds[qid] && !next[qid]) {
          next[qid] = key;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [latestAttemptByQid, retryingIds]);

  // Sync focus mode cleanly with AppShell and ensure exit resets shell sidebar
  useEffect(() => {
    onFocusModeChange?.(focusActive);
  }, [focusActive, onFocusModeChange]);

  useEffect(() => {
    return () => {
      onFocusModeChange?.(false);
    };
  }, [onFocusModeChange]);

  // Restore saved practice session on mount or explicit Dashboard resume
  useEffect(() => {
    const targetId = resumeSessionId || localStorage.getItem(ACTIVE_PRACTICE_SESSION_KEY);
    if (!targetId) return;
    let mounted = true;
    (async () => {
      try {
        const token = getExamSessionToken(targetId);
        const res = await authorizedFetch(`/api/practice/session/${encodeURIComponent(targetId)}`, {}, token);
        if (!res.ok) {
          if (res.status === 404 || res.status === 403) {
            localStorage.removeItem(ACTIVE_PRACTICE_SESSION_KEY);
            if (mounted) setActiveSessionId(null);
          }
          return;
        }
        const data = await res.json();
        if (!mounted || !data.session) return;
        const s = data.session as {
          sessionId: string;
          currentIndex: number;
          status: string;
          answers: Record<string, { selectedKey: OptionKey | null; flagged: boolean }>;
        };
        if (s.status !== 'active') {
          localStorage.removeItem(ACTIVE_PRACTICE_SESSION_KEY);
          setActiveSessionId(null);
          return;
        }
        setActiveSessionId(s.sessionId);
        localStorage.setItem(ACTIVE_PRACTICE_SESSION_KEY, s.sessionId);
        const restoredSelected: Record<string, OptionKey> = {};
        const restoredFlagged: Record<string, boolean> = {};
        for (const [qid, rec] of Object.entries(s.answers || {})) {
          if (rec.selectedKey) restoredSelected[qid] = rec.selectedKey;
          if (rec.flagged) restoredFlagged[qid] = true;
        }
        setSelectedMap((prev) => ({ ...latestAttemptByQid, ...restoredSelected, ...prev }));
        setFlaggedMap((prev) => ({ ...restoredFlagged, ...prev }));
        if (typeof s.currentIndex === 'number' && !initialQuestionId) {
          setCurrentIndex(s.currentIndex);
        }
        if (data.quota) onQuotaUpdated?.(data.quota as QuotaStatusDTO);
        setSaveStatus(readPendingQueue(`practice:${s.sessionId}`).length > 0 ? 'offline' : 'saved');
      } catch {
        // Offline — retain persistent attempts & local queue
      } finally {
        if (resumeSessionId) onClearResumeSession?.();
      }
    })();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeSessionId]);

  const sendPracticeSave = useCallback(async (sessionId: string, payload: Record<string, unknown>) => {
    const token = getExamSessionToken(sessionId);
    const res = await authorizedFetch(
      '/api/practice/save',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
    return res.ok;
  }, []);

  // Retry queued offline saves on reconnect or interval
  useEffect(() => {
    if (!activeSessionId) return;
    const tryFlush = async () => {
      const pending = readPendingQueue(`practice:${activeSessionId}`);
      if (pending.length === 0) return;
      if (!navigator.onLine) {
        setSaveStatus('offline');
        return;
      }
      setSaveStatus('saving');
      const outcome = await flushPendingQueue(`practice:${activeSessionId}`, async (item) => {
        const ok = await sendPracticeSave(activeSessionId, item.payload);
        return { ok };
      });
      setSaveStatus(outcome.remaining > 0 ? 'offline' : 'saved');
    };
    window.addEventListener('online', tryFlush);
    document.addEventListener('visibilitychange', tryFlush);
    const interval = window.setInterval(tryFlush, 8000);
    return () => {
      window.removeEventListener('online', tryFlush);
      document.removeEventListener('visibilitychange', tryFlush);
      window.clearInterval(interval);
    };
  }, [activeSessionId, sendPracticeSave]);

  const attemptedIds = useMemo(() => new Set(attempts.map((a) => a.questionId)), [attempts]);

  const dailyChallengeIds = useMemo(() => {
    const daySeed = new Date().getDate();
    const ids: string[] = [];
    if (questions.length === 0) return new Set<string>();
    for (let i = 0; i < Math.min(5, questions.length); i += 1) {
      ids.push(questions[(daySeed * 7 + i * 11) % questions.length].id);
    }
    return new Set(ids);
  }, [questions]);

  const filtered = useMemo(() => {
    return questions.filter((q) => {
      if (preset === 'skd_2024' && q.curriculumVersion !== 'SKD_2024') return false;
      if (preset === 'skd_2026' && q.curriculumVersion !== 'SKD_2026_2027') return false;
      if (preset === 'prediksi_2027' && q.curriculumVersion !== 'PREDICTIVE_PRACTICE' && q.contentOrigin !== 'Prediksi SKD 2027') return false;
      if (preset === 'induktif' && !/induktif/i.test(q.subcategory) && q.questionType !== 'inductive_reasoning') return false;
      if (preset === 'matriks' && !/matriks/i.test(q.subcategory) && q.questionType !== 'figural_matrix') return false;
      if (preset === 'hots' && !q.isHots && q.difficulty !== 'Mahir') return false;
      if (preset === 'weak' && !mistakeIds.includes(q.id)) return false;
      if (preset === 'daily' && !dailyChallengeIds.has(q.id)) return false;

      if (categoryFilter !== 'ALL' && q.category !== categoryFilter) return false;
      if (curriculumFilter !== 'ALL' && q.curriculumVersion !== curriculumFilter) return false;
      if (difficultyFilter !== 'ALL' && q.difficulty !== difficultyFilter) return false;

      if (statusFilter === 'unanswered' && attemptedIds.has(q.id)) return false;
      if (statusFilter === 'wrong' && !mistakeIds.includes(q.id)) return false;
      if (statusFilter === 'bookmarked' && !bookmarkedIds.includes(q.id)) return false;
      if (statusFilter === 'hots' && !q.isHots && q.difficulty !== 'Mahir') return false;
      if (statusFilter === 'visual' && !q.figuralSpec && !q.svgDiagramType && !q.tableData) return false;

      return true;
    });
  }, [questions, preset, categoryFilter, curriculumFilter, difficultyFilter, statusFilter, attemptedIds, mistakeIds, bookmarkedIds, dailyChallengeIds]);

  const safeIndex = Math.min(currentIndex, Math.max(0, filtered.length - 1));
  const current = filtered[safeIndex];

  useEffect(() => {
    setShowAllOptionsDetail(false);
  }, [current?.id]);

  const selectedKey = current ? selectedMap[current.id] : undefined;
  const isAnswered = Boolean(selectedKey);
  const isTkp = current?.category === 'TKP';
  const selectedOption = current?.options.find((o) => o.key === selectedKey);
  const correctOption = current?.options.find((o) => o.key === current.correctKey);
  const tkpBestOption = useMemo(() => {
    if (!current || !isTkp) return undefined;
    return [...current.options].sort((a, b) => b.score - a.score)[0];
  }, [current, isTkp]);

  const isCorrect = current
    ? isTkp
      ? (selectedOption?.score ?? 0) >= 4
      : selectedKey === current.correctKey
    : false;
  const bookmarked = current ? bookmarkedIds.includes(current.id) : false;

  const answeredInFilteredCount = useMemo(
    () => filtered.filter((q) => Boolean(selectedMap[q.id])).length,
    [filtered, selectedMap]
  );

  const hasExtraFilters =
    preset !== 'all' ||
    curriculumFilter !== 'ALL' ||
    difficultyFilter !== 'ALL' ||
    statusFilter !== 'ALL';

  function resetAllFilters() {
    setPreset('all');
    setCategoryFilter('ALL');
    setCurriculumFilter('ALL');
    setDifficultyFilter('ALL');
    setStatusFilter('ALL');
    setCurrentIndex(0);
    // Re-sync any previously answered questions from persistent attempts so nothing disappears on reset
    setRetryingIds({});
    setSelectedMap((prev) => ({ ...latestAttemptByQid, ...prev }));
  }

  async function ensurePracticeSession(): Promise<string | null> {
    if (activeSessionId) return activeSessionId;
    try {
      const ids = filtered.slice(0, Math.min(10, filtered.length)).map((q) => q.id);
      const res = await authorizedFetch('/api/practice/start', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'practice',
          category: categoryFilter,
          title: categoryFilter === 'ALL' ? 'Latihan Soal Campuran SKD' : `Latihan Soal ${categoryFilter}`,
          questionIds: ids,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 403 && data.code === 'DAILY_QUOTA_EXHAUSTED') {
        if (data.quota) onQuotaUpdated?.(data.quota as QuotaStatusDTO);
        onQuotaExhausted?.((data.quota as QuotaStatusDTO) ?? quota ?? null);
        return null;
      }
      if (!res.ok || !data.session?.sessionId) return null;
      const newId = String(data.session.sessionId);
      if (data.sessionToken) saveExamSessionToken(newId, String(data.sessionToken));
      localStorage.setItem(ACTIVE_PRACTICE_SESSION_KEY, newId);
      setActiveSessionId(newId);
      if (data.quota) onQuotaUpdated?.(data.quota as QuotaStatusDTO);
      onSessionChanged?.();
      return newId;
    } catch {
      return null;
    }
  }

  const handleSelectOption = useCallback(async (key: OptionKey) => {
    if (!current || selectedMap[current.id] || checkingAnswer) return;
    setCheckingAnswer(true);
    setSaveStatus('saving');
    setRetryingIds((prev) => {
      if (!prev[current.id]) return prev;
      const next = { ...prev };
      delete next[current.id];
      return next;
    });

    try {
      let sid = activeSessionId;
      if (!sid && navigator.onLine) {
        sid = await ensurePracticeSession();
        if (!sid && quota && !quota.isUnlimited && quota.isExhausted) {
          setSaveStatus('idle');
          return;
        }
      }

      if (navigator.onLine) {
        const clientSeq = nextClientSeq(`practice:${sid || 'local'}`);
        const token = sid ? getExamSessionToken(sid) : undefined;
        const res = await authorizedFetch(
          '/api/practice/check',
          {
            method: 'POST',
            body: JSON.stringify({
              sessionId: sid || undefined,
              questionId: current.id,
              selectedKey: key,
              flagged: Boolean(flaggedMap[current.id]),
              currentIndex: safeIndex,
              clientSeq,
            }),
          },
          token
        );
        const data = await res.json().catch(() => ({}));
        if (res.status === 403 && data.code === 'DAILY_QUOTA_EXHAUSTED') {
          if (data.quota) onQuotaUpdated?.(data.quota as QuotaStatusDTO);
          onQuotaExhausted?.((data.quota as QuotaStatusDTO) ?? quota ?? null);
          setSaveStatus('idle');
          return;
        }
        if (res.ok) {
          setSelectedMap((prev) => ({ ...prev, [current.id]: key }));
          if (data.quota) onQuotaUpdated?.(data.quota as QuotaStatusDTO);
          setSaveStatus('saved');
          onRecordAttempt(
            current,
            key,
            Number(data.earnedScore ?? 0),
            Boolean(data.isCorrect)
          );
          onSessionChanged?.();
          return;
        }
      }

      // Offline fallback: record locally & queue for server sync when back online
      setSelectedMap((prev) => ({ ...prev, [current.id]: key }));
      const opt = current.options.find((o) => o.key === key);
      const earned = opt ? opt.score : 0;
      const correctFlag = isTkp ? earned >= 4 : key === current.correctKey;
      if (sid) {
        const sessionKey = `practice:${sid}`;
        const clientSeq = nextClientSeq(sessionKey);
        enqueuePendingMutation({
          id: `ans:${current.id}`,
          sessionKey,
          endpoint: '/api/practice/save',
          clientSeq,
          payload: {
            sessionId: sid,
            questionId: current.id,
            selectedKey: key,
            flagged: Boolean(flaggedMap[current.id]),
            currentIndex: safeIndex,
            clientSeq,
          },
          queuedAtMs: Date.now(),
        });
      }
      setSaveStatus('offline');
      onRecordAttempt(current, key, earned, correctFlag);
    } finally {
      setCheckingAnswer(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, selectedMap, checkingAnswer, activeSessionId, quota, flaggedMap, safeIndex, isTkp]);

  async function handleToggleFlag() {
    if (!current) return;
    const nextVal = !flaggedMap[current.id];
    setFlaggedMap((prev) => ({ ...prev, [current.id]: nextVal }));
    const sid = activeSessionId;
    if (!sid) return;
    const sessionKey = `practice:${sid}`;
    const clientSeq = nextClientSeq(sessionKey);
    const payload = {
      sessionId: sid,
      questionId: current.id,
      selectedKey: selectedMap[current.id] ?? null,
      flagged: nextVal,
      currentIndex: safeIndex,
      clientSeq,
    };
    const mutationId = `ans:${current.id}`;
    if (!navigator.onLine) {
      enqueuePendingMutation({
        id: mutationId,
        sessionKey,
        endpoint: '/api/practice/save',
        clientSeq,
        payload,
        queuedAtMs: Date.now(),
      });
      setSaveStatus('offline');
      return;
    }
    setSaveStatus('saving');
    const ok = await sendPracticeSave(sid, payload).catch(() => false);
    if (ok) {
      clearPendingMutation(sessionKey, mutationId, clientSeq);
      setSaveStatus('saved');
    } else {
      setSaveStatus('offline');
    }
  }

  const handleNavigateIndex = useCallback((nextIdx: number) => {
    const bounded = Math.max(0, Math.min(Math.max(0, filtered.length - 1), nextIdx));
    setCurrentIndex(bounded);
    if (activeSessionId && navigator.onLine) {
      sendPracticeSave(activeSessionId, { sessionId: activeSessionId, currentIndex: bounded }).catch(() => {
        // Non-blocking
      });
    }
  }, [filtered.length, activeSessionId, sendPracticeSave]);

  function handleRetryQuestion() {
    if (!current) return;
    setRetryingIds((prev) => ({ ...prev, [current.id]: true }));
    setSelectedMap((prev) => {
      const next = { ...prev };
      delete next[current.id];
      return next;
    });
    setShowAllOptionsDetail(false);
    if (activeSessionId && navigator.onLine) {
      sendPracticeSave(activeSessionId, {
        sessionId: activeSessionId,
        questionId: current.id,
        selectedKey: null,
        flagged: Boolean(flaggedMap[current.id]),
        currentIndex: safeIndex,
      }).catch(() => {});
    }
  }

  function handleToggleEliminate(optKey: OptionKey, e: React.MouseEvent) {
    e.stopPropagation();
    if (!current || isAnswered) return;
    setEliminatedMap((prev) => {
      const curList = prev[current.id] || [];
      const nextList = curList.includes(optKey)
        ? curList.filter((k) => k !== optKey)
        : [...curList, optKey];
      return { ...prev, [current.id]: nextList };
    });
  }

  // Keyboard shortcuts (A-E / 1-5 to select, Left/Right to navigate)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (reportOpen) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!current) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleNavigateIndex(safeIndex - 1);
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNavigateIndex(safeIndex + 1);
        return;
      }

      if (!isAnswered) {
        const keyMap: Record<string, OptionKey> = {
          a: 'A', A: 'A', '1': 'A',
          b: 'B', B: 'B', '2': 'B',
          c: 'C', C: 'C', '3': 'C',
          d: 'D', D: 'D', '4': 'D',
          e: 'E', E: 'E', '5': 'E',
        };
        const chosen = keyMap[e.key];
        if (chosen && current.options.some((o) => o.key === chosen)) {
          e.preventDefault();
          void handleSelectOption(chosen);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [current, safeIndex, isAnswered, reportOpen, handleNavigateIndex, handleSelectOption]);

  function handleJumpSimilar() {
    if (!current?.similarQuestionId) return;
    const idx = filtered.findIndex((q) => q.id === current.similarQuestionId);
    if (idx >= 0) {
      setCurrentIndex(idx);
    } else {
      resetAllFilters();
      const globalIdx = questions.findIndex((q) => q.id === current.similarQuestionId);
      if (globalIdx >= 0) setCurrentIndex(globalIdx);
    }
  }

  function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!current || reportReason.trim().length < 5) return;
    onReportQuestion(current.id, reportReason.trim());
    setReportReason('');
    setReportSuccess(true);
    setTimeout(() => {
      setReportOpen(false);
      setReportSuccess(false);
    }, 1200);
  }

  const getNumberButtonClass = (q: Question, idx: number) => {
    const chosen = selectedMap[q.id];
    const isCur = idx === safeIndex;
    if (isCur) {
      return 'border-[#0F766E] bg-[#0F766E] text-white dark:border-[#14B8A6] dark:bg-[#14B8A6] dark:text-[#042F2E] shadow-xs';
    }
    if (chosen) {
      if (q.category === 'TKP') {
        const sc = q.options.find((o) => o.key === chosen)?.score ?? 0;
        return sc >= 4
          ? 'border-[#059669] bg-[#ECFDF5] dark:bg-[#059669]/20 text-[#065F46] dark:text-[#34D399]'
          : 'border-[#D97706] bg-[#FEF3C7] dark:bg-[#B45309]/25 text-[#92400E] dark:text-[#FBBF24]';
      }
      return chosen === q.correctKey
        ? 'border-[#059669] bg-[#ECFDF5] dark:bg-[#059669]/20 text-[#065F46] dark:text-[#34D399]'
        : 'border-[#DC2626] bg-[#FEF2F2] dark:bg-[#DC2626]/20 text-[#991B1B] dark:text-[#F87171]';
    }
    return 'border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] text-[#475569] dark:text-[#CBD5E1] hover:border-[#0F766E]';
  };

  return (
    <div className="space-y-4">
      {/* Clean Compact Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h1 className="font-heading text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Latihan Soal
            </h1>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] tabular-nums">
              Terjawab {answeredInFilteredCount} dari {filtered.length} soal · Jawaban otomatis tersimpan
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {quota && !quota.isUnlimited && (
            <span className="text-[12px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums whitespace-nowrap px-2">
              Sisa hari ini: {quota.remaining ?? 0}/{quota.limit ?? 10}
            </span>
          )}
          <SaveStatusBadge status={saveStatus} />
          <button
            type="button"
            onClick={() => setFocusActive((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-xs font-semibold transition-colors ${
              focusActive
                ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E] dark:bg-[#0F766E]/25 dark:border-[#2DD4BF] dark:text-[#2DD4BF]'
                : 'border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] text-[#334155] dark:text-[#CBD5E1] hover:border-[#0F766E]'
            }`}
          >
            {focusActive ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>{focusActive ? 'Mode Normal' : 'Mode Fokus'}</span>
          </button>
        </div>
      </div>

      {/* Single Clean Control Strip: Category Tabs + Collapsible Advanced Filter */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[14px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] px-3.5 py-2.5">
        <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] dark:bg-[#1E293B] p-1">
          {(['ALL', 'TWK', 'TIU', 'TKP'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategoryFilter(cat);
                setCurrentIndex(0);
              }}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-[#FFFFFF] dark:bg-[#111827] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
              }`}
            >
              {cat === 'ALL' ? 'Semua' : cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {(hasExtraFilters || categoryFilter !== 'ALL') && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline px-2"
            >
              Reset Filter
            </button>
          )}
          <button
            type="button"
            aria-expanded={filtersExpanded}
            onClick={() => setFiltersExpanded((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              hasExtraFilters || filtersExpanded
                ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E] dark:bg-[#0F766E]/20 dark:border-[#2DD4BF] dark:text-[#2DD4BF]'
                : 'border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#334155] dark:text-[#CBD5E1]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filter Topik</span>
            {filtersExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Collapsible Filter Drawer */}
      {filtersExpanded && (
        <div className="rounded-[14px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-4 space-y-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {PRESET_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setPreset(t.id);
                  setCurrentIndex(0);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  preset === t.id
                    ? 'border-[#0F766E] bg-[#0F766E] text-white dark:border-[#14B8A6] dark:bg-[#14B8A6] dark:text-[#042F2E]'
                    : 'border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#475569] dark:text-[#CBD5E1] hover:border-[#0F766E]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter versi kurikulum / tahun referensi"
              value={curriculumFilter}
              onChange={(e) => {
                setCurriculumFilter(e.target.value as 'ALL' | CurriculumVersion);
                setCurrentIndex(0);
              }}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#0B1120] px-3 py-1.5 text-xs font-medium text-[#0F172A] dark:text-[#E2E8F0]"
            >
              <option value="ALL">Semua Kurikulum</option>
              <option value="SKD_2026_2027">Kisi-kisi Terbaru (2026–2027)</option>
              <option value="SKD_2024">Tahun Referensi (SKD 2024)</option>
              <option value="PREDICTIVE_PRACTICE">Prediksi CPNS 2027</option>
            </select>

            <select
              aria-label="Filter tingkat kesulitan"
              value={difficultyFilter}
              onChange={(e) => {
                setDifficultyFilter(e.target.value);
                setCurrentIndex(0);
              }}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#0B1120] px-3 py-1.5 text-xs font-medium text-[#0F172A] dark:text-[#E2E8F0]"
            >
              <option value="ALL">Semua Tingkat</option>
              <option value="Pemula">Pemula</option>
              <option value="Menengah">Menengah</option>
              <option value="Lanjutan">Lanjutan</option>
              <option value="Mahir">Mahir</option>
            </select>

            <select
              aria-label="Filter kondisi soal"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as typeof statusFilter);
                setCurrentIndex(0);
              }}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#0B1120] px-3 py-1.5 text-xs font-medium text-[#0F172A] dark:text-[#E2E8F0]"
            >
              <option value="ALL">Semua Status Soal</option>
              <option value="hots">Soal HOTS</option>
              <option value="visual">Soal Bergambar / Tabel / SVG</option>
              <option value="unanswered">Belum Dikerjakan</option>
              <option value="wrong">Pernah Salah</option>
              <option value="bookmarked">Soal Tersimpan</option>
            </select>
          </div>
        </div>
      )}

      {!current ? (
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] p-12 text-center">
          <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {preset === 'weak'
              ? 'Belum ada soal di daftar Materi Lemah. Terus berlatih!'
              : 'Tidak ada soal yang cocok dengan kombinasi filter ini.'}
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="mt-4 rounded-lg bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:text-[#042F2E] px-4 py-2 text-xs font-semibold text-white transition-colors"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <>
          {/* Mobile Horizontal Quick Number Strip 1 2 3 ... */}
          <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-1">
            {filtered.map((q, idx) => (
              <button
                key={q.id}
                type="button"
                onClick={() => handleNavigateIndex(idx)}
                className={`h-9 min-w-[36px] px-2 rounded-lg border text-xs font-mono font-bold tabular-nums shrink-0 transition-colors ${getNumberButtonClass(q, idx)}`}
              >
                {idx + 1}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Clean Focus Question Card */}
            <div className="lg:col-span-8 rounded-[18px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[#E2E8F0] dark:border-[#273244]">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                    <span className="rounded-md bg-[#F0FDFA] dark:bg-[#0F766E]/25 px-2 py-0.5 font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                      {current.category}
                    </span>
                    <span>· {current.subcategory}</span>
                    <span>· {current.difficulty}</span>
                    {(current.isHots || current.difficulty === 'Mahir') && (
                      <span className="rounded-md bg-[#FEF3C7] dark:bg-[#B45309]/25 px-2 py-0.5 font-bold text-[#92400E] dark:text-[#FBBF24]">
                        HOTS
                      </span>
                    )}
                    <span className="font-mono tabular-nums font-semibold text-[#0F172A] dark:text-[#F8FAFC] ml-1">
                      Soal {safeIndex + 1}/{filtered.length}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleToggleFlag}
                    aria-label="Tandai ragu-ragu"
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      flaggedMap[current.id]
                        ? 'border-[#D97706] bg-[#FEF3C7]/70 dark:bg-[#B45309]/25 text-[#92400E] dark:text-[#FBBF24]'
                        : 'border-[#E2E8F0] dark:border-[#273244] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
                    }`}
                  >
                    <Flag className="h-3.5 w-3.5" fill={flaggedMap[current.id] ? 'currentColor' : 'none'} />
                    <span className="hidden sm:inline">{flaggedMap[current.id] ? 'Ragu' : 'Tandai'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(current.id)}
                    aria-label={bookmarked ? 'Hapus bookmark soal' : 'Simpan bookmark soal'}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      bookmarked
                        ? 'border-[#D97706] bg-[#FEF3C7]/70 dark:bg-[#B45309]/25 text-[#92400E] dark:text-[#FBBF24]'
                        : 'border-[#E2E8F0] dark:border-[#273244] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" fill={bookmarked ? 'currentColor' : 'none'} />
                    <span className="hidden sm:inline">{bookmarked ? 'Tersimpan' : 'Simpan'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportOpen((v) => !v)}
                    aria-label="Laporkan soal ini"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-[#273244] px-2.5 py-1.5 text-xs font-medium text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]"
                  >
                    <span>Lapor</span>
                  </button>
                </div>
              </div>

              <p className="text-[16px] sm:text-[17px] leading-[1.7] text-[#0F172A] dark:text-[#F8FAFC] font-medium mb-4 whitespace-pre-line">
                {current.prompt}
              </p>

              {current.latex && <MathFormula latex={current.latex} className="mb-4" />}

              {(current.figuralSpec || current.svgDiagramType) && (
                <QuestionDiagram
                  type={current.svgDiagramType}
                  figuralSpec={current.figuralSpec}
                  selectedOptionKey={selectedKey}
                  correctOptionKey={current.correctKey}
                  showAnswerFeedback={isAnswered}
                />
              )}

              {current.tableData && (
                <div className="my-4 overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-[#273244]">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#F1F5F9] dark:bg-[#1E293B] text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                      <tr>
                        {current.tableData.headers.map((h) => (
                          <th key={h} className="px-4 py-2.5">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#273244]">
                      {current.tableData.rows.map((row, idx) => (
                        <tr key={idx} className="bg-[#FFFFFF] dark:bg-[#111827]">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`px-4 py-2.5 ${cIdx > 0 ? 'font-mono tabular-nums' : 'font-medium'}`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Clean Answer Options with Strike-through Elimination */}
              <div className="space-y-2.5 mt-5">
                {current.options.map((opt) => {
                  const chosen = selectedKey === opt.key;
                  const isBest = isTkp ? opt.score === 5 : opt.key === current.correctKey;
                  const isEliminated = (eliminatedMap[current.id] || []).includes(opt.key);

                  let cls =
                    'border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] hover:border-[#0F766E] dark:hover:border-[#2DD4BF] text-[#0F172A] dark:text-[#F8FAFC]';
                  if (isAnswered) {
                    if (isTkp) {
                      if (opt.score === 5) {
                        cls = 'border-[#059669] bg-[#ECFDF5] dark:bg-[#059669]/15 text-[#065F46] dark:text-[#A7F3D0]';
                      } else if (chosen) {
                        cls =
                          opt.score >= 4
                            ? 'border-[#0F766E] bg-[#F0FDFA] dark:bg-[#0F766E]/20 text-[#0F766E] dark:text-[#2DD4BF]'
                            : 'border-[#D97706] bg-[#FEF3C7] dark:bg-[#B45309]/20 text-[#92400E] dark:text-[#FCD34D]';
                      } else {
                        cls = 'border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC]/60 dark:bg-[#0B1120]/40 text-[#475569] dark:text-[#94A3B8]';
                      }
                    } else if (isBest) {
                      cls = 'border-[#059669] bg-[#ECFDF5] dark:bg-[#059669]/15 text-[#065F46] dark:text-[#A7F3D0]';
                    } else if (chosen && !isBest) {
                      cls = 'border-[#DC2626] bg-[#FEF2F2] dark:bg-[#DC2626]/15 text-[#991B1B] dark:text-[#FCA5A5]';
                    } else {
                      cls = 'border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC]/60 dark:bg-[#0B1120]/40 text-[#64748B] dark:text-[#94A3B8]';
                    }
                  }

                  return (
                    <div
                      key={opt.optionId || opt.key}
                      className={`group flex items-stretch rounded-xl border transition-colors ${cls}`}
                    >
                      <button
                        type="button"
                        disabled={isAnswered}
                        onClick={() => handleSelectOption(opt.key)}
                        className="flex-1 px-4 py-3 text-left disabled:cursor-default"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div
                            className={`flex items-start gap-3 text-[14px] leading-relaxed ${
                              !isAnswered && isEliminated ? 'line-through opacity-45' : ''
                            }`}
                          >
                            <span className="font-mono font-bold mt-0.5 shrink-0">{opt.key}.</span>
                            <span>{opt.text}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 mt-0.5">
                            {isAnswered && isTkp && (
                              <span className="font-mono text-xs font-bold tabular-nums">
                                Skor {opt.score}/5
                              </span>
                            )}
                            {isAnswered && !isTkp && isBest && (
                              <CheckCircle2 className="h-4 w-4 text-[#059669] dark:text-[#34D399]" />
                            )}
                            {isAnswered && !isTkp && chosen && !isBest && (
                              <XCircle className="h-4 w-4 text-[#DC2626] dark:text-[#F87171]" />
                            )}
                          </div>
                        </div>
                        {isAnswered && (showAllOptionsDetail || chosen || isBest) && (
                          <p className="mt-2 pl-6 text-xs opacity-90 leading-relaxed">
                            {opt.explanation}
                          </p>
                        )}
                      </button>

                      {!isAnswered && (
                        <button
                          type="button"
                          onClick={(e) => handleToggleEliminate(opt.key, e)}
                          title={isEliminated ? 'Batalkan coret opsi' : 'Coret opsi pengecoh'}
                          aria-label={isEliminated ? `Batalkan coret ${opt.key}` : `Coret ${opt.key}`}
                          className={`px-3 border-l border-[#E2E8F0] dark:border-[#273244] rounded-r-xl flex items-center justify-center transition-colors ${
                            isEliminated
                              ? 'bg-[#FEF3C7]/70 text-[#B45309] dark:bg-[#B45309]/20 dark:text-[#FBBF24]'
                              : 'text-[#94A3B8] hover:text-[#475569] dark:hover:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
                          }`}
                        >
                          <EyeOff className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Report Drawer */}
              {reportOpen && (
                <form
                  onSubmit={handleSubmitReport}
                  className="mt-5 rounded-xl border border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120]/60 p-4 space-y-3"
                >
                  <label htmlFor="report-reason" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    Laporkan kekeliruan redaksi atau pembahasan soal ini
                  </label>
                  <textarea
                    id="report-reason"
                    rows={2}
                    required
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Jelaskan singkat bagian yang perlu ditinjau..."
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Kirim Laporan
                    </button>
                    <button
                      type="button"
                      onClick={() => setReportOpen(false)}
                      className="text-xs text-[#475569] dark:text-[#94A3B8] hover:underline"
                    >
                      Batal
                    </button>
                    {reportSuccess && (
                      <span className="text-xs font-semibold text-[#059669]">
                        Laporan tersimpan untuk ditinjau editor.
                      </span>
                    )}
                  </div>
                </form>
              )}

              {/* Crisp Structured Immediate Feedback Card (Clean & Focused when Wrong) */}
              {isAnswered && (
                <div className="mt-6 rounded-[14px] border border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120]/60 p-5 space-y-3.5">
                  {isTkp ? (
                    <div className="space-y-1.5">
                      <p className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        Pilihanmu ({selectedKey}): Skor {selectedOption?.score ?? 0} dari 5
                      </p>
                      {selectedOption?.score !== 5 && tkpBestOption && (
                        <div className="rounded-lg border border-[#059669]/30 bg-[#ECFDF5] dark:bg-[#059669]/15 px-3.5 py-2 text-xs text-[#065F46] dark:text-[#A7F3D0]">
                          <strong>Opsi Terbaik ({tkpBestOption.key}, Skor 5):</strong> {tkpBestOption.explanation}
                        </div>
                      )}
                    </div>
                  ) : isCorrect ? (
                    <p className="font-heading text-base font-bold text-[#059669] dark:text-[#34D399]">
                      Jawaban Kamu Benar ({current.correctKey})!
                    </p>
                  ) : (
                    <div className="space-y-2">
                      <p className="font-heading text-base font-bold text-[#DC2626] dark:text-[#F87171]">
                        Pilihanmu ({selectedKey}) Belum Tepat
                      </p>
                      {selectedOption?.explanation && (
                        <div className="rounded-lg border border-[#DC2626]/30 bg-[#FEF2F2] dark:bg-[#DC2626]/15 px-3.5 py-2.5 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
                          <strong>Kenapa {selectedKey} salah:</strong> {selectedOption.explanation}
                        </div>
                      )}
                      <div className="rounded-lg border border-[#059669]/30 bg-[#ECFDF5] dark:bg-[#059669]/15 px-3.5 py-2.5 text-xs text-[#065F46] dark:text-[#A7F3D0]">
                        <strong>Jawaban yang benar ({current.correctKey}):</strong> {correctOption?.text}
                      </div>
                    </div>
                  )}

                  <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#273244] space-y-2.5 text-sm text-[#334155] dark:text-[#CBD5E1]">
                    <p className="whitespace-pre-line leading-relaxed text-[13px]">{current.detailedExplanation}</p>

                    <div className="flex items-start gap-2 rounded-lg bg-[#F0FDFA] dark:bg-[#0F766E]/20 border border-[#99F6E4] dark:border-[#14B8A6]/30 px-3 py-2 text-xs text-[#0F766E] dark:text-[#2DD4BF]">
                      <Lightbulb className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>
                        <strong className="font-semibold">Trik Cepat &amp; Konsep:</strong> {current.quickTip} ({current.underlyingConcept})
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowAllOptionsDetail((v) => !v)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline"
                      >
                        {showAllOptionsDetail ? (
                          <>
                            <ChevronUp className="h-3.5 w-3.5" />
                            <span>Sembunyikan Rincian 5 Opsi</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3.5 w-3.5" />
                            <span>Lihat Pembahasan Semua Opsi (A–E) &amp; Langkah</span>
                          </>
                        )}
                      </button>

                      {current.sourceReferences && current.sourceReferences.length > 0 && (
                        <div className="flex flex-wrap gap-3 text-[11px]">
                          {current.sourceReferences.map((sr, i) => (
                            <a
                              key={i}
                              href={sr.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[#0F766E] dark:text-[#2DD4BF] hover:underline"
                            >
                              <span>{sr.isOfficialGovernment ? 'Sumber Resmi' : 'Referensi'}</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>

                    {showAllOptionsDetail && (
                      <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#273244] text-xs">
                        {current.stepByStepSolution && current.stepByStepSolution.length > 0 && (
                          <div className="rounded-lg border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-3">
                            <p className="font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1.5">
                              Langkah Penyelesaian:
                            </p>
                            <ol className="list-decimal pl-4 space-y-1 leading-relaxed">
                              {current.stepByStepSolution.map((step, i) => (
                                <li key={i}>{step}</li>
                              ))}
                            </ol>
                          </div>
                        )}
                        {current.commonMistakes && (
                          <p className="text-[#92400E] dark:text-[#FBBF24]">
                            <span className="font-semibold">Jebakan umum:</span> {current.commonMistakes}
                          </p>
                        )}
                        <p className="text-[#64748B] dark:text-[#94A3B8]">
                          Referensi: {current.sourceReference}
                          {current.sourcePublicationDate ? ` (terbit ${current.sourcePublicationDate})` : ''}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {onOpenMaterials && (
                      <button
                        type="button"
                        onClick={onOpenMaterials}
                        className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E]"
                      >
                        Pelajari Materi
                      </button>
                    )}
                    {current.similarQuestionId && (
                      <button
                        type="button"
                        onClick={handleJumpSimilar}
                        className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E]"
                      >
                        Soal Serupa
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleRetryQuestion}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F766E]/40 px-3 py-1.5 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:bg-[#F0FDFA] dark:hover:bg-[#0F766E]/20 transition-colors"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Ulangi Soal Ini
                    </button>
                  </div>
                </div>
              )}

              {/* Prev / Next Navigation */}
              <div className="mt-6 pt-5 border-t border-[#E2E8F0] dark:border-[#273244] flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={safeIndex === 0}
                  onClick={() => handleNavigateIndex(safeIndex - 1)}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#CBD5E1] dark:border-[#334155] px-4 py-2 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] disabled:opacity-40 hover:border-[#0F766E] transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Sebelumnya
                </button>
                <span className="hidden sm:inline text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  Shortcut: A–E pilih · ← → pindah nomor
                </span>
                <button
                  type="button"
                  disabled={safeIndex >= filtered.length - 1}
                  onClick={() => handleNavigateIndex(safeIndex + 1)}
                  className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:text-[#042F2E] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40 transition-colors"
                >
                  Berikutnya
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Clean Sticky Question Navigator 1, 2, 3... */}
            <div className="lg:col-span-4 lg:sticky lg:top-20 rounded-[18px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-heading text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Nomor Soal
                </h2>
                <span className="text-[11px] font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
                  {answeredInFilteredCount}/{filtered.length} selesai
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2 max-h-[360px] overflow-y-auto pr-1">
                {filtered.map((q, idx) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => handleNavigateIndex(idx)}
                    className={`h-10 rounded-lg border text-xs font-mono font-bold tabular-nums transition-colors ${getNumberButtonClass(q, idx)}`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-[#E2E8F0] dark:border-[#273244] grid grid-cols-2 gap-y-1.5 gap-x-2 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#0F766E] dark:bg-[#14B8A6]" /> Aktif
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#059669]" /> Benar / TKP 4–5
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#DC2626]" /> Salah
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs border border-[#CBD5E1] dark:border-[#475569]" /> Belum dijawab
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

