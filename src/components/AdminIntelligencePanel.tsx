import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Edit3,
  Plus,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import { INTELLIGENCE_DOMAINS, getDomainLabel } from '../lib/intelligenceEngine';
import type {
  IntelligenceAdminOverview,
  IntelligenceDifficulty,
  IntelligenceDomainId,
  IntelligenceQuestion,
} from '../lib/intelligenceTypes';

async function adminHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth?.currentUser) {
    const token = await auth.currentUser.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

interface EditorState {
  id?: string;
  domain: IntelligenceDomainId;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctKey: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  provisionalDifficulty: IntelligenceDifficulty;
  active: boolean;
}

const EMPTY_EDITOR: EditorState = {
  domain: 'logical',
  question: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctKey: 'A',
  explanation: '',
  provisionalDifficulty: 'Menengah',
  active: true,
};

export function AdminIntelligencePanel() {
  const [overview, setOverview] = useState<IntelligenceAdminOverview | null>(null);
  const [questions, setQuestions] = useState<IntelligenceQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [domainFilter, setDomainFilter] = useState<'all' | IntelligenceDomainId>('all');
  const [diffFilter, setDiffFilter] = useState<'all' | IntelligenceDifficulty>('all');
  const [subTab, setSubTab] = useState<'overview' | 'bank' | 'stats'>('overview');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editor, setEditor] = useState<EditorState>(EMPTY_EDITOR);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const headers = await adminHeaders();
      const [ovRes, qRes] = await Promise.all([
        fetch('/api/intelligence/admin/overview', { headers }),
        fetch('/api/intelligence/admin/questions', { headers }),
      ]);
      if (!ovRes.ok || !qRes.ok) {
        setErrorMsg('Akses ditolak atau gagal memuat data Intelligence Test admin.');
        setLoading(false);
        return;
      }
      const ovJson = await ovRes.json();
      const qJson = await qRes.json();
      setOverview(ovJson.overview);
      setQuestions(qJson.questions || []);
    } catch {
      setErrorMsg('Gagal terhubung ke server admin Intelligence Test.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredQuestions = useMemo(
    () =>
      questions.filter((q) => {
        if (domainFilter !== 'all' && q.domain !== domainFilter) return false;
        if (diffFilter !== 'all' && q.provisionalDifficulty !== diffFilter) return false;
        return true;
      }),
    [questions, domainFilter, diffFilter]
  );

  function openEdit(q: IntelligenceQuestion) {
    const findText = (k: 'A' | 'B' | 'C' | 'D') =>
      q.options.find((o) => o.key === k)?.text || '';
    const correctOpt = q.options.find((o) => o.optionId === q.correctOptionId);
    setEditor({
      id: q.id,
      domain: q.domain,
      question: q.question,
      optionA: findText('A'),
      optionB: findText('B'),
      optionC: findText('C'),
      optionD: findText('D'),
      correctKey: correctOpt?.key || 'A',
      explanation: q.explanation,
      provisionalDifficulty: q.provisionalDifficulty,
      active: q.active,
    });
    setEditorOpen(true);
  }

  async function handleSaveEditor() {
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const headers = await adminHeaders();
      const payload = {
        domain: editor.domain,
        question: editor.question,
        options: [
          { key: 'A', text: editor.optionA },
          { key: 'B', text: editor.optionB },
          { key: 'C', text: editor.optionC },
          { key: 'D', text: editor.optionD },
        ],
        correctKey: editor.correctKey,
        explanation: editor.explanation,
        provisionalDifficulty: editor.provisionalDifficulty,
        active: editor.active,
      };
      const res = await fetch(
        editor.id
          ? `/api/intelligence/admin/questions/${editor.id}`
          : '/api/intelligence/admin/questions',
        {
          method: editor.id ? 'PATCH' : 'POST',
          headers,
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal menyimpan soal.');
        setSaving(false);
        return;
      }
      setEditorOpen(false);
      setStatusMsg(
        editor.id
          ? `Soal ${editor.id} diperbarui ke versi v${data.question?.version}.`
          : `Soal baru ${data.question?.id} berhasil ditambahkan.`
      );
      await loadAll();
    } catch {
      setErrorMsg('Gagal menghubungi server.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(q: IntelligenceQuestion) {
    try {
      const headers = await adminHeaders();
      const res = await fetch(`/api/intelligence/admin/questions/${q.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ active: !q.active }),
      });
      if (res.ok) {
        setStatusMsg(`Status soal ${q.id} diubah menjadi ${!q.active ? 'Aktif' : 'Nonaktif'}.`);
        loadAll();
      }
    } catch {
      setErrorMsg('Gagal memperbarui status aktif soal.');
    }
  }

  async function handleArchive(q: IntelligenceQuestion) {
    try {
      const headers = await adminHeaders();
      const res = await fetch(`/api/intelligence/admin/questions/${q.id}`, {
        method: 'DELETE',
        headers,
      });
      if (res.ok) {
        setStatusMsg(`Soal ${q.id} diarsipkan dengan aman (riwayat lama tetap utuh).`);
        loadAll();
      }
    } catch {
      setErrorMsg('Gagal mengarsipkan soal.');
    }
  }

  if (loading && !overview) {
    return (
      <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-8 text-center text-sm text-[#606176]">
        Memuat data manajemen Intelligence Test...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#191B30] dark:text-white">
            Manajemen LulusAja Intelligence Test
          </h2>
          <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">
            Pantau bank soal 80 butir (target pengembangan 400 butir), performa per domain, dan status kalibrasi psikometrik.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EE] dark:border-[#303044] px-3 py-1.5 text-xs font-semibold text-[#191B30] dark:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Muat Ulang
          </button>
          <button
            type="button"
            onClick={() => {
              setEditor(EMPTY_EDITOR);
              setEditorOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Soal
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800">
          {statusMsg}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E5EE] dark:border-[#303044] pb-2">
        {(
          [
            ['overview', 'Ringkasan & Validasi'],
            ['bank', `Bank Soal (${questions.length})`],
            ['stats', 'Statistik Butir'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              subTab === id
                ? 'bg-[#191B30] text-white dark:bg-[#0F766E]'
                : 'text-[#606176] hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'overview' && overview && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-4">
              <p className="text-xs text-[#606176]">Soal Aktif / Target</p>
              <p className="text-2xl font-bold tabular-nums text-[#191B30] dark:text-white mt-1">
                {overview.activeQuestions}{' '}
                <span className="text-xs font-normal text-[#606176]">/ {overview.targetBankSize}</span>
              </p>
              <p className="text-[11px] text-[#606176] mt-1">
                {overview.draftQuestions} draf · {overview.archivedQuestions} arsip
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-4">
              <p className="text-xs text-[#606176]">Total Peserta</p>
              <p className="text-2xl font-bold tabular-nums text-[#191B30] dark:text-white mt-1">
                {overview.totalParticipants}
              </p>
              <p className="text-[11px] text-[#606176] mt-1">
                {overview.inProgressAttempts} sesi aktif
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-4">
              <p className="text-xs text-[#606176]">Tes Selesai</p>
              <p className="text-2xl font-bold tabular-nums text-[#191B30] dark:text-white mt-1">
                {overview.completedAttempts}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-4">
              <p className="text-xs text-[#606176]">Rata-rata Skor Mentah</p>
              <p className="text-2xl font-bold tabular-nums text-[#0F766E] dark:text-[#2DD4BF] mt-1">
                {overview.averageRawScore !== null ? overview.averageRawScore : '—'}
              </p>
              <p className="text-[11px] text-[#606176] mt-1">
                {overview.averageAccuracyPercent !== null
                  ? `Akurasi ${overview.averageAccuracyPercent}%`
                  : 'Belum ada hasil'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#191B30] dark:text-white">
                Statistik per Domain
              </h3>
              <div className="divide-y divide-[#E5E5EE] dark:divide-slate-800 text-xs">
                {overview.domainStats.map((d) => (
                  <div key={d.domain} className="py-2.5 flex items-center justify-between gap-2">
                    <span className="font-medium text-[#191B30] dark:text-white">{d.name}</span>
                    <span className="tabular-nums text-[#606176]">
                      {d.activeQuestions} aktif ·{' '}
                      {d.accuracyPercent !== null ? `${d.accuracyPercent}% (${d.totalResponses} jwb)` : 'Belum ada data'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#191B30] dark:text-white">
                Distribusi Kesulitan Sementara
              </h3>
              <div className="space-y-3 text-xs">
                {overview.difficultyStats.map((ds) => (
                  <div key={ds.difficulty}>
                    <div className="flex justify-between mb-1">
                      <span className="font-medium text-[#191B30] dark:text-white">
                        {ds.difficulty}
                      </span>
                      <span className="tabular-nums text-[#606176]">
                        {ds.count} / {ds.targetCount} target blueprint
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-[#0F766E] rounded-full"
                        style={{
                          width: `${Math.min(100, Math.round((ds.count / Math.max(1, ds.targetCount)) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-5 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300">
              <ShieldCheck className="h-4 w-4" />
              <span>Status Kalibrasi & Validasi Psikometrik</span>
            </div>
            <p className="text-amber-950/90 dark:text-amber-100">
              <strong>Kalibrasi IRT 2PL:</strong> {overview.calibrationStatus}
            </p>
            <p className="text-amber-950/90 dark:text-amber-100">
              <strong>Validasi Instrumen:</strong> {overview.validationStatus}
            </p>
            <p className="text-amber-950/90 dark:text-amber-100">
              <strong>Konversi IQ (100 + 15Z):</strong>{' '}
              {overview.iqConversionEnabled ? 'Aktif' : 'Dinonaktifkan (menunggu 6 gerbang validasi)'}
            </p>
          </div>
        </div>
      )}

      {subTab === 'bank' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value as 'all' | IntelligenceDomainId)}
              className="rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] px-3 py-1.5 text-xs"
            >
              <option value="all">Semua Domain</option>
              {INTELLIGENCE_DOMAINS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <select
              value={diffFilter}
              onChange={(e) => setDiffFilter(e.target.value as 'all' | IntelligenceDifficulty)}
              className="rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] px-3 py-1.5 text-xs"
            >
              <option value="all">Semua Kesulitan</option>
              <option value="Mudah">Mudah</option>
              <option value="Menengah">Menengah</option>
              <option value="Sulit">Sulit</option>
            </select>
            <span className="text-xs text-[#606176] tabular-nums ml-auto">
              Menampilkan {filteredQuestions.length} soal
            </span>
          </div>

          <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E5EE] dark:border-[#303044] text-[#606176]">
                  <th className="p-3 font-medium">ID</th>
                  <th className="p-3 font-medium">Domain</th>
                  <th className="p-3 font-medium">Pertanyaan</th>
                  <th className="p-3 font-medium">Kesulitan</th>
                  <th className="p-3 font-medium">Versi</th>
                  <th className="p-3 font-medium">Status</th>
                  <th className="p-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EE] dark:divide-slate-800">
                {filteredQuestions.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="p-3 font-mono font-semibold text-[#191B30] dark:text-white whitespace-nowrap">
                      {q.id}
                    </td>
                    <td className="p-3 text-[#606176] whitespace-nowrap">
                      {getDomainLabel(q.domain)}
                    </td>
                    <td className="p-3 max-w-xs truncate text-[#191B30] dark:text-slate-200">
                      {q.question}
                    </td>
                    <td className="p-3 whitespace-nowrap">{q.provisionalDifficulty}</td>
                    <td className="p-3 tabular-nums whitespace-nowrap">v{q.version}</td>
                    <td className="p-3 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          q.validationStatus === 'archived'
                            ? 'text-[#606176]'
                            : q.active
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700'
                        }`}
                      >
                        {q.validationStatus === 'archived'
                          ? 'Arsip'
                          : q.active
                            ? 'Aktif'
                            : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(q)}
                        className="inline-flex items-center p-1.5 rounded border border-[#E5E5EE] dark:border-[#303044] hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Edit soal"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(q)}
                        className="inline-flex items-center p-1.5 rounded border border-[#E5E5EE] dark:border-[#303044] hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Aktif/nonaktifkan"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleArchive(q)}
                        className="inline-flex items-center p-1.5 rounded border border-[#E5E5EE] dark:border-[#303044] text-red-600 hover:bg-red-50"
                        title="Arsipkan soal"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'stats' && overview && (
        <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E5EE] dark:border-[#303044] text-[#606176]">
                <th className="p-3 font-medium">ID Soal</th>
                <th className="p-3 font-medium">Domain</th>
                <th className="p-3 font-medium">Dijawab</th>
                <th className="p-3 font-medium">Benar / Salah</th>
                <th className="p-3 font-medium">p-value</th>
                <th className="p-3 font-medium">IRT a / b</th>
                <th className="p-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5EE] dark:divide-slate-800">
              {overview.itemStats.map((s) => (
                <tr key={s.questionId}>
                  <td className="p-3 font-mono font-semibold text-[#191B30] dark:text-white">
                    {s.questionId}
                  </td>
                  <td className="p-3 text-[#606176]">{getDomainLabel(s.domain)}</td>
                  <td className="p-3 tabular-nums">{s.attempts}</td>
                  <td className="p-3 tabular-nums">
                    {s.correct} / {s.incorrect}
                  </td>
                  <td className="p-3 tabular-nums">
                    {s.pValue !== null ? s.pValue.toFixed(2) : '—'}
                  </td>
                  <td className="p-3 tabular-nums text-[#606176]">
                    {s.discriminationA !== null && s.difficultyB !== null
                      ? `${s.discriminationA.toFixed(2)} / ${s.difficultyB.toFixed(2)}`
                      : 'Belum dikalibrasi'}
                  </td>
                  <td className="p-3">{s.validationStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#191B30]/60 p-4">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#191B30] dark:text-white">
                {editor.id ? `Edit Soal ${editor.id}` : 'Tambah Soal Intelligence Test'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold">Domain</span>
                <select
                  value={editor.domain}
                  onChange={(e) => setEditor({ ...editor, domain: e.target.value as IntelligenceDomainId })}
                  className="w-full rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-slate-800 px-3 py-2"
                >
                  {INTELLIGENCE_DOMAINS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Kesulitan Sementara</span>
                <select
                  value={editor.provisionalDifficulty}
                  onChange={(e) =>
                    setEditor({
                      ...editor,
                      provisionalDifficulty: e.target.value as IntelligenceDifficulty,
                    })
                  }
                  className="w-full rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-slate-800 px-3 py-2"
                >
                  <option value="Mudah">Mudah</option>
                  <option value="Menengah">Menengah</option>
                  <option value="Sulit">Sulit</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Pertanyaan</span>
              <textarea
                rows={3}
                value={editor.question}
                onChange={(e) => setEditor({ ...editor, question: e.target.value })}
                className="w-full rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-slate-800 px-3 py-2"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {(['A', 'B', 'C', 'D'] as const).map((k) => {
                const field = `option${k}` as 'optionA' | 'optionB' | 'optionC' | 'optionD';
                return (
                  <label key={k} className="space-y-1">
                    <span className="font-semibold">Pilihan {k}</span>
                    <input
                      value={editor[field]}
                      onChange={(e) => setEditor({ ...editor, [field]: e.target.value })}
                      className="w-full rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-slate-800 px-3 py-2"
                    />
                  </label>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold">Kunci Jawaban</span>
                <select
                  value={editor.correctKey}
                  onChange={(e) =>
                    setEditor({ ...editor, correctKey: e.target.value as 'A' | 'B' | 'C' | 'D' })
                  }
                  className="w-full rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-slate-800 px-3 py-2"
                >
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </select>
              </label>
              <label className="flex items-center gap-2 pt-5">
                <input
                  type="checkbox"
                  checked={editor.active}
                  onChange={(e) => setEditor({ ...editor, active: e.target.checked })}
                />
                <span>Aktif dalam tes</span>
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Pembahasan</span>
              <textarea
                rows={2}
                value={editor.explanation}
                onChange={(e) => setEditor({ ...editor, explanation: e.target.value })}
                className="w-full rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-slate-800 px-3 py-2"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-lg border border-[#E5E5EE] dark:border-[#303044] px-4 py-2 text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveEditor}
                className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white"
              >
                {saving ? 'Menyimpan...' : 'Simpan Soal'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
