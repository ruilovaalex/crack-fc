// FÍSICA DE JUGADORES "TIPO FIFA" (TUNE.fifa = 1).
// La idea del motor de impactos de FIFA 12: el resultado de un choque no se sortea; sale de cuánto pesa cada uno, a qué velocidad venían, por dónde le pegaron y qué tan bien parado estaba.
import { clamp, hyp } from './const.js';
import { TUNE } from './tune.js';

export const masa = (p) => 66 + p.at.phys * 0.22; // kg: de 73 (flojo) a 87 (ropero)
// TIPO DE ARRANQUE (como FIFA 23): 1 = explosivo (chico y hábil: sale disparado) · -1 = largo (grande: tarda pero no afloja) · 0 = parejo
export const tipoArranque = (at) => clamp(((at.drib ?? 50) - (at.phys ?? 50)) / 22, -1, 1);
// cuánto cambia la aceleración, el freno y el giro. sp = velocidad, eq = equilibrio (1 = firme, 0 = en el aire)
export function pesoFifa(a, sp, o) {
  const t = clamp(((o.drib ?? 50) - (o.phys ?? 50)) / 22, -1, 1), lanzado = clamp((sp - 2.5) / 3.5, 0, 1), eq = 0.45 + 0.55 * (o.eq ?? 1);
  a.up *= (1 + t * (0.38 - 0.66 * lanzado)) * eq; // el explosivo gana los primeros metros; el largo, la carrera
  a.brake *= (0.76 + t * 0.06) * eq;                       // frenar cuesta: a tope necesita un par de pasos
  a.turn *= (0.88 + t * 0.12) * (1 - 0.16 * lanzado) * eq;
  return a;
}
// a y c se tocan. (nx,nz) va de a hacia c; d = distancia, min = la que deberían tener. cae(p, v) y toca(p) avisan al partido.
export function choqueFifa(m, a, c, nx, nz, ov2, av) {
  const ma = masa(a), mc = masa(c), T = ma + mc, rival = a.t !== c.t;
  a.x -= nx * ov2 * mc / T; a.z -= nz * ov2 * mc / T; c.x += nx * ov2 * ma / T; c.z += nz * ov2 * ma / T; // al liviano lo corren más que al pesado
  const rx = c.vx - a.vx, rz = c.vz - a.vz, rv = rx * nx + rz * nz;
  if (rv < 0) { // se guarda el impulso de los dos: lo que pierde uno lo gana el otro
    const j = -rv * 1.12 * (rival ? 1 : 0.6), tx = rx - rv * nx, tz = rz - rv * nz, tm = hyp(tx, tz), f = tm > 0.1 ? Math.min(0.12 * j, tm * 0.3) / tm : 0;
    a.vx -= (nx * j - tx * f) * mc / T; a.vz -= (nz * j - tz * f) * mc / T; c.vx += (nx * j - tx * f) * ma / T; c.vz += (nz * j - tz * f) * ma / T;
    if (rival) { // primero siente el golpe el que está peor parado; si ese se cae, el otro solo trastabilla (nunca caen los dos)
      const dif = fuerza(a) - fuerza(c), A = () => golpe(m, a, c, j * mc / T, nx, nz, av), C = () => golpe(m, c, a, j * ma / T, -nx, -nz, av); if (dif < -0.01 || (dif < 0.01 && m.rng() < 0.5)) { A(); C(); } else { C(); A(); }
    }
  }
  // HOMBRO CON HOMBRO: corriendo a la par se van apoyando; el más fuerte le gana el lugar y el otro va perdiendo pie
  if (!rival || a.stun > 0 || c.stun > 0) return; const sa = hyp(a.vx, a.vz), sc = hyp(c.vx, c.vz); if (sa < 2.5 || sc < 2.5 || (a.vx * c.vx + a.vz * c.vz) / (sa * sc) < 0.6) return;
  const k = fuerza(a) - fuerza(c), g = clamp(k * 0.05, -0.16, 0.16); a.vx += nx * g; a.vz += nz * g; c.vx += nx * g; c.vz += nz * g;
  const p = k > 0 ? c : a, q = Math.abs(k) * 0.012; if (p.role !== 'POR') { p.eq = Math.max(0.4, (p.eq ?? 1) - q); const v = 1 - q * 0.35; p.vx *= v; p.vz *= v; }
}
const fuerza = (p) => p.at.phys / 40 + (p.sprinting ? 0.25 : 0) + (p.shAuto || p.shield > 0 ? 0.5 : 0) + ((p.eq ?? 1) - 1) * 0.8;
// lo que siente uno: J = cambio de velocidad (m/s) que le metió el otro
function golpe(m, p, q, J, nx, nz, av) {
  if (p.role === 'POR' || p.stun > 0 || p.slideT > 0 || p.y > 0.02 || m.fk || p.dodge > 0 || J < 1.1) return; // un roce no desequilibra a nadie
  const fx = nx * Math.cos(p.f) + nz * Math.sin(p.f), lado = -nx * Math.sin(p.f) + nz * Math.cos(p.f), firme = (p.shAuto || p.shield > 0 ? 0.7 : 1) * clamp(1.45 - p.at.phys / 125, 0.7, 1.2), dir = fx < -0.35 ? 1.35 : fx > 0.5 ? 0.92 : 1.08;
  p.f -= clamp(lado * J * 0.05, -0.4, 0.4); // de costado, lo gira
  const loVe = fx > 0.1 && m.ball.owner !== p.i && p.stbT <= 0, aguanta = loVe ? 0.68 + 0.32 * clamp((J - 5.5) / 2.2, 0, 1) : 1; // si lo ve venir y no está con el balón, pone el cuerpo; a toda velocidad ya no alcanza
  const antes = p.eq ?? 1, baja = (J - 0.8) * firme * dir * aguanta / 6.6; p.eq = Math.max(q.stun > 1.5 ? 0.12 : 0, antes - baja);
  if (baja > 0.45 && m.ball.owner === p.i && !m.ball.hold) { m.ball.vx -= nx * J * 0.5; m.ball.vz -= nz * J * 0.5; p.touchT = Math.max(p.touchT || 0, 0.2); }
  if (p.eq <= 0.02) { p.eq = 0.55; p.stbT = 0; p.stun = 1.6 + Math.min(0.4, J * 0.04); p.vx -= nx * J * 0.22; p.vz -= nz * J * 0.22; av.toca(p); av.cae(p, J * 2); }
  else if (p.eq < 0.5 && baja > 0.52 && p.stbT <= 0) { p.stbT = clamp(0.12 + (0.6 - p.eq) * 0.5, 0.12, 0.36); av.toca(p); }
}
export const recobra = (p, dt) => { if (p.eq < 1) p.eq = Math.min(1, p.eq + dt * (p.stbT > 0 ? 0.3 : 0.9) * (0.8 + p.at.phys / 300)); };
