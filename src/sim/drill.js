// RETOS DE ENTRENAMIENTO: usa el mismo motor del partido, con pocos jugadores en cancha y una meta clara.
import { L, WD, GW, BR, clamp, hyp } from './const.js';
import { PH, setupPenalty } from './match.js';

export const DRILLS = {
  penales: { name: 'Penales', ico: '🎯', n: 5, medal: [3, 4, 5], unit: 'goles', help: 'Patea 5 penales. Apunta con las flechas y dispara.', role: 4 },
  falta: { name: 'Tiros libres', ico: '🧱', n: 5, medal: [1, 2, 3], unit: 'goles', help: '5 tiros libres con barrera. Mantén el tiro para pasarla por arriba.', role: 4 },
  mano: { name: 'Mano a mano', ico: '⚡', n: 5, medal: [2, 3, 5], unit: 'goles', help: 'Te persigue un defensa y sale el arquero. 8 segundos por jugada.', role: 4, t: 8 },
  volea: { name: 'Centros al área', ico: '🚀', n: 6, medal: [1, 2, 4], unit: 'goles', help: 'Te mandan centros: remata de cabeza, de volea o de chilena.', role: 4, t: 5 },
  eslalon: { name: 'Eslalon', ico: '🌀', n: 1, medal: [8, 12, 16], unit: 'aros', help: 'Lleva el balón por los aros amarillos. Tienes 40 segundos.', role: 4, t: 40 },
  atajar: { name: 'Bajo los tres palos', ico: '🧤', n: 6, medal: [3, 4, 5], unit: 'atajadas', help: 'Eres el arquero: muévete de lado y tírate con la barrida.', role: 0 },
};
export const medalOf = (k, s) => { const d = DRILLS[k]; let m = 0; if (d) for (let i = 0; i < 3; i++) if (s >= d.medal[i]) m = i + 1; return m; };

const RUN = { penales: [4, 5], falta: [4, 5, 6, 7, 8], mano: [4, 5, 6], volea: [2, 4, 5, 6], eslalon: [4], atajar: [0, 9] };
export function drillInit(m) {
  const kind = m.cfg.drill; if (!DRILLS[kind]) return;
  m.drill = { kind, i: -1, score: 0, left: 0, st: 'set', shot: 0, res: [], tg: null };
  m.dogAt = -1; m.dtAt = -1; m.rainAt2 = false; m.vuvu = false; m.varN = 9; m.gfDone = true; m.gpDone = 9;
}
const place = (p, x, z, f) => { p.x = x; p.z = z; p.vx = p.vz = 0; p.f = f; p.stun = 0; p.outT = 0; p.slideT = p.recT = p.diveT = p.dashT = 0; p.stam = 1; p.chg = 0; p.chgT = 0; p.intent = null; p.ai.ch = null; p.ai.t = 0.3; };
export function drillSet(m) { // acomoda el siguiente intento
  const D = m.drill, b = m.ball, r = m.rng, on = RUN[D.kind]; D.i++; D.st = 'set'; D.shot = 0; D.goal = false; D.left = DRILLS[D.kind].t || 9;
  for (const p of m.P) if (!on.includes(p.i)) { p.outT = 1e6; p.human = false; }
  const me = m.P[on[0] === 0 ? 0 : 4], gk = m.P[5]; m.ph = PH.KICK; m.kc = D.i ? 0.9 : 1.6; m.celeb = -1; m.fk = null; m.wall = null; m.half = 1; m.golden = false; m.lastPass = null;
  Object.assign(b, { y: BR, vx: 0, vy: 0, vz: 0, spin: 0, top: 0, cross: null, hold: false, holdT: 0, noPick: 0, passTo: -1, passT: 0, shot: null, owner: me.i, lastTouch: me.i });
  if (D.kind === 'atajar') { place(me, -L + 0.4, 0, 0); place(m.P[9], -L + 5.6, 0, Math.PI); b.x = -L + 4.5; b.z = 0; b.owner = 9; b.lastTouch = 9; }
  else {
    if (D.kind !== 'eslalon') place(gk, L - 1, 0, Math.PI);
    let x = 8, z = 0;
    if (D.kind === 'penales') x = L - 5.4;
    if (D.kind === 'falta') { x = L - 11 - r() * 5; z = (r() * 2 - 1) * 8; }
    if (D.kind === 'mano') { x = 2 + r() * 4; z = (r() * 2 - 1) * 7; place(m.P[6], x - 4.2, z + (r() < 0.5 ? -2 : 2), 0); }
    if (D.kind === 'volea') { x = L - 8 - r() * 2; z = (r() * 2 - 1) * 2; const s = r() < 0.5 ? -1 : 1, c = m.P[2]; place(c, L - 7 - r() * 4, s * (WD - 2.5), -s * Math.PI / 2); place(m.P[6], L - 6, -s * 2.5, 0); D.side = s; }
    if (D.kind === 'eslalon') { x = 0; z = 0; D.tg = gate(m, 0, 0); }
    place(me, x, z, Math.atan2(-z, L - x)); b.x = x + Math.cos(me.f) * 0.8; b.z = z + Math.sin(me.f) * 0.8;
    if (D.kind === 'volea') { b.owner = 2; b.lastTouch = 2; b.x = m.P[2].x; b.z = m.P[2].z - D.side * 0.7; }
    if (D.kind === 'falta') { const dx = L - x, dz = -z, d = hyp(dx, dz), ux = dx / d, uz = dz / d; [6, 7, 8].forEach((i, k) => place(m.P[i], x + ux * 5.6 - uz * (k - 1) * 1.05, z + uz * 5.6 + ux * (k - 1) * 1.05, Math.atan2(-uz, -ux))); }
  }
  m.wd = { x: b.x, z: b.z, t: 0 };
}
const gate = (m, x, z) => { let a, c, i = 0; do { a = (m.rng() * 2 - 1) * (L - 6); c = (m.rng() * 2 - 1) * (WD - 4); } while ((hyp(a - x, c - z) < 8 || hyp(a - x, c - z) > 17) && i++ < 60); return [a, c]; };
export function drillGo(m) { // suena el silbato
  const D = m.drill, b = m.ball; D.st = 'go';
  if (D.kind === 'penales') { setupPenalty(m, m.P[4], 1); m.fk.t = 8; }
  if (D.kind === 'atajar') setupPenalty(m, m.P[9], 0);
  if (D.kind === 'falta') { m.fk = { t: 9, i: 4 }; m.P[4].steal = 9; }
  if (D.kind === 'volea') { const me = m.P[4], T = 1.15, x = me.x + 1.4, z = me.z; Object.assign(b, { owner: -1, vx: (x - b.x) / T, vz: (z - b.z) / T, vy: 22 * T / 2 + 1.1, noPick: 0.2, passTo: 4, cross: { at: m.elapsed, t: 0 }, lastTouch: 2 }); }
}
function endTry(m, ok) {
  const D = m.drill; if (D.st !== 'go') return; D.st = 'end'; D.wait = ok ? 1.9 : 1.2; if (ok && D.kind !== 'eslalon') D.score++; D.res.push(ok ? 1 : 0); if (m.ph === PH.PLAY && D.kind !== 'eslalon') m.ev.push({ k: 'msg', s: ok ? '✅ ¡Bien!' : D.kind === 'atajar' ? '😣 ¡Gol de ellos!' : '❌ Se perdió', t: ok ? 0 : 1 });
}
export function drillGoal(m, team) { const D = m.drill; endTry(m, D.kind === 'atajar' ? false : team === 0); m.gT = 99; }
// devuelve true cuando se acabó el reto
export function drillStep(m, dt) {
  const D = m.drill, b = m.ball, spec = DRILLS[D.kind];
  if (D.st === 'end') { D.wait -= dt; if (D.wait <= 0) { if (D.i + 1 >= spec.n) return true; drillSet(m); } return false; }
  if (D.st !== 'go' || m.ph !== PH.PLAY) return false;
  D.left -= dt; m.time = Math.max(0, D.left);
  if (D.kind === 'eslalon') { const p = m.P[4]; if (b.owner === 4 && hyp(b.x - D.tg[0], b.z - D.tg[1]) < 1.5) { D.score++; m.ev.push({ k: 'gate', n: D.score }); D.tg = gate(m, p.x, p.z); } if (D.left <= 0) endTry(m, D.score > 0); return false; }
  const foe = D.kind === 'atajar' ? 0 : 1, own = b.owner >= 0 ? m.P[b.owner] : null, sp = hyp(b.vx, b.vz), taken = !m.fk && b.owner < 0;
  if (own && own.t === foe && !m.fk) { endTry(m, D.kind === 'atajar'); return false; }
  if (taken && b.shot) D.shot += dt; else if (taken && D.kind !== 'mano') D.shot += dt * (sp < 3 ? 1.6 : 0.7);
  if (D.shot > 2.6 || D.left <= 0) endTry(m, D.kind === 'atajar');
  return false;
}
export const drillView = (m) => (m.drill ? { ...DRILLS[m.drill.kind], kind: m.drill.kind, i: Math.min(m.drill.i + 1, DRILLS[m.drill.kind].n), score: m.drill.score, res: m.drill.res } : null);
