import React, { useEffect, useState } from 'react';
import { List, PanelRightClose, X } from 'lucide-react';
import type { TocItem } from '../types/curriculum';

interface TableOfContentsProps {
  items: TocItem[];
  desktopOpen: boolean;
  mobileOpen: boolean;
  onToggleDesktop: () => void;
  onCloseMobile: () => void;
}

export const TableOfContents: React.FC<TableOfContentsProps> = ({
  items,
  desktopOpen,
  mobileOpen,
  onToggleDesktop,
  onCloseMobile,
}) => {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? '');

  useEffect(() => {
    if (items.length === 0) return;
    setActiveId(items[0].id);

    const elements = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-90px 0px -65% 0px',
        threshold: 0.1,
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;

  const handleJump = (e: React.MouseEvent<HTMLAnchorElement>, id: string, closeDrawer = false) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveId(id);
    }
    if (closeDrawer) onCloseMobile();
  };

  const renderLinks = (closeDrawer: boolean) => (
    <ul className="mt-3 space-y-1 border-l border-slate-200 dark:border-slate-800">
      {items.map((item) => {
        const isActive = activeId === item.id;
        return (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              onClick={(e) => handleJump(e, item.id, closeDrawer)}
              className={`-ml-px block border-l-2 py-1.5 text-xs leading-snug transition-colors ${
                item.nivel >= 3 ? 'pl-5' : 'pl-3'
              } ${
                isActive
                  ? 'border-[#008241] font-semibold text-[#008241] dark:border-emerald-400 dark:text-emerald-400'
                  : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-[#0F172A] dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-200'
              }`}
            >
              {item.texto}
            </a>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      {/* Desktop TOC (colapsável) */}
      {desktopOpen && (
        <aside
          aria-label="Sumário desta aula"
          className="no-print hidden w-64 shrink-0 border-l border-slate-200/70 dark:border-slate-800/80 xl:block"
        >
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto px-4 py-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#465564] dark:text-slate-400">
                <List className="h-3.5 w-3.5 text-[#008241] dark:text-emerald-400" aria-hidden="true" />
                Nesta aula
              </div>
              <button
                type="button"
                onClick={onToggleDesktop}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0F172A] dark:hover:bg-slate-800 dark:hover:text-white"
                aria-label="Recolher sumário direito"
                title="Recolher sumário"
              >
                <PanelRightClose className="h-3.5 w-3.5" />
              </button>
            </div>

            {renderLinks(false)}
          </div>
        </aside>
      )}

      {/* Drawer lateral direito em telas < xl */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex justify-end xl:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Sumário desta aula"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white p-4 shadow-2xl dark:bg-[#0F172A]">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#0F172A] dark:text-white">
                <List className="h-4 w-4 text-[#008241] dark:text-emerald-400" aria-hidden="true" />
                Nesta aula
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                aria-label="Fechar sumário da aula"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pt-1">{renderLinks(true)}</div>
          </div>
        </div>
      )}
    </>
  );
};
