import { useState } from 'react';
import { ExternalLink, Newspaper, RefreshCw, ShieldCheck } from 'lucide-react';
import { VERIFIED_ANNOUNCEMENTS } from '../data/announcements';
import { OFFICIAL_PORTAL_SOURCES } from '../data/regulations';
import type { OfficialAnnouncement } from '../types';

interface SourceCheckStatus {
  name: string;
  url: string;
  status: string;
  httpStatus?: number;
  changeDetected?: boolean;
  note?: string;
  checkedAt: string;
}

export function CpnsInfoCenterView() {
  const [announcements, setAnnouncements] = useState<OfficialAnnouncement[]>(VERIFIED_ANNOUNCEMENTS);
  const [tab, setTab] = useState<'all' | 'official' | 'prediction'>('all');
  const [checking, setChecking] = useState(false);
  const [lastVerifiedAt, setLastVerifiedAt] = useState<string>('2026-12-25T08:00:00.000Z');
  const [sourceStatuses, setSourceStatuses] = useState<SourceCheckStatus[]>([]);
  const [notice, setNotice] = useState('');

  async function handleCheckLatest() {
    setChecking(true);
    setNotice('');
    try {
      const res = await fetch('/api/content-pipeline/status');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat status informasi terbaru.');
      if (Array.isArray(data.announcements)) setAnnouncements(data.announcements);
      if (Array.isArray(data.sourceStatuses)) setSourceStatuses(data.sourceStatuses);
      if (data.schedule?.lastSuccessfulSyncAt) setLastVerifiedAt(data.schedule.lastSuccessfulSyncAt);
      setNotice(
        data.sourceStatuses?.length
          ? `Status disinkronkan dari server (${data.sourceStatuses.length} portal dipantau). Pengumuman baru tetap diverifikasi editor sebelum ditampilkan.`
          : 'Daftar pengumuman terverifikasi diperbarui. Pemindaian langsung ke portal pemerintah dijalankan oleh Administrator atau Cloud Scheduler.'
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menghubungi layanan status informasi.');
    } finally {
      setChecking(false);
    }
  }

  const visible = announcements.filter((a) => {
    if (tab === 'official') return a.isOfficialConfirmed;
    if (tab === 'prediction') return !a.isOfficialConfirmed;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white">
            Informasi CPNS Terbaru
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Ringkasan regulasi terverifikasi dari BKN, KemenPANRB, JDIH KemenPANRB, dan SSCASN. Kami memisahkan tegas fakta resmi dari prediksi edukasi.
          </p>
        </div>

        <button
          type="button"
          disabled={checking}
          onClick={handleCheckLatest}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 self-start sm:self-end"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
          {checking ? 'Memeriksa Portal...' : 'Periksa Pembaruan'}
        </button>
      </div>

      {/* Monitoring summary */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-navy-900 dark:text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Portal Resmi yang Dipantau
          </span>
          <span className="text-slate-500 font-mono tabular-nums">
            Verifikasi terakhir: {new Date(lastVerifiedAt).toLocaleString('id-ID')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {OFFICIAL_PORTAL_SOURCES.map((src) => {
            const st = sourceStatuses.find((s) => s.url === src.url);
            return (
              <a
                key={src.url}
                href={src.url}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-400 p-3 transition-colors flex flex-col justify-between gap-1"
              >
                <span className="text-xs font-semibold text-navy-900 dark:text-white flex items-center justify-between gap-1">
                  <span className="leading-snug">{src.name}</span>
                  <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" />
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {st
                    ? st.status === 'new_document_detected'
                      ? 'Dokumen baru terdeteksi'
                      : st.status === 'pending_verification'
                        ? 'Menunggu verifikasi editor'
                        : st.status === 'content_retrieved'
                          ? `Konten diambil${st.httpStatus ? ` (${st.httpStatus})` : ''}`
                          : st.status === 'source_reachable'
                            ? `Terjangkau${st.httpStatus ? ` (${st.httpStatus})` : ''}`
                            : st.status === 'verified'
                              ? 'Terverifikasi'
                              : 'Gagal diambil'
                    : 'Klik untuk buka portal'}
                </span>
              </a>
            );
          })}
        </div>

        {notice && (
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400 pt-1">{notice}</p>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 w-fit">
        {[
          { id: 'all', label: `Semua (${announcements.length})` },
          { id: 'official', label: 'Terkonfirmasi Resmi' },
          { id: 'prediction', label: 'Prediksi Edukasi' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
              tab === t.id
                ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Announcement cards */}
      <div className="space-y-4">
        {visible.map((ann) => (
          <article
            key={ann.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2.5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  <span
                    className={
                      ann.isOfficialConfirmed
                        ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                        : 'font-semibold text-amber-700 dark:text-amber-400'
                    }
                  >
                    {ann.statusLabel}
                  </span>{' '}
                  · {ann.category} · {ann.sourceName} · Terbit {ann.publicationDate}
                </p>
                <h2 className="text-base font-bold text-navy-900 dark:text-white leading-snug">
                  {ann.title}
                </h2>
              </div>
              <a
                href={ann.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                Sumber Asli <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {ann.summary}
            </p>
            <p className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-1">
              <Newspaper className="h-3.5 w-3.5" />
              Diverifikasi: {ann.verifiedAt}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
