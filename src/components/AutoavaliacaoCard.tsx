import React, { useEffect, useState } from 'react';
import { CheckSquare, ClipboardCheck, Square } from 'lucide-react';
import {
  getAutoavaliacaoChecks,
  toggleAutoavaliacaoCheck,
} from '../lib/storage';

interface AutoavaliacaoCardProps {
  disciplinaId: string;
  slug: string;
  items: string[];
}

export const AutoavaliacaoCard: React.FC<AutoavaliacaoCardProps> = ({
  disciplinaId,
  slug,
  items,
}) => {
  const [checked, setChecked] = useState<number[]>([]);

  useEffect(() => {
    setChecked(getAutoavaliacaoChecks(disciplinaId, slug));
  }, [disciplinaId, slug]);

  if (items.length === 0) return null;

  const checkedSet = new Set(checked);
  const doneCount = checked.filter((i) => i < items.length).length;

  const handleToggle = (idx: number) => {
    const updated = toggleAutoavaliacaoCheck(disciplinaId, slug, idx);
    setChecked(updated);
  };

  return (
    <section
      id="sec-autoavaliacao"
      aria-labelledby="heading-autoavaliacao"
      className="print-avoid-break rounded-2xl border border-[#008241]/25 bg-white p-6 shadow-soft dark:border-emerald-500/30 dark:bg-slate-900/80"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#008241] dark:bg-emerald-950/80 dark:text-emerald-400">
            <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="heading-autoavaliacao"
              className="font-display text-lg font-bold text-[#0F172A] dark:text-white"
            >
              Autoavaliação da Aprendizagem
            </h2>
            <p className="text-xs text-[#465564] dark:text-slate-400">
              Marque os critérios que você já consegue explicar ou aplicar (salvo automaticamente).
            </p>
          </div>
        </div>

        <span className="rounded-full bg-[#ECFDF5] px-3 py-1 font-mono text-xs font-semibold text-[#008241] dark:bg-emerald-950/70 dark:text-emerald-300">
          {doneCount}/{items.length} marcados
        </span>
      </div>

      <ul className="mt-4 space-y-2.5">
        {items.map((item, idx) => {
          const isChecked = checkedSet.has(idx);
          return (
            <li key={idx}>
              <button
                type="button"
                role="checkbox"
                aria-checked={isChecked}
                onClick={() => handleToggle(idx)}
                className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition-all ${
                  isChecked
                    ? 'border-[#008241]/40 bg-[#ECFDF5]/70 text-[#0F172A] dark:border-emerald-500/40 dark:bg-emerald-950/35 dark:text-emerald-50'
                    : 'border-slate-200/80 bg-slate-50/60 text-[#334155] hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-200 dark:hover:border-slate-700'
                }`}
              >
                <span className="mt-0.5 shrink-0" aria-hidden="true">
                  {isChecked ? (
                    <CheckSquare className="h-5 w-5 text-[#008241] dark:text-emerald-400" />
                  ) : (
                    <Square className="h-5 w-5 text-slate-400 dark:text-slate-500" />
                  )}
                </span>
                <span className={`leading-relaxed ${isChecked ? 'font-medium' : ''}`}>
                  {item}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
