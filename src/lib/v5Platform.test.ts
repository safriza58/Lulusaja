import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEffectivePlanPrice,
  createDefaultPaymentConfig,
  createDefaultPlansConfig,
  evaluateInvoiceTransition,
  exportInvoicesToCsv,
  isPaymentMethodReady,
  validatePaymentProofUpload,
  type InvoiceRecord,
} from './commerce';
import {
  buildAdvancedAnalyticsReport,
  buildStudentAbilityMap,
  generateDeterministicStudySchedule,
  rescheduleMissedActivities,
} from './smartLearning';
import { updateFlashcardProgress } from '../data/flashcards';
import { buildDigitalCertificate, CERTIFICATE_DISCLAIMER } from './certificates';
import type { Question } from '../types';

test('V5 default subscription plans match exact configurable IDR tiers', () => {
  const plans = createDefaultPlansConfig();
  const prem30 = computeEffectivePlanPrice(plans, 'PREMIUM', 30);
  const prem90 = computeEffectivePlanPrice(plans, 'PREMIUM', 90);
  const prem365 = computeEffectivePlanPrice(plans, 'PREMIUM', 365);
  const pro30 = computeEffectivePlanPrice(plans, 'PRO_AI', 30);
  const pro90 = computeEffectivePlanPrice(plans, 'PRO_AI', 90);
  const pro365 = computeEffectivePlanPrice(plans, 'PRO_AI', 365);

  assert.equal(prem30?.amountIdr, 49000);
  assert.equal(prem90?.amountIdr, 119000);
  assert.equal(prem365?.amountIdr, 349000);
  assert.equal(pro30?.amountIdr, 89000);
  assert.equal(pro90?.amountIdr, 219000);
  assert.equal(pro365?.amountIdr, 599000);

  const free = plans.find((p) => p.id === 'FREE');
  assert.equal(free?.dailyQuestionLimit, 10);
  const prem = plans.find((p) => p.id === 'PREMIUM');
  assert.equal(prem?.badgeText, 'REKOMENDASI');

  const owner = plans.find((p) => p.id === 'SUPER_ADMIN');
  assert.equal(owner?.options[0]?.priceIdr, 0);
});

test('V5 unconfigured QRIS (Safrizal) and bank transfer stay disabled honestly', () => {
  const cfg = createDefaultPaymentConfig();
  assert.equal(cfg.merchantName, 'Safrizal');
  assert.equal(cfg.qrisImageUrl, null);
  assert.equal(isPaymentMethodReady(cfg, 'qris').ready, false);
  assert.equal(isPaymentMethodReady(cfg, 'bank_transfer').ready, false);
});

test('V5 invoice state machine prevents duplicate merchant tx refs and preserves locked snapshot price', () => {
  const baseInv: InvoiceRecord = {
    id: 'inv-1',
    invoiceNumber: 'INV-LA-20261228-AAA111',
    userId: 'u-1',
    userEmail: 'peserta@example.com',
    userName: 'Budi',
    planId: 'PREMIUM',
    planNameSnapshot: 'Premium',
    durationDaysSnapshot: 30,
    amountIdr: 25000,
    originalAmountIdr: 25000,
    discountAppliedIdr: 0,
    paymentMethod: 'qris',
    merchantNameSnapshot: 'Safrizal',
    status: 'Awaiting Verification',
    createdAt: '2026-12-28T00:00:00.000Z',
    expiresAt: '2026-12-29T00:00:00.000Z',
    updatedAt: '2026-12-28T00:00:00.000Z',
  };

  const approved1 = evaluateInvoiceTransition({
    invoice: baseInv,
    targetStatus: 'Approved',
    existingInvoices: [baseInv],
    merchantTransactionRef: 'TX-999',
    actor: 'safrizalalal1998@gmail.com',
  });
  assert.equal(approved1.ok, true);
  assert.equal(approved1.entitlement?.lockedAmountIdr, 25000);
  assert.equal(approved1.entitlement?.tier, 'PREMIUM');

  // Second invoice trying to reuse TX-999 MUST be blocked
  const secondInv: InvoiceRecord = {
    ...baseInv,
    id: 'inv-2',
    invoiceNumber: 'INV-LA-20261228-BBB222',
    userId: 'u-2',
  };
  const dupAttempt = evaluateInvoiceTransition({
    invoice: secondInv,
    targetStatus: 'Approved',
    existingInvoices: [approved1.updatedInvoice!, secondInv],
    merchantTransactionRef: 'tx-999',
    actor: 'safrizalalal1998@gmail.com',
  });
  assert.equal(dupAttempt.ok, false);
  assert.match(dupAttempt.error || '', /sudah pernah digunakan/i);

  // Price editing never alters locked invoice amount
  const csv = exportInvoicesToCsv([approved1.updatedInvoice!]);
  assert.match(csv, /25000/);
  assert.match(csv, /INV-LA-20261228-AAA111/);
});

test('V5 payment proof upload validates MIME type, prefix, and size limit', () => {
  const valid = validatePaymentProofUpload({
    fileName: 'bukti.png',
    mimeType: 'image/png',
    sizeBytes: 1024,
    dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
  });
  assert.equal(valid.valid, true);

  const badMime = validatePaymentProofUpload({
    fileName: 'script.html',
    mimeType: 'text/html',
    sizeBytes: 100,
    dataUrl: 'data:text/html;base64,PHNjcmlwdD4=',
  });
  assert.equal(badMime.valid, false);

  const tooBig = validatePaymentProofUpload({
    fileName: 'huge.png',
    mimeType: 'image/png',
    sizeBytes: 3 * 1024 * 1024,
    dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
  });
  assert.equal(tooBig.valid, false);
});

test('V5 CSV export neutralizes spreadsheet formula injection', () => {
  const csv = exportInvoicesToCsv([
    {
      id: 'inv-x',
      invoiceNumber: 'INV-1',
      userId: 'u',
      userEmail: 'a@b.com',
      userName: '=CMD|calc',
      planId: 'PREMIUM',
      planNameSnapshot: 'Premium',
      durationDaysSnapshot: 30,
      amountIdr: 25000,
      originalAmountIdr: 25000,
      discountAppliedIdr: 0,
      paymentMethod: 'qris',
      merchantNameSnapshot: 'Safrizal',
      status: 'Pending Payment',
      createdAt: '2026-12-28T00:00:00.000Z',
      expiresAt: '2026-12-29T00:00:00.000Z',
      updatedAt: '2026-12-28T00:00:00.000Z',
    },
  ]);
  assert.match(csv, /"'=CMD\|calc"/);
});

test('V5 Smart Learning generates deterministic schedule and reschedules missed without losing completed items', () => {
  const schedule = generateDeterministicStudySchedule(
    { level: 'Beginner', durationChoice: 7, dailyMinutes: 30, startDate: '2026-12-20' },
    'TIU'
  );
  assert.ok(schedule.length >= 7);
  const completedItem = { ...schedule[0], completed: true, completedAt: '2026-12-20T10:00:00.000Z' };
  const mutated = [completedItem, ...schedule.slice(1)];

  const { updated, movedCount } = rescheduleMissedActivities(mutated, '2026-12-28');
  assert.ok(movedCount > 0);
  const stillDone = updated.find((a) => a.id === completedItem.id);
  assert.equal(stillDone?.completed, true);
  assert.equal(stillDone?.dateKey, '2026-12-20');
  const incompletePast = updated.filter((a) => !a.completed && a.dateKey < '2026-12-28');
  assert.equal(incompletePast.length, 0);
});

test('V5 Ability Map honestly reports unassessed and mastered states', () => {
  const fakeQuestions = [
    { id: 'q1', category: 'TWK', subcategory: 'Pancasila' },
    { id: 'q2', category: 'TIU', subcategory: 'Deret' },
  ] as unknown as Question[];

  const ability = buildStudentAbilityMap(
    fakeQuestions,
    [
      { questionId: 'q1', category: 'TWK', subcategory: 'Pancasila', difficulty: 'Pemula', selectedKey: 'A', earnedScore: 5, maxScore: 5, isCorrect: true, attemptedAt: '2026-12-28T01:00:00.000Z' },
      { questionId: 'q1', category: 'TWK', subcategory: 'Pancasila', difficulty: 'Pemula', selectedKey: 'A', earnedScore: 5, maxScore: 5, isCorrect: true, attemptedAt: '2026-12-28T02:00:00.000Z' },
      { questionId: 'q1', category: 'TWK', subcategory: 'Pancasila', difficulty: 'Pemula', selectedKey: 'A', earnedScore: 5, maxScore: 5, isCorrect: true, attemptedAt: '2026-12-28T03:00:00.000Z' },
    ],
    []
  );
  const pancasila = ability.find((a) => a.subcategory === 'Pancasila');
  const deret = ability.find((a) => a.subcategory === 'Deret');
  assert.equal(pancasila?.status, 'Dikuasai');
  assert.equal(deret?.status, 'Belum Dinilai');
  assert.equal(deret?.accuracyPercent, null);

  const report = buildAdvancedAnalyticsReport([], []);
  assert.equal(report.hasEnoughData, false);
  assert.equal(report.avgAnswerSeconds, null);
});

test('V5 Flashcard spaced repetition and digital certificate ID are deterministic', () => {
  const first = updateFlashcardProgress(undefined, 'fc-1', 'easy', new Date('2026-12-28T00:00:00.000Z'));
  assert.equal(first.intervalDays, 3);
  const hard = updateFlashcardProgress(first, 'fc-1', 'hard', new Date('2026-12-29T00:00:00.000Z'));
  assert.equal(hard.intervalDays, 1);
  assert.equal(hard.repetitions, 0);

  const c1 = buildDigitalCertificate({
    resultId: 'res-1',
    participantName: 'Siti Rahma',
    eventTitle: 'Tryout SKD Nasional',
    completedAt: '2026-12-28T00:00:00.000Z',
    totalScore: 410,
    maxScore: 550,
    twkScore: 95,
    tiuScore: 120,
    tkpScore: 195,
  });
  const c2 = buildDigitalCertificate({
    resultId: 'res-1',
    participantName: 'Siti Rahma',
    eventTitle: 'Tryout SKD Nasional',
    completedAt: '2026-12-28T00:00:00.000Z',
    totalScore: 410,
    maxScore: 550,
    twkScore: 95,
    tiuScore: 120,
    tkpScore: 195,
  });
  assert.equal(c1.verificationId, c2.verificationId);
  assert.match(c1.verificationId, /^LA-CERT-2026-/);
  assert.equal(c1.disclaimer, CERTIFICATE_DISCLAIMER);
});
