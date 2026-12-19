import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  __resetSmemoAudioForTests,
  isSmemoSoundEnabled,
  playSmemoSound,
  setSmemoSoundEnabledCache,
  type SmemoSoundType,
} from './smemoSounds';

function createMockAudioContext() {
  const start = vi.fn();
  const stop = vi.fn();
  const connect = vi.fn();
  const setValueAtTime = vi.fn();
  const exponentialRampToValueAtTime = vi.fn();
  const resume = vi.fn().mockResolvedValue(undefined);

  const oscillator = {
    type: 'sine',
    frequency: { setValueAtTime, exponentialRampToValueAtTime },
    connect,
    start,
    stop,
  };

  const gain = {
    gain: { setValueAtTime, exponentialRampToValueAtTime },
    connect,
  };

  const ctor = vi.fn(function MockAudioContext(this: Record<string, unknown>) {
    this.currentTime = 0;
    this.state = 'running';
    this.destination = {};
    this.createOscillator = vi.fn(() => oscillator);
    this.createGain = vi.fn(() => gain);
    this.resume = resume;
  });

  return { ctor, start, stop, connect };
}

describe('smemoSounds', () => {
  beforeEach(() => {
    __resetSmemoAudioForTests();
    vi.stubGlobal('window', {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('starts disabled and does not instantiate AudioContext when muted', () => {
    const mock = createMockAudioContext();
    vi.stubGlobal('window', { AudioContext: mock.ctor });

    expect(isSmemoSoundEnabled()).toBe(false);
    expect(playSmemoSound('pop')).toBe(false);
    expect(mock.ctor).not.toHaveBeenCalled();
  });

  it('synthesizes all 5 sound types when enabled', () => {
    const mock = createMockAudioContext();
    vi.stubGlobal('window', { AudioContext: mock.ctor });

    setSmemoSoundEnabledCache(true);
    expect(isSmemoSoundEnabled()).toBe(true);

    const sounds: SmemoSoundType[] = ['pop', 'check', 'success', 'oops', 'chime'];
    for (const sound of sounds) {
      expect(playSmemoSound(sound)).toBe(true);
    }

    expect(mock.ctor).toHaveBeenCalledTimes(1);
    // pop(1) + check(1) + success(2) + oops(1) + chime(3) = 8 tones
    expect(mock.start).toHaveBeenCalledTimes(8);
    expect(mock.stop).toHaveBeenCalledTimes(8);
  });

  it('returns false gracefully when AudioContext is unavailable', () => {
    vi.stubGlobal('window', {});
    setSmemoSoundEnabledCache(true);

    expect(() => playSmemoSound('chime')).not.toThrow();
    expect(playSmemoSound('chime')).toBe(false);
  });
});
