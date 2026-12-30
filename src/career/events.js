// DECISIONES DE CARRERA: entrevistas, escándalos, camiseta, patrocinios y la burla del DT rival.
// Pura (sin DOM): el anfitrión la usa para armar la decisión, mandarla a todos y aplicar lo que se eligió.
import { sanitizeSede, limpiaHave } from './sede.js';
import { precio, pagaMarca, sanitizeMed, nuevoPedido } from './medidores.js';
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
  const st = storyDecision(c, 'pre', { who, rv: fx && fx.rival ? fx.rival.name : 'el rival', ko: !!(fx && fx.knockout) }, r, 0.24);
  if (st) return st;
  if (r() > 0.36 || !fx) return null;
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
  { const draw = res.gf === res.ga && !res.pens; const sx = { who, rv: res.rv || 'el rival', win, draw, lose: !win && !draw, diff: res.gf - res.ga };
    const due = storyDecision(c, 'post', sx, r, (x >= 0.28 && x < 0.66) ? 1 : 0); if (due) return due; }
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
    const pay = Math.round((need === 'winby2' ? 220 : need === 'win' ? 140 : 90) * (c.stage + 1) * pagaMarca(c) / 10) * 10;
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
  if (dec.kind === 'story') storyApply(c, dec, ch);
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
    else { out.lines.push(`🗣️ ¡LO DESTROZAN! ${pr.who} prometió ${pr.type === 'win' ? 'ganar' : 'golear'} y no cumplió. Memes por todos lados. ` + eff(c, { fame: -7, moral: -3 })); out.promise = 'fail'; storyOf(c).f.promFail = true; }
  }
  if (pr && pr.taunt && win) { out.lines.push(`🤐 ¡CALLARON BOCAS! El DT rival que se burló tuvo que irse por la puerta de atrás. ` + eff(c, { fame: 4, money: 80 * (c.stage + 1) })); out.callaron = true; storyOf(c).f.callaron = true; }
  const sp = c.sponsor;
  if (sp && sp.left > 0) {
    const ok = sp.need === 'win' ? win : sp.need === 'winby2' ? diff >= 2 : (win || draw);
    if (ok) { sp.left--; out.lines.push(`🤝 ${sp.brand} paga lo prometido. ` + eff(c, { money: sp.pay })); if (sp.left <= 0) { out.lines.push(`🤝 Terminó el contrato con ${sp.brand}: ¡quedaron felices!`); c.sponsor = null; } }
    else { out.lines.push(`🤝 ${sp.brand} rompió el contrato: no cumplieron la condición. ` + eff(c, { board: -4 })); c.sponsor = null; }
  }
  // racha: cada 3 victorias seguidas, bonus y la hinchada canta el nombre del club
  c.streak = win ? (Math.max(0, c.streak | 0) + 1) : 0;
  if (win && c.streak % 3 === 0) { out.lines.push(`🎶 ¡RACHA DE ${c.streak}! La hinchada canta "¡${String(c.club.name).toUpperCase()}!" sin parar. ` + eff(c, { money: 100 * (c.stage + 1), fame: 4, moral: 4 })); out.streakBonus = c.streak; }
  // la moral sube/baja un poquito con el resultado (la taquilla y los pedidos van en medidores.js)
  eff(c, { moral: win ? 2 : draw ? 0 : -3, fame: win ? 1 : 0 });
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
// sedes que se pueden elegir como cancha propia: todas las que no superan lo que ya alcanzaron
export function basesSede(c, stageVenue) { const r = Math.max(VENUE_RANK[stageVenue] ?? 0, VENUE_RANK[STADIUMS[clamp(c.stadium | 0, 0, STADIUMS.length - 1)].type] ?? 0); return Object.keys(VENUE_RANK).filter((k) => VENUE_RANK[k] <= r); }
export function sedeTipo(c, stageVenue) { const b = c.sede && c.sede.base; return b && b !== 'auto' && basesSede(c, stageVenue).includes(b) ? b : homeVenue(c, stageVenue); }
export function buyStadium(c) {
  const lv = clamp(c.stadium | 0, 0, STADIUMS.length - 1), nx = STADIUMS[lv + 1];
  if (!nx) return { ok: false, why: 'Ya tienen el mejor estadio' };
  const cost = precio(c, nx.cost); if (c.money < cost) return { ok: false, why: 'Faltan monedas' };
  c.money -= cost; c.stadium = lv + 1; return { ok: true, name: nx.name };
}
export const GEAR = [
  { k: 'boots', name: '👟 Botas doradas', desc: 'Los humanos juegan con chimpunes de oro', cost: 900 },
  { k: 'gloves', name: '🧤 Guantes dorados', desc: 'El arquero con guantes de oro', cost: 700 },
  { k: 'ball', name: '⚽ Balón dorado', desc: 'Se juega con balón de oro en casa', cost: 1300 },
];
export function buyGear(c, k) {
  const g = GEAR.find((x) => x.k === k); if (!g) return { ok: false, why: 'No existe' };
  c.gear = c.gear || {}; if (c.gear[k]) return { ok: false, why: 'Ya lo tienen' };
  const cost = precio(c, g.cost); if (c.money < cost) return { ok: false, why: 'Faltan monedas' };
  c.money -= cost; c.gear[k] = true; return { ok: true, name: g.name };
}
// limpia los campos nuevos de una carrera cargada (las viejas no los tienen: valores por defecto)
export function sanitizeExtras(o) {
  meters(o);
  o.streak = Number.isInteger(o.streak) && o.streak >= 0 ? Math.min(o.streak, 9999) : 0;
  o.stadium = Number.isInteger(o.stadium) ? clamp(o.stadium, 0, STADIUMS.length - 1) : 0;
  o.sede = sanitizeSede(o.sede); o.sedeHave = limpiaHave(o.sedeHave);
  const g = o.gear && typeof o.gear === 'object' ? o.gear : {}; o.gear = {}; for (const x of GEAR) if (g[x.k] === true) o.gear[x.k] = true;
  const p = o.promise; o.promise = p && typeof p === 'object' && (p.type === null || ['win', 'winby2'].includes(p.type)) ? { type: p.type, who: String(p.who || '').slice(0, 20), taunt: !!p.taunt } : null;
  const s = o.sponsor; o.sponsor = s && typeof s === 'object' && ['win', 'winby2', 'nolose'].includes(s.need) && Number.isFinite(+s.pay) && Number.isFinite(+s.left)
    ? { brand: String(s.brand || 'Patrocinador').slice(0, 30), need: s.need, pay: clamp(Math.round(+s.pay), 0, 100000), left: clamp(Math.round(+s.left), 0, 3) } : null;
  { const s = o.scn && typeof o.scn === 'object' ? o.scn : {}; o.scn = {}; for (const k of ['pre', 'post', 'promo']) o.scn[k] = [...new Set((Array.isArray(s[k]) ? s[k] : []).filter((x) => Number.isInteger(x) && x >= 0 && x <= 6))]; } // escenas y avisos que ya vieron en cada categoría
  sanitizeMed(o); if (!o.obj) nuevoPedido(o); sanitizeStory(o);
  return o;
}

// ===== HISTORIAS EN CADENA: decisiones que vuelven después (c.story guarda lo que decidieron) =====
// cada evento: when 'pre' (antes del partido) o 'post' (después); cond decide si puede salir;
// una opción puede marcar algo (set), dejar una secuela para más adelante (next) o pedir una animación (anim)
const M = (c) => 40 * (c.stage + 1);
export const STORY = [
  { id: 'cabala', when: 'pre', title: '🧦 LA CÁBALA DEL UTILERO', text: (x) => `El utilero jura que la última vez que ganaron, ${x.who} jugó con las medias al revés. "Si no se las pone así, perdemos", dice muy serio.`,
    choices: [{ label: '🧦 Ponérselas al revés', e: { moral: 3 }, set: 'cabala', next: 'cabala2' }, { label: '🙄 "Yo no creo en eso"', e: { board: 1 } }, { label: '🎁 Regalarle las medias a un hincha', e: { fame: 3 } }] },
  { id: 'cabala2', when: 'post', chain: 1, title: '🧦 ¿FUNCIONÓ LA CÁBALA?', text: (x) => x.win ? '¡Ganaron con las medias al revés! Ahora TODO el vestuario quiere usarlas así.' : 'Perdieron igual con las medias al revés. El utilero dice que fue porque nadie más se las puso.',
    choices: [{ label: '🧦 ¡Todos con medias al revés!', e: { moral: 4, fame: 2 } }, { label: '🧺 Lavarlas de una vez por todas', e: { moral: -2, board: 2 } }] },
  { id: 'apuesta', when: 'pre', title: '🤝 ¡LA APUESTA!', text: (x) => `El capitán de ${x.rv} se acerca en el calentamiento: "El que pierda, lava las camisetas del otro". Las cámaras lo están grabando.`,
    choices: [{ label: '✅ "Trato hecho"', e: { fame: 3, moral: 2 }, next: 'apuesta2' }, { label: '🙅 "Nosotros venimos a jugar"', e: { board: 2 } }] },
  { id: 'apuesta2', when: 'post', chain: 1, title: '🧺 ¡HORA DE PAGAR LA APUESTA!', text: (x) => x.win ? `Ganaron. Los de ${x.rv} llegan con cara larga y un balde para lavar sus camisetas.` : x.draw ? 'Empataron. Nadie sabe quién lava. La prensa se ríe de los dos.' : `Perdieron. Los de ${x.rv} les tiran una funda llena de camisetas sudadas.`,
    choices: (x) => x.win ? [{ label: '📸 Que laven, ¡y con foto!', e: { fame: 5, board: -1 } }, { label: '🤝 Perdonarles la apuesta', e: { board: 3, moral: 1 } }]
      : [{ label: '🧺 Cumplir y lavar con orgullo', e: { fame: 3, moral: -1 } }, { label: '🏃 Hacerse los locos', e: { fame: -5 } }] },
  { id: 'cumbia', when: 'pre', title: '🎤 ¡UN CANTANTE FAMOSO EN EL CAMERINO!', text: () => 'Un cantante de cumbia muy famoso quiere entrar al camerino antes del partido "para dar buena vibra".',
    choices: [{ label: '🎶 Que cante con todos', e: { moral: 5, board: -2 }, next: 'cumbia2', after: 1, anim: 'party' }, { label: '🤳 Selfie y a la concentración', e: { fame: 3 } }, { label: '🚪 No, hay que concentrarse', e: { board: 3, moral: -1 } }] },
  { id: 'cumbia2', when: 'pre', chain: 1, title: '🎵 ¡LA CANCIÓN DEL CLUB!', text: (x) => `El cantante sacó una cumbia sobre el club. El coro dice "${x.club} no se rinde". Ya suena en todas las busetas.`,
    choices: [{ label: '🎺 ¡Que sea el himno oficial!', e: { fame: 6, moral: 2 } }, { label: '✍️ Pedirle que cambie la letra', e: { board: 2 } }, { label: '💰 Cobrarle derechos', e: { fame: -2 }, money: 3 }] },
  { id: 'bus', when: 'pre', title: '🚌 ¡SE DAÑÓ EL BUS!', text: () => 'El bus del club se quedó botado a 10 cuadras del estadio. El chofer dice que "ya mismo" lo arregla.',
    choices: [{ label: '🚕 Taxis amarillos para todos', e: { moral: 2 }, money: -1 }, { label: '🚶 Llegar caminando con la hinchada', e: { fame: 5, moral: 1 }, anim: 'walk' }, { label: '⏳ Pedir que retrasen el partido', e: { board: -3 } }] },
  { id: 'veterinario', when: 'pre', title: '🩹 ¡DOLOR DE TOBILLO!', text: (x) => `${x.who} amaneció con el tobillo hinchado. El médico del club (que en realidad es veterinario) dice que puede jugar.`,
    choices: [{ label: '💪 Jugar igual, por el equipo', e: { moral: 4, board: -1 } }, { label: '🌿 Vendaje con hierbas de la abuelita', e: { fame: 2, moral: 1 } }, { label: '🧊 Hielo y mucha fe', e: { board: 1 } }] },
  { id: 'dtvuelve', when: 'pre', cond: (c) => c.story.f.callaron, title: '🎤 EL DT QUE SE BURLÓ HABLA OTRA VEZ', text: () => 'El DT que se burló de ustedes (y perdió) dice ahora en la radio: "Ese equipo me da miedo".',
    choices: [{ label: '😇 "Respeto a todos"', e: { board: 3 } }, { label: '😏 Burlarse de vuelta', e: { fame: 5, board: -3 } }, { label: '🍲 Invitarlo a un encebollado', e: { fame: 3, moral: 2 } }], unset: 'callaron' },
  { id: 'memoria', when: 'pre', cond: (c) => c.story.f.promFail, title: '📰 "PROMETISTE Y NO CUMPLISTE"', text: (x) => `Un periodista le pone a ${x.who} el video de la promesa que no cumplió. "¿Esta vez sí?"`,
    choices: [{ label: '🙏 Pedir disculpas', e: { fame: 2, board: 1 } }, { label: '🔥 "¡Esta vez SÍ ganamos!"', e: { fame: 3, moral: 3 }, promise: 'win' }, { label: '🤐 Irse sin hablar', e: { fame: -2 } }], unset: 'promFail' },
  { id: 'arbitro', when: 'pre', cond: (c) => c.story.f.ref, title: '🟨 EL MISMO ÁRBITRO', text: () => 'Hoy pita el mismo árbitro al que criticaron la otra vez. Los está mirando desde lejos…',
    choices: [{ label: '🤝 Saludarlo con respeto', e: { board: 2 } }, { label: '😠 Mirarlo feo', e: { fame: 2, moral: 1 } }, { label: '🕶️ Regalarle unas gafas', e: { fame: 5, board: -3 } }], unset: 'ref' },
  { id: 'final', when: 'pre', cond: (c, x) => x.ko, title: '🎙️ CONFERENCIA ANTES DE LA ELIMINATORIA', text: (x) => `Sala llena de periodistas. Mañana se juega todo contra ${x.rv}. "¿Qué le dice al país?"`,
    choices: [{ label: '🏆 "Vamos por la gloria"', e: { moral: 4 }, promise: 'win' }, { label: '😎 "La presión la tienen ellos"', e: { fame: 2, board: 2 } }, { label: '🏘️ "Este partido es para el barrio"', e: { fame: 5, moral: 1 } }] },
  { id: 'directiva', when: 'pre', cond: (c) => c.board < 35, title: '🏢 ¡LA DIRECTIVA ESTÁ BRAVA!', text: () => 'El presidente del club entra al camerino: "O mejoran, o aquí cambia todo".',
    choices: [{ label: '🔥 Prometer la victoria', e: { board: 4 }, promise: 'win' }, { label: '🙏 Pedir paciencia', e: { board: 2 } }, { label: '📣 Que la hinchada los defienda', e: { fame: 2, board: 3, moral: 1 } }] },
  { id: 'fiesta', when: 'post', cond: (c, x) => x.win, title: '🎉 ¡EL VESTUARIO QUIERE FIESTA!', text: () => 'Ganaron y el vestuario es un carnaval. Alguien ya trajo un parlante gigante.',
    choices: [{ label: '🎉 ¡Fiesta en el vestuario!', e: { moral: 5, board: -2 }, anim: 'party' }, { label: '🍽️ Cena tranquila y a dormir', e: { board: 2, moral: 1 } }, { label: '🎆 ¡Fiesta con la hinchada!', e: { fame: 6, board: -4 }, next: 'fiesta2', anim: 'party' }] },
  { id: 'fiesta2', when: 'pre', chain: 1, title: '📸 LAS FOTOS DE LA FIESTA', text: () => 'Las fotos de la fiesta con la hinchada llegaron a la directiva. Hay uno bailando encima de la mesa.',
    choices: [{ label: '🥳 "¡Era para celebrar!"', e: { board: -3, moral: 2 } }, { label: '💸 Pagar una multa voluntaria', e: { board: 4 }, money: -1 }, { label: '🎟️ Invitar a la directiva la próxima', e: { board: 3, fame: 1 } }] },
  { id: 'pelea', when: 'post', cond: (c, x) => x.lose, title: '😤 ¡DISCUSIÓN EN EL CAMERINO!', text: () => 'Dos del equipo se echan la culpa del resultado. Uno ya tiró una botella de cola.',
    choices: [{ label: '🫂 Reunión del capitán', e: { moral: 4 } }, { label: '⏳ Dejar que se calmen solos', e: { moral: -1 } }, { label: '🏃 Castigo: 20 vueltas a la cancha', e: { moral: -2, board: 3 } }] },
  { id: 'oferta', when: 'post', cond: (c, x) => x.win && c.fame > 50, title: '💼 ¡OFERTA DE UN CLUB GRANDE!', text: (x) => `Un club grande de la capital quiere llevarse a ${x.who}… ¡pero para tenerlo de suplente!`,
    choices: [{ label: '❤️ "Me quedo en mi barrio"', e: { fame: 5, moral: 4 } }, { label: '💰 Pedir aumento al club', e: { board: -3 }, money: 3 }, { label: '🤔 "Lo voy a pensar"', e: { fame: -1 }, next: 'oferta2', after: 1 }] },
  { id: 'oferta2', when: 'post', chain: 1, title: '💼 EL CLUB GRANDE INSISTE', text: (x) => `Los de la capital volvieron con más plata para ${x.who}. La hinchada está nerviosa.`,
    choices: [{ label: '🙅 Rechazar para siempre', e: { fame: 4, moral: 3 } }, { label: '🏟️ Que paguen solo por usar su imagen', e: { board: 2 }, money: 5 }] },
  { id: 'memes', when: 'post', cond: (c, x) => x.diff <= -3, title: '😂 ¡LOS MEMES NO PARAN!', text: () => 'Después de la goleada, las redes están llenas de memes del equipo. Hasta tu tía compartió uno.',
    choices: [{ label: '😂 Reírse y compartirlos', e: { fame: 3 } }, { label: '🏋️ Encerrarse a entrenar', e: { moral: 3 } }, { label: '🥔 Culpar a la cancha', e: { fame: -3 } }] },
  { id: 'ole', when: 'post', cond: (c, x) => x.diff >= 3, title: '🙌 ¡GOLEADA! LA HINCHADA PIDE "OLÉ"', text: () => 'Golearon y la hinchada quiere que en el próximo partido se hagan lujos y le griten "¡olé!" al rival.',
    choices: [{ label: '✨ Prometer espectáculo', e: { fame: 4 }, promise: 'win' }, { label: '😇 Humildad ante todo', e: { board: 3 } }] },
  { id: 'robo', when: 'post', cond: (c, x) => x.draw, title: '🟨 ¿FUE ROBO?', text: () => 'Empate con jugadas polémicas. Le preguntan al equipo si el árbitro les robó.',
    choices: [{ label: '😡 "¡Nos robaron!"', e: { fame: 2, board: -2 }, set: 'ref' }, { label: '🤷 "Así es el fútbol"', e: { board: 2 } }] },
  { id: 'nino', when: 'post', title: '⚽ UN NIÑO DE LA ESCUELITA', text: (x) => `Un niño de la escuelita del barrio espera a ${x.who} en la salida. Quiere entrenar con el equipo.`,
    choices: [{ label: '👟 Invitarlo a entrenar', e: { fame: 4, moral: 2 }, next: 'nino2', after: 2 }, { label: '✍️ Foto y autógrafo', e: { fame: 2 } }] },
  { id: 'nino2', when: 'post', chain: 1, title: '🥹 ¡EL NIÑO TE DEDICÓ UN GOL!', text: (x) => `El niño que entrenó con ustedes metió un golazo en su torneo y se lo dedicó a ${x.who}.`,
    choices: [{ label: '🏟️ Ir a verlo jugar la final', e: { fame: 5, moral: 3 } }, { label: '👕 Mandarle una camiseta firmada', e: { fame: 3 } }] },
  { id: 'funeraria', when: 'post', title: '⚰️ UN PATROCINADOR RARO', text: () => 'La funeraria "Descanse en Paz" quiere salir en la camiseta con el lema: "Te esperamos".',
    choices: [{ label: '💰 Aceptar, la plata es la plata', e: { fame: -3 }, money: 2 }, { label: '🙅 Rechazar', e: { fame: 1 } }] },
  { id: 'viral', when: 'post', cond: (c, x) => x.win, title: '📱 ¡VIDEO VIRAL!', text: (x) => `Un video de ${x.who} bailando en el camerino tiene un millón de vistas.`,
    choices: [{ label: '💃 Hacerlo el baile oficial del club', e: { fame: 4, moral: 3 }, anim: 'party' }, { label: '📲 Subir otro video', e: { fame: 5, board: -1 } }, { label: '🗑️ Pedir que lo borren', e: { fame: -1, board: 2 } }] },
  { id: 'apodo', when: 'post', title: '📰 ¡NUEVO APODO!', text: (x) => `La prensa bautizó a ${x.who} como "${x.nick}". Ya hay camisetas piratas con ese nombre.`,
    choices: [{ label: '😎 "Me encanta"', e: { fame: 3 } }, { label: '😒 "No me digan así"', e: { fame: 1, moral: -1 } }, { label: '👕 Venderlas en la tienda del club', e: { board: 2 }, money: 2 }] },
];
const NICKS = ['El Tractor', 'La Pulga del Barrio', 'El Bolón', 'Mano de Piedra', 'El Encebollado', 'La Saeta Manaba', 'El Chifle', 'El Patacón', 'Pies de Seda', 'El Terremoto'];
export function storyOf(c) {
  const s = c.story && typeof c.story === 'object' ? c.story : {};
  c.story = { f: s.f && typeof s.f === 'object' ? s.f : {}, q: Array.isArray(s.q) ? s.q : [], seen: s.seen && typeof s.seen === 'object' ? s.seen : {} };
  return c.story;
}
function buildStory(c, ev, x) {
  const ch = typeof ev.choices === 'function' ? ev.choices(x) : ev.choices;
  return { kind: 'story', sid: ev.id, title: ev.title, text: ev.text(x), choices: ch.map((o) => ({ ...o, money: undefined, e: { ...(o.e || {}), ...(o.money ? { money: o.money * M(c) } : {}) } })), unset: ev.unset || null };
}
// primero las secuelas pendientes; si no hay, a veces un evento nuevo del montón
export function storyDecision(c, when, x, r, chance) {
  const S = storyOf(c), now = c.matchNo | 0;
  S.q = S.q.filter((q) => q && q.at >= now - 4).slice(-6);
  x = { ...x, nick: NICKS[Math.floor(r() * NICKS.length)], club: (c.club && c.club.name) || 'el club' };
  const qi = S.q.findIndex((q) => q.at <= now && STORY.some((e) => e.id === q.id && e.when === when));
  if (qi >= 0) { const ev = STORY.find((e) => e.id === S.q[qi].id); S.q.splice(qi, 1); S.seen[ev.id] = now; return buildStory(c, ev, x); }
  if (r() >= chance) return null;
  const pool = STORY.filter((e) => e.when === when && !e.chain && !(S.seen[e.id] >= now - 6 && S.seen[e.id] != null) && (!e.cond || e.cond(c, x)));
  if (!pool.length) return null;
  // los que dependen de algo que pasó antes salen primero
  const strong = pool.filter((e) => e.cond && e.id !== 'fiesta' && e.id !== 'pelea'), ev = strong.length && r() < 0.6 ? strong[Math.floor(r() * strong.length)] : pool[Math.floor(r() * pool.length)];
  S.seen[ev.id] = now;
  return buildStory(c, ev, x);
}
function storyApply(c, dec, ch) {
  const S = storyOf(c);
  if (ch.set) S.f[ch.set] = true;
  if (dec.unset) delete S.f[dec.unset];
  if (ch.next) { const nx = STORY.find((e) => e.id === ch.next); if (nx) S.q.push({ id: nx.id, at: (c.matchNo | 0) + (nx.when === 'post' ? 1 : 0) + (ch.after | 0) }); }
}
function sanitizeStory(o) {
  const s = storyOf(o), ids = new Set(STORY.map((e) => e.id)), f = {};
  for (const k of Object.keys(s.f).slice(0, 30)) if (/^[a-zA-Z0-9_]{1,20}$/.test(k) && s.f[k] === true) f[k] = true;
  const seen = {}; for (const k of Object.keys(s.seen)) if (ids.has(k) && Number.isFinite(+s.seen[k])) seen[k] = Math.round(+s.seen[k]);
  o.story = { f, q: s.q.filter((q) => q && ids.has(q.id) && Number.isFinite(+q.at)).slice(-6).map((q) => ({ id: q.id, at: Math.round(+q.at) })), seen };
}
