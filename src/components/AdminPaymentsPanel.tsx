import { useEffect, useState } from 'react';
import { Download, Plus, Save, Trash2, Upload } from 'lucide-react';
import { authorizedFetch } from '../lib/apiClient';
import {
  createDefaultPaymentConfig,
  createDefaultPlansConfig,
  formatRupiah,
  type BankTransferAccountConfig,
  type InvoiceRecord,
  type PaymentSettingsConfig,
  type SubscriptionPlanConfig,
} from '../lib/commerce';
import type { AuditLogEntry } from '../types';

export function AdminPaymentsPanel({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const [subTab, setSubTab] = useState<'invoices' | 'config' | 'plans'>('invoices');
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlanConfig[]>(createDefaultPlansConfig);
  const [paymentConfig, setPaymentConfig] = useState<PaymentSettingsConfig>(createDefaultPaymentConfig);
  const [durableReady, setDurableReady] = useState(false);
  const [storageBlocker, setStorageBlocker] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [refInputs, setRefInputs] = useState<Record<string, string>>({});
  const [newBankName, setNewBankName] = useState('');
  const [newBankNo, setNewBankNo] = useState('');
  const [newBankHolder, setNewBankHolder] = useState('Safrizal');

  async function refreshAll() {
    try {
      const [invRes, cfgRes, pRes] = await Promise.all([
        authorizedFetch('/api/admin/invoices'),
        authorizedFetch('/api/admin/payments/config'),
        fetch('/api/plans'),
      ]);
      if (invRes.ok) {
        const d = await invRes.json();
        setInvoices(Array.isArray(d.invoices) ? d.invoices : []);
        setAuditLogs(Array.isArray(d.auditLogs) ? d.auditLogs : []);
        setDurableReady(Boolean(d.durableStorageReady));
        setStorageBlocker(d.storageStatus?.storageBlocker || null);
      }
      if (cfgRes.ok) {
        const d = await cfgRes.json();
        if (d.config) setPaymentConfig(d.config);
      }
      if (pRes.ok) {
        const d = await pRes.json();
        if (Array.isArray(d.plans)) setPlans(d.plans);
      }
    } catch {
      setNotice('Gagal memuat data pembayaran dari server. Pastikan Anda masuk sebagai administrator.');
    }
  }

  useEffect(() => {
    void refreshAll();
  }, []);

  async function handleSavePaymentConfig(e: React.FormEvent) {
    e.preventDefault();
    setNotice('');
    try {
      const res = await authorizedFetch('/api/admin/payments/config', {
        method: 'POST',
        body: JSON.stringify(paymentConfig),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan konfigurasi pembayaran.');
      setPaymentConfig(data.config);
      setNotice('Pengaturan QRIS dan transfer bank berhasil disimpan.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan pembayaran.');
    }
  }

  function handleUploadQrisFile(file: File) {
    if (file.size > 2 * 1024 * 1024) {
      setNotice('Ukuran file gambar QRIS maksimum 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPaymentConfig((prev) => ({
        ...prev,
        qrisImageUrl: String(reader.result),
        qrisEnabled: true,
      }));
      setNotice('Gambar QRIS asli dimuat. Klik "Simpan Konfigurasi Pembayaran" untuk menerapkan.');
    };
    reader.readAsDataURL(file);
  }

  async function handleSavePlans() {
    setNotice('');
    try {
      const res = await authorizedFetch('/api/admin/plans', {
        method: 'POST',
        body: JSON.stringify({ plans }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan harga paket.');
      setPlans(data.plans);
      setNotice('Harga dan benefit paket diperbarui. Pembelian lama tetap memakai harga snapshot.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menyimpan paket.');
    }
  }

  async function handleVerifyInvoice(id: string, targetStatus: 'Approved' | 'Rejected' | 'Refunded' | 'Cancelled') {
    setNotice('');
    try {
      const res = await authorizedFetch(`/api/admin/invoices/${id}/verify`, {
        method: 'POST',
        body: JSON.stringify({
          targetStatus,
          merchantTransactionRef: refInputs[id] || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memproses verifikasi invoice.');
      setNotice(`Invoice ${data.invoice.invoiceNumber} diperbarui ke status ${targetStatus}.`);
      await refreshAll();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal memperbarui status invoice.');
    }
  }

  async function handleExportCsv() {
    try {
      const res = await authorizedFetch('/api/admin/invoices/export');
      if (!res.ok) throw new Error('Gagal mengekspor CSV transaksi.');
      const text = await res.text();
      const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'lulusaja-transaksi.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Ekspor CSV gagal.');
    }
  }

  function handleAddBankAccount() {
    if (!newBankName.trim() || !newBankNo.trim() || !newBankHolder.trim()) return;
    const item: BankTransferAccountConfig = {
      id: `bank-${Date.now()}`,
      bankName: newBankName.trim(),
      accountNumber: newBankNo.trim(),
      accountHolder: newBankHolder.trim(),
      enabled: true,
    };
    setPaymentConfig((prev) => ({
      ...prev,
      bankAccounts: [...prev.bankAccounts, item],
    }));
    setNewBankName('');
    setNewBankNo('');
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-navy-900 dark:text-white">
            Pembayaran & Langganan
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Verifikasi manual QRIS/transfer bank, pengaturan harga paket, dan riwayat audit transaksi.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1">
            {([
              { id: 'invoices', label: `Invoice (${invoices.length})` },
              { id: 'config', label: 'QRIS & Bank' },
              { id: 'plans', label: 'Harga Paket' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                  subTab === t.id
                    ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
        </div>
      </div>

      {!durableReady && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200">
          <strong>Catatan Infrastruktur Starter Tier:</strong> {storageBlocker || 'Penyimpanan persisten Firestore Admin belum aktif.'} Penerimaan pembayaran nyata ditahan otomatis agar tidak ada transaksi yang hilang saat restart server.
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-[#99F6E4] dark:border-[#115E59] bg-[#F0FDFA] dark:bg-[#0F766E]/20 px-4 py-3 text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF]">
          {notice}
        </div>
      )}

      {subTab === 'invoices' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
            {invoices.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                Belum ada invoice transaksi masuk.
              </p>
            ) : (
              invoices.map((inv) => (
                <div key={inv.id} className="p-5 space-y-3 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-sm text-navy-900 dark:text-white tabular-nums">
                        {inv.invoiceNumber} · {formatRupiah(inv.amountIdr)}
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">
                        {inv.userName} ({inv.userEmail}) · {inv.planNameSnapshot} {inv.durationDaysSnapshot} hari · {inv.paymentMethod === 'qris' ? 'QRIS' : 'Transfer Bank'}
                      </p>
                      <p className="text-slate-500 mt-0.5">
                        Status: <strong>{inv.status}</strong>
                        {inv.merchantTransactionRef ? ` · Ref: ${inv.merchantTransactionRef}` : ''}
                      </p>
                    </div>
                    {inv.proof?.dataUrl && inv.proof.mimeType.startsWith('image/') && (
                      <img
                        src={inv.proof.dataUrl}
                        alt={`Bukti bayar ${inv.invoiceNumber}`}
                        className="h-20 w-20 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                      />
                    )}
                  </div>

                  {inv.status === 'Awaiting Verification' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={refInputs[inv.id] || ''}
                        onChange={(e) => setRefInputs((p) => ({ ...p, [inv.id]: e.target.value }))}
                        placeholder="No. referensi mutasi/merchant (cegah duplikat)"
                        className="flex-1 min-w-[220px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => void handleVerifyInvoice(inv.id, 'Approved')}
                        className="rounded-lg bg-emerald-700 hover:bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Setujui & Aktifkan
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleVerifyInvoice(inv.id, 'Rejected')}
                        className="rounded-lg bg-red-600 hover:bg-red-700 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Tolak
                      </button>
                    </div>
                  )}

                  {inv.status === 'Approved' && (
                    <button
                      type="button"
                      onClick={() => void handleVerifyInvoice(inv.id, 'Refunded')}
                      className="rounded-lg border border-amber-400 text-amber-800 dark:text-amber-300 px-3 py-1.5 text-xs font-semibold"
                    >
                      Tandai Refund
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          {auditLogs.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <h3 className="text-sm font-bold text-navy-900 dark:text-white mb-3">
                Log Audit Transaksi
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {auditLogs.slice(0, 10).map((l) => (
                  <div key={l.id} className="py-2 flex justify-between gap-4">
                    <div>
                      <p className="font-semibold text-navy-900 dark:text-white">{l.action}</p>
                      <p className="text-slate-500">{l.detail}</p>
                    </div>
                    <span className="text-slate-400 tabular-nums shrink-0">
                      {new Date(l.createdAt).toLocaleString('id-ID')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'config' && (
        <form
          onSubmit={handleSavePaymentConfig}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pay-merchant" className="block text-xs font-semibold mb-1">
                Nama Merchant QRIS
              </label>
              <input
                id="pay-merchant"
                type="text"
                value={paymentConfig.merchantName}
                onChange={(e) => setPaymentConfig({ ...paymentConfig, merchantName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pay-exp" className="block text-xs font-semibold mb-1">
                Batas Kedaluwarsa Invoice (jam)
              </label>
              <input
                id="pay-exp"
                type="number"
                min={1}
                max={168}
                value={paymentConfig.invoiceExpiryHours}
                onChange={(e) => setPaymentConfig({ ...paymentConfig, invoiceExpiryHours: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={paymentConfig.qrisEnabled}
                  onChange={(e) => setPaymentConfig({ ...paymentConfig, qrisEnabled: e.target.checked })}
                />
                Aktifkan Pembayaran QRIS
              </label>
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F766E] text-[#0F766E] dark:border-[#2DD4BF] dark:text-[#2DD4BF] px-3 py-1.5 text-xs font-semibold cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                Unggah Gambar QRIS Asli
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadQrisFile(f);
                  }}
                />
              </label>
            </div>
            {paymentConfig.qrisImageUrl ? (
              <div className="flex items-center gap-4">
                <img
                  src={paymentConfig.qrisImageUrl}
                  alt="Pratinjau QRIS merchant"
                  className="h-32 rounded-lg border border-slate-200 dark:border-slate-700 object-contain"
                />
                <button
                  type="button"
                  onClick={() => setPaymentConfig({ ...paymentConfig, qrisImageUrl: null, qrisEnabled: false })}
                  className="text-xs text-red-600 hover:underline"
                >
                  Hapus Gambar QRIS
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Belum ada file QRIS asli yang diunggah. Unggah langsung gambar QRIS asli merchant Safrizal tanpa modifikasi atau kompresi ulang kode QR.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={paymentConfig.bankTransferEnabled}
                onChange={(e) => setPaymentConfig({ ...paymentConfig, bankTransferEnabled: e.target.checked })}
              />
              Aktifkan Transfer Bank Manual
            </label>
            {paymentConfig.bankAccounts.map((acc) => (
              <div key={acc.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span>
                  <strong>{acc.bankName}</strong> · <span className="font-mono">{acc.accountNumber}</span> · a.n. {acc.accountHolder}
                </span>
                <button
                  type="button"
                  aria-label={`Hapus rekening ${acc.bankName}`}
                  onClick={() =>
                    setPaymentConfig((prev) => ({
                      ...prev,
                      bankAccounts: prev.bankAccounts.filter((b) => b.id !== acc.id),
                    }))
                  }
                  className="text-red-600 p-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2">
              <input
                type="text"
                placeholder="Nama Bank (mis. BCA)"
                value={newBankName}
                onChange={(e) => setNewBankName(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="Nomor Rekening"
                value={newBankNo}
                onChange={(e) => setNewBankNo(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="Atas Nama"
                value={newBankHolder}
                onChange={(e) => setNewBankHolder(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={handleAddBankAccount}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-200 dark:bg-slate-700 px-3 py-1.5 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={!isSuperAdmin}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 px-5 py-2 text-xs font-semibold text-white"
          >
            <Save className="h-4 w-4" />
            {isSuperAdmin ? 'Simpan Konfigurasi Pembayaran' : 'Khusus Super Admin'}
          </button>
        </form>
      )}

      {subTab === 'plans' && (
        <div className="space-y-4">
          {plans.filter((p) => !p.isOwnerOnly).map((plan) => (
            <div key={plan.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-navy-900 dark:text-white">{plan.name}</h3>
                  <p className="text-[11px] text-slate-500">ID Paket: {plan.id}</p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={plan.isActive !== false}
                    onChange={(e) => {
                      const active = e.target.checked;
                      setPlans((prev) =>
                        prev.map((p) => (p.id === plan.id ? { ...p, isActive: active } : p))
                      );
                    }}
                  />
                  Paket Aktif Ditampilkan
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="block">
                  <span className="text-slate-500 font-medium">Label Badge (opsional)</span>
                  <input
                    type="text"
                    value={plan.badgeText ?? ''}
                    placeholder="Contoh: REKOMENDASI"
                    onChange={(e) => {
                      const val = e.target.value.trim() ? e.target.value : null;
                      setPlans((prev) =>
                        prev.map((p) => (p.id === plan.id ? { ...p, badgeText: val } : p))
                      );
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5"
                  />
                </label>
                {plan.id === 'FREE' && (
                  <label className="block">
                    <span className="text-slate-500 font-medium">Batas Soal Gratis / Hari</span>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={plan.dailyQuestionLimit ?? 10}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setPlans((prev) =>
                          prev.map((p) => (p.id === plan.id ? { ...p, dailyQuestionLimit: val } : p))
                        );
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 tabular-nums"
                    />
                  </label>
                )}
              </div>

              {plan.id !== 'FREE' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {plan.options.map((opt, idx) => (
                    <div key={opt.durationDays} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 space-y-2 text-xs">
                      <label className="block">
                        <span className="text-slate-500">Label Durasi ({opt.durationDays} hari)</span>
                        <input
                          type="text"
                          value={opt.label}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPlans((prev) =>
                              prev.map((p) =>
                                p.id === plan.id
                                  ? {
                                      ...p,
                                      options: p.options.map((o, oi) =>
                                        oi === idx ? { ...o, label: val } : o
                                      ),
                                    }
                                  : p
                              )
                            );
                          }}
                          className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 font-semibold"
                        />
                      </label>
                      <label className="block">
                        <span className="text-slate-500">Harga Normal (IDR)</span>
                        <input
                          type="number"
                          value={opt.priceIdr}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setPlans((prev) =>
                              prev.map((p) =>
                                p.id === plan.id
                                  ? {
                                      ...p,
                                      options: p.options.map((o, oi) =>
                                        oi === idx ? { ...o, priceIdr: val } : o
                                      ),
                                    }
                                  : p
                              )
                            );
                          }}
                          className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-slate-500">Harga Promo (opsional)</span>
                        <input
                          type="number"
                          value={opt.promoPriceIdr ?? ''}
                          placeholder="Kosongkan jika tidak ada"
                          onChange={(e) => {
                            const val = e.target.value === '' ? null : Number(e.target.value);
                            setPlans((prev) =>
                              prev.map((p) =>
                                p.id === plan.id
                                  ? {
                                      ...p,
                                      options: p.options.map((o, oi) =>
                                        oi === idx ? { ...o, promoPriceIdr: val } : o
                                      ),
                                    }
                                  : p
                              )
                            );
                          }}
                          className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 tabular-nums"
                        />
                      </label>
                    </div>
                  ))}
                </div>
              )}

              <label className="block text-xs">
                <span className="text-slate-500 font-medium">Daftar Fitur / Benefit (satu per baris)</span>
                <textarea
                  rows={4}
                  value={plan.benefits.join('\n')}
                  onChange={(e) => {
                    const list = e.target.value
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean);
                    setPlans((prev) =>
                      prev.map((p) => (p.id === plan.id ? { ...p, benefits: list } : p))
                    );
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs leading-relaxed"
                />
              </label>
            </div>
          ))}
          <button
            type="button"
            disabled={!isSuperAdmin}
            onClick={() => void handleSavePlans()}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 px-5 py-2.5 text-xs font-semibold text-white"
          >
            <Save className="h-4 w-4" />
            {isSuperAdmin ? 'Simpan Perubahan Paket & Harga' : 'Khusus Super Admin'}
          </button>
        </div>
      )}
    </div>
  );
}
