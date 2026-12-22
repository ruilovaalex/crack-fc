// RETOS: medallas de entrenamiento, desafío del día y partido leyenda. Se guarda aparte: no toca la carrera.
import { makeRng, clamp } from '../sim/const.js';
import { DRILLS, medalOf } from '../sim/drill.js';
export const RETOS_KEY = 'crackfc.retos';
export function loadRetos(store) { let o = null; try { o = JSON.parse(store.getItem(RETOS_KEY) || 'null'); } catch { /* */ } return sanitizeRetos(o); }
export function saveRetos(store, R) { try { store.setItem(RETOS_KEY, JSON.stringify(R)); } catch { /* */ } }
const int = (v, a, b) => (Number.isFinite(+v) ? clamp(Math.round(+v), a, b) : a);
export function sanitizeRetos(o) {
  o = o && typeof o === 'object' ? o : {}; const best = {}; for (const k in DRILLS) best[k] = int(o.best && o.best[k], 0, 999); const d = o.day && typeof o.day === 'object' ? o.day : {};
  return { v: 1, best, day: { last: /^\d{4}-\d\d-\d\d$/.test(d.last || '') ? d.last : '', streak: int(d.streak, 0, 9999), total: int(d.total, 0, 99999), tries: int(d.tries, 0, 999), on: /^\d{4}-\d\d-\d\d$/.test(d.on || '') ? d.on : '' }, leg: { won: int(o.leg && o.leg.won, 0, 9999), played: int(o.leg && o.leg.played, 0, 9999) } };
}
export const medals = (R) => Object.keys(DRILLS).reduce((s, k) => s + medalOf(k, R.best[k]), 0);
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const prevDay = (k) => { const [y, m, d] = k.split('-').map(Number); return dayKey(new Date(y, m - 1, d - 1, 12)); };
const GOALS = [
  { t: 'Gana por 2 goles o más', ok: (x) => x.win && x.gf - x.ga >= 2 }, { t: 'Gana sin que te metan gol', ok: (x) => x.win && x.ga === 0, lv: -1 },
  { t: 'Mete 2 goles tú y gana', ok: (x) => x.win && x.me.g >= 2 }, { t: 'Gana y da 1 pase de gol', ok: (x) => x.win && x.me.a >= 1 },
  { t: 'Empiezas perdiendo 0-1: remonta y gana', ok: (x) => x.win, sc0: [0, 1], lv: -1 }, { t: 'Haz un triplete (3 goles tuyos)', ok: (x) => x.me.g >= 3, lv: -1 },
  { t: 'Gánale a un equipo muy bravo', ok: (x) => x.win, lv: 2 }, { t: 'Quita 3 balones y gana', ok: (x) => x.win && x.me.tk >= 3 },
  { t: 'Empiezas perdiendo 0-2: al menos empata', ok: (x) => x.gf >= x.ga, sc0: [0, 2], lv: -2 }, { t: 'Mete 4 goles entre todos', ok: (x) => x.gf >= 4 },
];
export function dailyOf(key, venues) { // igual para todos los que juegan ese día
  let h = 7; for (const c of key) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; const r = makeRng(h), g = Math.floor(r() * GOALS.length), G = GOALS[g];
  return { key, g, text: G.t, sc0: G.sc0 || null, lv: clamp(4 + Math.floor(r() * 3) + (G.lv || 0), 2, 9), half: 75, venue: venues[Math.floor(r() * venues.length)], weather: ['clear', 'clear', 'rain', 'fog'][Math.floor(r() * 4)], night: r() < 0.5, team: Math.floor(r() * 1e6) };
}
export const dailyCheck = (g, x) => !!(GOALS[g] && GOALS[g].ok(x));
export function dailyDone(R, key) { if (R.day.last === key) return false; R.day.streak = R.day.last === prevDay(key) ? R.day.streak + 1 : 1; R.day.last = key; R.day.total++; return true; }
export const dailyStreak = (R, key) => (R.day.last === key || R.day.last === prevDay(key) ? R.day.streak : 0);
// equipo inventado de viejas glorias
export const LEGENDS = { name: 'Leyendas del Barrio', short: 'LEY', colors: ['#d4a017', '#141414'], pattern: 'hombros', badge: { s: 'corona', f: 'liso', y: 'corona', a: '#141414', b: '#d4a017', c: '#f5d36b' }, players: [
  { name: 'Don Candado', num: 1, look: { skin: '#c68642', hair: 0, hairC: '#9a9a9a', beard: 2, body: 2, height: 2 } }, { name: 'El Mariscal', num: 5, look: { skin: '#8d5524', hair: 1, hairC: '#111111', beard: 1, body: 2, height: 2 } },
  { name: 'La Zurda de Oro', num: 10, look: { skin: '#e0ac69', hair: 10, hairC: '#1a1a1a', body: 1, height: 0 } }, { name: 'Pies de Seda', num: 8, look: { skin: '#a0662f', hair: 11, hairC: '#111111', body: 1, height: 1 } },
  { name: 'El Trueno', num: 9, look: { skin: '#c68642', hair: 7, hairC: '#3a2410', beard: 3, body: 2, height: 2 } } ] };
export const legendOpen = (R, trophies) => trophies > 0 || medals(R) >= 6;
