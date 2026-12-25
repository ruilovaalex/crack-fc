// Sonido del juego: efectos reales (carpeta sounds/, ver CREDITOS en COMO-JUGAR.md) con respaldo sintetizado.
// Si un archivo no carga, se usa el sonido sintetizado de antes: el juego nunca se queda mudo.
let AC = null, master = null, crowdG = null, ambSrc = null, noiseSrc = null, vol = 1;
const BUF = {}; let loading = false;
const FILES = ['amb', 'gol', 'copa', 'uy', 'tiro1', 'tiro2', 'pase1', 'pase2', 'palo', 'barrida', 'bote', 'caida', 'quite', 'click', 'ok', 'papel'];
const AMB_BASE = 0.3; let mood = 1;

function loadAll() {
  if (loading || !AC) return; loading = true;
  for (const n of FILES) {
    fetch(new URL('../sounds/' + n + '.mp3', import.meta.url))
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then((ab) => AC.decodeAudioData(ab))
      .then((b) => { BUF[n] = b; if (n === 'amb') startAmb(); })
      .catch(() => { BAD.add(n); /* se queda el sintetizado */ });
  }
}
// ambiente del estadio en bucle (reemplaza el ruido sintetizado cuando carga)
function startAmb() {
  try {
    if (ambSrc || !BUF.amb) return;
    ambSrc = AC.createBufferSource(); ambSrc.buffer = BUF.amb; ambSrc.loop = true; ambSrc.connect(crowdG); ambSrc.start();
    if (noiseSrc) { try { noiseSrc.stop(); } catch { /* */ } noiseSrc = null; }
    crowdG.gain.setValueAtTime(AMB_BASE * vol, AC.currentTime);
  } catch { /* */ }
}
export const audioReady = () => !AC || FILES.every((n) => BUF[n] || BAD.has(n)); const BAD = new Set();
export function audioInit() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      master = AC.createGain(); master.gain.value = 0.9 * VOLS.g; voiceG = AC.createGain(); voiceG.gain.value = 1.15 * VOLS.v * VOLS.g; voiceG.connect(AC.destination);
      const comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      master.connect(comp).connect(AC.destination);
      crowdG = AC.createGain(); crowdG.gain.value = 0.04; duckG = AC.createGain(); duckG.connect(master); crowdG.connect(duckG);
      const buf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noiseSrc = AC.createBufferSource(); noiseSrc.buffer = buf; noiseSrc.loop = true;
      const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.4;
      noiseSrc.connect(f).connect(crowdG); noiseSrc.start();
      loadAll();
    } catch { AC = null; }
  }
  if (AC && AC.state === 'suspended') AC.resume().catch(() => {});
}
// volúmenes de esta PC: g general, m música, v narrador (0 a 1). El narrador también baja con el general.
let voiceG = null; const VOLS = { g: 1, m: 1, v: 1 };
try { const s = JSON.parse(localStorage.getItem('crackfc.vol') || '{}'); for (const k in VOLS) if (Number.isFinite(s[k])) VOLS[k] = Math.max(0, Math.min(1, s[k])); } catch { /* */ }
export const getVol = (k) => VOLS[k];
export const voiceOut = () => voiceG;
let duckG = null; export function duck(sec) { if (!duckG) return; const g = duckG.gain, t = AC.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.5, t, 0.08); g.setTargetAtTime(1, t + sec, 0.35); } // el público baja mientras habla el narrador
export function setVol(k, x) {
  if (!(k in VOLS)) return; VOLS[k] = Math.max(0, Math.min(1, +x || 0)); try { localStorage.setItem('crackfc.vol', JSON.stringify(VOLS)); } catch { /* */ }
  if (!AC) return; const t = AC.currentTime; master.gain.setTargetAtTime(0.9 * VOLS.g, t, 0.03); voiceG.gain.setTargetAtTime(1.15 * VOLS.v * VOLS.g, t, 0.03);
}
// efecto real: devuelve true si sonó (si no, el que llama usa el sintetizado)
export function sfx(name, v = 1, rate = 1) {
  if (!AC || vol <= 0) return false;
  const b = BUF[name]; if (!b) return false;
  try {
    const s = AC.createBufferSource(), g = AC.createGain();
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = Math.min(2, v) * vol;
    s.connect(g).connect(master); s.start();
    return true;
  } catch { return false; }
}
export function hasSfx(name) { return !!BUF[name]; }
// lluvia: un susurro de ruido agudo de fondo
let rainG = null;
export function rainSound(on) {
  if (!AC) return;
  try {
    if (!rainG) {
      const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = AC.createBufferSource(), f = AC.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'highpass'; f.frequency.value = 1400;
      rainG = AC.createGain(); rainG.gain.value = 0.0001; s.connect(f).connect(rainG).connect(master); s.start();
    }
    const t = AC.currentTime; rainG.gain.cancelScheduledValues(t); rainG.gain.setValueAtTime(Math.max(0.0001, rainG.gain.value), t); rainG.gain.exponentialRampToValueAtTime(on ? 0.05 * vol : 0.0001, t + 1);
  } catch { /* */ }
}
// la hinchada canta más fuerte si vamos ganando (1 normal, >1 ganando, <1 perdiendo)
export function crowdMood(x) { if (!crowdG || !ambSrc || Math.abs(x - mood) < 0.01) return; mood = x; crowd(0, 2); }
export function audioCtx() { return AC ? { AC, master } : null; }
export function tone(f1, f2, dur, type, v) {
  if (!AC || vol <= 0) return;
  try {
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = type || 'square'; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime((v || 0.15) * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur);
  } catch { /* sin audio, sin drama */ }
}
// soplido corto (la red que se estira)
let ruido = null;
export function soplo(f, dur, v) {
  if (!AC || vol <= 0) return;
  try {
    if (!ruido) { ruido = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const o = AC.createBufferSource(), q = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime; o.buffer = ruido; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 0.8;
    g.gain.setValueAtTime(v * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(q).connect(g).connect(master); o.start(t); o.stop(t + dur);
  } catch { /* sin audio, sin drama */ }
}
// el público sube un rato y vuelve a su nivel
export function crowd(v, dur) {
  if (!crowdG) return;
  const base = (ambSrc ? AMB_BASE * mood : 0.04) * vol, peak = ambSrc ? Math.max(base, (AMB_BASE * mood + v * 1.6) * vol) : v * vol;
  const t = AC.currentTime; crowdG.gain.cancelScheduledValues(t); crowdG.gain.setValueAtTime(crowdG.gain.value, t);
  crowdG.gain.linearRampToValueAtTime(peak, t + 0.25); crowdG.gain.linearRampToValueAtTime(base, t + Math.max(0.5, dur));
}
// silbato de árbitro: tono agudo con el trino de la bolita (modulación rápida) y un poco de soplido
function blast(t, dur, v) {
  const o = AC.createOscillator(), g = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain();
  o.type = 'sine'; o.frequency.value = 2850;
  lfo.frequency.value = 32; lg.gain.value = 140; lfo.connect(lg).connect(o.frequency);
  const am = AC.createGain(); am.gain.value = 0.55; const lfo2 = AC.createOscillator(), lg2 = AC.createGain(); lfo2.frequency.value = 32; lg2.gain.value = 0.45; lfo2.connect(lg2).connect(am.gain);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * vol, t + 0.02); g.gain.setValueAtTime(v * vol, t + dur - 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(am).connect(g).connect(master);
  // soplido
  const nb = AC.createBuffer(1, Math.ceil(AC.sampleRate * dur), AC.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const ns = AC.createBufferSource(), nf = AC.createBiquadFilter(), ng = AC.createGain(); ns.buffer = nb; nf.type = 'bandpass'; nf.frequency.value = 3000; nf.Q.value = 2;
  ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(v * 0.18 * vol, t + 0.02); ng.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  ns.connect(nf).connect(ng).connect(master);
  for (const x of [o, lfo, lfo2, ns]) { x.start(t); x.stop(t + dur + 0.02); }
}
export function whistle(long, times = 1) {
  if (!AC || vol <= 0) return;
  try { const t = AC.currentTime; for (let i = 0; i < times; i++) blast(t + i * (long ? 0.55 : 0.32), long && i === times - 1 ? 0.9 : long ? 0.4 : 0.22, 0.13); } catch { /* */ }
}
