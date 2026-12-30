// POPULARIDAD, MORAL Y DIRECTIVA: para qué sirve cada una, los pedidos de la directiva y lo que el club puede hacer antes de cada partido. Datos puros, sin pantalla.
import { clamp, makeRng } from '../sim/const.js';
import { mejoraSede, aforo } from './sede.js';
const n0 = (x, d) => (Number.isFinite(+x) ? clamp(Math.round(+x), 0, 100) : d);
const F = (c) => n0(c.fame, 40), M = (c) => n0(c.moral, 60), B = (c) => n0(c.board, 60);

/* ---------- DIRECTIVA: precios, permiso para fichar y pedidos ---------- */
export const factor = (c) => { const b = B(c); return b >= 80 ? 0.85 : b >= 65 ? 0.93 : b >= 40 ? 1 : b >= 25 ? 1.1 : 1.2; };
export const precio = (c, x) => { const f = factor(c); return x == null || f === 1 ? x : Math.max(10, Math.round(x * f / 10) * 10); };
export const bloqueaFich = (c) => B(c) < 25;
/* ---------- POPULARIDAD: gente en la tribuna, taquilla y patrocinio ---------- */
export const lleno = (c) => Math.round((0.3 + 0.7 * F(c) / 100) * 100) / 100;
export const pagaMarca = (c) => 0.6 + F(c) / 100;
export const empuje = (c) => (F(c) >= 70 ? 0.2 : 0); // con la tribuna a reventar, en casa los compañeros rinden un poco más
export const taquilla = (c, casa, tipo) => { const k = (c.stage | 0) + 1; return casa ? Math.round(55 * k * lleno(c) * mejoraSede(c.sede, tipo)) : Math.max(0, Math.round((F(c) - 40) * k * 0.6)); };
/* ---------- MORAL: rendimiento ---------- */
export const nivelMoral = (c) => (M(c) - 60) / 100 * 1.6;     // compañeros bot
export const fisicoMoral = (c) => clamp(Math.round((M(c) - 60) / 8), -6, 5); // tu jugador: aguante y fuerza

/* ---------- PEDIDOS DE LA DIRECTIVA ---------- */
const PED = {
  gana: (k) => [`Ganar ${k} de los próximos 3 partidos`, 3], gol: (k) => [`Meter ${k} goles en 3 partidos`, 3],
  inv: () => ['No perder en los próximos 2 partidos', 2], cero: () => ['Terminar un partido sin recibir goles (tienen 3)', 3],
};
export function pedidoTxt(o) { return o && PED[o.k] ? PED[o.k](o.n)[0] : ''; }
export function nuevoPedido(c) {
  const r = makeRng((c.seed ^ Math.imul((c.matchNo | 0) + 31, 2246822519)) >>> 0); r(); const prev = c.obj && c.obj.k, L = ['gana', 'gol', 'inv', 'cero'].filter((x) => x !== prev), k = L[Math.floor(r() * L.length)];
  const n = k === 'gana' ? 2 : k === 'gol' ? 5 + Math.floor(r() * 3) : 1; c.obj = { k, n, p: 0, q: PED[k](n)[1], m: 130 * ((c.stage | 0) + 1) }; return c.obj;
}
export function sanitizeMed(o) {
  const x = o.obj; o.obj = x && typeof x === 'object' && Object.prototype.hasOwnProperty.call(PED, String(x.k)) ? { k: String(x.k), n: clamp(x.n | 0, 1, 12), p: clamp(x.p | 0, 0, 40), q: clamp(x.q | 0, 1, 3), m: clamp(x.m | 0, 0, 5000) } : null;
  o.accN = Number.isInteger(o.accN) ? o.accN : -1; o.ulti = o.ulti === true;
}
/* ---------- LO QUE EL CLUB PUEDE HACER: una vez por partido ---------- */
export const ACC = [
  { k: 'asado', name: '🍖 Asado del plantel', desc: 'Moral +8', e: { moral: 8 }, c: 60 },
  { k: 'abierto', name: '📣 Entrenamiento abierto', desc: 'Popularidad +6 · Moral -2', e: { fame: 6, moral: -2 }, c: 50 },
  { k: 'reunion', name: '🤝 Reunión con la directiva', desc: 'Directiva +7 · Popularidad -2', e: { board: 7, fame: -2 }, c: 0 },
];
export const accCosto = (c, x) => x.c * ((c.stage | 0) + 1);
export const accLibre = (c) => c.accN !== (c.matchNo | 0);
const pon = (c, e) => { const o = []; for (const [k, l, d] of [['fame', '📣', 40], ['moral', '💪', 60], ['board', '🏢', 60]]) if (e[k]) { const a = n0(c[k], d); c[k] = clamp(a + e[k], 0, 100); if (c[k] !== a) o.push(`${l} ${c[k] > a ? '+' : ''}${c[k] - a}`); } return o.join(' · '); };
export function hazAcc(c, k) {
  const x = ACC.find((q) => q.k === k); if (!x) return { ok: false, why: 'No existe' }; if (!accLibre(c)) return { ok: false, why: 'Ya hicieron algo antes de este partido' };
  const p = accCosto(c, x); if (c.money < p) return { ok: false, why: 'Faltan monedas' }; c.money -= p; c.accN = c.matchNo | 0; return { ok: true, name: x.name, txt: pon(c, x.e) };
}
/* ---------- después del partido ---------- */
// casa: true en casa, false de visita o cancha neutral. Devuelve titulares para el periódico
export function cierreClub(c, { casa, win, draw, gf, ga, ko, tipo }) {
  const out = [], gente = casa ? Math.round(aforo(c.sede, tipo) * lleno(c) / 10) * 10 : 0, t = taquilla(c, casa, tipo);
  if (t > 0) { c.money += t; out.push(casa ? `🎟️ Fueron ${gente.toLocaleString('es')} hinchas (${Math.round(lleno(c) * 100)}% lleno): la taquilla dejó 🪙 ${t}.` : `👕 Los hinchas que viajaron compraron camisetas: 🪙 ${t}.`); }
  const e = { board: win ? 1 : draw ? 0 : ko ? -4 : -2, fame: win ? (gf - ga >= 3 ? 2 : 0) : draw ? 0 : gf - ga <= -3 ? -4 : -1 }; pon(c, e);
  const o = c.obj; if (o) {
    o.q--; if (o.k === 'gana') o.p += win ? 1 : 0; else if (o.k === 'gol') o.p += gf | 0; else if (o.k === 'cero') o.p += ga === 0 ? 1 : 0; else if (!win && !draw) o.p = -9;
    const ok = o.k === 'inv' ? o.p >= 0 && o.q <= 0 : o.p >= o.n, no = !ok && (o.q <= 0 || o.p < 0 || (o.k === 'gana' && o.p + o.q < o.n));
    if (ok) { c.money += o.m; out.push(`🏢 ¡CUMPLIERON con la directiva! "${pedidoTxt(o)}": 🪙 ${o.m} · ${pon(c, { board: 10 })}`); } else if (no) out.push(`🏢 No cumplieron con la directiva: "${pedidoTxt(o)}". ${pon(c, { board: -9, moral: -2 })}`);
    if (ok || no) nuevoPedido(c); } else nuevoPedido(c);
  if (B(c) <= 12) { // el presidente avisa una vez; a la segunda derrota, multa. Nunca se pierde la carrera
    if (!c.ulti) { c.ulti = true; out.push('🏢 ¡ULTIMÁTUM! El presidente avisa: si pierden otra vez, habrá multa.'); }
    else if (!win && !draw) { const m = Math.min(c.money, Math.round(c.money * 0.15 / 10) * 10); c.money -= m; c.board = 35; c.ulti = false; out.push(`🏢 MULTA DE LA DIRECTIVA: les quitan 🪙 ${m} y piden empezar de nuevo. ${pon(c, { moral: -6 })}`); }
  } else if (B(c) >= 30) c.ulti = false;
  return out;
}
/* ---------- lo que se muestra en el club ---------- */
export function panelMed(c) {
  const f = F(c), m = M(c), b = B(c), nv = nivelMoral(c), p = Math.round((1 - factor(c)) * 100);
  return [
    { ic: '📣', n: 'Popularidad', v: f, tx: `Tribuna ${Math.round(lleno(c) * 100)}% llena en casa · los patrocinios pagan ${Math.round(pagaMarca(c) * 100)}%${f >= 70 ? ' · 🔥 la hinchada empuja al equipo' : ''}`, sg: f < 70 ? 'Con 70 la hinchada empuja al equipo en casa' : 'Goleen y ganen para llenar la tribuna' },
    { ic: '💪', n: 'Moral', v: m, tx: nv > 0.05 ? `Tus compañeros juegan mejor (+${nv.toFixed(1)} de nivel) y tú aguantas más` : nv < -0.05 ? `Tus compañeros juegan peor (${nv.toFixed(1)} de nivel) y tú te cansas antes` : 'El equipo rinde normal', sg: m < 60 ? 'Suban de 60 para rendir por encima de lo normal' : 'Ganar la sube; perder la baja' },
    { ic: '🏢', n: 'Directiva', v: b, tx: (p > 0 ? `Todo cuesta ${p}% menos` : p < 0 ? `Todo cuesta ${-p}% más` : 'Precios normales') + (b < 25 ? ' · ⛔ no autoriza fichajes' : ''), sg: b < 25 ? 'Suban de 25 para volver a fichar' : b < 65 ? 'Con 65 y 80 hacen descuento' : b < 80 ? 'Con 80 el descuento sube a 15%' : 'Tienen el mejor descuento' },
  ];
}
