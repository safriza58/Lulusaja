import { useEffect, useState } from 'react';
import { Award, Calendar, Download, Search } from 'lucide-react';
import type { ExamPackage, ExamResultSummary } from '../types';
import {
  CERTIFICATE_DISCLAIMER,
  buildDigitalCertificate,
  renderCertificateSvg,
  type DigitalCertificate,
} from '../lib/certificates';

interface TryoutEventItem {
  id: string;
  title: string;
  packageId: string;
  scheduleLabel: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  isPremium: boolean;
  description: string;
}

interface TryoutCertificatesViewProps {
  packages: ExamPackage[];
  results: ExamResultSummary[];
  participantName: string;
  onStartPackage: (id: string) => void;
}

export function TryoutCertificatesView({
  packages,
  results,
  participantName,
  onStartPackage,
}: TryoutCertificatesViewProps) {
  const [filter, setFilter] = useState('ALL');
  const [events, setEvents] = useState<TryoutEventItem[]>([]);
  const [verifyQuery, setVerifyQuery] = useState('');
  const [verifyResult, setVerifyResult] = useState<DigitalCertificate | 'NOT_FOUND' | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/tryout-events');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.events)) setEvents(data.events);
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  const visiblePackages = packages.filter((p) => {
    if (filter === 'FREE') return !p.isPremium;
    if (filter === 'PREMIUM') return p.isPremium;
    if (filter === 'SPECIAL') return p.type === 'Spesialis';
    return true;
  });

  const certs: DigitalCertificate[] = results.map((r) =>
    buildDigitalCertificate({
      resultId: r.resultId,
      participantName,
      eventTitle: r.packageTitle,
      completedAt: r.completedAt,
      totalScore: r.totalScore,
      maxScore: r.maxScore,
      twkScore: r.categories.TWK.score,
      tiuScore: r.categories.TIU.score,
      tkpScore: r.categories.TKP.score,
    })
  );

  function handleDownloadCert(cert: DigitalCertificate) {
    const svg = renderCertificateSvg(cert);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cert.verificationId}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    const needle = verifyQuery.trim().toUpperCase();
    if (!needle) return;
    const found = certs.find((c) => c.verificationId === needle);
    setVerifyResult(found || 'NOT_FOUND');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF]">
            Peringkat Hasil Nyata · Sertifikat Digital Terverifikasi
          </p>
          <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
            Tryout Nasional & Sertifikat
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Ikuti paket simulasi terjadwal, evaluasi skor CAT, dan unduh sertifikat partisipasi LulusAja.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 self-start">
          {[
            { id: 'ALL', label: 'Semua' },
            { id: 'FREE', label: 'Gratis' },
            { id: 'SPECIAL', label: 'Spesialis' },
            { id: 'PREMIUM', label: 'Premium' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                filter === t.id
                  ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-[#F8FAFC]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scheduled Tryout Events */}
      {events.length > 0 && (
        <section className="rounded-2xl border border-[#99F6E4] dark:border-[#115E59] bg-[#F0FDFA] dark:bg-[#0F766E]/20 p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" />
            Agenda Tryout Terjadwal
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {events.filter((ev) => ev.isActive).map((ev) => (
              <div key={ev.id} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">{ev.scheduleLabel}</p>
                  <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">{ev.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{ev.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onStartPackage(ev.packageId)}
                  className="self-start rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  Mulai Tryout
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Package Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {visiblePackages.map((pkg) => (
          <div
            key={pkg.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between"
          >
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                {pkg.type} · {pkg.categoryFocus} · {pkg.scheduleLabel}
              </p>
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-2">{pkg.title}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
                {pkg.description}
              </p>
              <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                TWK {pkg.countsByCategory.TWK} · TIU {pkg.countsByCategory.TIU} · TKP {pkg.countsByCategory.TKP}
              </p>
            </div>
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {pkg.durationMinutes} menit · Maks {pkg.maxAttempts}x coba
              </span>
              <button
                type="button"
                onClick={() => onStartPackage(pkg.id)}
                className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-4 py-2 text-xs font-semibold text-white"
              >
                Ikuti Tryout
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Digital Certificates Section */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-navy-900 dark:text-white flex items-center gap-2">
            <Award className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
            Sertifikat Digital Saya
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {CERTIFICATE_DISCLAIMER}
          </p>
        </div>

        {certs.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            Selesaikan minimal satu simulasi CAT atau tryout untuk menghasilkan sertifikat capaian digital beserta ID verifikasi.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {certs.map((c) => (
              <div key={c.verificationId} className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-sm text-navy-900 dark:text-white">
                    {c.eventTitle}
                  </p>
                  <p className="text-slate-500 tabular-nums mt-0.5">
                    Skor {c.totalScore}/{c.maxScore} · ID: <span className="font-mono">{c.verificationId}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadCert(c)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh Sertifikat SVG
                </button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleVerify} className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={verifyQuery}
              onChange={(e) => setVerifyQuery(e.target.value)}
              placeholder="Cek ID verifikasi sertifikat (contoh: LA-CERT-2026-...)"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-8 pr-3 py-1.5 text-xs font-mono"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            Verifikasi ID
          </button>
        </form>
        {verifyResult && (
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {verifyResult === 'NOT_FOUND'
              ? 'ID sertifikat tidak ditemukan pada riwayat perangkat ini.'
              : `Terverifikasi: ${verifyResult.participantName} — ${verifyResult.eventTitle} (Skor ${verifyResult.totalScore}/${verifyResult.maxScore}).`}
          </p>
        )}
      </section>
    </div>
  );
}
