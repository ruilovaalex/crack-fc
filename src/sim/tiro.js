// EL TIRO Y LA RED DE LA BETA. Vuelo real: 9,81 de gravedad, el aire frena según la velocidad y el balón sale apuntado a una altura del arco.
import { L, GW, GHT, BR, clamp, hyp } from './const.js';
import { TUNE } from './tune.js';
const AIRE = 0.0133; // freno del aire de un balón de 430 g y 22 cm (por metro recorrido)
// un paso de vuelo. o = { x, y, z, vx, vy, vz, spin, top }; sirve para el balón de verdad, para apuntar y para que el arquero calcule
export function volar(o, h, aire = 0.06) {
  const hs = hyp(o.vx, o.vz);
  o.vy -= (9.81 / (TUNE.pace * TUNE.pace) + (o.top || 0) * 0.16 * hs) * h; o.x += o.vx * h; o.y += o.vy * h; o.z += o.vz * h;
  const k = Math.max(0, 1 - AIRE * (aire / 0.06) * hyp(o.vx, o.vy, o.vz) * h); o.vx *= k; o.vy *= k; o.vz *= k;
  if (Math.abs(o.spin || 0) > 0.01) { const vx = o.vx; o.vx -= o.vz * o.spin * 0.65 * h; o.vz += vx * o.spin * 0.65 * h; o.spin *= Math.exp(-0.45 * h); }
  if (o.top) o.top *= Math.exp(-0.4 * h);
}
// busca la dirección de salida para que, con curva y todo, el balón pase por (tx, ty, tz)
export function apuntar(b, tx, ty, tz, sp, spin, top, aire) {
  const dx = tx - b.x, dz = tz - b.z, D = Math.max(0.5, hyp(dx, dz)), a0 = Math.atan2(dz, dx), cs = dx / D, sn = dz / D; let a = a0, e = Math.atan2(ty - b.y, D) + 0.03;
  for (let i = 0; i < 9; i++) {
    const o = { x: b.x, y: b.y, z: b.z, vx: Math.cos(a) * Math.cos(e) * sp, vz: Math.sin(a) * Math.cos(e) * sp, vy: Math.sin(e) * sp, spin, top }; let d = 0, n = 0, px = o.x, py = o.y, pz = o.z, pd = 0;
    while (d < D && n++ < 200) { px = o.x; py = o.y; pz = o.z; pd = d; volar(o, 1 / 60, aire); d = (o.x - b.x) * cs + (o.z - b.z) * sn; if (d <= pd) break; }
    const q = d > pd ? clamp((D - pd) / (d - pd), 0, 1) : 1, y = py + (o.y - py) * q, lat = -(px + (o.x - px) * q - b.x) * sn + (pz + (o.z - pz) * q - b.z) * cs;
    a -= Math.atan2(lat, D) * 0.9; e = clamp(e + (ty - y) / D * 0.85, -0.12, 0.66);
  }
  return { a, vx: Math.cos(a) * Math.cos(e) * sp, vz: Math.sin(a) * Math.cos(e) * sp, vy: Math.sin(e) * sp };
}
// CÓMO RUEDA: el pasto lo frena un poco siempre (por eso se detiene de verdad) y bastante más cuando va rápido. fr = 1 en cancha normal.
export const frenoRueda = (v, fr) => fr * (0.75 + 0.42 * v + 0.012 * v * v);
export function rodar(b, dt, fr) { const v = hyp(b.vx, b.vz); if (v < 1e-3) { b.vx = b.vz = 0; return; } const k = Math.max(0, v - frenoRueda(v, fr) * dt) / v; b.vx *= k; b.vz *= k; }
// cuánto tarda en recorrer d metros rodando (Infinity si se para antes)
export function tardaRueda(v, d, fr) { const h = 1 / 30; let x = 0, t = 0; while (x < d) { const v1 = v - frenoRueda(v, fr) * h; if (v1 <= 0.05 || t > 6) return Infinity; const s = (v + v1) / 2 * h; if (x + s >= d) return t + h * (d - x) / s; x += s; t += h; v = v1; } return t; }
// con qué fuerza hay que darle para que llegue en T segundos
export function fuerzaRueda(d, T, fr) { let a = 1, z = 34; for (let i = 0; i < 14; i++) { const v = (a + z) / 2; if (tardaRueda(v, d, fr) > T) a = v; else z = v; } return (a + z) / 2; }
// EL BALÓN CHOCA CON UN CUERPO: rebota según por dónde le pegó y según cómo venían los dos. e = cuánto rebota, roce = cuánto pierde al rozar. Devuelve la fuerza del golpe (0 = ya se alejaba)
export function rebota(b, p, e, roce) { const dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz) || 1, nx = dx / d, nz = dz / d, rx = b.vx - p.vx, rz = b.vz - p.vz, vn = rx * nx + rz * nz; if (vn >= 0) return 0; const tx = rx - vn * nx, tz = rz - vn * nz; b.vx = p.vx + tx * (1 - roce) - e * vn * nx; b.vz = p.vz + tz * (1 - roce) - e * vn * nz; return -vn; }
// PENAL: a qué altura del arco va según la fuerza (a tope puede irse arriba) y lo que dura la carrera hasta el balón
export const penAlto = (c) => 0.3 + 1.95 * clamp(c, 0, 1) ** 1.6, PEN_RUN = 0.72;
// LA RED: cuatro paños (fondo inclinado, dos lados y techo) que ceden, frenan el balón y lo dejan caer
export const RT = 0.9, RB = 2.0, RP = 0.16; // hondo arriba, hondo abajo, radio del balón que se ve
const I = Math.atan2(RB - RT, GHT), P = [[Math.cos(I), Math.sin(I), 0, RT, GHT, 0], [0, 0, 1, 0, 0, GW], [0, 0, -1, 0, 0, -GW], [0, 1, 0, 0, GHT, 0]];
export function frenaRed(b, sd, dt) { // sd = lado del arco; devuelve con qué fuerza entró en la red
  let hit = 0; const z = TUNE.pace, h = dt / 2;
  for (let s = 0; s < 2; s++) for (const [nx, ny, nz, px, py, pz] of P) {
    const d = (sd * b.x - L - px) * nx + (b.y - py) * ny + (b.z - pz) * nz + RP; if (d <= 0) continue;
    const vn = sd * b.vx * nx + b.vy * ny + b.vz * nz, ac = -(Math.min(d, 1.2) * 420 + 700 * Math.max(0, d - 0.55)) / (z * z) - (vn > 0 ? 2.5 : 14) / z * vn, k = 1 - 3.5 / z * h;
    hit = Math.max(hit, vn); b.vx = (b.vx + sd * nx * ac * h) * k; b.vy = (b.vy + ny * ac * h) * k; b.vz = (b.vz + nz * ac * h) * k; b.spin *= 0.8; b.top *= 0.8;
  }
  if (sd * b.vx < 0) b.vx = sd * Math.max(-3, sd * b.vx) * Math.exp(-5 * dt); // lo que devuelve la red es poco: el balón se queda dentro
  const x = sd * b.x - L; if (x > 2.7) { b.x = sd * (L + 2.7); b.vx *= -0.1; } if (Math.abs(b.z) > GW + 0.7) { b.z = Math.sign(b.z) * (GW + 0.7); b.vz *= -0.1; } if (b.y > GHT + 0.6) { b.y = GHT + 0.6; b.vy = Math.min(0, b.vy); }
  return hit;
}
// LA ESTIRADA DEL ARQUERO: por dónde y cuándo pasa el balón junto a él, y cómo se acomoda el cuerpo para que lleguen las manos (lo usan la simulación y el dibujo)
export function cruce(b, x) {
  const o = { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, spin: b.spin || 0, top: b.top || 0 }, sg = Math.sign(x - b.x) || 1; let t = 0;
  if (sg * b.vx < 2) return { z: b.z, y: b.y, t: 9 };
  while (sg * (x - o.x) > 0 && t < 1.2) { volar(o, 1 / 60); if (o.y < BR) { o.y = BR; o.vy = o.vy < -1.6 ? -o.vy * 0.6 : 0; } t += 1 / 60; }
  return { z: o.z, y: o.y, t };
}
export const vuelco = (y) => clamp(1.5 - (y - 0.5) * 0.42, 0.8, 1.5), alza = (y) => clamp(0.1 + (y - 0.5) * 0.35, 0.08, 0.6), ATRAS = 0.35; // cuánto se acuesta y se eleva según la altura del balón
export const alcance = (y) => Math.sin(vuelco(y)) * 1.95 - ATRAS; // hasta dónde llegan las manos de lado, sin contar el vuelo
