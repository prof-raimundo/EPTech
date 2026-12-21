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
      <div className="flex items-center justify-between gap-2.5 border-b border-slate-100 pb-3.5 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <Library className="h-5 w-5 text-[#465564] dark:text-slate-400" aria-hidden="true" />
          <div>
            <h2
              id="heading-referencias"
              className="font-display text-lg font-bold text-[#0F172A] dark:text-white"
            >
              Referências Consolidadas da Disciplina
            </h2>
            <p className="text-xs text-[#465564] dark:text-slate-400">
              Compilação completa das obras e documentos utilizados ao longo das 40 aulas.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#465564] dark:bg-slate-800 dark:text-slate-300">
          {referencias.length}
        </span>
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
