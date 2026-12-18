// audio.js — tiny WebAudio synth: card snaps, lantern chimes, win/lose motifs.
// No audio files, no network; everything is oscillators and filtered noise.

let context = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

// Lazily create the context inside a user gesture so browsers allow sound.
function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

// One soft sine/triangle note with a quick decay envelope.
function tone(freq, start, duration, type = 'sine', gain = 0.12) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ctx.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
  osc.connect(amp).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + duration + 0.02);
}

// Short filtered-noise swish for a card sliding across felt.
function swish(start = 0, duration = 0.14) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1600;
  const amp = ctx.createGain();
  amp.gain.value = 0.16;
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(ctx.currentTime + start);
}

export function playSelect() { tone(660, 0, 0.09, 'triangle', 0.07); }
export function playCardSound() { swish(); tone(392, 0.05, 0.16, 'triangle', 0.1); tone(587, 0.1, 0.18, 'sine', 0.08); }
export function playKeeperCard() { swish(0, 0.18); tone(262, 0.04, 0.2, 'triangle', 0.09); }
export function playDeal() { for (let i = 0; i < 5; i++) swish(i * 0.07, 0.1); }
export function playDamage() { tone(140, 0, 0.28, 'sawtooth', 0.1); tone(98, 0.05, 0.32, 'triangle', 0.12); }
export function playCombo() { [523, 659, 784].forEach((f, i) => tone(f, i * 0.08, 0.22, 'sine', 0.1)); }
export function playWin() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.4, 'triangle', 0.13)); }
export function playLose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.2, 0.45, 'sine', 0.12)); }
export function playClick() { tone(880, 0, 0.06, 'sine', 0.06); }
