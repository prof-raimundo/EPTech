import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  PanelLeftClose,
  X,
} from 'lucide-react';
import type { DisciplinaIndex } from '../types/curriculum';

interface SidebarProps {
  disciplina: DisciplinaIndex;
  currentSlug: string;
  completedSlugs: string[];
  desktopOpen: boolean;
  mobileOpen: boolean;
  onToggleDesktop: () => void;
  onCloseMobile: () => void;
  onSelectLesson: (slug: string) => void;
  onGoHome: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  disciplina,
  currentSlug,
  completedSlugs,
  desktopOpen,
  mobileOpen,
  onToggleDesktop,
  onCloseMobile,
  onSelectLesson,
  onGoHome,
}) => {
  const completedSet = new Set(completedSlugs);
  const currentAula = disciplina.aulas.find((a) => a.slug === currentSlug);
  const activeModulo = currentAula?.modulo ?? 1;

  const [openModules, setOpenModules] = useState<Record<number, boolean>>({
    1: true,
    2: true,
    3: true,
    4: true,
  });

  useEffect(() => {
    setOpenModules((prev) => ({ ...prev, [activeModulo]: true }));
  }, [activeModulo]);

  const totalAulas = disciplina.aulas.length;
  const completedCount = completedSlugs.length;
  const progressPct = totalAulas > 0 ? Math.round((completedCount / totalAulas) * 100) : 0;

  const toggleMod = (num: number) => {
    setOpenModules((prev) => ({ ...prev, [num]: !prev[num] }));
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-[#0F172A]">
      {/* Cabeçalho da Disciplina + Progresso */}
      <div className="border-b border-slate-200/80 p-4 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onGoHome();
            }}
            className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#465564] transition-colors hover:text-[#008241] dark:text-slate-400 dark:hover:text-emerald-400"
          >
            <img
              src="./media/logo-eptech-mark.png"
              alt=""
              aria-hidden="true"
              className="h-5 w-auto object-contain dark:hidden"
            />
            <img
              src="./media/logo-eptech-mark-dark.png"
              alt=""
              aria-hidden="true"
              className="hidden h-5 w-auto object-contain dark:block"
            />
            <span>Catálogo EPTech</span>
          </button>

          <button
            type="button"
            onClick={onToggleDesktop}
            className="hidden h-7 w-7 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white lg:inline-flex"
            aria-label="Recolher menu lateral esquerdo"
            title="Recolher menu lateral"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Fechar menu lateral"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2 className="mt-2.5 flex items-center gap-2 font-display text-base font-bold leading-snug text-[#0F172A] dark:text-white">
          <BookOpen className="h-4 w-4 shrink-0 text-[#008241] dark:text-emerald-400" aria-hidden="true" />
          <span>{disciplina.titulo}</span>
        </h2>

        {/* Barra de progresso geral */}
        <div className="mt-3.5 rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#465564] dark:text-slate-300">
              Seu progresso
            </span>
            <span className="font-mono font-semibold text-[#008241] dark:text-emerald-400">
              {completedCount}/{totalAulas} ({progressPct}%)
            </span>
          </div>
          <div
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progresso do curso: ${completedCount} de ${totalAulas} aulas concluídas`}
          >
            <div
              className="h-full rounded-full bg-[#008241] transition-all duration-300 dark:bg-emerald-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Lista de Módulos e 40 Aulas */}
      <nav
        aria-label="Aulas da disciplina agrupadas por módulo"
        className="flex-1 space-y-2 overflow-y-auto p-3"
      >
        {disciplina.modulos.map((mod) => {
          const modAulas = disciplina.aulas.filter(
            (a) =>
              a.modulo === mod.numero ||
              (a.ordem >= mod.aula_inicio && a.ordem <= mod.aula_fim)
          );
          const modDone = modAulas.filter((a) => completedSet.has(a.slug)).length;
          const isOpen = openModules[mod.numero] ?? true;

          return (
            <div
              key={mod.numero}
              className="rounded-xl border border-slate-200/70 bg-slate-50/50 dark:border-slate-800/80 dark:bg-slate-900/40"
            >
              <button
                type="button"
                onClick={() => toggleMod(mod.numero)}
                aria-expanded={isOpen}
                className="flex w-full items-start justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-100/80 dark:hover:bg-slate-800/60"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#0F172A] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white dark:bg-emerald-500/20 dark:text-emerald-300">
                      Módulo {mod.numero}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      {modDone}/{modAulas.length}
                    </span>
                  </div>
                  <p className="mt-1 font-display text-xs font-semibold leading-snug text-[#0F172A] dark:text-slate-100">
                    {mod.titulo}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    {mod.semanas}
                  </p>
                </div>
                {isOpen ? (
                  <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                ) : (
                  <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                )}
              </button>

              {isOpen && (
                <ul className="space-y-0.5 px-1.5 pb-2">
                  {modAulas.map((aula) => {
                    const isActive = aula.slug === currentSlug;
                    const isDone = completedSet.has(aula.slug);
                    const shortLabel = aula.titulo.replace(/^Aula\s+\d+:\s*/i, '');

                    return (
                      <li key={aula.slug}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectLesson(aula.slug);
                            onCloseMobile();
                          }}
                          aria-current={isActive ? 'page' : undefined}
                          className={`group flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-all ${
                            isActive
                              ? 'bg-[#008241] font-semibold text-white shadow-sm dark:bg-emerald-600'
                              : 'text-[#334155] hover:bg-white hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
                          }`}
                        >
                          <span className="mt-0.5 shrink-0" aria-hidden="true">
                            {isDone ? (
                              <CheckCircle2
                                className={`h-3.5 w-3.5 ${
                                  isActive
                                    ? 'text-emerald-100'
                                    : 'text-[#008241] dark:text-emerald-400'
                                }`}
                              />
                            ) : (
                              <Circle
                                className={`h-3.5 w-3.5 ${
                                  isActive
                                    ? 'text-white/70'
                                    : 'text-slate-300 group-hover:text-slate-400 dark:text-slate-600'
                                }`}
                              />
                            )}
                          </span>
                          <span className="min-w-0 flex-1 leading-snug">
                            <span
                              className={`mr-1.5 font-mono text-[10px] font-semibold ${
                                isActive
                                  ? 'text-emerald-100'
                                  : 'text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              {String(aula.ordem).padStart(2, '0')}
                            </span>
                            <span>{shortLabel}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (colapsável) */}
      {desktopOpen && (
        <aside className="no-print hidden w-72 shrink-0 border-r border-slate-200/80 dark:border-slate-800 lg:block xl:w-80">
          <div className="sticky top-16 h-[calc(100vh-4rem)]">{sidebarContent}</div>
        </aside>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navegação das aulas">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
