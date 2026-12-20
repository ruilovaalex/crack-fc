// Constantes y utilidades compartidas por la simulación (sin DOM ni three.js).
export const VERSION = '1.0.0';

// Cancha (metros). x = largo (el equipo 0 ataca hacia +x), z = ancho.
export const L = 28;          // medio largo
export const WD = 17;         // medio ancho
export const GW = 3.4;        // medio ancho de la portería
export const GHT = 2.3;       // alto del travesaño
export const GD = 2.2;        // profundidad de la red
export const BR = 0.3;        // radio del balón
export const PRD = 0.5;       // radio del cuerpo del jugador
export const AREA_X = 6.5;    // profundidad del área (manos del portero)
export const AREA_Z = 8;      // medio ancho del área
export const GRAV = 22;

// 5 vs 5: portero, defensa, dos medios y delantero (rombo 1-2-1).
export const ROLES = ['POR', 'DEF', 'MED', 'MED', 'DEL'];
export const ROLE_NAMES = { POR: 'Portero', DEF: 'Defensa', MED: 'Medio', DEL: 'Delantero' };
// Posición base de cada puesto para el equipo que ataca hacia +x.
export const HOME = [
  [-(L - 1.6), 0],
  [-L * 0.55, 0],
  [-L * 0.2, -7.5],
  [-L * 0.2, 7.5],
  [L * 0.05, 0],
];

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const hyp = Math.hypot;
export function adiff(a, b) {
  let d = b - a;
  if (!Number.isFinite(d)) return 0;
  d = ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  return d;
}
export const fin = (v) => Number.isFinite(v);

// Generador aleatorio con semilla (mulberry32): cada partido se puede reproducir igual.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (a0, b0) => a0 + (b0 - a0) * r();
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  return r;
}

// Multiplicador de un atributo 0..99 (60 ≈ 1.0).
export const statMul = (s) => 0.88 + clamp(s, 0, 99) / 500;
