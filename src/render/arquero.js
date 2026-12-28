// EL ARQUERO: espera, estirada, caída, agarres y cómo se levanta. Guía: arqueros reales y los de FIFA/eFootball (postura baja y abierta, empuja primero la pierna contraria,
// una atajada distinta según la altura, lleva el balón al pecho y se levanta apoyando una rodilla). Es solo dibujo: si ataja o no lo decide el partido.
// Ejes de la pose: x = izquierda, z = adelante. s = +1 si vuela hacia su izquierda, -1 hacia su derecha
import { pose, blend, kf, sm, clamp, mix } from './poses.js';
import { pierna } from './aereo.js';
import { vuelco, alza, ATRAS } from '../sim/tiro.js';
const { sin, cos, abs, min } = Math, Yp = (h) => (h - 0.07) / 1.1 + 0.14; // altura de la cadera en metros → en la pose
const brazos = (r, sw, ab, el) => { for (const L of 'ID') { r['sw' + L] = sw; r['ab' + L] = ab; r['el' + L] = el; } return r; };
// ESPERA: se monta sobre los pasos (o). k: qué tan agachado · tap: saltito justo antes del tiro (0..1) · blk: mano a mano, se abre para tapar
export function espera(o, t, k, tap, blk) {
  const h = sin(3.1416 * clamp(tap, 0, 1)), b = 0.012 * sin(t * 6.5) * k; o.y -= 0.15 * k + 0.09 * blk - b - 0.05 * h + 0.05 * sm(0.75, 1, tap) * (tap < 1 ? 1 : 0); o.pi += 0.36 * k; o.cp += 0.2 * k; o.hp -= 0.42 * k; o.z -= 0.09 * k;
  const a = 0.13 * k + 0.05 * h + 0.17 * blk; o.fxI += a; o.fxD -= a; o.fyI += 0.05 * h; o.fyD += 0.05 * h; o.fwI += 0.25 * k; o.fwD -= 0.25 * k;
  for (const L of 'ID') { o['sw' + L] = mix(o['sw' + L], mix(0.62, 0.3, blk), k); o['ab' + L] = mix(o['ab' + L], mix(0.5, 1.15, blk) + 0.15 * h, k); o['el' + L] = mix(o['el' + L], mix(0.95, 0.2, blk), k); } return o;
}
// ESTIRADA: el centro del cuerpo va por donde dice el partido (vuelco, alza); piernas, tronco y brazos son los de un arquero de verdad
export function estirada(t, y, s) {
  const k = min(1, t / 0.12), R = k * vuelco(y), q = min(1, t / 0.42), li = sin(q * Math.PI) * alza(y) + 0.1 * (1 - q) * k, r = pose({}), N = s > 0 ? 'I' : 'D', O = s > 0 ? 'D' : 'I', bajo = 1 - sm(0.5, 1.1, y), fin = sm(0.27, 0.42, t);
  r.x = s * (sin(R) * 0.95 - ATRAS * k); r.y = Yp(cos(R) * 0.95 + li - 0.17 * (1 - k)); r.z = 0.05 * k;
  r.ro = -s * (R * mix(0.84, 0.95, fin)); r.cr = -s * mix(0.22, 0.04, fin) * k; r.pi = mix(0.34, 0.1, k); r.cp = mix(0.2, -0.08, k) + 0.2 * fin; r.ya = s * 0.2 * k; r.cy = -s * 0.12 * k; r.hp = -0.2 + 0.1 * k; r.hy = s * 0.35 * k;
  const w = r['fx' + O], z = r['fx' + N]; pierna(r, O, kf(t, [[0, 0.1], [0.14, -0.12], [0.3, -0.05], [0.45, 0.22]]), kf(t, [[0, 0.2], [0.14, 0.06], [0.3, 0.6], [0.45, 0.75]]), -s * 0.1, 0.7); pierna(r, N, kf(t, [[0, 0.5], [0.13, mix(0.95, 0.5, bajo)], [0.3, mix(0.7, 0.35, bajo)], [0.45, 0.5]]), kf(t, [[0, 0.7], [0.13, mix(1.5, 0.9, bajo)], [0.3, mix(1.15, 0.6, bajo)], [0.45, 0.9]]), s * 0.1, 0.5);
  const pl = (L, x, a, b) => { const u = sm(a, b, t); r['lo' + L] = u; if (u < 1) { const m = u; r['fx' + L] = mix(x, r['fx' + L], m); r['fy' + L] = mix(0.09, r['fy' + L], m); r['fz' + L] = mix(0.02, r['fz' + L], m); r['fp' + L] = mix(0.35 * k, r['fp' + L], m); } }; pl(O, -s * 0.26, 0.11, 0.18); pl(N, s * 0.3, 0.04, 0.1); // la contraria empuja hasta estirarse del todo
  for (const L of 'ID') { r['sw' + L] = kf(t, [[0, 0.5], [0.06, 1.2], [0.14, 2.75], [0.45, 2.6]]); r['ab' + L] = kf(t, [[0, 0.5], [0.07, 0.5], [0.15, 0.12], [0.45, 0.15]]); r['el' + L] = kf(t, [[0, 0.9], [0.07, 1.1], [0.15, 0.12], [0.45, 0.25]]); } return r;
}
// CAÍDA Y LEVANTADA. g: segundos desde que toca el pasto · tiene: con el balón (se enrosca sobre él) · fin: pose de pie a la que llega
export const DLEV = 1.0;
export function enPiso(g, s, tiene, fin) {
  const N = s > 0 ? 'I' : 'D', O = s > 0 ? 'D' : 'I', e = sm(0, 0.24, g), c = tiene ? 1 : 0.35;
  const L = pose({ x: s * (0.6 + 0.07 * e), y: 0.2 - 0.02 * e, z: 0.05, ro: -s * mix(1.42, 1.32, e), pi: 0.12 + 0.12 * e, cp: 0.1 + 0.42 * e * c, hp: 0.1 + 0.3 * e * c, cr: s * 0.12 * e, ya: s * 0.15 }); pierna(L, N, 0.45 + 0.6 * e * c, 0.85 + 0.55 * e * c, s * 0.1, 0.5); pierna(L, O, 0.2 + 0.55 * e * c, 0.6 + 0.5 * e * c, -s * 0.12, 0.6);
  if (tiene) brazos(L, mix(2.3, 0.85, e), 0.1, mix(0.3, 1.8, e)); else { brazos(L, 2.4, 0.15, 0.3); L['sw' + O] = mix(2.4, 1.1, e); L['el' + O] = mix(0.3, 0.7, e); L['sw' + N] = mix(2.4, 1.9, e); }
  const K = pose({ x: s * 0.24, y: 0.5, z: -0.05, ro: -s * 0.22, pi: 0.5, cp: 0.25, hp: -0.45, ya: s * 0.25 }); Object.assign(K, { ['fx' + N]: s * 0.24, ['fz' + N]: -0.4, ['fy' + N]: 0.16, ['fp' + N]: 0.95, ['fx' + O]: -s * 0.16, ['fz' + O]: 0.2, ['fy' + O]: 0.09 }); // una rodilla en el pasto
  if (tiene) brazos(K, 0.8, 0.08, 1.75); else { brazos(K, 0.7, 0.3, 0.7); K['ab' + N] = 0.55; K['sw' + N] = 0.35; K['el' + N] = 0.08; } // sin balón, se empuja con la mano
  const Q = pose({ x: s * 0.05, y: 0.72, z: -0.04, pi: 0.5, cp: 0.2, hp: -0.4, fxI: 0.2, fxD: -0.2, ['fz' + O]: 0.16, ['fz' + N]: -0.14 }); if (tiene) brazos(Q, 0.75, 0.08, 1.7); else brazos(Q, 0.55, 0.4, 0.8);
  return g < 0.55 ? blend(L, K, sm(0.26, 0.55, g)) : g < 0.76 ? blend(K, Q, sm(0.55, 0.76, g)) : blend(Q, fin, sm(0.76, DLEV, g));
}
// AGARRE de pie. t: desde que la toma · y: a qué altura venía · o: pasos de base. Abajo se arrodilla y la recoge; al medio la amortigua en el pecho; arriba la baja
export function agarre(o, t, y, v) {
  const q = sm(1, 3.5, v), F = { ...o }; brazos(F, 0.72, 0.08, 1.7); F.cp += 0.08; F.hp += 0.05; if (t > 0.75) return F; let A;
  if (y < 0.55) { A = pose({ y: 0.56, z: -0.08, pi: 0.95, cp: 0.42, hp: -0.35, fxI: 0.15, fzI: 0.16, fxD: -0.17, fzD: -0.42, fyD: 0.16, fpD: 0.95 }); brazos(A, 0.95, 0.06, 0.12); }
  else if (y > 1.5) { A = pose({ y: 0.98, pi: -0.06, cp: -0.1, hp: -0.35, fpI: 0.35, fpD: 0.35, fyI: 0.12, fyD: 0.12 }); brazos(A, 2.65, 0.1, 0.25); }
  else { A = pose({ y: 0.86, z: -0.12, pi: 0.12, cp: 0.42, hp: 0.25, fxI: 0.17, fxD: -0.17, fzI: 0.14, fzD: -0.24 }); brazos(A, 1.0, 0.08, 1.25); }
  const u = y < 0.55 ? sm(0.22, 0.75, t) : sm(0.08, 0.5, t); return blend(A, F, Math.max(u, q * sm(0.05, 0.25, t)));
}
// CENTROS: sube con una rodilla adelante para cubrirse. modo 0 = la baja con las dos manos · 1 = de puños · 2 = la saca rodando con la mano
export function porAlto(o, at, modo, aire) {
  const r = pose({});
  if (modo === 2) { const q = clamp(at / 0.3, 0, 1); Object.assign(r, { y: 0.74, pi: 0.62, cp: 0.25, hp: -0.4, ya: mix(-0.45, 0.35, q), fxI: 0.13, fzI: 0.42, fxD: -0.13, fzD: -0.4, fyD: 0.17, fpD: 0.8, swD: mix(-1.15, 1.35, q), abD: 0.12, elD: 0.1, swI: mix(0.7, -0.4, q), abI: 0.45, elI: 0.5 }); return blend(o, r, sm(0, 0.07, at) * (1 - sm(0.42, 0.6, at))); }
  const q = modo === 1 ? sm(0.02, 0.13, at) : sm(0, 0.12, at); r.y = 0.97; r.pi = -0.05; r.cp = modo === 1 ? mix(-0.2, 0.22, q) : -0.12; r.hp = -0.3;
  if (modo === 1) brazos(r, mix(1.3, 2.35, q), 0.08, mix(1.9, 0.12, q)); else brazos(r, mix(1.4, 2.8, q), 0.12, mix(0.8, 0.15, q));
  if (aire > 0) { const p = pose({ ...r }); pierna(p, 'D', 1.15, 1.45, -0.12, 0.4); pierna(p, 'I', -0.08, 0.25, 0.12, 0.6); return blend(r, p, aire); } return r;
}
