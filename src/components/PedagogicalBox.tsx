import React, { useState } from 'react';
import {
  Accessibility,
  AlertTriangle,
  BookmarkCheck,
  Briefcase,
  ChevronDown,
  Compass,
  FileSearch,
  KeyRound,
  Leaf,
  Lightbulb,
  Maximize2,
  Network,
  Rocket,
  Scale,
  ShieldAlert,
  Target,
  X,
} from 'lucide-react';
import type { BoxBlock } from '../types/curriculum';

interface PedagogicalBoxProps {
  bloco: BoxBlock;
}

interface VariantStyle {
  icon: React.ComponentType<{ className?: string }>;
  container: string;
  badge: string;
  borderAccent: string;
  titleColor: string;
}

const VARIANT_STYLES: Record<string, VariantStyle> = {
  'situacao-problema': {
    icon: Compass,
    container: 'bg-[#EFF6FF] border-[#2563EB]/30 dark:bg-blue-950/35 dark:border-blue-500/35',
    badge: 'bg-[#2563EB] text-white',
    borderAccent: 'border-l-4 border-l-[#2563EB]',
    titleColor: 'text-[#1E40AF] dark:text-blue-300',
  },
  'conceito-chave': {
    icon: KeyRound,
    container: 'bg-[#EFF6FF] border-[#2563EB]/30 dark:bg-blue-950/35 dark:border-blue-500/35',
    badge: 'bg-[#2563EB] text-white',
    borderAccent: 'border-l-4 border-l-[#2563EB]',
    titleColor: 'text-[#1E40AF] dark:text-blue-300',
  },
  'erros-frequentes': {
    icon: AlertTriangle,
    container: 'bg-[#FFFBEB] border-[#B45309]/30 dark:bg-amber-950/35 dark:border-amber-500/35',
    badge: 'bg-[#B45309] text-white',
    borderAccent: 'border-l-4 border-l-[#B45309]',
    titleColor: 'text-[#92400E] dark:text-amber-300',
  },
  atencao: {
    icon: ShieldAlert,
    container: 'bg-[#FFFBEB] border-[#B45309]/30 dark:bg-amber-950/35 dark:border-amber-500/35',
    badge: 'bg-[#B45309] text-white',
    borderAccent: 'border-l-4 border-l-[#B45309]',
    titleColor: 'text-[#92400E] dark:text-amber-300',
  },
  'conexao-interdisciplinar': {
    icon: Network,
    container: 'bg-[#F0FDFA] border-[#0F766E]/30 dark:bg-teal-950/35 dark:border-teal-500/35',
    badge: 'bg-[#0F766E] text-white',
    borderAccent: 'border-l-4 border-l-[#0F766E]',
    titleColor: 'text-[#115E59] dark:text-teal-300',
  },
  sustentabilidade: {
    icon: Leaf,
    container: 'bg-[#F0FDFA] border-[#0F766E]/30 dark:bg-teal-950/35 dark:border-teal-500/35',
    badge: 'bg-[#0F766E] text-white',
    borderAccent: 'border-l-4 border-l-[#0F766E]',
    titleColor: 'text-[#115E59] dark:text-teal-300',
  },
  'acessibilidade-dua': {
    icon: Accessibility,
    container: 'bg-[#F0FDFA] border-[#0F766E]/35 dark:bg-teal-950/35 dark:border-teal-500/40',
    badge: 'bg-[#0F766E] text-white',
    borderAccent: 'border-l-4 border-l-[#0F766E]',
    titleColor: 'text-[#115E59] dark:text-teal-300',
  },
  'dica-profissional': {
    icon: Briefcase,
    container: 'bg-[#ECFDF5] border-[#008241]/30 dark:bg-emerald-950/35 dark:border-emerald-500/35',
    badge: 'bg-[#008241] text-white',
    borderAccent: 'border-l-4 border-l-[#008241]',
    titleColor: 'text-[#006834] dark:text-emerald-300',
  },
  sintese: {
    icon: BookmarkCheck,
    container: 'bg-[#ECFDF5] border-[#008241]/30 dark:bg-emerald-950/35 dark:border-emerald-500/35',
    badge: 'bg-[#008241] text-white',
    borderAccent: 'border-l-4 border-l-[#008241]',
    titleColor: 'text-[#006834] dark:text-emerald-300',
  },
  desafio: {
    icon: Rocket,
    container: 'bg-[#F5F3FF] border-[#7C3AED]/30 dark:bg-violet-950/35 dark:border-violet-500/35',
    badge: 'bg-[#7C3AED] text-white',
    borderAccent: 'border-l-4 border-l-[#7C3AED]',
    titleColor: 'text-[#5B21B6] dark:text-violet-300',
  },
  'missao-pos-aula': {
    icon: Target,
    container: 'bg-[#F5F3FF] border-[#7C3AED]/30 dark:bg-violet-950/35 dark:border-violet-500/35',
    badge: 'bg-[#7C3AED] text-white',
    borderAccent: 'border-l-4 border-l-[#7C3AED]',
    titleColor: 'text-[#5B21B6] dark:text-violet-300',
  },
  etica: {
    icon: Scale,
    container: 'bg-[#EEF2FF] border-[#4F46E5]/30 dark:bg-indigo-950/35 dark:border-indigo-500/35',
    badge: 'bg-[#4F46E5] text-white',
    borderAccent: 'border-l-4 border-l-[#4F46E5]',
    titleColor: 'text-[#3730A3] dark:text-indigo-300',
  },
  curiosidade: {
    icon: Lightbulb,
    container: 'bg-[#EEF2FF] border-[#4F46E5]/30 dark:bg-indigo-950/35 dark:border-indigo-500/35',
    badge: 'bg-[#4F46E5] text-white',
    borderAccent: 'border-l-4 border-l-[#4F46E5]',
    titleColor: 'text-[#3730A3] dark:text-indigo-300',
  },
  'estudo-caso': {
    icon: FileSearch,
    container: 'bg-[#EEF2FF] border-[#4F46E5]/30 dark:bg-indigo-950/35 dark:border-indigo-500/35',
    badge: 'bg-[#4F46E5] text-white',
    borderAccent: 'border-l-4 border-l-[#4F46E5]',
    titleColor: 'text-[#3730A3] dark:text-indigo-300',
  },
};

function splitBoxTitleAndBody(conteudo: string, rotulo: string): { subtitulo: string | null; corpo: string } {
  const cleaned = conteudo.trim();
  // Caso formato "[ETIQUETA] Resto"
  const mBracket = cleaned.match(/^\[([^\]]+)\]\s*(.+)$/);
  if (mBracket) {
    return {
      subtitulo: mBracket[1].trim(),
      corpo: mBracket[2].trim(),
    };
  }
  // Remove repetição literal do rótulo no início, preservando subtítulo se houver
  const escaped = rotulo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const mPrefix = cleaned.match(new RegExp(`^${escaped}\\s*(?:[—–:-]\\s*)?(.*)$`, 'i'));
  if (mPrefix && mPrefix[1]) {
    return { subtitulo: null, corpo: mPrefix[1].trim() };
  }
  return { subtitulo: null, corpo: cleaned };
}

export const PedagogicalBox: React.FC<PedagogicalBoxProps> = ({ bloco }) => {
  const [duaOpen, setDuaOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Acordeão acessível dedicado para Descrições Textuais Detalhadas (DUA)
  if (bloco.variante === 'descricao-dua') {
    const { subtitulo, corpo } = splitBoxTitleAndBody(bloco.conteudo, 'DESCRIÇÃO TEXTUAL DETALHADA');
    const summaryTitle =
      subtitulo ||
      (corpo.match(/^(?:e Contextualizada\s*(?:da|do|—|-)\s*[^.]{3,65})/i)?.[0]
        ? `Descrição Textual DUA — ${corpo.match(/(Tabela\s+\d+|Quadro\s+\d+|Infogr[áa]fico\s+\d+|Ilustra[çc][ãa]o\s+\d+)/i)?.[0] ?? 'Recurso Didático'}`
        : 'Descrição Textual Detalhada e Contextualizada (DUA)');

    return (
      <div className="print-avoid-break rounded-xl border border-[#0F766E]/30 bg-[#F0FDFA]/80 dark:border-teal-500/35 dark:bg-teal-950/25">
        <button
          type="button"
          onClick={() => setDuaOpen((prev) => !prev)}
          aria-expanded={duaOpen}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#0F766E]/5"
        >
          <span className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F766E] text-white">
              <Accessibility className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="flex flex-col">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0F766E] dark:text-teal-300">
                Acessibilidade DUA · Descrição Textual
              </span>
              <span className="font-display text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                {summaryTitle}
              </span>
            </span>
          </span>
          <ChevronDown
            className={`no-print h-4 w-4 shrink-0 text-[#0F766E] transition-transform duration-200 dark:text-teal-300 ${
              duaOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        <div
          className={`print-expand border-t border-[#0F766E]/15 px-4 py-3.5 text-sm leading-relaxed text-[#334155] dark:border-teal-500/20 dark:text-slate-200 ${
            duaOpen ? 'block' : 'hidden'
          }`}
        >
          {bloco.conteudo}
        </div>
      </div>
    );
  }

  const style = VARIANT_STYLES[bloco.variante] ?? VARIANT_STYLES['conceito-chave'];
  const Icon = style.icon;
  const { subtitulo, corpo } = splitBoxTitleAndBody(bloco.conteudo, bloco.rotulo);

  return (
    <>
      <aside
        aria-label={bloco.rotulo}
        className={`print-avoid-break rounded-2xl border p-5 shadow-soft ${style.container} ${style.borderAccent}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wide ${style.badge}`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{bloco.rotulo}</span>
            </span>
            {subtitulo && subtitulo.toUpperCase() !== bloco.rotulo.toUpperCase() && (
              <span className={`font-display text-sm font-bold ${style.titleColor}`}>
                {subtitulo}
              </span>
            )}
          </div>

          {bloco.midia && (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="no-print inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-[#465564] transition-colors hover:border-[#008241]/40 hover:text-[#008241] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-emerald-300"
              aria-label={`Ampliar infográfico de ${bloco.rotulo}`}
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Ampliar</span>
            </button>
          )}
        </div>

        <p className="mt-3 text-[15px] leading-relaxed text-[#334155] dark:text-slate-200">
          {corpo}
        </p>

        {bloco.midia && (
          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200/80 bg-[#F8F8F5] p-2 dark:border-slate-700 dark:bg-slate-950/60">
            <img
              src={bloco.midia}
              alt={subtitulo || bloco.rotulo}
              loading="lazy"
              onClick={() => setLightboxOpen(true)}
              className="mx-auto block h-auto max-h-[82vh] w-auto max-w-full cursor-zoom-in rounded-lg object-contain"
            />
          </div>
        )}
      </aside>

      {lightboxOpen && bloco.midia && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Visualização ampliada: ${subtitulo || bloco.rotulo}`}
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-5xl overflow-auto rounded-2xl border border-slate-700 bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-4 border-b border-slate-200 pb-2.5">
              <p className="font-display text-sm font-bold text-[#0F172A] sm:text-base">
                {subtitulo || bloco.rotulo}
              </p>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-[#0F172A] hover:bg-slate-200"
                aria-label="Fechar visualização ampliada"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={bloco.midia}
              alt={subtitulo || bloco.rotulo}
              className="mx-auto block h-auto w-full rounded-lg"
            />
          </div>
        </div>
      )}
    </>
  );
};
