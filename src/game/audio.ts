/**
 * Singleton Web Audio synthesizer for quiz-show sound effects.
 * Guarantees a single lazily-created AudioContext across the browser session.
 */
class SoundEngine {
  private static instance: SoundEngine | null = null;
  private context: AudioContext | null = null;

  private constructor() {}

  static getInstance(): SoundEngine {
    if (!SoundEngine.instance) {
      SoundEngine.instance = new SoundEngine();
    }
    return SoundEngine.instance;
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!this.context) {
      this.context = new Ctor();
    }
    if (this.context.state === 'suspended') {
      this.context.resume().catch(() => {});
    }
    return this.context;
  }

  playTone(
    frequency: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.08,
    delay = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }
}

export const soundEngine = SoundEngine.getInstance();

export function playLockInSound(muted: boolean): void {
  if (muted) return;
  soundEngine.playTone(220, 0.14, 'triangle', 0.07);
  soundEngine.playTone(330, 0.22, 'sine', 0.05, 0.06);
}

export function playCorrectSound(muted: boolean, milestone = false): void {
  if (muted) return;
  soundEngine.playTone(392.0, 0.18, 'triangle', 0.08, 0);
  soundEngine.playTone(493.88, 0.2, 'triangle', 0.08, 0.08);
  soundEngine.playTone(587.33, 0.34, 'triangle', 0.09, 0.16);
  if (milestone) {
    soundEngine.playTone(783.99, 0.48, 'sine', 0.08, 0.24);
  }
}

export function playWrongSound(muted: boolean): void {
  if (muted) return;
  soundEngine.playTone(196.0, 0.22, 'sawtooth', 0.04, 0);
  soundEngine.playTone(146.83, 0.36, 'triangle', 0.06, 0.12);
}

export function playLifelineSound(muted: boolean): void {
  if (muted) return;
  soundEngine.playTone(523.25, 0.12, 'sine', 0.06, 0);
  soundEngine.playTone(659.25, 0.16, 'sine', 0.05, 0.07);
}
