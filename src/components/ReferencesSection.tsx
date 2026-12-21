import React from 'react';
import { Library } from 'lucide-react';

interface ReferencesSectionProps {
  referencias: string[];
}

export const ReferencesSection: React.FC<ReferencesSectionProps> = ({ referencias }) => {
  if (referencias.length === 0) return null;

  return (
    <section
      id="sec-referencias"
      aria-labelledby="heading-referencias"
      className="print-avoid-break rounded-2xl border border-slate-200/90 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900/75"
    >
      <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5 dark:border-slate-800">
        <Library className="h-5 w-5 text-[#465564] dark:text-slate-400" aria-hidden="true" />
        <h2
          id="heading-referencias"
          className="font-display text-lg font-bold text-[#0F172A] dark:text-white"
        >
          Referências Utilizadas
        </h2>
      </div>

      <ol className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#465564] dark:text-slate-300 sm:text-sm">
        {referencias.map((ref, idx) => (
          <li key={idx} className="flex gap-2.5">
            <span className="font-mono text-xs font-semibold text-slate-400">
              [{idx + 1}]
            </span>
            <span>{ref}</span>
          </li>
        ))}
      </ol>
    </section>
  );
};
