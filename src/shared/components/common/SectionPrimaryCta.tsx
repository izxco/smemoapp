import React from 'react';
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
}

/**
 * Call-to-action primaria unificata per tutte le sezioni SMEMO:
 * grande, ben visibile e sempre ancorata a sinistra per coerenza e memoria muscolare.
 */
export const SectionPrimaryCta: React.FC<SectionPrimaryCtaProps> = ({
  label,
  icon: Icon,
  onClick,
  className,
  disabled = false,
  type = 'button',
  activeSpin = false,
}) => {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={() => {
        playSmemoSound('pop');
        onClick();
      }}
      style={activeSpin ? ({ '--smemo-spin-fill': '#FEC502' } as React.CSSProperties) : undefined}
      className={cn(
        'smemo-pop-btn inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 bg-[#FEC502] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-[#111111] disabled:opacity-55 sm:px-6 sm:text-sm',
        activeSpin && 'smemo-conic-spin',
        className
      )}
    >
      <Icon className="h-[18px] w-[18px] shrink-0 stroke-[2.5]" />
      <span>{label}</span>
    </button>
  );
};
