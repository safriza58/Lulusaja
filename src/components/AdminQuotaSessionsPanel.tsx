import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Save, ShieldCheck, Users } from 'lucide-react';
import { authorizedFetch } from '../lib/apiClient';
import {
  getWibDateKey,
  type DailyQuotaUsageAdminRow,
  type QuotaSettingsConfig,
  type RecentExamSessionAdminRow,
} from '../lib/quota';

interface UserEntitlementRow {
  userId: string;
  userEmail: string;
  tier: 'FREE' | 'PREMIUM' | 'PRO_AI';
  status: 'active' | 'expired' | 'revoked';
  startsAt: string;
  expiresAt: string;
  sourceInvoiceId?: string;
  updatedAt: string;
}

interface QuotaUsageSummary {
  dateKey: string;
  dailyLimit: number;
  totalActors: number;
  exhaustedCount: number;
  totalServed: number;
  rows: DailyQuotaUsageAdminRow[];
}

export function AdminQuotaSessionsPanel({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const [subTab, setSubTab] = useState<'quota' | 'sessions' | 'subscriptions'>('quota');
  const [dateKey, setDateKey] = useState<string>(() => getWibDateKey());
  const [settings, setSettings] = useState<QuotaSettingsConfig>({
    dailyFreeQuestionLimit: 10,
    maxFreeSimQuestions: 10,
    resetTimezone: 'Asia/Jakarta',
    updatedAt: new Date().toISOString(),
    updatedBy: 'system',
  });
  const [usage, setUsage] = useState<QuotaUsageSummary | null>(null);
  const [sessions, setSessions] = useState<RecentExamSessionAdminRow[]>([]);
  const [entitlements, setEntitlements] = useState<UserEntitlementRow[]>([]);
  const [protectedOwner, setProtectedOwner] = useState('safrizalalal1998@gmail.com');

  const [subUserId, setSubUserId] = useState('');
  const [subEmail, setSubEmail] = useState('');
  const [subTier, setSubTier] = useState<'FREE' | 'PREMIUM' | 'PRO_AI'>('PREMIUM');
  const [subDays, setSubDays] = useState(30);

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const refreshAll = useCallback(async (targetDateKey: string) => {
    setLoading(true);
    try {
      const [cfgRes, usageRes, sessRes, subRes] = await Promise.all([
        authorizedFetch('/api/admin/quota-settings'),
        authorizedFetch(`/api/admin/quota-usage?dateKey=${encodeURIComponent(targetDateKey)}`),
        authorizedFetch('/api/admin/sessions'),
        authorizedFetch('/api/admin/subscriptions'),
      ]);
      if (cfgRes.ok) {
        const d = await cfgRes.json();
        if (d?.settings) setSettings(d.settings as QuotaSettingsConfig);
      }
      if (usageRes.ok) {
        const d = await usageRes.json();
        setUsage(d as QuotaUsageSummary);
      }
      if (sessRes.ok) {
        const d = await sessRes.json();
        setSessions(Array.isArray(d?.rows) ? (d.rows as RecentExamSessionAdminRow[]) : []);
      }
      if (subRes.ok) {
        const d = await subRes.json();
        setEntitlements(Array.isArray(d?.entitlements) ? (d.entitlements as UserEntitlementRow[]) : []);
        if (typeof d?.protectedOwnerEmail === 'string') setProtectedOwner(d.protectedOwnerEmail);
      }
    } catch {
      setNotice({ kind: 'err', text: 'Gagal memuat data kuota dan sesi dari server.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll(dateKey);
  }, [dateKey, refreshAll]);

  async function handleSaveQuotaSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setSaving(true);
    setNotice(null);
    try {
      const res = await authorizedFetch('/api/admin/quota-settings', {
        method: 'POST',
        body: JSON.stringify({
          dailyFreeQuestionLimit: Number(settings.dailyFreeQuestionLimit),
          maxFreeSimQuestions: Number(settings.maxFreeSimQuestions),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ kind: 'err', text: data?.error || 'Gagal menyimpan batas kuota harian.' });
        return;
      }
      if (data?.settings) setSettings(data.settings as QuotaSettingsConfig);
      setNotice({
        kind: 'ok',
        text: `Batas kuota harian diperbarui ke ${data.settings.dailyFreeQuestionLimit} soal/hari (maks simulasi gratis: ${data.settings.maxFreeSimQuestions}).`,
      });
      await refreshAll(dateKey);
    } catch {
      setNotice({ kind: 'err', text: 'Koneksi bermasalah saat menyimpan pengaturan kuota.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleActivateSubscription(e: React.FormEvent) {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setSaving(true);
    setNotice(null);
    try {
      const res = await authorizedFetch('/api/admin/subscriptions', {
        method: 'POST',
        body: JSON.stringify({
          userId: subUserId.trim(),
          userEmail: subEmail.trim().toLowerCase(),
          tier: subTier,
          durationDays: subTier === 'FREE' ? 0 : Number(subDays),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ kind: 'err', text: data?.error || 'Gagal memperbarui status langganan pengguna.' });
        return;
      }
      setNotice({
        kind: 'ok',
        text: `Langganan ${subEmail.trim()} diperbarui ke ${subTier}.`,
      });
      setSubUserId('');
      setSubEmail('');
      await refreshAll(dateKey);
    } catch {
      setNotice({ kind: 'err', text: 'Koneksi bermasalah saat memperbarui langganan.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#191B30] dark:text-white">
            Kuota Gratis, Sesi Ujian & Langganan Pengguna
          </h2>
          <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">
            Kontrol batas soal harian (reset 00.00 WIB), pantau sesi aktif, dan kelola status langganan terverifikasi.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1">
            {([
              { id: 'quota', label: 'Kuota Harian' },
              { id: 'sessions', label: `Sesi (${sessions.length})` },
              { id: 'subscriptions', label: `Pengguna (${entitlements.length})` },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                  subTab === t.id
                    ? 'bg-white dark:bg-slate-900 text-[#191B30] dark:text-white'
                    : 'text-[#606176] dark:text-[#B5B5CA]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void refreshAll(dateKey)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] px-3 py-1.5 text-xs font-semibold text-[#191B30] dark:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            notice.kind === 'ok'
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
              : 'border-red-200 dark:border-red-800 bg-red-50/80 dark:bg-red-950/30 text-red-800 dark:text-red-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      {subTab === 'quota' && (
        <div className="space-y-5">
          <form
            onSubmit={handleSaveQuotaSettings}
            className="rounded-[16px] border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-6 space-y-4"
          >
            <div>
              <h3 className="text-sm font-bold text-[#191B30] dark:text-white">
                Pengaturan Batas Kuota Gratis Harian
              </h3>
              <p className="text-xs text-[#606176] dark:text-[#B5B5CA] mt-0.5">
                Perubahan langsung disinkronkan ke server dan kartu paket Gratis di halaman utama. Reset otomatis pukul 00.00 WIB.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="adm-daily-limit" className="block text-xs font-semibold text-[#191B30] dark:text-white mb-1">
                  Maks Soal Gratis / Hari
                </label>
                <input
                  id="adm-daily-limit"
                  type="number"
                  min={1}
                  max={200}
                  value={settings.dailyFreeQuestionLimit}
                  onChange={(e) =>
                    setSettings((p) => ({ ...p, dailyFreeQuestionLimit: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#10101A] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="adm-sim-cap" className="block text-xs font-semibold text-[#191B30] dark:text-white mb-1">
                  Maks Soal Simulasi Gratis
                </label>
                <input
                  id="adm-sim-cap"
                  type="number"
                  min={1}
                  max={200}
                  value={settings.maxFreeSimQuestions}
                  onChange={(e) =>
                    setSettings((p) => ({ ...p, maxFreeSimQuestions: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#10101A] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="adm-usage-date" className="block text-xs font-semibold text-[#191B30] dark:text-white mb-1">
                  Filter Tanggal Laporan (WIB)
                </label>
                <input
                  id="adm-usage-date"
                  type="date"
                  value={dateKey}
                  onChange={(e) => setDateKey(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#10101A] px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={!isSuperAdmin || saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#5145B8] hover:bg-[#4338A0] disabled:opacity-50 px-5 py-2 text-xs font-semibold text-white"
            >
              <Save className="h-4 w-4" />
              {!isSuperAdmin ? 'Khusus Super Admin' : saving ? 'Menyimpan...' : 'Simpan Batas Kuota'}
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-[16px] border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-5">
              <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">Pengguna Gratis Aktif ({dateKey})</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#191B30] dark:text-white mt-1">
                {usage?.totalActors ?? 0}
              </p>
            </div>
            <div className="rounded-[16px] border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-5">
              <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">Total Soal Unik Digunakan</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#5145B8] dark:text-[#A99CFF] mt-1">
                {usage?.totalServed ?? 0}
              </p>
            </div>
            <div className="rounded-[16px] border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-5">
              <p className="text-xs text-[#606176] dark:text-[#B5B5CA]">Mencapai Batas Harian</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#B45309] dark:text-[#FBBF24] mt-1">
                {usage?.exhaustedCount ?? 0}
              </p>
            </div>
          </div>

          <div className="rounded-[16px] border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E5EE] dark:border-[#303044]">
              <h3 className="text-sm font-bold text-[#191B30] dark:text-white">
                Penggunaan Kuota Harian ({dateKey})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F8FB] dark:bg-[#10101A]/60 text-[#606176] dark:text-[#B5B5CA]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Akun / Tamu</th>
                    <th className="px-5 py-3 font-semibold">Tipe</th>
                    <th className="px-5 py-3 font-semibold">Terpakai</th>
                    <th className="px-5 py-3 font-semibold">Pembaruan Terakhir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5EE] dark:divide-[#303044]">
                  {!usage || usage.rows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-[#606176] dark:text-[#B5B5CA]">
                        Belum ada catatan pemakaian kuota gratis pada tanggal {dateKey}.
                      </td>
                    </tr>
                  ) : (
                    usage.rows.map((r) => (
                      <tr key={`${r.actorKeyHash}-${r.dateKey}`}>
                        <td className="px-5 py-3 font-medium text-[#191B30] dark:text-white">
                          {r.userEmail || `Tamu (${r.actorKeyHash.slice(0, 10)})`}
                        </td>
                        <td className="px-5 py-3 text-[#606176] dark:text-[#B5B5CA]">
                          {r.actorType === 'user' ? 'Terdaftar' : 'Tamu'}
                        </td>
                        <td className="px-5 py-3 tabular-nums">
                          <span
                            className={`font-semibold ${
                              r.usedCount >= r.limit
                                ? 'text-[#B45309] dark:text-[#FBBF24]'
                                : 'text-[#191B30] dark:text-white'
                            }`}
                          >
                            {r.usedCount} / {r.limit}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-[#606176] dark:text-[#B5B5CA] tabular-nums">
                          {new Date(r.updatedAt).toLocaleString('id-ID')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'sessions' && (
        <div className="rounded-[16px] border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E5EE] dark:border-[#303044]">
            <h3 className="text-sm font-bold text-[#191B30] dark:text-white">
              Sesi Ujian & Latihan Terbaru
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8F8FB] dark:bg-[#10101A]/60 text-[#606176] dark:text-[#B5B5CA]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Judul / Paket</th>
                  <th className="px-5 py-3 font-semibold">Jenis</th>
                  <th className="px-5 py-3 font-semibold">Peserta</th>
                  <th className="px-5 py-3 font-semibold">Progres</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Diperbarui</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EE] dark:divide-[#303044]">
                {sessions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-[#606176] dark:text-[#B5B5CA]">
                      Belum ada sesi ujian atau latihan yang tercatat di server.
                    </td>
                  </tr>
                ) : (
                  sessions.map((s) => (
                    <tr key={s.sessionId}>
                      <td className="px-5 py-3 font-medium text-[#191B30] dark:text-white">
                        {s.packageTitle}
                      </td>
                      <td className="px-5 py-3 uppercase text-[#606176] dark:text-[#B5B5CA]">
                        {s.sessionKind}
                      </td>
                      <td className="px-5 py-3 text-[#606176] dark:text-[#B5B5CA] font-mono">
                        {s.actorLabel}
                      </td>
                      <td className="px-5 py-3 tabular-nums text-[#191B30] dark:text-white">
                        {s.answeredCount} / {s.totalQuestions}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            s.status === 'active'
                              ? 'bg-[#EEEBFF] text-[#5145B8] dark:bg-[#5145B8]/25 dark:text-[#A99CFF]'
                              : s.status === 'submitted'
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                          }`}
                        >
                          {s.status === 'active'
                            ? 'Aktif'
                            : s.status === 'submitted'
                              ? 'Selesai'
                              : 'Kedaluwarsa'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-[#606176] dark:text-[#B5B5CA] tabular-nums">
                        {new Date(s.updatedAt).toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'subscriptions' && (
        <div className="space-y-5">
          <div className="rounded-[16px] border border-[#5145B8]/30 bg-[#EEEBFF]/60 dark:bg-[#5145B8]/12 p-4 flex items-start gap-3 text-xs text-[#191B30] dark:text-[#E5E5EE]">
            <ShieldCheck className="h-4.5 w-4.5 text-[#5145B8] dark:text-[#A99CFF] shrink-0 mt-0.5" />
            <p>
              Akun Owner Lifetime (<strong>{protectedOwner}</strong>) dilindungi permanen di server dan tidak dapat diturunkan atau dihapus melalui panel ini.
            </p>
          </div>

          <form
            onSubmit={handleActivateSubscription}
            className="rounded-[16px] border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#5145B8] dark:text-[#A99CFF]" />
              <h3 className="text-sm font-bold text-[#191B30] dark:text-white">
                Aktivasi / Ubah Status Langganan Pengguna Terverifikasi
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                placeholder="Firebase UID pengguna"
                value={subUserId}
                onChange={(e) => setSubUserId(e.target.value)}
                className="rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#10101A] px-3 py-2 text-xs"
              />
              <input
                type="email"
                required
                placeholder="Email pengguna"
                value={subEmail}
                onChange={(e) => setSubEmail(e.target.value)}
                className="rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#10101A] px-3 py-2 text-xs"
              />
              <select
                value={subTier}
                onChange={(e) => setSubTier(e.target.value as 'FREE' | 'PREMIUM' | 'PRO_AI')}
                className="rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#10101A] px-3 py-2 text-xs"
              >
                <option value="PREMIUM">PREMIUM</option>
                <option value="PRO_AI">PRO AI</option>
                <option value="FREE">FREE (Nonaktifkan)</option>
              </select>
              <input
                type="number"
                min={0}
                max={3650}
                disabled={subTier === 'FREE'}
                value={subTier === 'FREE' ? 0 : subDays}
                onChange={(e) => setSubDays(Number(e.target.value))}
                placeholder="Durasi (hari)"
                className="rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#10101A] px-3 py-2 text-xs tabular-nums disabled:opacity-50"
              />
            </div>
            <button
              type="submit"
              disabled={!isSuperAdmin || saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#5145B8] hover:bg-[#4338A0] disabled:opacity-50 px-5 py-2 text-xs font-semibold text-white"
            >
              <Save className="h-4 w-4" />
              {!isSuperAdmin ? 'Khusus Super Admin' : saving ? 'Menyimpan...' : 'Terapkan Status Langganan'}
            </button>
          </form>

          <div className="rounded-[16px] border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F8FB] dark:bg-[#10101A]/60 text-[#606176] dark:text-[#B5B5CA]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Email</th>
                    <th className="px-5 py-3 font-semibold">UID</th>
                    <th className="px-5 py-3 font-semibold">Paket</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Berakhir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5EE] dark:divide-[#303044]">
                  {entitlements.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-[#606176] dark:text-[#B5B5CA]">
                        Belum ada langganan pengguna aktif yang tersimpan.
                      </td>
                    </tr>
                  ) : (
                    entitlements.map((e) => (
                      <tr key={e.userId}>
                        <td className="px-5 py-3 font-medium text-[#191B30] dark:text-white">
                          {e.userEmail}
                        </td>
                        <td className="px-5 py-3 font-mono text-[#606176] dark:text-[#B5B5CA]">
                          {e.userId.slice(0, 14)}
                        </td>
                        <td className="px-5 py-3 font-semibold text-[#5145B8] dark:text-[#A99CFF]">
                          {e.tier}
                        </td>
                        <td className="px-5 py-3">{e.status}</td>
                        <td className="px-5 py-3 tabular-nums text-[#606176] dark:text-[#B5B5CA]">
                          {new Date(e.expiresAt).toLocaleDateString('id-ID')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
