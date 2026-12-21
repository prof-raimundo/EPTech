import React from 'react';
import {
  ChevronRight,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Printer,
  Search,
  Sun,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { ThemeMode } from '../lib/storage';

interface TopbarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  onGoHome: () => void;
  showPanelToggles?: boolean;
  leftSidebarOpen?: boolean;
  rightTocOpen?: boolean;
  onToggleLeftSidebar?: () => void;
  onToggleRightToc?: () => void;
  breadcrumbDisciplina?: string;
  breadcrumbAula?: string;
  showPrintButton?: boolean;
}

export const Topbar: React.FC<TopbarProps> = ({
  theme,
  onToggleTheme,
  onOpenSearch,
  onGoHome,
  showPanelToggles = false,
  leftSidebarOpen = true,
  rightTocOpen = true,
  onToggleLeftSidebar,
  onToggleRightToc,
  breadcrumbDisciplina,
  breadcrumbAula,
  showPrintButton = false,
}) => {
  return (
    <header className="app-topbar no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/90 dark:bg-[#0B1120]/85">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Esquerda: toggle menu esquerdo + marca + breadcrumb */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          {showPanelToggles && onToggleLeftSidebar && (
            <button
              type="button"
              onClick={onToggleLeftSidebar}
              aria-expanded={leftSidebarOpen}
              aria-label={
                leftSidebarOpen
                  ? 'Recolher menu lateral esquerdo (módulos e aulas)'
                  : 'Expandir menu lateral esquerdo (módulos e aulas)'
              }
              title={leftSidebarOpen ? 'Recolher menu de aulas' : 'Mostrar menu de aulas'}
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                leftSidebarOpen
                  ? 'border-[#008241]/30 bg-[#ECFDF5] text-[#008241] hover:bg-emerald-100 dark:border-emerald-500/35 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-950'
                  : 'border-slate-200 bg-white text-[#334155] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {leftSidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}

          <BrandLogo compact={Boolean(breadcrumbAula)} onClick={onGoHome} />

          {breadcrumbDisciplina && (
            <nav
              aria-label="Trilha de navegação"
              className="hidden min-w-0 items-center gap-1.5 text-sm text-[#465564] dark:text-slate-400 md:flex"
            >
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="truncate font-medium text-[#334155] dark:text-slate-300">
                {breadcrumbDisciplina}
              </span>
              {breadcrumbAula && (
                <>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <span className="truncate font-semibold text-[#008241] dark:text-emerald-400">
                    {breadcrumbAula}
                  </span>
                </>
              )}
            </nav>
          )}
        </div>

        {/* Direita: busca Ctrl+K, imprimir A4, tema, toggle sumário direito */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-[#465564] transition-all hover:border-[#008241]/40 hover:bg-white hover:text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-500/40 dark:hover:bg-slate-800"
            aria-label="Abrir busca rápida nas 40 aulas e glossário (Ctrl+K)"
          >
            <Search className="h-4 w-4 text-[#008241] dark:text-emerald-400" aria-hidden="true" />
            <span className="hidden sm:inline">Buscar aulas ou termos…</span>
            <kbd className="hidden rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 md:inline-block">
              Ctrl K
            </kbd>
          </button>

          {showPrintButton && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#008241]/30 bg-[#ECFDF5] px-3 text-sm font-semibold text-[#008241] transition-colors hover:bg-[#008241] hover:text-white dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-600 dark:hover:text-white"
              title="Imprimir ou salvar esta aula em PDF formato A4"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span className="hidden lg:inline">Imprimir / PDF A4</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#334155] transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-amber-300 dark:hover:bg-slate-800"
            aria-label={theme === 'dark' ? 'Alternar para modo claro' : 'Alternar para modo escuro'}
            title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {showPanelToggles && onToggleRightToc && (
            <button
              type="button"
              onClick={onToggleRightToc}
              aria-expanded={rightTocOpen}
              aria-label={
                rightTocOpen
                  ? 'Recolher menu lateral direito (sumário da aula)'
                  : 'Expandir menu lateral direito (sumário da aula)'
              }
              title={rightTocOpen ? 'Recolher sumário da aula' : 'Mostrar sumário da aula'}
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                rightTocOpen
                  ? 'border-[#008241]/30 bg-[#ECFDF5] text-[#008241] hover:bg-emerald-100 dark:border-emerald-500/35 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-950'
                  : 'border-slate-200 bg-white text-[#334155] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {rightTocOpen ? (
                <PanelRightClose className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelRightOpen className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
