import { useState } from 'react';
import {
  Download,
  Plus,
  Save,
  Shield,
  Upload,
} from 'lucide-react';
import type {
  AuditLogEntry,
  ExamCategory,
  ExamResultSummary,
  ExamScoringConfig,
  OptionKey,
  Question,
  QuestionReportEntry,
} from '../types';
import { QuestionUpdateCenter } from './QuestionUpdateCenter';
import { OwnerControlsPanel } from './OwnerControlsPanel';
import { AdminPaymentsPanel } from './AdminPaymentsPanel';
import { AdminQuotaSessionsPanel } from './AdminQuotaSessionsPanel';
import { AdminIntelligencePanel } from './AdminIntelligencePanel';
import { authorizedFetch } from '../lib/apiClient';
import type { PreviewPlanMode, ResolvedEntitlement } from '../lib/entitlements';

interface AdminDashboardViewProps {
  questions: Question[];
  results: ExamResultSummary[];
  reports: QuestionReportEntry[];
  auditLogs: AuditLogEntry[];
  scoringConfig: ExamScoringConfig;
  categories: { id: ExamCategory; name: string; subcategories: string[] }[];
  actorName?: string;
  onAddQuestion: (q: Question) => void;
  onUpdateQuestion?: (id: string, patch: Partial<Question>, auditNote: string) => void;
  onBatchAddQuestions?: (items: Question[], auditNote: string) => void;
  onBatchPublishVerified?: () => void;
  onUpdateScoringConfig: (config: ExamScoringConfig) => void;
  onAddSubcategory: (categoryId: ExamCategory, name: string) => void;
  onResolveReport: (reportId: string, status?: 'reviewed' | 'resolved' | 'rejected') => void;
  entitlement?: ResolvedEntitlement;
  ownerEmail?: string;
  previewMode?: PreviewPlanMode;
  onChangePreviewMode?: (mode: PreviewPlanMode) => void;
  onOpenStudentMode?: () => void;
}

export function AdminDashboardView({
  questions,
  results,
  reports,
  auditLogs,
  scoringConfig,
  categories,
  actorName = 'Administrator',
  onAddQuestion,
  onUpdateQuestion,
  onBatchAddQuestions,
  onBatchPublishVerified,
  onUpdateScoringConfig,
  onAddSubcategory,
  onResolveReport,
  entitlement,
  ownerEmail = '',
  previewMode = 'NONE',
  onChangePreviewMode,
  onOpenStudentMode,
}: AdminDashboardViewProps) {
  const [tab, setTab] = useState<'overview' | 'owner' | 'payments' | 'quota' | 'intelligence' | 'updates' | 'scoring' | 'questions' | 'categories' | 'reports'>('overview');
  const [configDraft, setConfigDraft] = useState<ExamScoringConfig>(scoringConfig);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configMessage, setConfigMessage] = useState('');

  // New question draft
  const [newCat, setNewCat] = useState<ExamCategory>('TWK');
  const [newSub, setNewSub] = useState('Pancasila');
  const [newPrompt, setNewPrompt] = useState('');
  const [newCorrect, setNewCorrect] = useState<OptionKey>('A');
  const [newExp, setNewExp] = useState('');
  const [newSubName, setNewSubName] = useState('');
  const [subTargetCat, setSubTargetCat] = useState<ExamCategory>('TWK');
  const [importNotice, setImportNotice] = useState('');

  async function handleSaveScoring(e: React.FormEvent) {
    e.preventDefault();
    setSavingConfig(true);
    setConfigMessage('');
    try {
      const res = await authorizedFetch('/api/exam/config', {
        method: 'POST',
        body: JSON.stringify({
          year: Number(configDraft.year),
          label: configDraft.label,
          applicantCategory: configDraft.applicantCategory,
          durationMinutes: Number(configDraft.durationMinutes),
          categories: {
            TWK: {
              questionCount: Number(configDraft.categories.TWK.questionCount),
              correctPoints: Number(configDraft.categories.TWK.correctPoints),
              wrongPoints: Number(configDraft.categories.TWK.wrongPoints),
              unansweredPoints: Number(configDraft.categories.TWK.unansweredPoints),
              passingThreshold: Number(configDraft.categories.TWK.passingThreshold),
            },
            TIU: {
              questionCount: Number(configDraft.categories.TIU.questionCount),
              correctPoints: Number(configDraft.categories.TIU.correctPoints),
              wrongPoints: Number(configDraft.categories.TIU.wrongPoints),
              unansweredPoints: Number(configDraft.categories.TIU.unansweredPoints),
              passingThreshold: Number(configDraft.categories.TIU.passingThreshold),
            },
            TKP: {
              questionCount: Number(configDraft.categories.TKP.questionCount),
              correctPoints: Number(configDraft.categories.TKP.correctPoints),
              wrongPoints: Number(configDraft.categories.TKP.wrongPoints),
              unansweredPoints: Number(configDraft.categories.TKP.unansweredPoints),
              passingThreshold: Number(configDraft.categories.TKP.passingThreshold),
            },
          },
          updatedBy: 'Administrator',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan konfigurasi.');
      onUpdateScoringConfig(data.config);
      setConfigDraft(data.config);
      setConfigMessage('Konfigurasi penilaian berhasil disimpan di server.');
    } catch (err) {
      setConfigMessage(err instanceof Error ? err.message : 'Gagal memperbarui konfigurasi.');
    } finally {
      setSavingConfig(false);
    }
  }

  function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (newPrompt.trim().length < 10) return;
    const isTkp = newCat === 'TKP';
    const id = `${newCat.toLowerCase()}-${Date.now().toString().slice(-4)}`;
    onAddQuestion({
      id,
      category: newCat,
      subcategory: newSub.trim() || 'Umum',
      difficulty: 'Menengah',
      prompt: newPrompt.trim(),
      options: (['A', 'B', 'C', 'D', 'E'] as OptionKey[]).map((key, idx) => ({
        key,
        text: `Pilihan ${key}`,
        score: isTkp ? 5 - idx : key === newCorrect ? 5 : 0,
        explanation: isTkp
          ? `Nilai efektivitas ${5 - idx} untuk pilihan ${key}.`
          : key === newCorrect
            ? 'Jawaban paling tepat.'
            : 'Kurang tepat dibandingkan kunci.',
      })),
      correctKey: isTkp ? undefined : newCorrect,
      detailedExplanation: newExp.trim() || 'Pembahasan ditambahkan oleh administrator.',
      underlyingConcept: `Materi ${newCat} — ${newSub}`,
      quickTip: 'Pahami kata kunci utama pada pokok soal.',
      sourceReference: 'Input Administrator LulusAja',
      estimatedSeconds: 45,
      status: 'Terverifikasi',
      author: 'Administrator',
      reviewer: 'Editor',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setNewPrompt('');
    setNewExp('');
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(questions, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lulusaja-bank-soal.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportCsv() {
    const rows = [
      ['id', 'category', 'subcategory', 'difficulty', 'status', 'prompt'],
      ...questions.map((q) => [
        q.id,
        q.category,
        q.subcategory,
        q.difficulty,
        q.status,
        `"${q.prompt.replace(/"/g, '""')}"`,
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lulusaja-bank-soal.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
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
        let added = 0;
        let dup = 0;
        const existingPrompts = new Set(questions.map((q) => q.prompt.trim().toLowerCase()));
        parsed.forEach((item: Partial<Question>) => {
          if (!item.prompt || !item.category) return;
          if (existingPrompts.has(item.prompt.trim().toLowerCase())) {
            dup += 1;
            return;
          }
          onAddQuestion({
            id: item.id || `imp-${Date.now()}-${added}`,
            category: item.category,
            subcategory: item.subcategory || 'Umum',
            difficulty: item.difficulty || 'Menengah',
            prompt: item.prompt,
            options: item.options || [],
            correctKey: item.correctKey,
            detailedExplanation: item.detailedExplanation || '',
            underlyingConcept: item.underlyingConcept || '',
            quickTip: item.quickTip || '',
            sourceReference: item.sourceReference || 'Impor JSON',
            estimatedSeconds: item.estimatedSeconds || 45,
            status: 'Dalam Tinjauan',
            author: 'Impor Admin',
            reviewer: '-',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          added += 1;
        });
        setImportNotice(`Impor selesai: ${added} soal baru masuk tinjauan, ${dup} duplikat dilewati.`);
      } catch {
        setImportNotice('Gagal membaca file JSON. Pastikan struktur file valid.');
      }
    };
    reader.readAsText(file);
  }

  const tabs = [
    { id: 'overview', label: 'Ringkasan' },
    ...(entitlement?.isSuperAdmin ? [{ id: 'owner' as const, label: 'Kontrol Owner' }] : []),
    { id: 'payments', label: 'Pembayaran & Langganan' },
    { id: 'quota', label: 'Kuota & Sesi' },
    { id: 'intelligence', label: 'Intelligence Test' },
    { id: 'updates', label: 'Pusat Pembaruan Soal' },
    { id: 'scoring', label: 'Mesin Skor' },
    { id: 'questions', label: 'Bank Soal' },
    { id: 'categories', label: 'Kategori' },
    { id: 'reports', label: `Laporan (${reports.filter((r) => r.status === 'open').length})` },
  ] as const;

  const avgExamScore =
    results.length > 0
      ? Math.round(results.reduce((a, b) => a + b.totalScore, 0) / results.length)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 mb-1">
            <Shield className="h-3.5 w-3.5" />
            Ruang Kerja Administrator & Editor Konten
          </p>
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white">Panel Admin LulusAja</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenStudentMode && (
            <button
              type="button"
              onClick={onOpenStudentMode}
              className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:text-[#042F2E] px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap transition-colors"
            >
              Mode Peserta
            </button>
          )}
          <div className="flex flex-wrap gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                  tab === t.id
                    ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {tab === 'owner' && entitlement?.isSuperAdmin && onChangePreviewMode && onOpenStudentMode && (
        <OwnerControlsPanel
          entitlement={entitlement}
          ownerEmail={ownerEmail}
          previewMode={previewMode}
          onChangePreviewMode={onChangePreviewMode}
          onOpenStudentMode={onOpenStudentMode}
        />
      )}

      {tab === 'payments' && (
        <AdminPaymentsPanel isSuperAdmin={Boolean(entitlement?.isSuperAdmin)} />
      )}

      {tab === 'quota' && (
        <AdminQuotaSessionsPanel isSuperAdmin={Boolean(entitlement?.isSuperAdmin)} />
      )}

      {tab === 'intelligence' && <AdminIntelligencePanel />}

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500">Total Soal Aktif</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">{questions.length}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500">Ujian Selesai</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">{results.length}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500">Rata-rata Skor</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">{avgExamScore}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500">Laporan Soal Terbuka</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">
                {reports.filter((r) => r.status === 'open').length}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h2 className="text-base font-bold text-navy-900 dark:text-white mb-4">Log Audit Terbaru</h2>
            {auditLogs.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada perubahan administratif yang tercatat pada sesi ini.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {auditLogs.map((l) => (
                  <div key={l.id} className="py-3 flex justify-between gap-4">
                    <div>
                      <p className="font-semibold text-navy-900 dark:text-white">{l.action}</p>
                      <p className="text-slate-500">{l.detail}</p>
                    </div>
                    <span className="font-mono text-slate-400 shrink-0">
                      {new Date(l.createdAt).toLocaleTimeString('id-ID')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'updates' && (
        <QuestionUpdateCenter
          questions={questions}
          actorName={actorName}
          onUpdateQuestion={(id, patch, note) => onUpdateQuestion?.(id, patch, note)}
          onBatchAddQuestions={(items, note) => {
            if (onBatchAddQuestions) onBatchAddQuestions(items, note);
            else items.forEach((it) => onAddQuestion(it));
          }}
          onBatchPublishVerified={() => onBatchPublishVerified?.()}
        />
      )}

      {tab === 'scoring' && (
        <form
          onSubmit={handleSaveScoring}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6"
        >
          <div>
            <h2 className="text-base font-bold text-navy-900 dark:text-white">
              Konfigurasi Mesin Penilaian SKD
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Nilai awal mengacu pada referensi historis 2024. Perubahan langsung diterapkan oleh backend untuk sesi CAT berikutnya.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Tahun Referensi</label>
              <input
                type="number"
                value={configDraft.year}
                onChange={(e) => setConfigDraft({ ...configDraft, year: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Label Konfigurasi</label>
              <input
                type="text"
                value={configDraft.label}
                onChange={(e) => setConfigDraft({ ...configDraft, label: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Durasi Penuh (menit)</label>
              <input
                type="number"
                value={configDraft.durationMinutes}
                onChange={(e) => setConfigDraft({ ...configDraft, durationMinutes: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['TWK', 'TIU', 'TKP'] as ExamCategory[]).map((cat) => (
              <div key={cat} className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
                <h3 className="font-bold text-navy-900 dark:text-white">{cat}</h3>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Jumlah Soal</label>
                  <input
                    type="number"
                    value={configDraft.categories[cat].questionCount}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        categories: {
                          ...configDraft.categories,
                          [cat]: { ...configDraft.categories[cat], questionCount: Number(e.target.value) },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Ambang Batas (PG)</label>
                  <input
                    type="number"
                    value={configDraft.categories[cat].passingThreshold}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        categories: {
                          ...configDraft.categories,
                          [cat]: { ...configDraft.categories[cat], passingThreshold: Number(e.target.value) },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm font-mono"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <button
              type="submit"
              disabled={savingConfig}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-5 py-2.5 text-sm font-semibold text-white"
            >
              <Save className="h-4 w-4" />
              {savingConfig ? 'Menyimpan...' : 'Simpan Konfigurasi Server'}
            </button>
            {configMessage && <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{configMessage}</p>}
          </div>
        </form>
      )}

      {tab === 'questions' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5" />
              Ekspor CSV
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5" />
              Ekspor JSON
            </button>
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F766E] text-[#0F766E] dark:border-[#2DD4BF] dark:text-[#2DD4BF] px-3.5 py-2 text-xs font-semibold cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              Impor JSON (Deteksi Duplikat)
              <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
            </label>
          </div>
          {importNotice && <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">{importNotice}</p>}

          <form
            onSubmit={handleAddQuestion}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Tambah Soal Baru
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as ExamCategory)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              >
                <option value="TWK">TWK</option>
                <option value="TIU">TIU</option>
                <option value="TKP">TKP</option>
              </select>
              <input
                type="text"
                value={newSub}
                onChange={(e) => setNewSub(e.target.value)}
                placeholder="Submateri"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
              {newCat !== 'TKP' && (
                <select
                  value={newCorrect}
                  onChange={(e) => setNewCorrect(e.target.value as OptionKey)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  {(['A', 'B', 'C', 'D', 'E'] as OptionKey[]).map((k) => (
                    <option key={k} value={k}>Kunci: {k}</option>
                  ))}
                </select>
              )}
            </div>
            <textarea
              rows={2}
              required
              value={newPrompt}
              onChange={(e) => setNewPrompt(e.target.value)}
              placeholder="Tulis pokok soal dalam Bahasa Indonesia..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              value={newExp}
              onChange={(e) => setNewExp(e.target.value)}
              placeholder="Pembahasan lengkap..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-4 py-2 text-xs font-semibold text-white"
            >
              Tambahkan ke Bank Soal
            </button>
          </form>
        </div>
      )}

      {tab === 'categories' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <select
              value={subTargetCat}
              onChange={(e) => setSubTargetCat(e.target.value as ExamCategory)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="TWK">TWK</option>
              <option value="TIU">TIU</option>
              <option value="TKP">TKP</option>
            </select>
            <input
              type="text"
              value={newSubName}
              onChange={(e) => setNewSubName(e.target.value)}
              placeholder="Nama subkategori baru..."
              className="flex-1 min-w-[200px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => {
                if (!newSubName.trim()) return;
                onAddSubcategory(subTargetCat, newSubName.trim());
                setNewSubName('');
              }}
              className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-4 py-2 text-xs font-semibold text-white"
            >
              Tambah Subkategori
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {categories.map((c) => (
              <div key={c.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h3 className="font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-2">{c.id} — {c.name}</h3>
                <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {c.subcategories.map((s) => (
                    <li key={s}>· {s}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
          {reports.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">Belum ada laporan soal dari peserta.</p>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1 flex-1">
                  <p className="text-xs text-slate-500">
                    Soal <span className="font-mono font-semibold">{r.questionId}</span> · Pelapor: {r.userName} · Status:{' '}
                    <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{r.status}</span>
                    {r.studentNotified ? ' · Siswa dinotifikasi' : ''}
                  </p>
                  <p className="text-sm text-[#0F172A] dark:text-[#F8FAFC]">{r.reason}</p>
                  {r.editorNote && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 rounded-lg px-3 py-1.5 mt-1">
                      Catatan editor: {r.editorNote}
                    </p>
                  )}
                </div>
                {r.status !== 'resolved' && r.status !== 'rejected' && (
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onResolveReport(r.id, 'reviewed')}
                      className="rounded-lg border border-[#0F766E] text-[#0F766E] dark:border-[#2DD4BF] dark:text-[#2DD4BF] px-3 py-1.5 text-xs font-semibold"
                    >
                      Sedang Ditinjau
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveReport(r.id, 'resolved')}
                      className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Tandai Selesai
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveReport(r.id, 'rejected')}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 px-3 py-1.5 text-xs font-semibold"
                    >
                      Tutup
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
