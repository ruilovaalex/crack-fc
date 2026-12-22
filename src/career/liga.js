// LIGA: calendario de todos contra todos, resultados de los otros partidos y tabla de posiciones.
// Pura (sin DOM). "Nosotros" somos siempre el equipo 'yo'.
import { makeRng } from '../sim/const.js';

export const ME = 'yo';
// Fechas para nosotros y los rivales. vueltas = 1 (liga) o 2 (copa, ida y vuelta).
// Con 7 equipos uno descansa por fecha: lo que se juega el día que descansamos se cuenta junto a la última.
export function fixtureList(rivals, vueltas = 1) {
  const T = [ME, ...rivals]; if (T.length % 2) T.push(null);
  const n = T.length, days = []; let rot = T.slice(1);
  for (let d = 0; d < n - 1; d++) {
    const L = [T[0], ...rot], G = [];
    for (let i = 0; i < n / 2; i++) { const a = L[i], b = L[n - 1 - i]; if (a && b) G.push(d % 2 ? [b, a] : [a, b]); }
    days.push(G); rot = [rot[rot.length - 1], ...rot.slice(0, -1)];
  }
  const mine = days.filter((G) => G.some((g) => g.includes(ME))), rest = days.filter((G) => !G.some((g) => g.includes(ME)));
  const out = mine.map((G) => G.slice()); for (const G of rest) out[out.length - 1].push(...G);
  return vueltas === 2 ? [...out, ...out.map((G) => G.map(([a, b]) => [b, a]))] : out;
}
export const rivalOf = (G) => { const g = G.find((x) => x.includes(ME)); return g ? (g[0] === ME ? g[1] : g[0]) : null; };
export function simGoals(r, la, lb) {
  const d = (la - lb) * 0.28, k = (x) => { let n = 0, p = Math.exp(-Math.max(0.35, Math.min(4, x))), q = r(), s = p; while (q > s && n < 7) { n++; p *= Math.max(0.35, Math.min(4, x)) / n; s += p; } return n; };
  return [k(1.45 + d), k(1.45 - d)];
}
// otros partidos de la fecha d: [[a, b, golesA, golesB], …]
export function simDay(G, lvOf, seed) {
  const r = makeRng(seed >>> 0); r(); return G.filter((g) => !g.includes(ME)).map(([a, b]) => [a, b, ...simGoals(r, lvOf(a), lvOf(b))]);
}
// tabla: puntos, diferencia de gol, goles a favor y, si siguen iguales, el duelo entre los dos
export function table(ids, games) {
  const R = Object.fromEntries(ids.map((id) => [id, { id, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0, form: [] }]));
  for (const [a, b, x, y] of games) {
    const A = R[a], B = R[b]; if (!A || !B) continue;
    A.pj++; B.pj++; A.gf += x; A.gc += y; B.gf += y; B.gc += x;
    A.form.push(x > y ? 'g' : x < y ? 'p' : 'e'); B.form.push(y > x ? 'g' : y < x ? 'p' : 'e');
    if (x > y) { A.g++; A.pts += 3; B.p++; } else if (y > x) { B.g++; B.pts += 3; A.p++; } else { A.e++; B.e++; A.pts++; B.pts++; }
  }
  const h2h = (a, b) => games.reduce((s, [p, q, x, y]) => s + (p === a && q === b ? Math.sign(x - y) : p === b && q === a ? Math.sign(y - x) : 0), 0);
  return Object.values(R).sort((a, b) => b.pts - a.pts || (b.gf - b.gc) - (a.gf - a.gc) || b.gf - a.gf || h2h(b.id, a.id) || (a.id === ME ? -1 : b.id === ME ? 1 : ids.indexOf(a.id) - ids.indexOf(b.id))).map((x, i) => ({ ...x, pos: i + 1, dg: x.gf - x.gc }));
}
