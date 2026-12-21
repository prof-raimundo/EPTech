import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  HelpCircle,
} from 'lucide-react';
import type { QuizItem } from '../types/curriculum';

interface QuizSectionProps {
  slug: string;
  quiz: QuizItem[];
  gabarito: QuizItem[];
}

function parseQuestionParts(raw: string): {
  tag: string | null;
  enunciado: string;
  alternativas: string[];
} {
  let text = raw.trim();
  let tag: string | null = null;

  // Extrai tag inicial "(Recordação)" ou "[Tipo A — Fixação]"
  const mBracket = text.match(/^\[([^\]]+)\]\s*(.+)$/s);
  const mParen = text.match(/^\(([^)]+)\)\s*[:—–\-]?\s*(.+)$/s);
  if (mBracket) {
    tag = mBracket[1].trim();
    text = mBracket[2].trim();
  } else if (mParen && mParen[1].length < 55) {
    tag = mParen[1].trim();
    text = mParen[2].trim();
  }

  // Separa alternativas a) b) c) d) se existirem
  const altStart = text.search(/(?:\n|\s)a\)\s+/i);
  if (altStart !== -1) {
    const enunciado = text.slice(0, altStart).trim();
    const altsRaw = text.slice(altStart).trim();
    const parts = altsRaw
      .split(/(?=\b[a-e]\)\s+)/i)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      return { tag, enunciado, alternativas: parts };
    }
  }

  return { tag, enunciado: text, alternativas: [] };
}

export const QuizSection: React.FC<QuizSectionProps> = ({ slug, quiz, gabarito }) => {
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setRevealed({});
  }, [slug]);

  const gabaritoMap = useMemo(() => {
    const map = new Map<number, string>();
    gabarito.forEach((g) => map.set(g.numero, g.texto));
    return map;
  }, [gabarito]);

  if (quiz.length === 0) return null;

  const allRevealed = quiz.every((q) => revealed[q.numero]);

  const toggleAll = () => {
    if (allRevealed) {
      setRevealed({});
    } else {
      const next: Record<number, boolean> = {};
      quiz.forEach((q) => {
        next[q.numero] = true;
      });
      setRevealed(next);
    }
  };

  const toggleOne = (num: number) => {
    setRevealed((prev) => ({ ...prev, [num]: !prev[num] }));
  };

  return (
    <section
      id="sec-quiz"
      aria-labelledby="heading-quiz"
      className="space-y-5"
    >
      {/* Cabeçalho do Quiz */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-white dark:bg-emerald-500/20 dark:text-emerald-300">
            <HelpCircle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="heading-quiz"
              className="font-display text-xl font-bold text-[#0F172A] dark:text-white"
            >
              Quiz de Fixação e Aprofundamento
            </h2>
            <p className="text-xs text-[#465564] dark:text-slate-400">
              {quiz.length} questões com gabarito comentado para estudo ativo.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleAll}
          className="no-print inline-flex items-center gap-2 rounded-xl border border-[#008241]/30 bg-[#ECFDF5] px-4 py-2 text-xs font-semibold text-[#008241] transition-colors hover:bg-[#008241] hover:text-white dark:border-emerald-500/35 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-600 dark:hover:text-white"
        >
          {allRevealed ? (
            <>
              <EyeOff className="h-4 w-4" aria-hidden="true" />
              Ocultar Todos os Gabaritos
            </>
          ) : (
            <>
              <Eye className="h-4 w-4" aria-hidden="true" />
              Revelar Todos os Gabaritos
            </>
          )}
        </button>
      </div>

      {/* Lista de Questões */}
      <div className="space-y-4">
        {quiz.map((q) => {
          const { tag, enunciado, alternativas } = parseQuestionParts(q.texto);
          const resposta = gabaritoMap.get(q.numero);
          const isOpen = Boolean(revealed[q.numero]);

          return (
            <article
              key={q.numero}
              className="print-avoid-break overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-soft transition-colors dark:border-slate-800 dark:bg-slate-900/75"
            >
              <div className="p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-7 min-w-[2.2rem] items-center justify-center rounded-lg bg-[#0F172A] px-2 font-mono text-xs font-bold text-white dark:bg-slate-800">
                    Q{String(q.numero).padStart(2, '0')}
                  </span>
                  {tag && (
                    <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#465564] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {tag}
                    </span>
                  )}
                </div>

                <p className="mt-3 text-[15px] font-medium leading-relaxed text-[#0F172A] dark:text-slate-100">
                  {enunciado}
                </p>

                {alternativas.length > 0 && (
                  <ul className="mt-3.5 space-y-2">
                    {alternativas.map((alt, idx) => (
                      <li
                        key={idx}
                        className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5 text-sm leading-relaxed text-[#334155] dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-200"
                      >
                        {alt}
                      </li>
                    ))}
                  </ul>
                )}

                {resposta && (
                  <div className="no-print mt-4">
                    <button
                      type="button"
                      onClick={() => toggleOne(q.numero)}
                      aria-expanded={isOpen}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                        isOpen
                          ? 'border-[#008241] bg-[#008241] text-white dark:border-emerald-500 dark:bg-emerald-600'
                          : 'border-slate-200 bg-slate-50 text-[#334155] hover:border-[#008241]/40 hover:bg-[#ECFDF5] hover:text-[#008241] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-emerald-500/40 dark:hover:text-emerald-300'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {isOpen ? 'Ocultar Gabarito Comentado' : 'Ver Gabarito Comentado'}
                      </span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                )}
              </div>

              {/* Gabarito Comentado Expansível (auto-expandido na impressão A4) */}
              {resposta && (
                <div
                  className={`print-expand border-t border-[#008241]/20 bg-[#ECFDF5]/75 px-5 py-4 transition-all dark:border-emerald-500/25 dark:bg-emerald-950/35 ${
                    isOpen ? 'block' : 'hidden'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wide text-[#008241] dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Gabarito Comentado — Questão {String(q.numero).padStart(2, '0')}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#1E293B] dark:text-slate-100">
                    {resposta}
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
