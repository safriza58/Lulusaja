import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Crown, QrCode, Upload } from 'lucide-react';
import { authorizedFetch } from '../lib/apiClient';
import type { ResolvedEntitlement } from '../lib/entitlements';
import {
  createDefaultPaymentConfig,
  createDefaultPlansConfig,
  formatRupiah,
  type BillingDurationDays,
  type InvoiceRecord,
  type PaymentMethodId,
  type PaymentSettingsConfig,
  type SubscriptionPlanConfig,
} from '../lib/commerce';

interface SubscriptionCheckoutViewProps {
  entitlement: ResolvedEntitlement;
  ownerEmail: string;
  userDisplayName: string;
  isGuest: boolean;
  onOpenAdmin: () => void;
  onOpenAuth: () => void;
}

export function SubscriptionCheckoutView({
  entitlement,
  ownerEmail,
  userDisplayName,
  isGuest,
  onOpenAdmin,
  onOpenAuth,
}: SubscriptionCheckoutViewProps) {
  const [plans, setPlans] = useState<SubscriptionPlanConfig[]>(createDefaultPlansConfig);
  const [paymentConfig, setPaymentConfig] = useState<PaymentSettingsConfig>(createDefaultPaymentConfig);
  const [durableReady, setDurableReady] = useState(false);
  const [qrisReady, setQrisReady] = useState(false);
  const [bankReady, setBankReady] = useState(false);
  const [selectedDuration, setSelectedDuration] = useState<30 | 90 | 365>(30);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodId>('qris');
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceRecord | null>(null);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const [pRes, cRes] = await Promise.all([
          fetch('/api/plans'),
          fetch('/api/payments/config'),
        ]);
        if (pRes.ok) {
          const pData = await pRes.json();
          if (Array.isArray(pData.plans)) setPlans(pData.plans);
          setDurableReady(Boolean(pData.durableStorageReady));
        }
        if (cRes.ok) {
          const cData = await cRes.json();
          if (cData.config) setPaymentConfig(cData.config);
          setQrisReady(Boolean(cData.readiness?.qris?.ready));
          setBankReady(Boolean(cData.readiness?.bank_transfer?.ready));
          setDurableReady(Boolean(cData.durableStorageReady));
        }
      } catch {
        // Keep honest defaults
      }
    })();
  }, []);

  useEffect(() => {
    if (isGuest) return;
    void (async () => {
      try {
        const res = await authorizedFetch('/api/invoices/mine');
        if (res.ok) {
          const data = await res.json();
          setInvoices(Array.isArray(data.invoices) ? data.invoices : []);
        }
      } catch {
        // ignore if unauth
      }
    })();
  }, [isGuest]);

  async function handleCheckout(planId: 'PREMIUM') {
    setMessage(null);
    if (isGuest) {
      onOpenAuth();
      return;
    }
    if (entitlement.isSuperAdmin) {
      setMessage({
        type: 'ok',
        text: 'Akun Owner Lifetime tidak memerlukan pembayaran atau checkout.',
      });
      return;
    }
    setBusy(true);
    try {
      const res = await authorizedFetch('/api/invoices', {
        method: 'POST',
        body: JSON.stringify({
          planId,
          durationDays: selectedDuration,
          paymentMethod: selectedMethod,
          userName: userDisplayName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat invoice pembayaran.');
      setActiveInvoice(data.invoice);
      setInvoices((prev) => [data.invoice, ...prev]);
      setMessage({
        type: 'ok',
        text: `Invoice ${data.invoice.invoiceNumber} dibuat. Silakan selesaikan pembayaran dan unggah bukti.`,
      });
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memproses checkout.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleUploadProof(invoiceId: string, file: File) {
    if (file.size > 2 * 1024 * 1024) {
      setMessage({ type: 'err', text: 'Ukuran file bukti pembayaran maksimum 2 MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      setBusy(true);
      setMessage(null);
      try {
        const res = await authorizedFetch(`/api/invoices/${invoiceId}/proof`, {
          method: 'POST',
          body: JSON.stringify({
            fileName: file.name,
            mimeType: file.type || 'image/png',
            sizeBytes: file.size,
            dataUrl: String(reader.result),
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal mengunggah bukti pembayaran.');
        setActiveInvoice(data.invoice);
        setInvoices((prev) => prev.map((x) => (x.id === invoiceId ? data.invoice : x)));
        setMessage({
          type: 'ok',
          text: 'Bukti pembayaran berhasil diunggah. Menunggu verifikasi manual admin.',
        });
      } catch (err) {
        setMessage({
          type: 'err',
          text: err instanceof Error ? err.message : 'Gagal mengunggah bukti pembayaran.',
        });
      } finally {
        setBusy(false);
      }
    };
    reader.readAsDataURL(file);
  }

  const visiblePlans = plans.filter((p) => !p.isOwnerOnly);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF]">
            Transparansi Harga · Verifikasi Manual Aman
          </p>
          <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
            Paket Langganan LulusAja
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Seluruh fitur inti belajar tetap gratis. Harga baru tidak mengubah paket pengguna yang sudah aktif.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 self-start">
          {([30, 90, 365] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDuration(d)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold tabular-nums whitespace-nowrap ${
                selectedDuration === d
                  ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {d === 30 ? '30 Hari' : d === 90 ? '90 Hari' : '365 Hari'}
            </button>
          ))}
        </div>
      </div>

      {/* Owner Lifetime Bypass Card */}
      {entitlement.isSuperAdmin && (
        <section className="rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Crown className="h-6 w-6 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-navy-900 dark:text-white">
                Status: Owner Lifetime — Rp0 Permanen
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                Akun {ownerEmail || 'pemilik utama'} memiliki akses penuh tanpa batas waktu ke seluruh fitur Gratis, Premium, bank soal lengkap, dan manajemen platform. Tidak perlu membayar atau melewati checkout.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap self-start sm:self-center transition-colors"
          >
            Kelola Pembayaran &amp; Harga
          </button>
        </section>
      )}

      {/* Honest Starter Tier Storage Notice */}
      {!durableReady && (
        <section className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 p-4 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Mode Persiapan Pembayaran:</strong> Penerimaan pembayaran langsung dinonaktifkan sementara hingga penyimpanan persisten backend (Firestore Admin dengan billing/IAM aktif) tersedia. Anda tetap dapat melihat paket, konfigurasi harga, dan alur verifikasi secara jujur.
          </p>
        </section>
      )}

      {message && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            message.type === 'ok'
              ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
              : 'border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 text-red-900 dark:text-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Pricing Cards — Clean 2-Tier Architecture (Gratis vs Premium) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
        {visiblePlans.map((plan) => {
          const isFree = plan.id === 'FREE';
          const isPremium = plan.id === 'PREMIUM';
          const opt = isFree
            ? plan.options[0]
            : plan.options.find((o) => o.durationDays === (selectedDuration as BillingDurationDays)) || plan.options[0];
          const hasPromo =
            typeof opt?.promoPriceIdr === 'number' &&
            opt.promoPriceIdr >= 0 &&
            opt.promoPriceIdr < (opt?.priceIdr || 0);
          const displayPrice = hasPromo ? opt.promoPriceIdr! : opt?.priceIdr || 0;

          return (
            <div
              key={plan.id}
              className={`rounded-2xl p-6 sm:p-7 flex flex-col justify-between ${
                isPremium
                  ? 'border-2 border-[#0F766E] dark:border-[#14B8A6] bg-[#0F172A] dark:bg-[#111E2D] text-white shadow-lg'
                  : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-xs font-bold uppercase tracking-wider ${
                    isPremium ? 'text-[#2DD4BF]' : 'text-[#0F766E] dark:text-[#2DD4BF]'
                  }`}>
                    {isPremium ? 'Paket Lengkap' : 'Akses Dasar'}
                  </p>
                  {isPremium && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#92400E]">
                      <Crown className="h-3 w-3" />
                      {plan.badgeText || 'REKOMENDASI'}
                    </span>
                  )}
                </div>
                <h2 className={`text-xl font-bold mt-1.5 ${isPremium ? 'text-white' : 'text-navy-900 dark:text-white'}`}>
                  {plan.name}
                </h2>
                <p className={`text-xs mt-1 ${isPremium ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>
                  {plan.tagline}
                </p>

                <div className={`mt-5 pb-5 border-b ${isPremium ? 'border-slate-700/80' : 'border-slate-100 dark:border-slate-800'}`}>
                  {hasPromo && (
                    <p className="text-xs text-slate-400 line-through tabular-nums">
                      {formatRupiah(opt.priceIdr)}
                    </p>
                  )}
                  <p className={`text-3xl font-bold tabular-nums ${isPremium ? 'text-white' : 'text-navy-900 dark:text-white'}`}>
                    {formatRupiah(displayPrice)}
                    <span className={`text-xs font-normal ml-1.5 ${isPremium ? 'text-slate-300' : 'text-slate-500'}`}>
                      / {isFree ? 'permanen' : opt.label.toLowerCase()}
                    </span>
                  </p>
                </div>

                <ul className={`mt-5 space-y-2.5 text-xs ${isPremium ? 'text-slate-100' : 'text-slate-700 dark:text-slate-300'}`}>
                  {plan.benefits.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <CheckCircle2 className={`h-4 w-4 shrink-0 mt-0.5 ${isPremium ? 'text-[#2DD4BF]' : 'text-emerald-600 dark:text-emerald-400'}`} />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6">
                {isFree ? (
                  <p className="text-center text-xs font-semibold text-slate-500 py-2.5">
                    Aktif otomatis untuk semua peserta
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled={busy || (!entitlement.isSuperAdmin && (!durableReady || (!qrisReady && !bankReady)))}
                    onClick={() => handleCheckout('PREMIUM')}
                    className="w-full rounded-xl bg-[#14B8A6] hover:bg-[#0D9488] disabled:bg-slate-600 dark:disabled:bg-slate-700 disabled:text-slate-300 dark:disabled:text-slate-400 px-4 py-3 text-xs font-bold text-[#042F2E] transition-colors"
                  >
                    {entitlement.isSuperAdmin
                      ? 'Sudah Aktif (Owner Lifetime)'
                      : !durableReady
                        ? 'Menunggu Persistensi Server'
                        : !qrisReady && !bankReady
                          ? 'Metode Bayar Belum Dikonfigurasi'
                          : `Pilih ${plan.name} (${opt.label}) — ${formatRupiah(displayPrice)}`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Payment Method Information (QRIS Merchant Safrizal & Bank Transfer) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-navy-900 dark:text-white flex items-center gap-2">
              <QrCode className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" />
              QRIS Merchant: {paymentConfig.merchantName}
            </h3>
            <button
              type="button"
              onClick={() => setSelectedMethod('qris')}
              className={`text-xs font-semibold ${
                selectedMethod === 'qris'
                  ? 'text-[#0F766E] dark:text-[#2DD4BF] underline'
                  : 'text-slate-500'
              }`}
            >
              {selectedMethod === 'qris' ? 'Dipilih' : 'Pilih'}
            </button>
          </div>
          {qrisReady && paymentConfig.qrisImageUrl ? (
            <div className="flex flex-col items-center gap-2 pt-2">
              <img
                src={paymentConfig.qrisImageUrl}
                alt={`Kode QRIS resmi merchant ${paymentConfig.merchantName}`}
                referrerPolicy="no-referrer"
                className="max-h-72 rounded-xl border border-slate-200 dark:border-slate-700 object-contain"
              />
              <p className="text-[11px] text-slate-500 text-center">
                Pastikan nama merchant tampil sebagai <strong>{paymentConfig.merchantName}</strong> sebelum melakukan pembayaran.
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed py-4">
              Gambar QRIS asli merchant <strong>{paymentConfig.merchantName}</strong> belum diunggah. Untuk menjaga keamanan transaksi, LulusAja tidak pernah membuat kode QR tiruan. Pemilik dapat mengunggah file QRIS asli melalui menu <strong>Panel Admin → Pembayaran &amp; Langganan</strong>.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-navy-900 dark:text-white">
              Transfer Bank Manual
            </h3>
            <button
              type="button"
              onClick={() => setSelectedMethod('bank_transfer')}
              className={`text-xs font-semibold ${
                selectedMethod === 'bank_transfer'
                  ? 'text-[#0F766E] dark:text-[#2DD4BF] underline'
                  : 'text-slate-500'
              }`}
            >
              {selectedMethod === 'bank_transfer' ? 'Dipilih' : 'Pilih'}
            </button>
          </div>
          {bankReady && paymentConfig.bankAccounts.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {paymentConfig.bankAccounts.map((acc) => (
                <div key={acc.id} className="py-2.5">
                  <p className="font-bold text-navy-900 dark:text-white">{acc.bankName}</p>
                  <p className="font-mono tabular-nums text-slate-700 dark:text-slate-200">{acc.accountNumber}</p>
                  <p className="text-slate-500">a.n. {acc.accountHolder}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed py-4">
              Transfer bank sedang dinonaktifkan karena belum ada rekening aktif yang dikonfigurasi oleh pemilik.
            </p>
          )}
        </div>
      </section>

      {/* Active Invoice Proof Upload */}
      {activeInvoice && (activeInvoice.status === 'Pending Payment' || activeInvoice.status === 'Rejected') && (
        <section className="rounded-2xl border border-[#0F766E]/40 dark:border-[#2DD4BF]/40 bg-[#F0FDFA] dark:bg-[#0F766E]/15 p-6 space-y-3 max-w-4xl">
          <h3 className="text-base font-bold text-navy-900 dark:text-white">
            Unggah Bukti Pembayaran — {activeInvoice.invoiceNumber}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
            Total tepat: <strong>{formatRupiah(activeInvoice.amountIdr)}</strong> · Paket {activeInvoice.planNameSnapshot} ({activeInvoice.durationDaysSnapshot} hari)
          </p>
          <label className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-4 py-2 text-xs font-semibold text-white cursor-pointer transition-colors">
            <Upload className="h-3.5 w-3.5" />
            Pilih Bukti (PNG/JPG/WebP/PDF, maks 2 MB)
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleUploadProof(activeInvoice.id, file);
              }}
            />
          </label>
        </section>
      )}

      {/* User Invoice History */}
      {invoices.length > 0 && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3 max-w-4xl">
          <h3 className="text-base font-bold text-navy-900 dark:text-white">
            Riwayat Invoice Saya
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {invoices.map((inv) => (
              <div key={inv.id} className="py-3 flex flex-wrap items-center justify-between gap-3 tabular-nums">
                <div>
                  <p className="font-semibold text-navy-900 dark:text-white">
                    {inv.invoiceNumber} · {inv.planNameSnapshot} ({inv.durationDaysSnapshot} hari)
                  </p>
                  <p className="text-slate-500">
                    {formatRupiah(inv.amountIdr)} · {inv.status}
                  </p>
                </div>
                {(inv.status === 'Pending Payment' || inv.status === 'Rejected') && (
                  <button
                    type="button"
                    onClick={() => setActiveInvoice(inv)}
                    className="text-[#0F766E] dark:text-[#2DD4BF] font-semibold hover:underline"
                  >
                    Unggah Bukti
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
