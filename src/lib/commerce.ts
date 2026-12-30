/**
 * LulusAja V5 — Commercial Plans, Invoice State Machine, Proof Validation & CSV Export
 * Pure deterministic module shared between backend (server.ts) and frontend UI.
 * Never fabricates QRIS codes, bank account numbers, or payment approvals.
 */

export type PlanTierId = 'FREE' | 'PREMIUM' | 'PRO_AI' | 'SUPER_ADMIN';
export type BillingDurationDays = 0 | 30 | 90 | 365;

export interface PlanPricingOption {
  durationDays: BillingDurationDays;
  label: string;
  priceIdr: number;
  promoPriceIdr?: number | null;
  active: boolean;
}

export interface SubscriptionPlanConfig {
  id: PlanTierId;
  name: string;
  tagline: string;
  description: string;
  badgeText?: string | null;
  dailyAiLimit: number;
  dailyQuestionLimit?: number | null; // null or undefined = unlimited
  isActive?: boolean;
  benefits: string[];
  options: PlanPricingOption[];
  isOwnerOnly?: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface BankTransferAccountConfig {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  enabled: boolean;
}

export interface PaymentSettingsConfig {
  merchantName: string;
  qrisEnabled: boolean;
  qrisImageUrl: string | null; // Owner must upload original merchant QRIS image; never auto-generated
  qrisNote: string;
  bankTransferEnabled: boolean;
  bankAccounts: BankTransferAccountConfig[];
  invoiceExpiryHours: number;
  updatedAt: string;
  updatedBy: string;
}

export type InvoiceStatus =
  | 'Pending Payment'
  | 'Awaiting Verification'
  | 'Approved'
  | 'Rejected'
  | 'Expired'
  | 'Cancelled'
  | 'Refunded';

export type PaymentMethodId = 'qris' | 'bank_transfer';

export interface PaymentProofRecord {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  uploadedAt: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  userId: string;
  userEmail: string;
  userName: string;
  planId: 'PREMIUM' | 'PRO_AI';
  planNameSnapshot: string;
  durationDaysSnapshot: 30 | 90 | 365;
  amountIdr: number; // Locked snapshot at creation time — price edits never alter existing invoices
  originalAmountIdr: number;
  discountAppliedIdr: number;
  paymentMethod: PaymentMethodId;
  merchantNameSnapshot: string;
  status: InvoiceStatus;
  merchantTransactionRef?: string;
  proof?: PaymentProofRecord;
  adminNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  activatedEntitlement?: {
    tier: 'PREMIUM' | 'PRO_AI';
    startsAt: string;
    expiresAt: string;
    durationDays: 30 | 90 | 365;
    lockedAmountIdr: number;
  };
  createdAt: string;
  expiresAt: string;
  updatedAt: string;
}

export interface UserSubscriptionEntitlement {
  userId: string;
  tier: 'PREMIUM' | 'PRO_AI';
  invoiceId: string;
  invoiceNumber: string;
  startsAt: string;
  expiresAt: string;
  lockedAmountIdr: number;
  durationDays: 30 | 90 | 365;
  status: 'active' | 'refunded' | 'expired';
  updatedAt: string;
}

export const ALLOWED_PROOF_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'application/pdf',
]);

export const MAX_PROOF_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

export function createDefaultPlansConfig(): SubscriptionPlanConfig[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'FREE',
      name: 'Gratis',
      tagline: 'Mulai belajar SKD dari nol tanpa biaya',
      description: 'Cocok untuk peserta pemula yang ingin mengenal format soal TWK, TIU, dan TKP.',
      badgeText: null,
      dailyAiLimit: 0,
      dailyQuestionLimit: 10,
      isActive: true,
      benefits: [
        'Maksimal 10 soal latihan per hari',
        'Akses materi dasar TWK, TIU, dan TKP',
        'Latihan soal TWK, TIU, dan TKP terbatas',
        'Pembahasan dasar & riwayat pengerjaan',
        'Statistik belajar dasar',
      ],
      options: [{ durationDays: 0, label: 'Permanen', priceIdr: 0, active: true }],
      updatedAt: now,
      updatedBy: 'Sistem',
    },
    {
      id: 'PREMIUM',
      name: 'Premium',
      tagline: 'Paket lengkap latihan & simulasi CAT penuh',
      description: 'Latihan tanpa batas harian, bank soal Premium lengkap, simulasi CAT 110 soal, dan analitik mendalam.',
      badgeText: 'REKOMENDASI',
      dailyAiLimit: 0,
      dailyQuestionLimit: null,
      isActive: true,
      benefits: [
        'Latihan soal harian tanpa batas',
        'Akses seluruh bank soal Premium',
        'Simulasi CAT lengkap (termasuk 110 soal)',
        'Tryout Premium & pembahasan lengkap',
        'Analisis kemampuan mendalam',
        'Buku Kesalahan & rekomendasi belajar personal',
      ],
      options: [
        { durationDays: 30, label: '30 Hari', priceIdr: 49000, promoPriceIdr: null, active: true },
        { durationDays: 90, label: '90 Hari', priceIdr: 119000, promoPriceIdr: null, active: true },
        { durationDays: 365, label: '365 Hari', priceIdr: 349000, promoPriceIdr: null, active: true },
      ],
      updatedAt: now,
      updatedBy: 'Sistem',
    },
    {
      id: 'PRO_AI',
      name: 'Pro AI',
      tagline: 'Seluruh akses Premium dengan pendamping AI Tutor',
      description: 'Gabungan seluruh akses Premium ditambah AI Tutor Gemini, analisis kelemahan AI, dan rencana belajar personal.',
      badgeText: null,
      dailyAiLimit: 30,
      dailyQuestionLimit: null,
      isActive: true,
      benefits: [
        'Seluruh fitur paket Premium',
        'AI Tutor Gemini sesuai kuota harian',
        'Analisis kelemahan otomatis berbasis AI',
        'Rencana belajar personal adaptif',
        'Rekomendasi soal serupa sesuai kuota',
      ],
      options: [
        { durationDays: 30, label: '30 Hari', priceIdr: 89000, promoPriceIdr: null, active: true },
        { durationDays: 90, label: '90 Hari', priceIdr: 219000, promoPriceIdr: null, active: true },
        { durationDays: 365, label: '365 Hari', priceIdr: 599000, promoPriceIdr: null, active: true },
      ],
      updatedAt: now,
      updatedBy: 'Sistem',
    },
    {
      id: 'SUPER_ADMIN',
      name: 'Owner Lifetime',
      tagline: 'Akses penuh permanen khusus pemilik platform',
      description: 'Hak istimewa permanen tanpa biaya langganan untuk seluruh fitur saat ini dan masa depan.',
      badgeText: null,
      dailyAiLimit: 200,
      dailyQuestionLimit: null,
      isActive: true,
      benefits: [
        'Seluruh fitur Gratis, Premium, dan Pro AI selamanya',
        'Panel Kontrol Owner, Manajemen Pembayaran, dan Bank Soal',
        'Mode Peserta, Kembali ke Admin, dan Pratinjau Paket',
        'Bebas biaya langganan (Rp0) & tanpa kedaluwarsa',
      ],
      options: [{ durationDays: 0, label: 'Permanen', priceIdr: 0, active: true }],
      isOwnerOnly: true,
      updatedAt: now,
      updatedBy: 'Sistem',
    },
  ];
}

export function createDefaultPaymentConfig(): PaymentSettingsConfig {
  return {
    merchantName: 'Safrizal',
    qrisEnabled: false,
    qrisImageUrl: null,
    qrisNote:
      'Unggah gambar QRIS merchant asli (Merchant: Safrizal) melalui panel Pembayaran & Langganan. Jangan pernah membuat atau memodifikasi kode QR pembayaran.',
    bankTransferEnabled: false,
    bankAccounts: [],
    invoiceExpiryHours: 24,
    updatedAt: new Date().toISOString(),
    updatedBy: 'Sistem',
  };
}

export function formatRupiah(amount: number): string {
  return `Rp${Math.max(0, Math.round(amount)).toLocaleString('id-ID')}`;
}

export function computeEffectivePlanPrice(
  plans: SubscriptionPlanConfig[],
  planId: 'PREMIUM' | 'PRO_AI',
  durationDays: 30 | 90 | 365
): {
  plan: SubscriptionPlanConfig;
  option: PlanPricingOption;
  originalAmountIdr: number;
  amountIdr: number;
  discountAppliedIdr: number;
} | null {
  const plan = plans.find((p) => p.id === planId);
  if (!plan) return null;
  const option = plan.options.find((o) => o.durationDays === durationDays && o.active);
  if (!option) return null;
  const originalAmountIdr = Math.max(0, Math.round(option.priceIdr));
  const promo =
    typeof option.promoPriceIdr === 'number' && option.promoPriceIdr >= 0 && option.promoPriceIdr < originalAmountIdr
      ? Math.round(option.promoPriceIdr)
      : null;
  const amountIdr = promo ?? originalAmountIdr;
  return {
    plan,
    option,
    originalAmountIdr,
    amountIdr,
    discountAppliedIdr: originalAmountIdr - amountIdr,
  };
}

export function isPaymentMethodReady(
  config: PaymentSettingsConfig,
  method: PaymentMethodId
): { ready: boolean; reason?: string } {
  if (method === 'qris') {
    if (!config.qrisEnabled || !config.qrisImageUrl || config.qrisImageUrl.trim().length === 0) {
      return {
        ready: false,
        reason:
          'QRIS belum dikonfigurasi oleh pemilik. Unggah gambar QRIS merchant asli (Safrizal) di panel Pembayaran & Langganan terlebih dahulu.',
      };
    }
    return { ready: true };
  }
  const activeBanks = config.bankAccounts.filter(
    (b) => b.enabled && b.bankName.trim() && b.accountNumber.trim() && b.accountHolder.trim()
  );
  if (!config.bankTransferEnabled || activeBanks.length === 0) {
    return {
      ready: false,
      reason: 'Transfer bank belum dikonfigurasi atau belum memiliki rekening aktif.',
    };
  }
  return { ready: true };
}

export function validatePaymentProofUpload(input: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
}): { valid: boolean; error?: string } {
  const mime = String(input.mimeType || '').toLowerCase().trim();
  if (!ALLOWED_PROOF_MIME_TYPES.has(mime)) {
    return {
      valid: false,
      error: 'Format bukti pembayaran harus berupa gambar PNG, JPG, WebP, atau dokumen PDF.',
    };
  }
  if (!Number.isFinite(input.sizeBytes) || input.sizeBytes <= 0) {
    return { valid: false, error: 'Ukuran file bukti pembayaran tidak valid.' };
  }
  if (input.sizeBytes > MAX_PROOF_SIZE_BYTES) {
    return { valid: false, error: 'Ukuran bukti pembayaran melebihi batas maksimum 2 MB.' };
  }
  const trimmedData = String(input.dataUrl || '').trim();
  const expectedPrefix = `data:${mime === 'image/jpg' ? 'image/jpeg' : mime};base64,`;
  const altPrefix = `data:${mime};base64,`;
  if (!trimmedData.startsWith(expectedPrefix) && !trimmedData.startsWith(altPrefix)) {
    return { valid: false, error: 'Header data file tidak cocok dengan tipe MIME yang dikirim.' };
  }
  return { valid: true };
}

export function generateInvoiceNumber(now: Date, sequenceSuffix: string): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `INV-LA-${y}${m}${d}-${sequenceSuffix.toUpperCase()}`;
}

export function isValidInvoiceTransition(from: InvoiceStatus, to: InvoiceStatus): boolean {
  const allowed: Record<InvoiceStatus, InvoiceStatus[]> = {
    'Pending Payment': ['Awaiting Verification', 'Expired', 'Cancelled'],
    'Awaiting Verification': ['Approved', 'Rejected', 'Cancelled'],
    Approved: ['Refunded'],
    Rejected: ['Awaiting Verification', 'Cancelled'],
    Expired: [],
    Cancelled: [],
    Refunded: [],
  };
  return allowed[from]?.includes(to) ?? false;
}

export function evaluateInvoiceTransition(params: {
  invoice: InvoiceRecord;
  targetStatus: InvoiceStatus;
  existingInvoices: InvoiceRecord[];
  merchantTransactionRef?: string;
  adminNote?: string;
  actor: string;
  now?: Date;
}): {
  ok: boolean;
  error?: string;
  updatedInvoice?: InvoiceRecord;
  entitlement?: UserSubscriptionEntitlement;
} {
  const now = params.now ?? new Date();
  const nowIso = now.toISOString();
  const inv = params.invoice;

  if (!isValidInvoiceTransition(inv.status, params.targetStatus)) {
    return {
      ok: false,
      error: `Perubahan status dari "${inv.status}" ke "${params.targetStatus}" tidak diizinkan.`,
    };
  }

  const normalizedRef = params.merchantTransactionRef?.trim();
  if (params.targetStatus === 'Approved') {
    if (normalizedRef) {
      const duplicate = params.existingInvoices.find(
        (other) =>
          other.id !== inv.id &&
          other.merchantTransactionRef &&
          other.merchantTransactionRef.toLowerCase() === normalizedRef.toLowerCase() &&
          other.status === 'Approved'
      );
      if (duplicate) {
        return {
          ok: false,
          error: `Nomor referensi transaksi merchant "${normalizedRef}" sudah pernah digunakan pada invoice ${duplicate.invoiceNumber}.`,
        };
      }
    }
    const expiresDate = new Date(now.getTime() + inv.durationDaysSnapshot * 24 * 60 * 60 * 1000);
    const entitlement: UserSubscriptionEntitlement = {
      userId: inv.userId,
      tier: inv.planId,
      invoiceId: inv.id,
      invoiceNumber: inv.invoiceNumber,
      startsAt: nowIso,
      expiresAt: expiresDate.toISOString(),
      lockedAmountIdr: inv.amountIdr,
      durationDays: inv.durationDaysSnapshot,
      status: 'active',
      updatedAt: nowIso,
    };
    return {
      ok: true,
      updatedInvoice: {
        ...inv,
        status: 'Approved',
        merchantTransactionRef: normalizedRef || inv.merchantTransactionRef,
        adminNote: params.adminNote?.trim() || inv.adminNote,
        reviewedBy: params.actor,
        reviewedAt: nowIso,
        updatedAt: nowIso,
        activatedEntitlement: {
          tier: inv.planId,
          startsAt: nowIso,
          expiresAt: expiresDate.toISOString(),
          durationDays: inv.durationDaysSnapshot,
          lockedAmountIdr: inv.amountIdr,
        },
      },
      entitlement,
    };
  }

  if (params.targetStatus === 'Refunded') {
    return {
      ok: true,
      updatedInvoice: {
        ...inv,
        status: 'Refunded',
        adminNote: params.adminNote?.trim() || inv.adminNote,
        reviewedBy: params.actor,
        reviewedAt: nowIso,
        updatedAt: nowIso,
      },
      entitlement: inv.activatedEntitlement
        ? {
            userId: inv.userId,
            tier: inv.planId,
            invoiceId: inv.id,
            invoiceNumber: inv.invoiceNumber,
            startsAt: inv.activatedEntitlement.startsAt,
            expiresAt: nowIso,
            lockedAmountIdr: inv.amountIdr,
            durationDays: inv.durationDaysSnapshot,
            status: 'refunded',
            updatedAt: nowIso,
          }
        : undefined,
    };
  }

  return {
    ok: true,
    updatedInvoice: {
      ...inv,
      status: params.targetStatus,
      merchantTransactionRef: normalizedRef || inv.merchantTransactionRef,
      adminNote: params.adminNote?.trim() || inv.adminNote,
      reviewedBy: params.actor,
      reviewedAt: nowIso,
      updatedAt: nowIso,
    },
  };
}

function csvCell(val: string | number | null | undefined): string {
  const s = String(val ?? '');
  // Guard against spreadsheet formula injection (=, +, -, @)
  const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function exportInvoicesToCsv(invoices: InvoiceRecord[]): string {
  const header = [
    'Nomor Invoice',
    'Tanggal',
    'Nama Peserta',
    'Email',
    'Paket',
    'Durasi (Hari)',
    'Nominal (IDR)',
    'Metode',
    'Referensi Merchant',
    'Status',
    'Peninjau',
  ];
  const rows = invoices.map((inv) => [
    csvCell(inv.invoiceNumber),
    csvCell(inv.createdAt),
    csvCell(inv.userName),
    csvCell(inv.userEmail),
    csvCell(inv.planNameSnapshot),
    csvCell(inv.durationDaysSnapshot),
    csvCell(inv.amountIdr),
    csvCell(inv.paymentMethod === 'qris' ? 'QRIS' : 'Transfer Bank'),
    csvCell(inv.merchantTransactionRef || ''),
    csvCell(inv.status),
    csvCell(inv.reviewedBy || ''),
  ]);
  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
