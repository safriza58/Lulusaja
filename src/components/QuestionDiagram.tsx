import type { FiguralCellSpec, FiguralQuestionSpec, OptionKey } from '../types';

interface QuestionDiagramProps {
  type?: 'figural_sequence' | 'venn_silogisme' | 'bar_chart_ratio';
  figuralSpec?: Omit<FiguralQuestionSpec, 'correctOptionId' | 'ruleDescription'>;
  selectedOptionKey?: OptionKey;
  correctOptionKey?: OptionKey;
  showAnswerFeedback?: boolean;
}

function getPolygonPoints(sides: number, cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < sides; i += 1) {
    const angle = (-Math.PI / 2) + (i * 2 * Math.PI) / sides;
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
  }
  return pts.join(' ');
}

function renderSingleShape(
  cell: FiguralCellSpec,
  cx: number,
  cy: number,
  size: number,
  uid: string
) {
  const stroke = 'currentColor';
  const r = size * 0.44;
  const fillVal =
    cell.fill === 'solid'
      ? 'currentColor'
      : cell.fill === 'striped'
        ? `url(#stripe-${uid})`
        : cell.fill === 'half'
          ? `url(#half-${uid})`
          : 'none';

  const transform = `rotate(${cell.rotation} ${cx} ${cy})${
    cell.reflected ? ` translate(${cx * 2} 0) scale(-1 1)` : ''
  }`;

  const shapeEl = (() => {
    switch (cell.shape) {
      case 'triangle':
        return (
          <polygon
            points={getPolygonPoints(3, cx, cy, r * 1.1)}
            fill={fillVal}
            stroke={stroke}
            strokeWidth="2"
          />
        );
      case 'square':
        return (
          <rect
            x={cx - r * 0.88}
            y={cy - r * 0.88}
            width={r * 1.76}
            height={r * 1.76}
            fill={fillVal}
            stroke={stroke}
            strokeWidth="2"
          />
        );
      case 'pentagon':
        return (
          <polygon
            points={getPolygonPoints(5, cx, cy, r)}
            fill={fillVal}
            stroke={stroke}
            strokeWidth="2"
          />
        );
      case 'hexagon':
        return (
          <polygon
            points={getPolygonPoints(6, cx, cy, r)}
            fill={fillVal}
            stroke={stroke}
            strokeWidth="2"
          />
        );
      case 'diamond':
        return (
          <polygon
            points={`${cx},${cy - r} ${cx + r * 0.82},${cy} ${cx},${cy + r} ${cx - r * 0.82},${cy}`}
            fill={fillVal}
            stroke={stroke}
            strokeWidth="2"
          />
        );
      case 'cross': {
        const w = r * 0.42;
        const pts = [
          [cx - w, cy - r],
          [cx + w, cy - r],
          [cx + w, cy - w],
          [cx + r, cy - w],
          [cx + r, cy + w],
          [cx + w, cy + w],
          [cx + w, cy + r],
          [cx - w, cy + r],
          [cx - w, cy + w],
          [cx - r, cy + w],
          [cx - r, cy - w],
          [cx - w, cy - w],
        ]
          .map((p) => p.join(','))
          .join(' ');
        return <polygon points={pts} fill={fillVal} stroke={stroke} strokeWidth="2" />;
      }
      case 'star': {
        const pts: string[] = [];
        for (let i = 0; i < 10; i += 1) {
          const rad = i % 2 === 0 ? r * 1.05 : r * 0.46;
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
        }
        return <polygon points={pts.join(' ')} fill={fillVal} stroke={stroke} strokeWidth="2" />;
      }
      case 'circle':
      default:
        return (
          <circle cx={cx} cy={cy} r={r * 0.92} fill={fillVal} stroke={stroke} strokeWidth="2" />
        );
    }
  })();

  return <g transform={transform}>{shapeEl}</g>;
}

export function FiguralCellSvg({
  cell,
  size = 64,
  idSuffix = 'c',
  className = '',
}: {
  cell: FiguralCellSpec;
  size?: number;
  idSuffix?: string;
  className?: string;
}) {
  const uid = idSuffix.replace(/[^a-zA-Z0-9_-]/g, '');
  const centers: [number, number][] = (() => {
    if (cell.count <= 1) return [[32, 32]];
    if (cell.count === 2) return [[19, 32], [45, 32]];
    if (cell.count === 3) return [[32, 18], [19, 44], [45, 44]];
    return [[19, 19], [45, 19], [19, 45], [45, 45]];
  })();
  const unitSize = cell.count <= 1 ? 38 : cell.count === 2 ? 24 : 21;

  const dotCoords = (() => {
    switch (cell.dotPosition) {
      case 'top':
        return { x: 32, y: 7 };
      case 'right':
        return { x: 57, y: 32 };
      case 'bottom':
        return { x: 32, y: 57 };
      case 'left':
        return { x: 7, y: 32 };
      case 'center':
        return { x: 32, y: 32 };
      default:
        return null;
    }
  })();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`text-[#0F766E] dark:text-[#2DD4BF] shrink-0 ${className}`}
      aria-label={`${cell.count} ${cell.shape} ${cell.fill} rotasi ${cell.rotation} derajat`}
    >
      <defs>
        <pattern
          id={`stripe-${uid}`}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="5" stroke="currentColor" strokeWidth="2.2" />
        </pattern>
        <linearGradient id={`half-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="50%" stopColor="currentColor" stopOpacity="0.95" />
          <stop offset="50%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      {centers.map(([cx, cy], idx) => (
        <g key={idx}>{renderSingleShape(cell, cx, cy, unitSize, uid)}</g>
      ))}
      {dotCoords && (
        <circle
          cx={dotCoords.x}
          cy={dotCoords.y}
          r="3.8"
          className="fill-emerald-600 dark:fill-emerald-400"
        />
      )}
    </svg>
  );
}

export function QuestionDiagram({
  type,
  figuralSpec,
  selectedOptionKey,
  correctOptionKey,
  showAnswerFeedback,
}: QuestionDiagramProps) {
  if (figuralSpec) {
    const modeLabel =
      figuralSpec.mode === 'matrix_3x3'
        ? 'Penalaran Matriks 3×3 (pola baris & kolom)'
        : figuralSpec.mode === 'analogy'
          ? 'Analogi Figural (A : B :: C : ?)'
          : 'Serial Gambar (urutan pola 1 → 2 → 3 → ?)';

    return (
      <div className="my-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-4">
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">{modeLabel}</p>

        {/* Prompt Grid */}
        {figuralSpec.mode === 'matrix_3x3' ? (
          <div className="grid grid-cols-3 gap-2 sm:gap-3 max-w-[260px] mx-auto">
            {figuralSpec.cells.map((cell, idx) => (
              <div
                key={idx}
                className="aspect-square rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 flex items-center justify-center p-1"
              >
                <FiguralCellSvg cell={cell} size={64} idSuffix={`m-${idx}`} className="w-full h-full" />
              </div>
            ))}
            <div className="aspect-square rounded-lg border-2 border-dashed border-[#0F766E] dark:border-[#2DD4BF] bg-[#F0FDFA] dark:bg-[#0F766E]/20 flex items-center justify-center text-2xl font-bold text-[#0F766E] dark:text-[#2DD4BF]">
              ?
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            {figuralSpec.cells.map((cell, idx) => (
              <div key={idx} className="flex items-center gap-2 sm:gap-3">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 flex items-center justify-center p-1">
                  <FiguralCellSvg cell={cell} size={64} idSuffix={`s-${idx}`} className="w-full h-full" />
                </div>
                {figuralSpec.mode === 'analogy' && idx === 0 && (
                  <span className="text-slate-400 font-bold text-lg" aria-hidden="true">:</span>
                )}
                {figuralSpec.mode === 'analogy' && idx === 1 && (
                  <span className="text-slate-500 font-bold text-lg px-1" aria-hidden="true">::</span>
                )}
                {figuralSpec.mode === 'analogy' && idx === 2 && (
                  <span className="text-slate-400 font-bold text-lg" aria-hidden="true">:</span>
                )}
                {figuralSpec.mode === 'sequence' && (
                  <span className="text-slate-400 font-bold" aria-hidden="true">→</span>
                )}
              </div>
            ))}
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg border-2 border-dashed border-[#0F766E] dark:border-[#2DD4BF] bg-[#F0FDFA] dark:bg-[#0F766E]/20 flex items-center justify-center text-2xl font-bold text-[#0F766E] dark:text-[#2DD4BF]">
              ?
            </div>
          </div>
        )}

        {/* Five visually distinct answer options */}
        <div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2 text-center">
            Pilihan pola jawaban (A–E):
          </p>
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5 max-w-md mx-auto">
            {figuralSpec.optionCells.map((opt) => {
              const isSelected = selectedOptionKey === opt.key;
              const isRight = showAnswerFeedback && correctOptionKey === opt.key;
              const isWrong = showAnswerFeedback && isSelected && correctOptionKey !== opt.key;
              let cls = 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900';
              if (isRight) cls = 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 ring-1 ring-emerald-500';
              else if (isWrong) cls = 'border-red-500 bg-red-50 dark:bg-red-950/50 ring-1 ring-red-400';
              else if (isSelected) cls = 'border-[#0F766E] bg-[#F0FDFA] dark:border-[#2DD4BF] dark:bg-[#0F766E]/25 ring-1 ring-[#14B8A6]';
              return (
                <div
                  key={opt.optionId}
                  className={`rounded-lg border p-1 sm:p-1.5 flex flex-col items-center gap-1 ${cls}`}
                >
                  <FiguralCellSvg
                    cell={opt.cell}
                    size={48}
                    idSuffix={`o-${opt.optionId}`}
                    className="w-full h-11 sm:h-12"
                  />
                  <span className="text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200">
                    {opt.key}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (type === 'figural_sequence') {
    return (
      <div className="my-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
          Diagram pola rotasi dan jumlah sisi
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <div className="flex flex-col items-center gap-1.5">
            <svg width="72" height="72" viewBox="0 0 72 72" aria-label="Segitiga panah atas">
              <polygon points="36,10 62,56 10,56" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-[#0F766E] dark:text-[#2DD4BF]" />
              <line x1="36" y1="48" x2="36" y2="28" stroke="currentColor" strokeWidth="2.5" className="text-emerald-600 dark:text-emerald-400" />
              <polyline points="30,34 36,28 42,34" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-600 dark:text-emerald-400" />
            </svg>
            <span className="text-xs font-mono text-slate-600 dark:text-slate-300">1. 3 sisi · Atas</span>
          </div>
          <span className="text-slate-400 text-lg font-medium" aria-hidden="true">→</span>
          <div className="flex flex-col items-center gap-1.5">
            <svg width="72" height="72" viewBox="0 0 72 72" aria-label="Persegi panah kanan">
              <rect x="14" y="14" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-[#0F766E] dark:text-[#2DD4BF]" />
              <line x1="25" y1="36" x2="47" y2="36" stroke="currentColor" strokeWidth="2.5" className="text-emerald-600 dark:text-emerald-400" />
              <polyline points="41,30 47,36 41,42" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-600 dark:text-emerald-400" />
            </svg>
            <span className="text-xs font-mono text-slate-600 dark:text-slate-300">2. 4 sisi · Kanan</span>
          </div>
          <span className="text-slate-400 text-lg font-medium" aria-hidden="true">→</span>
          <div className="flex flex-col items-center gap-1.5">
            <svg width="72" height="72" viewBox="0 0 72 72" aria-label="Segilima panah bawah">
              <polygon points="36,10 61,28 52,58 20,58 11,28" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-[#0F766E] dark:text-[#2DD4BF]" />
              <line x1="36" y1="25" x2="36" y2="47" stroke="currentColor" strokeWidth="2.5" className="text-emerald-600 dark:text-emerald-400" />
              <polyline points="30,41 36,47 42,41" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-600 dark:text-emerald-400" />
            </svg>
            <span className="text-xs font-mono text-slate-600 dark:text-slate-300">3. 5 sisi · Bawah</span>
          </div>
          <span className="text-slate-400 text-lg font-medium" aria-hidden="true">→</span>
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-[72px] h-[72px] rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center text-2xl font-bold text-slate-400">
              ?
            </div>
            <span className="text-xs font-mono text-slate-500">4. Bentuk ?</span>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'venn_silogisme') {
    return (
      <div className="my-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
          Ilustrasi himpunan silogisme
        </p>
        <svg viewBox="0 0 380 150" className="w-full max-w-sm mx-auto" aria-label="Diagram Venn Silogisme">
          <circle cx="145" cy="75" r="58" fill="#0F766E" fillOpacity="0.1" stroke="#0F766E" strokeWidth="2" />
          <circle cx="122" cy="78" r="28" fill="#059669" fillOpacity="0.18" stroke="#059669" strokeWidth="2" />
          <circle cx="235" cy="75" r="52" fill="#d97706" fillOpacity="0.12" stroke="#d97706" strokeWidth="2" strokeDasharray="5 4" />
          <text x="122" y="82" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11px] font-semibold">Analis</text>
          <text x="148" y="34" textAnchor="middle" className="fill-[#0F766E] dark:fill-[#2DD4BF] text-[10px] font-medium">Peserta Pelatihan</text>
          <text x="242" y="79" textAnchor="middle" className="fill-amber-800 dark:fill-amber-300 text-[11px] font-semibold">Luar Kota</text>
        </svg>
      </div>
    );
  }

  return null;
}
