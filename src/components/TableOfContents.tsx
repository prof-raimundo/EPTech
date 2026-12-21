import React, { useEffect, useState } from 'react';
import { List } from 'lucide-react';
import type { TocItem } from '../types/curriculum';

interface TableOfContentsProps {
  items: TocItem[];
}

export const TableOfContents: React.FC<TableOfContentsProps> = ({ items }) => {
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

  const handleJump = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveId(id);
    }
  };

  return (
    <aside
      aria-label="Sumário desta aula"
      className="no-print hidden w-64 shrink-0 xl:block"
    >
      <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pl-2 pr-4">
        <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#465564] dark:text-slate-400">
          <List className="h-3.5 w-3.5 text-[#008241] dark:text-emerald-400" aria-hidden="true" />
          Nesta aula
        </div>

        <ul className="mt-3 space-y-1 border-l border-slate-200 dark:border-slate-800">
          {items.map((item) => {
            const isActive = activeId === item.id;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  onClick={(e) => handleJump(e, item.id)}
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
      </div>
    </aside>
  );
};
