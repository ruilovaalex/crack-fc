// REGATES Y ENGAÑOS: cómo se mueve el que regatea y cómo pica el rival. Es solo dibujo: quién queda atrás lo decide el partido.
// Guía: regates reales y los de FIFA/eFootball (el peso cae de verdad hacia el lado del engaño, se clava el pie y se sale con fuerza por el otro; el defensa carga la pierna equivocada y tarda en volver).
// Ejes de la pose: x = izquierda, z = adelante. s = +1 si el engaño va hacia su izquierda, -1 hacia su derecha
import { pose, blend, kf, sm, clamp, mix, otro, lado } from './poses.js';
const { sin, cos, abs, max, min, PI } = Math;
export const DUR = { bici: 0.62, amague: 0.54, elas: 0.5, ruleta: 0.62, freno: 0.36, arranque: 0.42, cano: 0.46, som: 0.5 };
// m = { k, t, L: pierna que trabaja, s: lado } · b = balón visto desde el jugador · p = pasos de base · v = velocidad. Deja en m.yr el giro del cuerpo y en m.bo cuánto lleva el pie al balón (adelante, derecha)
export function regatePose(m, b, p, v = 0) {
  const { t, L } = m, s = lado(L), O = otro(L), T = DUR[m.k], q = pose({}), rap = sm(2, 5, v), w = sm(0, 0.06, t) * (1 - sm(T - 0.15, T, t)), bx = clamp(b.x, -0.32, 0.32), bz = clamp(b.z, 0.16, 0.7), K = (...a) => kf(t, a); m.yr = 0; m.bo = null;
  const pie = (Q, X, Y, Z) => { q['fx' + Q] = kf(t, X); q['fy' + Q] = max(0.09, kf(t, Y)); q['fz' + Q] = kf(t, Z); }, br = (sw, ab, el) => { for (const Q of 'ID') { q['sw' + Q] = sw; q['ab' + Q] = ab; q['el' + Q] = el; } };
  const apoyo = () => { for (const a of ['fx', 'fy', 'fz', 'fp']) q[a + O] = mix(q[a + O], p[a + O], rap * 0.85); }; br(0.15, 0.7, 0.75); q['fx' + O] = -s * 0.15; q['fz' + O] = 0.02;
  if (m.k === 'bici') { // el pie rodea el balón de adentro hacia afuera, cae abierto con todo el peso encima y desde ahí empuja hacia el otro lado
    pie(L, [[0, s * 0.1], [0.08, bx - s * 0.1], [0.16, bx + s * 0.08], [0.23, bx + s * 0.32], [0.31, s * 0.48], [0.42, s * 0.46], [0.62, s * 0.16]], [[0, 0.1], [0.08, 0.27], [0.16, 0.34], [0.23, 0.25], [0.31, 0.09], [0.42, 0.09], [0.52, 0.2], [0.62, 0.1]], [[0, -0.08], [0.08, bz - 0.02], [0.16, bz + 0.2], [0.23, bz + 0.1], [0.31, 0.16], [0.42, 0.04], [0.62, 0.05]]);
    const f = K([0, 0], [0.12, 0.35], [0.31, 1], [0.38, 0.9], [0.5, 0]), e = K([0.34, 0], [0.48, 1], [0.62, 0.5]);
    q.x = s * (0.23 * f - 0.07 * e); q.y = 0.93 - 0.13 * f - 0.06 * e; q.ro = s * (-0.27 * f + 0.27 * e); q.cr = s * (-0.27 * f + 0.1 * e); q.ya = s * (0.22 * f - 0.25 * e); q.cy = s * (0.38 * f - 0.4 * e); q.hy = s * (0.2 * f - 0.4 * e); q.pi = 0.14 + 0.14 * e; q.cp = 0.2; q.hp = 0.05;
    q['fp' + L] = 0.35 * (1 - sm(0.2, 0.31, t)) + 0.6 * sm(0.42, 0.52, t); q['fw' + L] = s * 0.3 * f; q['ab' + O] = 0.6 + 0.65 * f; q['sw' + O] = 0.15 + 0.55 * f - 0.6 * e; q['ab' + L] = 0.55 + 0.35 * e; q['sw' + L] = 0.1 - 0.6 * f + 0.8 * e; apoyo(); }
  else if (m.k === 'amague') { // paso largo a un lado, se hunde el hombro… y sale al revés
    pie(L, [[0, s * 0.13], [0.09, s * 0.36], [0.17, s * 0.54], [0.3, s * 0.52], [0.42, s * 0.2], [0.54, s * 0.12]], [[0, 0.09], [0.09, 0.17], [0.17, 0.09], [0.3, 0.09], [0.4, 0.19], [0.54, 0.1]], [[0, 0], [0.09, 0.16], [0.17, 0.2], [0.3, 0.06], [0.42, 0.22], [0.54, 0.25]]);
    const f = K([0, 0], [0.17, 1], [0.25, 0.95], [0.38, 0]), e = K([0.24, 0], [0.38, 1], [0.54, 0.5]);
    q.x = s * (0.28 * f - 0.09 * e); q.y = 0.93 - 0.16 * f - 0.07 * e; q.ro = s * (-0.32 * f + 0.3 * e); q.cr = s * (-0.34 * f + 0.1 * e); q.ya = s * (0.25 * f - 0.25 * e); q.cy = s * (0.4 * f - 0.45 * e); q.hy = s * (0.35 * f - 0.45 * e); q.pi = 0.16 + 0.14 * e; q.cp = 0.22; q['fw' + L] = s * 0.35 * f; q['fp' + L] = 0.6 * sm(0.3, 0.4, t);
    q['ab' + O] = 0.6 + 0.7 * f; q['sw' + O] = 0.1 + 0.5 * f - 0.5 * e; q['ab' + L] = 0.4 + 0.5 * e; q['sw' + L] = 0.1 - 0.55 * f + 0.7 * e; apoyo(); }
  else if (m.k === 'elas') { // elástica: el mismo pie la saca con el exterior y, sin soltarla, la devuelve con el interior
    const f = K([0, 0], [0.09, 1], [0.14, 0.8], [0.22, 0]), e = K([0.1, 0], [0.22, 1], [0.36, 0.7], [0.5, 0.25]); m.bo = [0.03 * f + 0.05 * e, -s * (0.2 * f - 0.12 * e)];
    pie(L, [[0, bx - s * 0.05], [0.08, bx - s * 0.06], [0.14, bx + s * 0.12], [0.24, bx + s * 0.1], [0.36, s * 0.02], [0.5, s * 0.12]], [[0, 0.13], [0.08, 0.13], [0.14, 0.17], [0.24, 0.12], [0.36, 0.16], [0.5, 0.1]], [[0, bz - 0.1], [0.14, bz - 0.04], [0.24, bz], [0.5, 0.1]]); q['fw' + L] = -s * 0.75 * f + s * 0.75 * e; q['fp' + L] = 0.1;
    q.x = s * (0.16 * f - 0.14 * e); q.y = 0.92 - 0.08 * f - 0.13 * e; q.ro = s * (-0.24 * f + 0.38 * e); q.cr = s * (-0.26 * f - 0.08 * e); q.ya = s * (0.2 * f - 0.3 * e); q.cy = s * (0.25 * f - 0.4 * e); q.hy = -s * 0.35 * e; q.pi = 0.14 + 0.1 * e; q.cp = 0.2; q['fx' + O] = -s * mix(0.14, 0.36, e); q['ab' + O] = 0.6 + 0.3 * f; q['ab' + L] = 0.7 + 0.6 * e; q['sw' + O] = -0.4 * e; q['sw' + L] = 0.4 * e; }
  else if (m.k === 'ruleta') { // la pisa, gira de espaldas al rival sobre el otro pie y se la lleva con la segunda suela
    const d = m.s, u = clamp((t - 0.07) / 0.45, 0, 1), g = 0.4 * u + 0.6 * sm(0, 1, u), a = d * 2 * PI * g, X = b.x * cos(a) - b.z * sin(a), Z = b.x * sin(a) + b.z * cos(a), l = max(1, Math.hypot(X, Z) / 0.5), e = sin(PI * clamp(t / T, 0, 1)); m.yr = a; m.bo = [-0.22 * sin(PI * u), 0];
    const p1 = sm(0, 0.07, t) * (1 - sm(0.2, 0.28, t)), p2 = sm(0.26, 0.33, t) * (1 - sm(0.42, 0.5, t)), pon = (Q, k, S) => { q['fx' + Q] = mix(S * 0.14, X / l, k); q['fz' + Q] = mix(0.02, Z / l - 0.1, k); q['fy' + Q] = 0.09 + 0.215 * k + 0.05 * sin(PI * clamp(k, 0, 1)); q['fp' + Q] = -0.15 * k; }; pon(L, p1, s); pon(O, p2, -s);
    q.y = 0.94 - 0.12 * e; q.pi = 0.2 * e; q.cp = 0.2 * e; q.hy = d * 0.7 * sin(PI * u); q.cy = d * 0.3 * sin(PI * u); q.ro = -d * 0.16 * e; br(0.25, 0.6 + 0.65 * e, 0.6); q['sw' + (d > 0 ? 'D' : 'I')] = 0.8 * e; return blend(p, q, sm(0, 0.06, t) * (1 - sm(0.5, T, t))); }
  else if (m.k === 'freno') { // la suela la mata en seco: el cuerpo se queda atrás y los brazos abren
    const k = sm(0, 0.06, t) * (1 - sm(0.2, 0.28, t)); pie(L, [[0, s * 0.12], [0.06, bx], [0.2, bx], [0.36, s * 0.12]], [[0, 0.12], [0.06, 0.31], [0.2, 0.3], [0.36, 0.1]], [[0, 0.1], [0.06, bz - 0.12], [0.2, bz - 0.13], [0.36, 0.1]]); q['fp' + L] = -0.2 * k; q['fz' + O] = -0.06;
    q.y = 0.93 - 0.13 * k; q.z = -0.1 * k; q.pi = mix(0.3, -0.08, k); q.cp = 0.26; q.hp = -0.15; br(0.1, 0.65 + 0.5 * k, 0.6); }
  else if (m.k === 'arranque') { const k = K([0, 0.4], [0.1, 1], [0.42, 0]), r = { ...p }; r.pi += 0.24 * k; r.cp += 0.08 * k; r.hp -= 0.2 * k; r.y -= 0.06 * k; for (const Q of 'ID') { r['sw' + Q] *= 1 + 0.4 * k; r['el' + Q] = mix(r['el' + Q], 1.5, k); } return r; }
  else if (m.k === 'cano') { // toque corto con el interior entre las piernas y el cuerpo rodea al rival
    const e = sm(0.08, 0.24, t); pie(L, [[0, s * 0.1], [0.05, 0.02 * s], [0.14, -0.02 * s], [0.46, s * 0.12]], [[0, 0.13], [0.05, 0.14], [0.14, 0.22], [0.3, 0.16], [0.46, 0.1]], [[0, 0.2], [0.05, 0.52], [0.14, 0.62], [0.3, 0.3], [0.46, 0.05]]); q['fw' + L] = s * 1.1 * (1 - e); q.y = 0.91 - 0.07 * e; q.ro = m.d * 0.34 * e; q.x = -m.d * 0.1 * e; q.cy = m.d * 0.45 * e; q.cr = m.d * 0.12 * e; q.hy = -m.d * 0.35 * e; q.hp = 0.25 * (1 - e); q.pi = 0.14; q.cp = 0.16; q['ab' + O] = 1.05; q['sw' + O] = 0.4; apoyo(); }
  else { // sombrerito: la empeine por debajo y arriba; la mira pasar por encima
    const e = sm(0.12, 0.34, t); pie(L, [[0, s * 0.1], [0.06, 0], [0.18, 0.02 * s], [0.5, s * 0.12]], [[0, 0.1], [0.06, 0.13], [0.18, 0.52], [0.3, 0.35], [0.5, 0.1]], [[0, 0.24], [0.06, 0.48], [0.18, 0.66], [0.3, 0.42], [0.5, 0.05]]); q['fp' + L] = -0.35 * (1 - e); q.y = 0.95 - 0.04 * e; q.pi = mix(-0.14, 0.18, e); q.cp = mix(0.26, 0.05, e); q.hp = -0.5 * sm(0.05, 0.18, t); q.ro = m.d * 0.26 * e; q['ab' + O] = 1.15; q['sw' + O] = 0.5; q['ab' + L] = 0.8; q['sw' + L] = -0.4; apoyo(); }
  return blend(p, q, w);
}

/* ---------- EL RIVAL ---------- */
export const DEN = (A) => 0.62 + 0.36 * A; // cuánto tarda en recomponerse
export const tarda = (t, A, k) => (t <= 0 ? 1 : 1 - sm(k === 'cano' ? 0.42 : 0.36, k === 'cano' ? 0.8 : 0.74, t / DEN(A))); // mientras está picado, el cuerpo no alcanza a voltearse
// hacia dónde y cuánto pica. k: tipo de engaño · A: 0..1 · (x, z): hacia dónde lo mandó el engaño · (bx, bz): dónde está el que regatea, todo visto desde él
export function picado(o, t, A, k, x, z, bx, bz) {
  if (t <= 0) return o; const q = clamp(t / DEN(A), 0, 1), e = kf(q, [[0, 0], [0.17, 1], [0.34, 0.92], [0.58, 0], [1, 0]]), r = kf(q, [[0, 0], [0.3, 0], [0.54, 1], [0.76, 0.5], [1, 0]]), P = x > 0 ? 'I' : 'D', R = otro(P), ax = abs(x), bl = clamp(Math.atan2(bx, bz), -1, 1);
  const quieta = (k2) => { for (const L of 'ID') { o['fy' + L] = mix(o['fy' + L], 0.09, k2); o['fz' + L] = mix(o['fz' + L], L === P ? 0.07 : -0.07, k2); o['fx' + L] = mix(o['fx' + L], lado(L) * 0.17, k2); o['fp' + L] *= 1 - k2; } }, mol = (k2, f = 0) => { for (const [L, d] of [['I', 0], ['D', 2.4]]) { o['ab' + L] = mix(o['ab' + L], 1.15 + 0.25 * sin(q * 8 + d), k2); o['sw' + L] = mix(o['sw' + L], f + 0.6 * sin(q * 9 + d), k2); o['el' + L] = mix(o['el' + L], 0.45, k2); } };
  if (k === 'lado') { // PICÓ: carga la pierna del lado equivocado, el tronco se va; cuando se da cuenta quiere volver con las piernas cruzadas
    const h = sm(0.72, 1, A) * kf(q, [[0.16, 0], [0.32, 1], [0.44, 0.8], [0.62, 0]]); quieta(0.8 * min(1, A * 1.3) * max(e, r * 0.6));
    o.x += x * A * (0.24 * e - 0.06 * r); o.z += z * A * 0.14 * e; o.y -= A * (0.17 * e + 0.12 * r) + 0.17 * h; o.ro += x * A * (-0.42 * e + 0.34 * r); o.cr += x * A * (-0.12 * e - 0.1 * r); o.pi += A * (0.12 + z * 0.3) * e + 0.14 * A * r + 0.3 * h; o.cy += x * A * (0.3 * e) + bl * 0.45 * A * r; o.hy += x * 0.25 * A * e + bl * 0.55 * A * r; o.hp -= 0.12 * A * e;
    o['fx' + P] += x * A * 0.36 * max(e, 0.75 * r); o['fx' + R] += x * A * (0.06 * e + 0.3 * r); o['fz' + R] += 0.2 * A * r * ax; o['fy' + R] += 0.12 * A * ax * sin(PI * clamp((q - 0.32) / 0.26, 0, 1)); o['fp' + P] += 0.35 * A * r; mol(0.85 * min(1, A * 1.2) * max(e * 0.8, r));
    if (h > 0) { o['ab' + P] = mix(o['ab' + P], 0.5, h); o['sw' + P] = mix(o['sw' + P], 0.45, h); o['el' + P] = mix(o['el' + P], 0.08, h); } } // casi se cae: apoya la mano en el pasto
  else if (k === 'cano') { // cierra las rodillas tarde, mira entre las piernas y después se voltea a buscarla
    const c = kf(q, [[0, 0], [0.14, 1], [0.38, 0.85], [0.62, 0]]); quieta(0.85 * c); o.fxI = mix(o.fxI, 0.05, 0.8 * c); o.fxD = mix(o.fxD, -0.05, 0.8 * c); o.y -= 0.15 * c + 0.07 * r; o.pi += 0.2 * c; o.cp += 0.22 * c; o.hp += 0.4 * c; o.z -= 0.08 * c; for (const L of 'ID') { o['ab' + L] = mix(o['ab' + L], 0.3 + 0.7 * r, c); o['sw' + L] = mix(o['sw' + L], 0.6, c); o['el' + L] = mix(o['el' + L], 0.25, c); } o.cy += bl * 0.7 * r; o.hy += bl * 0.8 * r; }
  else if (k === 'som') { // la ve pasar por encima: se va para atrás con los brazos abiertos
    quieta(0.6 * e); o.pi -= 0.3 * A * e; o.cp -= 0.14 * e; o.hp -= 0.65 * e; o.z -= 0.12 * e; o.y -= 0.05 * e + 0.08 * r; o.fzD -= 0.24 * e; mol(0.9 * e, 0.4); o.cy += bl * 0.5 * r; o.hy += bl * 0.6 * r; }
  else if (k === 'freno') { // venía lanzado: frena con los talones, el cuerpo se le va
    quieta(0.75 * e); o.fzI += 0.3 * e; o.fzD += 0.12 * e; o.fpI -= 0.4 * e; o.y -= 0.17 * A * e; o.pi += A * (-0.26 * e + 0.32 * r); o.cp += 0.2 * e; mol(0.85 * A * e, 0.3); o.hy += bl * 0.5 * A * max(e, r); }
  else { // ruleta: mete la pierna y no encuentra nada
    const L = bx > 0 ? 'I' : 'D', s = lado(L), O = otro(L), c = kf(q, [[0, 0], [0.2, 1], [0.38, 0.8], [0.6, 0]]) * A; quieta(0.6 * c); o['fz' + L] = mix(o['fz' + L], clamp(bz, 0.35, 0.68), c); o['fx' + L] = mix(o['fx' + L], clamp(bx, s * 0.12 - 0.3, s * 0.12 + 0.3), c); o['fy' + L] += 0.07 * c; o['fp' + L] -= 0.3 * c; o['fz' + O] -= 0.2 * c; o.y -= 0.17 * c + 0.06 * A * r; o.pi += 0.05 * c + 0.2 * A * r; o.cp += 0.2 * c; o.ro -= s * 0.16 * c; mol(0.8 * c, 0.1); o.cy += bl * 0.5 * A * r; o.hy += bl * 0.6 * A * r; }
  return o;
}
// ¿qué tanto pica? def: defensa del rival · dr: regate del que la lleva · d: distancia
export const cuanto = (def, dr, d) => clamp(0.68 + (dr - def) / 130 - max(0, d - 1.5) * 0.16, 0.38, 1);
