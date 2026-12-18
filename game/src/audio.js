// audio.js — every sound is synthesized with WebAudio: no audio files, no
// network. A soft pluck for planting, a chime arpeggio for blooms, a low
// thud for damage, and a little fanfare when the greenhouse is yours.

let ctx = null;
let enabled = true;

export function setSoundEnabled(on) { enabled = on; }
export function soundEnabled() { return enabled; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, length, type, volume) {
  const ac = ensureContext();
  if (!ac || !enabled) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const t0 = ac.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + length + 0.05);
}

export function playPlant() { tone(392, 0, 0.18, 'triangle', 0.16); tone(587, 0.07, 0.2, 'triangle', 0.12); }
export function playSelect() { tone(740, 0, 0.08, 'sine', 0.07); }
export function playGrow() { tone(523, 0, 0.16, 'sine', 0.1); tone(784, 0.09, 0.18, 'sine', 0.09); }
export function playBloom() { [659, 784, 988, 1319].forEach((f, i) => tone(f, i * 0.09, 0.34, 'sine', 0.14)); }
export function playHurt() { tone(160, 0, 0.3, 'sawtooth', 0.08); tone(110, 0.05, 0.34, 'triangle', 0.12); }
export function playCombo() { [880, 1109, 1319].forEach((f, i) => tone(f, i * 0.07, 0.26, 'triangle', 0.13)); }
export function playCounter() { tone(988, 0, 0.2, 'triangle', 0.12); tone(659, 0.1, 0.24, 'triangle', 0.1); }
export function playWin() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.13, 0.5, 'triangle', 0.15)); }
export function playLoss() { [440, 392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.5, 'triangle', 0.13)); }
export function playDeal() { tone(500 + Math.random() * 200, 0, 0.07, 'sine', 0.05); }
