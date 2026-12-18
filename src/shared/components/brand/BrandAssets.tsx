import React from 'react';
import { cn } from '@/shared/lib/utils';

/**
 * Vero logo ufficiale SMEMO (public/smemo-logo.png) con inversione automatica su sfondi scuri.
 */
interface WordmarkProps {
  variant?: 'black' | 'white' | 'blue' | 'dark';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showTricolor?: boolean;
  className?: string;
}

const heightMap = {
  sm: 'h-6',
  md: 'h-8',
  lg: 'h-10',
  xl: 'h-12',
};

export const SmemoWordmark: React.FC<WordmarkProps> = ({
  variant = 'black',
  size = 'md',
  showTricolor = false,
  className,
}) => {
  const isLightOnDark = variant === 'white' || variant === 'dark';

  return (
    <span className={cn('inline-flex flex-col items-start select-none', className)}>
      <img
        src="./smemo-logo.png"
        alt="SMEMO"
        draggable={false}
        className={cn(
          'w-auto object-contain',
          heightMap[size],
          isLightOnDark && 'brightness-0 invert'
        )}
      />
      {showTricolor && (
        <span className="mt-1.5 flex h-[3px] w-full overflow-hidden rounded-xs">
          <span className="flex-1 bg-[#FEC502]" />
          <span className="flex-1 bg-[#23B5D7]" />
          <span className="flex-1 bg-[#E75792]" />
        </span>
      )}
    </span>
  );
};

/**
 * Vera icona app SMEMO (mela stilizzata — public/smemo-icon.png)
 */
interface BulbIconProps {
  className?: string;
  color?: string;
  boxed?: boolean;
}

export const SmemoBulbIcon: React.FC<BulbIconProps> = ({
  className = 'w-8 h-8',
  color = '#080808',
  boxed = false,
}) => {
  const isLightOnDark = color === '#ffffff' || color === 'white';

  if (boxed) {
    return (
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-xl border-2 border-[#080808] bg-[#FEC502] p-1 shadow-[2px_2px_0px_#080808]',
          className
        )}
      >
        <img
          src="./smemo-icon.png"
          alt="SMEMO"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  return (
    <img
      src="./smemo-icon.png"
      alt="SMEMO"
      draggable={false}
      className={cn(
        'object-contain select-none',
        className,
        isLightOnDark ? 'brightness-0 invert' : 'dark:brightness-0 dark:invert'
      )}
    />
  );
};

function buildStarPoints(
  spikes: number,
  outerRadius: number,
  innerRadius: number,
  cx = 50,
  cy = 50
): string {
  const pts: string[] = [];
  const step = Math.PI / spikes;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = i * step - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

const YELLOW_POINTS = buildStarPoints(10, 46, 39);
const BLUE_POINTS = buildStarPoints(12, 47, 34);
const RED_POINTS = buildStarPoints(12, 48, 22);

export const BrandBurst: React.FC<{
  variant: 'yellow' | 'blue' | 'red';
  className?: string;
}> = ({ variant, className = 'w-5 h-5' }) => {
  const config = {
    yellow: { fill: '#FEC502', points: YELLOW_POINTS },
    blue: { fill: '#23B5D7', points: BLUE_POINTS },
    red: { fill: '#E75792', points: RED_POINTS },
  }[variant];

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <polygon points={config.points} fill={config.fill} stroke="#111111" strokeWidth="1.5" />
    </svg>
  );
};

export const BrandBurstTrio: React.FC<{ className?: string; iconClassName?: string }> = ({
  className,
  iconClassName = 'w-4 h-4',
}) => (
  <span className={cn('inline-flex items-center gap-0.5', className)}>
    <BrandBurst variant="yellow" className={iconClassName} />
    <BrandBurst variant="blue" className={iconClassName} />
    <BrandBurst variant="red" className={iconClassName} />
  </span>
);

/**
 * Barra pop tricolore sottile stile segnalibro agenda (#FEC502 | #23B5D7 | #E75792)
 */
export const TricolorBar: React.FC<{ className?: string }> = ({ className = 'h-[3px]' }) => (
  <div className={cn('flex w-full shrink-0', className)} aria-hidden="true">
    <div className="flex-1 bg-[#FEC502]" />
    <div className="flex-1 bg-[#23B5D7]" />
    <div className="flex-1 bg-[#E75792]" />
  </div>
);
