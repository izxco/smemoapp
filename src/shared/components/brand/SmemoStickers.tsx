import React from 'react';
import { cn } from '@/shared/lib/utils';
import type { SectionId } from '@/shared/types/navigation';

/**
 * Libreria di sticker vettoriali inline stile quaderno/neo-pop SMEMO.
 * Tratto nero deciso (#111111) + colori pop ufficiali (#FEC502, #23B5D7, #E75792, #FFFFFF).
 * Non contiene mai il logo mela SMEMO per rispettare le linee guida brand.
 */

function buildScallopPath(
  lobes: number,
  outerR: number,
  innerR: number,
  cx = 50,
  cy = 50
): string {
  const pts: string[] = [];
  const total = lobes * 2;
  for (let i = 0; i < total; i++) {
    const angle = (i * Math.PI) / lobes - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  const midStartX = ((Number(pts[total - 1].split(',')[0]) + Number(pts[0].split(',')[0])) / 2).toFixed(1);
  const midStartY = ((Number(pts[total - 1].split(',')[1]) + Number(pts[0].split(',')[1])) / 2).toFixed(1);
  let d = `M ${midStartX} ${midStartY}`;
  for (let i = 0; i < total; i++) {
    const [cxPt, cyPt] = pts[i].split(',');
    const [nxPt, nyPt] = pts[(i + 1) % total].split(',');
    const mx = ((Number(cxPt) + Number(nxPt)) / 2).toFixed(1);
    const my = ((Number(cyPt) + Number(nyPt)) / 2).toFixed(1);
    d += ` Q ${cxPt} ${cyPt} ${mx} ${my}`;
  }
  return `${d} Z`;
}

const SCALLOP_10_PATH = buildScallopPath(10, 47, 36);
const SCALLOP_12_PATH = buildScallopPath(12, 47, 38);

export interface ScallopedBadgeProps {
  value: string | number;
  label?: string;
  variant?: 'yellow' | 'cyan' | 'pink' | 'ink';
  size?: 'sm' | 'md' | 'lg';
  tilt?: 'left' | 'right' | 'none';
  className?: string;
}

const SCALLOP_STYLES: Record<
  NonNullable<ScallopedBadgeProps['variant']>,
  { fill: string; text: string; stroke: string }
> = {
  yellow: { fill: '#FEC502', text: '#111111', stroke: '#111111' },
  cyan: { fill: '#23B5D7', text: '#111111', stroke: '#111111' },
  pink: { fill: '#E75792', text: '#FFFFFF', stroke: '#111111' },
  ink: { fill: '#111111', text: '#FEC502', stroke: '#FEC502' },
};

const SCALLOP_SIZES: Record<
  NonNullable<ScallopedBadgeProps['size']>,
  { box: string; text: string; sub: string }
> = {
  sm: { box: 'h-7 min-w-7', text: 'text-[11px]', sub: 'text-[7px]' },
  md: { box: 'h-12 w-12', text: 'text-base', sub: 'text-[8px]' },
  lg: { box: 'h-24 w-24', text: 'text-xl', sub: 'text-[9px]' },
};

export const ScallopedBadge: React.FC<ScallopedBadgeProps> = ({
  value,
  label,
  variant = 'yellow',
  size = 'md',
  tilt = 'none',
  className,
}) => {
  const palette = SCALLOP_STYLES[variant];
  const dims = SCALLOP_SIZES[size];
  const tiltCls = tilt === 'left' ? '-rotate-3' : tilt === 'right' ? 'rotate-3' : '';

  return (
    <span
      className={cn(
        'smemo-scallop-host relative inline-flex shrink-0 items-center justify-center select-none',
        dims.box,
        tiltCls,
        className
      )}
    >
      <svg
        viewBox="0 0 100 100"
        className="smemo-scallop-spin absolute inset-0 h-full w-full drop-shadow-[1.5px_1.5px_0px_rgba(17,17,17,0.85)] dark:drop-shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.9)]"
        aria-hidden="true"
      >
        <path
          d={size === 'lg' ? SCALLOP_12_PATH : SCALLOP_10_PATH}
          fill={palette.fill}
          stroke={palette.stroke}
          strokeWidth={size === 'sm' ? '4.5' : '3.5'}
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={cn(
          'relative z-10 flex flex-col items-center justify-center px-1 text-center font-display leading-none tracking-tight',
          dims.text
        )}
        style={{ color: palette.text }}
      >
        <span className="whitespace-nowrap">{value}</span>
        {label && (
          <span className={cn('mt-0.5 font-sans font-bold uppercase leading-none opacity-85', dims.sub)}>
            {label}
          </span>
        )}
      </span>
    </span>
  );
};

export interface ScallopedPlayBadgeProps {
  variant?: 'yellow' | 'cyan' | 'pink' | 'ink';
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Mini-bollo "Apri" stile player di Quizzone:
 * all'hover della card (`.group`), solo il fiore ondulato esterno ruota di 1 giro
 * mentre il triangolo Play interno resta fermo e dritto.
 */
export const ScallopedPlayBadge: React.FC<ScallopedPlayBadgeProps> = ({
  variant = 'yellow',
  size = 'sm',
  className,
}) => {
  const palette = SCALLOP_STYLES[variant];
  const boxCls = size === 'md' ? 'h-11 w-11' : 'h-9 w-9';
  const iconCls = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  return (
    <span
      aria-hidden="true"
      className={cn(
        'smemo-scallop-host relative inline-flex shrink-0 items-center justify-center select-none',
        boxCls,
        className
      )}
    >
      <svg
        viewBox="0 0 100 100"
        className="smemo-scallop-spin absolute inset-0 h-full w-full drop-shadow-[1.5px_1.5px_0px_rgba(17,17,17,0.8)] dark:drop-shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.9)]"
      >
        <path
          d={SCALLOP_10_PATH}
          fill={palette.fill}
          stroke={palette.stroke}
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
      </svg>
      <svg
        viewBox="0 0 24 24"
        className={cn('relative z-10 translate-x-[1px]', iconCls)}
        style={{ fill: palette.text }}
      >
        <path d="M7 5.2v13.6c0 .9 1 1.5 1.8 1l11-6.8c.7-.5.7-1.5 0-2l-11-6.8c-.8-.5-1.8.1-1.8 1Z" />
      </svg>
    </span>
  );
};

export interface StopwatchStickerProps {
  running: boolean;
  /** 0..1 progresso del timer (0 = appena iniziato, 1 = terminato) */
  progress: number;
  urgency: 'calm' | 'warn' | 'urgent';
  className?: string;
}

export const StopwatchSticker: React.FC<StopwatchStickerProps> = ({
  running,
  progress,
  urgency,
  className = 'h-10 w-10',
}) => {
  const rimColor =
    urgency === 'urgent' ? '#E75792' : urgency === 'warn' ? '#FEC502' : '#23B5D7';
  const clamped = Math.max(0, Math.min(1, progress));
  const handAngle = clamped * 360;

  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center', className)}>
      <svg
        viewBox="0 0 64 68"
        className={cn('h-full w-full', running && 'smemo-wiggle')}
        aria-hidden="true"
      >
        {/* Pulsante superiore */}
        <rect
          x="25"
          y="3"
          width="14"
          height="6"
          rx="2.5"
          fill="#111111"
        />
        <rect
          x="29"
          y="9"
          width="6"
          height="5"
          fill={rimColor}
          stroke="#111111"
          strokeWidth="2.2"
        />
        {/* Pulsantino laterale */}
        <path
          d="M49 18L54 13"
          stroke="#111111"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        {/* Cornice ondulata sticker (ruota di 1 giro all'hover sul widget Timer) */}
        <g transform="translate(32 39)">
          <g className="smemo-scallop-spin">
            <g transform="scale(0.56) translate(-50 -50)">
              <path
                d={SCALLOP_10_PATH}
                fill={rimColor}
                stroke="#111111"
                strokeWidth="4.2"
                strokeLinejoin="round"
              />
            </g>
          </g>
        </g>
        {/* Quadrante bianco */}
        <circle cx="32" cy="39" r="17" fill="#FFFFFF" stroke="#111111" strokeWidth="2.4" />
        {/* Tacche */}
        <line x1="32" y1="25" x2="32" y2="28" stroke="#111111" strokeWidth="2" strokeLinecap="round" />
        <line x1="32" y1="50" x2="32" y2="53" stroke="#111111" strokeWidth="2" strokeLinecap="round" />
        <line x1="18" y1="39" x2="21" y2="39" stroke="#111111" strokeWidth="2" strokeLinecap="round" />
        <line x1="43" y1="39" x2="46" y2="39" stroke="#111111" strokeWidth="2" strokeLinecap="round" />
        {/* Lancetta animata dal progresso */}
        <g transform={`rotate(${handAngle.toFixed(1)} 32 39)`}>
          <line
            x1="32"
            y1="39"
            x2="32"
            y2="27"
            stroke={urgency === 'urgent' ? '#DA2222' : '#111111'}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </g>
        <circle cx="32" cy="39" r="3" fill="#FEC502" stroke="#111111" strokeWidth="1.8" />
      </svg>
    </span>
  );
};

export const ModuleStickerIcon: React.FC<{
  section: SectionId;
  className?: string;
}> = ({ section, className = 'h-9 w-9' }) => {
  switch (section) {
    case 'oggi':
      return (
        <svg viewBox="0 0 40 40" className={cn('shrink-0', className)} aria-hidden="true">
          <circle cx="20" cy="20" r="11" fill="#FEC502" stroke="#111111" strokeWidth="2.2" />
          <path d="M20 4V7M20 33V36M4 20H7M33 20H36M8.7 8.7L10.8 10.8M29.2 29.2L31.3 31.3M31.3 8.7L29.2 10.8M10.8 29.2L8.7 31.3" stroke="#111111" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="16.5" cy="18.5" r="1.4" fill="#111111" />
          <circle cx="23.5" cy="18.5" r="1.4" fill="#111111" />
          <path d="M16.5 23C17.8 24.7 22.2 24.7 23.5 23" stroke="#111111" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'appunti':
      return (
        <svg viewBox="0 0 40 40" className={cn('shrink-0', className)} aria-hidden="true">
          <rect x="8" y="6" width="24" height="28" rx="4" fill="#23B5D7" stroke="#111111" strokeWidth="2.2" />
          <rect x="13" y="6" width="19" height="28" rx="3" fill="#FFFFFF" stroke="#111111" strokeWidth="2.2" />
          <path d="M17 14H28M17 19.5H26M17 25H23" stroke="#111111" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="10.5" cy="13" r="1.2" fill="#111111" />
          <circle cx="10.5" cy="20" r="1.2" fill="#111111" />
          <circle cx="10.5" cy="27" r="1.2" fill="#111111" />
        </svg>
      );
    case 'lavagna':
      return (
        <svg viewBox="0 0 40 40" className={cn('shrink-0', className)} aria-hidden="true">
          <rect x="5" y="7" width="30" height="23" rx="4" fill="#FFFFFF" stroke="#111111" strokeWidth="2.2" />
          <path d="M11 22C14 14 19 25 23 15C25 11 28 16 30 14" stroke="#23B5D7" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M25 25L33 17L36 20L28 28L24 29L25 25Z" fill="#FEC502" stroke="#111111" strokeWidth="2" strokeLinejoin="round" />
          <path d="M14 34L17 30M26 34L23 30" stroke="#111111" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'kanban':
      return (
        <svg viewBox="0 0 40 40" className={cn('shrink-0', className)} aria-hidden="true">
          <rect x="6" y="7" width="8" height="24" rx="2.5" fill="#FEC502" stroke="#111111" strokeWidth="2.2" />
          <rect x="16" y="7" width="8" height="17" rx="2.5" fill="#23B5D7" stroke="#111111" strokeWidth="2.2" />
          <rect x="26" y="7" width="8" height="27" rx="2.5" fill="#E75792" stroke="#111111" strokeWidth="2.2" />
          <line x1="8.5" y1="12" x2="11.5" y2="12" stroke="#111111" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="18.5" y1="12" x2="21.5" y2="12" stroke="#111111" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="28.5" y1="12" x2="31.5" y2="12" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'libretto':
      return (
        <svg viewBox="0 0 40 40" className={cn('shrink-0', className)} aria-hidden="true">
          <rect x="6" y="7" width="28" height="26" rx="4" fill="#FEC502" stroke="#111111" strokeWidth="2.2" />
          <path d="M12 27V21M20 27V14M28 27V18" stroke="#111111" strokeWidth="4" strokeLinecap="round" />
          <circle cx="20" cy="12" r="2.6" fill="#E75792" stroke="#111111" strokeWidth="1.6" />
        </svg>
      );
    case 'calendario':
      return (
        <svg viewBox="0 0 40 40" className={cn('shrink-0', className)} aria-hidden="true">
          <rect x="6" y="9" width="28" height="25" rx="4" fill="#FFFFFF" stroke="#111111" strokeWidth="2.2" />
          <path d="M6 15C6 11.7 8.7 9 12 9H28C31.3 9 34 11.7 34 15V17H6V15Z" fill="#E75792" stroke="#111111" strokeWidth="2.2" />
          <line x1="14" y1="5.5" x2="14" y2="11" stroke="#111111" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="26" y1="5.5" x2="26" y2="11" stroke="#111111" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="14" cy="23.5" r="2" fill="#FEC502" stroke="#111111" strokeWidth="1.2" />
          <circle cx="20" cy="23.5" r="2" fill="#23B5D7" stroke="#111111" strokeWidth="1.2" />
          <circle cx="26" cy="23.5" r="2" fill="#111111" />
          <rect x="12" y="28" width="16" height="2.4" rx="1.2" fill="#111111" />
        </svg>
      );
    case 'timer':
      return (
        <svg viewBox="0 0 40 40" className={cn('shrink-0', className)} aria-hidden="true">
          <rect x="16" y="4" width="8" height="4" rx="1.5" fill="#111111" />
          <line x1="29" y1="10" x2="32.5" y2="7" stroke="#111111" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="20" cy="22" r="13" fill="#23B5D7" stroke="#111111" strokeWidth="2.2" />
          <circle cx="20" cy="22" r="9.5" fill="#FFFFFF" stroke="#111111" strokeWidth="1.8" />
          <path d="M20 15.5V22L24.5 24.5" stroke="#E75792" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="20" cy="22" r="2" fill="#FEC502" stroke="#111111" strokeWidth="1.2" />
        </svg>
      );
    case 'flashcard':
      return (
        <svg viewBox="0 0 40 40" className={cn('shrink-0', className)} aria-hidden="true">
          <rect x="6" y="10" width="22" height="24" rx="4" transform="rotate(-7 17 22)" fill="#23B5D7" stroke="#111111" strokeWidth="2.2" />
          <rect x="12" y="7" width="22" height="24" rx="4" transform="rotate(6 23 19)" fill="#FEC502" stroke="#111111" strokeWidth="2.2" />
          <path d="M23 13L24.4 17.1L28.5 18.5L24.4 19.9L23 24L21.6 19.9L17.5 18.5L21.6 17.1L23 13Z" fill="#FFFFFF" stroke="#111111" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'archivio':
      return (
        <svg viewBox="0 0 40 40" className={cn('shrink-0', className)} aria-hidden="true">
          <rect x="6" y="10" width="9" height="24" rx="2" fill="#23B5D7" stroke="#111111" strokeWidth="2.2" />
          <rect x="15.5" y="6" width="9" height="28" rx="2" fill="#111111" stroke="#111111" strokeWidth="2.2" />
          <rect x="25" y="9" width="9" height="25" rx="2" fill="#E75792" stroke="#111111" strokeWidth="2.2" />
          <line x1="8.5" y1="16" x2="12.5" y2="16" stroke="#111111" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="18" y1="13" x2="22" y2="13" stroke="#FEC502" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="18" y1="27" x2="22" y2="27" stroke="#FEC502" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="27.5" y1="15" x2="31.5" y2="15" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'shop':
      return (
        <svg viewBox="0 0 40 40" className={cn('shrink-0', className)} aria-hidden="true">
          <path d="M14 14V11C14 7.7 16.7 5 20 5C23.3 5 26 7.7 26 11V14" stroke="#111111" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d="M8 14H32L30 33C29.8 34.1 28.9 35 27.8 35H12.2C11.1 35 10.2 34.1 10 33L8 14Z" fill="#FEC502" stroke="#111111" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="15" cy="19.5" r="1.6" fill="#111111" />
          <circle cx="25" cy="19.5" r="1.6" fill="#111111" />
          <path d="M16 25C17.6 27 22.4 27 24 25" stroke="#E75792" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        </svg>
      );
  }
};

export interface SparkleBurstProps {
  /** Incrementare per scatenare una nuova esplosione */
  triggerKey: number;
  label?: string;
  accentColor?: string;
  className?: string;
}

const SPARKLE_VECTORS: { sx: string; sy: string; fill: string; size: string; delay: string }[] = [
  { sx: '-24px', sy: '-20px', fill: '#FEC502', size: 'h-4 w-4', delay: '0ms' },
  { sx: '24px', sy: '-18px', fill: '#E75792', size: 'h-3.5 w-3.5', delay: '35ms' },
  { sx: '-16px', sy: '14px', fill: '#23B5D7', size: 'h-3 w-3', delay: '60ms' },
  { sx: '22px', sy: '12px', fill: '#FEC502', size: 'h-3.5 w-3.5', delay: '20ms' },
];

export const SparkleBurst: React.FC<SparkleBurstProps> = ({
  triggerKey,
  label,
  accentColor = '#FEC502',
  className,
}) => {
  if (triggerKey <= 0) return null;

  return (
    <span
      key={triggerKey}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute top-1/2 left-1/2 z-30 -translate-x-1/2 -translate-y-1/2',
        className
      )}
    >
      {SPARKLE_VECTORS.map((vec, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          className={cn('smemo-sparkle-pop absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2', vec.size)}
          style={
            {
              '--sx': vec.sx,
              '--sy': vec.sy,
              animationDelay: vec.delay,
            } as React.CSSProperties
          }
        >
          <path
            d="M12 1L14.8 9.2L23 12L14.8 14.8L12 23L9.2 14.8L1 12L9.2 9.2L12 1Z"
            fill={vec.fill}
            stroke="#111111"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      ))}

      {label && (
        <span
          className="smemo-float-tag absolute top-0 left-1/2 whitespace-nowrap rounded-full border border-[#111111] px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide text-[#111111] shadow-[1.5px_1.5px_0px_#111111]"
          style={{ backgroundColor: accentColor }}
        >
          {label}
        </span>
      )}
    </span>
  );
};

export interface SelectionBoxFrameProps {
  children: React.ReactNode;
  active?: boolean;
  hoverOnly?: boolean;
  badgeText?: string;
  accentBorderClass?: string;
  className?: string;
}

/**
 * Cornice "Selection Box" ispirata ai tool grafici di Quizzone (4 maniglie quadrate agli angoli).
 */
export const SelectionBoxFrame: React.FC<SelectionBoxFrameProps> = ({
  children,
  active = true,
  hoverOnly = false,
  badgeText,
  accentBorderClass = 'border-[#111111] dark:border-[#FEC502]',
  className,
}) => {
  const showCls = hoverOnly
    ? 'border-transparent group-hover/sel:border-[#111111] dark:group-hover/sel:border-[#FEC502]'
    : active
      ? accentBorderClass
      : 'border-[var(--smemo-border)]';

  const handleVis = hoverOnly
    ? 'opacity-0 scale-75 group-hover/sel:opacity-100 group-hover/sel:scale-100'
    : active
      ? 'opacity-100'
      : 'opacity-0';

  const handleBase =
    'pointer-events-none absolute z-20 h-[7px] w-[7px] border-[1.5px] border-[#111111] bg-white transition-all duration-200 dark:border-[#FEC502] dark:bg-[#111111]';

  return (
    <div className={cn('group/sel relative border-[1.5px] transition-colors', showCls, className)}>
      <span className={cn(handleBase, '-top-[4px] -left-[4px]', handleVis)} aria-hidden="true" />
      <span className={cn(handleBase, '-top-[4px] -right-[4px]', handleVis)} aria-hidden="true" />
      <span className={cn(handleBase, '-bottom-[4px] -left-[4px]', handleVis)} aria-hidden="true" />
      <span className={cn(handleBase, '-bottom-[4px] -right-[4px]', handleVis)} aria-hidden="true" />

      {badgeText && (
        <span
          className={cn(
            'pointer-events-none absolute -top-2.5 left-3 z-20 rounded-sm border border-[#111111] bg-[#FEC502] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#111111] transition-opacity',
            hoverOnly ? 'opacity-0 group-hover/sel:opacity-100' : active ? 'opacity-100' : 'opacity-0'
          )}
        >
          {badgeText}
        </span>
      )}

      {children}
    </div>
  );
};

export interface XpGemBadgeProps {
  xp: number;
  streak?: number;
  hopKey?: number;
  className?: string;
}

export const XpGemBadge: React.FC<XpGemBadgeProps> = ({
  xp,
  streak = 0,
  hopKey = 0,
  className,
}) => {
  return (
    <span
      key={hopKey}
      className={cn(
        'inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#111111] bg-[#111111] px-3 py-1 text-xs font-bold text-white shadow-[2px_2px_0px_rgba(17,17,17,0.22)] dark:border-[#FEC502] dark:bg-[#16181f]',
        hopKey > 0 && 'smemo-xp-hop',
        className
      )}
    >
      <span className="inline-flex items-center gap-1">
        <span className="font-display text-sm leading-none tracking-wide text-[#FEC502]">
          {xp}
        </span>
        <svg viewBox="0 0 28 28" className="h-5 w-5 shrink-0" aria-hidden="true">
          <polygon
            points="14,2 25,8.5 25,19.5 14,26 3,19.5 3,8.5"
            fill="#FEC502"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <text
            x="14"
            y="17.5"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="900"
            fill="#111111"
            fontFamily="Space Grotesk, sans-serif"
          >
            XP
          </text>
        </svg>
      </span>
      {streak >= 2 && (
        <span className="rounded-full bg-[#E75792] px-1.5 py-0.5 text-[10px] font-black leading-none text-white">
          🔥 {streak}x
        </span>
      )}
    </span>
  );
};
