import React from 'react';
import { Table2 } from 'lucide-react';
import type { TabelaBlock } from '../types/curriculum';

interface DataTableProps {
  bloco: TabelaBlock;
}

export const DataTable: React.FC<DataTableProps> = ({ bloco }) => {
  return (
    <div className="print-avoid-break overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900/75">
      {bloco.legenda && (
        <div className="flex items-center gap-2 border-b border-slate-200/80 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/60">
          <Table2 className="h-4 w-4 shrink-0 text-[#008241] dark:text-emerald-400" aria-hidden="true" />
          <p className="font-display text-sm font-semibold text-[#0F172A] dark:text-slate-100">
            {bloco.legenda}
          </p>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[540px] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[#0F172A] text-white dark:bg-slate-800">
              {bloco.cabecalho.map((col, idx) => (
                <th
                  key={idx}
                  scope="col"
                  className="px-4 py-3 font-display text-xs font-semibold uppercase tracking-wide"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
            {bloco.linhas.map((row, rIdx) => (
              <tr
                key={rIdx}
                className="transition-colors odd:bg-white even:bg-slate-50/60 hover:bg-[#ECFDF5]/40 dark:odd:bg-slate-900/40 dark:even:bg-slate-900/80 dark:hover:bg-emerald-950/30"
              >
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={`px-4 py-3 align-top text-xs leading-relaxed text-[#334155] dark:text-slate-200 sm:text-sm ${
                      cIdx === 0 ? 'font-semibold text-[#0F172A] dark:text-white' : ''
                    }`}
                  >
                    {cell || '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
