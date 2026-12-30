// TANDA DE PENALES: se patea de verdad, uno por uno. Primero los jugadores humanos, luego los bots por puntería.
import { L, BR, clamp } from './const.js';
import { PH, setupPenalty } from './match.js';

const ev = (m, e) => m.ev.push(e);
export function tandaInit(m) {
  const S = [0, 1].map((t) => { const A = m.P.filter((p) => p.t === t && !(p.outT > 0)), F = A.filter((p) => p.role !== 'POR'); return (F.length ? F : A.length ? A : m.P.filter((p) => p.t === t)).sort((a, b) => (b.ctl ? 1 : 0) - (a.ctl ? 1 : 0) || b.at.shot - a.at.shot).map((p) => p.i); });
  m.tanda = { st: 'set', i: -1, k: -1, g: -1, sh: 0, wait: 0, S }; m.pens = { sc: [0, 0], seq: [] };
  m.dog = null; m.fight = null; m.out = null; m.fk = null; m.wall = null; m.slowT = 0;
  ev(m, { k: 'whistle' }); ev(m, { k: 'tanda' }); tandaSet(m);
}
function tandaSet(m) { // acomoda el siguiente tiro
  const D = m.tanda, b = m.ball; D.i++; D.st = 'set'; D.sh = 0; const t = D.i % 2, S = D.S[t];
  let k = m.P[S[(D.i >> 1) % S.length]]; for (let n = 0; n < S.length && k.outT > 0; n++) k = m.P[S[((D.i >> 1) + n) % S.length]];
  const g = m.P.find((p) => p.t !== t && p.role === 'POR') || m.P.find((p) => p.t !== t); D.k = k.i; D.g = g.i;
  let c = 0; for (const p of m.P) { p.vx = p.vz = 0; p.stun = 0; p.slideT = p.recT = p.diveT = p.dashT = p.tackleT = 0; p.chg = 0; p.chgT = 0; p.intent = null; p.stam = 1; if (p.outT > 0) continue; p.x = (p.t ? 1 : -1) * 1.1; p.z = -7 + (c++) * 1.6; p.f = 0; }
  Object.assign(b, { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, top: 0, cross: null, owner: -1, hold: false, holdT: 0, noPick: 0, passTo: -1, passT: 0, shot: null });
  m.ph = PH.KICK; m.kc = D.i ? 0.25 : 1.8; m.celeb = -1; m.fk = null; m.wd = { x: 0, z: 0, t: 0 };
  if (D.i) { m.kc = 0; m.ph = PH.PLAY; tandaGo(m); }
}
export function tandaGo(m) {
  const D = m.tanda, k = m.P[D.k]; D.st = 'go'; setupPenalty(m, k, 1 - k.t);
  for (const p of m.P) if (p.i !== D.k && p.i !== D.g && !(p.outT > 0)) p.f = m.fk.gx > 0 ? 0 : Math.PI;
  if (!k.human) { m.fk.t = 4; k.steal = 4; m.fk.bt = 1.6 + m.rng() * 0.6; } else { m.fk.t = 9; k.steal = 9; }
  ev(m, { k: 'msg', s: '🎯 Patea ' + k.name, t: k.t });
}
export const tandaOn = (m, p) => { const D = m.tanda; return p.i === D.g || (p.i === D.k && !!m.fk); }; // solo juegan el que patea y el arquero; sin rebotes
function end(m, ok, how) {
  const D = m.tanda; if (D.st !== 'go') return; const k = m.P[D.k]; D.st = 'end'; D.wait = 2.3; if (ok) m.pens.sc[k.t]++; m.pens.seq.push({ t: k.t, name: k.name, ok });
  ev(m, { k: 'pk', ok, i: k.i, t: k.t, sv: how === 'save' ? 1 : 0 });
  ev(m, { k: 'msg', s: (ok ? '⚽ ¡GOL DE ' + k.name + '!' : how === 'save' ? '🧤 ¡SE LO ATAJARON A ' + k.name + '!' : '❌ ¡LO FALLÓ ' + k.name + '!') + '  ' + m.pens.sc.join(' - '), t: k.t });
}
export function tandaGoal(m, team) { if (m.P[m.tanda.k].t === team) end(m, true); }
const over = (m) => {
  const c = m.pens.sc, n = [0, 0]; for (const s of m.pens.seq) n[s.t]++;
  if (n[0] <= 5 && n[1] <= 5 && (c[0] > c[1] + 5 - n[1] || c[1] > c[0] + 5 - n[0])) return true;
  if (n[0] === n[1] && n[0] >= 5 && c[0] !== c[1]) return true;
  if (n[0] + n[1] >= 40) { if (c[0] === c[1]) c[m.rng() < 0.5 ? 0 : 1]++; return true; }
  return false;
};
// devuelve true cuando ya hay ganador
export function tandaStep(m, dt) {
  const D = m.tanda, b = m.ball; if (m.ph !== PH.PLAY) return false;
  if (D.st === 'end') { D.wait -= dt; if (D.wait <= 0) { if (over(m)) { ev(m, { k: 'pens', sc: m.pens.sc, seq: m.pens.seq }); return true; } tandaSet(m); } return false; }
  if (D.st !== 'go' || m.fk) return false;
  if (m.ev.some((e) => e.k === 'save')) end(m, false, 'save'); // también si la manda al costado
  else if (b.owner === D.k) end(m, false, 'time'); // se le acabó el tiempo
  else if (b.owner >= 0) end(m, false, 'save');
  else { D.sh += dt; const back = Math.sign(b.vx) !== Math.sign(m.P[D.g].x) && Math.abs(b.vx) > 0.5; if (back) end(m, false, m.P[D.g].diveT > 0 || m.ev.some((e) => e.k === 'save') ? 'save' : 'out'); else if (D.sh > 2.2) end(m, false, 'out'); }
  return false;
}
