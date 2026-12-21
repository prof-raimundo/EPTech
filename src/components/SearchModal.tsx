import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookA,
  BookOpen,
  FileText,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import { searchCurriculum } from '../lib/content';
import type { SearchHit } from '../types/curriculum';

interface SearchModalProps {
  open: boolean;
  disciplinaId: string;
  onClose: () => void;
  onSelectResult: (slug: string) => void;
}

const SUGESTOES = ['LGPD', 'viés algorítmico', 'IA Fraca', 'supervisionado', 'prompt', 'Canvas'];

export const SearchModal: React.FC<SearchModalProps> = ({
  open,
  disciplinaId,
  onClose,
  onSelectResult,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 30);
    } else {
      setQuery('');
      setResults([]);
      setSelectedIdx(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (query.trim().length < 2) {
      setResults([]);
      setSelectedIdx(0);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const hits = await searchCurriculum(disciplinaId, query);
        if (!cancelled) {
          setResults(hits);
          setSelectedIdx(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open, disciplinaId]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((prev) => Math.min(prev + 1, Math.max(0, results.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && results[selectedIdx]) {
      e.preventDefault();
      onSelectResult(results[selectedIdx].slug);
      onClose();
    }
  };

  const getCategoryMeta = (cat: SearchHit['categoria']) => {
    if (cat === 'aula') {
      return {
        label: 'Aula',
        icon: BookOpen,
        badge: 'bg-[#ECFDF5] text-[#008241] dark:bg-emerald-950/70 dark:text-emerald-300',
      };
    }
    if (cat === 'glossario') {
      return {
        label: 'Glossário',
        icon: BookA,
        badge: 'bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-950/70 dark:text-indigo-300',
      };
    }
    return {
      label: 'Conteúdo',
      icon: FileText,
      badge: 'bg-slate-100 text-[#465564] dark:bg-slate-800 dark:text-slate-300',
    };
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-[10vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Busca rápida nas 40 aulas e glossário"
      onClick={onClose}
      onKeyDown={handleKeyDown}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#0F172A]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Campo de busca */}
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
          {loading ? (
            <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#008241]" aria-hidden="true" />
          ) : (
            <Search className="h-5 w-5 shrink-0 text-[#008241] dark:text-emerald-400" aria-hidden="true" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por aula, conceito, termo do glossário ou questão…"
            className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none dark:text-white"
            aria-label="Digite o termo para buscar nas 40 aulas"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
              aria-label="Limpar busca"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-200 px-2 py-0.5 font-mono text-[11px] text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            ESC
          </button>
        </div>

        {/* Corpo dos resultados */}
        <div className="max-h-[60vh] overflow-y-auto p-3">
          {query.trim().length < 2 ? (
            <div className="p-4">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Sugestões rápidas nas 40 aulas
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SUGESTOES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setQuery(s)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:border-[#008241]/40 hover:bg-[#ECFDF5] hover:text-[#008241] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-500/40 dark:hover:text-emerald-300"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 && !loading ? (
            <div className="px-4 py-10 text-center">
              <p className="font-display text-base font-semibold text-[#0F172A] dark:text-white">
                Nenhum resultado para “{query}”
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Tente buscar por termos como LGPD, viés, automação, prompt ou número da aula.
              </p>
            </div>
          ) : (
            <ul className="space-y-1" role="listbox">
              {results.map((hit, idx) => {
                const meta = getCategoryMeta(hit.categoria);
                const Icon = meta.icon;
                const isSelected = idx === selectedIdx;
                return (
                  <li key={`${hit.slug}-${hit.categoria}-${idx}`} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => {
                        onSelectResult(hit.slug);
                        onClose();
                      }}
                      className={`flex w-full items-start gap-3 rounded-xl px-3.5 py-3 text-left transition-colors ${
                        isSelected
                          ? 'bg-[#ECFDF5] dark:bg-emerald-950/50'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span className={`mt-0.5 rounded-lg p-1.5 ${meta.badge}`} aria-hidden="true">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-semibold text-[#0F172A] dark:text-white">
                            {hit.destaqueTitulo}
                          </span>
                          <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${meta.badge}`}>
                            {meta.label}
                          </span>
                          {hit.modulo && (
                            <span className="font-mono text-[10px] text-slate-400">
                              Mód. {hit.modulo} · Aula {String(hit.ordem).padStart(2, '0')}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#465564] dark:text-slate-300">
                          {hit.trecho}
                        </p>
                      </div>
                      <ArrowRight
                        className={`mt-1 h-4 w-4 shrink-0 transition-transform ${
                          isSelected
                            ? 'translate-x-0.5 text-[#008241] dark:text-emerald-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Rodapé de atalhos */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2 font-mono text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
          <span>↑↓ navegar · Enter abrir · Esc fechar</span>
          <span>40 aulas + glossário indexados</span>
        </div>
      </div>
    </div>
  );
};
