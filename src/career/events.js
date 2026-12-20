// DECISIONES DE CARRERA: entrevistas, escándalos, camiseta, patrocinios y la burla del DT rival.
// Pura (sin DOM): el anfitrión la usa para armar la decisión, mandarla a todos y aplicar lo que se eligió.
import { makeRng, clamp } from '../sim/const.js';

// medidores del club (0..100): popularidad, moral del vestuario, relación con la directiva
export function meters(c) {
  const v = (x, d) => (Number.isFinite(+x) ? clamp(Math.round(+x), 0, 100) : d);
  c.fame = v(c.fame, 40); c.moral = v(c.moral, 60); c.board = v(c.board, 60);
  return { fame: c.fame, moral: c.moral, board: c.board };
}
function eff(c, e) {
  meters(c);
  const out = [];
  for (const [k, lbl] of [['fame', '📣 Popularidad'], ['moral', '💪 Moral'], ['board', '🏢 Directiva']]) {
    if (!e[k]) continue;
    c[k] = clamp(c[k] + e[k], 0, 100); out.push(`${lbl} ${e[k] > 0 ? '+' : ''}${e[k]}`);
  }
  if (e.money) { c.money = Math.max(0, c.money + e.money); out.push(`🪙 ${e.money > 0 ? '+' : ''}${e.money}`); }
  return out.join(' · ');
}
const pick = (r, a) => a[Math.floor(r() * a.length)];

// ¿toca decisión antes del partido? (a veces: entrevista)
export function preMatchDecision(c, fx, seed, who) {
  const r = makeRng((seed ^ 0x51ed) >>> 0);
  if (r() > 0.32 || !fx) return null;
  const rv = fx.rival.name, taunt = r() < 0.45;
  const intro = taunt
    ? `El DT de ${rv} dijo en rueda de prensa: "${pick(r, ['A esos los goleamos con los suplentes', 'Ni sé cómo se llama ese equipito', 'Que traigan pañuelos para llorar', 'Mi abuelita juega mejor que su delantero'])}". El periodista le pone el micrófono a ${who}…`
    : `Antes del partido contra ${rv}, la prensa rodea a ${who}. "¿Qué le dice a la hinchada?"`;
  return {
    kind: 'interview', title: taunt ? '🎤 ¡EL DT RIVAL SE BURLA!' : '🎤 ENTREVISTA ANTES DEL PARTIDO', text: intro, taunt,
    choices: [
      { label: '😇 "Respeto al rival, vamos partido a partido"', e: { board: 3, moral: 2 }, promise: null },
      { label: '😎 "Vamos a ganar, la hinchada lo merece"', e: { fame: 3, moral: 3 }, promise: 'win' },
      { label: '🔥 "¡Los vamos a golear!"', e: { fame: 6, moral: 5, board: -2 }, promise: 'winby2' },
    ],
  };
}
// ¿toca decisión después del partido?
export function postMatchDecision(c, res, seed, who) {
  const r = makeRng((seed ^ 0xbeef) >>> 0), x = r();
  const win = res.gf > res.ga || (res.pens && res.pens[0] > res.pens[1]);
  if (win && x < 0.28) return {
    kind: 'shirt', title: '👕 ¡UN HINCHA PIDE LA CAMISETA!', text: `Un niño con la cara pintada se acerca a ${who} y le pide la camiseta. Las cámaras lo están grabando…`,
    choices: [{ label: '👕 Dársela y abrazarlo', e: { fame: 5, moral: 1 } }, { label: '✍️ Solo firmarle la gorra', e: { fame: 1 } }, { label: '🙅 Seguir de largo', e: { fame: -4 } }],
  };
  if (x > 0.86) return {
    kind: 'scandal', title: '📰 ¡ESCÁNDALO!', text: `"¿${who} fue visto en una fiesta la noche antes del partido?" Las fotos están borrosas pero las redes explotaron.`,
    choices: [
      { label: '🙏 Pedir disculpas a la hinchada', e: { fame: -1, board: 3, moral: 1 } },
      { label: '❌ Desmentirlo: "Es mentira"', e: r() < 0.55 ? { fame: 3, board: 1 } : { fame: -6, board: -4 }, risky: true },
      { label: '🤷 No decir nada', e: { fame: -3 } },
    ],
  };
  if (x > 0.74 && !(c.sponsor && c.sponsor.left > 0)) {
    const brands = ['Encebollados Don Pepe', 'Canguil Explosivo', 'Colas La Brava', 'Chifles El Manaba', 'Bolones Express', 'Ferretería El Clavo'];
    const brand = pick(r, brands), need = pick(r, ['win', 'winby2', 'nolose']);
    const pay = (need === 'winby2' ? 220 : need === 'win' ? 140 : 90) * (c.stage + 1);
    return {
      kind: 'sponsor', title: '🤝 ¡OFERTA DE PATROCINIO!', text: `"${brand}" quiere salir en la camiseta. Pagan 🪙 ${pay} por partido si ${need === 'win' ? 'ganan' : need === 'winby2' ? 'ganan por 2 o más' : 'no pierden'}, durante 3 partidos. Si no cumplen, se van.`,
      choices: [{ label: '✅ Aceptar', e: { board: 4 }, sponsor: { brand, need, pay, left: 3 } }, { label: '🙅 Rechazar', e: { fame: 1 } }],
    };
  }
  return null;
}
export function applyDecision(c, dec, i, who) {
  const ch = dec && dec.choices && dec.choices[i]; if (!ch) return '';
  let txt = eff(c, ch.e || {});
  if (ch.promise) c.promise = { type: ch.promise, who: String(who || '').slice(0, 20), taunt: !!dec.taunt };
  else if (dec.kind === 'interview') c.promise = dec.taunt ? { type: null, who: String(who || '').slice(0, 20), taunt: true } : null;
  if (ch.sponsor) c.sponsor = { ...ch.sponsor };
  return txt;
}
// al terminar el partido: cumplir promesas, patrocinio, racha (devuelve titulares y efectos)
export function settleAfterMatch(c, res, win, draw) {
  meters(c);
  const out = { lines: [] }, diff = res.gf - res.ga;
  const pr = c.promise; c.promise = null;
  if (pr && pr.type) {
    const ok = pr.type === 'win' ? win : diff >= 2;
    if (ok) { out.lines.push(`🗣️ ¡${pr.who} CUMPLIÓ SU PALABRA! Es el nuevo ídolo de la hinchada. ` + eff(c, { fame: 6, moral: 3 })); out.promise = 'ok'; }
    else { out.lines.push(`🗣️ ¡LO DESTROZAN! ${pr.who} prometió ${pr.type === 'win' ? 'ganar' : 'golear'} y no cumplió. Memes por todos lados. ` + eff(c, { fame: -7, moral: -3 })); out.promise = 'fail'; }
  }
  if (pr && pr.taunt && win) { out.lines.push(`🤐 ¡CALLARON BOCAS! El DT rival que se burló tuvo que irse por la puerta de atrás. ` + eff(c, { fame: 4, money: 80 * (c.stage + 1) })); out.callaron = true; }
  const sp = c.sponsor;
  if (sp && sp.left > 0) {
    const ok = sp.need === 'win' ? win : sp.need === 'winby2' ? diff >= 2 : (win || draw);
    if (ok) { sp.left--; out.lines.push(`🤝 ${sp.brand} paga lo prometido. ` + eff(c, { money: sp.pay })); if (sp.left <= 0) { out.lines.push(`🤝 Terminó el contrato con ${sp.brand}: ¡quedaron felices!`); c.sponsor = null; } }
    else { out.lines.push(`🤝 ${sp.brand} rompió el contrato: no cumplieron la condición. ` + eff(c, { board: -4 })); c.sponsor = null; }
  }
  // racha: cada 3 victorias seguidas, bonus y la hinchada canta el nombre del club
  c.streak = win ? (Math.max(0, c.streak | 0) + 1) : 0;
  if (win && c.streak % 3 === 0) { out.lines.push(`🎶 ¡RACHA DE ${c.streak}! La hinchada canta "¡${String(c.club.name).toUpperCase()}!" sin parar. ` + eff(c, { money: 100 * (c.stage + 1), fame: 4, moral: 4 })); out.streakBonus = c.streak; }
  // la moral sube/baja un poquito con el resultado; la popularidad da monedas extra
  eff(c, { moral: win ? 2 : draw ? 0 : -3, fame: win ? 1 : 0 });
  const fameMoney = Math.round((c.fame - 40) * (c.stage + 1) * 0.8);
  if (fameMoney > 0) { c.money += fameMoney; out.fameMoney = fameMoney; }
  return out;
}

// ===== ESTADIO QUE CRECE y UTILERÍA (se compran con monedas) =====
export const STADIUMS = [
  { type: 'tierra', name: 'Cancha de tierra', cost: 0 },
  { type: 'barrio', name: 'Sintética con graderío', cost: 700 },
  { type: 'provincia', name: 'Estadio de provincia', cost: 1800 },
  { type: 'grande', name: 'Estadio grande con torres de luz', cost: 4200 },
  { type: 'mundial', name: 'Estadio moderno', cost: 9000 },
];
const VENUE_RANK = { tierra: 0, calle: 0, playa: 0, barrio: 1, provincia: 2, altura: 2, grande: 3, mundial: 4 };
// en casa se juega en tu estadio, pero nunca en uno peor que el de la etapa
export function homeVenue(c, stageVenue) {
  const lv = clamp(c.stadium | 0, 0, STADIUMS.length - 1);
  return lv > 0 && STADIUMS[lv] && (VENUE_RANK[STADIUMS[lv].type] ?? 0) > (VENUE_RANK[stageVenue] ?? 0) ? STADIUMS[lv].type : stageVenue;
}
export function buyStadium(c) {
  const lv = clamp(c.stadium | 0, 0, STADIUMS.length - 1), nx = STADIUMS[lv + 1];
  if (!nx) return { ok: false, why: 'Ya tienen el mejor estadio' };
  if (c.money < nx.cost) return { ok: false, why: 'Faltan monedas' };
  c.money -= nx.cost; c.stadium = lv + 1; return { ok: true, name: nx.name };
}
export const GEAR = [
  { k: 'boots', name: '👟 Botas doradas', desc: 'Los humanos juegan con chimpunes de oro', cost: 900 },
  { k: 'gloves', name: '🧤 Guantes dorados', desc: 'El arquero con guantes de oro', cost: 700 },
  { k: 'ball', name: '⚽ Balón dorado', desc: 'Se juega con balón de oro en casa', cost: 1300 },
];
export function buyGear(c, k) {
  const g = GEAR.find((x) => x.k === k); if (!g) return { ok: false, why: 'No existe' };
  c.gear = c.gear || {}; if (c.gear[k]) return { ok: false, why: 'Ya lo tienen' };
  if (c.money < g.cost) return { ok: false, why: 'Faltan monedas' };
  c.money -= g.cost; c.gear[k] = true; return { ok: true, name: g.name };
}
// limpia los campos nuevos de una carrera cargada (las viejas no los tienen: valores por defecto)
export function sanitizeExtras(o) {
  meters(o);
  o.streak = Number.isInteger(o.streak) && o.streak >= 0 ? Math.min(o.streak, 9999) : 0;
  o.stadium = Number.isInteger(o.stadium) ? clamp(o.stadium, 0, STADIUMS.length - 1) : 0;
  const g = o.gear && typeof o.gear === 'object' ? o.gear : {}; o.gear = {}; for (const x of GEAR) if (g[x.k] === true) o.gear[x.k] = true;
  const p = o.promise; o.promise = p && typeof p === 'object' && (p.type === null || ['win', 'winby2'].includes(p.type)) ? { type: p.type, who: String(p.who || '').slice(0, 20), taunt: !!p.taunt } : null;
  const s = o.sponsor; o.sponsor = s && typeof s === 'object' && ['win', 'winby2', 'nolose'].includes(s.need) && Number.isFinite(+s.pay) && Number.isFinite(+s.left)
    ? { brand: String(s.brand || 'Patrocinador').slice(0, 30), need: s.need, pay: clamp(Math.round(+s.pay), 0, 100000), left: clamp(Math.round(+s.left), 0, 3) } : null;
  return o;
}
