// GOLPES CON EL BALÓN EN EL AIRE: volea, cabezazo, palomita, tijera y chilena. Es solo dibujo: el balón sale en el mismo instante de siempre,
// así que cada pose llega al balón enseguida y lo que se luce es la preparación, la caída y cómo se levanta.
import { pose, blend, kf, sm, clamp, mix, otro, lado, getup, HIT, MUS, PIE } from './poses.js';
const { sin, cos, max, min, PI } = Math, ALT = (h) => (h - 0.07) / 1.1 + 0.09; // altura en metros → altura del tobillo en la pose
export const pierna = (r, L, h, k, x, punta = 0.6) => { r['fx' + L] = x; r['fy' + L] = 0.93 - cos(h) * MUS - cos(h - k) * PIE; r['fz' + L] = sin(h) * MUS + sin(h - k) * PIE; r['fp' + L] = k - h + punta; r['lo' + L] = 1; }; // pierna atada al cuerpo: h = cadera, k = rodilla

// VOLEA: abre la cadera, el tronco cae hacia el lado de apoyo y la pierna entra a la altura del balón. b en metros desde los pies · t como en el tiro (HIT = toca)
export function voleaPose(t, b, L, pw0) {
  const O = otro(L), s = lado(L), H = HIT, r = pose({}), pw = 0.5 + 0.5 * pw0, bh = clamp(b.y, 0.32, 1.4), al = sm(0.35, 1.15, bh), bz = clamp(b.z, 0.35, 0.95), bx = clamp(b.x, -0.4, 0.4), g = sm(0.02, 0.14, t) * (1 - sm(0.5, 0.78, t));
  r['fx' + L] = kf(t, [[0, s * 0.16], [0.13, s * (0.26 + 0.34 * al)], [H, bx], [0.36, bx - s * 0.42 * pw], [0.52, -s * 0.05], [0.66, s * 0.05], [0.9, s * 0.13]]);
  r['fy' + L] = max(0.09, ALT(kf(t, [[0, 0.1], [0.13, 0.34 + 0.34 * al], [H, bh - 0.05], [0.35, bh + 0.08 + 0.12 * pw], [0.5, 0.42], [0.64, 0.07], [0.77, 0.12], [0.9, 0.07]])));
  r['fz' + L] = kf(t, [[0, -0.05], [0.13, -0.42], [H, bz - 0.15], [0.35, bz + 0.05], [0.5, 0.5], [0.64, 0.36], [0.9, 0.03]]); r['fp' + L] = kf(t, [[0, 0.3], [0.13, 1.2], [H, mix(0.75, 0.2, al)], [0.36, 0], [0.62, 0]]);
  r['fx' + O] = -s * 0.13; r['fz' + O] = mix(0.04, 0.12, g); r['fy' + O] = 0.09 + 0.05 * g + 0.1 * pw * al * sin(PI * clamp((t - 0.26) / 0.26, 0, 1)); r['fp' + O] = 0.4 * g;
  r.x = -s * (0.05 + 0.1 * al) * g; r.z = kf(t, [[0, 0], [0.13, 0.02], [H, 0.08], [0.45, 0.2], [0.66, 0.18], [0.95, 0]]); r.y = kf(t, [[0, 0.92], [0.13, 0.9], [H, 0.95], [0.4, 0.97], [0.64, 0.85], [0.95, 0.955]]);
  r.ro = s * (0.14 + 0.52 * al) * g; r.pi = kf(t, [[0, 0.05], [0.13, -0.1 - 0.12 * al], [H, -0.12 - 0.16 * al], [0.4, -0.05], [0.64, 0.24], [0.95, 0.03]]); r.ya = s * kf(t, [[0, 0], [0.13, 0.55], [H, 0.05], [0.38, -0.6 * pw], [0.64, -0.3], [0.95, 0]]);
  r.cr = -r.ro * 0.35; r.cp = kf(t, [[0, 0.05], [0.13, -0.15], [H, 0.22], [0.4, 0.36], [0.95, 0.04]]); r.cy = -r.ya * 0.9; r.hp = 0.2 * g; r.hy = -(r.ya + r.cy) * 0.8;
  r['sw' + O] = kf(t, [[0, 0.1], [0.13, -0.5], [H, 0.2], [0.4, 0.9 * pw], [0.95, 0.08]]); r['ab' + O] = kf(t, [[0, 0.4], [0.13, 1.25], [H, 1.2], [0.42, 0.7], [0.95, 0.17]]); r['el' + O] = 0.4; r['sw' + L] = kf(t, [[0, 0], [0.13, 0.4], [0.4, -0.8 * pw], [0.95, 0.08]]); r['ab' + L] = kf(t, [[0, 0.4], [0.13, 0.7], [0.42, 0.95], [0.95, 0.17]]); r['el' + L] = 0.6;
  return r;
}
// CABEZAZO. u: 1 subiendo → 0 cayendo · h: segundos desde que tocó el balón (-1 = todavía no) · pisa: 1 = sin saltar
export function cabezaPose(u, h, pisa) {
  const arco = pose({ y: 0.97, pi: -0.24, cp: -0.38, hp: -0.12, swI: 1.05, swD: 0.9, abI: 0.75, abD: 0.75, elI: 1.25, elD: 1.25, loI: 1, loD: 1 }), hit = pose({ y: 0.97, z: 0.06, pi: 0.2, cp: 0.42, hp: 0.16, swI: -0.75, swD: -0.6, abI: 0.6, abD: 0.6, elI: 1.0, elD: 1.0, loI: 1, loD: 1 }), cae = pose({ y: 0.95, pi: 0.12, cp: 0.12, hp: 0.1, swI: 0.25, swD: 0.1, abI: 0.75, abD: 0.75, elI: 0.7, elD: 0.7, loI: 1, loD: 1 });
  pierna(arco, 'I', -0.3, 1.15, 0.12, 0.2); pierna(arco, 'D', -0.12, 0.8, -0.12, 0.2); pierna(hit, 'I', 0.42, 0.55, 0.12, 0.3); pierna(hit, 'D', 0.22, 0.45, -0.12, 0.3); pierna(cae, 'I', 0.22, 0.42, 0.13, 0.35); pierna(cae, 'D', 0.02, 0.3, -0.13, 0.35);
  if (pisa > 0) for (const q of [arco, hit, cae]) { q.loI = q.loD = 1 - pisa; for (const k of ['fx', 'fy', 'fz', 'fp']) for (const [L, z] of [['I', 0.24], ['D', -0.26]]) q[k + L] = mix(q[k + L], { fx: lado(L) * 0.14, fy: L === 'D' ? 0.14 : 0.09, fz: z, fp: L === 'D' ? 0.4 : 0 }[k], pisa); q.y -= 0.06 * pisa; }
  const o = blend(arco, hit, h < 0 ? 0 : sm(-0.04, 0.035, h)); return blend(o, cae, h < 0 ? (1 - u) * 0.8 : sm(0.08, 0.24, h));
}
// PALOMITA: vuela estirado, mete la frente y cae sobre el pecho apoyando las manos. t: segundos desde que se tira · h: desde que tocó el balón
export function palomaPose(t, h) {
  const r = pose({ loc: 1 }), m = h < 0 ? 0 : sm(-0.03, 0.05, h) * (1 - sm(0.12, 0.3, h)), c = sm(0.26, 0.48, t);
  r.pi = kf(t, [[0, 0.55], [0.12, 1.3], [0.3, 1.5], [0.5, 1.6]]); r.y = kf(t, [[0, 0.86], [0.12, 0.82], [0.28, 0.6], [0.5, 0.16]]); r.cp = mix(-0.22, 0.12, m) - 0.05 * c; r.hp = mix(-0.75, -0.3, m) + 0.15 * c;
  pierna(r, 'I', kf(t, [[0, 0.5], [0.14, -0.05], [0.4, -0.3], [0.5, -0.12]]), kf(t, [[0, 0.7], [0.16, 0.25], [0.4, 0.75], [0.5, 0.5]]), 0.12, 0.5); pierna(r, 'D', kf(t, [[0, -0.5], [0.14, -0.22], [0.4, -0.12], [0.5, -0.05]]), kf(t, [[0, 0.3], [0.16, 0.5], [0.4, 0.4], [0.5, 0.3]]), -0.12, 0.5);
  for (const L of 'ID') { r['sw' + L] = kf(t, [[0, -0.5], [0.14, L === 'I' ? 0 : -0.25], [0.27, 0.35], [0.4, 1.45], [0.5, 1.75]]); r['ab' + L] = kf(t, [[0, 0.4], [0.14, 1.15], [0.28, 1.0], [0.42, 0.6], [0.5, 0.5]]); r['el' + L] = kf(t, [[0, 0.8], [0.14, 0.5], [0.3, 0.4], [0.5, 1.6]]); }
  return r;
}
// TIJERA: se acuesta en el aire de costado, una pierna baja mientras la otra corta el balón, cae sobre la cadera y se levanta
export const FINT = 1.05;
export function tijeraPose(t, b, L) {
  const O = otro(L), s = lado(L), r = pose({}), bh = clamp(b.y, 0.55, 1.5), bz = clamp(b.z, 0.3, 0.95), bx = clamp(b.x, -0.45, 0.45);
  r.y = kf(t, [[0, 0.93], [0.08, 0.98], [0.2, 0.8], [0.4, 0.2], [0.5, 0.16]]); r.x = -s * 0.12 * sm(0, 0.1, t); r.z = kf(t, [[0, 0], [0.1, -0.12], [0.45, -0.3]]);
  r.ro = s * kf(t, [[0, 0.45], [0.07, 1.0], [0.2, 1.3], [0.42, 0.9], [0.55, 0.3]]); r.pi = kf(t, [[0, -0.1], [0.08, -0.4], [0.3, -0.45], [0.5, -0.5]]); r.ya = s * kf(t, [[0, 0.5], [0.07, 0.1], [0.2, -0.75], [0.45, -0.4]]);
  r['fx' + L] = kf(t, [[0, s * 0.45], [0.05, bx], [0.17, bx - s * 0.55], [0.34, -s * 0.15], [0.5, s * 0.1]]); r['fy' + L] = max(0.1, ALT(kf(t, [[0, 0.55], [0.05, bh - 0.04], [0.17, bh], [0.34, 0.45], [0.5, 0.1]]))); r['fz' + L] = kf(t, [[0, -0.1], [0.05, bz - 0.12], [0.17, bz - 0.02], [0.34, 0.55], [0.5, 0.42]]); r['fp' + L] = kf(t, [[0, 0.8], [0.05, 0.1], [0.3, 0], [0.5, -0.2]]);
  pierna(r, O, kf(t, [[0, 0.75], [0.07, 0.35], [0.17, -0.35], [0.34, 0.1], [0.5, 0.5]]), kf(t, [[0, 0.7], [0.1, 0.55], [0.2, 0.9], [0.5, 0.9]]), -s * 0.12, 0.4);
  r.cr = -r.ro * 0.25; r.cp = 0.18; r.cy = -r.ya * 0.5; r.hp = 0.15; r.hy = -r.ya * 0.4;
  r['ab' + O] = kf(t, [[0, 1.0], [0.1, 1.7], [0.3, 1.2], [0.5, 0.8]]); r['sw' + O] = kf(t, [[0, 0], [0.12, 0.3], [0.32, -0.5]]); r['el' + O] = 0.25; r['ab' + L] = kf(t, [[0, 0.8], [0.1, 1.3], [0.4, 0.8]]); r['sw' + L] = kf(t, [[0, 0.5], [0.12, -0.7], [0.4, 0.1]]); r['el' + L] = 0.5; // un brazo busca el piso
  return blend(r, getup(mix(0.36, 1, sm(0.42, FINT - 0.05, t)), false), sm(0.34, 0.5, t));
}
// CHILENA: de espaldas al arco. Sube primero la pierna de atrás, luego la que patea pasa por encima de la cabeza; cae de espaldas con los brazos y se levanta
export const FINC = 1.35;
export function chilenaPose(t, L) {
  const O = otro(L), s = lado(L), r = pose({});
  r.pi = kf(t, [[0, -0.85], [0.06, -1.4], [0.17, -1.95], [0.32, -1.85], [0.44, -1.6]]); r.y = kf(t, [[0, 0.92], [0.1, 0.98], [0.24, 0.8], [0.42, 0.2], [0.52, 0.13]]); r.z = kf(t, [[0, -0.05], [0.12, -0.2], [0.42, -0.42]]); r.ro = -s * 0.12 * (1 - sm(0.3, 0.45, t)); r.ya = -s * kf(t, [[0, 0], [0.08, 0.2], [0.3, 0.1], [0.45, 0]]);
  pierna(r, L, kf(t, [[0, 0.7], [0.06, 1.62], [0.15, 1.95], [0.3, 1.35], [0.45, 0.75]]), kf(t, [[0, 1.1], [0.06, 0.12], [0.15, 0.1], [0.3, 0.45], [0.45, 0.9]]), s * 0.1, 0.55); pierna(r, O, kf(t, [[0, 1.45], [0.07, 0.95], [0.17, 0.3], [0.32, 0.55], [0.45, 0.6]]), kf(t, [[0, 0.9], [0.08, 1.0], [0.2, 1.0], [0.45, 1.05]]), -s * 0.12, 0.4);
  r.cp = kf(t, [[0, 0.05], [0.07, 0.3], [0.3, 0.35], [0.45, 0.15]]); r.hp = kf(t, [[0, -0.25], [0.08, 0.15], [0.3, 0.4], [0.5, 0.2]]);
  for (const L2 of 'ID') { r['sw' + L2] = kf(t, [[0, 0.4], [0.08, -0.35], [0.28, -0.85], [0.45, -0.3]]); r['ab' + L2] = kf(t, [[0, 0.9], [0.08, 1.45], [0.28, 0.9], [0.45, 0.75]]); r['el' + L2] = 0.3; }
  return blend(r, getup(mix(0.12, 1, sm(0.55, FINC - 0.05, t)), false), sm(0.4, 0.54, t));
}
