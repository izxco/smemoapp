/**
 * Motore micro-audio tattile opzionale (Web Audio API, 0 KB di asset esterni).
 * 100% offline, silenziato di default finché l'utente non lo attiva dal pulsante in TopHeader.
 */

export type SmemoSoundType = 'pop' | 'check' | 'success' | 'oops' | 'chime';

type AudioContextConstructor = typeof AudioContext;

let soundEnabledCache = false;
let sharedAudioCtx: AudioContext | null = null;

export function isSmemoSoundEnabled(): boolean {
  return soundEnabledCache;
}

export function setSmemoSoundEnabledCache(enabled: boolean): void {
  soundEnabledCache = enabled;
}

export function __resetSmemoAudioForTests(): void {
  sharedAudioCtx = null;
  soundEnabledCache = false;
}

function resolveAudioContextCtor(): AudioContextConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: AudioContextConstructor;
    webkitAudioContext?: AudioContextConstructor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

function getAudioContext(): AudioContext | null {
  const Ctor = resolveAudioContextCtor();
  if (!Ctor) return null;
  try {
    if (!sharedAudioCtx) {
      sharedAudioCtx = new Ctor();
    }
    if (sharedAudioCtx.state === 'suspended' && typeof sharedAudioCtx.resume === 'function') {
      void sharedAudioCtx.resume().catch(() => {
        // Ignore resume rejection in restricted environments
      });
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function scheduleTone(
  ctx: AudioContext,
  options: {
    type: OscillatorType;
    startFreq: number;
    endFreq: number;
    startOffset: number;
    duration: number;
    volume: number;
  }
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const startAt = ctx.currentTime + options.startOffset;
  const endAt = startAt + options.duration;

  osc.type = options.type;
  osc.frequency.setValueAtTime(options.startFreq, startAt);
  osc.frequency.exponentialRampToValueAtTime(options.endFreq, endAt);

  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(options.volume, startAt + Math.min(0.012, options.duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(endAt);
}

export function playSmemoSound(type: SmemoSoundType): boolean {
  if (!soundEnabledCache) return false;
  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    switch (type) {
      case 'pop':
        scheduleTone(ctx, {
          type: 'sine',
          startFreq: 340,
          endFreq: 520,
          startOffset: 0,
          duration: 0.055,
          volume: 0.09,
        });
        break;
      case 'check':
        scheduleTone(ctx, {
          type: 'triangle',
          startFreq: 520,
          endFreq: 880,
          startOffset: 0,
          duration: 0.095,
          volume: 0.11,
        });
        break;
      case 'success':
        scheduleTone(ctx, {
          type: 'triangle',
          startFreq: 587.33,
          endFreq: 880,
          startOffset: 0,
          duration: 0.11,
          volume: 0.11,
        });
        scheduleTone(ctx, {
          type: 'sine',
          startFreq: 880,
          endFreq: 1174.66,
          startOffset: 0.09,
          duration: 0.15,
          volume: 0.1,
        });
        break;
      case 'oops':
        scheduleTone(ctx, {
          type: 'sine',
          startFreq: 320,
          endFreq: 200,
          startOffset: 0,
          duration: 0.19,
          volume: 0.09,
        });
        break;
      case 'chime':
        scheduleTone(ctx, {
          type: 'sine',
          startFreq: 587.33,
          endFreq: 587.33,
          startOffset: 0,
          duration: 0.16,
          volume: 0.11,
        });
        scheduleTone(ctx, {
          type: 'sine',
          startFreq: 739.99,
          endFreq: 739.99,
          startOffset: 0.12,
          duration: 0.16,
          volume: 0.11,
        });
        scheduleTone(ctx, {
          type: 'sine',
          startFreq: 880,
          endFreq: 880,
          startOffset: 0.24,
          duration: 0.22,
          volume: 0.12,
        });
        break;
    }
    return true;
  } catch {
    return false;
  }
}
