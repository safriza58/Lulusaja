import crypto from 'node:crypto';
import type { Express, Response } from 'express';
import { z } from 'zod';
import {
  attachOptionalAuth,
  requireAdmin,
  requireAuth,
  type AuthenticatedRequest,
} from '../security.ts';
import type { PersistentStore } from '../persistentStore.ts';
import {
  DEFAULT_INTELLIGENCE_TEST_VERSION,
  DEFAULT_IQ_VALIDATION_GATES,
  INTELLIGENCE_DIFFICULTY_BLUEPRINT,
  INTELLIGENCE_DOMAINS,
  INTELLIGENCE_DURATION_MINUTES_DEFAULT,
  INTELLIGENCE_RESULT_DISCLAIMER,
  INTELLIGENCE_TARGET_BANK_SIZE,
  INTELLIGENCE_TEST_TAGLINE,
  INTELLIGENCE_TEST_TITLE,
  areAllIqGatesSatisfied,
  evaluateIntelligenceAttempt,
  sanitizeIntelligenceQuestion,
} from '../../src/lib/intelligenceEngine.ts';
import type {
  IntelligenceAdminOverview,
  IntelligenceAnswerRecord,
  IntelligenceAttemptRecord,
  IntelligenceDifficulty,
  IntelligenceDomainId,
  IntelligenceQuestion,
} from '../../src/lib/intelligenceTypes.ts';

const DOMAIN_ORDER: Record<IntelligenceDomainId, number> = {
  logical: 0,
  numerical: 1,
  verbal: 2,
  visual: 3,
  memory: 4,
};

const safeAnswerSchema = z.object({
  questionId: z.string().min(1).max(64).regex(/^[a-zA-Z0-9_-]+$/),
  selectedOptionId: z.string().min(1).max(128).nullable(),
  flagged: z.boolean().default(false),
  timeSpentSeconds: z.number().min(0).max(18000).default(0),
  clientSeq: z.number().int().min(1).max(1_000_000),
  currentIndex: z.number().int().min(0).max(200).optional(),
});

const createQuestionSchema = z.object({
  id: z.string().min(3).max(64).regex(/^[a-zA-Z0-9_-]+$/).optional(),
  domain: z.enum(['logical', 'numerical', 'verbal', 'visual', 'memory']),
  question: z.string().trim().min(10).max(2000),
  options: z
    .array(
      z.object({
        key: z.enum(['A', 'B', 'C', 'D']),
        text: z.string().trim().min(1).max(500),
      })
    )
    .length(4),
  correctKey: z.enum(['A', 'B', 'C', 'D']),
  explanation: z.string().trim().min(5).max(2000),
  provisionalDifficulty: z.enum(['Mudah', 'Menengah', 'Sulit']),
  active: z.boolean().default(true),
  memoryStimulus: z
    .object({
      displaySeconds: z.number().int().min(3).max(15),
      instruction: z.string().trim().min(5).max(300),
      items: z.array(z.string().trim().min(1).max(60)).min(2).max(12),
      kind: z.enum(['sequence', 'pairs', 'grid']),
    })
    .optional(),
});

const patchQuestionSchema = z.object({
  domain: z.enum(['logical', 'numerical', 'verbal', 'visual', 'memory']).optional(),
  question: z.string().trim().min(10).max(2000).optional(),
  options: z
    .array(
      z.object({
        key: z.enum(['A', 'B', 'C', 'D']),
        text: z.string().trim().min(1).max(500),
      })
    )
    .length(4)
    .optional(),
  correctKey: z.enum(['A', 'B', 'C', 'D']).optional(),
  explanation: z.string().trim().min(5).max(2000).optional(),
  provisionalDifficulty: z.enum(['Mudah', 'Menengah', 'Sulit']).optional(),
  active: z.boolean().optional(),
  validationStatus: z
    .enum(['draft_uncalibrated', 'pilot_testing', 'calibrated', 'validated', 'archived'])
    .optional(),
});

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function canAccessAttempt(
  req: AuthenticatedRequest,
  attempt: IntelligenceAttemptRecord
): boolean {
  if (req.authUser?.isAdmin || req.authUser?.isSuperAdmin) return true;
  if (!attempt.isGuest && req.authUser?.uid && req.authUser.uid === attempt.userId) {
    return true;
  }
  const headerToken = req.header('x-attempt-token') || '';
  if (headerToken && timingSafeMatch(headerToken, attempt.attemptToken)) {
    return true;
  }
  return false;
}

function orderQuestionsForExam(questions: IntelligenceQuestion[]): IntelligenceQuestion[] {
  return [...questions].sort((a, b) => {
    const dDiff = DOMAIN_ORDER[a.domain] - DOMAIN_ORDER[b.domain];
    if (dDiff !== 0) return dDiff;
    return a.id.localeCompare(b.id);
  });
}

export interface IntelligenceTestRouteDeps {
  getStore: () => PersistentStore;
}

export function registerIntelligenceTestRoutes(
  app: Express,
  deps: IntelligenceTestRouteDeps
): void {
  // Public metadata & blueprint (honest psychometric status)
  app.get('/api/intelligence/meta', async (_req, res: Response) => {
    try {
      const store = deps.getStore();
      const meta = await store.getIntelligenceMeta();
      const activeQuestions = await store.listIntelligenceQuestions({ includeInactive: false });
      const testVersion = meta.testVersion ?? DEFAULT_INTELLIGENCE_TEST_VERSION;
      const gates = meta.validationGates ?? DEFAULT_IQ_VALIDATION_GATES;
      const domains = meta.domains.length > 0 ? meta.domains : INTELLIGENCE_DOMAINS;

      const countByDomain: Record<IntelligenceDomainId, number> = {
        logical: 0,
        numerical: 0,
        verbal: 0,
        visual: 0,
        memory: 0,
      };
      for (const q of activeQuestions) {
        countByDomain[q.domain] = (countByDomain[q.domain] || 0) + 1;
      }

      res.json({
        title: INTELLIGENCE_TEST_TITLE,
        tagline: INTELLIGENCE_TEST_TAGLINE,
        disclaimer: INTELLIGENCE_RESULT_DISCLAIMER,
        testVersion,
        targetBankSize: INTELLIGENCE_TARGET_BANK_SIZE,
        availableQuestionCount: activeQuestions.length,
        difficultyBlueprint: INTELLIGENCE_DIFFICULTY_BLUEPRINT,
        domains: domains.map((d) => ({
          ...d,
          availableCount: countByDomain[d.id] || 0,
        })),
        irtEnabled: false,
        iqConversionEnabled: areAllIqGatesSatisfied(gates) && meta.activeNorm?.status === 'active',
        validationGates: gates,
        persistence: {
          mode: store.getStatus().persistenceMode,
          isDurable: store.getStatus().isDurable,
        },
      });
    } catch (err) {
      console.error('Error /api/intelligence/meta:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Gagal memuat informasi Intelligence Test.' });
    }
  });

  // Start a new 80-item cognitive assessment attempt (server-authoritative timer, sanitized items)
  app.post(
    '/api/intelligence/attempts/start',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const store = deps.getStore();
        const meta = await store.getIntelligenceMeta();
        const testVersion = meta.testVersion ?? DEFAULT_INTELLIGENCE_TEST_VERSION;
        const activeQuestions = orderQuestionsForExam(
          await store.listIntelligenceQuestions({ includeInactive: false })
        );

        if (activeQuestions.length === 0) {
          res.status(503).json({ error: 'Bank soal Intelligence Test belum tersedia.' });
          return;
        }

        const isGuest = !req.authUser?.uid;
        const userId = isGuest ? `guest-${crypto.randomBytes(6).toString('hex')}` : req.authUser!.uid;
        const attemptId = `int-att-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
        const attemptToken = crypto.randomBytes(24).toString('hex');
        const durationSeconds =
          (testVersion.durationMinutesDefault || INTELLIGENCE_DURATION_MINUTES_DEFAULT) * 60;
        const startedAtMs = Date.now();
        const endsAtMs = startedAtMs + durationSeconds * 1000;

        const questionVersionMap: Record<string, number> = {};
        for (const q of activeQuestions) {
          questionVersionMap[q.id] = q.version;
        }

        const attempt: IntelligenceAttemptRecord = {
          attemptId,
          attemptToken,
          userId,
          isGuest,
          testVersionId: testVersion.versionId,
          testVersionLabel: testVersion.label,
          questionIds: activeQuestions.map((q) => q.id),
          questionVersionMap,
          startedAtMs,
          endsAtMs,
          durationSeconds,
          answers: {},
          currentIndex: 0,
          submitted: false,
        };

        await store.saveIntelligenceAttempt(attempt);

        res.status(201).json({
          attemptId,
          attemptToken,
          isGuest,
          testVersionId: testVersion.versionId,
          testVersionLabel: testVersion.label,
          startedAtMs,
          endsAtMs,
          durationSeconds,
          serverNowMs: Date.now(),
          currentIndex: 0,
          answers: {},
          questions: activeQuestions.map(sanitizeIntelligenceQuestion),
        });
      } catch (err) {
        console.error('Error /api/intelligence/attempts/start:', err instanceof Error ? err.message : err);
        res.status(500).json({ error: 'Gagal memulai sesi Intelligence Test.' });
      }
    }
  );

  // Resume an active attempt (refreshes never reset server timer)
  app.get(
    '/api/intelligence/attempts/:attemptId',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const store = deps.getStore();
        const attempt = await store.getIntelligenceAttempt(req.params.attemptId);
        if (!attempt) {
          res.status(404).json({ error: 'Sesi tes tidak ditemukan.' });
          return;
        }
        if (!canAccessAttempt(req, attempt)) {
          res.status(403).json({ error: 'Anda tidak memiliki akses ke sesi tes ini.' });
          return;
        }
        const allQuestions = await store.listIntelligenceQuestions({ includeInactive: true });
        const byId = new Map(allQuestions.map((q) => [q.id, q]));
        const publicQuestions = attempt.questionIds
          .map((id) => byId.get(id))
          .filter((q): q is IntelligenceQuestion => Boolean(q))
          .map(sanitizeIntelligenceQuestion);

        res.json({
          attemptId: attempt.attemptId,
          testVersionId: attempt.testVersionId,
          testVersionLabel: attempt.testVersionLabel,
          startedAtMs: attempt.startedAtMs,
          endsAtMs: attempt.endsAtMs,
          durationSeconds: attempt.durationSeconds,
          serverNowMs: Date.now(),
          currentIndex: attempt.currentIndex,
          answers: attempt.answers,
          submitted: attempt.submitted,
          resultId: attempt.resultId ?? null,
          questions: publicQuestions,
        });
      } catch (err) {
        console.error('Error GET /api/intelligence/attempts/:id:', err instanceof Error ? err.message : err);
        res.status(500).json({ error: 'Gagal memuat sesi Intelligence Test.' });
      }
    }
  );

  // Autosave single answer with monotonic sequence protection
  app.post(
    '/api/intelligence/attempts/:attemptId/answer',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const parsed = safeAnswerSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Format jawaban tidak valid.' });
        return;
      }
      try {
        const store = deps.getStore();
        const attempt = await store.getIntelligenceAttempt(req.params.attemptId);
        if (!attempt) {
          res.status(404).json({ error: 'Sesi tes tidak ditemukan.' });
          return;
        }
        if (!canAccessAttempt(req, attempt)) {
          res.status(403).json({ error: 'Anda tidak memiliki akses ke sesi tes ini.' });
          return;
        }
        if (!attempt.questionIds.includes(parsed.data.questionId)) {
          res.status(400).json({ error: 'ID soal tidak termasuk dalam sesi ini.' });
          return;
        }

        const record: IntelligenceAnswerRecord = {
          questionId: parsed.data.questionId,
          selectedOptionId: parsed.data.selectedOptionId,
          flagged: parsed.data.flagged,
          timeSpentSeconds: parsed.data.timeSpentSeconds,
          savedAt: new Date().toISOString(),
          clientSeq: parsed.data.clientSeq,
        };

        const outcome = await store.saveIntelligenceResponse(
          attempt.attemptId,
          record,
          parsed.data.currentIndex
        );
        if (!outcome.saved) {
          if (outcome.reason === 'STALE_WRITE') {
            res.status(200).json({ saved: false, stale: true, clientSeq: outcome.clientSeq });
            return;
          }
          res.status(409).json({
            saved: false,
            reason: outcome.reason,
            error:
              outcome.reason === 'SUBMITTED'
                ? 'Tes sudah diselesaikan dan tidak dapat diubah.'
                : 'Waktu pengerjaan telah berakhir.',
          });
          return;
        }

        res.json({
          saved: true,
          clientSeq: outcome.clientSeq,
          savedAt: record.savedAt,
          serverNowMs: Date.now(),
        });
      } catch (err) {
        console.error('Error POST /api/intelligence/attempts/:id/answer:', err instanceof Error ? err.message : err);
        res.status(500).json({ error: 'Gagal menyimpan jawaban.' });
      }
    }
  );

  // Idempotent server-side grading & lock
  app.post(
    '/api/intelligence/attempts/:attemptId/submit',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const store = deps.getStore();
        const attempt = await store.getIntelligenceAttempt(req.params.attemptId);
        if (!attempt) {
          res.status(404).json({ error: 'Sesi tes tidak ditemukan.' });
          return;
        }
        if (!canAccessAttempt(req, attempt)) {
          res.status(403).json({ error: 'Anda tidak memiliki akses ke sesi tes ini.' });
          return;
        }

        // Idempotent retry returns the immutable saved result snapshot
        if (attempt.submitted && attempt.resultId) {
          const existingResult = await store.getIntelligenceResult(attempt.resultId);
          if (existingResult) {
            res.json({ ok: true, idempotent: true, result: existingResult });
            return;
          }
        }

        const [meta, allQuestions, itemParams] = await Promise.all([
          store.getIntelligenceMeta(),
          store.listIntelligenceQuestions({ includeInactive: true }),
          store.listIntelligenceItemParameters(),
        ]);
        const byId = new Map(allQuestions.map((q) => [q.id, q]));
        const orderedQuestions = attempt.questionIds
          .map((id) => byId.get(id))
          .filter((q): q is IntelligenceQuestion => Boolean(q));

        const nowMs = Date.now();
        const elapsedSeconds = Math.min(
          attempt.durationSeconds,
          Math.max(1, Math.round((nowMs - attempt.startedAtMs) / 1000))
        );
        const resultId = `int-res-${nowMs}-${crypto.randomBytes(4).toString('hex')}`;
        const result = evaluateIntelligenceAttempt({
          resultId,
          attemptId: attempt.attemptId,
          userId: attempt.userId,
          testVersion: meta.testVersion ?? DEFAULT_INTELLIGENCE_TEST_VERSION,
          questions: orderedQuestions,
          answers: attempt.answers,
          durationSeconds: elapsedSeconds,
          completedAt: new Date(nowMs).toISOString(),
          itemParameters: itemParams,
          normTable: meta.activeNorm,
          gates: meta.validationGates ?? DEFAULT_IQ_VALIDATION_GATES,
        });

        await store.saveIntelligenceResult(result);
        attempt.submitted = true;
        attempt.submittedAtMs = nowMs;
        attempt.resultId = resultId;
        await store.saveIntelligenceAttempt(attempt);

        res.json({ ok: true, result });
      } catch (err) {
        console.error('Error POST /api/intelligence/attempts/:id/submit:', err instanceof Error ? err.message : err);
        res.status(500).json({ error: 'Gagal menghitung hasil Intelligence Test.' });
      }
    }
  );

  // Authenticated user's result history
  app.get(
    '/api/intelligence/results/mine',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const store = deps.getStore();
        const results = await store.listIntelligenceResults(req.authUser!.uid);
        res.json({ results });
      } catch (err) {
        console.error('Error /api/intelligence/results/mine:', err instanceof Error ? err.message : err);
        res.status(500).json({ error: 'Gagal memuat riwayat hasil Intelligence Test.' });
      }
    }
  );

  // Fetch specific result (owner, guest with attempt token, or admin)
  app.get(
    '/api/intelligence/results/:resultId',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const store = deps.getStore();
        const result = await store.getIntelligenceResult(req.params.resultId);
        if (!result) {
          res.status(404).json({ error: 'Hasil tes tidak ditemukan.' });
          return;
        }
        const isAdmin = Boolean(req.authUser?.isAdmin || req.authUser?.isSuperAdmin);
        const isOwner = Boolean(req.authUser?.uid && req.authUser.uid === result.userId);
        let tokenAuthorized = false;
        if (!isAdmin && !isOwner) {
          const attempt = await store.getIntelligenceAttempt(result.attemptId);
          const headerToken = req.header('x-attempt-token') || '';
          if (attempt && headerToken && timingSafeMatch(headerToken, attempt.attemptToken)) {
            tokenAuthorized = true;
          }
        }
        if (!isAdmin && !isOwner && !tokenAuthorized) {
          res.status(403).json({ error: 'Anda tidak memiliki akses ke hasil tes ini.' });
          return;
        }
        res.json({ result });
      } catch (err) {
        console.error('Error /api/intelligence/results/:id:', err instanceof Error ? err.message : err);
        res.status(500).json({ error: 'Gagal memuat detail hasil tes.' });
      }
    }
  );

  // ============================================================================
  // ADMIN ENDPOINTS (strictly requireAdmin)
  // ============================================================================
  app.get(
    '/api/intelligence/admin/overview',
    requireAdmin,
    async (_req: AuthenticatedRequest, res: Response) => {
      try {
        const store = deps.getStore();
        const [meta, questions, attempts, results] = await Promise.all([
          store.getIntelligenceMeta(),
          store.listIntelligenceQuestions({ includeInactive: true }),
          store.listIntelligenceAttempts(),
          store.listIntelligenceResults(),
        ]);

        const activeQuestions = questions.filter(
          (q) => q.active && q.validationStatus !== 'archived'
        );
        const draftQuestions = questions.filter((q) => q.validationStatus === 'draft_uncalibrated');
        const archivedQuestions = questions.filter((q) => q.validationStatus === 'archived');

        const participantsSet = new Set(attempts.map((a) => a.userId));
        const completedAttempts = results.length;
        const inProgressAttempts = attempts.filter((a) => !a.submitted).length;

        const averageRawScore =
          completedAttempts > 0
            ? Math.round((results.reduce((s, r) => s + r.rawScore, 0) / completedAttempts) * 10) /
              10
            : null;
        const averageAccuracyPercent =
          completedAttempts > 0
            ? Math.round(
                (results.reduce((s, r) => s + r.accuracyPercent, 0) / completedAttempts) * 10
              ) / 10
            : null;

        // Per-item and per-domain empirical stats from submitted results
        const itemAccum = new Map<string, { attempts: number; correct: number; incorrect: number }>();
        const domainRespAccum: Record<
          IntelligenceDomainId,
          { totalResponses: number; correctResponses: number }
        > = {
          logical: { totalResponses: 0, correctResponses: 0 },
          numerical: { totalResponses: 0, correctResponses: 0 },
          verbal: { totalResponses: 0, correctResponses: 0 },
          visual: { totalResponses: 0, correctResponses: 0 },
          memory: { totalResponses: 0, correctResponses: 0 },
        };

        for (const r of results) {
          for (const item of r.reviewedItems) {
            if (item.isUnanswered) continue;
            const prev = itemAccum.get(item.questionId) || { attempts: 0, correct: 0, incorrect: 0 };
            prev.attempts += 1;
            if (item.isCorrect) prev.correct += 1;
            else prev.incorrect += 1;
            itemAccum.set(item.questionId, prev);

            const dAcc = domainRespAccum[item.domain];
            if (dAcc) {
              dAcc.totalResponses += 1;
              if (item.isCorrect) dAcc.correctResponses += 1;
            }
          }
        }

        const domainStats = INTELLIGENCE_DOMAINS.map((spec) => {
          const allInDomain = questions.filter((q) => q.domain === spec.id);
          const activeInDomain = allInDomain.filter(
            (q) => q.active && q.validationStatus !== 'archived'
          );
          const resp = domainRespAccum[spec.id];
          return {
            domain: spec.id,
            name: spec.name,
            totalQuestions: allInDomain.length,
            activeQuestions: activeInDomain.length,
            totalResponses: resp.totalResponses,
            correctResponses: resp.correctResponses,
            accuracyPercent:
              resp.totalResponses > 0
                ? Math.round((resp.correctResponses / resp.totalResponses) * 1000) / 10
                : null,
          };
        });

        const difficultyLevels: IntelligenceDifficulty[] = ['Mudah', 'Menengah', 'Sulit'];
        const difficultyStats = difficultyLevels.map((difficulty) => ({
          difficulty,
          count: activeQuestions.filter((q) => q.provisionalDifficulty === difficulty).length,
          targetCount: INTELLIGENCE_DIFFICULTY_BLUEPRINT[difficulty],
        }));

        const itemStats = questions.map((q) => {
          const acc = itemAccum.get(q.id) || { attempts: 0, correct: 0, incorrect: 0 };
          return {
            questionId: q.id,
            domain: q.domain,
            provisionalDifficulty: q.provisionalDifficulty,
            validationStatus: q.validationStatus,
            active: q.active,
            version: q.version,
            attempts: acc.attempts,
            correct: acc.correct,
            incorrect: acc.incorrect,
            pValue: acc.attempts > 0 ? Math.round((acc.correct / acc.attempts) * 1000) / 1000 : null,
            discriminationA: q.discriminationA,
            difficultyB: q.difficultyB,
          };
        });

        const gates = meta.validationGates ?? DEFAULT_IQ_VALIDATION_GATES;
        const overview: IntelligenceAdminOverview = {
          totalBankQuestions: questions.length,
          activeQuestions: activeQuestions.length,
          draftQuestions: draftQuestions.length,
          archivedQuestions: archivedQuestions.length,
          targetBankSize: INTELLIGENCE_TARGET_BANK_SIZE,
          totalParticipants: participantsSet.size,
          completedAttempts,
          inProgressAttempts,
          averageRawScore,
          averageAccuracyPercent,
          domainStats,
          difficultyStats,
          itemStats,
          calibrationStatus: 'Belum dikalibrasi (0 soal memiliki parameter IRT 2PL empiris)',
          validationStatus: 'Tahap prototype awal — belum melalui studi validasi & norma populasi',
          iqConversionEnabled: areAllIqGatesSatisfied(gates) && meta.activeNorm?.status === 'active',
          validationGates: gates,
        };

        res.json({ overview });
      } catch (err) {
        console.error('Error /api/intelligence/admin/overview:', err instanceof Error ? err.message : err);
        res.status(500).json({ error: 'Gagal memuat ringkasan admin Intelligence Test.' });
      }
    }
  );

  app.get(
    '/api/intelligence/admin/questions',
    requireAdmin,
    async (_req: AuthenticatedRequest, res: Response) => {
      try {
        const questions = await deps.getStore().listIntelligenceQuestions({ includeInactive: true });
        res.json({ questions });
      } catch (err) {
        console.error('Error GET /api/intelligence/admin/questions:', err instanceof Error ? err.message : err);
        res.status(500).json({ error: 'Gagal memuat bank soal Intelligence Test.' });
      }
    }
  );

  app.post(
    '/api/intelligence/admin/questions',
    requireAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const parsed = createQuestionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Data soal Intelligence Test tidak valid.' });
        return;
      }
      try {
        const store = deps.getStore();
        const data = parsed.data;
        const prefix =
          data.domain === 'logical'
            ? 'LOG'
            : data.domain === 'numerical'
            ? 'NUM'
            : data.domain === 'verbal'
            ? 'VRB'
            : data.domain === 'visual'
            ? 'VIS'
            : 'MEM';
        const id = data.id || `INT-${prefix}-${Date.now().toString().slice(-5)}`;
        const existing = await store.getIntelligenceQuestion(id);
        if (existing) {
          res.status(409).json({ error: 'ID soal sudah digunakan.' });
          return;
        }
        const nowIso = new Date().toISOString();
        const newQuestion: IntelligenceQuestion = {
          id,
          domain: data.domain,
          question: data.question,
          options: data.options.map((opt) => ({
            optionId: `${id}-${opt.key}`,
            key: opt.key,
            text: opt.text,
          })),
          correctOptionId: `${id}-${data.correctKey}`,
          explanation: data.explanation,
          provisionalDifficulty: data.provisionalDifficulty,
          isProvisionalDifficulty: true,
          discriminationA: null,
          difficultyB: null,
          validationStatus: 'draft_uncalibrated',
          version: 1,
          active: data.active,
          ...(data.memoryStimulus ? { memoryStimulus: data.memoryStimulus } : {}),
          updatedAt: nowIso,
          updatedBy: req.authUser?.email || req.authUser?.uid || 'admin',
        };
        const saved = await store.saveIntelligenceQuestion(newQuestion);
        res.status(201).json({ ok: true, question: saved });
      } catch (err) {
        console.error('Error POST /api/intelligence/admin/questions:', err instanceof Error ? err.message : err);
        res.status(500).json({ error: 'Gagal menambahkan soal Intelligence Test.' });
      }
    }
  );

  app.patch(
    '/api/intelligence/admin/questions/:id',
    requireAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const parsed = patchQuestionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Perubahan soal tidak valid.' });
        return;
      }
      try {
        const store = deps.getStore();
        const existing = await store.getIntelligenceQuestion(req.params.id);
        if (!existing) {
          res.status(404).json({ error: 'Soal tidak ditemukan.' });
          return;
        }
        const patch = parsed.data;
        const nextOptions = patch.options
          ? patch.options.map((opt) => ({
              optionId: `${existing.id}-${opt.key}`,
              key: opt.key,
              text: opt.text,
            }))
          : existing.options;
        const nextCorrectOptionId = patch.correctKey
          ? `${existing.id}-${patch.correctKey}`
          : existing.correctOptionId;

        const updated: IntelligenceQuestion = {
          ...existing,
          ...(patch.domain ? { domain: patch.domain } : {}),
          ...(patch.question ? { question: patch.question } : {}),
          options: nextOptions,
          correctOptionId: nextCorrectOptionId,
          ...(patch.explanation ? { explanation: patch.explanation } : {}),
          ...(patch.provisionalDifficulty
            ? { provisionalDifficulty: patch.provisionalDifficulty }
            : {}),
          ...(typeof patch.active === 'boolean' ? { active: patch.active } : {}),
          ...(patch.validationStatus ? { validationStatus: patch.validationStatus } : {}),
          version: existing.version + 1,
          updatedAt: new Date().toISOString(),
          updatedBy: req.authUser?.email || req.authUser?.uid || 'admin',
        };
        const saved = await store.saveIntelligenceQuestion(updated);
        res.json({ ok: true, question: saved });
      } catch (err) {
        console.error('Error PATCH /api/intelligence/admin/questions/:id:', err instanceof Error ? err.message : err);
        res.status(500).json({ error: 'Gagal memperbarui soal Intelligence Test.' });
      }
    }
  );

  // Soft-archive (never destroys historical integrity)
  app.delete(
    '/api/intelligence/admin/questions/:id',
    requireAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const store = deps.getStore();
        const existing = await store.getIntelligenceQuestion(req.params.id);
        if (!existing) {
          res.status(404).json({ error: 'Soal tidak ditemukan.' });
          return;
        }
        const archived: IntelligenceQuestion = {
          ...existing,
          active: false,
          validationStatus: 'archived',
          version: existing.version + 1,
          updatedAt: new Date().toISOString(),
          updatedBy: req.authUser?.email || req.authUser?.uid || 'admin',
        };
        const saved = await store.saveIntelligenceQuestion(archived);
        res.json({ ok: true, archived: true, question: saved });
      } catch (err) {
        console.error('Error DELETE /api/intelligence/admin/questions/:id:', err instanceof Error ? err.message : err);
        res.status(500).json({ error: 'Gagal mengarsipkan soal.' });
      }
    }
  );
}
