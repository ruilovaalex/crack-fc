// CHOQUES Y BARRIDAS: cómo reacciona el cuerpo cuando un jugador toca a otro. Es solo dibujo: quién gana el balón, las faltas y las caídas las decide el partido.
// Ejes de la pose: x = izquierda, z = adelante. (x, z) es un vector de largo 1 visto desde el jugador.
import { pose, kf, sm, clamp, mix, otro, lado } from './poses.js';
const { sin, abs } = Math;
export const DCH = (A) => 0.46 + 0.42 * A; // cuánto dura la reacción
// EMPUJÓN: el golpe entra por el tronco, la cabeza llega tarde, abre los brazos y da un paso largo hacia donde lo mandaron. A: fuerza 0..1 · (x,z): hacia dónde lo empujan · pie: lo tocaron abajo
export function empujon(o, t, A, x, z, pie) {
  const q = clamp(t / DCH(A), 0, 1), e = kf(q, [[0, 0], [0.14, 1], [0.38, 0.8], [0.72, 0.22], [1, 0]]), lat = kf(q, [[0, 0], [0.09, 1], [0.27, -0.3], [0.48, 0]]), P = x > 0 ? 'I' : 'D', R = otro(P), ax = abs(x);
  o.pi += z * A * (z > 0 ? (pie ? 0.72 : 0.6) : 0.42) * e; o.ro -= x * A * 0.55 * e; o.cp += z * A * (0.18 * e - 0.46 * lat); o.cr += x * A * 0.38 * lat; o.cy += x * A * 0.5 * e;
  o.hp -= z * A * (0.45 * lat + (z > 0 ? 0.3 * e : -0.2 * e)); o.hy -= x * A * 0.3 * e; o.y -= A * (0.05 + 0.11 * A) * e; o.x += x * 0.15 * A * e; o.z += z * 0.13 * A * e;
  o['fx' + P] += x * 0.38 * A * e; o['fx' + R] += x * 0.08 * A * e; for (const L of 'ID') { o['fz' + L] += z * (o['fz' + L] * z > 0 ? 0.3 : 0.06) * A * e; o['fy' + L] += (pie ? 0.1 : 0.03) * A * lat * (lat > 0 ? 1 : 0); }
  for (const [L, d] of [['I', 0], ['D', 2.3]]) { const k = A * e; o['ab' + L] += k * 1.05; o['sw' + L] = mix(o['sw' + L], -z * 0.45 + 0.6 * sin(q * 9 + d), 0.75 * k); o['el' + L] = mix(o['el' + L], 0.5, 0.75 * k); }
  if (ax > 0.45) { const k = ax * (1 - sm(0.3, 0.7, q)) * Math.min(1, A * 1.6) * sm(0, 0.1, q); o['el' + R] = mix(o['el' + R], 1.45, k * 0.8); o['sw' + R] = mix(o['sw' + R], 0.35, k * 0.8); } // el brazo del lado del rival queda doblado entre los dos
  return o;
}
// FORCEJEO: van pegados. (x,z): hacia dónde está el rival · w: 0..1 · tiene: lleva el balón (lo protege) o lo persigue (apoya las manos)
export function forcejeo(o, t, w, x, z, tiene) {
  const R = x > 0 ? 'I' : 'D', ax = abs(x), v = w * (0.9 + 0.1 * sin(t * 11)); o.ro -= x * 0.3 * v; o.pi += z * (z > 0 ? 0.17 : 0.2) * v; o.x += x * 0.1 * w; o.y -= 0.055 * w; o.cy -= x * 0.16 * v; o.hp += 0.05 * w;
  { const k = w * ax; o['ab' + R] = mix(o['ab' + R], 0.62, k); o['el' + R] = mix(o['el' + R], 1.25, k * 0.8); o['sw' + R] = mix(o['sw' + R], tiene ? -0.1 : 0.45, k * 0.7); const O = otro(R); o['ab' + O] += 0.3 * k; } // hombro con hombro
  if (tiene && z < 0) { const k = -z * w; for (const L of 'ID') { o['ab' + L] = mix(o['ab' + L], 0.95, k); o['sw' + L] = mix(o['sw' + L], -0.35, k * 0.7); o['el' + L] = mix(o['el' + L], 0.7, k * 0.7); } o.y -= 0.05 * k; o.z -= 0.05 * k; } // de espaldas: baja la cadera y abre los brazos
  if (!tiene && z > 0) { const k = z * w; for (const [L, a] of [['I', 1.05], ['D', 0.8]]) { o['sw' + L] = mix(o['sw' + L], a, k * 0.75); o['el' + L] = mix(o['el' + L], 0.75, k * 0.75); o['ab' + L] = mix(o['ab' + L], 0.2, k * 0.75); } } // por detrás: las manos en la espalda
  return o;
}
// BARRIDA: baja la cadera, se desliza sobre el muslo de la pierna doblada y estira la otra a ras del pasto; una mano se apoya atrás. t: segundos · b: balón · h: desde que lo tocó (-1 = todavía no)
export function barridaPose(t, b, L, h) {
  const O = otro(L), s = lado(L), r = pose({}), bx = clamp(b.x, -0.28, 0.28), g = h < 0 ? 0 : sm(0, 0.13, h);
  r.y = kf(t, [[0, 0.86], [0.09, 0.58], [0.19, 0.24], [0.28, 0.15], [0.8, 0.15]]); r.z = kf(t, [[0, 0], [0.1, -0.08], [0.25, -0.16], [0.8, -0.18]]);
  r.pi = kf(t, [[0, 0.05], [0.09, -0.3], [0.22, -0.85], [0.4, -1.0], [0.8, -0.85]]); r.ro = s * kf(t, [[0, 0.05], [0.1, 0.3], [0.25, 0.72], [0.8, 0.62]]); r.ya = s * (0.3 * sm(0.05, 0.25, t) - 0.25 * g);
  const px = mix(mix(s * 0.1, bx, 0.7), -s * 0.24, g); r['fx' + L] = kf(t, [[0, s * 0.12], [0.1, px], [0.8, px]]); r['fz' + L] = kf(t, [[0, 0.2], [0.09, 0.52], [0.2, 0.68], [0.8, 0.64]]) - 0.05 * g; r['fy' + L] = kf(t, [[0, 0.2], [0.09, 0.24], [0.2, 0.14], [0.8, 0.12]]); r['fp' + L] = kf(t, [[0, 0], [0.12, -0.5], [0.3, -0.75], [0.8, -0.7]]); // la que va al balón, a ras del pasto
  r['fx' + O] = kf(t, [[0, -s * 0.12], [0.2, -s * 0.06], [0.8, -s * 0.04]]); r['fz' + O] = kf(t, [[0, -0.3], [0.1, -0.1], [0.24, 0.17], [0.8, 0.18]]); r['fy' + O] = kf(t, [[0, 0.12], [0.1, 0.16], [0.24, 0.1], [0.8, 0.1]]); r['fp' + O] = kf(t, [[0, 0.5], [0.2, 0.9], [0.8, 0.9]]); // la doblada, debajo
  r.cp = kf(t, [[0, 0.1], [0.2, 0.32], [0.8, 0.38]]); r.cr = -r.ro * 0.35; r.cy = -r.ya * 0.6; r.hp = kf(t, [[0, 0], [0.2, 0.42], [0.8, 0.4]]); r.hy = -r.ya * 0.4;
  r['sw' + O] = kf(t, [[0, 0.3], [0.1, -0.5], [0.24, -0.95], [0.8, -0.85]]); r['ab' + O] = kf(t, [[0, 0.3], [0.12, 0.8], [0.8, 0.55]]); r['el' + O] = kf(t, [[0, 0.8], [0.2, 0.2], [0.8, 0.35]]); // la mano de apoyo
  r['sw' + L] = kf(t, [[0, -0.4], [0.12, 0.3], [0.8, 0.1]]); r['ab' + L] = kf(t, [[0, 0.4], [0.14, 1.35], [0.5, 1.15], [0.8, 0.8]]); r['el' + L] = 0.45; return r;
}
// ¿qué tan fuerte lo siente? c: velocidad de acercamiento · mio, suyo: físico de cada uno (0-99)
export const fuerza = (c, mio, suyo, mismo) => clamp((c * clamp(0.5 + (suyo - mio) / 160, 0.28, 0.74) * 2 * (mismo ? 0.65 : 1) - 0.6) / 6.6, 0, 1);
