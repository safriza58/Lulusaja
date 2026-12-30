import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flag,
  Lightbulb,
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
  onAskAiTutor: (question: Question, selectedKey?: OptionKey) => void;
  onReportQuestion: (questionId: string, reason: string) => void;
  onOpenMaterials?: () => void;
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
  onAskAiTutor,
  onReportQuestion,
  onOpenMaterials,
  initialCategory = 'ALL',
  initialQuestionId,
  initialPreset = 'all',
}: PracticeViewProps) {
  const [preset, setPreset] = useState<PracticePreset>(initialPreset);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ExamCategory>(initialCategory);
  const [curriculumFilter, setCurriculumFilter] = useState<'ALL' | CurriculumVersion>('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'unanswered' | 'wrong' | 'bookmarked' | 'hots' | 'visual'>('ALL');
  const [currentIndex, setCurrentIndex] = useState(() => {
    if (initialQuestionId) {
      const idx = questions.findIndex((q) => q.id === initialQuestionId);
      return idx >= 0 ? idx : 0;
    }
    return 0;
  });
  const [selectedMap, setSelectedMap] = useState<Record<string, OptionKey>>({});
  const [flaggedMap, setFlaggedMap] = useState<Record<string, boolean>>({});
  const [activeSessionId, setActiveSessionId] = useState<string | null>(() =>
    localStorage.getItem(ACTIVE_PRACTICE_SESSION_KEY)
  );
  const [saveStatus, setSaveStatus] = useState<SyncVisualState>('idle');
  const [checkingAnswer, setCheckingAnswer] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportSuccess, setReportSuccess] = useState(false);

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
        setSelectedMap((prev) => ({ ...restoredSelected, ...prev }));
        setFlaggedMap((prev) => ({ ...restoredFlagged, ...prev }));
        if (typeof s.currentIndex === 'number' && !initialQuestionId) {
          setCurrentIndex(s.currentIndex);
        }
        if (data.quota) onQuotaUpdated?.(data.quota as QuotaStatusDTO);
        setSaveStatus(readPendingQueue(`practice:${s.sessionId}`).length > 0 ? 'offline' : 'saved');
      } catch {
        // Offline — retain existing local state & queue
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
      // Preset filter
      if (preset === 'skd_2024' && q.curriculumVersion !== 'SKD_2024') return false;
      if (preset === 'skd_2026' && q.curriculumVersion !== 'SKD_2026_2027') return false;
      if (preset === 'prediksi_2027' && q.curriculumVersion !== 'PREDICTIVE_PRACTICE' && q.contentOrigin !== 'Prediksi SKD 2027') return false;
      if (preset === 'induktif' && !/induktif/i.test(q.subcategory) && q.questionType !== 'inductive_reasoning') return false;
      if (preset === 'matriks' && !/matriks/i.test(q.subcategory) && q.questionType !== 'figural_matrix') return false;
      if (preset === 'hots' && !q.isHots && q.difficulty !== 'Mahir') return false;
      if (preset === 'weak' && !mistakeIds.includes(q.id)) return false;
      if (preset === 'daily' && !dailyChallengeIds.has(q.id)) return false;

      // Dropdown filters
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

  const selectedKey = current ? selectedMap[current.id] : undefined;
  const isAnswered = Boolean(selectedKey);
  const isTkp = current?.category === 'TKP';
  const selectedOption = current?.options.find((o) => o.key === selectedKey);
  const correctOption = current?.options.find((o) => o.key === current.correctKey);
  const isCorrect = current
    ? isTkp
      ? (selectedOption?.score ?? 0) >= 4
      : selectedKey === current.correctKey
    : false;
  const bookmarked = current ? bookmarkedIds.includes(current.id) : false;

  function resetAllFilters() {
    setPreset('all');
    setCategoryFilter('ALL');
    setCurriculumFilter('ALL');
    setDifficultyFilter('ALL');
    setStatusFilter('ALL');
    setCurrentIndex(0);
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

  async function handleSelectOption(key: OptionKey) {
    if (!current || selectedMap[current.id] || checkingAnswer) return;
    setCheckingAnswer(true);
    setSaveStatus('saving');

    try {
      let sid = activeSessionId;
      if (!sid && navigator.onLine) {
        sid = await ensurePracticeSession();
        // If quota exhausted while trying to create session, abort before revealing answer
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
  }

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

  function handleNavigateIndex(nextIdx: number) {
    const bounded = Math.max(0, Math.min(Math.max(0, filtered.length - 1), nextIdx));
    setCurrentIndex(bounded);
    if (activeSessionId && navigator.onLine) {
      sendPracticeSave(activeSessionId, { sessionId: activeSessionId, currentIndex: bounded }).catch(() => {
        // Non-blocking
      });
    }
  }

  function handleRetryQuestion() {
    if (!current) return;
    setSelectedMap((prev) => {
      const next = { ...prev };
      delete next[current.id];
      return next;
    });
  }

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

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white">
            Latihan Soal Interaktif
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Bank soal terpadu SKD 2024 & pembaruan SKD 2026–2027 ({questions.length} soal aktif) dengan umpan balik instan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {quota && !quota.isUnlimited && (
            <span className="text-[12px] font-semibold text-[#5145B8] dark:text-[#A99CFF] tabular-nums whitespace-nowrap">
              Sisa hari ini: {quota.remaining ?? 0}/{quota.limit ?? 10} soal
            </span>
          )}
          <SaveStatusBadge status={saveStatus} />
          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1">
            {(['ALL', 'TWK', 'TIU', 'TKP'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat);
                  setCurrentIndex(0);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-navy-900 dark:hover:text-white'
                }`}
              >
                {cat === 'ALL' ? 'Semua' : cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Dedicated Learning Sections */}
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
                ? 'border-blue-700 bg-blue-700 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-blue-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Advanced Filters Row */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
        <select
          aria-label="Filter versi kurikulum / tahun referensi"
          value={curriculumFilter}
          onChange={(e) => {
            setCurriculumFilter(e.target.value as 'ALL' | CurriculumVersion);
            setCurrentIndex(0);
          }}
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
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
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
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
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
        >
          <option value="ALL">Semua Status Soal</option>
          <option value="hots">Soal HOTS</option>
          <option value="visual">Soal Bergambar / Tabel / SVG</option>
          <option value="unanswered">Belum Dikerjakan</option>
          <option value="wrong">Pernah Salah</option>
          <option value="bookmarked">Soal Tersimpan</option>
        </select>

        {(preset !== 'all' || categoryFilter !== 'ALL' || curriculumFilter !== 'ALL' || difficultyFilter !== 'ALL' || statusFilter !== 'ALL') && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline px-2"
          >
            Reset Filter
          </button>
        )}

        <span className="ml-auto text-xs font-mono tabular-nums text-slate-500">
          {filtered.length} soal ditemukan
        </span>
      </div>

      {!current ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center">
          <p className="font-semibold text-slate-700 dark:text-slate-200">
            {preset === 'weak'
              ? 'Belum ada soal di daftar Materi Lemah. Terus berlatih!'
              : 'Tidak ada soal yang cocok dengan kombinasi filter ini.'}
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Question Card */}
          <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-blue-700 dark:text-blue-400">{current.category}</span>
                  <span className="mx-1.5">·</span>
                  <span>{current.subcategory}</span>
                  <span className="mx-1.5">·</span>
                  <span>{current.difficulty}</span>
                  {(current.isHots || current.difficulty === 'Mahir') && (
                    <>
                      <span className="mx-1.5">·</span>
                      <span className="font-semibold text-amber-700 dark:text-amber-400">HOTS</span>
                    </>
                  )}
                  <span className="mx-1.5">·</span>
                  <span className="font-mono tabular-nums">
                    Soal {safeIndex + 1}/{filtered.length}
                  </span>
                </div>
                <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  {current.contentOrigin || 'Soal Latihan Orisinal'} · Estimasi {current.estimatedSeconds} dtk
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleFlag}
                  aria-label="Tandai ragu-ragu"
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    flaggedMap[current.id]
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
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
                      ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" fill={bookmarked ? 'currentColor' : 'none'} />
                  <span>{bookmarked ? 'Tersimpan' : 'Simpan'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReportOpen((v) => !v)}
                  aria-label="Laporkan soal ini"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Lapor</span>
                </button>
              </div>
            </div>

            <p className="text-base sm:text-lg leading-relaxed text-navy-900 dark:text-slate-100 font-medium mb-4 whitespace-pre-line">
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
              <div className="my-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <tr>
                      {current.tableData.headers.map((h) => (
                        <th key={h} className="px-4 py-2.5">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {current.tableData.rows.map((row, idx) => (
                      <tr key={idx} className="bg-white dark:bg-slate-900">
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

            {/* Answer options */}
            <div className="space-y-2.5 mt-5">
              {current.options.map((opt) => {
                const chosen = selectedKey === opt.key;
                const isBest = isTkp ? opt.score === 5 : opt.key === current.correctKey;

                let cls =
                  'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-500 text-slate-800 dark:text-slate-100';
                if (isAnswered) {
                  if (isTkp) {
                    if (opt.score === 5) {
                      cls = 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200';
                    } else if (chosen) {
                      cls =
                        opt.score >= 4
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-200'
                          : 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200';
                    } else {
                      cls = 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400';
                    }
                  } else if (isBest) {
                    cls = 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200';
                  } else if (chosen && !isBest) {
                    cls = 'border-red-500 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200';
                  } else {
                    cls = 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400';
                  }
                }

                return (
                  <button
                    key={opt.optionId || opt.key}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleSelectOption(opt.key)}
                    className={`w-full rounded-xl border px-4 py-3 text-left transition-colors ${cls} disabled:cursor-default`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 text-sm leading-relaxed">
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
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        )}
                        {isAnswered && !isTkp && chosen && !isBest && (
                          <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                        )}
                      </div>
                    </div>
                    {isAnswered && (
                      <p className="mt-2 pl-6 text-xs opacity-90 leading-relaxed">
                        {opt.explanation}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Report Drawer */}
            {reportOpen && (
              <form
                onSubmit={handleSubmitReport}
                className="mt-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-4 space-y-3"
              >
                <label htmlFor="report-reason" className="block text-xs font-semibold text-navy-900 dark:text-white">
                  Laporkan kekeliruan redaksi atau pembahasan soal ini
                </label>
                <textarea
                  id="report-reason"
                  rows={2}
                  required
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Jelaskan singkat bagian yang perlu ditinjau..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-navy-900 dark:bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Kirim Laporan
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="text-xs text-slate-500 hover:underline"
                  >
                    Batal
                  </button>
                  {reportSuccess && (
                    <span className="text-xs font-semibold text-emerald-600">
                      Laporan tersimpan untuk ditinjau editor.
                    </span>
                  )}
                </div>
              </form>
            )}

            {/* Immediate Detailed Feedback Panel */}
            {isAnswered && (
              <div className="mt-6 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-5 space-y-3">
                {isTkp ? (
                  <div>
                    <p className="text-base font-bold text-navy-900 dark:text-white">
                      Evaluasi Pilihan TKP: Skor {selectedOption?.score ?? 0} dari 5
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      Catatan: bobot 1–5 merupakan penilaian latihan edukasi, bukan kunci rahasia resmi pemerintah.
                    </p>
                  </div>
                ) : isCorrect ? (
                  <p className="text-base font-bold text-emerald-700 dark:text-emerald-400">
                    Jawaban Kamu Benar!
                  </p>
                ) : (
                  <div>
                    <p className="text-base font-bold text-red-700 dark:text-red-400">
                      Jawaban Kamu Belum Tepat
                    </p>
                    <p className="text-sm font-semibold text-navy-900 dark:text-white mt-1">
                      Jawaban yang benar adalah {current.correctKey}. {correctOption?.text}
                    </p>
                    {selectedOption?.explanation && (
                      <p className="text-xs text-red-800/90 dark:text-red-300 mt-1">
                        Mengapa {selectedKey} kurang tepat: {selectedOption.explanation}
                      </p>
                    )}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2.5 text-sm text-slate-700 dark:text-slate-200">
                  <p className="whitespace-pre-line leading-relaxed">{current.detailedExplanation}</p>

                  {current.stepByStepSolution && current.stepByStepSolution.length > 0 && (
                    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3">
                      <p className="text-xs font-bold text-navy-900 dark:text-white mb-1.5">
                        Langkah Penyelesaian:
                      </p>
                      <ol className="list-decimal pl-4 space-y-1 text-xs leading-relaxed">
                        {current.stepByStepSolution.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {current.alternativeSolution && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">Metode alternatif:</span>{' '}
                      {current.alternativeSolution}
                    </p>
                  )}

                  {current.commonMistakes && (
                    <p className="text-xs text-amber-800 dark:text-amber-300">
                      <span className="font-semibold">Kesalahan umum:</span> {current.commonMistakes}
                    </p>
                  )}

                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Konsep dasar:</span>{' '}
                    {current.underlyingConcept}
                  </p>
                  <div className="flex items-start gap-2 rounded-lg bg-blue-50/70 dark:bg-blue-950/40 px-3 py-2 text-xs text-blue-900 dark:text-blue-200">
                    <Lightbulb className="h-4 w-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
                    <span>
                      <strong className="font-semibold">Tips cepat:</strong> {current.quickTip}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-500 space-y-1">
                    <p>
                      Referensi: {current.sourceReference}
                      {current.sourcePublicationDate ? ` (terbit ${current.sourcePublicationDate})` : ''}
                    </p>
                    {current.sourceReferences && current.sourceReferences.length > 0 && (
                      <div className="flex flex-wrap gap-3">
                        {current.sourceReferences.map((sr, i) => (
                          <a
                            key={i}
                            href={sr.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            <span>{sr.isOfficialGovernment ? 'Sumber Resmi' : 'Referensi'}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => onAskAiTutor(current, selectedKey)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 px-3.5 py-2 text-xs font-semibold text-white transition-colors"
                  >
                    <Bot className="h-3.5 w-3.5" />
                    Tanya AI
                  </button>
                  {onOpenMaterials && (
                    <button
                      type="button"
                      onClick={onOpenMaterials}
                      className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Pelajari Materi
                    </button>
                  )}
                  {current.similarQuestionId && (
                    <button
                      type="button"
                      onClick={handleJumpSimilar}
                      className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Soal Serupa
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleRetryQuestion}
                    className="rounded-lg px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:underline"
                  >
                    Coba Lagi
                  </button>
                </div>
              </div>
            )}

            {/* Prev / Next Navigation */}
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={safeIndex === 0}
                onClick={() => handleNavigateIndex(safeIndex - 1)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Sebelumnya
              </button>
              <button
                type="button"
                disabled={safeIndex >= filtered.length - 1}
                onClick={() => handleNavigateIndex(safeIndex + 1)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 dark:bg-blue-700 hover:bg-navy-800 dark:hover:bg-blue-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
              >
                Berikutnya
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Question Navigator Sidebar */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h2 className="text-sm font-bold text-navy-900 dark:text-white mb-3">
              Daftar Nomor Soal
            </h2>
            <div className="grid grid-cols-5 gap-2 max-h-96 overflow-y-auto pr-1">
              {filtered.map((q, idx) => {
                const chosen = selectedMap[q.id];
                const isCur = idx === safeIndex;
                let cls = 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300';
                if (isCur) {
                  cls = 'border-blue-700 bg-blue-700 text-white';
                } else if (chosen) {
                  if (q.category === 'TKP') {
                    const sc = q.options.find((o) => o.key === chosen)?.score ?? 0;
                    cls = sc >= 4
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                      : 'border-amber-500 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300';
                  } else {
                    cls = chosen === q.correctKey
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                      : 'border-red-500 bg-red-50 dark:bg-red-950/60 text-red-800 dark:text-red-300';
                  }
                }
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => handleNavigateIndex(idx)}
                    className={`h-10 rounded-lg border text-xs font-mono font-semibold tabular-nums transition-colors ${cls}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
              <p>Biru: Soal aktif</p>
              <p>Hijau: Benar / Skor TKP 4–5</p>
              <p>Merah/Kuning: Perlu evaluasi ulang</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
