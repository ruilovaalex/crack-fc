// Sonidos sintetizados (sin archivos): golpes, silbato, público.
let AC = null, crowdG = null, vol = 1;
export function audioInit() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      const buf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.4;
      crowdG = AC.createGain(); crowdG.gain.value = 0.04; src.connect(f).connect(crowdG).connect(AC.destination); src.start();
    } catch { AC = null; }
  }
  if (AC && AC.state === 'suspended') AC.resume().catch(() => {});
}
export function setVolume(v) { vol = v; }
export function tone(f1, f2, dur, type, v) {
  if (!AC || vol <= 0) return;
  try {
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = type || 'square'; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime((v || 0.15) * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur);
  } catch { /* sin audio, sin drama */ }
}
export function crowd(v, dur) {
  if (!crowdG) return;
  const t = AC.currentTime; crowdG.gain.cancelScheduledValues(t); crowdG.gain.setValueAtTime(crowdG.gain.value, t);
  crowdG.gain.linearRampToValueAtTime(v * vol, t + 0.2); crowdG.gain.linearRampToValueAtTime(0.04 * vol, t + dur);
}
export function whistle(long) { tone(2300, 2300, long ? 0.8 : 0.45, 'sine', 0.13); setTimeout(() => tone(2500, 2500, 0.3, 'sine', 0.1), 120); }
