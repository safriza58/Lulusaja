import crypto from 'node:crypto';
import type { Express, Response } from 'express';
import { z } from 'zod';
import {
  requireAdmin,
  requireAuth,
  type AuthenticatedRequest,
} from '../security.ts';
import type { PersistentStore, StoredQuestionReport } from '../persistentStore.ts';

const createReportSchema = z.object({
  questionId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  reason: z.string().trim().min(5).max(500),
});

const updateReportSchema = z.object({
  status: z.enum(['open', 'reviewed', 'resolved', 'rejected']),
  editorNote: z.string().trim().max(500).optional(),
  revisionVersionId: z.string().trim().max(160).optional(),
  notifyStudent: z.boolean().default(true),
});

export interface QuestionReportRouteDeps {
  getStore: () => PersistentStore;
  questionExists: (questionId: string) => Promise<boolean>;
  onPipelineLog: (entry: {
    jobType: 'validation';
    status: 'success' | 'warning';
    summary: string;
    actor: string;
  }) => Promise<void>;
}

/**
 * Registers persistent question reporting, notification read, and audit log endpoints.
 * Extracted from server.ts to keep the monolith maintainable.
 */
export function registerQuestionReportRoutes(app: Express, deps: QuestionReportRouteDeps): void {
  // Student submits a question report (requires authenticated session; persisted BEFORE returning 201)
  app.post('/api/question-reports', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = createReportSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Laporan tidak valid. Jelaskan kekeliruan soal minimal 5 karakter (maksimal 500 karakter).',
      });
      return;
    }

    const store = deps.getStore();
    const exists = await deps.questionExists(parsed.data.questionId);
    if (!exists) {
      res.status(404).json({ error: 'ID soal tidak ditemukan pada bank soal aktif.' });
      return;
    }

    const user = req.authUser!;
    const nowIso = new Date().toISOString();
    const report: StoredQuestionReport = {
      id: `rep-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      userId: user.uid,
      userName: (user.email ? user.email.split('@')[0] : 'Peserta').slice(0, 80),
      questionId: parsed.data.questionId,
      reason: parsed.data.reason,
      status: 'open',
      studentNotified: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    try {
      const persisted = await store.createQuestionReport(report);
      res.status(201).json({
        ok: true,
        persisted: true,
        persistenceMode: store.getStatus().persistenceMode,
        isDurable: store.getStatus().isDurable,
        report: persisted,
      });
    } catch (err) {
      console.error('Gagal menyimpan laporan soal:', err instanceof Error ? err.message : err);
      res.status(503).json({
        ok: false,
        persisted: false,
        error: 'Laporan soal gagal disimpan ke penyimpanan server. Silakan coba kembali.',
      });
    }
  });

  app.get('/api/question-reports/mine', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const store = deps.getStore();
    const reports = await store.listQuestionReports({
      userId: req.authUser!.uid,
      limit: 50,
    });
    res.json({ reports });
  });

  app.get('/api/admin/question-reports', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const store = deps.getStore();
    const rawStatus = String(req.query.status || '').trim();
    const allowedStatuses = new Set(['open', 'reviewed', 'resolved', 'rejected']);
    const status = allowedStatuses.has(rawStatus)
      ? (rawStatus as StoredQuestionReport['status'])
      : undefined;
    const reports = await store.listQuestionReports({ status, limit: 100 });
    res.json({ reports });
  });

  app.patch(
    '/api/admin/question-reports/:reportId',
    requireAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const parsed = updateReportSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Pembaruan status laporan tidak valid.' });
        return;
      }
      const store = deps.getStore();
      const reportId = String(req.params.reportId || '').trim();
      const actor = req.authUser?.email || req.authUser?.uid || 'Administrator';
      const nowIso = new Date().toISOString();

      const updated = await store.updateQuestionReport(reportId, {
        status: parsed.data.status,
        editorNote: parsed.data.editorNote,
        revisionVersionId: parsed.data.revisionVersionId,
        resolvedAt:
          parsed.data.status === 'resolved' || parsed.data.status === 'rejected'
            ? nowIso
            : undefined,
        resolvedBy: actor,
        studentNotified: false,
      });

      if (!updated) {
        res.status(404).json({ error: 'Laporan soal tidak ditemukan.' });
        return;
      }

      let notificationCreated = false;
      if (
        parsed.data.notifyStudent &&
        (parsed.data.status === 'resolved' || parsed.data.status === 'reviewed' || parsed.data.status === 'rejected')
      ) {
        const statusLabel =
          parsed.data.status === 'resolved'
            ? 'selesai ditinjau & diperbaiki'
            : parsed.data.status === 'rejected'
              ? 'ditutup (tidak diperlukan revisi)'
              : 'sedang ditinjau editor';
        await store.createNotification({
          id: `notif-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          userId: updated.userId,
          title: `Pembaruan Laporan Soal ${updated.questionId}`,
          message: parsed.data.editorNote
            ? `Laporan Anda ${statusLabel}. Catatan editor: ${parsed.data.editorNote}`
            : `Laporan Anda terkait soal ${updated.questionId} ${statusLabel}.`,
          type: 'system',
          read: false,
          createdAt: nowIso,
        });
        await store.updateQuestionReport(reportId, { studentNotified: true });
        updated.studentNotified = true;
        notificationCreated = true;
      }

      await store.appendAuditLog({
        id: `aud-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        actorUid: req.authUser!.uid,
        actorEmail: req.authUser?.email,
        action: `QUESTION_REPORT_${parsed.data.status.toUpperCase()}`,
        detail: `Laporan ${reportId} (soal ${updated.questionId}) diubah menjadi ${parsed.data.status}${parsed.data.editorNote ? ` — ${parsed.data.editorNote}` : ''}.`,
        createdAt: nowIso,
      });

      await deps.onPipelineLog({
        jobType: 'validation',
        status: 'success',
        summary: `Laporan soal ${updated.questionId} diperbarui ke "${parsed.data.status}" oleh ${actor}.`,
        actor,
      });

      res.json({ ok: true, report: updated, notificationCreated });
    }
  );

  app.get('/api/notifications/mine', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const store = deps.getStore();
    const notifications = await store.listUserNotifications(req.authUser!.uid, 30);
    res.json({ notifications });
  });

  app.get('/api/admin/audit-logs', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
    const store = deps.getStore();
    const logs = await store.listAuditLogs(50);
    res.json({ logs });
  });
}
