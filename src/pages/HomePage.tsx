import React from 'react';
import {
  Accessibility,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Cpu,
  Layers,
  PlayCircle,
  Printer,
  Search,
  Sparkles,
} from 'lucide-react';
import { AuthorBadge } from '../components/AuthorBadge';
import { BrandLogo } from '../components/BrandLogo';
import type { DisciplinaIndex } from '../types/curriculum';

interface HomePageProps {
  disciplina: DisciplinaIndex;
  completedSlugs: string[];
  lastVisitedSlug: string | null;
  onOpenLesson: (slug: string) => void;
  onOpenSearch: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  disciplina,
  completedSlugs,
  lastVisitedSlug,
  onOpenLesson,
  onOpenSearch,
}) => {
  const completedSet = new Set(completedSlugs);
  const totalAulas = disciplina.aulas.length;
  const completedCount = completedSlugs.length;
  const progressPct = totalAulas > 0 ? Math.round((completedCount / totalAulas) * 100) : 0;

  // Determina a aula recomendada para "Continuar de onde parei"
  const nextUnfinished = disciplina.aulas.find((a) => !completedSet.has(a.slug));
  const resumeSlug =
    lastVisitedSlug && disciplina.aulas.some((a) => a.slug === lastVisitedSlug)
      ? lastVisitedSlug
      : nextUnfinished?.slug ?? disciplina.aulas[0]?.slug ?? 'aula-01';

  const resumeAula = disciplina.aulas.find((a) => a.slug === resumeSlug);
  const hasProgress = completedCount > 0 || Boolean(lastVisitedSlug);

  return (
    <main className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6 lg:py-14">
      {/* Hero Tech Education 3.0 */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-[#0F172A] px-6 py-12 text-white shadow-card sm:px-10 lg:px-14 lg:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#008241]/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl"
        />

        <div className="relative max-w-3xl">
          <div className="flex flex-wrap items-center gap-4">
            <BrandLogo size="lg" variant="dark" />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ensino Técnico Profissionalizante</span>
            </span>
          </div>

          <h1 className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
            Material Didático Digital{' '}
            <span className="text-emerald-400">Interativo</span> para o Ensino Técnico
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Guias de estudo estruturados em trilhas modulares, com recursos visuais acessíveis (DUA),
            autoavaliação persistente, quiz interativo com gabarito comentado e modo de impressão A4.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenLesson(resumeSlug)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#008241] px-6 py-3.5 font-display text-sm font-semibold text-white shadow-lg shadow-emerald-950/40 transition-all hover:bg-emerald-600"
            >
              <PlayCircle className="h-5 w-5" aria-hidden="true" />
              <span>{hasProgress ? 'Continuar de onde parei' : 'Começar pela Aula 01'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-5 py-3.5 text-sm font-medium text-slate-200 transition-colors hover:border-emerald-500/40 hover:bg-slate-800 hover:text-white"
            >
              <Search className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              <span>Buscar nas 40 aulas</span>
              <kbd className="rounded border border-slate-600 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                Ctrl K
              </kbd>
            </button>
          </div>

          {/* Pilares de qualidade */}
          <div className="mt-9 grid gap-3 border-t border-slate-800 pt-6 sm:grid-cols-3">
            <div className="flex items-center gap-2.5 text-xs text-slate-300">
              <Accessibility className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>Acessibilidade WCAG 2.2 AA &amp; DUA</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-slate-300">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>Quiz com Gabarito Comentado</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-slate-300">
              <Printer className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>Otimizado para Impressão A4</span>
            </div>
          </div>
        </div>
      </section>

      {/* Card de Destaque da Disciplina */}
      <section aria-labelledby="disciplina-destaque-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#008241] dark:text-emerald-400">
              Catálogo de Disciplinas
            </span>
            <h2
              id="disciplina-destaque-heading"
              className="mt-1 font-display text-2xl font-bold text-[#0F172A] dark:text-white sm:text-3xl"
            >
              Trilha em Destaque
            </h2>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
            Currículo v{disciplina.versao_curriculo} · {disciplina.curso}
          </span>
        </div>

        <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900/85">
          {/* Topo do Card */}
          <div className="border-b border-slate-100 p-6 dark:border-slate-800 sm:p-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#008241] dark:bg-emerald-950/70 dark:text-emerald-400">
                    <Cpu className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-[#0F172A] px-3 py-1 font-mono text-xs font-semibold text-white dark:bg-emerald-500/20 dark:text-emerald-300">
                    {disciplina.curso}
                  </span>
                </div>

                <h3 className="mt-4 font-display text-2xl font-bold text-[#0F172A] dark:text-white sm:text-3xl">
                  {disciplina.titulo}
                </h3>

                <p className="mt-2.5 text-sm leading-relaxed text-[#465564] dark:text-slate-300 sm:text-base">
                  {disciplina.descricao}
                </p>

                <div className="mt-5 flex flex-wrap gap-3 font-mono text-xs text-[#465564] dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-950/60">
                    <BookOpen className="h-3.5 w-3.5 text-[#008241] dark:text-emerald-400" aria-hidden="true" />
                    {totalAulas} aulas interativas
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-950/60">
                    <Layers className="h-3.5 w-3.5 text-[#008241] dark:text-emerald-400" aria-hidden="true" />
                    {disciplina.modulos.length} módulos progressivos
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-950/60">
                    <Clock className="h-3.5 w-3.5 text-[#008241] dark:text-emerald-400" aria-hidden="true" />
                    {disciplina.carga_horaria_total}
                  </span>
                </div>
              </div>

              {/* Box de Progresso do Aluno + CTA */}
              <div className="w-full rounded-2xl border border-slate-200/90 bg-slate-50/90 p-5 dark:border-slate-800 dark:bg-slate-950/60 lg:w-80 lg:shrink-0">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold uppercase tracking-wide text-[#465564] dark:text-slate-400">
                    Seu Progresso
                  </span>
                  <span className="font-mono font-bold text-[#008241] dark:text-emerald-400">
                    {progressPct}%
                  </span>
                </div>

                <div
                  className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                  role="progressbar"
                  aria-valuenow={progressPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full bg-[#008241] transition-all duration-300 dark:bg-emerald-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <p className="mt-2 text-xs text-[#465564] dark:text-slate-400">
                  <strong className="font-semibold text-[#0F172A] dark:text-white">
                    {completedCount}
                  </strong>{' '}
                  de {totalAulas} aulas marcadas como concluídas.
                </p>

                {resumeAula && (
                  <p className="mt-3 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs text-[#334155] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                    <span className="block font-mono text-[10px] uppercase text-slate-400">
                      {hasProgress ? 'Próximo passo recomendado' : 'Ponto de partida'}
                    </span>
                    <span className="mt-0.5 block font-semibold text-[#0F172A] dark:text-white">
                      {resumeAula.titulo}
                    </span>
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => onOpenLesson(resumeSlug)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#008241] px-4 py-3 font-display text-sm font-semibold text-white transition-colors hover:bg-[#006834] dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  <span>{hasProgress ? 'Continuar de onde parei' : 'Acessar Sala de Aula'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Grid dos 4 Módulos */}
          <div className="grid gap-4 bg-slate-50/50 p-6 dark:bg-slate-950/30 sm:grid-cols-2 sm:p-8">
            {disciplina.modulos.map((mod) => {
              const modAulas = disciplina.aulas.filter(
                (a) => a.modulo === mod.numero || (a.ordem >= mod.aula_inicio && a.ordem <= mod.aula_fim)
              );
              const modDone = modAulas.filter((a) => completedSet.has(a.slug)).length;
              const firstAula = modAulas[0];

              return (
                <button
                  key={mod.numero}
                  type="button"
                  onClick={() => firstAula && onOpenLesson(firstAula.slug)}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 text-left transition-all hover:border-[#008241]/50 hover:shadow-soft dark:border-slate-800 dark:bg-slate-900/75 dark:hover:border-emerald-500/40"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#008241] dark:bg-emerald-950/70 dark:text-emerald-300">
                        Módulo 0{mod.numero}
                      </span>
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        {modDone}/{modAulas.length} concluídas
                      </span>
                    </div>
                    <h4 className="mt-3 font-display text-base font-bold text-[#0F172A] transition-colors group-hover:text-[#008241] dark:text-white dark:group-hover:text-emerald-400">
                      {mod.titulo}
                    </h4>
                    <p className="mt-1 font-mono text-xs text-[#465564] dark:text-slate-400">
                      {mod.semanas}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-[#008241] dark:border-slate-800 dark:text-emerald-400">
                    <span>Explorar módulo</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Seção Sobre o Autor */}
      <AuthorBadge variant="home" />

      {/* Rodapé Discreto da Home */}
      <footer className="flex flex-col items-center gap-3 border-t border-slate-200/80 pt-7 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <BrandLogo size="sm" />
        <p>
          Material didático digital de autoria independente do{' '}
          <strong className="font-semibold text-[#0F172A] dark:text-slate-200">
            Prof. Raimundo Nonato de Sousa
          </strong>
          .
        </p>
      </footer>
    </main>
  );
};
