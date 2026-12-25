import React from 'react';
import { Coffee, Flame, Pause, Play, RotateCcw } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import {
  TIMER_MODES,
  useSmemoTimer,
  type TimerMode,
} from '@/core/platform/TimerContext';
import {
  ScallopedBadge,
  SparkleBurst,
  StopwatchSticker,
} from '@/shared/components/brand/SmemoStickers';

export const PomodoroWidget: React.FC = () => {
  const {
    mode,
    running,
    completed,
    celebrateKey,
    progress,
    remainingRatio,
    urgency,
    dynamicColor,
    formattedTime,
    switchMode,
    toggleRunning,
    reset,
  } = useSmemoTimer();

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div className="group/timer smemo-glass-card relative overflow-hidden p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <StopwatchSticker
            running={running}
            progress={progress}
            urgency={urgency}
            className="h-12 w-12"
          />
          <div>
            <h3 className="font-display flex items-center gap-1.5 text-base uppercase leading-none">
              {mode === 'focus' ? (
                <Flame className="h-3.5 w-3.5 text-[#E75792]" />
              ) : (
                <Coffee className="h-3.5 w-3.5 text-[#FEC502]" />
              )}
              <span>Smemo Timer</span>
            </h3>
            <span className="text-[11px] text-[var(--smemo-text-muted)]">
              {running ? 'Attivo in background su tutta l’app' : 'Pronto al via'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <ScallopedBadge variant="yellow" size="sm" value={String(completed)} tilt="right" />
          <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--smemo-text-muted)]">
            sess.
          </span>
        </div>
      </div>

      {/* Mode tabs */}
      <div className="mt-4 grid grid-cols-3 gap-1 rounded-full border border-[var(--smemo-border-subtle)] bg-white/45 p-1 backdrop-blur-sm dark:bg-white/[0.05]">
        {(Object.keys(TIMER_MODES) as TimerMode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchMode(m)}
            className={cn(
              'smemo-spring-press rounded-full py-1.5 text-xs font-semibold transition-colors',
              mode === m
                ? 'bg-[#111111] text-[#FEC502] dark:bg-[#FEC502] dark:text-[#111111]'
                : 'text-[var(--smemo-text-muted)] hover:text-[var(--smemo-text)]'
            )}
          >
            {TIMER_MODES[m].label}
          </button>
        ))}
      </div>

      {/* Barra urgenza orizzontale */}
      <div
        className="mt-3 h-2 w-full overflow-hidden rounded-full border border-[#111111]/15 bg-[var(--smemo-bg)] dark:border-white/15"
        aria-label="Avanzamento timer"
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${Math.max(4, Math.round(remainingRatio * 100))}%`,
            backgroundColor: dynamicColor,
          }}
        />
      </div>

      {/* Ring Timer */}
      <div className="relative my-5 flex flex-col items-center">
        <SparkleBurst
          triggerKey={celebrateKey}
          label="Pausa meritata!"
          accentColor="#FEC502"
        />
        <div className="relative flex h-36 w-36 items-center justify-center">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 132 132">
            <circle
              cx="66"
              cy="66"
              r={radius}
              fill="none"
              stroke="var(--smemo-border)"
              strokeWidth="10"
            />
            <circle
              cx="66"
              cy="66"
              r={radius}
              fill="none"
              stroke={dynamicColor}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="font-display text-3xl tracking-tight tabular-nums">
              {formattedTime}
            </span>
            <span className="text-[11px] font-semibold uppercase text-[var(--smemo-text-muted)]">
              {running ? 'In corso' : 'Pronto'}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={toggleRunning}
            className={cn(
              'smemo-pop-btn inline-flex items-center gap-2 bg-[#FEC502] px-5 py-2.5 text-xs font-bold uppercase text-[#111111]',
              running && 'smemo-conic-spin'
            )}
            style={running ? ({ '--smemo-spin-fill': '#FEC502' } as React.CSSProperties) : undefined}
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? 'Pausa' : 'Inizia'}
          </button>
          <button
            type="button"
            onClick={reset}
            className="smemo-spring-press rounded-full border border-[var(--smemo-border)] p-2.5 text-[var(--smemo-text-muted)] transition hover:border-[var(--smemo-ink)] hover:text-[var(--smemo-text)]"
            title="Reset timer"
            aria-label="Reset timer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
