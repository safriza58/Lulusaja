import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  Lock,
  Save,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { PreviewPlanMode, ResolvedEntitlement } from '../lib/entitlements';
import { authorizedFetch } from '../lib/apiClient';

interface AiConfig {
  ownerModel: 'gemini-helium' | 'gemini-2.5-flash';
  ownerDailyLimit: number;
  globalDailyBudgetUsd: number;
  maxOutputTokens: number;
  maxConcurrentRequests: number;
  cachingEnabled: boolean;
  emergencyDisabled: boolean;
  updatedBy: string;
  updatedAt: string;
}

interface AiUsage {
  dateKey: string;
  totalCalls: number;
  cacheHits: number;
  dedupHits: number;
  estimatedInputTokens: number;
  estimatedOutputTokens: number;
  estimatedCostUsd: number;
  activeConcurrentRequests: number;
  cachedEntries: number;
}

interface OwnerControlsPanelProps {
  entitlement: ResolvedEntitlement;
  ownerEmail: string;
  previewMode: PreviewPlanMode;
  onChangePreviewMode: (mode: PreviewPlanMode) => void;
  onOpenStudentMode: () => void;
}

export function OwnerProfileCard({
  entitlement,
  ownerEmail,
}: {
  entitlement: ResolvedEntitlement;
  ownerEmail: string;
}) {
  const rows = [
    { label: 'Role', value: entitlement.display.roleLabel },
    { label: 'Account Type', value: entitlement.display.accountTypeLabel },
    { label: 'Membership', value: entitlement.display.membershipLabel },
    { label: 'Subscription Status', value: entitlement.display.statusLabel },
    { label: 'Subscription Fee', value: entitlement.display.feeLabel },
    { label: 'Feature Access', value: entitlement.display.featureAccessLabel },
    { label: 'Email Terverifikasi', value: ownerEmail || 'safrizalalal1998@gmail.com' },
  ];

  return (
    <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/25 p-5">
      <div className="flex items-center gap-2.5 mb-4">
        <ShieldCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
        <div>
          <h3 className="text-sm font-bold text-navy-900 dark:text-white">
            Profil Pemilik Platform
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Hak akses permanen independen dari sistem pembayaran (tanpa transaksi fiktif).
          </p>
        </div>
      </div>
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        {rows.map((r) => (
          <div
            key={r.label}
            className="rounded-xl border border-white/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/80 p-3"
          >
            <dt className="text-slate-500 dark:text-slate-400">{r.label}</dt>
            <dd className="font-bold text-navy-900 dark:text-white mt-0.5 break-all">
              {r.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function OwnerControlsPanel({
  entitlement,
  ownerEmail,
  previewMode,
  onChangePreviewMode,
  onOpenStudentMode,
}: OwnerControlsPanelProps) {
  const [config, setConfig] = useState<AiConfig>({
    ownerModel: 'gemini-helium',
    ownerDailyLimit: 200,
    globalDailyBudgetUsd: 5,
    maxOutputTokens: 1024,
    maxConcurrentRequests: 4,
    cachingEnabled: true,
    emergencyDisabled: false,
    updatedBy: 'Sistem',
    updatedAt: '',
  });
  const [usage, setUsage] = useState<AiUsage | null>(null);
  const [costNotice, setCostNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    authorizedFetch('/api/owner/ai-controls')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.config) setConfig(data.config);
        if (data?.usage) setUsage(data.usage);
        if (data?.costNotice) setCostNotice(data.costNotice);
      })
      .catch(() => {});
  }, []);

  async function handleSaveAiControls(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    try {
      const res = await authorizedFetch('/api/owner/ai-controls', {
        method: 'POST',
        body: JSON.stringify({
          ownerModel: config.ownerModel,
          ownerDailyLimit: Number(config.ownerDailyLimit),
          globalDailyBudgetUsd: Number(config.globalDailyBudgetUsd),
          maxOutputTokens: Number(config.maxOutputTokens),
          maxConcurrentRequests: Number(config.maxConcurrentRequests),
          cachingEnabled: Boolean(config.cachingEnabled),
          emergencyDisabled: Boolean(config.emergencyDisabled),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan kontrol AI.');
      if (data.config) setConfig(data.config);
      setFeedback('Kontrol biaya AI & perlindungan infrastruktur disimpan.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal memperbarui kontrol AI.');
    } finally {
      setSaving(false);
    }
  }

  const previewOptions: { id: PreviewPlanMode; label: string; desc: string }[] = [
    { id: 'NONE', label: 'Akses Penuh Owner', desc: 'Semua fitur aktif permanen tanpa paywall.' },
    { id: 'FREE', label: 'Pratinjau Gratis', desc: 'Uji tampilan dan batasan pengguna Free.' },
    { id: 'PREMIUM', label: 'Pratinjau Premium', desc: 'Uji pengalaman paket Premium.' },
    { id: 'PRO_AI', label: 'Pratinjau Pro AI', desc: 'Uji pengalaman paket Pro AI.' },
  ];

  return (
    <div className="space-y-6">
      <OwnerProfileCard entitlement={entitlement} ownerEmail={ownerEmail} />

      {/* Pratinjau Paket Pengguna */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Eye className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-navy-900 dark:text-white">
                Pratinjau Paket Pengguna
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Uji paywall dan batasan fitur tanpa membeli langganan. Peran asli SUPER_ADMIN tidak berubah.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenStudentMode}
            className="rounded-lg bg-blue-700 hover:bg-blue-800 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap"
          >
            Buka Mode Peserta
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {previewOptions.map((opt) => {
            const active = previewMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangePreviewMode(opt.id)}
                className={`text-left rounded-xl border p-3.5 transition-colors ${
                  active
                    ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/40 dark:border-blue-500'
                    : 'border-slate-200 dark:border-slate-700 hover:border-blue-300'
                }`}
              >
                <p className="text-xs font-bold text-navy-900 dark:text-white">{opt.label}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* AI Cost Protection & Usage */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-start gap-2.5">
          <Sparkles className="h-5 w-5 text-indigo-700 dark:text-indigo-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-navy-900 dark:text-white">
              Kontrol Biaya AI & Pengamanan Infrastruktur
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {costNotice ||
                'Akses aplikasi gratis untuk owner, namun pemanggilan API Gemini tetap menggunakan kuota infrastruktur nyata.'}
            </p>
          </div>
        </div>

        {usage && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
              <p className="text-slate-500 dark:text-slate-400">Panggilan Gemini Hari Ini</p>
              <p className="text-lg font-bold tabular-nums text-navy-900 dark:text-white mt-0.5">
                {usage.totalCalls}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
              <p className="text-slate-500 dark:text-slate-400">Cache / Dedup Hits</p>
              <p className="text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                {usage.cacheHits} / {usage.dedupHits}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
              <p className="text-slate-500 dark:text-slate-400">Est. Token (In/Out)</p>
              <p className="text-lg font-bold tabular-nums text-navy-900 dark:text-white mt-0.5">
                {usage.estimatedInputTokens} / {usage.estimatedOutputTokens}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
              <p className="text-slate-500 dark:text-slate-400">Est. Biaya Hari Ini</p>
              <p className="text-lg font-bold tabular-nums text-navy-900 dark:text-white mt-0.5">
                ${usage.estimatedCostUsd.toFixed(4)}
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSaveAiControls} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="block">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Model Routing</span>
              <select
                value={config.ownerModel}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    ownerModel: e.target.value as AiConfig['ownerModel'],
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
              >
                <option value="gemini-helium">gemini-helium</option>
                <option value="gemini-2.5-flash">gemini-2.5-flash</option>
              </select>
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Limit Owner / Hari</span>
              <input
                type="number"
                min={1}
                max={2000}
                value={config.ownerDailyLimit}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, ownerDailyLimit: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-mono"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Budget Global / Hari (USD)</span>
              <input
                type="number"
                step="0.5"
                min={0.1}
                max={500}
                value={config.globalDailyBudgetUsd}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, globalDailyBudgetUsd: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-mono"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Maks Output Token</span>
              <input
                type="number"
                min={128}
                max={4096}
                value={config.maxOutputTokens}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, maxOutputTokens: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-mono"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.cachingEnabled}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, cachingEnabled: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300"
              />
              <span>Aktifkan Caching & Deduplikasi Respons</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer text-red-700 dark:text-red-400 font-semibold">
              <input
                type="checkbox"
                checked={config.emergencyDisabled}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, emergencyDisabled: e.target.checked }))
                }
                className="h-4 w-4 rounded border-red-300"
              />
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Matikan AI Darurat</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-navy-900 hover:bg-blue-900 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Menyimpan...' : 'Simpan Kontrol AI'}
            </button>
            {feedback && (
              <span className="text-xs text-slate-600 dark:text-slate-300">{feedback}</span>
            )}
          </div>
        </form>
      </section>

      {/* Owner Account Protection Summary */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-start gap-3">
        <Lock className="h-5 w-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
          <p className="font-bold text-navy-900 dark:text-white">
            Perlindungan Permanen Akun Pemilik
          </p>
          <p>
            Admin biasa tidak dapat menghapus akun pemilik utama, menurunkan peran, mengubah entitlement
            <strong className="mx-1">OWNER_LIFETIME</strong>, mencabut akses, atau mengangkat diri menjadi SUPER_ADMIN.
            Ujian simulasi yang dijalankan owner secara otomatis dikecualikan dari papan peringkat publik.
          </p>
        </div>
      </section>
    </div>
  );
}
