import React, { useEffect, useState } from 'react';
import { Coffee, Flame, Pause, Play, RotateCcw } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { getSetting, setSetting } from '@/core/db/database';
import { playSmemoSound } from '@/core/platform/smemoSounds';
import {
  ScallopedBadge,
  SparkleBurst,
  StopwatchSticker,
} from '@/shared/components/brand/SmemoStickers';

type TimerMode = 'focus' | 'short' | 'long';

const MODES: Record<TimerMode, { label: string; seconds: number; color: string }> = {
  focus: { label: 'Studio 25m', seconds: 25 * 60, color: '#23B5D7' },
  short: { label: 'Pausa 5m', seconds: 5 * 60, color: '#FEC502' },
  long: { label: 'Relax 15m', seconds: 15 * 60, color: '#E75792' },
};

export const PomodoroWidget: React.FC = () => {
  const [mode, setMode] = useState<TimerMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState(MODES.focus.seconds);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [celebrateKey, setCelebrateKey] = useState(0);

  useEffect(() => {
    getSetting('pomodoroCompleted', '0').then((v) => setCompleted(Number(v) || 0));
  }, []);

  useEffect(() => {
    if (!running) return;
    const endAt = Date.now() + secondsLeft * 1000;
    const id = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        setRunning(false);
        playSmemoSound('chime');
        setCelebrateKey((k) => k + 1);
        if (mode === 'focus') {
          setCompleted((c) => {
            const next = c + 1;
            setSetting('pomodoroCompleted', String(next));
            return next;
          });
        }
      }
    }, 500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode]);

  const switchMode = (next: TimerMode) => {
    playSmemoSound('pop');
    setRunning(false);
    setMode(next);
    setSecondsLeft(MODES[next].seconds);
  };

  const handleToggleRunning = () => {
    playSmemoSound('pop');
    setRunning((r) => !r);
  };

  const handleReset = () => {
    playSmemoSound('pop');
    setRunning(false);
    setSecondsLeft(MODES[mode].seconds);
  };

  const total = MODES[mode].seconds;
  const progress = 1 - secondsLeft / total;
  const remainingRatio = secondsLeft / total;
  const urgency: 'calm' | 'warn' | 'urgent' =
    remainingRatio <= 0.15 ? 'urgent' : remainingRatio <= 0.4 ? 'warn' : 'calm';
  const dynamicColor =
    urgency === 'urgent' ? '#E75792' : urgency === 'warn' ? '#FEC502' : MODES[mode].color;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div className="group/timer smemo-paper-card relative overflow-hidden bg-[var(--smemo-surface-elevated)] p-4 sm:p-6">
      <span
        className="absolute inset-x-0 top-0 h-1"
        style={{ backgroundColor: dynamicColor }}
      />
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-2.5">
          <StopwatchSticker
            running={running}
            progress={progress}
            urgency={urgency}
            className="h-12 w-12"
          />
          <div>
            <h3 className="flex items-center gap-1.5 font-display text-base uppercase leading-none">
              {mode === 'focus' ? (
                <Flame className="h-3.5 w-3.5 text-[#E75792]" />
              ) : (
                <Coffee className="h-3.5 w-3.5 text-[#FEC502]" />
              )}
              <span>Smemo Timer</span>
            </h3>
            <span className="text-[11px] text-[var(--smemo-text-muted)]">
              {running ? 'Concentrazione attiva' : 'Pronto al via'}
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
      <div className="mt-4 grid grid-cols-3 gap-1 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] p-1">
        {(Object.keys(MODES) as TimerMode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchMode(m)}
            className={cn(
              'smemo-spring-press rounded py-1.5 text-xs font-semibold transition-colors',
              mode === m
                ? 'bg-[#111111] text-[#FEC502] dark:bg-[#FEC502] dark:text-[#111111]'
                : 'text-[var(--smemo-text-muted)] hover:text-[var(--smemo-text)]'
            )}
          >
            {MODES[m].label}
          </button>
        ))}
      </div>

      {/* Barra urgenza orizzontale stile cronometro Quizzone */}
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
            <span className="font-display text-3xl tracking-tight">
              {mins}:{secs}
            </span>
            <span className="text-[11px] font-semibold uppercase text-[var(--smemo-text-muted)]">
              {running ? 'In corso' : 'Pronto'}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleRunning}
            className={cn(
              'smemo-pop-btn inline-flex items-center gap-2 bg-[#FEC502] px-5 py-2 text-xs font-bold uppercase text-[#111111]',
              running && 'smemo-conic-spin'
            )}
            style={running ? ({ '--smemo-spin-fill': '#FEC502' } as React.CSSProperties) : undefined}
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? 'Pausa' : 'Inizia'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="smemo-spring-press rounded-md border border-[var(--smemo-border)] p-2 text-[var(--smemo-text-muted)] transition hover:border-[var(--smemo-ink)] hover:text-[var(--smemo-text)]"
            title="Reset timer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
