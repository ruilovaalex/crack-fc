// Música del menú: una cumbia alegre hecha por código (sin archivos). Suena en menús y sala; se apaga en el partido.
import { audioCtx, getVol } from './audio.js';

const BPM = 102, STEP = 60 / BPM / 4; // semicorcheas
// La menor · Re menor · Sol · Do  /  La menor · Fa · Mi · La menor
const PROG = [[57, 60, 64], [62, 65, 69], [55, 59, 62], [60, 64, 67], [57, 60, 64], [53, 57, 60], [52, 56, 59], [57, 60, 64]];
const BASS = [45, 50, 43, 48, 45, 41, 40, 45];
// melodía (nota MIDI o 0 = silencio), 16 pasos por compás, 8 compases
const MEL = [
  [76, 0, 0, 74, 0, 0, 72, 0, 74, 0, 76, 0, 0, 0, 0, 0], [77, 0, 0, 76, 0, 0, 74, 0, 72, 0, 74, 0, 0, 0, 0, 0],
  [74, 0, 0, 72, 0, 0, 71, 0, 72, 0, 74, 0, 0, 0, 79, 0], [76, 0, 0, 0, 72, 0, 0, 0, 67, 0, 0, 0, 0, 0, 0, 0],
  [76, 0, 0, 74, 0, 0, 72, 0, 74, 0, 76, 0, 0, 0, 81, 0], [81, 0, 0, 79, 0, 0, 77, 0, 76, 0, 77, 0, 0, 0, 0, 0],
  [76, 0, 0, 74, 0, 0, 71, 0, 68, 0, 71, 0, 74, 0, 0, 0], [72, 0, 71, 0, 69, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
];
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);

let musG = null; export function musicVol() { if (musG) musG.gain.value = getVol('m'); }
let out = null, timer = null, step = 0, nextT = 0, on = false, noiseBuf = null;
function ctx() { const a = audioCtx(); return a && a.AC ? a : null; }

function env(g, t, a, d, v) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function osc(AC, type, f, t, dur, v, dest, filt) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f;
  let node = o; if (filt) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = filt; o.connect(fl); node = fl; }
  node.connect(g).connect(dest); env(g, t, 0.006, dur, v); o.start(t); o.stop(t + dur + 0.05); return o;
}
function noise(AC, t, dur, v, freq, dest) {
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = freq; s.connect(f).connect(g).connect(dest); env(g, t, 0.002, dur, v); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
function kick(AC, t) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); o.connect(g).connect(out); env(g, t, 0.003, 0.18, 0.55); o.start(t); o.stop(t + 0.25); }

function schedule(AC, s, t) {
  const bar = Math.floor(s / 16) % 8, i = s % 16;
  // güira: semicorcheas con acento
  noise(AC, t, i % 4 === 0 ? 0.05 : 0.025, i % 2 ? 0.05 : 0.09, 7000, out);
  // bombo en 1 y 3, caja (clap) en el "y" del 2 y del 4
  if (i === 0 || i === 8) kick(AC, t);
  if (i === 6 || i === 14) { noise(AC, t, 0.09, 0.16, 1500, out); osc(AC, 'triangle', 190, t, 0.05, 0.08, out); }
  // bajo cumbiero: tónica en 1, quinta en el "y" del 2, tónica en 3
  const b = BASS[bar];
  if (i === 0) osc(AC, 'triangle', hz(b), t, 0.28, 0.32, out, 600);
  if (i === 6) osc(AC, 'triangle', hz(b + 7), t, 0.2, 0.26, out, 600);
  if (i === 8) osc(AC, 'triangle', hz(b), t, 0.22, 0.3, out, 600);
  if (i === 12) osc(AC, 'triangle', hz(b + 12), t, 0.15, 0.2, out, 600);
  // guitarra rasgueada en los contratiempos
  if (i % 4 === 2) for (const n of PROG[bar]) osc(AC, 'sawtooth', hz(n), t + Math.random() * 0.01, 0.12, 0.035, out, 2200);
  // acordeón (melodía) con vibrato
  const m = MEL[bar][i];
  if (m) {
    let len = 1; while (i + len < 16 && !MEL[bar][i + len] && len < 6) len++;
    const dur = len * STEP * 0.95;
    for (const [type, det, v] of [['square', 0, 0.045], ['sawtooth', 6, 0.03]]) {
      const o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(), lfo = AC.createOscillator(), lg = AC.createGain();
      o.type = type; o.frequency.value = hz(m); o.detune.value = det; lfo.frequency.value = 5.5; lg.gain.value = 6; lfo.connect(lg).connect(o.detune);
      f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.8;
      o.connect(f).connect(g).connect(out);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.setValueAtTime(v, t + dur - 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.start(t); lfo.start(t); o.stop(t + dur + 0.02); lfo.stop(t + dur + 0.02);
    }
  }
}
function tick() {
  const a = ctx(); if (!a) return;
  try { while (nextT < a.AC.currentTime + 0.15) { schedule(a.AC, step, nextT); step = (step + 1) % 128; nextT += STEP; } } catch { /* */ }
}
// enciende o apaga con un fundido suave
export function musicOn(want) {
  const a = ctx(); if (!a) return;
  const { AC, master } = a;
  if (!out) {
    out = AC.createGain(); out.gain.value = 0.0001; const mv = musG = AC.createGain(); mv.gain.value = getVol('m'); out.connect(mv).connect(master);
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (want === on) return;
  on = want;
  const t = AC.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), t);
  if (want) {
    if (!timer) { step = 0; nextT = t + 0.05; timer = setInterval(tick, 25); tick(); }
    out.gain.exponentialRampToValueAtTime(0.5, t + 1.2);
  } else {
    out.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    setTimeout(() => { if (!on && timer) { clearInterval(timer); timer = null; } }, 1000);
  }
}
export function musicPlaying() { return on; }
