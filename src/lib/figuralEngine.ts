import type {
  FiguralCellSpec,
  FiguralQuestionSpec,
  FiguralShapeType,
  OptionKey,
} from '../types';

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];

export function cellFingerprint(cell: FiguralCellSpec): string {
  return [
    cell.shape,
    ((cell.rotation % 360) + 360) % 360,
    cell.count,
    cell.fill,
    cell.reflected ? 'ref' : 'std',
    cell.dotPosition || 'none',
    (cell.scale ?? 1).toFixed(2),
  ].join('|');
}

export function validateFiguralSpec(spec: FiguralQuestionSpec): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const expectedPromptCells =
    spec.mode === 'matrix_3x3' ? 8 : spec.mode === 'analogy' ? 3 : 3;

  if (spec.cells.length !== expectedPromptCells) {
    errors.push(
      `Mode "${spec.mode}" memerlukan ${expectedPromptCells} sel soal, ditemukan ${spec.cells.length}.`
    );
  }

  if (spec.optionCells.length !== 5) {
    errors.push(`Soal figural harus memiliki tepat 5 opsi visual, ditemukan ${spec.optionCells.length}.`);
  }

  const seenFingerprints = new Set<string>();
  const seenOptionIds = new Set<string>();
  for (const opt of spec.optionCells) {
    const fp = cellFingerprint(opt.cell);
    if (seenFingerprints.has(fp)) {
      errors.push(`Opsi visual ${opt.key} duplikat atau identik dengan opsi lain.`);
    }
    seenFingerprints.add(fp);

    if (seenOptionIds.has(opt.optionId)) {
      errors.push(`ID opsi stabil "${opt.optionId}" terduplikasi.`);
    }
    seenOptionIds.add(opt.optionId);
  }

  if (!spec.optionCells.some((o) => o.optionId === spec.correctOptionId)) {
    errors.push(`correctOptionId "${spec.correctOptionId}" tidak ditemukan di optionCells.`);
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Generates a deterministic 3×3 matrix reasoning question:
 * Row shapes advance: triangle -> square -> pentagon (or custom row shape)
 * Column counts: 1 -> 2 -> 3
 * Fill cycles diagonally across rows: none -> striped -> solid
 * Bottom-right cell (?) is calculated deterministically.
 */
export function buildMatrixProgressionSpec(opts?: {
  shapesByRow?: [FiguralShapeType, FiguralShapeType, FiguralShapeType];
  correctKey?: OptionKey;
  idPrefix?: string;
}): FiguralQuestionSpec {
  const shapes: [FiguralShapeType, FiguralShapeType, FiguralShapeType] = opts?.shapesByRow ?? [
    'triangle',
    'square',
    'hexagon',
  ];
  const fills: FiguralCellSpec['fill'][] = ['none', 'striped', 'solid'];
  const rotations = [0, 45, 90];
  const prefix = opts?.idPrefix ?? 'mat-opt';

  const allCells: FiguralCellSpec[] = [];
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      allCells.push({
        shape: shapes[r],
        count: c + 1,
        fill: fills[(r + c) % 3],
        rotation: rotations[c],
        dotPosition: 'none',
      });
    }
  }

  const promptCells = allCells.slice(0, 8);
  const answerCell = allCells[8]; // row 2 (hexagon), count 3, fill (2+2)%3=1 ('striped'), rotation 90

  const distractors: FiguralCellSpec[] = [
    { ...answerCell, fill: 'solid' }, // wrong fill
    { ...answerCell, count: 2 }, // wrong count
    { ...answerCell, shape: 'pentagon' }, // wrong shape
    { ...answerCell, rotation: 0 }, // wrong rotation
  ];

  const correctKey = opts?.correctKey ?? 'C';
  const correctIdx = OPTION_KEYS.indexOf(correctKey);
  const orderedCells = [...distractors];
  orderedCells.splice(correctIdx, 0, answerCell);

  const optionCells = orderedCells.map((cell, idx) => ({
    optionId: `${prefix}-${OPTION_KEYS[idx].toLowerCase()}`,
    key: OPTION_KEYS[idx],
    cell,
  }));

  return {
    mode: 'matrix_3x3',
    ruleDescription:
      'Setiap baris menggunakan bentuk yang sama (baris 1 segitiga, baris 2 persegi, baris 3 segienam). Ke kanan jumlah bangun bertambah 1→2→3 dan rotasi bertambah +45° (0°→45°→90°). Arsiran berputar siklus: kosong → bergaris → penuh (baris+kolom mod 3). Maka sel (3,3) adalah 3 segienam bergaris pada rotasi 90°.',
    cells: promptCells,
    optionCells,
    correctOptionId: `${prefix}-${correctKey.toLowerCase()}`,
  };
}

/**
 * Generates a deterministic rotation + indicator dot position sequence:
 * Each step rotates +45° clockwise, shifts indicator dot clockwise (top->right->bottom->left),
 * and increments shape count or cycles sides.
 */
export function buildRotationSequenceSpec(opts?: {
  correctKey?: OptionKey;
  idPrefix?: string;
}): FiguralQuestionSpec {
  const prefix = opts?.idPrefix ?? 'seq-opt';
  const promptCells: FiguralCellSpec[] = [
    { shape: 'triangle', rotation: 0, count: 1, fill: 'none', dotPosition: 'top' },
    { shape: 'triangle', rotation: 90, count: 2, fill: 'half', dotPosition: 'right' },
    { shape: 'triangle', rotation: 180, count: 3, fill: 'solid', dotPosition: 'bottom' },
  ];
  // Step 4: triangle rotated 270°, count 4, fill cycles back to 'none', dot moves to 'left'
  const answerCell: FiguralCellSpec = {
    shape: 'triangle',
    rotation: 270,
    count: 4,
    fill: 'none',
    dotPosition: 'left',
  };

  const distractors: FiguralCellSpec[] = [
    { ...answerCell, dotPosition: 'top' },
    { ...answerCell, fill: 'solid' },
    { ...answerCell, rotation: 90 },
    { ...answerCell, count: 3 },
  ];

  const correctKey = opts?.correctKey ?? 'D';
  const correctIdx = OPTION_KEYS.indexOf(correctKey);
  const orderedCells = [...distractors];
  orderedCells.splice(correctIdx, 0, answerCell);

  return {
    mode: 'sequence',
    ruleDescription:
      'Setiap langkah memutar bangun segitiga +90° searah jarum jam (0°→90°→180°→270°), memindahkan titik penanda searah jarum jam (atas→kanan→bawah→kiri), menambah jumlah bangun +1 (1→2→3→4), dan mengulang pola isi (kosong→setengah→penuh→kosong).',
    cells: promptCells,
    optionCells: orderedCells.map((cell, idx) => ({
      optionId: `${prefix}-${OPTION_KEYS[idx].toLowerCase()}`,
      key: OPTION_KEYS[idx],
      cell,
    })),
    correctOptionId: `${prefix}-${correctKey.toLowerCase()}`,
  };
}

/**
 * Generates a deterministic visual analogy A : B :: C : ?
 * Transformation A -> B: +1 side (square -> pentagon), count +1, fill inverted (none -> solid), dot top -> bottom (reflection vertical).
 * Applied to C (triangle, 1, none, top) -> D (square, 2, solid, bottom).
 */
export function buildAnalogyTransformSpec(opts?: {
  correctKey?: OptionKey;
  idPrefix?: string;
}): FiguralQuestionSpec {
  const prefix = opts?.idPrefix ?? 'ana-opt';
  const promptCells: FiguralCellSpec[] = [
    { shape: 'square', rotation: 0, count: 1, fill: 'none', dotPosition: 'top' },
    { shape: 'pentagon', rotation: 0, count: 2, fill: 'solid', dotPosition: 'bottom' },
    { shape: 'triangle', rotation: 0, count: 1, fill: 'none', dotPosition: 'top' },
  ];
  const answerCell: FiguralCellSpec = {
    shape: 'square',
    rotation: 0,
    count: 2,
    fill: 'solid',
    dotPosition: 'bottom',
  };

  const distractors: FiguralCellSpec[] = [
    { shape: 'square', rotation: 0, count: 2, fill: 'none', dotPosition: 'bottom' },
    { shape: 'pentagon', rotation: 0, count: 2, fill: 'solid', dotPosition: 'bottom' },
    { shape: 'square', rotation: 0, count: 1, fill: 'solid', dotPosition: 'bottom' },
    { shape: 'square', rotation: 0, count: 2, fill: 'solid', dotPosition: 'top' },
  ];

  const correctKey = opts?.correctKey ?? 'B';
  const correctIdx = OPTION_KEYS.indexOf(correctKey);
  const orderedCells = [...distractors];
  orderedCells.splice(correctIdx, 0, answerCell);

  return {
    mode: 'analogy',
    ruleDescription:
      'Aturan transformasi dari A ke B: jumlah sisi bertambah +1 (persegi→segilima), jumlah bangun bertambah +1 (1→2), isi berubah dari kosong menjadi penuh, dan titik penanda berpindah dari atas ke bawah. Menerapkan aturan sama pada C (1 segitiga kosong bertitik atas) menghasilkan 2 persegi penuh bertitik bawah.',
    cells: promptCells,
    optionCells: orderedCells.map((cell, idx) => ({
      optionId: `${prefix}-${OPTION_KEYS[idx].toLowerCase()}`,
      key: OPTION_KEYS[idx],
      cell,
    })),
    correctOptionId: `${prefix}-${correctKey.toLowerCase()}`,
  };
}

const SHAPE_LABEL: Record<FiguralShapeType, string> = {
  triangle: 'segitiga',
  square: 'persegi',
  pentagon: 'segilima',
  hexagon: 'segienam',
  diamond: 'belah ketupat',
  circle: 'lingkaran',
  cross: 'tanda silang',
  star: 'bintang',
};

const FILL_LABEL: Record<FiguralCellSpec['fill'], string> = {
  none: 'kosong',
  half: 'setengah',
  striped: 'bergaris',
  solid: 'penuh',
};

const DOT_LABEL: Record<NonNullable<FiguralCellSpec['dotPosition']>, string> = {
  none: 'tanpa titik',
  top: 'titik atas',
  right: 'titik kanan',
  bottom: 'titik bawah',
  left: 'titik kiri',
  center: 'titik tengah',
};

export function describeFiguralCell(cell: FiguralCellSpec): string {
  const rot = ((cell.rotation % 360) + 360) % 360;
  const parts = [
    `${cell.count} ${SHAPE_LABEL[cell.shape]} ${FILL_LABEL[cell.fill]}`,
    `rotasi ${rot}°`,
  ];
  if (cell.dotPosition && cell.dotPosition !== 'none') {
    parts.push(DOT_LABEL[cell.dotPosition]);
  }
  return parts.join(', ');
}

function dedupeAndBuildSpec(
  mode: FiguralQuestionSpec['mode'],
  ruleDescription: string,
  promptCells: FiguralCellSpec[],
  answerCell: FiguralCellSpec,
  candidateDistractors: FiguralCellSpec[],
  correctKey: OptionKey,
  prefix: string
): FiguralQuestionSpec {
  const answerFp = cellFingerprint(answerCell);
  const seen = new Set<string>([answerFp]);
  const distractors: FiguralCellSpec[] = [];

  const fallbacks: FiguralCellSpec[] = [
    { ...answerCell, fill: answerCell.fill === 'solid' ? 'none' : 'solid' },
    { ...answerCell, fill: answerCell.fill === 'striped' ? 'half' : 'striped' },
    { ...answerCell, rotation: (answerCell.rotation + 90) % 360 },
    { ...answerCell, rotation: (answerCell.rotation + 180) % 360 },
    { ...answerCell, count: answerCell.count >= 4 ? 1 : answerCell.count + 1 },
    { ...answerCell, count: answerCell.count <= 1 ? 3 : answerCell.count - 1 },
    {
      ...answerCell,
      dotPosition:
        answerCell.dotPosition === 'top'
          ? 'bottom'
          : answerCell.dotPosition === 'left'
            ? 'right'
            : answerCell.dotPosition === 'right'
              ? 'left'
              : answerCell.dotPosition === 'bottom'
                ? 'top'
                : 'center',
    },
    {
      ...answerCell,
      shape: answerCell.shape === 'triangle' ? 'square' : 'triangle',
    },
  ];

  for (const cand of [...candidateDistractors, ...fallbacks]) {
    const fp = cellFingerprint(cand);
    if (!seen.has(fp)) {
      seen.add(fp);
      distractors.push(cand);
      if (distractors.length === 4) break;
    }
  }

  const correctIdx = OPTION_KEYS.indexOf(correctKey);
  const orderedCells = [...distractors];
  orderedCells.splice(correctIdx, 0, answerCell);

  return {
    mode,
    ruleDescription,
    cells: promptCells,
    optionCells: orderedCells.map((cell, idx) => ({
      optionId: `${prefix}-${OPTION_KEYS[idx].toLowerCase()}`,
      key: OPTION_KEYS[idx],
      cell,
    })),
    correctOptionId: `${prefix}-${correctKey.toLowerCase()}`,
  };
}

export function buildSequenceVariantSpec(opts: {
  shape: FiguralShapeType;
  startRotation: number;
  rotStep: number;
  counts: [number, number, number, number];
  fills: [
    FiguralCellSpec['fill'],
    FiguralCellSpec['fill'],
    FiguralCellSpec['fill'],
    FiguralCellSpec['fill'],
  ];
  dots: [
    NonNullable<FiguralCellSpec['dotPosition']>,
    NonNullable<FiguralCellSpec['dotPosition']>,
    NonNullable<FiguralCellSpec['dotPosition']>,
    NonNullable<FiguralCellSpec['dotPosition']>,
  ];
  correctKey: OptionKey;
  idPrefix: string;
  ruleDescription: string;
}): FiguralQuestionSpec {
  const cells4: FiguralCellSpec[] = [0, 1, 2, 3].map((step) => ({
    shape: opts.shape,
    rotation: (((opts.startRotation + step * opts.rotStep) % 360) + 360) % 360,
    count: opts.counts[step],
    fill: opts.fills[step],
    dotPosition: opts.dots[step],
  }));

  const promptCells = cells4.slice(0, 3);
  const answerCell = cells4[3];

  const distractors: FiguralCellSpec[] = [
    { ...answerCell, rotation: (answerCell.rotation + 90) % 360 },
    { ...answerCell, fill: answerCell.fill === 'solid' ? 'none' : 'solid' },
    { ...answerCell, dotPosition: opts.dots[1] === answerCell.dotPosition ? 'center' : opts.dots[1] },
    { ...answerCell, count: answerCell.count === 1 ? 2 : answerCell.count - 1 },
  ];

  return dedupeAndBuildSpec(
    'sequence',
    opts.ruleDescription,
    promptCells,
    answerCell,
    distractors,
    opts.correctKey,
    opts.idPrefix
  );
}

export function buildAnalogyVariantSpec(opts: {
  cellA: FiguralCellSpec;
  cellB: FiguralCellSpec;
  cellC: FiguralCellSpec;
  cellD: FiguralCellSpec;
  correctKey: OptionKey;
  idPrefix: string;
  ruleDescription: string;
}): FiguralQuestionSpec {
  const distractors: FiguralCellSpec[] = [
    { ...opts.cellD, fill: opts.cellA.fill },
    { ...opts.cellD, shape: opts.cellB.shape },
    { ...opts.cellD, rotation: (opts.cellD.rotation + 90) % 360 },
    { ...opts.cellD, count: opts.cellC.count },
  ];

  return dedupeAndBuildSpec(
    'analogy',
    opts.ruleDescription,
    [opts.cellA, opts.cellB, opts.cellC],
    opts.cellD,
    distractors,
    opts.correctKey,
    opts.idPrefix
  );
}

export function buildMatrixVariantSpec(opts: {
  shapesByRow: [FiguralShapeType, FiguralShapeType, FiguralShapeType];
  fills: [FiguralCellSpec['fill'], FiguralCellSpec['fill'], FiguralCellSpec['fill']];
  rotationsByCol: [number, number, number];
  countsByCol?: [number, number, number];
  dotByRow?: [
    NonNullable<FiguralCellSpec['dotPosition']>,
    NonNullable<FiguralCellSpec['dotPosition']>,
    NonNullable<FiguralCellSpec['dotPosition']>,
  ];
  correctKey: OptionKey;
  idPrefix: string;
  ruleDescription: string;
}): FiguralQuestionSpec {
  const counts = opts.countsByCol ?? [1, 2, 3];
  const dots = opts.dotByRow ?? ['none', 'none', 'none'];
  const allCells: FiguralCellSpec[] = [];
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      allCells.push({
        shape: opts.shapesByRow[r],
        count: counts[c],
        fill: opts.fills[(r + c) % 3],
        rotation: ((opts.rotationsByCol[c] % 360) + 360) % 360,
        dotPosition: dots[r],
      });
    }
  }
  const promptCells = allCells.slice(0, 8);
  const answerCell = allCells[8];
  const distractors: FiguralCellSpec[] = [
    { ...answerCell, fill: opts.fills[(2 + 1) % 3] },
    { ...answerCell, count: counts[1] },
    { ...answerCell, shape: opts.shapesByRow[1] },
    { ...answerCell, rotation: (answerCell.rotation + 90) % 360 },
  ];

  return dedupeAndBuildSpec(
    'matrix_3x3',
    opts.ruleDescription,
    promptCells,
    answerCell,
    distractors,
    opts.correctKey,
    opts.idPrefix
  );
}

