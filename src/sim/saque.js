// ESPACIO AL ARQUERO: en el saque de arco, y mientras tiene el balón en las manos, los rivales esperan fuera del área.
// Sigue cerrada un momento después de soltarla, hasta que el balón sale del área o lo toca otro.
import { L, AREA_X, AREA_Z, sgOf } from './const.js';
const AX = AREA_X + 1, AZ = AREA_Z + 0.6, LIBRE = 1.4;
const lado = (t) => -sgOf(t); // de qué lado está el arco del equipo t
const dentro = (t, x, z, ax = AX, az = AZ) => L - lado(t) * x < ax && Math.abs(z) < az;

// anota en m.cerr el equipo que tiene el área cerrada (-1: ninguno). La calcula el anfitrión y viaja en la foto del partido
export function cierra(m, dt, play) {
  const b = m.ball, o = b.owner >= 0 ? m.P[b.owner] : null; let t = -1;
  if (!play || m.drill || m.tanda || m.fk || m.fight) m.saq = null;
  else if (m.out) t = m.out.team;
  else if (o && b.hold && o.role === 'POR') { t = o.t; m.saq = { t, i: o.i, s: LIBRE }; }
  else if (m.saq) { const q = m.saq; q.s -= dt; if (q.s <= 0 || o || b.lastTouch !== q.i || !dentro(q.t, b.x, b.z, AREA_X, AREA_Z)) m.saq = null; else t = q.t; }
  m.cerr = t;
}
// ¿este jugador está metido donde no puede? Los del mismo equipo que el arquero pueden estar
export const estorba = (m, p) => m.cerr >= 0 && p.t !== m.cerr && !(p.outT > 0) && dentro(m.cerr, p.x, p.z);
// por dónde sale: por el borde más cercano
export function salida(m, p) { const s = lado(m.cerr), fx = AX - (L - s * p.x), fz = AZ - Math.abs(p.z); return fx <= fz ? [-s, 0] : [0, p.z < 0 ? -1 : 1]; }
// el que estaba afuera no pasa de la línea (x0, z0: dónde estaba). q: jugador o su predicción
export function frenaBorde(m, t, q, x0, z0) {
  if (!(m.cerr >= 0) || t === m.cerr || !dentro(m.cerr, q.x, q.z) || dentro(m.cerr, x0, z0)) return;
  const s = lado(m.cerr);
  if (L - s * x0 >= AX) { q.x = s * (L - AX - 0.01); if (q.vx * s > 0) q.vx = 0; } else { const g = z0 < 0 ? -1 : 1; q.z = g * (AZ + 0.01); if (q.vz * g < 0) q.vz = 0; }
}
