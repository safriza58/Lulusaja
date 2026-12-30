import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { authorizedFetch } from '../lib/apiClient';
import type {
  ContentPipelineLog,
  CurriculumVersion,
  ExamCategory,
  GenerationHistoryEntry,
  Question,
  RegulationScanLog,
  UpdateScheduleConfig,
  VerificationStatus,
} from '../types';
import {
  BANK_TARGETS,
  CURRICULUM_VERSIONS,
  OFFICIAL_PORTAL_SOURCES,
  OFFICIAL_REGULATIONS,
  UPDATED_2026_TAXONOMY,
} from '../data/regulations';
import {
  computeBankCoverage,
  detectOutdatedQuestions,
  getEffectiveVerificationStatus,
  validateQuestion,
  validateQuestionBank,
} from '../lib/questionValidator';

interface QuestionUpdateCenterProps {
  questions: Question[];
  actorName: string;
  onUpdateQuestion: (id: string, patch: Partial<Question>, auditNote: string) => void;
  onBatchAddQuestions: (items: Question[], auditNote: string) => void;
  onBatchPublishVerified: () => void;
}

const ALL_STATUSES: VerificationStatus[] = [
  'Draft',
  'Validation Failed',
  'Pending Review',
  'Verified',
  'Published',
  'Requires Update',
  'Archived',
];

function statusBadgeClass(st: VerificationStatus): string {
  switch (st) {
    case 'Published':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
    case 'Verified':
      return 'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#0F766E]/25 dark:text-[#2DD4BF]';
    case 'Pending Review':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
    case 'Validation Failed':
      return 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300';
    case 'Requires Update':
      return 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300';
    case 'Archived':
      return 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400';
    case 'Draft':
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
}

export function QuestionUpdateCenter({
  questions,
  actorName,
  onUpdateQuestion,
  onBatchAddQuestions,
  onBatchPublishVerified,
}: QuestionUpdateCenterProps) {
  const [section, setSection] = useState<'overview' | 'regulations' | 'review' | 'generate' | 'schedule'>('overview');
  const [reviewStatusFilter, setReviewStatusFilter] = useState<'ALL' | VerificationStatus>('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editExplanation, setEditExplanation] = useState('');
  const [editSource, setEditSource] = useState('');

  // Monitoring & scan state
  const [monitorSchedule, setMonitorSchedule] = useState<'manual' | 'weekly' | 'monthly'>('weekly');
  const [scanLogs, setScanLogs] = useState<RegulationScanLog[]>([]);
  const [lastAffected, setLastAffected] = useState<{ questionId: string; reason: string }[]>([]);

  // Live pipeline state from server
  const [pipelineSchedule, setPipelineSchedule] = useState<UpdateScheduleConfig | null>(null);
  const [pipelineLogs, setPipelineLogs] = useState<ContentPipelineLog[]>([]);
  const [sourceChecking, setSourceChecking] = useState(false);
  const [pipelineNotice, setPipelineNotice] = useState('');
  const [savingSchedule, setSavingSchedule] = useState(false);

  // Generator state
  const [genCategory, setGenCategory] = useState<ExamCategory>('TIU');
  const [genSubcategory, setGenSubcategory] = useState<string>(UPDATED_2026_TAXONOMY.TIU[0]);
  const [genCurriculum, setGenCurriculum] = useState<CurriculumVersion>('SKD_2026_2027');
  const [genCount, setGenCount] = useState<number>(2);
  const [genLoading, setGenLoading] = useState(false);
  const [genFeedback, setGenFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [genHistory, setGenHistory] = useState<GenerationHistoryEntry[]>([]);
  const [importNotice, setImportNotice] = useState('');

  useEffect(() => {
    fetch('/api/content-pipeline/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.schedule) setPipelineSchedule(data.schedule);
        if (Array.isArray(data?.logs)) setPipelineLogs(data.logs);
      })
      .catch(() => {});
  }, []);

  async function refreshPipelineStatus() {
    try {
      const r = await fetch('/api/content-pipeline/status');
      if (!r.ok) return;
      const data = await r.json();
      if (data?.schedule) setPipelineSchedule(data.schedule);
      if (Array.isArray(data?.logs)) setPipelineLogs(data.logs);
    } catch {
      // Keep current view state
    }
  }

  async function handleCheckOfficialSources() {
    setSourceChecking(true);
    setPipelineNotice('');
    try {
      const res = await authorizedFetch('/api/content-pipeline/check-sources', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memeriksa sumber resmi.');
      setPipelineNotice(
        `Pemantauan selesai: ${data.retrievedCount ?? 0}/${data.totalSources} portal berhasil diambil, ${data.changesCount ?? 0} perubahan terdeteksi.`
      );
      await refreshPipelineStatus();
    } catch (err) {
      setPipelineNotice(err instanceof Error ? err.message : 'Gagal menghubungi server.');
    } finally {
      setSourceChecking(false);
    }
  }

  async function handleSaveSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!pipelineSchedule) return;
    setSavingSchedule(true);
    setPipelineNotice('');
    try {
      const res = await authorizedFetch('/api/content-pipeline/schedule', {
        method: 'POST',
        body: JSON.stringify({
          dailyOfficialCheck: pipelineSchedule.dailyOfficialCheck,
          weeklyQuestionGeneration: pipelineSchedule.weeklyQuestionGeneration,
          weeklyContentReview: pipelineSchedule.weeklyContentReview,
          monthlyTryoutPrep: pipelineSchedule.monthlyTryoutPrep,
          regulatoryCurriculumUpdate: pipelineSchedule.regulatoryCurriculumUpdate,
          maxAiGenerationsPerDay: pipelineSchedule.maxAiGenerationsPerDay,
          maxRetries: pipelineSchedule.maxRetries,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan jadwal.');
      if (data.schedule) setPipelineSchedule(data.schedule);
      setPipelineNotice(data.note || 'Preferensi jadwal disimpan.');
      await refreshPipelineStatus();
    } catch (err) {
      setPipelineNotice(err instanceof Error ? err.message : 'Gagal menyimpan preferensi jadwal.');
    } finally {
      setSavingSchedule(false);
    }
  }

  async function handleApproveAndPublish(q: Question) {
    try {
      const res = await authorizedFetch('/api/content-pipeline/publish', {
        method: 'POST',
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPipelineNotice(data.error || 'Soal gagal validasi server untuk publikasi.');
        return;
      }
      onUpdateQuestion(
        q.id,
        { verificationStatus: 'Published', status: 'Published' },
        `Publikasi & distribusi otomatis soal ${q.id}`
      );
      setPipelineNotice(`Soal ${q.id} dipublikasikan & otomatis tersedia untuk sesi baru.`);
      await refreshPipelineStatus();
    } catch {
      onUpdateQuestion(
        q.id,
        { verificationStatus: 'Published', status: 'Published' },
        `Publikasi lokal soal ${q.id}`
      );
    }
  }

  const validationSummary = useMemo(() => validateQuestionBank(questions), [questions]);
  const coverage = useMemo(() => computeBankCoverage(questions), [questions]);

  const filteredReview = useMemo(() => {
    return questions.filter((q) => {
      if (reviewStatusFilter === 'ALL') return true;
      return getEffectiveVerificationStatus(q) === reviewStatusFilter;
    });
  }, [questions, reviewStatusFilter]);

  const verifiedReadyCount = questions.filter(
    (q) => getEffectiveVerificationStatus(q) === 'Verified'
  ).length;

  function handleRunRegulationScan() {
    const affected = detectOutdatedQuestions(questions, 'KepmenPANRB No. 674 Tahun 2026');
    setLastAffected(affected);
    const log: RegulationScanLog = {
      id: `scan-${Date.now()}`,
      scannedAt: new Date().toISOString(),
      actor: actorName,
      sourceCode: 'KepmenPANRB No. 674 Tahun 2026',
      affectedQuestionIds: affected.map((a) => a.questionId),
      summary: `Ditemukan ${affected.length} soal SKD 2024 yang direkomendasikan ditinjau ulang agar selaras dengan kisi-kisi 2026–2027.`,
      approved: false,
    };
    setScanLogs((prev) => [log, ...prev]);
  }

  function handleFlagAffectedForUpdate() {
    for (const item of lastAffected) {
      onUpdateQuestion(
        item.questionId,
        {
          verificationStatus: 'Requires Update',
          status: 'Requires Update',
          outdatedReason: item.reason,
        },
        `Tandai perlu pembaruan (${item.questionId})`
      );
    }
    setScanLogs((prev) =>
      prev.map((l, idx) => (idx === 0 ? { ...l, approved: true } : l))
    );
  }

  async function handleGenerateDrafts(e: React.FormEvent) {
    e.preventDefault();
    setGenLoading(true);
    setGenFeedback(null);
    try {
      const res = await authorizedFetch('/api/admin/questions/generate', {
        method: 'POST',
        body: JSON.stringify({
          category: genCategory,
          subcategory: genSubcategory,
          curriculumVersion: genCurriculum,
          count: genCount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menghasilkan draf soal dari AI.');
      }
      const drafts: Question[] = (data.questions || []).map((raw: Question) => {
        const val = validateQuestion(raw, questions);
        const safeStatus: VerificationStatus = val.valid ? 'Pending Review' : 'Validation Failed';
        return {
          ...raw,
          verificationStatus: safeStatus,
          status: safeStatus,
        };
      });
      if (drafts.length > 0) {
        onBatchAddQuestions(
          drafts,
          `Generasi draf AI (${drafts.length} soal ${genCategory} - ${genSubcategory})`
        );
      }
      setGenHistory((prev) => [
        {
          id: `gen-${Date.now()}`,
          createdAt: new Date().toISOString(),
          requestedBy: actorName,
          category: genCategory,
          subcategory: genSubcategory,
          curriculumVersion: genCurriculum,
          requestedCount: genCount,
          generatedCount: drafts.length,
          status: 'success',
          note: 'Masuk antrean tinjauan (tidak otomatis terverifikasi).',
        },
        ...prev,
      ]);
      setGenFeedback({
        type: 'ok',
        text: `${drafts.length} draf soal AI ditambahkan ke antrean tinjauan (wajib persetujuan editor sebelum terbit).`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menghubungi generator soal AI.';
      setGenHistory((prev) => [
        {
          id: `gen-${Date.now()}`,
          createdAt: new Date().toISOString(),
          requestedBy: actorName,
          category: genCategory,
          subcategory: genSubcategory,
          curriculumVersion: genCurriculum,
          requestedCount: genCount,
          generatedCount: 0,
          status: 'error',
          note: message,
        },
        ...prev,
      ]);
      setGenFeedback({ type: 'err', text: message });
    } finally {
      setGenLoading(false);
    }
  }

  function handleExportFullJson() {
    const blob = new Blob([JSON.stringify(questions, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lulusaja-bank-soal-lengkap.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportFullCsv() {
    const headers = ['id', 'category', 'subcategory', 'curriculumVersion', 'difficulty', 'verificationStatus', 'contentOrigin', 'prompt'];
    const rows = [
      headers,
      ...questions.map((q) => [
        q.id,
        q.category,
        `"${q.subcategory.replace(/"/g, '""')}"`,
        q.curriculumVersion || 'SKD_2024',
        q.difficulty,
        getEffectiveVerificationStatus(q),
        `"${(q.contentOrigin || '').replace(/"/g, '""')}"`,
        `"${q.prompt.replace(/"/g, '""').replace(/\n/g, ' ')}"`,
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lulusaja-bank-soal-lengkap.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleBatchImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          setImportNotice('Format JSON harus berupa array daftar soal.');
          return;
        }
        const existingNorms = new Set(questions.map((q) => q.prompt.trim().toLowerCase()));
        const toAdd: Question[] = [];
        let skippedDup = 0;
        let failedVal = 0;

        for (const item of parsed as Partial<Question>[]) {
          if (!item.prompt || !item.category) continue;
          if (existingNorms.has(item.prompt.trim().toLowerCase())) {
            skippedDup += 1;
            continue;
          }
          const candidate: Question = {
            id: item.id || `imp-${Date.now()}-${toAdd.length}`,
            category: item.category,
            subcategory: item.subcategory || 'Umum',
            difficulty: item.difficulty || 'Menengah',
            prompt: item.prompt,
            options: item.options || [],
            correctKey: item.correctKey,
            detailedExplanation: item.detailedExplanation || '',
            underlyingConcept: item.underlyingConcept || '',
            quickTip: item.quickTip || '',
            sourceReference: item.sourceReference || 'Impor Massal Admin',
            curriculumVersion: item.curriculumVersion || 'SKD_2026_2027',
            contentOrigin: item.contentOrigin || 'Soal Latihan Orisinal',
            estimatedSeconds: item.estimatedSeconds || 45,
            status: 'Pending Review',
            verificationStatus: 'Pending Review',
            author: actorName,
            reviewer: '-',
            version: 1,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          const val = validateQuestion(candidate, [...questions, ...toAdd]);
          if (!val.valid) {
            candidate.verificationStatus = 'Validation Failed';
            candidate.status = 'Validation Failed';
            failedVal += 1;
          }
          existingNorms.add(candidate.prompt.trim().toLowerCase());
          toAdd.push(candidate);
        }

        if (toAdd.length > 0) {
          onBatchAddQuestions(toAdd, `Impor massal ${toAdd.length} soal`);
        }
        setImportNotice(
          `Impor selesai: ${toAdd.length} ditambahkan (${failedVal} gagal validasi otomatis), ${skippedDup} duplikat dilewati.`
        );
      } catch {
        setImportNotice('Gagal membaca file JSON. Pastikan struktur JSON valid.');
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-navy-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            Pusat Pembaruan Soal (SKD 2024 & 2026–2027)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pantau regulasi resmi, validasi otomatis kualitas soal, tinjau draf editor/AI, dan kelola versi kurikulum.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1">
          {[
            { id: 'overview', label: 'Cakupan & Validasi' },
            { id: 'regulations', label: 'Regulasi & Deteksi' },
            { id: 'review', label: `Antrean Tinjauan (${questions.length})` },
            { id: 'generate', label: 'Generasi Draf AI' },
            { id: 'schedule', label: 'Jadwal & Log' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id as typeof section)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                section === t.id
                  ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Action Strip for Admin */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={sourceChecking}
          onClick={handleCheckOfficialSources}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 px-3.5 py-2 text-xs font-semibold text-white"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${sourceChecking ? 'animate-spin' : ''}`} />
          {sourceChecking ? 'Memeriksa...' : 'Periksa Informasi Terbaru'}
        </button>
        <button
          type="button"
          onClick={() => setSection('generate')}
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold"
        >
          Buat Draf Soal Baru
        </button>
        <button
          type="button"
          onClick={() => {
            setPipelineNotice(
              `Validasi selesai: ${validationSummary.validCount}/${validationSummary.total} valid, ${validationSummary.invalidCount} error, ${validationSummary.warningCount} peringatan.`
            );
            setSection('overview');
          }}
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold"
        >
          Validasi Soal
        </button>
        <button
          type="button"
          onClick={() => setSection('review')}
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold"
        >
          Tinjau Pembaruan
        </button>
        <button
          type="button"
          onClick={() => setSection('schedule')}
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold"
        >
          Jadwalkan Pembaruan
        </button>
      </div>

      {pipelineNotice && (
        <p className="rounded-xl border border-[#99F6E4] dark:border-[#115E59] bg-[#F0FDFA] dark:bg-[#0F766E]/20 px-4 py-2.5 text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF]">
          {pipelineNotice}
        </p>
      )}

      {/* SECTION: OVERVIEW & VALIDATION */}
      {section === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500">Total Soal Aktual</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">{coverage.total}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Target tahap 1: {BANK_TARGETS.phase1InitialBatch.total} · Jangka panjang: {BANK_TARGETS.longTerm.total.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500">Lolos Validasi Otomatis</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
                {validationSummary.validCount}/{validationSummary.total}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {validationSummary.invalidCount} error · {validationSummary.warningCount} peringatan
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500">Soal HOTS & Visual</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">
                {coverage.hotsCount} / {coverage.visualCount}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">HOTS · Tabel/Diagram/SVG</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500">Status Publikasi</p>
              <p className="text-sm font-mono font-bold mt-2">
                Terbit: {coverage.byStatus.Published || 0} · Tinjauan: {coverage.byStatus['Pending Review'] || 0}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Draf: {coverage.byStatus.Draft || 0} · Perlu Update: {coverage.byStatus['Requires Update'] || 0}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-slate-500">Sinkronisasi Terakhir</p>
              <p className="font-mono font-semibold mt-1 text-navy-900 dark:text-white">
                {pipelineSchedule?.lastSuccessfulSyncAt
                  ? new Date(pipelineSchedule.lastSuccessfulSyncAt).toLocaleString('id-ID')
                  : 'Belum ada'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-slate-500">Pemakaian Generasi AI Hari Ini</p>
              <p className="font-mono font-semibold mt-1 text-navy-900 dark:text-white">
                {pipelineSchedule?.aiGenerationsToday ?? 0} / {pipelineSchedule?.maxAiGenerationsPerDay ?? 20} soal
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-slate-500">Jadwal Otomatis Berikutnya</p>
              <p className="font-semibold mt-1 text-amber-700 dark:text-amber-400">
                {pipelineSchedule?.cloudSchedulerConfigured
                  ? 'Aktif (Cloud Scheduler)'
                  : 'Menunggu Cloud Scheduler'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h3 className="text-sm font-bold text-navy-900 dark:text-white">
                Progres Kategori terhadap Target Tahap 1 (330 Soal)
              </h3>
              {(['TWK', 'TIU', 'TKP'] as ExamCategory[]).map((cat) => {
                const count = coverage.byCategory[cat];
                const target = BANK_TARGETS.phase1InitialBatch[cat];
                const pct = Math.min(100, Math.round((count / target) * 100));
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold">{cat}</span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {count} / {target} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full rounded-full bg-[#0F766E] dark:bg-[#14B8A6]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
              <p className="text-[11px] text-slate-500 pt-1">{BANK_TARGETS.note}</p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Sebaran Kesulitan & Posisi Kunci (TWK/TIU)
              </h3>
              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                {(['Pemula', 'Menengah', 'Lanjutan', 'Mahir'] as const).map((d) => (
                  <div key={d} className="rounded-lg border border-slate-200 dark:border-slate-700 p-2">
                    <p className="text-slate-500">{d}</p>
                    <p className="text-base font-bold font-mono tabular-nums mt-0.5">{coverage.byDifficulty[d]}</p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-5 gap-2 text-center text-xs pt-1">
                {(['A', 'B', 'C', 'D', 'E'] as const).map((k) => (
                  <div key={k} className="rounded-lg bg-slate-50 dark:bg-slate-800/70 p-2">
                    <p className="text-slate-500">Kunci {k}</p>
                    <p className="font-bold font-mono tabular-nums">{validationSummary.answerPositionCounts[k]}</p>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleExportFullJson}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold"
                >
                  <Download className="h-3.5 w-3.5" /> Ekspor JSON
                </button>
                <button
                  type="button"
                  onClick={handleExportFullCsv}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold"
                >
                  <Download className="h-3.5 w-3.5" /> Ekspor CSV
                </button>
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F766E] text-[#0F766E] dark:border-[#2DD4BF] dark:text-[#2DD4BF] px-3 py-1.5 text-xs font-semibold cursor-pointer">
                  <Upload className="h-3.5 w-3.5" /> Impor Batch JSON
                  <input type="file" accept=".json" onChange={handleBatchImport} className="hidden" />
                </label>
              </div>
              {importNotice && (
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{importNotice}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION: REGULATIONS & OUTDATED DETECTION */}
      {section === 'regulations' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {OFFICIAL_REGULATIONS.map((reg) => (
              <div
                key={reg.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {reg.status} · Terbit {reg.publicationDate}
                    </p>
                    <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">{reg.code}</h3>
                  </div>
                  <a
                    href={reg.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline shrink-0"
                  >
                    Portal Resmi <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{reg.summary}</p>
                <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                  {reg.keyChanges.map((kc, i) => (
                    <li key={i}>{kc}</li>
                  ))}
                </ul>
                <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                  Verifikasi: {reg.verifiedAt} · {reg.sourceNote}
                </p>
              </div>
            ))}
          </div>

          {/* Curriculum Versions + Portal Sources */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-navy-900 dark:text-white">
                  Pemindaian Regulasi & Deteksi Soal Kedaluwarsa
                </h3>
                <p className="text-xs text-slate-500">
                  Penjadwalan otomatis memerlukan cron/worker eksternal; di sini admin dapat mengatur preferensi dan menjalankan pemindaian langsung.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Jadwal pemantauan sumber"
                  value={monitorSchedule}
                  onChange={(e) => setMonitorSchedule(e.target.value as typeof monitorSchedule)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs"
                >
                  <option value="manual">Manual</option>
                  <option value="weekly">Mingguan (rencana)</option>
                  <option value="monthly">Bulanan (rencana)</option>
                </select>
                <button
                  type="button"
                  onClick={handleRunRegulationScan}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Pindai Dampak Regulasi 2026
                </button>
              </div>
            </div>

            {lastAffected.length > 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4" />
                    {lastAffected.length} soal terdampak pembaruan KepmenPANRB 674/2026
                  </p>
                  <button
                    type="button"
                    onClick={handleFlagAffectedForUpdate}
                    className="rounded-lg bg-amber-700 hover:bg-amber-800 px-3 py-1 text-xs font-semibold text-white"
                  >
                    Tandai "Requires Update"
                  </button>
                </div>
                <ul className="space-y-1 text-xs text-amber-900/90 dark:text-amber-200">
                  {lastAffected.map((a) => (
                    <li key={a.questionId}>
                      <strong className="font-mono">{a.questionId}</strong>: {a.reason}
                    </li>
                  ))}
                </ul>
                <p className="text-[11px] text-amber-800 dark:text-amber-300">
                  Menandai soal tidak pernah mengubah riwayat hasil ujian historis peserta.
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-3 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Portal Resmi Dipantau:</span>
              {OFFICIAL_PORTAL_SOURCES.map((src) => (
                <a
                  key={src.url}
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#0F766E] dark:text-[#2DD4BF] hover:underline"
                >
                  {src.name} <ExternalLink className="h-3 w-3" />
                </a>
              ))}
            </div>

            {scanLogs.length > 0 && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs space-y-1">
                <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Riwayat Pemindaian Sumber:</p>
                {scanLogs.map((l) => (
                  <p key={l.id} className="text-slate-500">
                    {new Date(l.scannedAt).toLocaleString('id-ID')} · {l.sourceCode} — {l.summary}{' '}
                    {l.approved ? '(Ditandai oleh admin)' : '(Menunggu persetujuan)'}
                  </p>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {CURRICULUM_VERSIONS.map((cv) => (
              <div key={cv.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <p className="text-[11px] font-semibold text-[#0F766E] dark:text-[#2DD4BF]">{cv.regulationCode}</p>
                <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">{cv.shortLabel}</p>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{cv.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION: REVIEW QUEUE */}
      {section === 'review' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              aria-label="Filter status tinjauan soal"
              value={reviewStatusFilter}
              onChange={(e) => setReviewStatusFilter(e.target.value as 'ALL' | VerificationStatus)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium"
            >
              <option value="ALL">Semua Status ({questions.length})</option>
              {ALL_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st} ({coverage.byStatus[st] || 0})
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={verifiedReadyCount === 0}
              onClick={onBatchPublishVerified}
              className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 px-4 py-1.5 text-xs font-semibold text-white"
            >
              Publikasikan Massal ({verifiedReadyCount} Terverifikasi)
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 max-h-[520px] overflow-y-auto">
            {filteredReview.map((q) => {
              const st = getEffectiveVerificationStatus(q);
              const val = validationSummary.resultsById[q.id];
              const isEditing = editingId === q.id;

              return (
                <div key={q.id} className="p-4 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">{q.id}</span>
                        <span className="text-[#0F766E] dark:text-[#2DD4BF] font-semibold">{q.category} · {q.subcategory}</span>
                        <span className={`px-2 py-0.5 rounded-md font-semibold text-[11px] ${statusBadgeClass(st)}`}>
                          {st}
                        </span>
                        <span className="text-slate-400">v{q.version || 1}</span>
                        {val?.valid ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 text-[11px]">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Valid
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-red-600 text-[11px]">
                            <AlertTriangle className="h-3.5 w-3.5" /> Error Validasi
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-[#0F172A] dark:text-[#F8FAFC] line-clamp-2">{q.prompt}</p>
                      {q.outdatedReason && (
                        <p className="text-xs text-orange-700 dark:text-orange-300">{q.outdatedReason}</p>
                      )}
                      {val && val.issues.length > 0 && (
                        <ul className="text-[11px] text-amber-700 dark:text-amber-300 list-disc pl-4">
                          {val.issues.map((iss, i) => (
                            <li key={i}>{iss.message}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          if (isEditing) {
                            setEditingId(null);
                          } else {
                            setEditingId(q.id);
                            setEditExplanation(q.detailedExplanation);
                            setEditSource(q.sourceReference);
                          }
                        }}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-medium"
                      >
                        {isEditing ? 'Tutup' : 'Edit'}
                      </button>
                      {st !== 'Verified' && st !== 'Published' && (
                        <button
                          type="button"
                          disabled={!val?.valid}
                          onClick={() =>
                            onUpdateQuestion(
                              q.id,
                              {
                                verificationStatus: 'Verified',
                                status: 'Verified',
                                reviewedBy: actorName,
                                lastVerifiedAt: new Date().toISOString().slice(0, 10),
                              },
                              `Verifikasi soal ${q.id}`
                            )
                          }
                          className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-40 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          Verifikasi
                        </button>
                      )}
                      {st === 'Verified' && (
                        <button
                          type="button"
                          onClick={() => handleApproveAndPublish(q)}
                          className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          Setujui & Publikasikan
                        </button>
                      )}
                      {st !== 'Archived' && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuestion(
                              q.id,
                              { verificationStatus: 'Archived', status: 'Archived' },
                              `Arsipkan soal ${q.id}`
                            )
                          }
                          className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs text-slate-600 dark:text-slate-400"
                        >
                          Arsip
                        </button>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3 space-y-2">
                      <label className="block text-[11px] font-semibold">Edit Pembahasan:</label>
                      <textarea
                        rows={3}
                        value={editExplanation}
                        onChange={(e) => setEditExplanation(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                      />
                      <label className="block text-[11px] font-semibold">Referensi Sumber:</label>
                      <input
                        type="text"
                        value={editSource}
                        onChange={(e) => setEditSource(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const nextVersion = (q.version || 1) + 1;
                          onUpdateQuestion(
                            q.id,
                            {
                              detailedExplanation: editExplanation,
                              sourceReference: editSource,
                              version: nextVersion,
                              updatedAt: new Date().toISOString(),
                              versionHistory: [
                                ...(q.versionHistory || []),
                                {
                                  version: q.version || 1,
                                  updatedAt: new Date().toISOString(),
                                  updatedBy: actorName,
                                  note: 'Revisi editor pada pembahasan/sumber',
                                  prompt: q.prompt,
                                  correctOptionId: q.correctOptionId,
                                  detailedExplanation: q.detailedExplanation,
                                },
                              ],
                            },
                            `Revisi pembahasan ${q.id} (v${nextVersion})`
                          );
                          setEditingId(null);
                        }}
                        className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Simpan Revisi (v{(q.version || 1) + 1})
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION: AI DRAFT GENERATOR */}
      {section === 'generate' && (
        <div className="space-y-5">
          <form
            onSubmit={handleGenerateDrafts}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <div>
              <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" />
                Generasi Draf Soal Baru (Gemini API via Server)
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Seluruh soal buatan AI akan otomatis diperiksa oleh validator kualitas dan wajib masuk status <strong>Pending Review</strong> atau <strong>Validation Failed</strong> sebelum dapat diverifikasi editor.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Kategori</label>
                <select
                  value={genCategory}
                  onChange={(e) => {
                    const cat = e.target.value as ExamCategory;
                    setGenCategory(cat);
                    setGenSubcategory(UPDATED_2026_TAXONOMY[cat][0]);
                  }}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  <option value="TWK">TWK</option>
                  <option value="TIU">TIU</option>
                  <option value="TKP">TKP</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Subkategori 2026–2027</label>
                <select
                  value={genSubcategory}
                  onChange={(e) => setGenSubcategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  {UPDATED_2026_TAXONOMY[genCategory].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Versi Kurikulum</label>
                <select
                  value={genCurriculum}
                  onChange={(e) => setGenCurriculum(e.target.value as CurriculumVersion)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  <option value="SKD_2026_2027">SKD 2026–2027</option>
                  <option value="PREDICTIVE_PRACTICE">Prediksi SKD 2027</option>
                  <option value="SKD_2024">SKD 2024</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Jumlah per Batch (1–5)</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={genCount}
                  onChange={(e) => setGenCount(Math.max(1, Math.min(5, Number(e.target.value))))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={genLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 px-5 py-2 text-xs font-semibold text-white"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {genLoading ? 'Menyusun Draf...' : 'Buat Draf Soal'}
              </button>
              {genFeedback && (
                <p
                  className={`text-xs font-medium ${
                    genFeedback.type === 'ok'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-700 dark:text-red-400'
                  }`}
                >
                  {genFeedback.text}
                </p>
              )}
            </div>
          </form>

          {genHistory.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2 text-xs">
              <h4 className="font-bold text-navy-900 dark:text-white">Riwayat Generasi Draf</h4>
              {genHistory.map((h) => (
                <p key={h.id} className="text-slate-600 dark:text-slate-300">
                  {new Date(h.createdAt).toLocaleString('id-ID')} · {h.category} / {h.subcategory} ({h.generatedCount}/{h.requestedCount}) —{' '}
                  <span className={h.status === 'success' ? 'text-emerald-600 font-semibold' : 'text-red-600 font-semibold'}>
                    {h.status === 'success' ? 'Berhasil' : 'Gagal'}
                  </span>{' '}
                  ({h.note})
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION: CONFIGURABLE UPDATE SCHEDULE & EXECUTION LOGS */}
      {section === 'schedule' && (
        <div className="space-y-5">
          <form
            onSubmit={handleSaveSchedule}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <div>
              <h3 className="text-base font-bold text-navy-900 dark:text-white">
                Konfigurasi Jadwal Pembaruan Semi-Otomatis
              </h3>
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
                Catatan jujur: Penjadwalan otomatis di latar belakang (Firebase Cloud Functions + Cloud Scheduler) belum aktif di lingkungan ini. Preferensi di bawah tersimpan sebagai cetak biru konfigurasi saat deployment backend dilakukan.
              </p>
            </div>

            {pipelineSchedule && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {[
                  { key: 'dailyOfficialCheck', label: 'Pemeriksaan informasi resmi harian (.go.id)' },
                  { key: 'weeklyQuestionGeneration', label: 'Generasi draf soal baru mingguan (antrean tinjauan)' },
                  { key: 'weeklyContentReview', label: 'Pengingat tinjauan konten mingguan' },
                  { key: 'monthlyTryoutPrep', label: 'Persiapan paket tryout bulanan' },
                  { key: 'regulatoryCurriculumUpdate', label: 'Deteksi dampak kurikulum saat ada regulasi baru' },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-start gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 p-3 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(pipelineSchedule[item.key as keyof UpdateScheduleConfig])}
                      onChange={(e) =>
                        setPipelineSchedule({
                          ...pipelineSchedule,
                          [item.key]: e.target.checked,
                        })
                      }
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#0F766E] text-[#0F766E]"
                    />
                    <span className="font-medium text-slate-800 dark:text-slate-200">{item.label}</span>
                  </label>
                ))}
              </div>
            )}

            {pipelineSchedule && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold mb-1">Batas Generasi AI / Hari</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={pipelineSchedule.maxAiGenerationsPerDay}
                    onChange={(e) =>
                      setPipelineSchedule({
                        ...pipelineSchedule,
                        maxAiGenerationsPerDay: Math.max(1, Math.min(100, Number(e.target.value) || 20)),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Maksimum Percobaan Ulang (Retry)</label>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={pipelineSchedule.maxRetries}
                    onChange={(e) =>
                      setPipelineSchedule({
                        ...pipelineSchedule,
                        maxRetries: Math.max(0, Math.min(5, Number(e.target.value) || 0)),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={savingSchedule || !pipelineSchedule}
              className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 px-5 py-2 text-xs font-semibold text-white"
            >
              {savingSchedule ? 'Menyimpan...' : 'Simpan Preferensi Jadwal'}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Log Eksekusi Pipeline & Validasi
            </h4>
            {pipelineLogs.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada log eksekusi tercatat.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs max-h-72 overflow-y-auto">
                {pipelineLogs.map((log) => (
                  <div key={log.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div>
                      <span className="font-mono text-slate-400 mr-2">
                        {new Date(log.timestamp).toLocaleString('id-ID')}
                      </span>
                      <span className="font-semibold text-navy-900 dark:text-white mr-1.5">
                        [{log.jobType}]
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">{log.summary}</span>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                      {log.status === 'success'
                        ? 'Berhasil'
                        : log.status === 'pending_config'
                          ? 'Menunggu Konfigurasi'
                          : log.status === 'warning'
                            ? 'Peringatan'
                            : 'Error'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
