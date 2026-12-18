import React, { useEffect, useState } from 'react';
import { Coffee, Flame, Pause, Play, RotateCcw } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { getSetting, setSetting } from '@/core/db/database';

type TimerMode = 'focus' | 'short' | 'long';

const MODES: Record<TimerMode, { label: string; seconds: number; color: string }> = {
  focus: { label: 'Studio 25m', seconds: 25 * 60, color: '#23B5D7' },
  short: { label: 'Pausa 5m', seconds: 5 * 60, color: '#FEC502' },
  long: { label: 'Relax 15m', seconds: 15 * 60, color: '#E75792' },
};

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // AudioContext non disponibile
  }
}

export const PomodoroWidget: React.FC = () => {
  const [mode, setMode] = useState<TimerMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState(MODES.focus.seconds);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(0);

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
        playChime();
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
    setRunning(false);
    setMode(next);
    setSecondsLeft(MODES[next].seconds);
  };

  const total = MODES[mode].seconds;
  const progress = 1 - secondsLeft / total;
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div className="smemo-paper-card bg-[var(--smemo-surface-elevated)] p-4 sm:p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {mode === 'focus' ? (
            <Flame className="h-4 w-4 text-[#E75792]" />
          ) : (
            <Coffee className="h-4 w-4 text-[#FEC502]" />
          )}
          <h3 className="font-display text-base uppercase">Smemo Timer</h3>
        </div>
        <span className="rounded-md bg-[#FEC502]/30 px-2 py-0.5 text-[11px] font-semibold text-[var(--smemo-text)]">
          {completed} sessioni
        </span>
      </div>

      {/* Mode tabs */}
      <div className="mt-4 grid grid-cols-3 gap-1 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] p-1">
        {(Object.keys(MODES) as TimerMode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchMode(m)}
            className={cn(
              'rounded py-1.5 text-xs font-semibold transition',
              mode === m
                ? 'bg-[#111111] text-[#FEC502]'
                : 'text-[var(--smemo-text-muted)] hover:text-[var(--smemo-text)]'
            )}
          >
            {MODES[m].label}
          </button>
        ))}
      </div>

      {/* Ring Timer */}
      <div className="my-5 flex flex-col items-center">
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
              stroke={MODES[mode].color}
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
            onClick={() => setRunning((r) => !r)}
            className="smemo-pop-btn inline-flex items-center gap-2 bg-[#FEC502] px-5 py-2 text-xs font-bold uppercase text-[#111111]"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? 'Pausa' : 'Inizia'}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(MODES[mode].seconds);
            }}
            className="rounded-md border border-[var(--smemo-border)] p-2 text-[var(--smemo-text-muted)] transition hover:border-[var(--smemo-ink)] hover:text-[var(--smemo-text)]"
            title="Reset timer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
