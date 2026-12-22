// TORNEO RELÁMPAGO: un torneo de una noche (4, 6 u 8 equipos, eliminación directa).
// Va guardado aparte ('crackfc.flash'): no toca la carrera (ni plata, ni XP, ni trofeos).
import { makeRng, clamp } from '../sim/const.js';
import { ALL_TEAMS, squadOf } from '../data/teams.js';
import { ME, fixtureList, table } from './liga.js';

export const FLASH_KEY = 'crackfc.flash';
export const FLASH_DIFF = [
  { k: 1, name: '😌 Tranqui', lv: 2.5 },
  { k: 2, name: '⚽ Normal', lv: 4.6 },
  { k: 3, name: '🔥 Bravo', lv: 6.6 },
  { k: 4, name: '💀 Locura', lv: 8.6 },
];
export const FLASH_STAGE = '⚡ Torneo Relámpago';
const ROUND_NAMES = { 4: ['Semifinal', 'Final'], 8: ['Cuartos de final', 'Semifinal', 'Final'] };

export function newFlash(club, n, diff, half, seed) {
  n = [4, 6, 7, 8].includes(n) ? n : 4;
  const D = FLASH_DIFF.find((d) => d.k === diff) || FLASH_DIFF[1];
  const r = makeRng(seed >>> 0);
  // rivales con nivel parecido a la dificultad (un poco de variedad)
  const cand = ALL_TEAMS.map((t) => ({ t, d: Math.abs(t.lv - D.lv) + r() * 1.6 })).sort((a, b) => a.d - b.d).slice(0, n * 3);
  for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
  const rivals = cand.slice(0, n - 1).map(({ t }) => ({ id: t.id, name: t.name, short: t.short, colors: t.colors, lv: clamp(Math.round((D.lv + (t.lv - D.lv) * 0.5) * 10) / 10, 1, 10), nick: t.nick || '', star: t.star || '' }));
  const teams = [{ us: true, name: String(club.name || 'Mi Club'), short: String(club.short || 'MIO'), colors: club.colors || ['#e11d48', '#ffffff'], pattern: club.pattern }].concat(rivals);
  if (n === 7) { // LIGA RÁPIDA: 6 fechas todos contra todos y final entre los 2 primeros
    const F = { v: 1, liga: true, seed: seed >>> 0, n, S: 8, diff: D.k, lv: D.lv, half: [60, 90, 120].includes(half) ? half : 90, teams, rounds: [ligaDay(0)], names: ['Fecha 1', 'Fecha 2', 'Fecha 3', 'Fecha 4', 'Fecha 5', 'Fecha 6', 'Final'], out: false, champ: null, played: 0, at: Date.now(), log: [] };
    autoPlay(F); return F;
  }
  const S = n <= 4 ? 4 : 8;
  // llaves: nosotros en el casillero 0; los "pases directos" (byes) les tocan a rivales
  const slots = new Array(S).fill(-1); slots[0] = 0;
  const free = []; for (let i = 1; i < S; i++) free.push(i);
  const byes = S - n, byeSlots = [7, 5, 3].slice(0, byes);
  let ti = 1; for (const s of free) { if (byeSlots.includes(s)) continue; slots[s] = ti++; }
  const first = []; for (let i = 0; i < S; i += 2) first.push({ a: slots[i], b: slots[i + 1], sa: null, sb: null, pen: null, w: null });
  const F = { v: 1, seed: seed >>> 0, n, S, diff: D.k, lv: D.lv, half: [60, 90, 120].includes(half) ? half : 90, teams, rounds: [first], names: ROUND_NAMES[S], out: false, champ: null, played: 0, at: Date.now(), log: [] };
  autoPlay(F);
  return F;
}

// ---- liga rápida ----
const ligaDay = (d) => fixtureList(['1', '2', '3', '4', '5', '6'])[d].map(([a, b]) => ({ a: a === ME ? 0 : +a, b: b === ME ? 0 : +b, sa: null, sb: null, pen: null, w: null }));
export function flashTable(F) {
  const k = (x) => (x === 0 ? ME : String(x)), G = F.rounds.slice(0, 6).flat().filter((M) => M.w != null).map((M) => [k(M.a), k(M.b), M.sa, M.sb]);
  return table([ME, '1', '2', '3', '4', '5', '6'], G).map((x) => { const i = x.id === ME ? 0 : +x.id, t = F.teams[i]; return { ...x, i, name: t.name, short: t.short, colors: t.colors, me: i === 0, in: x.pos <= 2 }; });
}
// lo que sigue para nosotros (o null si ya quedamos fuera o terminó)
export function flashNext(F) {
  if (!F || F.champ != null || F.out) return null;
  const ri = F.rounds.length - 1, R = F.rounds[ri];
  const mi = R.findIndex((x) => x.w == null && (x.a === 0 || x.b === 0));
  if (mi < 0) return null;
  const M = R[mi], rv = M.a === 0 ? M.b : M.a;
  return { ri, mi, round: F.names[ri] || 'Final', rival: F.teams[rv], rivalIdx: rv, final: ri === F.names.length - 1 };
}

function simScore(r, la, lb) {
  const d = (la - lb) / 3, ga = Math.max(0, Math.round(1.3 + d + (r() - 0.5) * 2.6)), gb = Math.max(0, Math.round(1.3 - d + (r() - 0.5) * 2.6));
  return [ga, gb];
}
function decide(F, M, sa, sb, pen) {
  M.sa = sa; M.sb = sb; M.pen = pen || null;
  if (F.liga && F.rounds.indexOf(F.rounds.find((R) => R.includes(M))) < 6) { M.pen = null; M.w = sa > sb ? M.a : sb > sa ? M.b : -1; return; } // en la liga se puede empatar
  M.w = sa > sb ? M.a : sb > sa ? M.b : pen && pen[0] > pen[1] ? M.a : M.b;
}
// juega solo lo que no es nuestro (bots contra bots y pases directos) y arma la siguiente ronda
function autoPlay(F) {
  const r = makeRng((F.seed ^ Math.imul(F.played + 3, 2654435761)) >>> 0);
  for (let guard = 0; guard < 12; guard++) {
    const R = F.rounds[F.rounds.length - 1];
    for (const M of R) {
      if (M.w != null) continue;
      if (M.a < 0 || M.b < 0) { M.w = M.a < 0 ? M.b : M.a; M.bye = true; continue; }
      if ((M.a === 0 || M.b === 0) && !F.out) continue; // ese lo juegan ustedes
      const [sa, sb] = simScore(r, F.teams[M.a].lv || 5, F.teams[M.b].lv || 5);
      let pen = null; if (sa === sb) { const pa = 3 + Math.floor(r() * 3), pb = pa + (r() < 0.5 ? 1 : -1); pen = [Math.max(0, pa), Math.max(0, pb)]; if (pen[0] === pen[1]) pen[1]++; }
      decide(F, M, sa, sb, pen);
    }
    if (R.some((M) => M.w == null)) return;
    if (F.liga && F.rounds.length < 6) { F.rounds.push(ligaDay(F.rounds.length)); continue; }
    if (F.liga && F.rounds.length === 6) { const t = flashTable(F); if (!t[0].me && !t[1].me) F.out = true; const o = t[0].me ? t[1].i : t[0].i; F.rounds.push([{ a: t[0].me || t[1].me ? 0 : t[0].i, b: t[0].me || t[1].me ? o : t[1].i, sa: null, sb: null, pen: null, w: null }]); continue; }
    if (R.length === 1) { F.champ = R[0].w; return; }
    const nx = []; for (let i = 0; i < R.length; i += 2) nx.push({ a: R[i].w, b: R[i + 1].w, sa: null, sb: null, pen: null, w: null });
    F.rounds.push(nx);
  }
}

// resultado de NUESTRO partido
export function flashRecord(F, gf, ga, pens) {
  const nx = flashNext(F); if (!nx) return null;
  const M = F.rounds[nx.ri][nx.mi], usA = M.a === 0;
  const pen = pens && gf === ga ? (usA ? [pens[0] | 0, pens[1] | 0] : [pens[1] | 0, pens[0] | 0]) : null;
  if (usA) decide(F, M, gf | 0, ga | 0, pen); else decide(F, M, ga | 0, gf | 0, pen);
  F.played++;
  const win = M.w === 0, fecha = !!F.liga && !nx.final;
  F.log.push({ round: nx.round, rival: nx.rival.name, gf: gf | 0, ga: ga | 0, pens: pens && gf === ga ? [pens[0] | 0, pens[1] | 0] : null, win });
  if (fecha) { const t = flashTable(F), me = t.find((x) => x.me), left = 6 - F.rounds.length; if (t.filter((x) => !x.me && x.pts > me.pts + left * 3).length >= 2) F.out = true; } else if (!win) F.out = true;
  autoPlay(F);
  return { fecha, draw: M.w === -1, pos: F.liga ? flashTable(F).find((x) => x.me).pos : 0, win, round: nx.round, rival: nx.rival, final: nx.final, champion: F.champ === 0, out: F.out, champ: F.champ != null ? F.teams[F.champ] : null };
}

// lo que ven todos en la sala (pequeño)
export function flashView(F) {
  if (!F) return null;
  const nx = flashNext(F);
  return {
    n: F.n, liga: !!F.liga, table: F.liga ? flashTable(F).map((x) => ({ pos: x.pos, name: x.name, colors: x.colors, pj: x.pj, g: x.g, e: x.e, p: x.p, dg: x.dg, pts: x.pts, form: x.form, me: x.me, in: x.in })) : null, diff: F.diff, half: F.half, out: F.out, champ: F.champ, names: F.names,
    teams: F.teams.map((t) => ({ name: t.name, short: t.short, colors: t.colors, us: !!t.us })),
    rounds: F.rounds.map((R) => R.map((M) => ({ a: M.a, b: M.b, sa: M.sa, sb: M.sb, pen: M.pen, w: M.w, bye: !!M.bye }))),
    next: nx ? { round: nx.round, final: nx.final, name: nx.rival.name, colors: nx.rival.colors, nick: nx.rival.nick, star: nx.rival.star, stars: clamp(Math.round((nx.rival.lv || 5) / 2), 1, 5) } : null,
    log: F.log.slice(-4),
  };
}
export function flashSquad(F, idx) { const t = F && F.teams[idx]; return t && t.id ? squadOf(t) : null; }

export function sanitizeFlash(o) {
  try {
    if (!o || o.v !== 1 || !Array.isArray(o.teams) || !Array.isArray(o.rounds) || !o.teams.length || o.teams.length > 8) return null;
    if (!o.rounds.every((R) => Array.isArray(R) && R.every((M) => M && Number.isInteger(M.a) && Number.isInteger(M.b) && M.a < o.teams.length && M.b < o.teams.length))) return null;
    o.names = Array.isArray(o.names) ? o.names.map(String).slice(0, 7) : ROUND_NAMES[o.S === 8 ? 8 : 4];
    o.log = Array.isArray(o.log) ? o.log.slice(-10) : [];
    if (o.liga && (o.teams.length !== 7 || o.rounds.length > 7)) return null;
    o.liga = !!o.liga; o.played = o.played | 0; o.out = !!o.out; o.champ = Number.isInteger(o.champ) ? o.champ : null;
    o.half = [60, 90, 120].includes(o.half) ? o.half : 90; o.lv = Number.isFinite(+o.lv) ? clamp(+o.lv, 1, 10) : 4.6;
    // un torneo de una noche: a los 2 días se olvida solo
    if (Date.now() - (+o.at || 0) > 2 * 86400000) return null;
    return o;
  } catch { return null; }
}
