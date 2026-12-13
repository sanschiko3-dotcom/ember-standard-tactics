// audio.js — one job: synthesized WebAudio sound. No audio files, starts on first gesture.
let ctx = null, muted = false;
export function unlockAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
export const toggleMute = () => { muted = !muted; return muted; };
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
function noise(dur, gain = 0.1, delay = 0, freq = 900) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.06),
  move: () => { noise(0.12, 0.05, 0, 500); tone(220, 0.1, 'triangle', 0.04, 60); },
  sword: () => { noise(0.14, 0.14, 0, 2400); tone(180, 0.12, 'sawtooth', 0.05, -90); },
  bow: () => { noise(0.1, 0.08, 0, 1600); tone(900, 0.16, 'sine', 0.05, -500); },
  magic: () => { tone(520, 0.3, 'sine', 0.09, 480); noise(0.3, 0.07, 0.05, 700); },
  heal: () => { tone(523, 0.22, 'sine', 0.08); tone(784, 0.3, 'sine', 0.08, 0, 0.12); },
  miss: () => noise(0.12, 0.06, 0, 3000),
  crit: () => { tone(140, 0.25, 'square', 0.1, -60); noise(0.2, 0.16, 0, 1200); },
  fallen: () => tone(320, 0.5, 'triangle', 0.1, -220),
  coin: () => { tone(1320, 0.09, 'square', 0.05); tone(1760, 0.14, 'square', 0.05, 0, 0.07); },
  horn: () => { tone(196, 0.5, 'sawtooth', 0.07); tone(294, 0.5, 'sawtooth', 0.06, 0, 0.05); },
  victory: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, 0, i * 0.14)),
  defeat: () => [330, 262, 196].forEach((f, i) => tone(f, 0.45, 'triangle', 0.1, 0, i * 0.2)),
  click: () => tone(880, 0.05, 'triangle', 0.04),
};
