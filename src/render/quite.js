// QUITES: qué le pasa al cuerpo cuando le roban el balón, le ganan el hombro, le meten la pierna o le pasa una barrida por debajo. Solo dibujo: quién gana lo decide el partido.
// Ejes de la pose: x = izquierda, z = adelante. (x, z) = hacia dónde lo manda el rival; (bx, bz) = dónde está el balón, vistos desde él
import { kf, sm, clamp, mix, otro, lado } from './poses.js';
const { sin, abs, max, min, PI } = Math;
export const DQ = { mete: 0.46, robado: 1.1, hombro: 1.15, firme: 0.5, rebota: 0.95, pagando: 0.9, tropieza: 1.12, salta: 0.74 };
const brazos = (o, k, f) => { for (const [L, d] of [['I', 0], ['D', 2.2]]) { const [sw, ab, el] = f(L, d); o['sw' + L] = mix(o['sw' + L], sw, k); o['ab' + L] = mix(o['ab' + L], ab, k); o['el' + L] = mix(o['el' + L], el, k); } };
const pie = (o, L, k, x, y, z, p = 0) => { o['fx' + L] = mix(o['fx' + L], x, k); o['fy' + L] = mix(o['fy' + L], y, k); o['fz' + L] = mix(o['fz' + L], z, k); o['fp' + L] = mix(o['fp' + L], p, k); };
// pasos cortos y rápidos de quien pierde el equilibrio: el pie va a buscar el piso hacia donde se cae el cuerpo
const pasitos = (o, t, k, x, z, T, L0, am = 0.3) => { const n = t / T, i = Math.floor(n), u = n - i, A = i % 2 ? otro(L0) : L0, B = otro(A), e = sm(0, 0.8, u); pie(o, A, k, lado(A) * 0.13 + x * am * mix(-0.4, 1, e), 0.09 + 0.17 * sin(PI * min(1, u / 0.8)), z * am * mix(-0.7, 1, e), 0.25 * (1 - e)); pie(o, B, k, lado(B) * 0.13 + x * am * mix(1, -0.4, u), 0.09 + 0.05 * sm(0.6, 1, u), z * am * mix(1, -0.7, u), 0.5 * sm(0.5, 1, u)); };
export function quitePose(o, k, t, A, x, z, bx, bz, L) {
  const T = DQ[k], w = sm(0, k === 'mete' ? 0.05 : 0.07, t) * (1 - sm(T - 0.2, T, t)), O = otro(L), s = lado(L), mira = clamp(Math.atan2(bx, bz), -1.2, 1.2), K = (...a) => kf(t, a), res = (t0, a) => (t <= t0 ? 0 : a * sin((t - t0) * 15) * Math.exp(-(t - t0) * 6.5)); if (w <= 0) return o; // res: el tronco se queda oscilando un poquito al recuperar
  if (k === 'mete') { // METE LA PIERNA: baja la cadera, estira la pierna hasta el balón y la trae hacia él
    const e = K([0, 0.6], [0.07, 1], [0.17, 0.95], [0.32, 0.25], [0.46, 0]), r = sm(0.16, 0.36, t); pie(o, L, w * max(e, 0.5), clamp(bx, s * 0.1 - 0.34, s * 0.1 + 0.34) * mix(1, 0.7, r), 0.11 + 0.05 * r, mix(clamp(bz, 0.4, 0.8), 0.24, r), -0.3 * e); pie(o, O, w * 0.8 * e, -s * 0.17, 0.09, -0.24, 0.35);
    o.y -= 0.17 * e * w; o.z += 0.1 * e * w; o.pi += (0.16 - 0.1 * r) * w; o.ya -= s * 0.32 * e * w; o.cy += s * 0.3 * e * w; o.cp += 0.16 * w; o.hp += 0.16 * w; brazos(o, w * 0.85, (Q) => (Q === L ? [-0.5 * e, 0.6, 0.5] : [0.7 * e, 0.85, 0.5])); }
  else if (k === 'robado') { // LE SACAN EL BALÓN: el pie se queda trabado, el cuerpo sigue de largo, busca el piso con dos pasos y se da vuelta a ver quién fue
    const q = 1 - sm(0.1, 0.2, t), g = K([0, 0], [0.1, 0.7], [0.24, 1], [0.44, 0.62], [0.64, 0.2], [0.9, 0]), v = sm(0.42, 0.72, t);
    if (q > 0) pie(o, L, w * q, clamp(bx, -0.25, 0.25), 0.13, 0.36, -0.35); pasitos(o, max(0, t - 0.1), w * (1 - q) * (1 - sm(0.62, 0.82, t)), x * 0.5, 1, 0.16, O, 0.4); o.pi += res(0.5, 0.2) * w; o.y -= abs(res(0.46, 0.09)) * w;
    o.pi += A * 0.6 * g * w; o.cp += (0.26 * g - 0.2 * K([0, 0], [0.07, 1], [0.2, 0])) * A * w; o.y -= A * (0.18 * g + 0.05 * v * (1 - v) * 4) * w; o.z += 0.12 * g * A * w; o.ro -= x * 0.24 * g * A * w; o.hp += (0.42 * g - 0.12 * v) * w; o.hy += mira * (0.3 * g + 0.6 * v) * w; o.cy += mira * 0.42 * v * w;
    brazos(o, w * max(g, 0.4 * v), (Q, d) => [mix(-0.75, 0.35, v) + 0.35 * sin(t * 15 + d), mix(1.15, 0.55, v), mix(0.35, 0.8, v)]); }
  else if (k === 'hombro') { // LE GANARON EL HOMBRO: sale despedido de costado, cruza las piernas para no caerse y queda mirando cómo se la llevan
    const g = K([0, 0.3], [0.11, 1], [0.34, 0.85], [0.6, 0.32], [0.95, 0]), v = sm(0.55, 0.82, t), P = x > 0 ? 'D' : 'I'; o.ro -= x * res(0.5, 0.2) * w; pasitos(o, t, w * (1 - sm(0.62, 0.8, t)), x, z * 0.6, 0.17, P, 0.42);
    o.ro -= x * A * (0.6 * g - 0.22 * K([0.3, 0], [0.46, 1], [0.66, 0])) * w; o.x += x * 0.13 * g * A * w; o.y -= A * 0.15 * g * w; o.pi += (z * 0.36 * g + 0.14 * v) * A * w; o.cr += x * A * 0.42 * K([0, 0], [0.07, 1], [0.24, -0.2], [0.4, 0]) * w; o.cy += (x * 0.32 * g + mira * 0.4 * v) * w; o.hy += (-x * 0.3 * g + mira * 0.55 * v) * w; o.hp += 0.14 * v * w;
    brazos(o, w * max(g, 0.5 * v), (Q, d) => { const a = lado(Q) === Math.sign(x); return [mix(0.3 * sin(t * 13 + d), -0.12, v), mix(a ? 1.55 : 0.85, 0.42, v), mix(0.25, 0.3, v)]; }); }
  else if (k === 'firme') { // AGUANTA: planta los pies y mete el hombro
    const g = K([0, 0.5], [0.09, 1], [0.26, 0.8], [0.5, 0]), P = x > 0 ? 'D' : 'I'; o.ro += x * 0.32 * g * w; o.x -= x * 0.1 * g * w; o.y -= 0.12 * g * w; o.cr += x * 0.1 * g * w; o.pi += 0.1 * g * w; o.hp += 0.1 * g * w; o['fx' + (P === 'I' ? 'D' : 'I')] += (P === 'I' ? -1 : 1) * 0.16 * g * w; // el rival está del lado contrario a donde empuja
    brazos(o, w * g * 0.9, (Q) => (Q === P ? [0.25, 0.75, 1.5] : [-0.25, 0.85, 0.7])); }
  else if (k === 'rebota') { // chocó contra una pared: se va para atrás con dos pasos y los brazos al aire
    const g = K([0, 0.3], [0.1, 1], [0.3, 0.75], [0.55, 0.1], [0.78, 0]), Z = z || -0.4; pasitos(o, t, w * (1 - sm(0.46, 0.6, t)), x, Z, 0.16, x > 0 ? 'I' : 'D', 0.34); o.pi += clamp(Z, -1, 1) * 0.4 * g * A * w; o.ro -= x * 0.4 * g * A * w; o.y -= 0.1 * g * w; o.hp += 0.3 * g * w; o.cp += 0.12 * g * w; brazos(o, w * g, (Q, d) => [0.75 + 0.5 * sin(t * 14 + d), 1.1, 0.4]); }
  else if (k === 'pagando') { // SE LA COMIÓ: estira la pierna a la nada, queda abierto casi en el piso y tiene que girar para volver
    const e = K([0, 0.5], [0.12, 1], [0.34, 0.85], [0.6, 0.15], [0.86, 0]), v = sm(0.32, 0.6, t); pie(o, L, w * e, s * 0.16 + clamp(bx, -0.2, 0.2), 0.1, 0.72, -0.45); pie(o, O, w * e, -s * 0.18, 0.13, -0.42, 0.8); o.y -= 0.33 * e * A * w; o.pi += (0.34 * e + 0.1 * v) * w; o.cp += 0.1 * e * w; o.hy += mira * 0.85 * v * w; o.cy += mira * 0.5 * v * w; o.hp -= 0.1 * e * w; o.ro += s * 0.14 * e * w;
    brazos(o, w * max(e, 0.3 * v), (Q) => (Q === O ? [mix(0.55, 0.1, v), mix(0.4, 0.3, v), 0.1] : [-0.6, 1.15, 0.3])); }
  else if (k === 'tropieza') { // LE TOCAN EL PIE: se va de bruces, corre inclinado para no caerse, casi apoya la mano y se endereza
    const g = K([0, 0.2], [0.14, 0.9], [0.38, 1], [0.66, 0.45], [0.95, 0]); if (t < 0.13) pie(o, L, w, s * 0.08, 0.3, -0.52, 1.1); pasitos(o, max(0, t - 0.1), w * sm(0.08, 0.15, t) * (1 - sm(0.76, 0.96, t)), x * 0.5, 1, 0.135, O, 0.42); o.pi += res(0.72, 0.22) * w;
    o.pi += A * 0.56 * g * w; o.cp += 0.24 * g * w; o.y -= A * 0.24 * g * w; o.z += 0.17 * g * A * w; o.hp -= 0.4 * g * w; o.ro -= x * 0.24 * g * w; brazos(o, w * min(1, g * 1.2), (Q, d) => (Q === O ? [mix(1.15, 0.8, sm(0.4, 0.6, t)), 0.3, 0.12] : [-0.5 + 0.7 * sin(t * 15), 1.2, 0.35])); }
  else if (k === 'salta') { // SALTA LA BARRIDA: rodilla arriba, la otra pierna recogida atrás, brazos para el equilibrio y cae amortiguando
    const u = clamp((t - 0.06) / 0.31, 0, 1), h = 0.27 * 4 * u * (1 - u) * A, c = K([0, 0.5], [0.06, 1.2], [0.14, 0]) + K([0.35, 0], [0.43, 1.35], [0.56, 0.5], [0.74, 0]), a = sin(PI * u); { const v = sm(0.45, 1, u), a2 = sm(0, 0.22, u) * (1 - sm(0.36, 0.54, t)); pie(o, L, w * a2, s * 0.1, 0.09 + h + mix(0.36, 0, v), mix(0.4, 0.5, v), -0.15); pie(o, O, w * a2, -s * 0.12, 0.09 + h + 0.2 * (1 - v), mix(-0.46, 0.1, v), mix(1.1, 0.2, v)); } if (a < 0.05 && t < 0.1) { o.fyI = max(0.09, o.fyI * (1 - w) + 0.09 * w); o.fyD = max(0.09, o.fyD * (1 - w) + 0.09 * w); }
    o.y += (h - 0.13 * c) * w; o.pi += (0.16 * a + 0.14 * c) * w; o.cp += 0.1 * a * w; o.hp += 0.24 * a * w; brazos(o, w * max(a, 0.5 * c), (Q) => [(Q === O ? 0.85 : -0.3) - 0.5 * c, 1.0 + 0.3 * a, 0.5]); if (t > 0.4) o.pi += res(0.4, 0.16) * w; }
  return o;
}
