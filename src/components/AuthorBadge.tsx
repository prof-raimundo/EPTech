import React from 'react';
import { Award, GraduationCap, ShieldCheck } from 'lucide-react';
import { AUTHOR_CREDITS } from '../lib/content';
import { BrandLogo } from './BrandLogo';

interface AuthorBadgeProps {
  variant?: 'home' | 'compact' | 'footer';
}

export const AuthorBadge: React.FC<AuthorBadgeProps> = ({ variant = 'compact' }) => {
  if (variant === 'compact') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white/80 px-4 py-2.5 text-xs text-[#465564] dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-4 w-4 shrink-0 text-[#008241] dark:text-emerald-400" aria-hidden="true" />
          <span>
            Autoria:{' '}
            <strong className="font-semibold text-[#0F172A] dark:text-white">
              {AUTHOR_CREDITS.nome}
            </strong>
          </span>
        </div>
        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
          {AUTHOR_CREDITS.iniciativa}
        </span>
      </div>
    );
  }

  if (variant === 'footer') {
    return (
      <div className="print-avoid-break rounded-2xl border border-slate-200 bg-slate-100/70 p-5 text-sm dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#008241]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-[#008241] dark:bg-emerald-500/15 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Autoria Independente
              </span>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                EPTech · {AUTHOR_CREDITS.ano}
              </span>
            </div>
            <p className="font-display text-base font-bold text-[#0F172A] dark:text-white">
              {AUTHOR_CREDITS.nome}
            </p>
            <ul className="space-y-0.5 text-xs leading-relaxed text-[#465564] dark:text-slate-300">
              {AUTHOR_CREDITS.titulacoes.map((t) => (
                <li key={t}>• {t}</li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col items-start gap-2.5 sm:items-end">
            <BrandLogo size="sm" />
            <p className="max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400 sm:text-right">
              {AUTHOR_CREDITS.iniciativa}. Material digital estruturado sob o Design System Tech Education 3.0 e diretrizes de acessibilidade DUA / WCAG 2.2 AA.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Home full showcase
  return (
    <section
      aria-labelledby="sobre-autor-heading"
      className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900/90 sm:p-10"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#008241]/10 blur-3xl dark:bg-emerald-500/10"
      />
      <div className="relative grid gap-8 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#008241]/25 bg-[#ECFDF5] px-3 py-1 font-mono text-xs font-semibold text-[#008241] dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            Sobre o Autor
          </div>
          <h2
            id="sobre-autor-heading"
            className="mt-4 font-display text-2xl font-bold text-[#0F172A] dark:text-white sm:text-3xl"
          >
            {AUTHOR_CREDITS.nome}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#465564] dark:text-slate-300">
            {AUTHOR_CREDITS.iniciativa}.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 lg:col-span-8">
          {AUTHOR_CREDITS.titulacoes.map((titulacao, idx) => (
            <div
              key={titulacao}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 transition-colors hover:border-[#008241]/40 dark:border-slate-800 dark:bg-slate-950/60"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#008241]/10 text-[#008241] dark:bg-emerald-500/15 dark:text-emerald-400">
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="font-mono text-[11px] font-semibold text-slate-400">
                  0{idx + 1}
                </span>
              </div>
              <p className="mt-4 text-sm font-medium leading-snug text-[#0F172A] dark:text-slate-100">
                {titulacao}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
