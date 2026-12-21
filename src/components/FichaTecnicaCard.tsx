import React from 'react';
import {
  BookMarked,
  Clock,
  Compass,
  GraduationCap,
  Layers,
  Link2,
  Sparkles,
  Target,
} from 'lucide-react';
import { normalizeText } from '../lib/slugify';

interface FichaTecnicaCardProps {
  ficha: Record<string, string>;
  modulo: number | null;
  moduloTitulo: string | null;
}

function getFieldIcon(key: string) {
  const k = normalizeText(key);
  if (k.includes('duracao') || k.includes('carga') || k.includes('tempo')) return Clock;
  if (k.includes('tema') || k.includes('objetivo')) return Target;
  if (k.includes('competencia') || k.includes('habilidade')) return Sparkles;
  if (k.includes('integracao') || k.includes('interdisciplinar')) return Link2;
  if (k.includes('previo') || k.includes('pre-requisito')) return BookMarked;
  if (k.includes('modulo') || k.includes('localizacao') || k.includes('posicao')) return Compass;
  if (k.includes('curso') || k.includes('eixo')) return GraduationCap;
  return Layers;
}

export const FichaTecnicaCard: React.FC<FichaTecnicaCardProps> = ({
  ficha,
  modulo,
  moduloTitulo,
}) => {
  const entries = Object.entries(ficha).filter(([key, val]) => {
    const k = normalizeText(key);
    const v = normalizeText(val);
    if (!val.trim()) return false;
    // Mantém identidade independente sem cabeçalhos institucionais governamentais redundantes
    if (k === 'instituicao' || k === 'instituicao / rede') return false;
    if (v.includes('eeep prof') && k.includes('instituicao')) return false;
    return true;
  });

  if (entries.length === 0 && !modulo) return null;

  return (
    <section
      aria-label="Ficha Curricular da Aula"
      className="print-avoid-break rounded-2xl border border-slate-200/90 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900/75"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#008241]/10 text-[#008241] dark:bg-emerald-500/15 dark:text-emerald-400">
            <Layers className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="font-display text-sm font-bold uppercase tracking-wide text-[#0F172A] dark:text-white">
            Ficha Curricular
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {modulo && (
            <span className="rounded-full bg-[#0F172A] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white dark:bg-emerald-500/20 dark:text-emerald-300">
              Módulo {modulo}
              {moduloTitulo ? ` · ${moduloTitulo}` : ''}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full border border-[#008241]/25 bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#008241] dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Clock className="h-3 w-3" aria-hidden="true" />
            50 min
          </span>
        </div>
      </div>

      {entries.length > 0 && (
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          {entries.map(([key, value]) => {
            const Icon = getFieldIcon(key);
            const cleanValue = value
              .replace(/EEEP\s+Prof[ªa]\.?\s+Maria\s+de\s+Jesus\s+Rodrigues\s+Alves\s*[•\-—]?\s*/gi, '')
              .trim();
            return (
              <div
                key={key}
                className="rounded-xl border border-slate-100 bg-slate-50/75 p-3 dark:border-slate-800/80 dark:bg-slate-950/50"
              >
                <dt className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-[#465564] dark:text-slate-400">
                  <Icon className="h-3.5 w-3.5 shrink-0 text-[#008241] dark:text-emerald-400" aria-hidden="true" />
                  <span>{key}</span>
                </dt>
                <dd className="mt-1 text-xs leading-relaxed text-[#334155] dark:text-slate-200">
                  {cleanValue || value}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
    </section>
  );
};
