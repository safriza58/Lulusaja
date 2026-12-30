import { AlertCircle, CheckCircle2, CloudOff, Loader2 } from 'lucide-react';
import type { SyncVisualState } from '../lib/sessionSync';

interface SaveStatusBadgeProps {
  status: SyncVisualState;
  className?: string;
}

export function SaveStatusBadge({ status, className = '' }: SaveStatusBadgeProps) {
  if (status === 'idle') return null;

  if (status === 'saving') {
    return (
      <span
        role="status"
        aria-live="polite"
        className={`inline-flex items-center gap-1.5 text-[12px] font-medium text-[#606176] dark:text-[#B5B5CA] whitespace-nowrap ${className}`}
      >
        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#5145B8] dark:text-[#A99CFF]" />
        <span>Menyimpan...</span>
      </span>
    );
  }

  if (status === 'saved') {
    return (
      <span
        role="status"
        aria-live="polite"
        className={`inline-flex items-center gap-1.5 text-[12px] font-medium text-[#15805D] dark:text-[#34D399] whitespace-nowrap ${className}`}
      >
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span>Jawaban tersimpan</span>
      </span>
    );
  }

  if (status === 'offline') {
    return (
      <span
        role="status"
        aria-live="polite"
        className={`inline-flex items-center gap-1.5 text-[12px] font-medium text-[#B45309] dark:text-[#FBBF24] whitespace-nowrap ${className}`}
      >
        <CloudOff className="h-3.5 w-3.5" />
        <span>Offline — menunggu sinkronisasi</span>
      </span>
    );
  }

  return (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-1.5 text-[12px] font-medium text-[#DC2626] dark:text-[#FCA5A5] whitespace-nowrap ${className}`}
    >
      <AlertCircle className="h-3.5 w-3.5" />
      <span>Gagal menyimpan, mencoba ulang</span>
    </span>
  );
}
