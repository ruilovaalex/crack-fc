// JUGAR CON EL DEDO: palanca flotante a la izquierda y botones a la derecha. Solo aparece en pantallas táctiles; con teclado no cambia nada.
// No toca el partido: escribe en la misma entrada que el teclado (input.js), así en línea y contra bots funciona igual.
import { pon, palanca, sueltaTodo, setTactil } from './input.js';
const BT = [ // acción, texto atacando, texto defendiendo
  ['shoot', 'TIRO', 'QUITAR'], ['pass', 'PASE', 'BARRIDA'], ['run', 'CORRER', 'PRESIÓN'], ['drib', 'REGATE', ''], ['ask', 'PICA', ''],
], ARQ = { shoot: 'ATAJAR', pass: '', run: 'ACHICAR' }, ARQB = { shoot: 'DESPEJE', pass: 'SAQUE', run: 'CORRER', drib: '', ask: '' }; // siendo arquero: sin balón y con él en las manos
const R = 56, MUERTO = 0.2, A_FONDO = 1.35; // radio de la palanca en px · zona muerta · si el dedo se pasa del borde, corre
let on = false, box = null, joy = null, base = null, knob = null, B = {}, dedo = null, cx = 0, cy = 0, H = null, vis = null, modo = '', lock = null, pantalla = false, medio = null;
export const esTactil = () => on;
// AJUSTES de los botones: tamaño, mano, transparencia, vibración y correr solo. Se guardan en este teléfono.
const AJ = { tam: 1, zurdo: 0, op: 1, vib: 1, auto: 0 }, OPC = {
  tam: ['Tamaño', ['Chico', 'Normal', 'Grande']], op: ['Se ven', ['Poco', 'Normal', 'Mucho']], zurdo: ['Palanca', ['Izquierda', 'Derecha']], auto: ['Correr', ['Al llevarla a fondo', 'Siempre']], vib: ['Vibración', ['No', 'Sí']] };
try { const g = JSON.parse(localStorage.getItem('crackfc.tactil') || '{}'); for (const k in AJ) if (Number.isInteger(g[k]) && g[k] >= 0 && g[k] < OPC[k][1].length) AJ[k] = g[k]; } catch { /* */ }
export function vibra(ms) { try { if (on && AJ.vib && navigator.vibrate) navigator.vibrate(ms); } catch { /* */ } }
function aplica() { if (!box) return; box.classList.toggle('zurdo', !!AJ.zurdo); box.style.setProperty('--tam', [0.84, 1, 1.18][AJ.tam]); box.style.setProperty('--op', [0.45, 0.8, 1][AJ.op]); }
export const ajustesHTML = () => `<div class="taj">${Object.entries(OPC).filter(([k]) => k !== 'vib' || navigator.vibrate).map(([k, [t, o]]) => `<div><span>${t}</span>${o.map((x, i) => `<button class="chip${AJ[k] === i ? ' on' : ''}" data-taj="${k}" data-v="${i}">${x}</button>`).join('')}</div>`).join('')}</div>`;
export function ligaAjustes(r) { for (const b of r.querySelectorAll('[data-taj]')) b.onclick = () => { const k = b.dataset.taj; AJ[k] = +b.dataset.v; try { localStorage.setItem('crackfc.tactil', JSON.stringify(AJ)); } catch { /* */ } for (const x of b.parentNode.querySelectorAll('.chip')) x.classList.toggle('on', x === b); aplica(); if (k === 'vib') vibra(40); }; }
export const esCelular = () => quiere();
const quiere = () => { try { const q = new URLSearchParams(location.search).get('tactil'); if (q === '1' || q === '0') return q === '1'; } catch { /* */ } return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0; };
export function initTactil(h) {
  H = h; if (quiere()) prende();
  // portátil con pantalla táctil: manda lo último que se usó
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !on) prende(); }, true);
  addEventListener('keydown', (e) => { const g = e.target && e.target.tagName; if (on && e.isTrusted && !quiere() && g !== 'INPUT' && g !== 'TEXTAREA' && g !== 'SELECT') apaga(); }, true);
  addEventListener('blur', suelta); document.addEventListener('visibilitychange', () => { if (document.hidden) { suelta(); if (on && H.fondo) H.fondo(); } else despierta(); });
  // botón ATRÁS del teléfono: en vez de sacarte del juego, pausa o vuelve a la pantalla anterior
  let guarda = false; const pone = () => { if (on && !guarda) { guarda = true; try { history.pushState({ crack: 1 }, ''); } catch { /* */ } } };
  addEventListener('pointerup', pone); addEventListener('popstate', () => { if (!guarda) return; guarda = false; if (H.atras && H.atras()) pone(); else history.back(); });
  // un toque en cualquier parte salta la presentación, la repetición y las escenas (como Espacio)
  addEventListener('pointerup', (e) => { if (on && e.pointerType !== 'mouse' && !vis && !(e.target.closest && e.target.closest('button, input, select, a, .panel, #hNum'))) H.tecla('Space', 'shoot'); });
}
function prende() { on = true; setTactil(true); document.body.classList.add('tactil'); if (!box) arma(); despierta(); H.cambio && H.cambio(); }
function apaga() { on = false; suelta(); setTactil(false); document.body.classList.remove('tactil'); if (box) box.classList.add('hide'); vis = null; H.cambio && H.cambio(); }
function arma() {
  box = document.createElement('div'); box.id = 'tac'; box.className = 'hide';
  box.innerHTML = '<div id="tJoy"><div id="tBase"><i id="tKnob"></i></div></div>' + BT.map(([a, l]) => `<button class="tb tb-${a}" data-a="${a}" tabindex="-1">${l}</button>`).join('');
  medio = document.createElement('div'); medio.id = 'tMenu'; medio.className = 'hide'; medio.innerHTML = '<button data-k="pausa" tabindex="-1" aria-label="Pausa">II</button><button data-k="cam" tabindex="-1" aria-label="Cambiar cámara">🎥</button><button data-k="dt" tabindex="-1" aria-label="Hablar con el DT">📣</button><button data-k="food" tabindex="-1" class="hide" aria-label="Encebollado">🍲</button>';
  const hud = document.getElementById('hud'); document.body.insertBefore(box, hud); document.body.appendChild(medio);
  const gira = document.createElement('div'); gira.id = 'tGira'; gira.innerHTML = '<b>📱↻</b>Gira el celular para jugar'; document.body.appendChild(gira);
  aplica(); joy = box.querySelector('#tJoy'); base = box.querySelector('#tBase'); knob = box.querySelector('#tKnob');
  joy.addEventListener('pointerdown', (e) => { if (dedo !== null) return; e.preventDefault(); dedo = e.pointerId; try { joy.setPointerCapture(dedo); } catch { /* */ } const r = joy.getBoundingClientRect(); cx = Math.min(r.right - R * 0.8, Math.max(r.left + R * 0.8, e.clientX)); cy = Math.min(r.bottom - R * 0.8, Math.max(r.top + R * 0.8, e.clientY)); base.style.left = (cx - r.left) + 'px'; base.style.top = (cy - r.top) + 'px'; base.classList.add('on'); mueve(e); });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === dedo) mueve(e); });
  const fin = (e) => { if (e.pointerId !== dedo) return; dedo = null; palanca(0, 0, 0); centra(); }; joy.addEventListener('pointerup', fin); joy.addEventListener('pointercancel', fin); joy.addEventListener('lostpointercapture', fin);
  for (const b of box.querySelectorAll('.tb')) {
    const a = b.dataset.a; B[a] = b; let id = null;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (id !== null) return; id = e.pointerId; try { b.setPointerCapture(id); } catch { /* */ } b.classList.add('on'); vibra(9); pon(a, true); });
    const up = (e) => { if (e.pointerId !== id) return; id = null; b.classList.remove('on'); pon(a, false); completa(); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    b._suelta = () => { id = null; b.classList.remove('on'); };
  }
  for (const b of medio.children) b.onclick = (e) => { e.stopPropagation(); const k = b.dataset.k; if (k === 'pausa') H.tecla('Escape', null); else if (k === 'cam') H.tecla('', 'cam'); else if (k === 'food') H.tecla('', 'food'); else H.dt(); };
  document.addEventListener('contextmenu', (e) => { if (on && !(e.target.tagName === 'INPUT')) e.preventDefault(); }); // mantener apretado no abre el menú del navegador
  document.addEventListener('click', (e) => { const s = on && e.target.closest && e.target.closest('#hNum span[data-n]'); if (s) H.num(+s.dataset.n); });
}
function mueve(e) {
  let x = (e.clientX - cx) / R, y = (e.clientY - cy) / R; const d = Math.hypot(x, y) || 1e-6, k = Math.min(1, d), fondo = d > A_FONDO || (AJ.auto && d > 0.75);
  knob.style.transform = `translate(${x / d * k * R}px, ${y / d * k * R}px)`; knob.classList.toggle('run', fondo);
  if (d < MUERTO) { palanca(0, 0, 0); return; }
  if (d > 1.9) { cx += x / d * (d - 1.9) * R; cy += y / d * (d - 1.9) * R; } // si el dedo se va lejos, el centro lo sigue: cambiar de rumbo es inmediato
  const f = k > 0.6 ? 1 : 0.55 + 0.45 * (k - MUERTO) / 0.4; palanca(x / d * f, y / d * f, fondo ? 1 : 0);
}
function centra() { if (!base) return; base.classList.remove('on'); base.style.left = base.style.top = ''; knob.style.transform = ''; knob.classList.remove('run'); }
function suelta() { if (!box) return; dedo = null; centra(); for (const a in B) B[a]._suelta(); sueltaTodo(); }
// pantalla completa y en horizontal, una sola vez y al primer toque del partido (el navegador solo lo permite tras un toque; en iPhone no existe)
function completa() {
  if (pantalla) return; pantalla = true;
  try { const el = document.documentElement; if (document.fullscreenElement || !el.requestFullscreen) return; el.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); } catch { /* */ }
}
// que la pantalla no se apague esperando en la sala: si se apaga, se corta la conexión con los amigos
async function despierta() { try { if (on && !document.hidden && navigator.wakeLock && (!lock || lock.released)) lock = await navigator.wakeLock.request('screen'); } catch { /* */ } }
// cada cuadro: v = se está jugando · E = { partido, ataca, libre, solo, medio }
export function cuadroTactil(v, E) {
  if (!on || !box) return;
  if (v !== vis) { vis = v; box.classList.toggle('hide', !v); if (!v) suelta(); }
  const p = !!E.partido; if (medio._p !== p) { medio._p = p; medio.classList.toggle('hide', !p); document.body.classList.toggle('enpartido', p); }
  if (medio._f !== !!E.medio) { medio._f = !!E.medio; medio.lastChild.classList.toggle('hide', !E.medio); }
  if (medio._d !== !!E.dt) { medio._d = !!E.dt; medio.children[2].classList.toggle('hide', !E.dt); }
  // la fuerza se ve en el propio botón que tienes apretado
  for (const a of ['shoot', 'pass']) { const w = E.fuerza && E.fuerza[0] === a ? Math.round(E.fuerza[1] * 100) : -1, b = B[a]; if (b._w !== w) { b._w = w; b.classList.toggle('carga', w >= 0); if (w >= 0) { b.style.setProperty('--f', w + '%'); b.style.setProperty('--fc', E.fuerza[2]); } } }
  const n = (E.ataca ? 'at' : 'de') + (E.arq || ''); if (n !== modo) { modo = n; BT.forEach(([a, x, y]) => { const s = E.arq === 1 ? ARQ[a] || '' : E.arq === 2 ? ARQB[a] : E.ataca ? x : y; if (s) B[a].textContent = s; B[a].classList.toggle('off', !s); }); }
}
