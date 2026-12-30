import crypto from 'node:crypto';

export type SourceRetrievalStatus =
  | 'source_reachable'
  | 'content_retrieved'
  | 'new_document_detected'
  | 'pending_verification'
  | 'verified'
  | 'retrieval_failed';

export interface MonitoredSourceConfig {
  id: string;
  name: string;
  url: string;
  allowedHost: string;
}

export interface SourceSnapshotRecord {
  sourceId: string;
  name: string;
  url: string;
  status: SourceRetrievalStatus;
  httpStatus?: number;
  contentHash?: string;
  previousHash?: string;
  extractedTitles: string[];
  extractedRegulationRefs: string[];
  extractedDates: string[];
  changeDetected: boolean;
  checkedAt: string;
  note: string;
}

const MAX_RESPONSE_BYTES = 512 * 1024;
const FETCH_TIMEOUT_MS = 5000;

export const ALLOWED_OFFICIAL_SOURCES: MonitoredSourceConfig[] = [
  { id: 'bkn', name: 'Portal Utama BKN RI', url: 'https://www.bkn.go.id/', allowedHost: 'www.bkn.go.id' },
  { id: 'bkn-pengumuman', name: 'Pengumuman Jadwal CPNS (BKN)', url: 'https://www.bkn.go.id/category/publikasi/pengumuman/', allowedHost: 'www.bkn.go.id' },
  { id: 'jdih-menpan', name: 'JDIH Kementerian PAN-RB', url: 'https://jdih.menpan.go.id/', allowedHost: 'jdih.menpan.go.id' },
  { id: 'jdih-bkn', name: 'JDIH BKN RI', url: 'https://jdih.bkn.go.id/', allowedHost: 'jdih.bkn.go.id' },
  { id: 'menpan', name: 'Portal Kementerian PAN-RB', url: 'https://www.menpan.go.id/', allowedHost: 'www.menpan.go.id' },
  { id: 'sscasn', name: 'Portal Pendaftaran SSCASN BKN', url: 'https://sscasn.bkn.go.id/', allowedHost: 'sscasn.bkn.go.id' },
  { id: 'cat-bkn', name: 'Portal & Simulasi CAT BKN', url: 'https://cat.bkn.go.id/', allowedHost: 'cat.bkn.go.id' },
  { id: 'sertificat-bkn', name: 'Sertifikat Nilai SKD CAT BKN', url: 'https://sertificat.bkn.go.id/', allowedHost: 'sertificat.bkn.go.id' },
  { id: 'helpdesk-sscasn', name: 'Helpdesk SSCASN BKN', url: 'https://helpdesk-sscasn.bkn.go.id/', allowedHost: 'helpdesk-sscasn.bkn.go.id' },
  { id: 'support-siasn', name: 'Helpdesk SIASN BKN', url: 'https://support-siasn.bkn.go.id/', allowedHost: 'support-siasn.bkn.go.id' },
  { id: 'lapor', name: 'SP4N-LAPOR! Nasional', url: 'https://www.lapor.go.id/', allowedHost: 'www.lapor.go.id' },
];

export function isAllowedOfficialUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_OFFICIAL_SOURCES.some((s) => s.allowedHost === host);
  } catch {
    return false;
  }
}

export function extractDocumentSignals(html: string): {
  titles: string[];
  regulationRefs: string[];
  dates: string[];
  normalizedHash: string;
} {
  // Strip scripts, styles, and tags safely using text extraction (no HTML execution)
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  const titleMatches: string[] = [];
  const titleTagMatch = cleaned.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (titleTagMatch?.[1]) {
    const t = titleTagMatch[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (t) titleMatches.push(t.slice(0, 140));
  }

  const headingRegex = /<(?:h1|h2|h3)[^>]*>([\s\S]*?)<\/(?:h1|h2|h3)>/gi;
  let hm: RegExpExecArray | null;
  while ((hm = headingRegex.exec(cleaned)) !== null && titleMatches.length < 6) {
    const txt = hm[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (txt.length >= 12 && txt.length <= 160 && /cpns|skd|casn|asn|seleksi|panrb|bkn|pengadaan/i.test(txt)) {
      if (!titleMatches.includes(txt)) titleMatches.push(txt);
    }
  }

  const plainText = cleaned.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

  const regRegex = /(?:KepmenPANRB|PermenPANRB|Peraturan Menteri|Keputusan Menteri)\s+(?:Nomor|No\.?)\s*\d+\s+Tahun\s+202\d/gi;
  const regSet = new Set<string>();
  let rm: RegExpExecArray | null;
  while ((rm = regRegex.exec(plainText)) !== null && regSet.size < 8) {
    regSet.add(rm[0].replace(/\s+/g, ' ').trim());
  }

  const dateRegex = /\b(\d{1,2}\s+(?:Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\s+202\d|202\d-\d{2}-\d{2})\b/gi;
  const dateSet = new Set<string>();
  let dm: RegExpExecArray | null;
  while ((dm = dateRegex.exec(plainText)) !== null && dateSet.size < 6) {
    dateSet.add(dm[0]);
  }

  const fingerprintInput = JSON.stringify({
    titles: titleMatches,
    regs: Array.from(regSet).sort(),
    dates: Array.from(dateSet).sort(),
  });
  const normalizedHash = crypto.createHash('sha256').update(fingerprintInput).digest('hex').slice(0, 16);

  return {
    titles: titleMatches,
    regulationRefs: Array.from(regSet),
    dates: Array.from(dateSet),
    normalizedHash,
  };
}

export async function retrieveOfficialSourceSnapshot(
  source: MonitoredSourceConfig,
  previous?: SourceSnapshotRecord
): Promise<SourceSnapshotRecord> {
  const checkedAt = new Date().toISOString();
  if (!isAllowedOfficialUrl(source.url)) {
    return {
      sourceId: source.id,
      name: source.name,
      url: source.url,
      status: 'retrieval_failed',
      extractedTitles: [],
      extractedRegulationRefs: [],
      extractedDates: [],
      changeDetected: false,
      checkedAt,
      note: 'URL ditolak karena berada di luar daftar domain resmi pemerintah (.go.id).',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(source.url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'LulusAja-OfficialSourceMonitor/2.0 (Educational Compliance Check)',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9',
      },
    });
    clearTimeout(timer);

    if (!res.ok) {
      return {
        sourceId: source.id,
        name: source.name,
        url: source.url,
        status: res.status < 500 ? 'source_reachable' : 'retrieval_failed',
        httpStatus: res.status,
        extractedTitles: [],
        extractedRegulationRefs: [],
        extractedDates: [],
        changeDetected: false,
        checkedAt,
        note:
          res.status === 403 || res.status === 401
            ? `Situs merespons HTTP ${res.status} (pembatasan akses otomatis). LulusAja tidak melewati pembatasan akses; verifikasi manual diperlukan.`
            : `Situs merespons HTTP ${res.status}. Konten belum dapat diekstrak secara otomatis.`,
      };
    }

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('html') && !contentType.includes('xml') && !contentType.includes('text')) {
      return {
        sourceId: source.id,
        name: source.name,
        url: source.url,
        status: 'source_reachable',
        httpStatus: res.status,
        extractedTitles: [],
        extractedRegulationRefs: [],
        extractedDates: [],
        changeDetected: false,
        checkedAt,
        note: `Sumber terjangkau (HTTP ${res.status}), tipe konten "${contentType}" bukan dokumen teks/HTML.`,
      };
    }

    const rawBuffer = await res.arrayBuffer();
    const sliced = rawBuffer.byteLength > MAX_RESPONSE_BYTES ? rawBuffer.slice(0, MAX_RESPONSE_BYTES) : rawBuffer;
    const htmlText = new TextDecoder('utf-8', { fatal: false }).decode(sliced);
    const signals = extractDocumentSignals(htmlText);

    const prevHash = previous?.contentHash;
    const changed = Boolean(prevHash && prevHash !== signals.normalizedHash);
    const hasNewRef = signals.regulationRefs.length > 0 && changed;

    return {
      sourceId: source.id,
      name: source.name,
      url: source.url,
      status: hasNewRef ? 'new_document_detected' : changed ? 'pending_verification' : 'content_retrieved',
      httpStatus: res.status,
      contentHash: signals.normalizedHash,
      previousHash: prevHash,
      extractedTitles: signals.titles,
      extractedRegulationRefs: signals.regulationRefs,
      extractedDates: signals.dates,
      changeDetected: changed,
      checkedAt,
      note: hasNewRef
        ? 'Perubahan referensi regulasi terdeteksi dibandingkan hash sebelumnya — menunggu verifikasi manual editor.'
        : changed
          ? 'Perubahan isi halaman terdeteksi — menunggu verifikasi manual editor.'
          : 'Konten publik berhasil diambil dan di-hash; tidak ada perubahan dokumen baru terdeteksi.',
    };
  } catch (err) {
    clearTimeout(timer);
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      sourceId: source.id,
      name: source.name,
      url: source.url,
      status: 'retrieval_failed',
      extractedTitles: [],
      extractedRegulationRefs: [],
      extractedDates: [],
      changeDetected: false,
      checkedAt,
      note: isAbort
        ? 'Koneksi melewati batas waktu (timeout 5 detik).'
        : 'Gagal mengambil konten dari portal resmi. Tidak ada informasi resmi yang direka.',
    };
  }
}

/**
 * In-memory distributed-ready job lock helper with TTL expiration
 * so overlapping scheduled executions are blocked cleanly.
 */
export interface JobLockRecord {
  jobName: string;
  lockedAtMs: number;
  expiresAtMs: number;
  owner: string;
}

const activeJobLocks = new Map<string, JobLockRecord>();

export function acquireJobLock(jobName: string, owner: string, ttlMs: number = 120_000): boolean {
  const now = Date.now();
  const existing = activeJobLocks.get(jobName);
  if (existing && existing.expiresAtMs > now) {
    return false;
  }
  activeJobLocks.set(jobName, {
    jobName,
    lockedAtMs: now,
    expiresAtMs: now + ttlMs,
    owner,
  });
  return true;
}

export function releaseJobLock(jobName: string): void {
  activeJobLocks.delete(jobName);
}

export function listActiveJobLocks(): JobLockRecord[] {
  const now = Date.now();
  for (const [k, v] of activeJobLocks.entries()) {
    if (v.expiresAtMs <= now) activeJobLocks.delete(k);
  }
  return Array.from(activeJobLocks.values());
}
