import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'print';
  variant?: 'auto' | 'light' | 'dark';
  onClick?: () => void;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'h-7 w-auto',
  md: 'h-9 w-auto sm:h-10',
  lg: 'h-12 w-auto sm:h-14',
  print: 'h-9 w-auto',
};

const MARK_SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'h-7 w-auto',
  md: 'h-8 w-auto',
  lg: 'h-11 w-auto',
  print: 'h-8 w-auto',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  size = 'md',
  variant = 'auto',
  onClick,
}) => {
  const fullHeight = SIZE_CLASSES[size];
  const markHeight = MARK_SIZE_CLASSES[size];

  const renderPair = (
    lightSrc: string,
    darkSrc: string,
    heightClass: string,
    extraClass = ''
  ) => {
    if (variant === 'light') {
      return (
        <img
          src={lightSrc}
          alt="EPTech — Tech Education 3.0"
          className={`${heightClass} object-contain ${extraClass}`}
        />
      );
    }
    if (variant === 'dark') {
      return (
        <img
          src={darkSrc}
          alt="EPTech — Tech Education 3.0"
          className={`${heightClass} object-contain ${extraClass}`}
        />
      );
    }
    return (
      <>
        <img
          src={lightSrc}
          alt="EPTech — Tech Education 3.0"
          className={`${heightClass} object-contain dark:hidden print:block ${extraClass}`}
        />
        <img
          src={darkSrc}
          alt="EPTech — Tech Education 3.0"
          className={`${heightClass} hidden object-contain dark:block print:hidden ${extraClass}`}
        />
      </>
    );
  };

  const inner = (
    <span className="inline-flex items-center select-none">
      {compact ? (
        <>
          <span className="inline-flex sm:hidden">
            {renderPair(
              './media/logo-eptech-mark.png',
              './media/logo-eptech-mark-dark.png',
              markHeight
            )}
          </span>
          <span className="hidden sm:inline-flex">
            {renderPair(
              './media/logo-eptech.png',
              './media/logo-eptech-dark.png',
              fullHeight
            )}
          </span>
        </>
      ) : (
        renderPair(
          './media/logo-eptech.png',
          './media/logo-eptech-dark.png',
          fullHeight
        )
      )}
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center rounded-xl text-left transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008241]"
        aria-label="Ir para a página inicial do portal EPTech"
      >
        {inner}
      </button>
    );
  }

  return inner;
};
