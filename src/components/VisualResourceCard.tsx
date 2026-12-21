import React, { useMemo, useState } from 'react';
import {
  Accessibility,
  ArrowRight,
  ChevronDown,
  Clock,
  Columns2,
  GitBranch,
  Image as ImageIcon,
  LayoutGrid,
} from 'lucide-react';
import type { RecursoVisualBlock } from '../types/curriculum';

interface VisualResourceCardProps {
  bloco: RecursoVisualBlock;
}

interface TimelineSegment {
  label: string;
  minutes: number;
  desc: string;
}

interface ComparisonSide {
  label: string;
  body: string;
}

interface FlowStep {
  label: string;
  body: string;
}

const TIMELINE_COLORS = [
  'bg-[#465564] text-white',
  'bg-[#008241] text-white',
  'bg-[#0F766E] text-white',
  'bg-[#2563EB] text-white',
];

function extractDiagramData(fullText: string) {
  // 1. Detecta barra cronológica proporcional (ex: 12 min + 23 min + 15 min = 50 min)
  const segMatches = Array.from(
    fullText.matchAll(
      /(?:Segmento|Etapa|Fase|Bloco)\s*\d+\s*[—–\-:]\s*(\d{1,2})\s*min(?:utos)?(?:\s*\([^)]*\))?\s*:?\s*([^.;]+(?:\.[^.;]{0,120})?)/gi
    )
  );
  const timeline: TimelineSegment[] = segMatches.slice(0, 4).map((m, i) => ({
    label: `Etapa ${i + 1}`,
    minutes: Number(m[1]),
    desc: m[2].trim(),
  }));

  if (timeline.length >= 2) {
    return { kind: 'timeline' as const, timeline };
  }

  // 2. Detecta comparação lado a lado (Metade esquerda/direita, Quadro A/B, Coluna Esquerda/Direita)
  const compPatterns: [RegExp, RegExp, string, string][] = [
    [
      /Metade esquerda\s*(?:\([^)]*\))?\s*:\s*([^]+?)(?=Metade direita|$)/i,
      /Metade direita\s*(?:\([^)]*\))?\s*:\s*([^]+?)(?=Acessibilidade|Fonte:|$)/i,
      'Cenário A (Esquerda)',
      'Cenário B (Direita)',
    ],
    [
      /Quadro A\s*[—–\-:]\s*([^]+?)(?=Quadro B|$)/i,
      /Quadro B\s*[—–\-:]\s*([^]+?)(?=Leitura cr[íi]tica|Acessibilidade|Fonte:|$)/i,
      'Quadro A — Comparação Inicial',
      'Quadro B — Comparação Refinada',
    ],
    [
      /Coluna Esquerda\s*(?:\([^)]*\))?\s*:\s*([^]+?)(?=Coluna Direita|$)/i,
      /Coluna Direita\s*(?:\([^)]*\))?\s*:\s*([^]+?)(?=Rodap[ée]|Acessibilidade|Fonte:|$)/i,
      'Coluna Esquerda (v1)',
      'Coluna Direita (v2)',
    ],
  ];

  for (const [reA, reB, lblA, lblB] of compPatterns) {
    const mA = fullText.match(reA);
    const mB = fullText.match(reB);
    if (mA && mB) {
      const sides: ComparisonSide[] = [
        { label: lblA, body: mA[1].trim() },
        { label: lblB, body: mB[1].trim() },
      ];
      return { kind: 'comparison' as const, sides };
    }
  }

  // 3. Detecta blocos / faixas / etapas sequenciais
  const blockMatches = Array.from(
    fullText.matchAll(
      /(?:Bloco|Faixa|Pilar|Etapa|Passo|Camada)\s*(\d+)\s*(?:[—–\-:]|\([^)]+\)\s*:?)\s*([^]+?)(?=(?:Bloco|Faixa|Pilar|Etapa|Passo|Camada)\s*\d+|Linha de fronteira|Rodap[ée]|Acessibilidade|Fonte:|$)/gi
    )
  );
  if (blockMatches.length >= 2) {
    const steps: FlowStep[] = blockMatches.slice(0, 5).map((m) => ({
      label: `Etapa ${m[1]}`,
      body: m[2].trim().slice(0, 220) + (m[2].trim().length > 220 ? '…' : ''),
    }));
    return { kind: 'flow' as const, steps };
  }

  return { kind: 'card' as const };
}

export const VisualResourceCard: React.FC<VisualResourceCardProps> = ({ bloco }) => {
  const [duaOpen, setDuaOpen] = useState(false);

  const fullText = useMemo(
    () => [bloco.titulo, ...bloco.detalhes].join(' '),
    [bloco.titulo, bloco.detalhes]
  );

  const diagram = useMemo(() => extractDiagramData(fullText), [fullText]);

  const cleanTitle = bloco.titulo
    .replace(/\s*\(Descri[çc][ãa]o Textual[^)]*\)/gi, '')
    .replace(/^\[|\]$/g, '')
    .trim();

  const isIlustracao = /ilustra[çc][ãa]o/i.test(bloco.titulo);
  const isFluxo = /fluxograma|mapa conceitual|s[íi]ntese visual/i.test(bloco.titulo);
  const badgeLabel = isIlustracao
    ? 'Ilustração Didática'
    : isFluxo
    ? 'Diagrama / Fluxo Visual'
    : 'Infográfico Estruturado';

  const BadgeIcon =
    diagram.kind === 'timeline'
      ? Clock
      : diagram.kind === 'comparison'
      ? Columns2
      : diagram.kind === 'flow'
      ? GitBranch
      : isIlustracao
      ? ImageIcon
      : LayoutGrid;

  const totalMinutes =
    diagram.kind === 'timeline'
      ? diagram.timeline.reduce((acc, s) => acc + s.minutes, 0) || 50
      : 50;

  return (
    <figure className="print-avoid-break overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900/80">
      {/* Cabeçalho do Recurso Visual */}
      <div className="border-b border-slate-100 bg-slate-50/90 px-5 py-4 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-white dark:bg-emerald-500/20 dark:text-emerald-300">
            <BadgeIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {badgeLabel}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#0F766E]/30 bg-[#F0FDFA] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#0F766E] dark:border-teal-500/35 dark:bg-teal-950/60 dark:text-teal-300">
            <Accessibility className="h-3 w-3" aria-hidden="true" />
            Compatível DUA
          </span>
        </div>
        <figcaption className="mt-2 font-display text-base font-bold leading-snug text-[#0F172A] dark:text-white">
          {cleanTitle}
        </figcaption>
      </div>

      {/* Área Diagramática Estruturada */}
      <div className="p-5">
        {diagram.kind === 'timeline' && (
          <div className="space-y-4">
            {/* Barra Proporcional */}
            <div
              className="flex h-10 w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
              role="img"
              aria-label={`Linha do tempo proporcional de ${totalMinutes} minutos`}
            >
              {diagram.timeline.map((seg, i) => {
                const pct = Math.max(14, Math.round((seg.minutes / totalMinutes) * 100));
                return (
                  <div
                    key={seg.label}
                    style={{ width: `${pct}%` }}
                    className={`flex items-center justify-center gap-1 px-2 font-mono text-xs font-semibold ${
                      TIMELINE_COLORS[i % TIMELINE_COLORS.length]
                    } ${i > 0 ? 'border-l-2 border-white/40' : ''}`}
                  >
                    <span>{seg.minutes} min</span>
                    <span className="hidden opacity-80 sm:inline">({pct}%)</span>
                  </div>
                );
              })}
            </div>

            {/* Cards das Etapas */}
            <div className="grid gap-3 sm:grid-cols-3">
              {diagram.timeline.map((seg, i) => (
                <div
                  key={seg.label}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/75 p-3.5 dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold uppercase text-[#008241] dark:text-emerald-400">
                      {seg.label}
                    </span>
                    <span className="rounded-md bg-[#0F172A] px-2 py-0.5 font-mono text-[11px] font-semibold text-white dark:bg-slate-800">
                      {seg.minutes} min
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
                    {seg.desc}
                  </p>
                  {i < diagram.timeline.length - 1 && (
                    <div className="mt-2 hidden items-center text-[10px] font-mono text-slate-400 sm:flex">
                      <span>Avança</span>
                      <ArrowRight className="ml-1 h-3 w-3" aria-hidden="true" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {diagram.kind === 'comparison' && (
          <div className="grid gap-4 md:grid-cols-2">
            {diagram.sides.map((side, idx) => (
              <div
                key={side.label}
                className={`rounded-xl border p-4 ${
                  idx === 0
                    ? 'border-[#B45309]/30 bg-[#FFFBEB]/70 dark:border-amber-500/30 dark:bg-amber-950/25'
                    : 'border-[#008241]/30 bg-[#ECFDF5]/70 dark:border-emerald-500/30 dark:bg-emerald-950/25'
                }`}
              >
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                    idx === 0 ? 'bg-[#B45309] text-white' : 'bg-[#008241] text-white'
                  }`}
                >
                  {side.label}
                </span>
                <p className="mt-2.5 text-sm leading-relaxed text-[#334155] dark:text-slate-200">
                  {side.body}
                </p>
              </div>
            ))}
          </div>
        )}

        {diagram.kind === 'flow' && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {diagram.steps.map((step, i) => (
              <div
                key={`${step.label}-${i}`}
                className="relative flex flex-col rounded-xl border border-slate-200/90 bg-slate-50/75 p-3.5 dark:border-slate-800 dark:bg-slate-950/50"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#008241] font-mono text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#0F172A] dark:text-slate-200">
                    {step.label}
                  </span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        )}

        {diagram.kind === 'card' && bloco.detalhes.length > 0 && (
          <div className="space-y-2 rounded-xl border border-slate-200/70 bg-slate-50/70 p-4 text-sm leading-relaxed text-[#334155] dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-200">
            <p>{bloco.detalhes[0]}</p>
          </div>
        )}

        {/* Acordeão DUA Completo (sempre disponível e auto-expandido na impressão A4) */}
        {bloco.detalhes.length > 0 && (
          <div className="mt-4 overflow-hidden rounded-xl border border-[#0F766E]/25 bg-[#F0FDFA]/60 dark:border-teal-500/30 dark:bg-teal-950/20">
            <button
              type="button"
              onClick={() => setDuaOpen((prev) => !prev)}
              aria-expanded={duaOpen}
              className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-[#0F766E] transition-colors hover:bg-[#0F766E]/5 dark:text-teal-300"
            >
              <span className="inline-flex items-center gap-2">
                <Accessibility className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {duaOpen
                    ? 'Ocultar Descrição Textual Detalhada (DUA)'
                    : 'Ler Descrição Textual Detalhada Completa (DUA)'}
                </span>
              </span>
              <ChevronDown
                className={`no-print h-4 w-4 shrink-0 transition-transform duration-200 ${
                  duaOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            <div
              className={`print-expand space-y-2 border-t border-[#0F766E]/15 px-4 py-3 text-xs leading-relaxed text-[#334155] dark:border-teal-500/20 dark:text-slate-200 ${
                duaOpen ? 'block' : 'hidden'
              }`}
            >
              {bloco.detalhes.map((linha, idx) => (
                <p key={idx}>{linha}</p>
              ))}
            </div>
          </div>
        )}
      </div>
    </figure>
  );
};
