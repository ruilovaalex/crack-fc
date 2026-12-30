import { precio } from './medidores.js';
// TU ESTADIO: qué se puede cambiar, qué valores se aceptan y qué cuesta monedas. Datos puros: sin dibujo ni página.
// c.sede = null significa "como viene de fábrica": las carreras viejas se ven igual que siempre.
const HEX = /^#[0-9a-f]{6}$/i, isO = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
export const BASES = ['tierra', 'barrio', 'provincia', 'grande', 'altura', 'mundial', 'playa', 'calle'];
// cada lista: [valor, nombre]; el primero es el de siempre
export const OPC = {
  tono: [[0, 'De siempre'], [1, 'Oscuro'], [2, 'Claro'], [3, 'Seco'], [4, 'Azulado']],
  corte: [['auto', 'De siempre'], ['franjas', 'Franjas'], ['finas', 'Franjas finas'], ['cuadros', 'Cuadros'], ['circulos', 'Círculos'], ['liso', 'Liso']],
  tam: [['normal', 'Normal'], ['compacta', 'Compacta'], ['amplia', 'Amplia']],
  gradas: [['auto', 'De siempre'], ['una', 'Una'], ['dos', 'Dos, frente a frente'], ['cuatro', 'Los cuatro lados']],
  techo: [['auto', 'De siempre'], ['no', 'Sin techo'], ['si', 'Tribuna principal'], ['todo', 'Todas las tribunas']],
  techoE: [['plano', 'Plano'], ['inclinado', 'Inclinado'], ['curvo', 'Curvo'], ['lona', 'Lona a rayas'], ['vidrio', 'Vidrio']],
  torre: [['auto', 'De siempre'], ['postes', 'Postes bajos'], ['torres', 'Torres altas']],
  pant: [['auto', 'De siempre'], ['no', 'Sin pantalla'], ['una', 'Una'], ['dos', 'Dos']],
  estat: [['no', 'Sin estatuas'], ['copa', 'Copa'], ['balon', 'Balón'], ['jugador', 'Goleador'], ['estrella', 'Estrella']],
  centro: [['no', 'Nada'], ['escudo', 'Escudo'], ['nombre', 'Siglas'], ['estrella', 'Estrella']],
  salida: [['no', 'Normal'], ['papel', 'Papelitos'], ['humo', 'Humo de colores'], ['fuegos', 'Fuegos artificiales']],
  luz: [['auto', 'De siempre'], ['blanca', 'Blanca'], ['calida', 'Cálida'], ['club', 'Color del club']],
  vest: [['auto', 'De siempre'], ['tierra', 'Tabla pintada'], ['barrio', 'Neón'], ['calle', 'Grafiti'], ['provincia', 'Feria'], ['altura', 'Andino'], ['playa', 'Playero'], ['grande', 'Pantalla LED'], ['mundial', 'LED moderno']],
  pat: [['mezcla', 'Mezclados'], ['liso', 'Todos iguales'], ['franjas', 'Franjas'], ['mitades', 'Mitad y mitad'], ['bloques', 'Mosaico']],
  band: [['auto', 'De siempre'], ['pocas', 'Pocas'], ['muchas', 'Muchas']],
  tifo: [['no', 'Sin tifo'], ['colores', 'Colores'], ['escudo', 'Escudo'], ['texto', 'Frase']],
  palo: [[0, 'Blanco'], [1, 'Amarillo'], [2, 'Rojo'], [3, 'Celeste'], [4, 'Negro']],
  redD: [['lisa', 'Lisa'], ['franjas', 'A franjas']],
  ent: [['auto', 'De siempre'], ['ciudad', 'Ciudad'], ['montanas', 'Montañas'], ['bosque', 'Bosque']],
  hora: [['auto', 'De siempre'], ['dia', 'Día'], ['tarde', 'Atardecer'], ['noche', 'Noche']],
  clima: [['auto', 'Al azar'], ['sol', 'Despejado'], ['lluvia', 'Lluvia'], ['neblina', 'Neblina']],
};
export const ICONOS = ['⚽', '⭐', '🏆', '🔥', '🦁', '🦅', '🐍', '⚡', '👑', '💪', '🍕', '🎵', '🚀', '💎', '🌊', '🌋'];
export const PALOS = ['#ffffff', '#ffd62e', '#e23b3b', '#58c4ff', '#1b1e24'];
// [claro, oscuro] de cada tono según la superficie; el tono 0 es el de fábrica
export const TONOS = {
  pasto: [null, ['#3f6f35', '#346030'], ['#6fa352', '#5e9246'], ['#8a8f4a', '#7c8242'], ['#3f7f6a', '#356f5c']],
  cemento: [null, ['#4a6fa0', '#4a6fa0'], ['#4c8063', '#4c8063'], ['#a05a48', '#a05a48'], ['#6b5a94', '#6b5a94']],
  tierra: [null, ['#7d583a', '#7d583a'], ['#b98d63', '#b98d63'], ['#a5603f', '#a5603f'], ['#8b8177', '#8b8177']],
  arena: [null, ['#c4a466', '#c4a466'], ['#ecdcb2', '#ecdcb2'], ['#d9a77c', '#d9a77c'], ['#cfc6b4', '#cfc6b4']],
};
export const TONO_LBL = { cemento: ['De siempre', 'Azul', 'Verde', 'Ladrillo', 'Morado'], tierra: ['De siempre', 'Oscura', 'Clara', 'Rojiza', 'Gris'], arena: ['De siempre', 'Dorada', 'Blanca', 'Rosada', 'Gris'] };
const COL = ['muro', 'lin', 'as1', 'as2', 'techoC', 'vc', 'marco', 'p1', 'p2', 'red'];
export const SEDE_DEF = Object.freeze({ nom: '', base: 'auto', tono: 0, corte: 'auto', as1: null, as2: null, tam: 'normal', gradas: 'auto', techo: 'auto', techoE: 'plano', techoC: null, muro: null, torre: 'auto', pant: 'auto', estat: 'no', centro: 'no', lin: null, salida: 'no', luz: 'auto', vest: 'auto', vt: [], vi: [], vc: null, marco: null, p1: null, p2: null, pat: 'mezcla', band: 'auto', tr: [], tifo: 'no', tifoT: '', palo: 0, red: null, redD: 'lisa', ent: 'auto', hora: 'auto', clima: 'auto' });
export const TXT = { nom: 24, vt: 18, tr: 20, tifoT: 14, nV: 4, nT: 3 }; // letras y cantidad máximas
export function limpiaTxt(s, max) { return typeof s !== 'string' ? '' : [...s.slice(0, 400).normalize('NFC').replace(/[\p{Cc}\p{Cf}<>&"'`\u2028\u2029]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, max).join('').trim(); }
// única puerta: guardado, importado o recibido por internet, todo pasa por aquí. Ante la duda, null (estadio de fábrica)
export function sanitizeSede(o) {
  if (!isO(o)) return null; const has = (k) => Object.prototype.hasOwnProperty.call(o, k), r = { ...SEDE_DEF };
  r.nom = limpiaTxt(has('nom') ? o.nom : '', TXT.nom); r.tifoT = limpiaTxt(has('tifoT') ? o.tifoT : '', TXT.tifoT).toUpperCase();
  if (has('base') && BASES.includes(o.base)) r.base = o.base;
  for (const k in OPC) if (has(k) && OPC[k].some((x) => x[0] === o[k])) r[k] = o[k];
  for (const k of COL) if (has(k) && typeof o[k] === 'string' && HEX.test(o[k])) r[k] = o[k].toLowerCase();
  const L = (k, n) => (has(k) && Array.isArray(o[k]) ? o[k].slice(0, n) : []);
  r.vt = []; r.vi = []; const vi = L('vi', TXT.nV); L('vt', TXT.nV).forEach((s, i) => { const t = limpiaTxt(s, TXT.vt).toUpperCase(); if (t) { r.vt.push(t); r.vi.push(Number.isInteger(vi[i]) && vi[i] >= 0 && vi[i] < ICONOS.length ? vi[i] : 0); } });
  r.tr = L('tr', TXT.nT).map((s) => limpiaTxt(s, TXT.tr).toUpperCase()).filter(Boolean);
  return JSON.stringify(r) === JSON.stringify(SEDE_DEF) ? null : r;
}
// lo que cuesta monedas (una sola vez) o se regala al llegar a una categoría
export const SEDE_ITEMS = [
  { id: 'luz', name: '💡 Luces de color', desc: 'Luces cálidas o del color del club', cost: 200, st: 1, k: 'luz' },
  { id: 'vest', name: '📣 Estilos de vallas', desc: 'Neón, grafiti, LED y más', cost: 250, st: 1, k: 'vest' },
  { id: 'tifo', name: '🎌 Tifo gigante', desc: 'Una tela enorme sobre la tribuna', cost: 350, st: 2, k: 'tifo' },
  { id: 'ent', name: '🏙️ Alrededores', desc: 'Ciudad, montañas o bosque', cost: 350, st: 2, k: 'ent' },
  { id: 'techo', name: '🏗️ Techo', desc: 'Techar la tribuna donde no hay', cost: 450, st: 3, k: 'techo', v: ['si', 'todo'] },
  { id: 'gradas', name: '🏟️ Más tribunas', desc: 'Tribunas en uno, dos o los cuatro lados', cost: 500, st: 2, k: 'gradas' },
  { id: 'pant', name: '📺 Pantalla gigante', desc: 'Con el marcador en vivo', cost: 400, st: 3, k: 'pant', v: ['una', 'dos'] },
  { id: 'torre', name: '🗼 Torres de luz', desc: 'Cuatro torres altas en las esquinas', cost: 300, st: 2, k: 'torre', v: ['torres'] },
  { id: 'estat', name: '🗿 Estatuas doradas', desc: 'Dos estatuas junto a la cancha', cost: 550, st: 4, k: 'estat' },
  { id: 'salida', name: '🎆 Salida de fiesta', desc: 'Papelitos, humo o fuegos cuando salen los equipos', cost: 300, st: 1, k: 'salida' },
  { id: 'amplia', name: '🪑 Tribuna amplia', desc: 'Más filas y más hinchas', cost: 600, st: 3, k: 'tam', v: ['amplia'] },
];
// opciones que en esa cancha no cambian nada: el editor no las ofrece
const LLENAS = ['grande', 'mundial'];
export const sirve = (k, v, tipo) => !(k === 'gradas' && LLENAS.includes(tipo) && v !== 'auto') && !(k === 'tam' && LLENAS.includes(tipo) && v !== 'normal') && !(k === 'techo' && ((v === 'si' && LLENAS.includes(tipo)) || (v === 'todo' && tipo === 'mundial')));
// cuánta gente entra y cuánto más rinde la taquilla por lo que se construyó
const AFORO = { tierra: 300, calle: 500, playa: 600, barrio: 900, provincia: 4000, altura: 6500, grande: 22000, mundial: 45000 };
const nGradas = (s, tipo) => (!s || LLENAS.includes(tipo) ? 0 : { una: 1, dos: 2, cuatro: 4 }[s.gradas] || 0);
export function aforo(s, tipo) { const chica = !LLENAS.includes(tipo), t = !s || !chica ? 1 : s.tam === 'amplia' ? 1.35 : s.tam === 'compacta' ? 0.75 : 1; return Math.round((AFORO[tipo] || 500) * t * (1 + 0.3 * nGradas(s, tipo)) / 10) * 10; }
export function mejoraSede(s, tipo) { if (!s) return 1; let k = 1 + 0.08 * nGradas(s, tipo); if (s.tam === 'amplia' && !LLENAS.includes(tipo)) k += 0.15; if (s.tam === 'compacta' && !LLENAS.includes(tipo)) k -= 0.1; if (s.techo === 'si') k += 0.08; if (s.techo === 'todo') k += 0.14; if (s.pant === 'una') k += 0.08; if (s.pant === 'dos') k += 0.12; if (s.estat !== 'no') k += 0.05; if (s.salida !== 'no') k += 0.05; if (s.tifo !== 'no') k += 0.04; return Math.round(k * 100) / 100; }
// estilos listos para empezar de una; lo que no se haya comprado sale con candado como siempre
export const ESTILOS = [
  ['caldera', '🔥 Caldera', { gradas: 'cuatro', tam: 'amplia', luz: 'club', vest: 'barrio', pat: 'liso', band: 'muchas', tifo: 'texto', salida: 'humo', hora: 'noche', corte: 'cuadros', centro: 'nombre' }],
  ['elegante', '🎩 Elegante', { techo: 'todo', techoE: 'vidrio', muro: '#e8eaee', luz: 'blanca', vest: 'mundial', pant: 'dos', corte: 'finas', centro: 'escudo', pat: 'mitades', hora: 'tarde' }],
  ['fiesta', '🎉 Carnaval', { gradas: 'dos', techo: 'si', techoE: 'lona', vest: 'provincia', pat: 'bloques', band: 'muchas', tifo: 'colores', salida: 'papel', redD: 'franjas', hora: 'dia', ent: 'ciudad', centro: 'estrella' }],
  ['clasico', '🏛️ Clásico', { techo: 'si', techoE: 'inclinado', muro: '#b9aa90', torre: 'torres', estat: 'jugador', corte: 'franjas', pat: 'franjas', hora: 'tarde', ent: 'bosque', centro: 'escudo' }],
  ['futuro', '🚀 Del futuro', { techo: 'todo', techoE: 'curvo', muro: '#2a3040', luz: 'club', vest: 'grande', pant: 'dos', estat: 'estrella', salida: 'fuegos', corte: 'circulos', hora: 'noche', ent: 'ciudad', centro: 'estrella' }],
];
// ¿qué extra necesita este valor? (null: es gratis)
export const itemDe = (k, v) => SEDE_ITEMS.find((x) => x.k === k && v !== SEDE_DEF[k] && (!x.v || x.v.includes(v))) || null;
export const tieneSede = (c, id) => { const x = SEDE_ITEMS.find((y) => y.id === id); return !!x && ((c.sedeHave || []).includes(id) || (c.stage | 0) >= x.st); };
export const faltan = (c, s) => (s ? SEDE_ITEMS.filter((x) => itemDe(x.k, s[x.k]) === x && !tieneSede(c, x.id)) : []);
export function soloPermitido(c, s, bases) { const r = { ...SEDE_DEF, ...(s || {}) }; for (const x of faltan(c, r)) r[x.k] = SEDE_DEF[x.k]; if (r.base !== 'auto' && bases && !bases.includes(r.base)) r.base = 'auto'; return sanitizeSede(r); }
export const limpiaHave = (a) => (Array.isArray(a) ? SEDE_ITEMS.filter((x) => a.includes(x.id)).map((x) => x.id) : []);
export function buySede(c, id) {
  const x = SEDE_ITEMS.find((y) => y.id === id); if (!x) return { ok: false, why: 'No existe' };
  if (tieneSede(c, id)) return { ok: false, why: 'Ya lo tienen' }; const cost = precio(c, x.cost); if (c.money < cost) return { ok: false, why: 'Faltan monedas' };
  c.money -= cost; c.sedeHave = limpiaHave([...(c.sedeHave || []), id]); return { ok: true, name: x.name };
}
// lo ganado por categoría queda guardado aunque después desciendan
export function darPorEtapa(c) { c.sedeHave = SEDE_ITEMS.filter((x) => tieneSede(c, x.id)).map((x) => x.id); }
// hora y clima elegidos para los partidos de local
const NOCHE = ['grande', 'calle', 'mundial', 'barrio'];
export const nocheDe = (s, tipo, azar) => (!s || s.hora === 'auto' ? azar : s.hora === 'noche' ? !['grande', 'calle', 'mundial'].includes(tipo) : false);
export const climaDe = (s, azar) => (!s || s.clima === 'auto' ? azar : s.clima === 'lluvia' ? 'rain' : s.clima === 'neblina' ? 'fog' : 'clear');
export const esNocturna = (s, tipo, night) => (s && (s.hora === 'dia' || s.hora === 'tarde') ? false : !!night || NOCHE.includes(tipo));
