let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = 'triangle',
  gainPeak = 0.08,
  delay = 0
): void {
  const ctx = getAudioContext();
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

export function playLockInSound(muted: boolean): void {
  if (muted) return;
  playTone(220, 0.14, 'triangle', 0.07);
  playTone(330, 0.22, 'sine', 0.05, 0.06);
}

export function playCorrectSound(muted: boolean, milestone = false): void {
  if (muted) return;
  playTone(392.0, 0.18, 'triangle', 0.08, 0);
  playTone(493.88, 0.2, 'triangle', 0.08, 0.08);
  playTone(587.33, 0.34, 'triangle', 0.09, 0.16);
  if (milestone) {
    playTone(783.99, 0.48, 'sine', 0.08, 0.24);
  }
}

export function playWrongSound(muted: boolean): void {
  if (muted) return;
  playTone(196.0, 0.22, 'sawtooth', 0.04, 0);
  playTone(146.83, 0.36, 'triangle', 0.06, 0.12);
}

export function playLifelineSound(muted: boolean): void {
  if (muted) return;
  playTone(523.25, 0.12, 'sine', 0.06, 0);
  playTone(659.25, 0.16, 'sine', 0.05, 0.07);
}
