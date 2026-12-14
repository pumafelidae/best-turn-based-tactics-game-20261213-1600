// audio.js — tiny synthesized sound effects, no audio files, no network.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain = 0.05, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const amp = ac.createGain();
  amp.gain.value = gain;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.05); },
  move() { tone(220, 0.12, 'sine', 0.04, 330); noiseBurst(0.08, 0.02); },
  sword() { noiseBurst(0.14, 0.07); tone(880, 0.1, 'sawtooth', 0.03, 240); },
  bow() { tone(520, 0.14, 'triangle', 0.05, 980); },
  magic() { tone(392, 0.3, 'sine', 0.06, 784); tone(587, 0.3, 'sine', 0.04, 1175, 0.05); },
  heal() { tone(523, 0.22, 'sine', 0.05); tone(659, 0.22, 'sine', 0.05, null, 0.09); tone(784, 0.3, 'sine', 0.05, null, 0.18); },
  hit() { noiseBurst(0.16, 0.09); tone(140, 0.16, 'square', 0.05, 70); },
  miss() { tone(900, 0.12, 'sine', 0.03, 500); },
  crit() { noiseBurst(0.2, 0.1); tone(1175, 0.18, 'triangle', 0.07, 587); },
  death() { tone(330, 0.4, 'triangle', 0.06, 82); },
  turn() { tone(440, 0.1, 'triangle', 0.04); tone(554, 0.12, 'triangle', 0.04, null, 0.08); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.06, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.06, null, i * 0.16)); },
};
