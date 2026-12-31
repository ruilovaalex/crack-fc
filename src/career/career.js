// Modo carrera: escalera de ligas, sorteo de rivales, resultados, XP, periódico y guardado.
// Puro (sin DOM): el almacenamiento se inyecta (localStorage en el navegador, objeto en las pruebas).
import { sanitizeExtras, settleAfterMatch } from './events.js';
import { precio, nivelMoral, fisicoMoral, cierreClub } from './medidores.js';
import { darPorEtapa } from './sede.js';
import { fanWall } from './wall.js';
import { addTrain, sanitizePlantel, growSquad } from './plantel.js';
import { sanitizeBadge } from './crest.js';
import { makeRng, clamp } from '../sim/const.js';
import { POOLS, ALL_TEAMS, STAGES, STAGES_14, STAGES_15, PAPERS, teamById } from '../data/teams.js';
import { ME, fixtureList, rivalOf, simDay, table } from './liga.js';
import { armar, tras, partido, porVenir, tablaActual, otrosGrupos, llaves, sano, pasarCopa } from './torneo.js';

export const SAVE_VERSION = 1;
export const STYLES = {
  equilibrado: { label: 'Equilibrado', mod: {} },
  velocista: { label: 'Velocista', mod: { pace: 12, phys: -5 } },
  tanque: { label: 'Tanque', mod: { phys: 12, def: 6, pace: -6 } },
  regatero: { label: 'Regatero', mod: { drib: 12, def: -5 } },
  francotirador: { label: 'Francotirador', mod: { shot: 12, def: -5 } },
  muro: { label: 'Muro', mod: { def: 12, shot: -5 } },
  cerebro: { label: 'Cerebro', mod: { pass: 12, phys: -4 } },
  felino: { label: 'Felino (portero)', mod: { gk: 14, shot: -6 } },
};
const STAT_KEYS = ['pace', 'shot', 'pass', 'drib', 'def', 'phys', 'gk'];
const XP_LEVEL = 220;

/* ---------- mejoras del club (se compran con monedas) ---------- */
export const UPGRADES = [
  { k: 'por', name: '🧤 Arquero', desc: 'Arquero más ágil' },
  { k: 'def', name: '🛡️ Defensa', desc: 'Defensas más firmes y listos: cubren y salen jugando' },
  { k: 'med', name: '🎯 Medio campo', desc: 'Volantes más listos: se abren, dan línea de pase y hacen paredes' },
  { k: 'del', name: '⚽ Delantera', desc: 'Más gol y mejores desmarques a la espalda' },
  { k: 'fis', name: '💪 Preparación física', desc: 'Todo el equipo corre más, choca más fuerte y se cansa menos' },
  { k: 'doc', name: '🩺 Médico', desc: 'Los bots lesionados vuelven antes y se lesionan menos' },
];
export const UP_COST = [150, 350, 650, 1000, 1500];
export const UP_MAX = UP_COST.length;
const ROLE_UP = { POR: 'por', DEF: 'def', MED: 'med', DEL: 'del' };
export function upCost(c, k) { const l = (c.up && c.up[k]) || 0; return l >= UP_MAX ? null : precio(c, UP_COST[l]); }
export function buyUpgrade(c, k) {
  if (!UPGRADES.some((u) => u.k === k)) return { ok: false, why: 'Mejora desconocida' };
  if (!c.up) c.up = {};
  const cost = upCost(c, k);
  if (cost == null) return { ok: false, why: 'Ya está al máximo' };
  if (c.money < cost) return { ok: false, why: 'Faltan monedas' };
  c.money -= cost; c.up[k] = (c.up[k] || 0) + 1;
  return { ok: true, lvl: c.up[k] };
}
// nivel de los compañeros bot según la etapa y las mejoras de su puesto
export function mateLvFor(c, baseLv, role) {
  const u = c.up || {};
  return Math.round((baseLv + 0.45 * (u[ROLE_UP[role]] || 0) + 0.15 * (u.fis || 0) + nivelMoral(c)) * 100) / 100; // la moral del vestuario se nota en la cancha
}
// CABEZA de los compañeros bot: empiezan normales y cada mejora de su puesto los hace más listos (desmarques, paredes, presión)
export function mateIqFor(c, stage, role) { const u = c.up || {}; return Math.round((4.4 + 0.25 * (stage | 0) + 0.95 * (u[ROLE_UP[role]] || 0)) * 100) / 100; }
// estadísticas de un humano con las mejoras de su puesto
export function clubStats(c, prof, role) {
  const st = addTrain(playerStats(prof), prof), u = c.up || {}, b = 2 * (u[ROLE_UP[role]] || 0);
  for (const k in st) st[k] = clamp(st[k] + b, 35, 99);
  const f = 3 * (u.fis || 0), a = fisicoMoral(c); st.pace = clamp(st.pace + f, 35, 99); st.phys = clamp(st.phys + f + a, 35, 99);
  return st;
}

/* ---------- TIENDA: accesorios para tu jugador (se pagan con la plata del club) ---------- */
export const SHOP_SLOTS = { shoe: 'Chimpunes', band: 'Vincha', glove: 'Guantes', wrist: 'Muñequeras', chain: 'Cadena' };
export const SHOP = [
  { id: 'shoe:1', slot: 'shoe', v: 1, name: 'Chimpunes dorados', c: '#f5c542', cost: 320 },
  { id: 'shoe:2', slot: 'shoe', v: 2, name: 'Chimpunes plateados', c: '#d9dee5', cost: 220 },
  { id: 'shoe:3', slot: 'shoe', v: 3, name: 'Chimpunes neón verde', c: '#39ff14', cost: 160 },
  { id: 'shoe:4', slot: 'shoe', v: 4, name: 'Chimpunes neón rosa', c: '#ff2fb0', cost: 160 },
  { id: 'shoe:5', slot: 'shoe', v: 5, name: 'Chimpunes fuego', c: '#ff5a1f', cost: 240 },
  { id: 'shoe:6', slot: 'shoe', v: 6, name: 'Chimpunes hielo', c: '#7dd3fc', cost: 200 },
  { id: 'band:1', slot: 'band', v: 1, name: 'Vincha roja', c: '#e11d48', cost: 60 },
  { id: 'band:2', slot: 'band', v: 2, name: 'Vincha azul', c: '#2563eb', cost: 60 },
  { id: 'band:3', slot: 'band', v: 3, name: 'Vincha amarilla', c: '#facc15', cost: 60 },
  { id: 'band:4', slot: 'band', v: 4, name: 'Vincha negra', c: '#111111', cost: 60 },
  { id: 'band:5', slot: 'band', v: 5, name: 'Vincha dorada', c: '#f5c542', cost: 150 },
  { id: 'glove:1', slot: 'glove', v: 1, name: 'Guantes negros', c: '#111111', cost: 90 },
  { id: 'glove:2', slot: 'glove', v: 2, name: 'Guantes blancos', c: '#f8fafc', cost: 90 },
  { id: 'glove:3', slot: 'glove', v: 3, name: 'Guantes rojos', c: '#dc2626', cost: 90 },
  { id: 'glove:4', slot: 'glove', v: 4, name: 'Guantes dorados', c: '#f5c542', cost: 220 },
  { id: 'wrist:1', slot: 'wrist', v: 1, name: 'Muñequeras blancas', c: '#f8fafc', cost: 50 },
  { id: 'wrist:2', slot: 'wrist', v: 2, name: 'Muñequeras negras', c: '#111111', cost: 50 },
  { id: 'wrist:3', slot: 'wrist', v: 3, name: 'Muñequeras amarillas', c: '#facc15', cost: 50 },
  { id: 'chain:1', slot: 'chain', v: 1, name: 'Cadena dorada', c: '#f5c542', cost: 280 },
];
export function shopOf(p) {
  const inv = Array.isArray(p && p.inv) ? p.inv.filter((id) => SHOP.some((x) => x.id === id)) : [];
  const eq = {}; for (const k in SHOP_SLOTS) { const v = p && p.eq ? p.eq[k] | 0 : 0; eq[k] = v && inv.includes(k + ':' + v) ? v : 0; }
  return { inv, eq };
}
// look del partido: lo que eligió en el editor + lo que compró y tiene puesto
export function lookWithShop(p) { const { eq } = shopOf(p); return { ...(p.look || {}), ...eq }; }
export function shopAction(c, key, id, act) {
  const p = c.players && c.players[key], it = SHOP.find((x) => x.id === id);
  if (!p || !it) return { ok: false, why: 'Eso no está en la tienda' };
  const s = shopOf(p); p.inv = s.inv; p.eq = s.eq;
  if (act === 'buy') {
    if (p.inv.includes(id)) return { ok: false, why: 'Ya lo tienes' };
    if (c.money < it.cost) return { ok: false, why: 'Faltan monedas en el club' };
    c.money -= it.cost; p.inv.push(id); p.eq[it.slot] = it.v;
    return { ok: true, msg: '🛍️ ' + p.name + ' compró: ' + it.name };
  }
  if (act === 'eq') { if (!p.inv.includes(id)) return { ok: false, why: 'Primero cómpralo' }; p.eq[it.slot] = it.v; return { ok: true }; }
  if (act === 'off') { p.eq[it.slot] = 0; return { ok: true }; }
  return { ok: false, why: '?' };
}

/* ---------- perfiles de jugador ---------- */
// Cualquier nombre: letras, números, emojis y símbolos. Solo se quitan caracteres invisibles/de control
// y < > & " ' ` (para que nunca rompan la pantalla).
export const KIT_PATTERNS = ['liso', 'rayas', 'franja', 'aros', 'mitades', 'hombros', 'cuadros', 'uve', 'degradado', 'rayitas'];
export const PATTERN_LBL = { liso: 'Lisa', rayas: 'Rayas', franja: 'Franja', aros: 'Aros', mitades: 'Mitades', hombros: 'Hombros', cuadros: 'Cuadros', uve: 'Uve', degradado: 'Degradado', rayitas: 'Rayitas' };
export function setClubLook(c, o) { // camiseta y escudo propios
  const hx = (v, d) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : d);
  if (o.colors) c.club.colors = [hx(o.colors[0], c.club.colors[0]), hx(o.colors[1], c.club.colors[1])];
  if (KIT_PATTERNS.includes(o.pattern)) c.club.pattern = o.pattern;
  if (o.badge !== undefined) c.club.badge = sanitizeBadge(o.badge);
}
export function sanitizeName(s, max = 20) {
  const t = [...String(s ?? '').normalize('NFC').replace(/[\p{Cc}\p{Cf}<>&"'`\u2028\u2029]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, max).join('').trim();
  return t || 'JUGADOR';
}
export function playerStats(prof) {
  const lvl = prof.lvl || 1;
  const st = {};
  const mod = (STYLES[prof.style] || STYLES.equilibrado).mod;
  for (const k of STAT_KEYS) st[k] = clamp(Math.round(58 + (lvl - 1) * 1.6 + (mod[k] || 0)), 35, 97);
  if (prof.pos === 'POR') st.gk = clamp(st.gk + 8, 35, 97);
  return st;
}
export function newProfile(key, data = {}) {
  return {
    key, name: sanitizeName(data.name), pos: ['POR', 'DEF', 'MED', 'DEL'].includes(data.pos) ? data.pos : 'MED',
    style: Object.hasOwn(STYLES, data.style) ? data.style : 'equilibrado', num: clamp(Math.round(+data.num || 10), 1, 99),
    look: sanitizeLook(data.look), xp: 0, lvl: 1, tot: { pj: 0, g: 0, a: 0, sv: 0, mvp: 0 },
  };
}
export function sanitizeLook(l) {
  l = l && typeof l === 'object' ? l : {};
  const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : d);
  const int = (v, a, b, d) => (Number.isFinite(+v) ? clamp(Math.round(+v), a, b) : d);
  return {
    skin: hex(l.skin, '#c68642'), hair: int(l.hair, 0, 13, 1), hairC: hex(l.hairC, '#1a1a1a'),
    body: int(l.body, 0, 2, 1), height: int(l.height, 0, 2, 1), beard: int(l.beard, 0, 6, 0),
    boots: hex(l.boots, '#111111'), acc: int(l.acc, 0, 4, 0), sleeve: int(l.sleeve, 0, 1, 0), celeb: int(l.celeb, 0, 30, 0),
    // detalles de la etapa 3 (los que no existían antes toman el valor de siempre)
    tall: int(l.tall, 0, 100, int(l.height, 0, 2, 1) * 50), wide: int(l.wide, 0, 100, int(l.body, 0, 2, 1) * 50), mus: int(l.mus, 0, 100, 50), legs: int(l.legs, 0, 100, 50),
    face: int(l.face, 0, 4, 0), nose: int(l.nose, 0, 4, 0), brow: int(l.brow, 0, 4, 0), eyes: int(l.eyes, 0, 3, 0), eyeC: hex(l.eyeC, '#3b2212'), mouth: int(l.mouth, 0, 3, 0), mark: int(l.mark, 0, 4, 0),
    tat: int(l.tat, 0, 3, 0), tatS: int(l.tatS, 0, 2, 0), sock: int(l.sock, 0, 1, 0), tuck: int(l.tuck, 0, 1, 0), run: int(l.run, 0, 4, 0), pose: int(l.pose, 0, 4, 0),
    shoe: int(l.shoe, 0, 6, 0), band: int(l.band, 0, 5, 0), glove: int(l.glove, 0, 4, 0), wrist: int(l.wrist, 0, 3, 0), chain: int(l.chain, 0, 1, 0),
  };
}

/* ---------- carrera ---------- */
export function genClubCode(r) {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = ''; for (let i = 0; i < 4; i++) s += A[Math.floor(r() * A.length)];
  return 'CLUB-' + s;
}

export function newCareer(club = {}, seed = Date.now()) {
  const r = makeRng(seed >>> 0);
  const c = {
    v: SAVE_VERSION, seed: seed >>> 0, created: Date.now(),
    club: {
      name: sanitizeName(club.name || 'Barrio FC', 22), short: sanitizeName(club.short || 'BFC', 3),
      colors: [/^#[0-9a-f]{6}$/i.test(club.c1 || '') ? club.c1 : '#e11d48', /^#[0-9a-f]{6}$/i.test(club.c2 || '') ? club.c2 : '#ffffff'],
      code: club.code || genClubCode(r), pattern: KIT_PATTERNS.includes(club.pattern) ? club.pattern : 'liso',
    },
    stage: 0, money: 0, trophies: [], history: [], players: {}, used: {}, legend: { streak: 0, best: 0, played: 0 },
    tour: null, matchNo: 0, up: { por: 0, def: 0, med: 0, del: 0, fis: 0 },
    rivalry: {}, season: null, showcase: [],
  };
  sanitizeExtras(c);
  startTour(c);
  return c;
}

function drawRivals(c, stage, n) {
  const st = STAGES[stage];
  const pool = st.pool === 'all' ? ALL_TEAMS : POOLS[st.pool];
  const r = makeRng((c.seed + c.matchNo * 131 + stage * 977 + (c.tour?.attempt || 0) * 31) >>> 0);
  const key = st.pool;
  c.used[key] = (c.used[key] || []).filter((id) => pool.some((t) => t.id === id));
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 500) {
    let avail = pool.filter((t) => !c.used[key].includes(t.id) && !out.includes(t.id));
    if (!avail.length) { c.used[key] = []; avail = pool.filter((t) => !out.includes(t.id)); }
    if (!avail.length) break;
    const t = avail[Math.floor(r() * avail.length)];
    out.push(t.id); c.used[key].push(t.id);
  }
  return out;
}

// rivales con historia: a los que les debemos una y el clásico
const pendientes = (c) => Object.keys(c.rivalry || {}).filter((id) => c.rivalry[id].lost > c.rivalry[id].won && teamById(id)).sort((a, b) => (c.rivalry[b].lost - c.rivalry[b].won) - (c.rivalry[a].lost - c.rivalry[a].won));
function sortear(c, stage, n) {
  const T = c.tour, ya = T && T.fmt === 3 && T.stage === stage ? (T.F || []).flatMap((p) => p.teams || []) : [], out = drawRivals(c, stage, n + ya.length).filter((id) => !ya.includes(id)).slice(0, n); if (ya.length) return out;
  const owed = pendientes(c).find((id) => POOLS[STAGES[stage].pool].some((t) => t.id === id)); if (owed && !out.includes(owed)) out[n - 1] = owed;
  if (c.classic && teamById(c.classic) && !out.includes(c.classic)) out[0] = c.classic; // el rival de toda la vida vuelve en cada liga: EL CLÁSICO
  return out;
}
export function startTour(c, llega) {
  const st = STAGES[c.stage], attempt = c.tour && c.tour.stage === c.stage ? c.tour.attempt + 1 : 1;
  c.season = c.season && c.season.stage === c.stage && c.season.attempt === attempt ? c.season : { stage: c.stage, attempt, st: {} };
  if (st.legend) { c.tour = null; c.tour = { stage: c.stage, attempt, rivals: drawRivals(c, c.stage, 1), idx: 0, results: [], pts: 0, phase: 'group' }; return c.tour; }
  c.tour = { stage: c.stage, attempt, sd: (c.matchNo | 0) * 8 + c.stage };
  armar(c, c.tour, (n) => sortear(c, c.stage, n), [...pendientes(c).slice(0, 1), c.classic].filter(Boolean), llega);
  return c.tour;
}
// temporada corta (una vuelta) o completa (ida y vuelta) en las ligas. Si la liga ya empezó, vale desde la siguiente
export function setLarga(c, on) {
  c.larga = !!on; const T = c.tour, ph = T && T.fmt === 3 && T.F[0]; if (!ph || T.stage > 2) return 'next'; if (T.idx || T.F.length > 1) return 'next';
  ph.legs = c.larga ? 2 : 1; T.rivals = fixtureList(ph.teams, ph.legs).map(rivalOf); return 'now';
}

export function stageDef(c) { return STAGES[c.stage]; }
// reglas del torneo en curso (uno empezado en la 1.4 termina con las de antes)
function rules(c) {
  const st = STAGES[c.stage], T = c.tour; if (st.legend || !T || T.fmt === 3) return st;
  if (T.fmt === 2) { const q = STAGES_15[c.stage]; return { ...st, group: q[0], size: q[1], legs: q[2], pass: 2, need: 0, ko: q[3] }; }
  const o = STAGES_14[c.stage]; return { ...st, group: o[0], need: o[1], ko: o[2], old: true };
}
// las copas empezadas antes siguen con el formato real; las ligas empezadas antes se terminan como estaban
function ponerAlDia(c) {
  const T = c.tour; if (T && T.fmt === 2 && T.stage === c.stage) { const N = pasarCopa(c, T); if (N && sano(N)) c.tour = N; }
}
const ficha = (c, id) => { const t = id === ME ? c.club : teamById(id) || { name: '?', short: '?', colors: ['#64748b', '#334155'] }; return { name: t.name, short: t.short, colors: t.colors }; };
// LLAVES y OTROS GRUPOS de las copas (null si el torneo no tiene)
export function cuadro(c) {
  const T = c.tour; if (!T || T.fmt !== 3 || T.stage < 3) return null; const L = llaves(T), G = otrosGrupos(c, T);
  return { ko: L && L.map((r) => ({ n: r.n, ties: r.ties.map((t) => ({ a: ficha(c, t.a).name, b: ficha(c, t.b).name, ca: ficha(c, t.a).colors[0], cb: ficha(c, t.b).colors[0], g: t.g, p: t.p, w: t.w ? (t.w === t.a ? 0 : 1) : null, me: t.a === ME || t.b === ME })) })), grupos: G && G.map((g) => ({ ...g, filas: g.filas.map((x) => ({ n: ficha(c, x.id).name, pts: x.pts, dg: x.dg, z: x.z, me: x.id === ME })) })) };
}
// TABLA DE POSICIONES (null si el torneo no tiene)
export function standings(c) {
  const st = rules(c), T = c.tour; if (T && T.fmt === 3) { const A = tablaActual(T); return A && A.filas.map((x) => ({ ...x, ...ficha(c, x.id), me: x.id === ME, in: x.z === 'a' || x.z === 'b' })); }
  if (!T || T.fmt !== 2) return null;
  const mine = T.results.slice(0, st.group).map((r) => [ME, r.rival, r.gf, r.ga]);
  return table([ME, ...T.teams], [...mine, ...T.sim.flat()]).map((x) => { const t = x.id === ME ? { name: c.club.name, short: c.club.short, colors: c.club.colors } : teamById(x.id) || { name: '?', short: '?', colors: ['#64748b', '#334155'] }; return { ...x, name: t.name, short: t.short, colors: t.colors, me: x.id === ME, in: x.pos <= st.pass }; });
}

// Calendario del torneo actual: cada fecha con su rival y cómo terminó
// todas las fechas con los partidos de los demás: { d, games: [[local, visita, gl, gv, nuestro], …] }
export function matchdays(c) {
  const st = rules(c), T = c.tour; if (!T || (T.fmt !== 2 && T.fmt !== 3)) return null;
  if (T.fmt === 3) { const A = tablaActual(T); if (!A) return null; return dias(c, A.ph.teams, A.ph.legs, A.ph.sim, T, A.ph.i0); }
  return dias(c, T.teams, st.legs, T.sim, T, 0);
}
function dias(c, teams, legs, sim, T, i0) {
  const nm = (id) => (id === ME ? c.club.name : teamById(id)?.name || '?');
  return fixtureList(teams, legs).map((G, d) => {
    const R = T.results[i0 + d], S = sim[d];
    return { d: d + 1, now: i0 + d === T.idx, games: G.map(([a, b]) => { const me = a === ME || b === ME, s = me ? null : (S || []).find((x) => x[0] === a && x[1] === b); return [nm(a), nm(b), me ? (R ? (a === ME ? R.gf : R.ga) : null) : s ? s[2] : null, me ? (R ? (a === ME ? R.ga : R.gf) : null) : s ? s[3] : null, me]; }) };
  });
}
export function calendar(c) {
  const st = rules(c), T = c.tour;
  if (!T) return [];
  if (st.legend) {
    const past = T.results.slice(-4).map((r) => calRow(r.round, teamById(r.rival), r));
    const nx = teamById(T.rivals[T.idx]);
    return nx ? [...past, { round: 'Próximo', rival: nx.name, colors: nx.colors, status: 'next', score: '' }] : past;
  }
  if (T.fmt === 3) {
    const out = T.rivals.map((id, i) => { const r = T.results[i], rv = teamById(id), q = partido(T, i); return r ? calRow(r.round, rv, r) : { round: q ? q.round : '', rival: rv.name, colors: rv.colors, status: i === T.idx ? 'next' : 'pending', score: '', loc: q ? (q.neutral ? 'N' : q.home ? 'V' : 'L') : '', revenge: !!rivalryOf(c, id).revenge }; });
    return [...out, ...porVenir(T).map((n) => ({ round: n, rival: '¿?', colors: ['#64748b', '#334155'], status: 'pending', score: '', luego: true }))];
  }
  const total = st.group + st.ko.length, out = [];
  for (let i = 0; i < total; i++) {
    const round = i < st.group ? 'Fecha ' + (i + 1) : st.ko[i - st.group];
    const r = T.results[i];
    if (r) { out.push(calRow(round, teamById(r.rival), r)); continue; }
    const rv = teamById(T.rivals[i]);
    // la eliminatoria solo se conoce si ya pasaron la fase de grupos
    const known = i < st.group || T.idx >= st.group;
    out.push({ round, rival: known && rv ? rv.name : '¿?', colors: known && rv ? rv.colors : ['#64748b', '#334155'], status: i === T.idx ? 'next' : 'pending', score: '', revenge: !!(known && rv && rivalryOf(c, rv.id).revenge) });
  }
  return out;
}
function calRow(round, rv, r) {
  const win = r.pens ? r.pens[0] > r.pens[1] : r.gf > r.ga;
  const draw = r.gf === r.ga && !r.pens;
  return { round, rival: rv ? rv.name : '?', colors: rv ? rv.colors : ['#64748b', '#334155'], status: win ? 'win' : draw ? 'draw' : 'loss', score: r.gf + '-' + r.ga + (r.pens ? ' (p)' : '') };
}

// CURVA DE DIFICULTAD: el nivel del rival va alrededor del de tus compañeros de esa categoría.
// Los primeros partidos son más llevaderos, la final es la más brava, y cada intento fallido baja un poquito la exigencia.
export function fairLv(c, st, lv, idx, attempt = 1) {
  const P = (POOLS[st.pool] || ALL_TEAMS).map((t) => t.lv), a = Math.min(...P), z = Math.max(...P), q = z > a ? clamp((lv - a) / (z - a), 0, 1) : 0.5;
  const q3 = c.tour && c.tour.fmt === 3 ? partido(c.tour, idx) : null, ko = idx >= st.group, ramp = q3 ? q3.ramp : ko ? 0.35 : -0.3 + 0.5 * Math.min(1, idx / Math.max(1, st.group - 1));
  return Math.round(clamp(st.mate - 0.75 + q * 1.1 + ramp - Math.min(0.6, 0.2 * ((attempt | 0) - 1)), 0.8, 9.5) * 10) / 10;
}
export function nextFixture(c) {
  const st = rules(c), T = c.tour;
  if (!T) return null;
  if (st.legend && T.idx >= T.rivals.length) { T.rivals.push(...drawRivals(c, c.stage, 1)); }
  const rival = teamById(T.rivals[T.idx]);
  if (!rival) return null;
  const P = T.fmt === 3 ? partido(T, T.idx) : null; if (T.fmt === 3 && !P) return null;
  const nGroup = st.legend ? Infinity : st.group;
  const ko = P ? P.ko : !st.legend && T.idx >= nGroup;
  const round = P ? P.round : st.legend ? `Leyenda · partido ${c.legend.played + 1}` : ko ? st.ko[T.idx - st.group] : `Fecha ${T.idx + 1} de ${st.group}`;
  const rv = rivalryOf(c, rival.id);
  const classic = !!c.classic && rival.id === c.classic && rv.lost + rv.won + (rv.drawn | 0) > 0;
  // el rival clásico crece a la par de ustedes: juega al nivel de los demás del torneo
  const base = classic && !st.legend ? Math.max(rival.lv, T.rivals.filter((id) => id !== c.classic).reduce((s, id) => s + ((teamById(id) || rival).lv), 0) / Math.max(1, T.rivals.filter((id) => id !== c.classic).length)) : rival.lv;
  const lv = st.legend ? Math.min(10, 8 + c.legend.streak * 0.12) + (rv.revenge ? 0.3 : 0) : fairLv(c, st, base, T.idx, T.attempt) + (rv.revenge ? 0.2 : 0);
  return { rival, round, knockout: ko, lv, mateLv: st.mate, stage: st, idx: T.idx, rivalry: rv, classic, ...(P ? { leg: P.leg | 0, ida: P.ida || null, home: P.home, neutral: !!P.neutral } : {}) };
}

// Puntos e info rápida del torneo actual para la pantalla
// rivalidad con un equipo: cuántas veces nos ganó y cuántas le ganamos
export function rivalryOf(c, id) {
  const v = (c.rivalry && c.rivalry[id]) || { lost: 0, won: 0 };
  return { lost: v.lost, won: v.won, revenge: v.lost > v.won, hot: v.lost + v.won >= 2 };
}
export const AWARDS = [
  { k: 'mvp', label: '⚽ Balón de Oro del barrio', unit: 'veces figura' },
  { k: 'g', label: '👟 Goleador', unit: 'goles' }, { k: 'a', label: '🎯 Mejor asistidor', unit: 'asist.' },
  { k: 'tk', label: '🛡️ Mejor defensa', unit: 'quites' }, { k: 'sv', label: '🧤 Guante de oro', unit: 'atajadas' },
  { k: 'miss', label: '🤡 Paquete del año (de broma)', unit: 'tiros errados' },
];
// premios de la temporada que termina (un torneo, o cada 5 partidos en Leyenda)
function seasonAwards(c, title, result) {
  const S = c.season && c.season.st; if (!S) return null;
  const nm = (k) => (c.players[k] ? c.players[k].name : k.startsWith('bot:') ? k.slice(4) : null);
  const rows = Object.entries(S).filter(([k]) => nm(k));
  if (!rows.length) return null;
  const awards = [];
  for (const a of AWARDS) {
    let best = null;
    for (const [k, v] of rows) { const val = a.k === 'miss' ? Math.max(0, (v.sh || 0) - (v.g || 0)) : (v[a.k] || 0); if (val > 0 && (!best || val > best.val || (val === best.val && (v.g + v.a) > best.tb))) best = { ctl: k, name: nm(k), bot: !c.players[k], val, tb: v.g + v.a }; }
    if (best) awards.push({ k: a.k, label: a.label, name: best.name, val: best.val, unit: a.unit, bot: !!best.bot, noms: rows.map(([k, v]) => ({ name: nm(k), val: a.k === 'miss' ? Math.max(0, (v.sh || 0) - (v.g || 0)) : (v[a.k] || 0) })).filter((x) => x.val > 0).sort((x, y) => y.val - x.val).slice(0, 3) });
  }
  { // 🏃 el que más jugó y 🤖 el mejor bot del año (de broma pero con números)
    const pj = rows.map(([k, v]) => ({ name: nm(k), val: v.pj | 0, bot: !c.players[k] })).sort((p, q) => q.val - p.val);
    if (pj.length && pj[0].val > 0) awards.push({ k: 'pj', label: '🏃 El incansable', name: pj[0].name, val: pj[0].val, unit: 'partidos', bot: pj[0].bot, noms: pj.slice(0, 3).map((p) => ({ name: p.name, val: p.val })) });
    const bots = rows.filter(([k]) => !c.players[k]).map(([k, v]) => ({ name: nm(k), val: (v.g | 0) * 3 + (v.a | 0) * 2 + (v.tk | 0) + (v.sv | 0) })).sort((p, q) => q.val - p.val);
    if (bots.length && bots[0].val > 0) awards.push({ k: 'bot', label: '🤖 Mejor bot del año', name: bots[0].name, val: bots[0].val, unit: 'puntos', bot: true, noms: bots.slice(0, 3) });
  }
  const entry = { title, result, at: Date.now(), awards };
  c.showcase = (c.showcase || []).concat(entry).slice(-30);
  return entry;
}
export function tourSummary(c) {
  const st = rules(c), T = c.tour, A = T && T.fmt === 3 ? tablaActual(T) : null;
  return {
    ...(T && T.fmt === 3 ? { fase: A ? A.nombre : '', txt: A ? A.txt : '', real: true } : {}), larga: !!c.larga,
    stage: st.name, attempt: T.attempt, pts: T.pts, need: st.need, group: st.group, pass: st.pass || 0, final: (st.ko || [])[0] || '', table: standings(c), played: T.results.length,
    results: T.results.map((r) => ({ ...r, rivalName: teamById(r.rival)?.name || '?' })),
    upcoming: T.rivals.slice(T.idx).map((id) => teamById(id)?.name || '?'),
  };
}

/* ---------- resultado de un partido ---------- */
// res: { gf, ga, pens:[a,b]|null, recs:[{ctl, g, a, sv, tk, pc, ...}], mvpCtl, mvpName, scorers:[names] }
// LESIONES: solo les pasa a los bots de nuestro club (nunca a los humanos). Un suplente juega mientras tanto.
export function injuryTick(c, botNames) {
  c.inj = c.inj && typeof c.inj === 'object' ? c.inj : {};
  const lines = [];
  for (const n of Object.keys(c.inj)) { c.inj[n]--; if (c.inj[n] <= 0) { delete c.inj[n]; lines.push('✅ ' + n + ' se recuperó y vuelve a jugar.'); } }
  const r = makeRng((c.seed ^ Math.imul(c.matchNo + 7, 40503)) >>> 0), doc = (c.up && c.up.doc) | 0;
  const pool = (botNames || []).filter((n) => n && !/^Sup\. /.test(n) && !c.inj[n]);
  if (pool.length && Object.keys(c.inj).length < 2 && r() < 0.17 - doc * 0.02) {
    const n = pool[Math.floor(r() * pool.length)];
    let k = 2 + (r() < 0.4 ? 1 : 0) + (r() < 0.12 ? 1 : 0);
    k = Math.max(1, k - (doc >= 1 ? 1 : 0) - (doc >= 3 ? 1 : 0));
    c.inj[n] = k;
    lines.push('🩼 ' + n + ' se lesionó: se pierde ' + k + ' partido' + (k > 1 ? 's' : '') + '. ' + (doc ? 'El médico ya lo está tratando.' : 'Con un médico se recuperaría más rápido.'));
  }
  return lines;
}

const FIN_TXT = { champ: '🏆 Campeones', sube: '⬆️ Objetivo cumplido', sigue: '➖ Siguen en la categoría', baja: '⬇️ Descenso', fuera: '❌ Eliminados', pasa: '↘️ A la Sudamericana' };
export function recordResult(c, res) {
  const st = rules(c), T = c.tour;
  const fx = nextFixture(c);
  if (!fx) return { kind: 'error' };
  const rival = fx.rival;
  const g2 = fx.ida ? fx.ida[0] + res.gf - fx.ida[1] - res.ga : 0; // vuelta de una llave: también cuenta la ida
  const pw = !!(res.pens && res.pens[0] > res.pens[1]), win = fx.ida ? g2 > 0 || (g2 === 0 && pw) : res.gf > res.ga || pw;
  const draw = !fx.ida && res.gf === res.ga && !res.pens;
  c.matchNo++;
  T.results.push({ rival: rival.id, gf: res.gf, ga: res.ga, pens: res.pens || null, ko: fx.knockout, round: fx.round });
  T.idx++;
  // XP para cada humano
  const xpGain = {}, hitos = []; // hitos: números redondos que salen en el periódico
  for (const r of res.recs || []) {
    if (!r.ctl || !c.players[r.ctl]) continue;
    const prof = c.players[r.ctl];
    const xp = 25 + r.g * 30 + r.a * 20 + r.sv * 10 + (r.tk || 0) * 3 + (r.pc || 0) + (win ? 40 : draw ? 15 : 0) + (res.mvpCtl === r.ctl ? 30 : 0);
    const before = prof.lvl;
    prof.xp += xp; prof.lvl = 1 + Math.floor(prof.xp / XP_LEVEL);
    for (const [v, k, ic, un] of [[prof.tot.g, r.g, '⚽', 'goles'], [prof.tot.pj, 1, '🎽', 'partidos'], [prof.tot.a, r.a, '🅰️', 'asistencias'], [prof.tot.sv, r.sv, '🧤', 'atajadas']]) for (const M of [10, 25, 50, 100, 200, 300, 500]) if ((v | 0) < M && (v | 0) + (k | 0) >= M) hitos.push(`${ic} ¡${prof.name} llegó a ${M} ${un} con el club!`);
    prof.tot.pj++; prof.tot.g += r.g; prof.tot.a += r.a; prof.tot.sv += r.sv; if (res.mvpCtl === r.ctl) prof.tot.mvp++;
    prof.tot.tk = (prof.tot.tk | 0) + (r.tk | 0); prof.tot.sh = (prof.tot.sh | 0) + (r.sh | 0); prof.tot.pc = (prof.tot.pc | 0) + (r.pc | 0);
    if (win) prof.tot.w = (prof.tot.w | 0) + 1;
    xpGain[r.ctl] = { xp, up: prof.lvl > before, lvl: prof.lvl };
  }
  if (!c.season) c.season = { stage: c.stage, attempt: T.attempt, st: {} };
  for (const r of res.recs || []) {
    if (!r.ctl || !c.players[r.ctl]) continue;
    const s = c.season.st[r.ctl] || (c.season.st[r.ctl] = { g: 0, a: 0, sv: 0, mvp: 0, pj: 0 });
    s.g += r.g || 0; s.a += r.a || 0; s.sv += r.sv || 0; s.pj++; s.tk = (s.tk || 0) + (r.tk || 0); s.sh = (s.sh || 0) + (r.sh || 0); if (res.mvpCtl === r.ctl) s.mvp++;
  }
  c.botSt = c.botSt && typeof c.botSt === 'object' ? c.botSt : {};
  for (const r of res.bots || []) {
    const n = sanitizeName(r.name); if (!n) continue;
    const b = c.botSt[n] || (c.botSt[n] = { pj: 0, g: 0, a: 0, sv: 0, tk: 0, sh: 0, pc: 0, mvp: 0, w: 0 });
    b.pj++; b.g += r.g | 0; b.a += r.a | 0; b.sv += r.sv | 0; b.tk += r.tk | 0; b.sh += r.sh | 0; b.pc += r.pc | 0; if (res.mvpName === r.name && !res.mvpCtl) b.mvp++; if (win) b.w++;
    const s = c.season.st['bot:' + n] || (c.season.st['bot:' + n] = { g: 0, a: 0, sv: 0, mvp: 0, pj: 0 });
    s.g += r.g | 0; s.a += r.a | 0; s.sv += r.sv | 0; s.pj++; s.tk = (s.tk | 0) + (r.tk | 0); s.sh = (s.sh | 0) + (r.sh | 0); if (res.mvpName === r.name && !res.mvpCtl) s.mvp++;
  }
  c.rivalry = c.rivalry || {};
  const rvBefore = rivalryOf(c, rival.id);
  if (!win && !draw) { const v = c.rivalry[rival.id] || (c.rivalry[rival.id] = { lost: 0, won: 0 }); v.lost++; }
  else if (win && c.rivalry[rival.id]) c.rivalry[rival.id].won++;
  if (!c.classic && (!win && !draw || c.matchNo >= 2)) { c.classic = rival.id; if (!c.rivalry[rival.id]) c.rivalry[rival.id] = { lost: 0, won: win ? 1 : 0 }; }
  const revengeDone = win && rvBefore.revenge;
  const money = (win ? 120 : draw ? 50 : 20) * (c.stage + 1) + (revengeDone ? 60 * (c.stage + 1) : 0) + (win && fx.classic ? 90 * (c.stage + 1) : 0);
  c.money += money;
  try { growSquad(c); } catch { /* */ }
  let settle = null;
  try { settle = settleAfterMatch(c, res, win, draw); } catch { settle = null; }
  try { const casa = !fx.neutral && (fx.home == null ? res.casa === true : fx.home === 0), cl = cierreClub(c, { casa, win, draw, gf: res.gf | 0, ga: res.ga | 0, ko: !!fx.knockout, tipo: res.tipo }); settle = settle || { lines: [] }; settle.lines = (Array.isArray(settle.lines) ? settle.lines : []).concat(cl); } catch { /* */ }
  try { const il = injuryTick(c, (res.bots || []).map((b) => sanitizeName(b.name))); if (il.length) { settle = settle || { lines: [] }; settle.lines = il.concat(Array.isArray(settle.lines) ? settle.lines : []); } } catch { /* */ }
  if (win && res.ga === 0 && res.gf >= 4) hitos.push(`💪 ¡PALIZA! ${res.gf}-0 y el arco en cero.`);
  if (hitos.length) { settle = settle || { lines: [] }; settle.lines = hitos.slice(0, 3).concat(Array.isArray(settle.lines) ? settle.lines : []); }
  let outcome = 'continue', av = null;
  if (st.legend) {
    c.legend.played++;
    if (win) { c.legend.streak++; c.legend.best = Math.max(c.legend.best, c.legend.streak); } else c.legend.streak = 0;
  } else if (T.fmt === 3) {
    av = tras(c, T, res, (n) => sortear(c, c.stage, n)); if (av && av.fin) outcome = av.fin.k === 'sube' ? 'promoted' : 'failed';
  } else if (!fx.knockout) {
    T.pts += win ? 3 : draw ? 1 : 0;
    if (T.fmt === 2) { // se juegan los otros partidos de la fecha y se mira la tabla
      const L = fixtureList(T.teams, st.legs), d = T.idx - 1; T.sim[d] = simDay(L[d], (id) => (teamById(id) || rival).lv, c.seed ^ Math.imul(c.stage * 100 + T.attempt * 10 + d + 1, 2654435761));
      const tb = standings(c), me = tb.find((x) => x.me);
      if (T.idx >= st.group) {
        if (me.in) { T.phase = 'ko'; T.rivals.push(...(st.size === 7 ? [tb.find((x) => x.in && !x.me).id] : T.koIds)); } else outcome = 'failed';
      } else if (tb.filter((x) => !x.me && x.pts > me.pts + (st.group - T.idx) * 3).length >= st.pass) outcome = 'failed'; // ya no alcanza ni ganando todo
    } else
    if (T.idx >= st.group) {
      if (T.pts >= st.need) T.phase = 'ko';
      else outcome = 'failed';
    } else {
      // ya no se puede llegar a los puntos: se acaba antes
      const left = st.group - T.idx;
      if (T.pts + left * 3 < st.need) outcome = 'failed';
    }
    if (outcome === 'continue' && T.idx >= st.group && st.ko.length === 0) outcome = 'promoted';
  } else {
    if (!win) outcome = 'failed';
    else if (T.idx >= st.group + st.ko.length) outcome = 'promoted';
  }
  const entry = { no: c.matchNo, stage: st.name, round: fx.round, rival: rival.name, gf: res.gf, ga: res.ga, pens: res.pens || null, win, draw, date: Date.now() };
  c.history.push(entry); if (c.history.length > 200) c.history.shift();
  let season = null;
  if (outcome === 'promoted' || outcome === 'failed') { season = seasonAwards(c, st.name + (T.attempt > 1 ? ' · intento ' + T.attempt : ''), av ? FIN_TXT[av.fin.champ ? 'champ' : av.fin.k] : outcome === 'promoted' ? '🏆 Campeones' : '❌ Eliminados'); c.season = null; }
  else if (st.legend && c.legend.played % 5 === 0) { season = seasonAwards(c, 'Leyenda · partidos ' + (c.legend.played - 4) + '-' + c.legend.played, 'Racha ' + c.legend.streak); c.season = { stage: c.stage, attempt: T.attempt, st: {} }; }
  let trophy = null; const tabla = tourSummary(c); // la tabla de ESTE torneo (antes de sortear el siguiente)
  if (av && av.fin) {
    if (av.fin.champ) { trophy = { stage: st.name, reward: st.reward, at: Date.now() }; c.trophies.push(trophy); }
    if (outcome === 'promoted') c.money += st.prize; c.stage = av.fin.to; startTour(c, av.fin.llega);
  } else if (outcome === 'promoted') {
    trophy = { stage: st.name, reward: st.reward, at: Date.now() };
    c.trophies.push(trophy);
    c.money += st.prize;
    c.stage = Math.min(STAGES.length - 1, c.stage + 1);
    startTour(c);
  } else if (outcome === 'failed') {
    startTour(c); // se repite el torneo con otro sorteo
  }
  darPorEtapa(c);
  const next = nextFixture(c);
  const news = makeNews(c, { fx, res, win, draw, outcome, trophy, next, tabla, rival, money, revengeDone, rvBefore, season, settle, av });
  return { kind: outcome, fin: av && av.fin ? av.fin.k : null, win, draw, xpGain, money, trophy, news, next, season, revengeDone, settle };
}

/* ---------- periódico ---------- */
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
export function makeNews(c, o) {
  const r = makeRng((c.seed ^ (c.matchNo * 2654435761)) >>> 0);
  const club = c.club.name, rv = o.rival.name;
  const sc = `${o.res.gf}-${o.res.ga}` + (o.res.pens ? ` (pen. ${o.res.pens[0]}-${o.res.pens[1]})` : '');
  const star = o.res.mvpName || (o.res.scorers && o.res.scorers[0]) || 'el equipo';
  let headline, sub, edition = 'normal';
  const av = o.av || {}, F0 = av.fin, glob = av.glob ? ` Global: ${av.glob[0]}-${av.glob[1]}.` : '';
  if (F0 && !F0.champ) {
    edition = F0.k === 'sube' ? 'especial' : 'ultima';
    headline = pick(r, { sube: [`¡LO LOGRÓ ${club}!`, `¡FIESTA TOTAL: ${F0.txt.toUpperCase()}!`], sigue: [`OTRO AÑO MÁS PARA ${club}`, 'SE ACABÓ LA TEMPORADA: A PREPARAR LA PRÓXIMA'], baja: [`DÍA NEGRO: ${club} DESCIENDE`, 'LÁGRIMAS EN LA TRIBUNA: SE VAN A LA BAJA'], fuera: [`TROPIEZO: ${club} QUEDA FUERA`, 'ADIÓS A LA COPA'], pasa: [`${club} SIGUE VIVO: SE VA A LA SUDAMERICANA`, 'NO TODO ESTÁ PERDIDO: HAY OTRA COPA'] }[F0.k]);
    sub = `${F0.txt}${/[.!]$/.test(F0.txt) ? '' : '.'} Último partido: ${sc} ante ${rv}.${glob}`;
  } else if (av.paso) {
    headline = pick(r, [`¡${club} AVANZA!`, `¡PASARON DE FASE! ${club} SIGUE EN CARRERA`]); if (/descenso/i.test(av.paso)) headline = `ALERTA: ${club} PELEARÁ EL DESCENSO`;
    sub = `Terminaron ${sc} ante ${rv}.${glob} Ahora viene: ${av.paso}.`;
  } else if (o.outcome === 'promoted') {
    edition = 'especial';
    headline = pick(r, [`¡HISTÓRICO! ${club} ${o.fx.stage.legend ? 'SIGUE' : 'LO LOGRA'}`, `¡CAMPEONES! LOCURA TOTAL CON ${club}`, `¡${o.trophy.reward.toUpperCase()}!`]);
    sub = `${o.trophy.reward}${/[.!]$/.test(o.trophy.reward) ? '' : '.'} ${o.win ? `Ganaron ${sc} a ${rv}` : `Terminaron ${sc} ante ${rv}, pero la tabla es de ellos`} y la hinchada no duerme.`;
  } else if (o.outcome === 'failed') {
    edition = 'ultima';
    headline = pick(r, ['ÚLTIMA HORA: SE LES CAYÓ LA CASA', `TROPIEZO: ${club} QUEDA FUERA`, '¿CRISIS? EL PRESIDENTE NIEGA TODO']);
    sub = `Cayeron ${sc} ante ${rv}. Toca repetir el torneo y volver más fuertes.`;
  } else if (o.revengeDone) {
    headline = pick(r, [`¡REVANCHA CUMPLIDA ANTE ${rv}!`, `¡CUENTAS SALDADAS! ${club} SE VENGÓ`, `${rv} PAGÓ LA DEUDA: ${sc}`]);
    sub = `Los habían sacado antes, pero esta vez ${star} se encargó. La hinchada cantó "¡ya no nos ganan!".`;
  } else if (!o.win && !o.draw && o.rvBefore && o.rvBefore.lost >= 1) {
    headline = pick(r, [`¡OTRA VEZ ${rv}! SE VUELVE PESADILLA`, `${rv} YA ES LA BESTIA NEGRA`]);
    sub = `Perdieron ${sc}. Van ${o.rvBefore.lost + 1} derrotas contra ellos: esto ya es personal.`;
  } else if (o.win) {
    headline = pick(r, [`¡${club} ARRASÓ A ${rv} ${sc}!`, `${star} ENCIENDE LA ILUSIÓN`, `¡QUÉ BAILE! ${sc} Y A OTRA COSA`, `${club} NO PERDONA: ${sc}`]);
    sub = pick(r, [`${star} fue la figura y la hinchada se comió ${200 + Math.floor(r() * 600)} empanadas.`, `Partidazo ante ${rv}. El vestuario es una fiesta.`, `Nadie para a ${club}. ${rv} no supo qué hacer.`]);
  } else if (o.draw) {
    headline = pick(r, ['EMPATE CON SABOR A POCO', `REPARTO DE PUNTOS ANTE ${rv}`, 'NI PA\' TI NI PA\' MÍ']);
    sub = `Igualaron ${sc}. Hay que mejorar la puntería.`;
  } else {
    headline = pick(r, [`DOLOROSA CAÍDA ANTE ${rv}`, 'NOCHE PARA OLVIDAR', `${rv} LES AGUÓ LA FIESTA`]);
    sub = `Perdieron ${sc}. El DT pidió calma y doble turno de entrenamiento.`;
  }
  const polemica = o.res.refErr > 0 ? pick(r, [`¡ESCÁNDALO! El árbitro vio una falta que solo existió en su cabeza. La hinchada pide lentes para el juez.`, `¿ÁRBITRO O TURISTA? Pitó al revés ${o.res.refErr} ${o.res.refErr > 1 ? 'veces' : 'vez'} y se fue escoltado.`, `El VAR del barrio (un señor con celular) confirma: el árbitro se equivocó.`]) : null;
  const curio = o.res.vuvu ? '📯 Un hincha no paró de sonar la vuvuzela los 90 minutos. Los vecinos ya presentaron una queja formal.' : o.res.gf_name ? `💋 La novia de ${o.res.gf_name} se metió a la cancha a apoyarlo y la foto ya es viral.` : o.res.dog ? '🐕 Un perro invadió la cancha y el árbitro tuvo que parar el partido. Nadie lo pudo marcar.' : pick(r, [
    'Un perro invadió la cancha y nadie lo pudo marcar.', 'El árbitro llegó en bus y casi no alcanza.',
    'La barra estrenó un bombo nuevo que suena a olla de encebollado.', 'Se vendieron más canguiles que entradas.',
    'El utilero jura que las medias de la suerte no se lavan.', 'Un vecino vio el partido desde el árbol de siempre.',
  ]);
  return {
    paper: pick(r, PAPERS), no: c.matchNo, edition, headline, sub, score: sc,
    wall: fanWall(c, o),
    home: club, away: rv, scorers: o.res.scorers || [], mvp: o.res.mvpName || null, curio, money: o.money,
    next: o.next ? { name: o.next.rival.name, nick: o.next.rival.nick, star: o.next.rival.star, round: o.next.round, stage: o.next.stage.name, stars: clamp(Math.round(o.next.lv / 2), 1, 5), colors: o.next.rival.colors } : null,
    table: o.tabla || tourSummary(c), trophy: o.trophy ? { stage: o.trophy.stage, reward: o.trophy.reward } : null,
    season: o.season || null, revenge: !!o.revengeDone, polemica,
    extra: o.settle && Array.isArray(o.settle.lines) ? o.settle.lines.slice(0, 9) : [],
    meters: { fame: c.fame, moral: c.moral, board: c.board }, streak: c.streak | 0,
    vuvu: !!o.res.vuvu, grandpa: !!o.res.grandpa, gf: o.res.gf_name || null,
    nextRivalry: o.next && o.next.rivalry && o.next.rivalry.revenge ? o.next.rivalry.lost - o.next.rivalry.won : 0,
  };
}

/* ---------- guardado con copias ---------- */
export function validateCareer(o) {
  try {
    if (!o || typeof o !== 'object' || o.v !== SAVE_VERSION) return null;
    if (!o.club || typeof o.club.name !== 'string' || !Array.isArray(o.club.colors)) return null;
    if (!KIT_PATTERNS.includes(o.club.pattern)) o.club.pattern = 'liso';
    o.club.badge = sanitizeBadge(o.club.badge);
    if (!teamById(o.classic)) o.classic = null;
    if (!Number.isInteger(o.stage) || o.stage < 0 || o.stage >= STAGES.length) return null;
    if (!o.tour || !Array.isArray(o.tour.rivals) || !Number.isInteger(o.tour.idx)) return null;
    if (o.tour.rivals.some((id) => !teamById(id))) return null;
    if (!o.players || typeof o.players !== 'object') return null;
    for (const k in o.players) {
      const p = o.players[k];
      if (!p || typeof p.name !== 'string' || !Number.isFinite(p.xp)) return null;
      p.look = sanitizeLook(p.look); p.name = sanitizeName(p.name);
      p.lvl = 1 + Math.floor(Math.max(0, p.xp) / XP_LEVEL);
      { const s = shopOf(p); p.inv = s.inv; p.eq = s.eq; }
    }
    if (!Number.isFinite(o.money)) o.money = 0;
    o.money = Math.max(0, Math.min(1e9, o.money));
    o.trophies = Array.isArray(o.trophies) ? o.trophies : [];
    o.history = Array.isArray(o.history) ? o.history : [];
    o.used = o.used && typeof o.used === 'object' ? o.used : {};
    o.legend = o.legend || { streak: 0, best: 0, played: 0 };
    const up = o.up && typeof o.up === 'object' ? o.up : {}; o.up = {};
    for (const u of UPGRADES) o.up[u.k] = clamp(Math.round(+up[u.k] || 0), 0, UP_MAX);
    if (o.tour.fmt === 2 && !(Array.isArray(o.tour.teams) && Array.isArray(o.tour.sim) && Array.isArray(o.tour.koIds) && Array.isArray(o.tour.results) && o.tour.teams.concat(o.tour.koIds).every((id) => teamById(id)) && o.tour.sim.every((d) => Array.isArray(d) && d.every((g) => Array.isArray(g) && g.length === 4)))) startTour(o); // tabla dañada: se vuelve a sortear
    o.larga = !!o.larga; if (o.tour.fmt === 3 && !(o.tour.stage === o.stage && sano(o.tour))) startTour(o); ponerAlDia(o);
    if (o.tour.idx > o.tour.rivals.length) o.tour.idx = 0;
    const rv = o.rivalry && typeof o.rivalry === 'object' ? o.rivalry : {}; o.rivalry = {};
    for (const id in rv) if (teamById(id) && rv[id]) o.rivalry[id] = { lost: clamp(Math.round(+rv[id].lost || 0), 0, 999), won: clamp(Math.round(+rv[id].won || 0), 0, 999) };
    o.showcase = Array.isArray(o.showcase) ? o.showcase.filter((e) => e && typeof e.title === 'string' && Array.isArray(e.awards)).slice(-30) : [];
    for (const e of o.showcase) e.awards = e.awards.filter((a) => a && typeof a.name === 'string').map((a) => ({ ...a, name: sanitizeName(a.name), label: String(a.label || '').slice(0, 40), val: +a.val || 0 }));
    o.season = o.season && typeof o.season === 'object' && o.season.st && typeof o.season.st === 'object' ? o.season : null;
    const bs = o.botSt && typeof o.botSt === 'object' ? o.botSt : {}; o.botSt = {};
    for (const n of Object.keys(bs).slice(0, 40)) { const v = bs[n]; if (!v || typeof v !== 'object') continue; const q = {}; for (const f of ['pj', 'g', 'a', 'sv', 'tk', 'sh', 'pc', 'mvp', 'w']) q[f] = clamp(Math.round(+v[f] || 0), 0, 1e6); o.botSt[sanitizeName(n)] = q; }
    { const L0 = o.lastMatch; o.lastMatch = L0 && typeof L0 === 'object' && Array.isArray(L0.recs) && Array.isArray(L0.sc) ? { us: sanitizeName(L0.us || '', 22), them: sanitizeName(L0.them || '', 30), c0: Array.isArray(L0.c0) ? L0.c0.filter((x) => /^#[0-9a-f]{6}$/i.test(x)).slice(0, 2) : null, c1: Array.isArray(L0.c1) ? L0.c1.filter((x) => /^#[0-9a-f]{6}$/i.test(x)).slice(0, 2) : null, sc: [L0.sc[0] | 0, L0.sc[1] | 0], pens: Array.isArray(L0.pens) ? [L0.pens[0] | 0, L0.pens[1] | 0] : null, mvp: L0.mvp | 0, recs: L0.recs.slice(0, 10).filter((r) => r && typeof r.name === 'string').map((r) => ({ name: sanitizeName(r.name), t: r.t ? 1 : 0, h: r.h ? 1 : 0, k: typeof r.k === 'string' ? r.k.slice(0, 40) : null, g: r.g | 0, a: r.a | 0, sh: r.sh | 0, pc: r.pc | 0, ps: r.ps | 0, tk: r.tk | 0, sv: r.sv | 0 })) } : null; }
    { const ij = o.inj && typeof o.inj === 'object' ? o.inj : {}; o.inj = {}; for (const n of Object.keys(ij).slice(0, 5)) { const v = Math.round(+ij[n]); if (v >= 1) o.inj[sanitizeName(n)] = Math.min(9, v); } }
    sanitizeExtras(o); sanitizePlantel(o);
    return o;
  } catch { return null; }
}

// carrera en solitario: el mismo guardado (con sus copias) bajo claves con prefijo, sin tocar la de amigos
export const SOLO_PREFIX = 'solo.';
export const prefixStore = (store, p) => ({ getItem: (k) => store.getItem(p + k), setItem: (k, v) => store.setItem(p + k, v), removeItem: (k) => store.removeItem(p + k) });

const KEY = 'crackfc.career', BAK = 'crackfc.career.bak';
// qué tan avanzado está un club: sirve para saber cuál de dos copias es la más nueva
export const careerVer = (c) => (c ? (c.matchNo | 0) * 1e6 + (c.rev | 0) % 1e6 : -1);
export function saveCareer(store, c, same) { // same: es una copia tal cual, no un avance
  if (!same) c.rev = ((c.rev | 0) + 1) % 1e6;
  const json = JSON.stringify(c);
  // 1) copia de seguridad rotativa (las últimas 5)
  try {
    const prev = store.getItem(KEY);
    if (prev) {
      for (let i = 4; i > 0; i--) { const v = store.getItem(BAK + (i - 1)); if (v) store.setItem(BAK + i, v); }
      store.setItem(BAK + '0', prev);
    }
  } catch { /* sin espacio: seguimos */ }
  // 2) escritura "atómica": primero temporal, luego la definitiva
  store.setItem(KEY + '.tmp', json);
  store.setItem(KEY, json);
  store.removeItem(KEY + '.tmp');
  return true;
}
export function loadCareer(store) {
  const tries = [KEY, KEY + '.tmp', ...[0, 1, 2, 3, 4].map((i) => BAK + i)];
  for (const k of tries) {
    try {
      const v = store.getItem(k); if (!v) continue;
      const c = validateCareer(JSON.parse(v));
      if (c) return { career: c, from: k };
    } catch { /* archivo dañado: probar la siguiente copia */ }
  }
  return { career: null, from: null };
}
export function hasCareer(store) { return !!loadCareer(store).career; }
