/** Tiny synthesized sounds for the unwrap ceremony — paper rustle, trinket rattle,
 * reveal chime. No audio assets; the AudioContext is created lazily inside a user
 * gesture. Everything is quiet, short, and fails silently. */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function ensure(): AudioContext | null {
  if (ctx) return ctx;
  try {
    type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };
    const Ctor = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.1;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

/** Short burst of filtered noise — paper being handled. */
export function rustle(durMs = 220): void {
  const c = ensure();
  if (!c || !master) return;
  const frames = Math.floor((c.sampleRate * durMs) / 1000);
  const buffer = c.createBuffer(1, frames, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) {
    const env = Math.sin((i / frames) * Math.PI);
    data[i] = (Math.random() * 2 - 1) * env * 0.6;
  }
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 2600;
  filter.Q.value = 0.8;
  src.connect(filter).connect(master);
  src.start();
}

/** Two tiny wooden ticks — something small shifting inside a box. */
export function rattle(): void {
  const c = ensure();
  if (!c || !master) return;
  for (const delay of [0, 90]) {
    const t0 = c.currentTime + delay / 1000;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1750 + Math.random() * 500, t0);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(0.5, t0 + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.045);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + 0.06);
  }
}

/** Soft two-note reveal chime under the confetti. */
export function chime(): void {
  const c = ensure();
  if (!c || !master) return;
  for (const [freq, delay] of [
    [523, 0],
    [784, 110],
  ] as const) {
    const t0 = c.currentTime + delay / 1000;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(0.7, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.5);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + 0.55);
  }
}
