/**
 * LulusAja V5 — Deterministic Digital Certificate Generator & Verification ID
 * Explicitly disclaims that certificates are LulusAja participation/achievement records,
 * NOT official government qualifications.
 */

export interface DigitalCertificate {
  verificationId: string;
  participantName: string;
  eventTitle: string;
  completedAt: string;
  totalScore: number;
  maxScore: number;
  twkScore: number;
  tiuScore: number;
  tkpScore: number;
  disclaimer: string;
}

export const CERTIFICATE_DISCLAIMER =
  'Sertifikat ini merupakan bukti partisipasi dan capaian latihan di platform edukasi LulusAja, BUKAN dokumen kelulusan atau kualifikasi resmi pemerintah.';

function deterministicHashHex(input: string): string {
  // FNV-1a 32-bit deterministic hash (pure JS, safe in browser & Node)
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export function generateCertificateVerificationId(params: {
  resultId: string;
  participantName: string;
  completedAt: string;
  totalScore: number;
}): string {
  const year = params.completedAt.slice(0, 4) || '2026';
  const digest = deterministicHashHex(
    `${params.resultId}|${params.participantName.trim().toLowerCase()}|${params.completedAt}|${params.totalScore}`
  );
  return `LA-CERT-${year}-${digest}`;
}

export function buildDigitalCertificate(params: {
  resultId: string;
  participantName: string;
  eventTitle: string;
  completedAt: string;
  totalScore: number;
  maxScore: number;
  twkScore: number;
  tiuScore: number;
  tkpScore: number;
}): DigitalCertificate {
  return {
    verificationId: generateCertificateVerificationId(params),
    participantName: params.participantName.trim() || 'Peserta LulusAja',
    eventTitle: params.eventTitle,
    completedAt: params.completedAt,
    totalScore: params.totalScore,
    maxScore: params.maxScore,
    twkScore: params.twkScore,
    tiuScore: params.tiuScore,
    tkpScore: params.tkpScore,
    disclaimer: CERTIFICATE_DISCLAIMER,
  };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function renderCertificateSvg(cert: DigitalCertificate): string {
  const dateLabel = new Date(cert.completedAt).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 848" width="1200" height="848">
  <rect width="1200" height="848" fill="#F8FAFC"/>
  <rect x="32" y="32" width="1136" height="784" fill="#FFFFFF" stroke="#0F1F3D" stroke-width="6"/>
  <rect x="48" y="48" width="1104" height="752" fill="none" stroke="#1D4ED8" stroke-width="1.5"/>
  <text x="600" y="130" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="22" font-weight="700" fill="#1D4ED8" letter-spacing="4">LULUSAJA — PLATFORM PERSIAPAN CPNS</text>
  <text x="600" y="198" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="48" font-weight="800" fill="#0F1F3D">SERTIFIKAT CAPAIAN LATIHAN</text>
  <text x="600" y="255" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="20" fill="#475569">Diberikan kepada:</text>
  <text x="600" y="325" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="46" font-weight="700" fill="#0F1F3D">${escapeXml(cert.participantName)}</text>
  <line x1="280" y1="350" x2="920" y2="350" stroke="#CBD5E1" stroke-width="2"/>
  <text x="600" y="405" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="21" fill="#334155">Telah menyelesaikan simulasi</text>
  <text x="600" y="446" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="28" font-weight="700" fill="#1D4ED8">${escapeXml(cert.eventTitle)}</text>
  <g transform="translate(220, 495)">
    <rect width="760" height="120" rx="14" fill="#F1F5F9" stroke="#E2E8F0"/>
    <text x="100" y="46" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="14" fill="#64748B">TOTAL SKOR</text>
    <text x="100" y="88" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="34" font-weight="700" fill="#0F1F3D">${cert.totalScore}/${cert.maxScore}</text>
    <text x="290" y="46" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="14" fill="#64748B">TWK</text>
    <text x="290" y="88" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="30" font-weight="700" fill="#1D4ED8">${cert.twkScore}</text>
    <text x="470" y="46" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="14" fill="#64748B">TIU</text>
    <text x="470" y="88" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="30" font-weight="700" fill="#059669">${cert.tiuScore}</text>
    <text x="650" y="46" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="14" fill="#64748B">TKP</text>
    <text x="650" y="88" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="30" font-weight="700" fill="#D97706">${cert.tkpScore}</text>
  </g>
  <text x="600" y="675" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="18" fill="#475569">Tanggal Selesai: ${escapeXml(dateLabel)}</text>
  <text x="600" y="712" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="18" font-weight="700" fill="#0F1F3D">ID Verifikasi: ${escapeXml(cert.verificationId)}</text>
  <text x="600" y="768" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="13" fill="#64748B">${escapeXml(cert.disclaimer)}</text>
</svg>`;
}
