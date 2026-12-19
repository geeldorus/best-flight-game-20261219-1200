// Synthesised sound: twin-prop hum, ring chime, radio squelch, cinder patter.
// No audio files — everything is oscillators and filtered noise, made on first input.

let ctx = null;
let engineNodes = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

export function setMuted(m) { muted = m; if (engineNodes) engineNodes.gain.gain.value = m ? 0 : 0.05; }
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + dur + 0.02);
}

export function startEngine() {
  if (!ensureAudio() || engineNodes) return;
  const gain = ctx.createGain(); gain.gain.value = muted ? 0 : 0.05;
  const oscA = ctx.createOscillator(); oscA.type = 'sawtooth'; oscA.frequency.value = 62;
  const oscB = ctx.createOscillator(); oscB.type = 'square'; oscB.frequency.value = 93;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 11;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 90;
  lfo.connect(lfoGain).connect(filter.frequency);
  oscA.connect(filter); oscB.connect(filter); filter.connect(gain).connect(ctx.destination);
  oscA.start(); oscB.start(); lfo.start();
  engineNodes = { gain, oscA, oscB, filter };
}

export function updateEngine(throttle, speedKt, hurt) {
  if (!engineNodes || !ctx) return;
  const base = 48 + throttle * 58 + speedKt * 0.05;
  engineNodes.oscA.frequency.setTargetAtTime(base, ctx.currentTime, 0.08);
  engineNodes.oscB.frequency.setTargetAtTime(base * 1.5 + (hurt ? 7 : 0), ctx.currentTime, 0.08);
  engineNodes.filter.frequency.setTargetAtTime(300 + throttle * 700, ctx.currentTime, 0.1);
}

export function stopEngine() {
  if (!engineNodes) return;
  try { engineNodes.oscA.stop(); engineNodes.oscB.stop(); } catch (e) { /* already stopped */ }
  engineNodes = null;
}

export const sfx = {
  ring() { tone(880, 0.22, 'sine', 0.16); setTimeout(() => tone(1318, 0.3, 'sine', 0.14), 90); },
  stage() { tone(660, 0.18, 'triangle', 0.15); setTimeout(() => tone(990, 0.26, 'triangle', 0.15), 110); },
  squelch() { tone(1900, 0.05, 'square', 0.03); setTimeout(() => tone(1500, 0.05, 'square', 0.025), 70); },
  alarm() { tone(520, 0.16, 'square', 0.07, 380); },
  cinder() { tone(2400 + Math.random() * 1600, 0.04, 'square', 0.02); },
  thud() { tone(90, 0.35, 'sine', 0.3, 42); },
  crash() { tone(140, 0.9, 'sawtooth', 0.28, 30); },
  click() { tone(1200, 0.05, 'sine', 0.08); },
  buy() { tone(784, 0.12, 'triangle', 0.14); setTimeout(() => tone(1175, 0.2, 'triangle', 0.14), 80); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.16), i * 140)); },
  stall() { tone(440, 0.12, 'square', 0.05); },
};
