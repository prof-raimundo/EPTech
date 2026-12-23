import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Loader2,
  Printer,
} from 'lucide-react';
import { AUTHOR_CREDITS, loadAula } from '../lib/content';
import { slugify } from '../lib/slugify';
import type { AulaDetalhada, DisciplinaIndex, TocItem } from '../types/curriculum';
import { AuthorBadge } from '../components/AuthorBadge';
import { BrandLogo } from '../components/BrandLogo';
import { AutoavaliacaoCard } from '../components/AutoavaliacaoCard';
import { DataTable } from '../components/DataTable';
import { FichaTecnicaCard } from '../components/FichaTecnicaCard';
import { GlossarySection } from '../components/GlossarySection';
import { PedagogicalBox } from '../components/PedagogicalBox';
import { QuizSection } from '../components/QuizSection';
import { ReferencesSection } from '../components/ReferencesSection';
import { Sidebar } from '../components/Sidebar';
import { TableOfContents } from '../components/TableOfContents';
import { VisualResourceCard } from '../components/VisualResourceCard';

interface LessonPageProps {
  disciplina: DisciplinaIndex;
  slug: string;
  completedSlugs: string[];
  desktopLeftOpen: boolean;
  desktopRightOpen: boolean;
  mobileSidebarOpen: boolean;
  mobileTocOpen: boolean;
  onToggleDesktopLeft: () => void;
  onToggleDesktopRight: () => void;
  onCloseMobileSidebar: () => void;
  onCloseMobileToc: () => void;
  onSelectLesson: (slug: string) => void;
  onToggleCompleted: (slug: string) => void;
  onGoHome: () => void;
}

export const LessonPage: React.FC<LessonPageProps> = ({
  disciplina,
  slug,
  completedSlugs,
  desktopLeftOpen,
  desktopRightOpen,
  mobileSidebarOpen,
  mobileTocOpen,
  onToggleDesktopLeft,
  onToggleDesktopRight,
  onCloseMobileSidebar,
  onCloseMobileToc,
  onSelectLesson,
  onToggleCompleted,
  onGoHome,
}) => {
  const [aula, setAula] = useState<AulaDetalhada | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    loadAula(disciplina.id, slug)
      .then((data) => {
        if (!cancelled) {
          setAula(data);
          setLoading(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAula(null);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [disciplina.id, slug]);

  // Calcula IDs únicos para cada heading da aula + seções finais
  const { blockHeadingIds, tocItems } = useMemo(() => {
    const idMap = new Map<number, string>();
    const items: TocItem[] = [];
    if (!aula) return { blockHeadingIds: idMap, tocItems: items };

    const seen = new Map<string, number>();
    aula.blocos.forEach((bloco, idx) => {
      if (bloco.tipo === 'heading') {
        const base = slugify(bloco.texto) || `secao-${idx}`;
        const count = seen.get(base) ?? 0;
        seen.set(base, count + 1);
        const id = count === 0 ? base : `${base}-${count}`;
        idMap.set(idx, id);
        if (bloco.nivel <= 3) {
          items.push({ id, texto: bloco.texto, nivel: bloco.nivel });
        }
      }
    });

    if (aula.autoavaliacao.length > 0) {
      items.push({ id: 'sec-autoavaliacao', texto: 'Autoavaliação', nivel: 2 });
    }
    if (aula.quiz.length > 0) {
      items.push({ id: 'sec-quiz', texto: `Quiz (${aula.quiz.length} questões)`, nivel: 2 });
    }
    if (aula.glossario.length > 0) {
      items.push({ id: 'sec-glossario', texto: 'Glossário Rápido', nivel: 2 });
    }
    if (aula.referencias.length > 0) {
      items.push({ id: 'sec-referencias', texto: 'Referências', nivel: 2 });
    }

    return { blockHeadingIds: idMap, tocItems: items };
  }, [aula]);

  const currentIdx = disciplina.aulas.findIndex((a) => a.slug === slug);
  const prevAula = currentIdx > 0 ? disciplina.aulas[currentIdx - 1] : null;
  const nextAula =
    currentIdx >= 0 && currentIdx < disciplina.aulas.length - 1
      ? disciplina.aulas[currentIdx + 1]
      : null;

  const isCompleted = completedSlugs.includes(slug);

  return (
    <div className="lesson-layout-grid mx-auto flex max-w-[1600px]">
      {/* Sidebar Esquerda (4 Módulos / 40 Aulas) */}
      <Sidebar
        disciplina={disciplina}
        currentSlug={slug}
        completedSlugs={completedSlugs}
        desktopOpen={desktopLeftOpen}
        mobileOpen={mobileSidebarOpen}
        onToggleDesktop={onToggleDesktopLeft}
        onCloseMobile={onCloseMobileSidebar}
        onSelectLesson={onSelectLesson}
        onGoHome={onGoHome}
      />

      {/* Área Principal da Aula */}
      <main className="lesson-article-container min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-10">
        {loading ? (
          <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-[#465564] dark:text-slate-400">
            <Loader2 className="h-8 w-8 animate-spin text-[#008241]" aria-hidden="true" />
            <p className="font-mono text-xs">Carregando guia de estudo…</p>
          </div>
        ) : !aula ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
            <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-white">
              Aula não encontrada
            </h1>
            <p className="mt-2 text-sm text-[#465564] dark:text-slate-400">
              Não foi possível localizar o conteúdo de <code className="font-mono">{slug}</code>.
            </p>
            <button
              type="button"
              onClick={onGoHome}
              className="mt-5 rounded-xl bg-[#008241] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#006834]"
            >
              Voltar ao Catálogo
            </button>
          </div>
        ) : (
          <article className="mx-auto max-w-3xl space-y-8">
            {/* Cabeçalho exclusivo para Impressão A4 */}
            <div className="print-only border-b-2 border-[#0F172A] pb-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <BrandLogo size="print" variant="light" />
                  <div className="border-l border-slate-300 pl-3">
                    <p className="font-display text-sm font-bold text-[#0F172A]">
                      {disciplina.titulo}
                    </p>
                    <p className="text-[11px] text-[#465564]">
                      {AUTHOR_CREDITS.iniciativa}
                    </p>
                  </div>
                </div>
                <p className="font-mono text-xs font-semibold text-[#008241]">
                  Aula {String(aula.ordem).padStart(2, '0')} de {disciplina.total_aulas}
                </p>
              </div>
              <p className="mt-2 text-[11px] text-[#334155]">
                <strong>Autor:</strong> {AUTHOR_CREDITS.nome} — {AUTHOR_CREDITS.titulacoes.join(' · ')}
              </p>
            </div>

            {/* Cabeçalho da Aula na Tela */}
            <header className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#008241] px-3 py-1 font-mono text-xs font-semibold text-white">
                    Aula {String(aula.ordem).padStart(2, '0')} / {disciplina.total_aulas}
                  </span>
                  {aula.modulo && (
                    <span className="rounded-full border border-slate-200 bg-white px-3 py-1 font-mono text-xs font-semibold text-[#465564] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                      Módulo {aula.modulo}
                    </span>
                  )}
                  {isCompleted && (
                    <span className="no-print inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 font-mono text-xs font-semibold text-[#008241] dark:bg-emerald-950/70 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Concluída
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="no-print inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#465564] transition-colors hover:border-[#008241]/40 hover:text-[#008241] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 lg:hidden"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  PDF A4
                </button>
              </div>

              <h1 className="font-display text-3xl font-bold leading-tight text-[#0F172A] dark:text-white sm:text-4xl">
                {aula.titulo}
              </h1>

              {/* Crédito Autoral Discreto no Cabeçalho */}
              <div className="no-print">
                <AuthorBadge variant="compact" />
              </div>
            </header>

            {/* Ficha Curricular */}
            <FichaTecnicaCard
              ficha={aula.ficha_tecnica}
              modulo={aula.modulo}
              moduloTitulo={aula.modulo_titulo}
            />

            {/* Blocos de Conteúdo da Aula */}
            <div className="space-y-6">
              {aula.blocos.map((bloco, idx) => {
                if (bloco.tipo === 'heading') {
                  const id = blockHeadingIds.get(idx);
                  if (bloco.nivel <= 2) {
                    return (
                      <h2
                        key={idx}
                        id={id}
                        className="border-b border-slate-200/80 pb-2 pt-4 font-display text-2xl font-bold text-[#0F172A] dark:border-slate-800 dark:text-white"
                      >
                        {bloco.texto}
                      </h2>
                    );
                  }
                  return (
                    <h3
                      key={idx}
                      id={id}
                      className="pt-2 font-display text-lg font-semibold text-[#0F172A] dark:text-slate-100"
                    >
                      {bloco.texto}
                    </h3>
                  );
                }

                if (bloco.tipo === 'paragrafo') {
                  // Estiliza fontes e notas de rodapé discretamente
                  if (/^Fonte:\s*/i.test(bloco.texto)) {
                    return (
                      <p
                        key={idx}
                        className="-mt-3 font-mono text-xs text-slate-500 dark:text-slate-400"
                      >
                        {bloco.texto}
                      </p>
                    );
                  }
                  return (
                    <p
                      key={idx}
                      className="text-[15.5px] leading-relaxed text-[#334155] dark:text-slate-200"
                    >
                      {bloco.texto}
                    </p>
                  );
                }

                if (bloco.tipo === 'box') {
                  return <PedagogicalBox key={idx} bloco={bloco} />;
                }

                if (bloco.tipo === 'recurso-visual') {
                  return <VisualResourceCard key={idx} bloco={bloco} />;
                }

                if (bloco.tipo === 'tabela') {
                  return <DataTable key={idx} bloco={bloco} />;
                }

                return null;
              })}
            </div>

            {/* Autoavaliação Interativa */}
            <AutoavaliacaoCard
              disciplinaId={disciplina.id}
              slug={aula.slug}
              items={aula.autoavaliacao}
            />

            {/* Quiz Interativo + Gabarito Comentado */}
            <QuizSection
              slug={aula.slug}
              quiz={aula.quiz}
              gabarito={aula.gabarito}
            />

            {/* Glossário */}
            <GlossarySection items={aula.glossario} />

            {/* Referências */}
            <ReferencesSection referencias={aula.referencias} />

            {/* Ação de Conclusão e Navegação Anterior / Próxima */}
            <section
              aria-label="Ações de conclusão e navegação entre aulas"
              className="no-print space-y-5 border-t border-slate-200 pt-8 dark:border-slate-800"
            >
              {/* Botão Marcar Aula como Concluída */}
              <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900/80 sm:flex-row">
                <div>
                  <p className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                    {isCompleted ? 'Aula concluída com sucesso!' : 'Finalizou o estudo desta aula?'}
                  </p>
                  <p className="text-xs text-[#465564] dark:text-slate-400">
                    Seu progresso fica salvo automaticamente neste navegador.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleCompleted(aula.slug)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-3 font-display text-sm font-semibold transition-all ${
                    isCompleted
                      ? 'border border-[#008241]/30 bg-[#ECFDF5] text-[#008241] hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-950/70 dark:text-emerald-300'
                      : 'bg-[#008241] text-white shadow-sm hover:bg-[#006834] dark:bg-emerald-600 dark:hover:bg-emerald-500'
                  }`}
                >
                  {isCompleted ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Aula Concluída</span>
                    </>
                  ) : (
                    <>
                      <Circle className="h-4 w-4" aria-hidden="true" />
                      <span>Marcar Aula como Concluída</span>
                    </>
                  )}
                </button>
              </div>

              {/* Botões ← Aula Anterior / Próxima Aula → */}
              <div className="grid gap-3 sm:grid-cols-2">
                {prevAula ? (
                  <button
                    type="button"
                    onClick={() => onSelectLesson(prevAula.slug)}
                    className="group flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 text-left transition-all hover:border-[#008241]/40 hover:shadow-soft dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-emerald-500/40"
                  >
                    <ArrowLeft
                      className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:-translate-x-1 group-hover:text-[#008241]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <span className="block font-mono text-[11px] uppercase tracking-wide text-slate-400">
                        Aula Anterior
                      </span>
                      <span className="mt-0.5 block truncate font-display text-sm font-semibold text-[#0F172A] dark:text-white">
                        {prevAula.titulo}
                      </span>
                    </div>
                  </button>
                ) : (
                  <div />
                )}

                {nextAula && (
                  <button
                    type="button"
                    onClick={() => onSelectLesson(nextAula.slug)}
                    className="group flex items-center justify-end gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 text-right transition-all hover:border-[#008241]/40 hover:shadow-soft dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-emerald-500/40"
                  >
                    <div className="min-w-0">
                      <span className="block font-mono text-[11px] uppercase tracking-wide text-slate-400">
                        Próxima Aula
                      </span>
                      <span className="mt-0.5 block truncate font-display text-sm font-semibold text-[#0F172A] dark:text-white">
                        {nextAula.titulo}
                      </span>
                    </div>
                    <ArrowRight
                      className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-[#008241]"
                      aria-hidden="true"
                    />
                  </button>
                )}
              </div>
            </section>

            {/* Rodapé Autoral (visível na tela e na impressão A4) */}
            <footer className="pt-2">
              <AuthorBadge variant="footer" />
            </footer>
          </article>
        )}
      </main>

      {/* Sumário Direito (Table of Contents) */}
      <TableOfContents
        items={tocItems}
        desktopOpen={desktopRightOpen}
        mobileOpen={mobileTocOpen}
        onToggleDesktop={onToggleDesktopRight}
        onCloseMobile={onCloseMobileToc}
      />
    </div>
  );
};
