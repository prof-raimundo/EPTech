import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  onClick?: () => void;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, onClick }) => {
  const inner = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] ring-2 ring-[#008241]/70 shadow-sm dark:bg-slate-900"
      >
        <svg viewBox="0 0 36 36" className="h-5 w-5" fill="none">
          <path
            d="M5 9H17V13H9.5V16H15.5V19.5H9.5V23H17.5V27H5V9Z"
            fill="#FFFFFF"
          />
          <path
            d="M20.5 9H28C30.8 9 32.5 10.7 32.5 13.5C32.5 16.3 30.8 18 28 18H25V27H20.5V9ZM25 14.2H27.4C28.3 14.2 28.8 13.8 28.8 13.1C28.8 12.4 28.3 12 27.4 12H25V14.2Z"
            fill="#10B981"
          />
        </svg>
      </span>
      <span className="flex flex-col text-left leading-none">
        <span className="font-display text-lg font-bold tracking-tight text-[#0F172A] dark:text-white">
          EP<span className="text-[#008241] dark:text-emerald-400">Tech</span>
        </span>
        {!compact && (
          <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-[#465564] dark:text-slate-400">
            Tech Education 3.0
          </span>
        )}
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="rounded-xl text-left transition-opacity hover:opacity-90"
        aria-label="Ir para a página inicial do portal EPTech"
      >
        {inner}
      </button>
    );
  }

  return inner;
};
