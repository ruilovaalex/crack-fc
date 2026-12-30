// Constantes y utilidades compartidas por la simulación (sin DOM ni three.js).
import { pesoFifa } from './cuerpo.js';
import { TUNE } from './tune.js';
export const VERSION = '1.13.0';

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

// CAMBIO DE LADO: en el 2º tiempo los equipos atacan la otra portería (como en el fútbol real).
let FLIP = false;
export function setFlip(v) { FLIP = !!v; }
// +1 si el equipo t ataca hacia +x ahora mismo, -1 si ataca hacia -x
export const sgOf = (t) => ((t === 0) !== FLIP ? 1 : -1);
export const sideFlip = (m) => !!m && m.half >= 2;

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
  r.get = () => a; r.set = (v) => { a = v >>> 0; }; // para copiar el partido a otra PC
  return r;
}

// Multiplicador de un atributo 0..99 (60 ≈ 1.0).
export const statMul = (s) => 0.845 + clamp(s, 0, 99) / 400;
// Correr con peso: arrancar, frenar y girar no cuestan lo mismo. A más velocidad, más cuesta girar.
// v = {vx, vz}; o = { pace, drib, carrier, human }
export function runAcc(sp, o) {
  const st = o.stam == null ? 1 : o.stam;
  const up = (TUNE.runUp + (o.pace || 50) * TUNE.runUpPace) * (o.human ? 1.12 : 1) * (0.78 + 0.22 * st) * Math.max(0.3, 1 - sp * TUNE.pace / 9.5); // sale fuerte y le cuesta más llegar a tope · cansado arranca peor
  const brake = TUNE.brake * (o.human ? 1.08 : 1) * (o.jockey ? 1.2 : 1);
  const turn = Math.max(TUNE.turnMin, TUNE.turnBase - sp * 2.6) * (o.carrier ? 0.82 + (o.drib || 50) / 500 : 1) * (o.human ? 1.1 : 1) * (o.jockey ? 1.35 : 1);
  return TUNE.fifa ? pesoFifa({ up, brake, turn }, sp, o) : { up, brake, turn };
}
export function steer(v, tvx, tvz, dt, o) {
  const sp = Math.hypot(v.vx, v.vz), a = runAcc(sp, o);
  const ex = tvx - v.vx, ez = tvz - v.vz;
  if (sp < 0.4) { const el = Math.hypot(ex, ez); if (el > 0) { const s = Math.min(el, a.up * dt) / el; v.vx += ex * s; v.vz += ez * s; } return; }
  const ux = v.vx / sp, uz = v.vz / sp, par = ex * ux + ez * uz, px = ex - par * ux, pz = ez - par * uz, perp = Math.hypot(px, pz);
  // GIRO CON PESO: lanzado y cambiando mucho de rumbo, primero planta y frena; con menos velocidad ya puede salir para el otro lado
  let brk = a.brake, trn = a.turn;
  const tm = Math.hypot(tvx, tvz);
  if (TUNE.cutPlant && tm > 1 && sp > 4.5) {
    const cs = (tvx * ux + tvz * uz) / tm, cut = clamp((0.6 - cs) / 0.9, 0, 1) * clamp((sp - 4.5) / 3, 0, 1) * TUNE.cutPlant; // 0 = curva suave, 1 = media vuelta a tope
    trn *= 1 - 0.45 * cut; brk *= 1 + 0.12 * cut;
  }
  const ap = par > 0 ? Math.min(par, a.up * dt) : Math.max(par, -brk * dt);
  const sk = perp > 0 ? Math.min(perp, trn * dt) / perp : 0;
  v.vx += ux * ap + px * sk; v.vz += uz * ap + pz * sk;
}
