// Teclado: flechas mover · Shift correr · Espacio patear/barrida · S pase/presión/pedir pase · D regate · C cámara.
// Además de "mantenido", cuenta pulsaciones (shN/paN/drN) para que un toque corto nunca se pierda en la red.
const keys = {};
const st = { shN: 0, paN: 0, drN: 0 };
let onKey = null;
export function setKeyHandler(fn) { onKey = fn; }
const GAME_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyS', 'KeyD'];
if (typeof window !== 'undefined') {
addEventListener('keydown', (e) => {
  const tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (GAME_KEYS.includes(e.code)) e.preventDefault();
  if (!e.repeat) {
    if (e.code === 'Space' && !keys.Space) st.shN++;
    if (e.code === 'KeyS' && !keys.KeyS) st.paN++;
    if (e.code === 'KeyD' && !keys.KeyD) st.drN++;
  }
  keys[e.code] = true;
  if (!e.repeat && onKey) onKey(e.code, e);
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
}

export function readInput() {
  let x = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
  let z = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
  const n = Math.hypot(x, z); if (n > 1) { x /= n; z /= n; }
  return {
    x, z, sp: keys.ShiftLeft || keys.ShiftRight ? 1 : 0,
    sh: keys.Space ? 1 : 0, pa: keys.KeyS ? 1 : 0, dr: keys.KeyD ? 1 : 0,
    shN: st.shN, paN: st.paN, drN: st.drN,
  };
}
// Copia segura de una entrada que llega por la red (el anfitrión no confía en nada).
export function cleanInput(d, prev) {
  const num = (v) => (Number.isFinite(+v) ? +v : 0);
  let x = Math.max(-1, Math.min(1, num(d.x))), z = Math.max(-1, Math.min(1, num(d.z)));
  const n = Math.hypot(x, z); if (n > 1) { x /= n; z /= n; }
  const cnt = (v, p) => { v = Math.floor(num(v)); return v >= p && v - p < 1000 ? v : p; };
  return { x, z, sp: d.sp ? 1 : 0, sh: d.sh ? 1 : 0, pa: d.pa ? 1 : 0, dr: d.dr ? 1 : 0, shN: cnt(d.shN, prev.shN || 0), paN: cnt(d.paN, prev.paN || 0), drN: cnt(d.drN, prev.drN || 0) };
}
