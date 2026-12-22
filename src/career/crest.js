// Escudo propio del club: forma + figura + dos colores. Sirve para las pantallas (SVG) y para pintarlo en la camiseta (canvas).
export const SHAPES = {
  clasico: 'M8 8H92V66Q92 92 50 112Q8 92 8 66Z', punta: 'M50 4L92 18V62Q90 94 50 114Q10 94 8 62V18Z', redondo: 'M50 10A48 48 0 1 1 49.9 10Z',
  rombo: 'M50 4L94 58L50 112L6 58Z', banderin: 'M8 8H92L84 60L50 112L16 60Z', corona: 'M8 24L26 8L38 20L50 6L62 20L74 8L92 24V70Q88 96 50 112Q12 96 8 70Z',
};
export const SHAPE_LBL = { clasico: 'Clásico', punta: 'Punta', redondo: 'Redondo', rombo: 'Rombo', banderin: 'Banderín', corona: 'Corona' };
export const FILLS = { liso: '', mitad: 'M50 0H100V120H50Z', banda: 'M0 78L78 0H112V14L14 120H0Z', barras: 'M20 0H36V120H20ZM64 0H80V120H64Z', cabeza: 'M0 0H100V38H0Z' };
export const FILL_LBL = { liso: 'Liso', mitad: 'Mitades', banda: 'Banda', barras: 'Barras', cabeza: 'Franja' };
export const SYMS = {
  iniciales: '', estrella: 'M50 28L58 48L80 49L63 63L69 85L50 72L31 85L37 63L20 49L42 48Z', rayo: 'M58 24L28 64H46L38 94L72 50H53Z',
  corona: 'M22 78V42L36 56L50 32L64 56L78 42V78Z', volcan: 'M14 86L40 40L46 46L52 38L60 44L86 86ZM46 30Q42 22 50 18Q58 22 54 32Z',
  balon: 'M50 30A28 28 0 1 0 50.1 30ZM50 44L63 54L58 69H42L37 54Z', fuego: 'M52 22Q74 42 72 64Q72 88 50 90Q28 88 28 66Q28 52 38 42Q40 54 47 54Q56 42 52 22Z',
  ancla: 'M50 24A8 8 0 1 1 49.9 24ZM46 40H54V74Q68 72 72 58L80 66Q72 88 50 92Q28 88 20 66L28 58Q32 72 46 74ZM34 46H66V53H34Z', condor: 'M50 40Q56 34 60 42Q78 34 94 40Q84 48 78 58Q70 62 60 62L54 82H46L40 62Q30 62 22 58Q16 48 6 40Q22 34 40 42Q44 34 50 40Z',
};
export const SYM_LBL = { iniciales: 'Iniciales', estrella: 'Estrella', rayo: 'Rayo', corona: 'Corona', volcan: 'Volcán', balon: 'Balón', fuego: 'Fuego', ancla: 'Ancla', condor: 'Cóndor' };
const hex = (c, d) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : d), key = (o, k, d) => (Object.prototype.hasOwnProperty.call(o, k) ? k : d);
export function sanitizeBadge(b) { if (!b || typeof b !== 'object') return null; return { s: key(SHAPES, b.s, 'clasico'), f: key(FILLS, b.f, 'mitad'), y: key(SYMS, b.y, 'iniciales'), a: hex(b.a, '#e11d48'), b: hex(b.b, '#ffffff'), c: hex(b.c, '#ffffff') }; }
export const initials = (name) => String(name || '?').replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9 ]/g, '').split(' ').filter(Boolean).map((w) => w[0]).join('').slice(0, 3).toUpperCase() || '?';
let uid = 0;
export function badgeSVG(raw, name, cls = '') {
  const b = sanitizeBadge(raw); if (!b) return ''; const id = 'bd' + (++uid), sh = SHAPES[b.s], sy = SYMS[b.y];
  return `<svg class="badge ${cls}" viewBox="0 0 100 118" aria-hidden="true"><defs><clipPath id="${id}"><path d="${sh}"/></clipPath></defs><g clip-path="url(#${id})"><rect width="100" height="120" fill="${b.a}"/>${FILLS[b.f] ? `<path d="${FILLS[b.f]}" fill="${b.b}"/>` : ''}</g><path d="${sh}" fill="none" stroke="#10151d" stroke-width="7"/><path d="${sh}" fill="none" stroke="${b.c}" stroke-width="3"/>${sy ? `<path d="${sy}" fill="${b.c}" fill-rule="evenodd" stroke="#10151d" stroke-width="4" paint-order="stroke" stroke-linejoin="round"/>` : `<text x="50" y="72" text-anchor="middle" font-family="Impact, sans-serif" font-size="${initials(name).length > 2 ? 34 : 42}" fill="${b.c}" stroke="#10151d" stroke-width="5" paint-order="stroke">${initials(name)}</text>`}</svg>`;
}
// lo mismo en un canvas (camiseta). x,y = centro; h = alto
export function drawBadge(x, raw, name, cx, cy, h) {
  const b = sanitizeBadge(raw); if (!b) return false; const k = h / 118, sh = new Path2D(SHAPES[b.s]); x.save(); x.translate(cx - 50 * k, cy - 59 * k); x.scale(k, k);
  x.save(); x.clip(sh); x.fillStyle = b.a; x.fillRect(0, 0, 100, 120); if (FILLS[b.f]) { x.fillStyle = b.b; x.fill(new Path2D(FILLS[b.f])); } x.restore();
  x.lineWidth = 9; x.strokeStyle = '#10151d'; x.stroke(sh); x.fillStyle = b.c;
  if (SYMS[b.y]) x.fill(new Path2D(SYMS[b.y]), 'evenodd'); else { x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '46px Impact'; x.fillText(initials(name).slice(0, 2), 50, 60); } x.restore(); return true;
}
