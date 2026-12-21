import React from 'react';
import { BookA } from 'lucide-react';
import type { GlossarioItem } from '../types/curriculum';

interface GlossarySectionProps {
  items: GlossarioItem[];
}

export const GlossarySection: React.FC<GlossarySectionProps> = ({ items }) => {
  if (items.length === 0) return null;

  return (
    <section
      id="sec-glossario"
      aria-labelledby="heading-glossario"
      className="space-y-4"
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-950/70 dark:text-indigo-300">
          <BookA className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2
            id="heading-glossario"
            className="font-display text-xl font-bold text-[#0F172A] dark:text-white"
          >
            Glossário Rápido
          </h2>
          <p className="text-xs text-[#465564] dark:text-slate-400">
            Termos essenciais desta aula para consulta técnica.
          </p>
        </div>
      </div>

      <dl className="grid gap-3 sm:grid-cols-2">
        {items.map((item, idx) => (
          <div
            key={`${item.termo}-${idx}`}
            className="print-avoid-break rounded-2xl border border-slate-200/90 bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900/75"
          >
            <dt className="font-display text-sm font-bold text-[#0F172A] dark:text-emerald-300">
              {item.termo}
            </dt>
            <dd className="mt-1.5 text-xs leading-relaxed text-[#334155] dark:text-slate-300 sm:text-sm">
              {item.definicao}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
};
