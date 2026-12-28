// COMPETICIONES COMO EN LA VIDA REAL (reglamentos de 2026): qué fases tiene cada torneo, quién pasa, quién sube, quién baja y a qué copa se va.
// Segunda: hexagonal, cuadrangular y cuadrangular final (suben 2). Serie B: 12 equipos y hexagonal de ascenso o de descenso (suben 2, bajan 2).
// Serie A: 16 equipos y hexagonal por el título, cuadrangular o hexagonal de descenso. Copas: 8 grupos de 4 y llaves de ida y vuelta. Mundial: llaves a un partido.
// Pura (sin DOM). "Nosotros" somos siempre ME.
import { makeRng } from '../sim/const.js';
import { POOLS, teamById } from '../data/teams.js';
import { ME, fixtureList, roundRobin, rivalOf, simGames, simGoals, table } from './liga.js';

const lv = (id) => (teamById(id) || { lv: 5 }).lv;
const X = (to, k, txt, champ) => ({ to, k, txt, champ: !!champ }); // salida del torneo. k: sube, sigue, baja, fuera (de una copa), pasa (de Libertadores a Sudamericana)
// GRUPOS. m: equipos · z: zona de cada puesto (a: lo mejor, b: premio menor, c: peligro, -: nada) · r: exigencia al empezar y al terminar · s: a dónde va el que queda en el puesto p
const F = [
  { hex: { n: 'Hexagonal', m: 6, z: 'aa----', r: [-0.3, 0.1], t: 'Los 2 primeros pasan al cuadrangular.', s: (p) => (p <= 2 ? 'cua' : X(0, 'sigue', 'No pasaron del hexagonal: siguen en Segunda.')) },
    cua: { n: 'Cuadrangular', m: 4, z: 'a---', r: [0, 0.2], t: 'Solo el primero pasa al cuadrangular final.', s: (p) => (p === 1 ? 'fin' : X(0, 'sigue', 'Solo pasaba el primero del cuadrangular: siguen en Segunda.')) },
    fin: { n: 'Cuadrangular final', m: 4, z: 'aa--', r: [0.15, 0.35], t: 'Los 2 primeros suben a la Serie B. El primero es campeón.', s: (p) => (p <= 2 ? X(1, 'sube', 'Ascenso a la Serie B', p === 1) : X(0, 'sigue', 'A un paso del ascenso: siguen en Segunda.')) } },
  { reg: { n: 'Primera fase', m: 12, z: 'aaaaaacccccc', r: [-0.3, 0.1], t: 'Los 6 primeros van al hexagonal de ascenso; los otros 6, al de descenso. Los puntos se conservan.', s: (p) => (p <= 6 ? 'asc' : 'des') },
    asc: { n: 'Hexagonal de ascenso', m: 6, from: 0, z: 'aa----', r: [0.1, 0.35], t: 'Los 2 primeros suben a la Serie A. El primero es campeón.', s: (p) => (p <= 2 ? X(2, 'sube', 'Ascenso a la Serie A', p === 1) : X(1, 'sigue', 'No alcanzó para subir: siguen en la Serie B.')) },
    des: { n: 'Hexagonal de descenso', m: 6, from: 6, z: '----cc', r: [-0.2, 0], t: 'Los 2 últimos bajan a Segunda Categoría.', s: (p) => (p <= 4 ? X(1, 'sigue', 'Salvaron la categoría: siguen en la Serie B.') : X(0, 'baja', 'Descenso a Segunda Categoría.')) } },
  { reg: { n: 'Primera fase', m: 16, z: 'aaaaaabbbbcccccc', r: [-0.3, 0.1], t: 'Del 1.º al 6.º pelean el título; del 7.º al 10.º, un cupo a la Sudamericana; del 11.º al 16.º, el descenso. Los puntos se conservan.', s: (p) => (p <= 6 ? 'tit' : p <= 10 ? 'cup' : 'des') },
    tit: { n: 'Hexagonal por el título', m: 6, from: 0, z: 'aaabbb', r: [0.1, 0.35], t: 'El primero es campeón. Los 3 primeros van a la Libertadores; los otros 3, a la Sudamericana.', s: (p) => (p <= 3 ? X(4, 'sube', 'Clasificación a la Copa Libertadores', p === 1) : X(3, 'sube', 'Clasificación a la Copa Sudamericana')) },
    cup: { n: 'Cuadrangular por la Sudamericana', m: 4, from: 6, z: 'b---', r: [0, 0.2], t: 'El primero va a la Copa Sudamericana.', s: (p) => (p === 1 ? X(3, 'sube', 'Clasificación a la Copa Sudamericana') : X(2, 'sigue', 'Se quedaron sin copa: siguen en la Serie A.')) },
    des: { n: 'Hexagonal de descenso', m: 6, from: 10, z: '----cc', r: [-0.2, 0], t: 'Los 2 últimos bajan a la Serie B.', s: (p) => (p <= 4 ? X(2, 'sigue', 'Salvaron la categoría: siguen en la Serie A.') : X(1, 'baja', 'Descenso a la Serie B.')) } },
  { gru: { n: 'Grupo', m: 4, z: 'ab--', r: [-0.3, 0.1], t: 'El primero va a octavos. El segundo juega playoffs contra un tercero de la Libertadores.', s: (p) => (p === 1 ? 'oct' : p === 2 ? 'rep' : X(2, 'fuera', 'Eliminados en la fase de grupos: hay que clasificar otra vez desde la Serie A.')) } },
  { gru: { n: 'Grupo', m: 4, z: 'aab-', r: [-0.3, 0.1], t: 'Los 2 primeros van a octavos. El tercero pasa a los playoffs de la Sudamericana.', s: (p) => (p <= 2 ? 'oct' : p === 3 ? X(3, 'pasa', 'Terceros del grupo: siguen vivos en los playoffs de la Copa Sudamericana.') : X(2, 'fuera', 'Últimos del grupo: hay que clasificar otra vez desde la Serie A.')) } },
  { gru: { n: 'Grupo', m: 4, z: 'aa--', r: [-0.3, 0.1], t: 'Los 2 primeros van a octavos.', s: (p) => (p <= 2 ? 'oct' : X(4, 'fuera', 'Eliminados en la fase de grupos. Vuelven a la Copa Libertadores.')) } },
];
const KO = { rep: ['Playoffs', 0.1], oct: ['Octavos de final', 0.15], cua: ['Cuartos de final', 0.25], sem: ['Semifinal', 0.3], fin: ['Final', 0.35] }, SIG = { rep: 'oct', oct: 'cua', cua: 'sem', sem: 'fin' };
const CAMPEON = { 3: X(4, 'sube', 'Campeones: cupo directo a la Copa Libertadores', true), 4: X(5, 'sube', 'Pase al Mundial de Clubes', true), 5: X(6, 'sube', '¡Campeones del mundo!', true) };
const FUERA = { 3: X(2, 'fuera', 'Eliminados de la Copa Sudamericana: hay que clasificar otra vez desde la Serie A.'), 4: X(2, 'fuera', 'Eliminados de la Copa Libertadores: hay que clasificar otra vez desde la Serie A.'), 5: X(4, 'fuera', 'Eliminados del Mundial. Vuelven a la Copa Libertadores.') };

const rnd = (c, T, k) => { const r = makeRng((c.seed ^ Math.imul((T.sd | 0) * 131 + k * 7919 + 17, 2654435761)) >>> 0); r(); return r; };
const shuf = (r, a) => { const o = a.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
const last = (T) => T.F[T.F.length - 1], defOf = (T, ph) => F[T.stage][ph.id];
const dias = (ph) => (ph.k === 'g' ? ph.teams.length * ph.legs : ph.mine ? ph.legs : 0);
export const LETRAS = 'ABCDEFGH';

/* ---------- armar ---------- */
// draw(n): sortea n rivales nuevos de la categoría (lo pone career.js, con el clásico y las cuentas pendientes)
export function armar(c, T, draw, fav, llega) {
  Object.assign(T, { fmt: 3, F: [], sem: {}, idx: 0, results: [], rivals: [], pts: 0 });
  if (llega) return entrarPlayoffs(c, T, llega);
  if (T.stage < 3) return grupo(c, T, T.stage ? 'reg' : 'hex', draw((T.stage ? F[T.stage].reg.m : 6) - 1));
  return sorteoCopa(c, T, null, fav);
}
function grupo(c, T, id, teams, extra) {
  const ph = { k: 'g', id, i0: T.idx, teams, legs: T.stage === 5 ? 1 : T.stage > 2 || c.larga ? 2 : 1, sim: [], ...extra };
  T.F.push(ph); T.phase = 'group'; T.rivals.length = T.idx; T.rivals.push(...fixtureList(teams, ph.legs).map(rivalOf)); return ph;
}
// 32 equipos en 4 bombos según su nivel; nosotros, del último. mio: grupo que ya veníamos jugando
function sorteoCopa(c, T, mio, fav) {
  const r = rnd(c, T, 1), pool = T.stage === 5 ? [...POOLS.mundo, ...POOLS.sud.slice().sort((a, b) => b.lv - a.lv).slice(0, 9)] : POOLS.sud, ids = pool.map((t) => t.id);
  const libres = shuf(r, ids.filter((id) => !(mio || []).includes(id))).slice(0, mio ? 28 : 31).sort((a, b) => lv(b) - lv(a)); let gs, gi = Math.floor(r() * 8);
  if (mio) { const b = [0, 1, 2, 3].map((k) => shuf(r, libres.slice(k * 7, k * 7 + 7))); gs = [...Array(8)].map((_, g) => (g === gi ? mio.slice() : b.map((x) => x.pop()))); }
  else {
    const b = [0, 1, 2, 3].map((k) => shuf(r, libres.slice(k * 8, k * 8 + 8))); gs = [...Array(8)].map((_, g) => (g === gi ? b.slice(0, 3) : b).map((x) => x.pop()));
    (fav || []).filter((id) => ids.includes(id) && !gs[gi].includes(id)).slice(0, 2).forEach((id, k) => { const g = gs.findIndex((G) => G.includes(id)), out = gs[gi][k]; if (g >= 0) gs[g][gs[g].indexOf(id)] = out; gs[gi][k] = id; }); // el clásico o la cuenta pendiente cae en nuestro grupo
  }
  return grupo(c, T, 'gru', gs[gi], { gi, gs });
}
/* ---------- tablas ---------- */
const jug = (T, ph) => T.results.slice(ph.i0, ph.i0 + dias(ph)).map((r) => [ME, r.rival, r.gf, r.ga]);
const reglas = (T) => ({ duelo: T.stage > 2 }); // copas: primero el duelo directo; ligas: primero la diferencia de gol
export const tablaDe = (T, ph) => table([ME, ...ph.teams], [...jug(T, ph), ...ph.sim.flat()], { ...reglas(T), carry: ph.carry });
function tablaGrupo(c, T, ph, g, hasta) {
  if (g === ph.gi) return tablaDe(T, ph);
  const D = roundRobin(ph.gs[g], ph.legs).slice(0, hasta), L = D.flatMap((G, d) => simGames(G, lv, rnd(c, T, 100 + g * 20 + d))); return table(ph.gs[g], L, reglas(T));
}
/* ---------- llaves ---------- */
// cruce: a es el mejor ubicado (cierra la llave en su casa). g: goles [a, b] de cada partido · p: penales · w: quién pasa
const cruce = (T, x, y) => { const [a, b] = (T.sem[x] || 99) <= (T.sem[y] || 99) ? [x, y] : [y, x]; return { a, b, g: [], p: null, w: null }; };
function jugarCruce(r, t, legs) {
  t.g = []; for (let i = 0; i < legs; i++) t.g.push(simGoals(r, lv(t.a), lv(t.b)));
  const A = t.g.reduce((s, x) => s + x[0], 0), B = t.g.reduce((s, x) => s + x[1], 0); if (A === B) t.p = r() < 0.5 ? [4 + Math.floor(r() * 2), 3] : [3, 4 + Math.floor(r() * 2)];
  t.w = A > B || (A === B && t.p[0] > t.p[1]) ? t.a : t.b;
}
function ronda(c, T, id, ties) {
  const legs = id === 'fin' || T.stage === 5 ? 1 : 2, me = ties.find((t) => t.a === ME || t.b === ME), ph = { k: 'ko', id, i0: T.idx, legs, ties, mine: !!me }; T.F.push(ph); T.rivals.length = T.idx;
  if (me) { T.phase = 'ko'; const rv = me.a === ME ? me.b : me.a; for (let i = 0; i < legs; i++) T.rivals.push(rv); } else { cerrar(c, T, ph); octavos(c, T, ph.ties.map((t) => t.w)); }
  return ph;
}
const cerrar = (c, T, ph) => { const r = rnd(c, T, 500 + T.F.indexOf(ph) * 10); for (const t of ph.ties) if (!t.w) jugarCruce(r, t, ph.legs); };
const orden = (T, a, b) => Object.keys(T.sem).filter((id) => T.sem[id] >= a && T.sem[id] <= b).sort((x, y) => T.sem[x] - T.sem[y]);
const rank = (L) => L.slice().sort((a, b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf || (a.id < b.id ? -1 : 1)).map((x) => x.id);
const siembra = (T, ids, n) => ids.forEach((id, i) => { T.sem[id] = n + i; });
// octavos: cada ganador de grupo contra uno del otro bombo, por sorteo. En la Libertadores no se cruzan dos del mismo grupo (regla de 2027)
function octavos(c, T, otros) {
  const P1 = orden(T, 1, 8), r = rnd(c, T, 300), g0 = T.F[0], G = (id) => (g0.gs ? (id === ME ? g0.gi : g0.gs.findIndex((x) => x.includes(id))) : -1); let L = shuf(r, otros);
  if (T.stage === 4) for (let k = 0; k < 200 && P1.some((id, i) => G(id) === G(L[i])); k++) L = shuf(r, otros);
  return ronda(c, T, 'oct', P1.map((id, i) => cruce(T, id, L[i])));
}
function aLlave(c, T, ph) {
  const tb = ph.gs.map((_, g) => tablaGrupo(c, T, ph, g, 99)), de = (p) => tb.map((t) => t[p]);
  if (T.stage === 5) { siembra(T, rank(de(0)), 1); siembra(T, rank(de(1)), 9); const q = [[0, 1], [2, 3], [4, 5], [6, 7], [1, 0], [3, 2], [5, 4], [7, 6]]; return ronda(c, T, 'oct', q.map(([x, y]) => cruce(T, tb[x][0].id, tb[y][1].id))); }
  siembra(T, rank(de(0)), 1); siembra(T, rank(de(1)), 9); if (T.stage === 4) return octavos(c, T, orden(T, 9, 16));
  const dentro = ph.gs.flat(); siembra(T, afuera(rnd(c, T, 200), dentro, 8), 17); return playoffs(c, T);
}
// equipos que no están en la copa: primero los sudamericanos que quedan y, si faltan, los mejores de la Serie A
function afuera(r, dentro, n) { const L = shuf(r, POOLS.sud.map((t) => t.id).filter((id) => !dentro.includes(id))), E = POOLS.serieA.slice().sort((a, b) => b.lv - a.lv).map((t) => t.id).filter((id) => !dentro.includes(id)); return [...L, ...E].slice(0, n).sort((a, b) => lv(b) - lv(a)); }
const playoffs = (c, T) => { const s = orden(T, 9, 16), t = orden(T, 17, 24); return ronda(c, T, 'rep', s.map((id, i) => cruce(T, id, t[7 - i]))); }; // 9.º contra 24.º, 10.º contra 23.º…
// terceros de la Libertadores: entran a la Sudamericana en los playoffs
function entrarPlayoffs(c, T, L) { const o = afuera(rnd(c, T, 200), L.dentro, 16); siembra(T, o.filter((_, i) => i % 2 === 0), 1); siembra(T, o.filter((_, i) => i % 2), 9); siembra(T, L.terceros, 17); return playoffs(c, T); }

/* ---------- después de cada partido ---------- */
// res: { gf, ga, pens }. Ya está en T.results y T.idx avanzó. Devuelve null (sigue igual), { paso } (nueva fase) o { fin } (se acabó el torneo)
export function tras(c, T, res, draw) {
  const ph = last(T), j = T.idx - ph.i0;
  if (ph.k === 'g') {
    ph.sim[j - 1] = simGames(fixtureList(ph.teams, ph.legs)[j - 1], lv, rnd(c, T, 700 + T.F.length * 50 + j)); T.pts = tablaDe(T, ph).find((x) => x.id === ME).pts;
    if (j < dias(ph)) return null;
    const tb = tablaDe(T, ph), pos = tb.findIndex((x) => x.id === ME) + 1, s = defOf(T, ph).s(pos);
    if (typeof s !== 'string') { const fin = { ...s, pos }; if (s.k === 'pasa') fin.llega = { dentro: ph.gs.flat(), terceros: rank(ph.gs.map((_, g) => tablaGrupo(c, T, ph, g, 99)[2])) }; return { fin }; }
    if (T.stage > 2) aLlave(c, T, ph);
    else if (T.stage === 0) grupo(c, T, s, draw(3));
    else { const D = F[T.stage][s], Q = tb.slice(D.from, D.from + D.m), carry = Object.fromEntries(Q.map((x) => [x.id, { pj: x.pj, g: x.g, e: x.e, p: x.p, gf: x.gf, gc: x.gc, pts: x.pts }])); grupo(c, T, s, Q.map((x) => x.id).filter((id) => id !== ME), { carry }); T.pts = carry[ME].pts; }
    return { paso: nombre(T, last(T)), pos };
  }
  const t = mio(ph), yo = t.a === ME ? 0 : 1; t.g[j - 1] = yo ? [res.ga, res.gf] : [res.gf, res.ga]; if (j < ph.legs) return null;
  const [n, e] = global(t, yo), gana = n > e || (n === e && !!res.pens && res.pens[0] > res.pens[1]); if (n === e && res.pens) t.p = yo ? [res.pens[1], res.pens[0]] : res.pens.slice(0, 2); t.w = gana ? ME : t.a === ME ? t.b : t.a;
  cerrar(c, T, ph); const g = { glob: ph.legs === 2 ? [n, e] : null };
  if (!gana) return { fin: FUERA[T.stage], ...g }; if (ph.id === 'fin') return { fin: CAMPEON[T.stage], ...g };
  const W = ph.ties.map((x) => x.w);
  if (ph.id === 'rep') octavos(c, T, W); else { const P = []; for (let i = 0; i < W.length / 2; i++) P.push(T.stage === 5 ? [W[i * 2], W[i * 2 + 1]] : [W[i], W[W.length - 1 - i]]); ronda(c, T, SIG[ph.id], P.map(([a, b]) => cruce(T, a, b))); }
  return { paso: nombre(T, last(T)), ...g };
}
const mio = (ph) => ph.ties.find((t) => t.a === ME || t.b === ME);
const global = (t, yo) => [t.g.reduce((s, x) => s + x[yo], 0), t.g.reduce((s, x) => s + x[1 - yo], 0)];
export const nombre = (T, ph) => (ph.k === 'ko' ? KO[ph.id][0] : ph.id === 'gru' ? 'Grupo ' + LETRAS[ph.gi] : defOf(T, ph).n);

/* ---------- lo que se ve ---------- */
// datos del partido número i: ronda, si es llave, ida o vuelta, global, de local o de visita y qué tan exigente es
export function partido(T, i) {
  const ph = T.F.find((p) => dias(p) && i >= p.i0 && i < p.i0 + dias(p)); if (!ph) return null; const j = i - ph.i0, n = dias(ph);
  if (ph.k === 'g') { const G = fixtureList(ph.teams, ph.legs)[j].find((g) => g.includes(ME)), [a, b] = defOf(T, ph).r; return { round: `${nombre(T, ph)} · fecha ${j + 1} de ${n}`, ko: false, home: G[0] === ME ? 0 : 1, ramp: a + (b - a) * (j / Math.max(1, n - 1)) }; }
  const t = mio(ph), yo = t.a === ME ? 0 : 1, two = ph.legs === 2;
  return { round: KO[ph.id][0] + (two ? (j ? ' · vuelta' : ' · ida') : ''), ko: true, leg: two ? j + 1 : 0, ida: two && j && t.g[0] ? [t.g[0][yo], t.g[0][1 - yo]] : null, neutral: !two, home: two ? (j ? yo : 1 - yo) : yo, ramp: KO[ph.id][1] };
}
// lo que viene si pasan (para el calendario)
export function porVenir(T) { const ph = last(T), o = ['oct', 'cua', 'sem', 'fin']; if (T.stage < 3) return ph.id === 'hex' ? ['Cuadrangular', 'Cuadrangular final'] : ph.id === 'cua' ? ['Cuadrangular final'] : ph.id === 'reg' ? ['Segunda fase'] : []; return o.slice(ph.k === 'ko' ? o.indexOf(ph.id) + 1 : 0).map((k) => KO[k][0]); }
// última tabla jugada (la de la fase actual o, en las llaves, la del grupo)
export function tablaActual(T) { const L = T.F.filter((p) => p.k === 'g'), ph = L[L.length - 1]; if (!ph) return null; const D = defOf(T, ph); return { ph, txt: D.t, nombre: nombre(T, ph), filas: tablaDe(T, ph).map((x, i) => ({ ...x, z: D.z[i] })) }; }
export function otrosGrupos(c, T) { const ph = T.F[0]; if (!ph || !ph.gs) return null; const d = Math.min(dias(ph), T.idx); return ph.gs.map((_, g) => ({ l: LETRAS[g], me: g === ph.gi, filas: tablaGrupo(c, T, ph, g, d).map((x, i) => ({ id: x.id, pts: x.pts, dg: x.dg, z: defOf(T, ph).z[i] })) })); }
export function llaves(T) { const L = T.F.filter((p) => p.k === 'ko'); return L.length ? L.map((p) => ({ n: KO[p.id][0], ties: p.ties })) : null; }

/* ---------- guardados ---------- */
export function sano(T) {
  try {
    const id = (x) => x === ME || !!teamById(x), gol = (g) => Array.isArray(g) && g.every(Number.isFinite);
    if (!Array.isArray(T.F) || !T.F.length || !T.sem || typeof T.sem !== 'object' || !Array.isArray(T.results) || T.results.length !== T.idx || !F[T.stage]) return false;
    return T.F.every((p) => (p.k === 'g' ? !!F[T.stage][p.id] && (p.legs === 1 || p.legs === 2) && Array.isArray(p.teams) && p.teams.length === F[T.stage][p.id].m - 1 && p.teams.every(id) && Array.isArray(p.sim) && p.sim.every((d) => Array.isArray(d) && d.every((g) => Array.isArray(g) && g.length === 4 && id(g[0]) && id(g[1]))) && (p.id !== 'gru' || (p.gi >= 0 && p.gi < 8 && Array.isArray(p.gs) && p.gs.length === 8 && p.gs.every((x) => Array.isArray(x) && x.every(id))))
      : p.k === 'ko' && !!KO[p.id] && Array.isArray(p.ties) && p.ties.every((t) => t && id(t.a) && id(t.b) && Array.isArray(t.g) && t.g.every(gol)))) && !!partido(T, T.idx);
  } catch { return false; }
}
// una copa empezada con el formato de antes sigue desde donde iba: mismo grupo, mismos resultados, y desde ahí las llaves de verdad
export function pasarCopa(c, V, draw) {
  const n = V.stage === 5 ? 3 : 6; if (V.fmt !== 2 || V.stage < 3 || V.stage > 5 || V.idx > (V.stage === 5 ? 2 : 6) || V.results.length !== V.idx || V.teams.length !== 3) return null;
  const T = { stage: V.stage, attempt: V.attempt, sd: c.matchNo * 8 + V.stage, fmt: 3, F: [], sem: {}, idx: 0, results: [], rivals: [], pts: 0 };
  const ph = sorteoCopa(c, T, V.teams); T.results = V.results.map((r) => ({ ...r })); T.idx = V.idx; ph.sim = V.sim.slice(0, V.idx); T.pts = V.pts;
  if (V.idx === n) { const pos = tablaDe(T, ph).findIndex((x) => x.id === ME) + 1; if (pos > 2) return null; aLlave(c, T, ph); }
  return T;
}
