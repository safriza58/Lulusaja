import { useMemo } from 'react';
import katex from 'katex';

interface MathFormulaProps {
  latex: string;
  block?: boolean;
  className?: string;
}

export function MathFormula({ latex, block = true, className = '' }: MathFormulaProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode: block,
        throwOnError: false,
        strict: 'ignore',
      });
    } catch {
      return '';
    }
  }, [latex, block]);

  if (!html) {
    return (
      <span className={`font-mono text-sm ${className}`}>{latex}</span>
    );
  }

  return (
    <div
      className={`overflow-x-auto rounded-lg bg-slate-100/80 dark:bg-slate-800/70 px-4 py-2.5 text-slate-900 dark:text-slate-100 ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
