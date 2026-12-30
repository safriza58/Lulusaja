import { useState } from 'react';
import { Check, Copy, ExternalLink, Landmark, Newspaper, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { VERIFIED_ANNOUNCEMENTS } from '../data/announcements';
import { OFFICIAL_PORTAL_SOURCES, type OfficialPortalSource } from '../data/regulations';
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

const PORTAL_CATEGORIES: ('Semua' | OfficialPortalSource['category'])[] = [
  'Semua',
  'Pendaftaran & Formasi',
  'Jadwal & Pengumuman',
  'Ujian & Sertifikat',
  'Regulasi',
  'Helpdesk & Pengaduan',
];

export function CpnsInfoCenterView() {
  const [announcements, setAnnouncements] = useState<OfficialAnnouncement[]>(VERIFIED_ANNOUNCEMENTS);
  const [tab, setTab] = useState<'all' | 'official' | 'prediction'>('all');
  const [portalCat, setPortalCat] = useState<'Semua' | OfficialPortalSource['category']>('Semua');
  const [checking, setChecking] = useState(false);
  const [lastVerifiedAt, setLastVerifiedAt] = useState<string>('2026-12-30T01:00:00.000Z');
  const [sourceStatuses, setSourceStatuses] = useState<SourceCheckStatus[]>([]);
  const [notice, setNotice] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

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
          ? `Status disinkronkan dari server (${data.sourceStatuses.length} portal dipantau). Pengumuman baru tetap diverifikasi sebelum ditampilkan.`
          : 'Daftar portal resmi (.go.id) dan pengumuman terverifikasi diperbarui.'
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menghubungi layanan status informasi.');
    } finally {
      setChecking(false);
    }
  }

  function handleCopyLink(id: string, url: string) {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    }
  }

  const visiblePortals = OFFICIAL_PORTAL_SOURCES.filter((src) =>
    portalCat === 'Semua' ? true : src.category === portalCat
  );

  const visibleAnnouncements = announcements.filter((a) => {
    if (tab === 'official') return a.isOfficialConfirmed;
    if (tab === 'prediction') return !a.isOfficialConfirmed;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#0F766E] dark:text-[#2DD4BF] mb-1">
            Direktori Resmi Pemerintah · .go.id
          </p>
          <h1 className="font-heading text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Informasi CPNS &amp; Tautan Resmi Pemerintah
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
            Gunakan tautan resmi domain <strong className="text-[#0F172A] dark:text-[#F8FAFC]">.go.id</strong> di bawah ini untuk mengecek jadwal pembukaan CPNS, formasi instansi, aturan nilai ambang batas, hingga sertifikat CAT secara akurat.
          </p>
        </div>

        <button
          type="button"
          disabled={checking}
          onClick={handleCheckLatest}
          className="inline-flex items-center gap-2 rounded-[10px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#0D9488] dark:text-[#042F2E] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 self-start sm:self-end transition-colors"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
          {checking ? 'Memeriksa Portal...' : 'Periksa Pembaruan'}
        </button>
      </div>

      {/* Panduan cepat: Mau cek apa? */}
      <section className="rounded-[16px] border border-[#99F6E4] dark:border-[#14B8A6]/30 bg-[#F0FDFA]/80 dark:bg-[#0F766E]/15 p-5">
        <div className="flex items-start gap-3">
          <Landmark className="h-5 w-5 text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-0.5" />
          <div className="space-y-2 text-xs sm:text-[13px] text-[#0F172A] dark:text-[#E2E8F0]">
            <p className="font-bold">Panduan Cepat Mengecek Info Akurat Resmi:</p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-[#334155] dark:text-[#CBD5E1]">
              <li>
                <strong>Kapan CPNS dibuka &amp; jadwal seleksi?</strong> Cek{' '}
                <a href="https://www.bkn.go.id/category/publikasi/pengumuman/" target="_blank" rel="noreferrer" className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] underline">
                  Pengumuman BKN
                </a>{' '}
                &amp;{' '}
                <a href="https://www.menpan.go.id/" target="_blank" rel="noreferrer" className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] underline">
                  KemenPAN-RB
                </a>.
              </li>
              <li>
                <strong>Daftar akun &amp; pilih formasi?</strong> Hanya di{' '}
                <a href="https://sscasn.bkn.go.id/" target="_blank" rel="noreferrer" className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] underline">
                  sscasn.bkn.go.id
                </a>{' '}
                &amp;{' '}
                <a href="https://sscasn.bkn.go.id/daftar-formasi/" target="_blank" rel="noreferrer" className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] underline">
                  Daftar Formasi
                </a>.
              </li>
              <li>
                <strong>Cek aturan &amp; nilai ambang batas?</strong> Cek{' '}
                <a href="https://jdih.menpan.go.id/" target="_blank" rel="noreferrer" className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] underline">
                  JDIH KemenPAN-RB
                </a>{' '}
                &amp;{' '}
                <a href="https://jdih.bkn.go.id/" target="_blank" rel="noreferrer" className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] underline">
                  JDIH BKN
                </a>.
              </li>
              <li>
                <strong>Cek sertifikat SKD atau kendala NIK?</strong> Buka{' '}
                <a href="https://sertificat.bkn.go.id/" target="_blank" rel="noreferrer" className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] underline">
                  Sertifikat CAT BKN
                </a>{' '}
                &amp;{' '}
                <a href="https://helpdesk-sscasn.bkn.go.id/" target="_blank" rel="noreferrer" className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] underline">
                  Helpdesk SSCASN
                </a>.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Portal Resmi Grid with Category Filter */}
      <div className="rounded-[16px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            <ShieldCheck className="h-4 w-4 text-[#059669] dark:text-[#34D399]" />
            Direktori {OFFICIAL_PORTAL_SOURCES.length} Tautan Resmi Pemerintah (.go.id)
          </span>
          <span className="text-[#475569] dark:text-[#94A3B8] font-mono tabular-nums">
            Tautan diverifikasi: {new Date(lastVerifiedAt).toLocaleString('id-ID')}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PORTAL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setPortalCat(cat)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                portalCat === cat
                  ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-[#042F2E]'
                  : 'border border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#475569] dark:text-[#CBD5E1] hover:border-[#0F766E]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {visiblePortals.map((src) => {
            const st = sourceStatuses.find((s) => s.url === src.url);
            const isCopied = copiedId === src.id;
            return (
              <div
                key={src.id}
                className="rounded-[14px] border border-[#E2E8F0] dark:border-[#273244] bg-[#F8FAFC]/60 dark:bg-[#0B1120]/50 hover:border-[#0F766E] dark:hover:border-[#2DD4BF] p-4 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-[#F0FDFA] dark:bg-[#0F766E]/25 px-2 py-0.5 text-[10px] font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                      {src.category}
                    </span>
                    <span className="text-[10px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                      {src.agency}
                    </span>
                  </div>
                  <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                    {src.name}
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                    {src.checkFor}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#273244] flex items-center justify-between gap-2">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline truncate"
                  >
                    <span className="truncate">{src.url.replace(/^https:\/\//, '')}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopyLink(src.id, src.url)}
                    title="Salin URL resmi"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] px-2.5 py-1 text-[11px] font-medium text-[#475569] dark:text-[#CBD5E1] hover:border-[#0F766E] shrink-0"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3 w-3 text-[#059669]" />
                        Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Salin
                      </>
                    )}
                  </button>
                </div>

                {st && (
                  <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                    Status server:{' '}
                    {st.status === 'new_document_detected'
                      ? 'Dokumen baru terdeteksi'
                      : st.status === 'pending_verification'
                        ? 'Menunggu verifikasi editor'
                        : st.status === 'content_retrieved'
                          ? `Terjangkau (${st.httpStatus ?? 200})`
                          : st.status === 'source_reachable'
                            ? `Aktif (${st.httpStatus ?? 'OK'})`
                            : 'Buka langsung melalui tautan'}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-start gap-2 rounded-xl bg-[#FEF3C7]/60 dark:bg-[#B45309]/15 border border-[#F59E0B]/30 px-3.5 py-2.5 text-xs text-[#92400E] dark:text-[#FCD34D]">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <p>
            Waspada situs tiruan atau informasi pembukaan CPNS tanpa sumber resmi. Pastikan alamat situs selalu berakhiran <strong>.go.id</strong>. LulusAja adalah platform edukasi independen, bukan portal pendaftaran pemerintah.
          </p>
        </div>

        {notice && (
          <p className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] pt-1">{notice}</p>
        )}
      </div>

      {/* Filter tabs pengumuman */}
      <div className="flex flex-wrap gap-1 rounded-lg bg-[#F1F5F9] dark:bg-[#1E293B] p-1 w-fit border border-[#E2E8F0] dark:border-[#273244]">
        {[
          { id: 'all', label: `Semua (${announcements.length})` },
          { id: 'official', label: 'Terkonfirmasi Resmi' },
          { id: 'prediction', label: 'Prediksi Edukasi' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              tab === t.id
                ? 'bg-[#FFFFFF] dark:bg-[#111827] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                : 'text-[#475569] dark:text-[#94A3B8]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Announcement cards */}
      <div className="space-y-4">
        {visibleAnnouncements.map((ann) => (
          <article
            key={ann.id}
            className="rounded-[16px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-5 space-y-2.5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  <span
                    className={
                      ann.isOfficialConfirmed
                        ? 'font-semibold text-[#059669] dark:text-[#34D399]'
                        : 'font-semibold text-[#B45309] dark:text-[#FBBF24]'
                    }
                  >
                    {ann.statusLabel}
                  </span>{' '}
                  · {ann.category} · {ann.sourceName} · Terbit {ann.publicationDate}
                </p>
                <h2 className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                  {ann.title}
                </h2>
              </div>
              <a
                href={ann.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap shrink-0"
              >
                Sumber Asli <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
              {ann.summary}
            </p>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1.5 pt-1">
              <Newspaper className="h-3.5 w-3.5" />
              Diverifikasi: {ann.verifiedAt}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}

