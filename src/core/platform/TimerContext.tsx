import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { getSetting, setSetting } from '@/core/db/database';
import { playSmemoSound } from '@/core/platform/smemoSounds';

export type TimerMode = 'focus' | 'short' | 'long';

export const TIMER_MODES: Record<TimerMode, { label: string; seconds: number; color: string }> = {
  focus: { label: 'Studio 25m', seconds: 25 * 60, color: '#23B5D7' },
  short: { label: 'Pausa 5m', seconds: 5 * 60, color: '#FEC502' },
  long: { label: 'Relax 15m', seconds: 15 * 60, color: '#E75792' },
};

interface TimerContextValue {
  mode: TimerMode;
  secondsLeft: number;
  running: boolean;
  completed: number;
  celebrateKey: number;
  totalSeconds: number;
  progress: number;
  remainingRatio: number;
  urgency: 'calm' | 'warn' | 'urgent';
  dynamicColor: string;
  formattedTime: string;
  /** True quando il timer è in esecuzione o in pausa con tempo residuo */
  isActive: boolean;
  switchMode: (next: TimerMode) => void;
  toggleRunning: () => void;
  reset: () => void;
}

const TimerContext = createContext<TimerContextValue | null>(null);

export const TimerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<TimerMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState(TIMER_MODES.focus.seconds);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [celebrateKey, setCelebrateKey] = useState(0);
  const endAtRef = useRef<number | null>(null);

  useEffect(() => {
    getSetting('pomodoroCompleted', '0').then((v) => setCompleted(Number(v) || 0));
  }, []);

  useEffect(() => {
    if (!running) {
      endAtRef.current = null;
      return;
    }

    if (!endAtRef.current) {
      endAtRef.current = Date.now() + secondsLeft * 1000;
    }

    const tick = () => {
      if (!endAtRef.current) return;
      const remaining = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        setRunning(false);
        endAtRef.current = null;
        playSmemoSound('chime');
        setCelebrateKey((k) => k + 1);
        if (mode === 'focus') {
          setCompleted((c) => {
            const next = c + 1;
            void setSetting('pomodoroCompleted', String(next));
            return next;
          });
        }
      }
    };

    tick();
    const id = window.setInterval(tick, 400);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode]);

  const switchMode = useCallback((next: TimerMode) => {
    playSmemoSound('pop');
    endAtRef.current = null;
    setRunning(false);
    setMode(next);
    setSecondsLeft(TIMER_MODES[next].seconds);
  }, []);

  const toggleRunning = useCallback(() => {
    playSmemoSound('pop');
    setRunning((prev) => {
      if (!prev && secondsLeft <= 0) {
        setSecondsLeft(TIMER_MODES[mode].seconds);
        endAtRef.current = Date.now() + TIMER_MODES[mode].seconds * 1000;
      } else if (!prev) {
        endAtRef.current = Date.now() + secondsLeft * 1000;
      } else {
        endAtRef.current = null;
      }
      return !prev;
    });
  }, [mode, secondsLeft]);

  const reset = useCallback(() => {
    playSmemoSound('pop');
    endAtRef.current = null;
    setRunning(false);
    setSecondsLeft(TIMER_MODES[mode].seconds);
  }, [mode]);

  const totalSeconds = TIMER_MODES[mode].seconds;
  const progress = 1 - secondsLeft / totalSeconds;
  const remainingRatio = secondsLeft / totalSeconds;
  const urgency: 'calm' | 'warn' | 'urgent' =
    remainingRatio <= 0.15 ? 'urgent' : remainingRatio <= 0.4 ? 'warn' : 'calm';
  const dynamicColor =
    urgency === 'urgent' ? '#E75792' : urgency === 'warn' ? '#FEC502' : TIMER_MODES[mode].color;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const formattedTime = `${mins}:${secs}`;
  const isActive = running || (secondsLeft > 0 && secondsLeft < totalSeconds);

  return (
    <TimerContext.Provider
      value={{
        mode,
        secondsLeft,
        running,
        completed,
        celebrateKey,
        totalSeconds,
        progress,
        remainingRatio,
        urgency,
        dynamicColor,
        formattedTime,
        isActive,
        switchMode,
        toggleRunning,
        reset,
      }}
    >
      {children}
    </TimerContext.Provider>
  );
};

export function useSmemoTimer(): TimerContextValue {
  const ctx = useContext(TimerContext);
  if (!ctx) {
    throw new Error('useSmemoTimer deve essere usato dentro <TimerProvider>.');
  }
  return ctx;
}
