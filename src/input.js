// Teclado configurable. Por defecto: flechas mover · Shift correr/presionar · Espacio tiro/despeje · S pase/barrida · D regate · C cámara · E encebollado.
// Cada PC guarda sus teclas en localStorage (crackfc.keys); no toca la carrera.
// Además de "mantenido", cuenta pulsaciones (shN/paN/drN) para que un toque corto nunca se pierda en la red.
export const ACTIONS = [
  ['up', 'Arriba'], ['down', 'Abajo'], ['left', 'Izquierda'], ['right', 'Derecha'],
  ['run', 'Correr / Presión'], ['shoot', 'Tiro / Despeje'], ['pass', 'Pase / Barrida'], ['drib', 'Regate'],
  ['ask', 'Pedir desmarque'],
  ['cam', 'Cambiar cámara'], ['food', 'Encebollado (medio tiempo)'],
];
export const DEFAULT_BINDS = {
  up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
  run: ['ShiftLeft', 'ShiftRight'], shoot: ['Space'], pass: ['KeyS'], drib: ['KeyD'], cam: ['KeyC'], food: ['KeyE'], ask: ['KeyQ'],
};
const RESERVED = ['Escape', 'Enter', 'KeyM', 'Tab', 'F5', 'F11', 'F12'];
const KSTORE = 'crackfc.keys';
let binds = loadBinds();
function loadBinds() {
  const b = JSON.parse(JSON.stringify(DEFAULT_BINDS));
  try {
    const o = JSON.parse((typeof localStorage !== 'undefined' && localStorage.getItem(KSTORE)) || 'null');
    if (o && typeof o === 'object') for (const [a] of ACTIONS) if (Array.isArray(o[a])) { const v = o[a].filter((c) => typeof c === 'string' && c.length < 30 && !RESERVED.includes(c)).slice(0, 2); if (v.length) b[a] = v; }
    for (const [a] of ACTIONS) if (a !== 'ask' && b[a].includes('KeyQ') && !(o && o.ask)) b.ask = []; // si ya usabas la Q, sigue siendo tuya
  } catch { /* teclas por defecto */ }
  return b;
}
export function getBinds() { return binds; }
export function isReserved(code) { return RESERVED.includes(code); }
// asigna una tecla a una acción; si otra acción la usaba, se la quita (devuelve esa acción para avisar)
export function bindKey(action, code, slot = 0) {
  if (!DEFAULT_BINDS[action] || RESERVED.includes(code)) return null;
  let stolen = null;
  for (const [a] of ACTIONS) {
    if (a === action || !binds[a].includes(code)) continue;
    binds[a] = binds[a].filter((c) => c !== code); stolen = a;
  }
  const cur = binds[action].slice(); cur[slot] = code; binds[action] = [...new Set(cur.filter(Boolean))].slice(0, 2);
  saveBinds(); return stolen;
}
export function clearSlot(action, slot) { if (binds[action] && binds[action].length > 1) { binds[action].splice(slot, 1); saveBinds(); } }
export function resetBinds() { binds = JSON.parse(JSON.stringify(DEFAULT_BINDS)); saveBinds(); }
export function missingActions() { return ACTIONS.filter(([a]) => !binds[a].length).map(([, l]) => l); }
function saveBinds() { try { localStorage.setItem(KSTORE, JSON.stringify(binds)); } catch { /* */ } }
export function actionOf(code) { for (const [a] of ACTIONS) if (binds[a].includes(code)) return a; return null; }
export function keyLabel(code) {
  const map = { Space: 'Espacio', ShiftLeft: 'Shift izq', ShiftRight: 'Shift der', ControlLeft: 'Ctrl izq', ControlRight: 'Ctrl der', AltLeft: 'Alt', AltRight: 'AltGr', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Backspace: 'Borrar', CapsLock: 'Bloq Mayús', Semicolon: 'Ñ', Comma: ',', Period: '.', Slash: '-', IntlBackslash: '<' };
  if (map[code]) return map[code];
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad/.test(code)) return 'Num ' + code.slice(6);
  return code;
}
// con el dedo, las ayudas nombran los botones de la pantalla en vez de las teclas
const BOTON = { up: '▲', down: '▼', left: '◀', right: '▶', run: 'CORRER', shoot: 'TIRO', pass: 'PASE', drib: 'REGATE', ask: 'PICA', cam: '🎥', food: '🍲' };
let tactil = false; export const setTactil = (v) => { tactil = !!v; };
export const keysOf = (a) => tactil ? BOTON[a] : (binds[a] && binds[a].length ? binds[a].map(keyLabel).join(' / ') : '— sin tecla —');

const keys = {};
const st = { shN: 0, paN: 0, drN: 0, ruN: 0 };
let onKey = null, capture = null;
export function setKeyHandler(fn) { onKey = fn; }
// la pantalla de configurar teclas captura la siguiente tecla
export function captureNextKey(fn) { capture = fn; }
export function cancelCapture() { capture = null; }
const toque = {}, joy = { x: 0, z: 0, sp: 0 }, CUENTA = { shoot: 'shN', pass: 'paN', drib: 'drN', ask: 'ruN' };
const down = (a) => !!toque[a] || binds[a].some((c) => keys[c]);
// lo que llega de la pantalla táctil (tactil.js)
export function pon(a, v) { if (v && !down(a) && CUENTA[a]) st[CUENTA[a]]++; toque[a] = !!v; if (v && onKey) onKey('', null, a); }
export function palanca(x, z, sp) { joy.x = x; joy.z = z; joy.sp = sp; }
export function sueltaTodo() { for (const k in toque) toque[k] = false; palanca(0, 0, 0); }
if (typeof window !== 'undefined') {
addEventListener('keydown', (e) => {
  if (capture) { e.preventDefault(); e.stopPropagation(); const f = capture; capture = null; f(e.code); return; }
  const tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  const a = actionOf(e.code);
  if (a || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  if (!e.repeat && !keys[e.code]) {
    if (a === 'shoot' && !down('shoot')) st.shN++;
    if (a === 'pass' && !down('pass')) st.paN++;
    if (a === 'drib' && !down('drib')) st.drN++;
    if (a === 'ask' && !down('ask')) st.ruN++;
  }
  keys[e.code] = true;
  if (!e.repeat && onKey) onKey(e.code, e, a);
}, true);
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
}

export function readInput() {
  let x = (down('right') ? 1 : 0) - (down('left') ? 1 : 0);
  let z = (down('down') ? 1 : 0) - (down('up') ? 1 : 0);
  if (!x && !z) { x = joy.x; z = joy.z; }
  const n = Math.hypot(x, z); if (n > 1) { x /= n; z /= n; }
  return {
    x, z, sp: down('run') || joy.sp ? 1 : 0,
    sh: down('shoot') ? 1 : 0, pa: down('pass') ? 1 : 0, dr: down('drib') ? 1 : 0,
    shN: st.shN, paN: st.paN, drN: st.drN, ruN: st.ruN,
  };
}
// Copia segura de una entrada que llega por la red (el anfitrión no confía en nada).
export function cleanInput(d, prev) {
  const num = (v) => (Number.isFinite(+v) ? +v : 0);
  let x = Math.max(-1, Math.min(1, num(d.x))), z = Math.max(-1, Math.min(1, num(d.z)));
  const n = Math.hypot(x, z); if (n > 1) { x /= n; z /= n; }
  const cnt = (v, p) => { v = Math.floor(num(v)); return v >= p && v - p < 1000 ? v : p; };
  return { x, z, sp: d.sp ? 1 : 0, sh: d.sh ? 1 : 0, pa: d.pa ? 1 : 0, dr: d.dr ? 1 : 0, shN: cnt(d.shN, prev.shN || 0), paN: cnt(d.paN, prev.paN || 0), drN: cnt(d.drN, prev.drN || 0), ruN: cnt(d.ruN, prev.ruN || 0) };
}
