import React from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/shared/lib/utils';
import { playSmemoSound } from '@/core/platform/smemoSounds';

interface SectionPrimaryCtaProps {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit';
  activeSpin?: boolean;
  /** Mantiene il tasto inline anche su mobile (usato nella Home/Diario). */
  inlineOnly?: boolean;
  /** Nasconde il tasto flottante mobile quando l'utente sta già eseguendo l'azione. */
  hiddenOnMobile?: boolean;
}

/**
 * Call-to-action primaria unificata per tutte le sezioni SMEMO:
 * - Su desktop (lg+): inline e ancorata a sinistra nella testata della sezione.
 * - Su Home/Diario (`inlineOnly`): resta inline anche su mobile.
 * - Negli altri moduli su mobile (< lg): montata via Portal su `document.body`,
 *   larga come l'intera tab bar mobile (`pill + mela + cerca`), leggermente più grande,
 *   e scompare (`hiddenOnMobile`) mentre l'utente scrive/crea/modifica.
 */
export const SectionPrimaryCta: React.FC<SectionPrimaryCtaProps> = ({
  label,
  icon: Icon,
  onClick,
  className,
  disabled = false,
  type = 'button',
  activeSpin = false,
  inlineOnly = false,
  hiddenOnMobile = false,
}) => {
  const handleClick = () => {
    playSmemoSound('pop');
    onClick();
  };

  const spinStyle = activeSpin
    ? ({ '--smemo-spin-fill': '#FEC502' } as React.CSSProperties)
    : undefined;

  const content = (
    <>
      <Icon className="h-[19px] w-[19px] shrink-0 stroke-[2.5]" />
      <span>{label}</span>
    </>
  );

  if (inlineOnly) {
    return (
      <button
        type={type}
        disabled={disabled}
        onClick={handleClick}
        style={spinStyle}
        className={cn(
          'smemo-pop-btn inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap bg-[#FEC502] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-[#111111] disabled:opacity-55 sm:px-6 sm:text-sm',
          activeSpin && 'smemo-conic-spin',
          className
        )}
      >
        {content}
      </button>
    );
  }

  return (
    <>
      {/* Desktop inline */}
      <button
        type={type}
        disabled={disabled}
        onClick={handleClick}
        style={spinStyle}
        className={cn(
          'smemo-pop-btn hidden min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap bg-[#FEC502] px-6 py-2.5 text-sm font-bold uppercase tracking-wide text-[#111111] disabled:opacity-55 lg:inline-flex',
          activeSpin && 'smemo-conic-spin',
          className
        )}
      >
        {content}
      </button>

      {/* Mobile floating portal: largo come l'intera tab bar mobile (pill + mela + cerca) */}
      {!hiddenOnMobile &&
        typeof document !== 'undefined' &&
        createPortal(
          <button
            type={type}
            disabled={disabled}
            onClick={handleClick}
            style={{
              bottom: 'calc(var(--safe-bottom) + 76px)',
              ...spinStyle,
            }}
            className={cn(
              'smemo-pop-btn fixed left-1/2 z-[39] inline-flex min-h-[54px] w-[calc(100vw-24px)] max-w-[336px] -translate-x-1/2 shrink-0 items-center justify-center gap-2.5 whitespace-nowrap bg-[#FEC502] px-6 py-3 text-sm font-extrabold uppercase tracking-wide text-[#111111] shadow-[0_12px_32px_rgba(254,197,2,0.45),0_4px_14px_rgba(0,0,0,0.16)] transition-all duration-200 disabled:opacity-55 lg:hidden',
              activeSpin && 'smemo-conic-spin',
              className
            )}
          >
            {content}
          </button>,
          document.body
        )}
    </>
  );
};
