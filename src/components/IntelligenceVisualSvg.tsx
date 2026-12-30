import { useId } from 'react';
import type { IntelligenceVisualSpec, VisualCellItem } from '../lib/intelligenceTypes';

interface VisualCellSvgProps {
  item: VisualCellItem;
  sizePx?: number;
  label?: string;
}

function getObjectCenters(count: number): [number, number][] {
  if (count <= 1) return [[50, 50]];
  if (count === 2) return [[30, 50], [70, 50]];
  if (count === 3) return [[50, 28], [28, 70], [72, 70]];
  return [[30, 30], [70, 30], [30, 70], [70, 70]];
}

function renderShapePath(shape: VisualCellItem['shape'], cx: number, cy: number, r: number) {
  switch (shape) {
    case 'circle':
      return <circle cx={cx} cy={cy} r={r} />;
    case 'square':
      return <rect x={cx - r} y={cy - r} width={r * 2} height={r * 2} rx={1.5} />;
    case 'diamond':
      return <polygon points={`${cx},${cy - r * 1.15} ${cx + r * 1.05},${cy} ${cx},${cy + r * 1.15} ${cx - r * 1.05},${cy}`} />;
    case 'triangle':
      return <polygon points={`${cx},${cy - r * 1.1} ${cx + r * 1.08},${cy + r * 0.9} ${cx - r * 1.08},${cy + r * 0.9}`} />;
    case 'pentagon': {
      const pts = Array.from({ length: 5 }, (_, i) => {
        const a = ((i * 72 - 90) * Math.PI) / 180;
        return `${cx + r * 1.08 * Math.cos(a)},${cy + r * 1.08 * Math.sin(a)}`;
      }).join(' ');
      return <polygon points={pts} />;
    }
    case 'hexagon': {
      const pts = Array.from({ length: 6 }, (_, i) => {
        const a = ((i * 60 - 90) * Math.PI) / 180;
        return `${cx + r * 1.08 * Math.cos(a)},${cy + r * 1.08 * Math.sin(a)}`;
      }).join(' ');
      return <polygon points={pts} />;
    }
    case 'arrow':
      return (
        <polygon
          points={`${cx},${cy - r * 1.15} ${cx + r * 0.95},${cy - r * 0.05} ${cx + r * 0.36},${cy - r * 0.05} ${cx + r * 0.36},${cy + r * 1.05} ${cx - r * 0.36},${cy + r * 1.05} ${cx - r * 0.36},${cy - r * 0.05} ${cx - r * 0.95},${cy - r * 0.05}`}
        />
      );
    case 'cross': {
      const w = r * 0.38;
      return (
        <polygon
          points={`${cx - w},${cy - r} ${cx + w},${cy - r} ${cx + w},${cy - w} ${cx + r},${cy - w} ${cx + r},${cy + w} ${cx + w},${cy + w} ${cx + w},${cy + r} ${cx - w},${cy + r} ${cx - w},${cy + w} ${cx - r},${cy + w} ${cx - r},${cy - w} ${cx - w},${cy - w}`}
        />
      );
    }
    default:
      return <circle cx={cx} cy={cy} r={r} />;
  }
}

export function VisualCellSvg({ item, sizePx = 76, label }: VisualCellSvgProps) {
  const uid = useId().replace(/:/g, '');
  const stripeId = `stripe-${uid}`;
  const halfId = `half-${uid}`;
  const centers = getObjectCenters(item.count);
  const radius =
    item.count === 1
      ? item.size === 'lg'
        ? 27
        : item.size === 'sm'
          ? 18
          : 23
      : item.count === 2
        ? 14
        : 12;

  const fillValue =
    item.fill === 'solid'
      ? '#191B30'
      : item.fill === 'striped'
        ? `url(#${stripeId})`
        : item.fill === 'half'
          ? `url(#${halfId})`
          : '#FFFFFF';

  const dotCoords =
    item.dot === 'top'
      ? [50, 11]
      : item.dot === 'right'
        ? [89, 50]
        : item.dot === 'bottom'
          ? [50, 89]
          : item.dot === 'left'
            ? [11, 50]
            : item.dot === 'center'
              ? [50, 50]
              : null;

  return (
    <svg
      width={sizePx}
      height={sizePx}
      viewBox="0 0 100 100"
      role="img"
      aria-label={label || `${item.shape} ${item.count} rotasi ${item.rotation} derajat`}
      className="rounded-lg bg-white border border-[#E5E5EE] shrink-0"
    >
      <defs>
        <pattern
          id={stripeId}
          width="8"
          height="8"
          patternTransform="rotate(45 0 0)"
          patternUnits="userSpaceOnUse"
        >
          <rect width="8" height="8" fill="#FFFFFF" />
          <line x1="0" y1="0" x2="0" y2="8" stroke="#0F766E" strokeWidth="3.5" />
        </pattern>
        <linearGradient id={halfId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="50%" stopColor="#191B30" />
          <stop offset="50%" stopColor="#FFFFFF" />
        </linearGradient>
      </defs>

      <g fill={fillValue} stroke="#191B30" strokeWidth="3" strokeLinejoin="round">
        {centers.map(([cx, cy], idx) => (
          <g key={idx} transform={`rotate(${item.rotation} ${cx} ${cy})`}>
            {renderShapePath(item.shape, cx, cy, radius)}
          </g>
        ))}
      </g>

      {dotCoords && (
        <circle cx={dotCoords[0]} cy={dotCoords[1]} r="5.5" fill="#0F766E" stroke="#FFFFFF" strokeWidth="1.5" />
      )}
    </svg>
  );
}

interface IntelligenceVisualPromptProps {
  spec: IntelligenceVisualSpec;
}

export function IntelligenceVisualPrompt({ spec }: IntelligenceVisualPromptProps) {
  if (spec.mode === 'odd_one_out') {
    return (
      <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-[#F8F8FB] dark:bg-slate-800/40 p-4">
        <p className="text-[11px] font-medium text-[#606176] dark:text-[#B5B5CA] mb-3">
          {spec.caption}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {spec.optionCells.map((oc) => (
            <div
              key={oc.optionId}
              className="flex flex-col items-center gap-1.5 rounded-lg border border-[#E5E5EE] dark:border-[#303044] bg-white dark:bg-[#191927] p-3"
            >
              <VisualCellSvg item={oc.cell} sizePx={78} label={`Pola ${oc.key}`} />
              <span className="text-xs font-bold text-[#191B30] dark:text-white">{oc.key}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (spec.mode === 'matrix_3x3') {
    return (
      <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-[#F8F8FB] dark:bg-slate-800/40 p-4">
        <p className="text-[11px] font-medium text-[#606176] dark:text-[#B5B5CA] mb-3">
          {spec.caption}
        </p>
        <div className="inline-grid grid-cols-3 gap-2.5 p-2.5 rounded-xl bg-white dark:bg-[#191927] border border-[#E5E5EE] dark:border-[#303044]">
          {spec.promptCells.slice(0, 8).map((c, idx) => (
            <VisualCellSvg key={idx} item={c} sizePx={72} label={`Sel matriks ${idx + 1}`} />
          ))}
          <div className="h-[72px] w-[72px] rounded-lg border-2 border-dashed border-[#0F766E] bg-[#F0FDFA] flex items-center justify-center text-xl font-bold text-[#0F766E]">
            ?
          </div>
        </div>
      </div>
    );
  }

  if (spec.mode === 'analogy_pair') {
    const [a, b, c] = spec.promptCells;
    return (
      <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-[#F8F8FB] dark:bg-slate-800/40 p-4">
        <p className="text-[11px] font-medium text-[#606176] dark:text-[#B5B5CA] mb-3">
          {spec.caption}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {a && <VisualCellSvg item={a} sizePx={74} label="Bentuk A" />}
          <span className="text-sm font-bold text-[#606176]">→</span>
          {b && <VisualCellSvg item={b} sizePx={74} label="Bentuk B" />}
          <span className="mx-1 text-base font-bold text-[#191B30] dark:text-white">::</span>
          {c && <VisualCellSvg item={c} sizePx={74} label="Bentuk C" />}
          <span className="text-sm font-bold text-[#606176]">→</span>
          <div className="h-[74px] w-[74px] rounded-lg border-2 border-dashed border-[#0F766E] bg-[#F0FDFA] flex items-center justify-center text-xl font-bold text-[#0F766E]">
            ?
          </div>
        </div>
      </div>
    );
  }

  // sequence_4
  return (
    <div className="rounded-xl border border-[#E5E5EE] dark:border-[#303044] bg-[#F8F8FB] dark:bg-slate-800/40 p-4">
      <p className="text-[11px] font-medium text-[#606176] dark:text-[#B5B5CA] mb-3">
        {spec.caption}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {spec.promptCells.map((c, idx) => (
          <div key={idx} className="flex items-center gap-3">
            <VisualCellSvg item={c} sizePx={74} label={`Langkah ${idx + 1}`} />
            <span className="text-sm font-bold text-[#606176]">→</span>
          </div>
        ))}
        <div className="h-[74px] w-[74px] rounded-lg border-2 border-dashed border-[#0F766E] bg-[#F0FDFA] flex items-center justify-center text-xl font-bold text-[#0F766E]">
          ?
        </div>
      </div>
    </div>
  );
}
