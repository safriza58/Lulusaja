import { Check, Clock, Crown, X } from 'lucide-react';
import { formatTimeUntilResetWib, type QuotaStatusDTO } from '../lib/quota';
import { formatRupiah } from '../lib/commerce';

interface QuotaExhaustedModalProps {
  open: boolean;
  quota: QuotaStatusDTO | null;
  premiumMonthlyPriceIdr?: number;
  onUpgrade: () => void;
  onBackToDashboard: () => void;
  onClose: () => void;
}

const PREMIUM_BENEFITS = [
  'Latihan soal harian tanpa batas (TWK, TIU, TKP)',
  'Akses penuh bank soal & Simulasi CAT 110 soal',
  'Pembahasan lengkap & analisis kemampuan mendalam',
  'Buku Kesalahan & rekomendasi belajar personal',
];

export function QuotaExhaustedModal({
  open,
  quota,
  premiumMonthlyPriceIdr = 49000,
  onUpgrade,
  onBackToDashboard,
  onClose,
}: QuotaExhaustedModalProps) {
  if (!open) return null;

  const limit = quota?.limit ?? 10;
  const resetText = quota?.resetAtIso
    ? formatTimeUntilResetWib(quota.resetAtIso)
    : '00.00 WIB';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quota-exhausted-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/65 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-md rounded-[20px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6 sm:p-7 shadow-[0_24px_60px_rgba(15,23,42,0.22)] relative">
        <button
          type="button"
          aria-label="Tutup popup kuota"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-[10px] p-1.5 text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="inline-flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#0F172A] dark:bg-[#0F766E] text-[#FBBF24] mb-5">
          <Crown className="h-6 w-6" />
        </div>

        <h2
          id="quota-exhausted-title"
          className="font-heading text-[22px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]"
        >
          Latihan Hari Ini Selesai!
        </h2>

        <p className="text-[14px] leading-[1.65] text-[#475569] dark:text-[#94A3B8] mt-2.5">
          Kamu sudah menggunakan {limit} soal gratis hari ini. Lanjutkan persiapan CPNS dengan akses latihan tanpa batas melalui LulusAja Premium.
        </p>

        <div className="mt-4 flex items-center gap-2 rounded-[12px] border border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120]/60 px-3.5 py-2.5 text-[12px] text-[#475569] dark:text-[#94A3B8]">
          <Clock className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />
          <span>
            Reset kuota gratis berikutnya: <strong className="text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">{resetText}</strong>
          </span>
        </div>

        <div className="mt-5 rounded-[16px] bg-[#0F172A] dark:bg-[#0B1120] border border-[#0F766E]/40 p-5 text-white">
          <div className="flex items-baseline justify-between gap-2 mb-3.5">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#FBBF24]">
              <Crown className="h-3.5 w-3.5" />
              LulusAja Premium
            </span>
            <span className="font-heading text-[20px] font-bold tabular-nums">
              {formatRupiah(premiumMonthlyPriceIdr)}
              <span className="text-[12px] font-normal text-slate-300">/bulan</span>
            </span>
          </div>
          <ul className="space-y-2 text-[13px] text-slate-100">
            {PREMIUM_BENEFITS.map((b) => (
              <li key={b} className="flex items-start gap-2">
                <Check className="h-4 w-4 text-[#2DD4BF] shrink-0 mt-0.5" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onUpgrade}
            className="w-full rounded-[12px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#0D9488] px-5 py-3 text-[14px] font-semibold text-white dark:text-[#042F2E] transition-colors"
          >
            Upgrade ke Premium
          </button>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="w-full rounded-[12px] border border-[#E2E8F0] dark:border-[#273244] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] px-5 py-2.5 text-[14px] font-medium text-[#0F172A] dark:text-[#F8FAFC] transition-colors"
          >
            Kembali ke Dashboard
          </button>
        </div>

        <p className="mt-4 text-center text-[11px] text-[#475569] dark:text-[#94A3B8]">
          Soal dan pembahasan yang sudah kamu buka hari ini tetap dapat dilihat kembali kapan saja.
        </p>
      </div>
    </div>
  );
}
