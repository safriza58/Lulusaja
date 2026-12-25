import type {
  CurriculumVersion,
  DifficultyLevel,
  ExamCategory,
  OptionKey,
  Question,
  QuestionValidationIssue,
  QuestionValidationResult,
  VerificationStatus,
} from '../types.ts';
import { validateFiguralSpec } from './figuralEngine.ts';

const EXPECTED_KEYS: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];
const FORBIDDEN_INTEGRITY_TERMS = [
  'bocoran',
  'soal rahasia',
  'dijamin keluar',
  'pasti keluar',
  'kunci resmi bkn',
  'soal asli pemerintah',
];

function tokenizeIndonesian(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3)
  );
}

export function jaccardSimilarity(a: string, b: string): number {
  const setA = tokenizeIndonesian(a);
  const setB = tokenizeIndonesian(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function normalizePrompt(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').replace(/[^\w\s]/g, '').trim();
}

export function getEffectiveVerificationStatus(q: Question): VerificationStatus {
  if (q.verificationStatus) return q.verificationStatus;
  switch (q.status) {
    case 'Draft':
      return 'Draft';
    case 'Validation Failed':
      return 'Validation Failed';
    case 'Dalam Tinjauan':
    case 'Pending Review':
      return 'Pending Review';
    case 'Terverifikasi':
    case 'Verified':
      return 'Verified';
    case 'Dipublikasikan':
    case 'Published':
      return 'Published';
    case 'Requires Update':
      return 'Requires Update';
    case 'Diarsipkan':
    case 'Archived':
      return 'Archived';
    default:
      return 'Pending Review';
  }
}

export function validateQuestion(
  q: Question,
  peerQuestions: Question[] = []
): QuestionValidationResult {
  const issues: QuestionValidationIssue[] = [];
  let checkedFigural = false;
  let checkedMath = false;

  // 1. Completeness
  if (!q.id || q.id.trim().length < 3) {
    issues.push({ code: 'MISSING_ID', severity: 'error', message: 'ID soal kosong atau terlalu pendek.' });
  }
  if (!q.prompt || q.prompt.trim().length < 15) {
    issues.push({ code: 'SHORT_PROMPT', severity: 'error', message: 'Redaksi soal minimal 15 karakter.' });
  }
  if (!q.subcategory || q.subcategory.trim().length < 2) {
    issues.push({ code: 'MISSING_SUBCATEGORY', severity: 'error', message: 'Subkategori wajib diisi.' });
  }
  if (!q.underlyingConcept || q.underlyingConcept.trim().length < 10) {
    issues.push({ code: 'MISSING_CONCEPT', severity: 'warning', message: 'Konsep belajar belum dilengkapi.' });
  }
  if (!q.estimatedSeconds || q.estimatedSeconds <= 0) {
    issues.push({ code: 'INVALID_DURATION', severity: 'warning', message: 'Estimasi waktu pengerjaan tidak valid.' });
  }

  // 2. Forbidden integrity claims
  const combinedText = `${q.prompt} ${q.detailedExplanation} ${q.sourceReference} ${q.contentOrigin || ''}`.toLowerCase();
  for (const term of FORBIDDEN_INTEGRITY_TERMS) {
    if (combinedText.includes(term)) {
      issues.push({
        code: 'INTEGRITY_VIOLATION',
        severity: 'error',
        message: `Mengandung klaim terlarang "${term}". Jangan klaim soal sebagai bocoran atau jaminan keluar.`,
      });
    }
  }

  // 3. Exactly 5 answer options A-E
  if (!Array.isArray(q.options) || q.options.length !== 5) {
    issues.push({
      code: 'INVALID_OPTION_COUNT',
      severity: 'error',
      message: `Soal wajib memiliki tepat 5 opsi (A–E), ditemukan ${q.options?.length ?? 0}.`,
    });
  } else {
    const keys = q.options.map((o) => o.key);
    for (const expected of EXPECTED_KEYS) {
      if (!keys.includes(expected)) {
        issues.push({ code: 'MISSING_OPTION_KEY', severity: 'error', message: `Opsi ${expected} tidak ditemukan.` });
      }
    }
    const emptyTextOpts = q.options.filter((o) => !o.text || o.text.trim().length === 0);
    if (emptyTextOpts.length > 0) {
      issues.push({
        code: 'EMPTY_OPTION_TEXT',
        severity: 'error',
        message: `Opsi ${emptyTextOpts.map((o) => o.key).join(', ')} tidak memiliki teks jawaban.`,
      });
    }
    const shortExpOpts = q.options.filter((o) => !o.explanation || o.explanation.trim().length < 8);
    if (shortExpOpts.length > 0) {
      issues.push({
        code: 'MISSING_OPTION_EXPLANATION',
        severity: 'warning',
        message: `Penjelasan opsi ${shortExpOpts.map((o) => o.key).join(', ')} terlalu singkat.`,
      });
    }

    // 4. Category-specific score/key consistency
    if (q.category === 'TKP') {
      const scores = q.options.map((o) => o.score).sort((a, b) => a - b);
      const isPermutation =
        scores.length === 5 &&
        scores[0] === 1 &&
        scores[1] === 2 &&
        scores[2] === 3 &&
        scores[3] === 4 &&
        scores[4] === 5;
      if (!isPermutation) {
        issues.push({
          code: 'INVALID_TKP_SCORES',
          severity: 'error',
          message: `Skor TKP harus terdiri dari bobot unik 1, 2, 3, 4, dan 5 (ditemukan: ${scores.join(', ')}).`,
        });
      }

      // Length bias warning: score-5 option shouldn't be obviously much longer
      const bestOpt = q.options.find((o) => o.score === 5);
      const others = q.options.filter((o) => o.score !== 5);
      if (bestOpt && others.length === 4) {
        const avgOtherLen = others.reduce((acc, o) => acc + o.text.length, 0) / 4;
        if (avgOtherLen > 20 && bestOpt.text.length > avgOtherLen * 1.65) {
          issues.push({
            code: 'TKP_LENGTH_BIAS',
            severity: 'warning',
            message: 'Opsi skor 5 jauh lebih panjang dari rata-rata opsi lain; seimbangkan agar tidak mudah ditebak.',
          });
        }
      }
    } else {
      if (!q.correctKey || !EXPECTED_KEYS.includes(q.correctKey)) {
        issues.push({
          code: 'MISSING_CORRECT_KEY',
          severity: 'error',
          message: `Soal ${q.category} wajib memiliki correctKey valid (A–E).`,
        });
      } else {
        const matched = q.options.find((o) => o.key === q.correctKey);
        const positiveOpts = q.options.filter((o) => o.score > 0);
        if (!matched || matched.score <= 0) {
          issues.push({
            code: 'KEY_SCORE_MISMATCH',
            severity: 'error',
            message: `Kunci ${q.correctKey} tidak memiliki bobot skor positif.`,
          });
        }
        if (positiveOpts.length !== 1) {
          issues.push({
            code: 'MULTIPLE_CORRECT_OPTIONS',
            severity: 'error',
            message: `Soal ${q.category} harus memiliki tepat 1 opsi benar, ditemukan ${positiveOpts.length}.`,
          });
        }
        if (q.correctOptionId && matched?.optionId && q.correctOptionId !== matched.optionId) {
          issues.push({
            code: 'OPTION_ID_MISMATCH',
            severity: 'error',
            message: 'correctOptionId tidak cocok dengan optionId milik correctKey.',
          });
        }
      }
    }
  }

  // 5. Detailed explanation & references
  if (!q.detailedExplanation || q.detailedExplanation.trim().length < 25) {
    issues.push({
      code: 'MISSING_EXPLANATION',
      severity: 'error',
      message: 'Pembahasan mendalam wajib minimal 25 karakter.',
    });
  }
  if ((!q.sourceReference || q.sourceReference.trim().length < 5) && (!q.sourceReferences || q.sourceReferences.length === 0)) {
    issues.push({
      code: 'MISSING_SOURCE',
      severity: 'warning',
      message: 'Referensi sumber belum dicantumkan.',
    });
  }

  // 6. Figural validation
  if (q.figuralSpec) {
    checkedFigural = true;
    const figRes = validateFiguralSpec(q.figuralSpec);
    for (const err of figRes.errors) {
      issues.push({ code: 'INVALID_FIGURAL', severity: 'error', message: err });
    }
    const correctFigOpt = q.figuralSpec.optionCells.find(
      (o) => o.optionId === q.figuralSpec!.correctOptionId
    );
    if (correctFigOpt && q.correctKey && correctFigOpt.key !== q.correctKey) {
      issues.push({
        code: 'FIGURAL_KEY_MISMATCH',
        severity: 'error',
        message: `Kunci figural (${correctFigOpt.key}) tidak sinkron dengan correctKey (${q.correctKey}).`,
      });
    }
  }

  // 7. Lightweight math sanity check when question has numeric percentage prompt like "X% dari Y"
  const pctMatch = q.prompt.match(/(\d+(?:[.,]\d+)?)\s*%\s*dari\s*(\d+(?:[.,]\d+)?)/i);
  if (pctMatch && q.category === 'TIU' && q.correctKey) {
    const pct = Number(pctMatch[1].replace(',', '.'));
    const base = Number(pctMatch[2].replace(',', '.'));
    const expected = (pct / 100) * base;
    const correctOptText = q.options.find((o) => o.key === q.correctKey)?.text || '';
    const numMatch = correctOptText.replace(/\./g, '').match(/-?\d+(?:,\d+)?/);
    if (numMatch) {
      checkedMath = true;
      const candidate = Number(numMatch[0].replace(',', '.'));
      if (Number.isFinite(expected) && Number.isFinite(candidate) && Math.abs(expected - candidate) > 0.01) {
        issues.push({
          code: 'MATH_CHECK_FAILED',
          severity: 'error',
          message: `Hasil matematis ${pct}% dari ${base} seharusnya ${expected}, tetapi opsi kunci (${q.correctKey}) tertulis ${candidate}.`,
        });
      }
    }
  }

  // 8. Outdated taxonomy check
  if (
    q.curriculumVersion === 'SKD_2026_2027' &&
    /analogi\s+(verbal|kata)/i.test(q.subcategory)
  ) {
    issues.push({
      code: 'OUTDATED_TAXONOMY',
      severity: 'warning',
      message: 'Subkategori Analogi Kata digantikan Penalaran Induktif pada kisi-kisi SKD 2026–2027.',
    });
  }

  // 9. Duplicate & semantic similarity checks against peers
  const norm = normalizePrompt(q.prompt);
  for (const peer of peerQuestions) {
    if (peer.id === q.id) continue;
    if (normalizePrompt(peer.prompt) === norm) {
      issues.push({
        code: 'DUPLICATE_PROMPT',
        severity: 'error',
        message: `Redaksi soal duplikat persis dengan ${peer.id}.`,
      });
      break;
    }
    const sim = jaccardSimilarity(q.prompt, peer.prompt);
    if (sim >= 0.72) {
      issues.push({
        code: 'HIGH_SIMILARITY',
        severity: 'warning',
        message: `Kemiripan teks tinggi (${Math.round(sim * 100)}%) dengan soal ${peer.id}.`,
      });
    }
  }

  const hasError = issues.some((i) => i.severity === 'error');
  return {
    questionId: q.id,
    valid: !hasError,
    issues,
    checkedMath,
    checkedFigural,
  };
}

export function validateQuestionBank(questions: Question[]) {
  const resultsById: Record<string, QuestionValidationResult> = {};
  const answerPositionCounts: Record<OptionKey, number> = { A: 0, B: 0, C: 0, D: 0, E: 0 };
  let validCount = 0;
  let invalidCount = 0;
  let warningCount = 0;

  for (const q of questions) {
    const res = validateQuestion(q, questions);
    resultsById[q.id] = res;
    if (res.valid) validCount += 1;
    else invalidCount += 1;
    warningCount += res.issues.filter((i) => i.severity === 'warning').length;
    if (q.category !== 'TKP' && q.correctKey) {
      answerPositionCounts[q.correctKey] += 1;
    }
  }

  return {
    total: questions.length,
    validCount,
    invalidCount,
    warningCount,
    answerPositionCounts,
    resultsById,
  };
}

export function computeBankCoverage(questions: Question[]) {
  const byCategory: Record<ExamCategory, number> = { TWK: 0, TIU: 0, TKP: 0 };
  const byDifficulty: Record<DifficultyLevel, number> = {
    Pemula: 0,
    Menengah: 0,
    Lanjutan: 0,
    Mahir: 0,
  };
  const byCurriculum: Record<string, number> = {};
  const byStatus: Record<string, number> = {};
  let hotsCount = 0;
  let visualCount = 0;

  for (const q of questions) {
    byCategory[q.category] = (byCategory[q.category] || 0) + 1;
    byDifficulty[q.difficulty] = (byDifficulty[q.difficulty] || 0) + 1;
    const cv = q.curriculumVersion || 'SKD_2024';
    byCurriculum[cv] = (byCurriculum[cv] || 0) + 1;
    const st = getEffectiveVerificationStatus(q);
    byStatus[st] = (byStatus[st] || 0) + 1;
    if (q.isHots || q.difficulty === 'Mahir') hotsCount += 1;
    if (q.figuralSpec || q.svgDiagramType || q.tableData) visualCount += 1;
  }

  return {
    total: questions.length,
    byCategory,
    byDifficulty,
    byCurriculum,
    byStatus,
    hotsCount,
    visualCount,
  };
}

export function detectOutdatedQuestions(
  questions: Question[],
  regulationCode: string
): { questionId: string; reason: string }[] {
  const affected: { questionId: string; reason: string }[] = [];
  for (const q of questions) {
    if (regulationCode.includes('674') || regulationCode.includes('2026')) {
      if (q.category === 'TIU' && /analogi\s+verbal|analogi\s+kata/i.test(q.subcategory)) {
        affected.push({
          questionId: q.id,
          reason:
            'KepmenPANRB No. 674 Tahun 2026 menggantikan Analogi Kata dengan Penalaran Induktif pada kisi-kisi terbaru (tetap pertahankan sebagai arsip historis SKD 2024).',
        });
      } else if (q.category === 'TWK' && q.curriculumVersion === 'SKD_2024' && /sejarah indonesia/i.test(q.subcategory)) {
        affected.push({
          questionId: q.id,
          reason:
            'Perlu ditinjau kontekstualisasinya agar selaras dengan penekanan Empat Konsensus Kebangsaan & penalaran aplikatif 2026–2027.',
        });
      } else if (q.category === 'TKP' && q.curriculumVersion === 'SKD_2024' && /teknologi informasi/i.test(q.subcategory)) {
        affected.push({
          questionId: q.id,
          reason:
            'Direkomendasikan diperkaya dengan konteks etika AI, keamanan informasi, dan perlindungan data pribadi terbaru.',
        });
      }
    }
  }
  return affected;
}

export function generateBalancedPackageQuestions(
  questions: Question[],
  counts: Record<ExamCategory, number>,
  preferredCurriculum?: CurriculumVersion | 'ALL',
  allowDuplicateFallback = false
): Question[] {
  const publishedPool = questions.filter((q) => {
    const st = getEffectiveVerificationStatus(q);
    return st === 'Published' || st === 'Verified';
  });
  const basePool = publishedPool.length > 0 ? publishedPool : questions;
  const curriculumPool =
    preferredCurriculum && preferredCurriculum !== 'ALL'
      ? basePool.filter((q) => q.curriculumVersion === preferredCurriculum)
      : basePool;
  const effectivePool = curriculumPool.length >= 3 ? curriculumPool : basePool;

  const picked: Question[] = [];
  const usedIds = new Set<string>();

  (['TWK', 'TIU', 'TKP'] as ExamCategory[]).forEach((cat) => {
    const need = Math.max(0, counts[cat] || 0);
    if (need === 0) return;

    const catCandidates = effectivePool.filter((q) => q.category === cat && !usedIds.has(q.id));
    // Fallback to all published questions of same category if curriculum subset is smaller
    const fallbackCandidates =
      catCandidates.length < need
        ? basePool.filter((q) => q.category === cat && !usedIds.has(q.id) && !catCandidates.some((c) => c.id === q.id))
        : [];
    const ordered = [...catCandidates, ...fallbackCandidates];

    for (let i = 0; i < need; i += 1) {
      if (i < ordered.length) {
        picked.push(ordered[i]);
        usedIds.add(ordered[i].id);
      } else if (allowDuplicateFallback && ordered.length > 0) {
        const clone = ordered[i % ordered.length];
        picked.push({ ...clone, id: `${clone.id}-r${i}` });
      }
    }
  });

  return picked;
}
