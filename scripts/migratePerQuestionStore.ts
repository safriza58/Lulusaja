/**
 * Idempotent migration script: Legacy single-doc `server_state/published_bank`
 * -> V6 normalized per-question Firestore collections:
 *   - `questions/{questionId}`
 *   - `question_public_content/{questionId}`
 *   - `question_answer_keys/{questionId}` (server-only)
 *   - `question_versions/{questionId}__v{version}`
 *   - `system_settings/catalog_meta`
 *
 * SAFETY:
 * - Defaults to `--dry-run` (zero writes).
 * - Never deletes legacy documents automatically.
 * - Prints backup instructions before any `--apply` run.
 * - Validates question counts, schema, and duplicate IDs/prompts before switching reads.
 * - Supports `--rollback` to flip `system_settings/catalog_meta.readMode` back to `legacy`.
 *
 * Usage:
 *   npx tsx scripts/migratePerQuestionStore.ts --dry-run --from-seed
 *   export GOOGLE_APPLICATION_CREDENTIALS="/path/to/sa.json"
 *   npx tsx scripts/migratePerQuestionStore.ts --dry-run
 *   npx tsx scripts/migratePerQuestionStore.ts --apply
 *   npx tsx scripts/migratePerQuestionStore.ts --rollback
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getApps, getApp, initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { ENRICHED_INITIAL_QUESTIONS } from '../src/data/enrichedQuestionBank.ts';
import {
  buildPerQuestionMigrationPlan,
  computeCatalogCounts,
  splitQuestionForStorage,
  type CatalogMetaDoc,
} from '../server/questionStorage.ts';
import type { Question } from '../src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function readFirebaseConfig(): { projectId: string; databaseId: string } {
  const cfgPath = path.resolve(__dirname, '../firebase-applet-config.json');
  const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  return {
    projectId: String(raw.projectId),
    databaseId: String(raw.firestoreDatabaseId || '(default)'),
  };
}

function getDb() {
  const cfg = readFirebaseConfig();
  const app = getApps().length
    ? getApp()
    : initializeApp({ credential: applicationDefault(), projectId: cfg.projectId });
  const db =
    cfg.databaseId && cfg.databaseId !== '(default)'
      ? getFirestore(app, cfg.databaseId)
      : getFirestore(app);
  return { db, cfg };
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const isApply = args.has('--apply');
  const isRollback = args.has('--rollback');
  const fromSeed = args.has('--from-seed');
  const cfg = readFirebaseConfig();

  console.log('=== LulusAja V6 Per-Question Migration Tool ===');
  console.log(`Project: ${cfg.projectId} | Database: ${cfg.databaseId}`);
  console.log(
    `Mode: ${isRollback ? 'ROLLBACK' : isApply ? 'APPLY (WRITES ENABLED)' : 'DRY-RUN (NO WRITES)'}`
  );
  console.log('');
  console.log('Backup command (run BEFORE --apply in production):');
  console.log(
    `  gcloud firestore export gs://<YOUR_BACKUP_BUCKET>/lulusaja-pre-v6 --project=${cfg.projectId} --database=${cfg.databaseId}`
  );
  console.log('');

  if (isRollback) {
    const { db } = getDb();
    const metaRef = db.collection('system_settings').doc('catalog_meta');
    const snap = await metaRef.get();
    if (!snap.exists) {
      console.log('Tidak ada catalog_meta ditemukan. Tidak ada perubahan dilakukan.');
      return;
    }
    await metaRef.update({
      readMode: 'legacy',
      updatedAt: new Date().toISOString(),
      updatedBy: 'migratePerQuestionStore:rollback',
    });
    console.log('Rollback selesai: system_settings/catalog_meta.readMode = "legacy". Tidak ada dokumen dihapus.');
    return;
  }

  let questions: Question[] = [];
  let sourceLabel = '';

  if (fromSeed) {
    questions = ENRICHED_INITIAL_QUESTIONS;
    sourceLabel = 'src/data/enrichedQuestionBank.ts (--from-seed)';
  } else {
    const { db } = getDb();
    const legacySnap = await db.collection('server_state').doc('published_bank').get();
    if (!legacySnap.exists) {
      throw new Error(
        'Dokumen legacy server_state/published_bank tidak ditemukan. Gunakan --from-seed untuk uji dry-run lokal.'
      );
    }
    const data = legacySnap.data() as { questions?: Question[]; version?: string };
    questions = Array.isArray(data.questions) ? data.questions : [];
    sourceLabel = `server_state/published_bank (version=${data.version || 'unknown'})`;
  }

  const plan = buildPerQuestionMigrationPlan(questions);
  console.log(`Source: ${sourceLabel}`);
  console.log(JSON.stringify(plan, null, 2));

  if (!plan.readyToApply) {
    console.error('Migration plan NOT ready (duplicate IDs or invalid questions found). Aborting.');
    process.exit(1);
  }

  if (!isApply) {
    console.log('\nDRY-RUN berhasil. Tidak ada data Firestore yang diubah. Tambahkan --apply untuk menjalankan migrasi.');
    return;
  }

  const { db } = getDb();
  const nowIso = new Date().toISOString();
  const version = `v6-migration-${nowIso}`;
  const CHUNK = 100;

  for (let i = 0; i < questions.length; i += CHUNK) {
    const slice = questions.slice(i, i + CHUNK);
    const batch = db.batch();
    for (const q of slice) {
      const split = splitQuestionForStorage(q, 'migratePerQuestionStore', `Migrated from ${sourceLabel}`);
      batch.set(db.collection('questions').doc(q.id), split.metadata, { merge: true });
      batch.set(db.collection('question_public_content').doc(q.id), split.publicContent, { merge: true });
      batch.set(db.collection('question_answer_keys').doc(q.id), split.answerKey, { merge: true });
      batch.set(db.collection('question_versions').doc(split.versionDoc.versionId), split.versionDoc, {
        merge: true,
      });
    }
    await batch.commit();
  }

  // Reconciliation check BEFORE switching catalog_meta.readMode
  const [metaCount, pubCount, keyCount] = await Promise.all([
    db.collection('questions').count().get(),
    db.collection('question_public_content').count().get(),
    db.collection('question_answer_keys').count().get(),
  ]);

  const reconciled =
    metaCount.data().count >= plan.uniqueValidCount &&
    pubCount.data().count >= plan.uniqueValidCount &&
    keyCount.data().count >= plan.uniqueValidCount;

  if (!reconciled) {
    throw new Error(
      `Rekonsiliasi gagal! expected>=${plan.uniqueValidCount}, got questions=${metaCount.data().count}, public=${pubCount.data().count}, keys=${keyCount.data().count}. readMode tidak diubah.`
    );
  }

  const counts = computeCatalogCounts(questions);
  const catalogRef = db.collection('system_settings').doc('catalog_meta');
  await db.runTransaction(async (tx) => {
    const prev = await tx.get(catalogRef);
    const prevSeq = prev.exists ? Number((prev.data() as CatalogMetaDoc).catalogSeq || 0) : 0;
    tx.set(catalogRef, {
      catalogVersion: version,
      catalogSeq: prevSeq + 1,
      readMode: 'per-question',
      ...counts,
      updatedAt: nowIso,
      updatedBy: 'migratePerQuestionStore:apply',
    } satisfies CatalogMetaDoc);
  });

  console.log(
    `\nMigrasi idempoten selesai & ter-rekonsiliasi (questions=${metaCount.data().count}, public=${pubCount.data().count}, keys=${keyCount.data().count}). Dokumen legacy tidak dihapus.`
  );
}

main().catch((err) => {
  console.error('Migration failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
