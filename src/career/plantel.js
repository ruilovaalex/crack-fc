// PLANTEL Y DT (pura, sin pantalla): entrenamiento de cada jugador, compañeros que se van, fichajes y decisiones que el DT pone a votación.
import { makeRng, clamp } from '../sim/const.js';
import { clubSquad, ALL_TEAMS } from '../data/teams.js';
import { applyDecision } from './events.js';
import { precio, bloqueaFich } from './medidores.js';

/* ---------- ENTRENAMIENTO: 1 punto por cada nivel que subes ---------- */
export const TRAIN = [
  { k: 'vel', st: 'pace', name: '⚡ Velocidad', desc: 'Corres más rápido' }, { k: 'fue', st: 'phys', name: '💪 Fuerza', desc: 'Ganas choques, te cansas menos y se te nota en el cuerpo' },
  { k: 'tir', st: 'shot', name: '🎯 Tiro', desc: 'Más potente y preciso' }, { k: 'pas', st: 'pass', name: '📐 Pase', desc: 'Pases más exactos' },
  { k: 'reg', st: 'drib', name: '🌀 Regate', desc: 'Más control y giros más rápidos' }, { k: 'def', st: 'def', name: '🛡️ Defensa', desc: 'Más quites y cortes' }, { k: 'arq', st: 'gk', name: '🧤 Arquero', desc: 'Más reflejos si juegas de arquero' },
];
export const TR_MAX = 8, TR_UP = 3;
export function trainOf(p) { const t = p && p.tr && typeof p.tr === 'object' ? p.tr : {}, o = {}; for (const x of TRAIN) o[x.k] = clamp(Math.round(+t[x.k] || 0), 0, TR_MAX); return o; }
export function trainPts(p) { const t = trainOf(p); return Math.max(0, ((p && p.lvl) | 0) - 1 - TRAIN.reduce((s, x) => s + t[x.k], 0)); }
export function doTrain(c, key, k) {
  const p = c.players[key], x = TRAIN.find((q) => q.k === k); if (!p || !x) return { ok: false, why: 'No existe' };
  const t = trainOf(p); if (trainPts(p) < 1) return { ok: false, why: 'No tienes puntos: sube de nivel jugando' }; if (t[k] >= TR_MAX) return { ok: false, why: 'Ya está al máximo' };
  t[k]++; p.tr = t; return { ok: true, msg: p.name + ' entrenó ' + x.name };
}
export function addTrain(st, p) { const t = trainOf(p); for (const x of TRAIN) st[x.st] = clamp(st[x.st] + t[x.k] * TR_UP, 35, 99); return st; }
export const trainLook = (look, p) => { const f = trainOf(p).fue; return f ? { ...look, mus: clamp((look.mus ?? 50) + f * 6, 0, 100) } : look; };

/* ---------- PLANTEL: los 5 compañeros bot (c.sq guarda solo los cambios) ---------- */
const ROL = ['POR', 'DEF', 'MED', 'MED', 'DEL'], code = (c) => c.club.code || c.club.name;
export function squadNow(c) { const base = clubSquad(code(c)), sq = c.sq || {}; return [0, 1, 2, 3, 4].map((s) => (sq[s] ? { s, pos: ROL[s], n: sq[s].n, b: sq[s].b, g: !!sq[s].g } : { s, pos: ROL[s], n: base[s], b: 0, g: false })); }
const TIPO = [{ t: '🌱 Joven promesa', b: 0.2, g: true, c: 130 }, { t: '👍 Buen jugador', b: 0.6, c: 260 }, { t: '⭐ Figura', b: 1.1, c: 560 }];
export function market(c) { // 3 jugadores; cambia cada 2 partidos
  const bl = Math.floor((c.matchNo | 0) / 2), r = makeRng((c.seed ^ Math.imul(bl + 11, 2654435761)) >>> 0), nm = clubSquad(code(c) + '#' + bl), have = new Set(squadNow(c).map((x) => x.n)); r(); r();
  const S = [0, 1, 2, 3, 4]; for (let i = 4; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [S[i], S[j]] = [S[j], S[i]]; }
  return TIPO.map((T, i) => ({ id: bl + '-' + i, n: nm[i], s: S[i], pos: ROL[S[i]], t: T.t, b: T.b, g: !!T.g, cost: precio(c, Math.round(T.c * ((c.stage | 0) + 1) / 10) * 10) })).filter((x) => !have.has(x.n));
}
export function sign(c, id) {
  if (bloqueaFich(c)) return { ok: false, why: 'La directiva no autoriza fichajes: suban su confianza' };
  const f = market(c).find((x) => x.id === id); if (!f) return { ok: false, why: 'Ese jugador ya no está disponible' }; if (c.money < f.cost) return { ok: false, why: 'Faltan monedas' };
  const out = squadNow(c)[f.s].n; c.money -= f.cost; put(c, f.s, f); return { ok: true, name: f.n, out };
}
const fresh = (c, tag) => { const have = new Set(squadNow(c).map((x) => x.n)); for (const t of ['', '~', '~~']) { const l = clubSquad(code(c) + tag + t).filter((n) => !have.has(n)); if (l.length > 1) return l; } return clubSquad(code(c) + tag); }; // nombres que no estén ya en el equipo
function put(c, s, f) { if (c.vac === s) delete c.vac; c.sq = c.sq && typeof c.sq === 'object' ? c.sq : {}; const old = squadNow(c)[s].n; if (c.inj) delete c.inj[old]; c.sq[s] = { n: f.n, b: f.b, ...(f.g ? { g: 1 } : {}) }; }
export function growSquad(c) { for (const s in c.sq || {}) if (c.sq[s].g) { c.sq[s].b = Math.round(Math.min(1.2, c.sq[s].b + 0.08) * 100) / 100; } } // las promesas mejoran con cada partido

/* ---------- DECISIONES DEL DT: votan todos; si empatan, decide él ---------- */
export const TACS = [
  { k: 'presión alta', label: '🔥 Presión alta: robarla arriba' }, { k: 'toque corto', label: '🎯 Toque corto: tener la pelota' }, { k: 'contraataque', label: '⚡ Contraataque: esperar y salir rápido' },
  { k: 'por bandas', label: '↔️ Por las bandas: abrir la cancha' }, { k: 'defensivo', label: '🧱 Todos atrás: cuidar el arco' },
];
const TAC = (k) => TACS.find((t) => t.k === k);
export const tacOf = (c) => (TAC(c.tac) ? c.tac : undefined);
const tacDec = (title, text, ks, rec) => ({ kind: 'dt', title, text, rec: Math.max(0, ks.indexOf(rec)), choices: ks.map((k) => ({ label: TAC(k).label, tac: k })) });
export function dtPre(c, fx, seed) {
  if (!fx) return null; const r = makeRng((seed ^ 0x77aa) >>> 0); r();
  if (c.vac != null && c.sq && c.sq[c.vac]) { // se fue alguien: el DT trae opciones
    const s = c.vac, was = c.sq[s].n; delete c.vac; const nm = fresh(c, '+' + c.matchNo), k = (c.stage | 0) + 1;
    const op = [{ n: nm[0], b: 0.9, cost: 380 * k, t: 'figura' }, { n: nm[1], b: 0.4, cost: 160 * k, t: 'cumplidor' }].filter((o) => c.money >= o.cost);
    if (op.length) return { kind: 'dt', title: '📋 EL DT PIDE UN REFUERZO', text: `Falta un ${ROL[s]} de nivel. El DT trajo nombres y quiere saber qué opina el vestuario.`, rec: 0,
      choices: [...op.map((o) => ({ label: `✍️ Fichar a ${o.n} (${o.t}) · 🪙 ${o.cost}`, e: { money: -o.cost, moral: 1 }, put: { s, n: o.n, b: o.b } })), { label: `🌱 Confiar en ${was}, el juvenil`, e: { moral: 3 }, put: { s, n: was, b: 0.1, g: 1 } }] };
  }
  if (!fx.knockout && r() > 0.6) return null;
  const hard = fx.rivalry && fx.rivalry.lost > fx.rivalry.won, st = fx.rival.style, ks = st === 'presión alta' ? ['toque corto', 'contraataque', 'por bandas'] : st === 'defensivo' ? ['por bandas', 'presión alta', 'toque corto'] : hard ? ['contraataque', 'defensivo', 'presión alta'] : r() < 0.5 ? ['presión alta', 'toque corto', 'contraataque'] : ['toque corto', 'por bandas', 'defensivo'];
  return tacDec('📋 LA PIZARRA DEL DT', `"Muchachos, ${fx.rival.name} juega ${st && st !== 'equilibrado' ? st : 'parejo'}. ¿Cómo les jugamos?"`, ks, ks[0]);
}
export function dtHalf(sc) {
  const d = sc[0] - sc[1], ks = d > 0 ? ['defensivo', 'contraataque', 'toque corto'] : d < 0 ? ['presión alta', 'por bandas', 'toque corto'] : ['toque corto', 'presión alta', 'contraataque'];
  return tacDec('📋 CHARLA DEL MEDIO TIEMPO', d > 0 ? '"Vamos ganando. ¿Cómo lo cerramos?"' : d < 0 ? '"Vamos perdiendo, pero esto se voltea. ¿Qué hacemos?"' : '"Está parejo. ¿Qué cambiamos?"', ks, ks[0]);
}
export function dtPost(c, res, seed) {
  const r = makeRng((seed ^ 0x33cc) >>> 0); r(); const no = c.matchNo | 0;
  if (no < 2 || no - (Number.isFinite(+c.trf) ? +c.trf : -9) < 3 || r() > 0.42) return null; c.trf = no;
  const sq = squadNow(c).filter((x) => !(c.inj && c.inj[x.n])); if (!sq.length) return null; const q = sq[Math.floor(r() * sq.length)], k = (c.stage | 0) + 1;
  const T = ALL_TEAMS[Math.floor(r() * ALL_TEAMS.length)], pay = Math.round((170 + 230 * Math.max(0, q.b) + r() * 90) * k / 10) * 10, raise = Math.round(pay * 0.35 / 10) * 10, kid = fresh(c, '-' + no)[0];
  const ch = [{ label: `💰 Venderlo por 🪙 ${pay} (sube el juvenil ${kid})`, e: { money: pay, moral: -2 }, put: { s: q.s, n: kid, b: -0.3, g: 1 }, vac: q.s }];
  if (c.money >= raise) ch.push({ label: `📈 Subirle el sueldo · 🪙 ${raise}`, e: { money: -raise, moral: 3 }, put: { s: q.s, n: q.n, b: Math.min(1.2, q.b + 0.25), g: q.g ? 1 : 0 } });
  ch.push({ label: '🙅 "No se vende"', e: { board: -2, moral: 1 }, risk: { s: q.s, n: kid, p: q.b >= 0.6 ? 0.35 : 0.2, who: q.n } });
  return { kind: 'dt', title: '📞 ¡QUIEREN LLEVARSE A UN COMPAÑERO!', text: `${T.name} pregunta por ${q.n} (${q.pos}). El DT reúne al equipo: "Decidamos entre todos".`, rec: ch.length > 2 ? 1 : ch.length - 1, choices: ch };
}
export function applyDT(c, dec, i, roll = Math.random()) {
  const ch = dec.choices[i] || dec.choices[0]; let txt = ch.e ? applyDecision(c, dec, dec.choices.indexOf(ch), '') : '';
  if (ch.tac) { c.tac = ch.tac; txt = 'El equipo sale a jugar ' + (ch.tac === 'defensivo' ? 'bien atrás' : ch.tac === 'por bandas' ? 'por las bandas' : 'con ' + ch.tac); }
  if (ch.put) { put(c, ch.put.s, ch.put); if (ch.vac != null) c.vac = ch.vac; }
  if (ch.risk && roll < ch.risk.p) { put(c, ch.risk.s, { n: ch.risk.n, b: -0.2, g: 1 }); c.vac = ch.risk.s; txt = `😤 ${ch.risk.who} se enojó y se fue igual. Entra el juvenil ${ch.risk.n}. ` + txt; }
  return txt;
}
export function sanitizePlantel(o) { // carreras viejas: sin estos datos todo queda como estaba
  const s = o.sq && typeof o.sq === 'object' ? o.sq : {}; o.sq = {}; for (const k of [0, 1, 2, 3, 4]) { const v = s[k]; if (v && typeof v.n === 'string' && v.n) o.sq[k] = { n: v.n.slice(0, 20), b: clamp(+v.b || 0, -0.5, 1.2), ...(v.g ? { g: 1 } : {}) }; }
  if (!TAC(o.tac)) delete o.tac; if (!(Number.isInteger(o.vac) && o.sq[o.vac])) delete o.vac; if (!Number.isFinite(+o.trf)) delete o.trf;
  for (const k in o.players || {}) o.players[k].tr = trainOf(o.players[k]);
}
