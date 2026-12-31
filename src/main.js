// CRACK FC Carrera — juego principal (navegador). Anfitrión = autoridad; invitados = teclas + dibujo.
import { VERSION, makeRng, clamp, ROLES, L, WD } from './sim/const.js';
import { createMatch, startMatch, step, snapshot, applySnapshot, applySwap, askSwap, setNivel, botStats, PH, SLIDE_CD, penaltyTaker, skipScene } from './sim/match.js';
import { newPred, predServer, predStep, predApply } from './net/predict.js';
import { newSuave, suaveFoto, suaveCuadro } from './net/suave.js';
import { TUNE } from './sim/tune.js';
import { STAGES, ALL_TEAMS, teamById, squadOf, clubSquad, STYLE_LBL, STYLE_TIP } from './data/teams.js';
import { preMatchDecision, postMatchDecision, applyDecision, STADIUMS, buyStadium, GEAR, buyGear, meters, basesSede, sedeTipo } from './career/events.js';
import { sanitizeSede, SEDE_ITEMS, tieneSede, buySede, climaDe, nocheDe } from './career/sede.js';
import { editorEstadio } from './ui/estadio.js';
import { panelMed, pedidoTxt, ACC, accCosto, accLibre, hazAcc, precio, bloqueaFich, lleno, empuje } from './career/medidores.js';
import {
  newCareer, newProfile, nextFixture, recordResult, saveCareer, loadCareer, validateCareer, calendar, cuadro, setLarga, KIT_PATTERNS, PATTERN_LBL, setClubLook,
  prefixStore, SOLO_PREFIX, careerVer, playerStats, sanitizeName, sanitizeLook, STYLES, SHOP, SHOP_SLOTS, shopOf, lookWithShop, shopAction, tourSummary, matchdays, UPGRADES, UP_MAX, upCost, buyUpgrade, mateLvFor, mateIqFor, clubStats,
} from './career/career.js';
import { nameLook, dtOf } from './data/caras.js';
import { storeFor, sharedClubs, localClub, keepClub } from './career/clubes.js';
import { pathOf } from './net/canal.js';
import { TRAIN, TR_MAX, trainOf, trainPts, doTrain, trainLook, squadNow, market, sign, tacOf, dtPre, dtHalf, dtPost, applyDT } from './career/plantel.js';
import { showDV, votesDV, resultDV, closeDV } from './ui/dtvoto.js';
import { suggestQuality, setQuality, getQuality, FILTERS, setFilter, getFilter, refEvent } from './render/render.js';
import { penalVista, setCelular, vidaFlash, vidaCaps, setAnimHook, initRender, draw, setupTeams, setPreview, toggleCam, fallHint, avisoQuite, confetti, shake, regHint, setVenue, setIntro, salidaYa, startCup, stopCup, snapshotJPG, playerCard, grandpaCam, setRainNow, CAM_NAMES, setPreviewAnim, setPreviewMove, PV, cineStart, cineStop, cineReact, cineGalaNext, cineActive, cineKind, setReplayCam, setReplayK, setVenueView, vista, sceneNow, reactFig, reactTeam, reactShooter, bandaEvent, sceneGoal, sceneReset, warmMatch } from './render/render.js';
import { VENUES, VENUE_KEYS, venueFor } from './render/stadium.js';
import { cupDesign, cupSVG, CUP_NAMES } from './render/cups.js';
import { strengthLabel, strengthColor } from './render/aim.js';
import { GRITOS, CAPI, dtPress, dtTick, openCap } from './career/dtlive.js';
import { initTactil, cuadroTactil, esTactil, esCelular, vibra, ajustesHTML, ligaAjustes } from './tactil.js';
import { readInput, cleanInput, setKeyHandler, ACTIONS, keysOf, bindKey, resetBinds, captureNextKey, cancelCapture, isReserved, keyLabel, clearSlot, getBinds } from './input.js';
import { audioInit, audioReady, tone, soplo, crowd, whistle, sfx, rainSound, crowdMood, getVol, setVol } from './audio.js';
import { say, sayAfter, voiceEvent, voiceTick, voiceReset, voiceStop, voiceOn, setVoiceOn } from './voice.js';
import { preScene, postScene, PROMO } from './career/scenes.js';
const pickNight = (seed, venueType) => ['grande', 'calle', 'mundial'].includes(venueType) ? false : ((seed >>> 9) % 100) < 25;
// clima de cada partido (lo decide el anfitrión con la semilla; viaja en la configuración)
const WEATHER_LBL = { rain: '🌧️ Lluvia', fog: '🌫️ Neblina' };
function pickWeather(seed, venueType) { const r = ((seed >>> 5) % 100) / 100, fogP = venueType === 'altura' ? 0.35 : 0.12; return r < 0.2 ? 'rain' : r < 0.2 + fogP ? 'fog' : 'clear'; }
import { musicOn, musicVol } from './music.js';
// música: suena fuera del partido si está activada (se guarda en el navegador)
const musicPref = () => { try { return localStorage.getItem('crackfc.music') !== '0'; } catch { return true; } };
function updateMusic() { try { musicOn(musicPref() && G.screen !== 'match'); } catch { /* */ } }
const vr = () => 0.92 + Math.random() * 0.16; // variación para que no suene repetido
import { Host, Guest } from './net/net.js';
import { LIVE_KEY, PEND_KEY, RELAY_MAX, relayRoom, packMatch, unpackMatch, cleanPack, packMatches, sigLevel } from './net/relay.js';
import { newsHTML, wallHTML, tableHTML } from './ui/news.js';
import { momReset, momKick, momGoal, momFrame } from './ui/momentos.js';
import { SHAPES, SHAPE_LBL, FILLS, FILL_LBL, SYMS, SYM_LBL, sanitizeBadge, badgeSVG } from './career/crest.js';
import { DRILLS, medalOf, drillView } from './sim/drill.js';
import { loadRetos, saveRetos, medals, dayKey, dailyOf, dailyCheck, dailyDone, dailyStreak, LEGENDS, legendOpen } from './career/retos.js';
import { FLASH_KEY, FLASH_DIFF, FLASH_STAGE, newFlash, flashNext, flashRecord, flashView, sanitizeFlash } from './career/flash.js';

/* ================= registro + defensas ================= */
const LOG = [];
window.__log = (s) => { LOG.push(new Date().toISOString().slice(11, 19) + ' ' + s); if (LOG.length > 150) LOG.shift(); };
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let errShown = false;
function report(extra) {
  return [
    `CRACK FC ${VERSION} · ${new Date().toString()}`, `rol: ${G.role || '-'} · pantalla: ${G.screen} · semilla: ${G.m ? G.m.seed : '-'}`,
    `etapa: ${G.career ? STAGES[G.career.stage].name + ' partido ' + G.career.matchNo : '-'}`, `navegador: ${navigator.userAgent}`,
    extra ? '--- error ---\n' + extra : '', '--- registro ---', ...LOG.slice(-80),
  ].join('\n');
}
function showErr(msg, stack) {
  window.__log('ERROR ' + msg);
  if (errShown) return; errShown = true;
  const rep = report(msg + '\n' + (stack || ''));
  $('err').classList.remove('hide');
  $('err').innerHTML = `<div class="panel"><h2>😵 Algo falló</h2><p>Tu carrera está guardada. Dale a <b>Reintentar</b>; si se repite, manda el reporte por WhatsApp.</p>
    <pre>${esc(rep.slice(0, 1800))}</pre><div class="row" style="justify-content:center"><button id="eRetry">Reintentar</button><button class="alt" id="eCopy">Copiar reporte</button><button class="alt" id="eGo">Seguir igual</button></div></div>`;
  $('eRetry').onclick = () => location.reload();
  $('eCopy').onclick = () => copyText(rep, $('eCopy'));
  $('eGo').onclick = () => { errShown = false; $('err').classList.add('hide'); };
}
addEventListener('error', (e) => showErr(e.message || String(e), e.error && e.error.stack));
addEventListener('unhandledrejection', (e) => showErr('Promesa: ' + (e.reason && e.reason.message || e.reason), e.reason && e.reason.stack));
function copyText(t, btn) {
  const done = () => { if (btn) { btn.textContent = '¡Copiado!'; setTimeout(() => { btn.textContent = 'Copiar reporte'; }, 1500); } };
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, () => fallbackCopy(t, done)); else fallbackCopy(t, done);
}
function fallbackCopy(t, done) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch { /* */ } a.remove(); done(); }

const store = (() => { try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return localStorage; } catch { const d = {}; return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; } }; } })();
// la carrera en solitario guarda en sus propias claves: nunca pisa la de amigos
const soloStore = prefixStore(store, SOLO_PREFIX);
const cstore = () => (G.soloCareer ? soloStore : G.clubStore || store); // almacén de la carrera abierta

/* ================= estado ================= */
const G = window.__crack = {
  screen: 'boot', role: null, soloCareer: false, profile: null, career: null, net: null, m: null, me: -1, cfg: null,
  lobby: { players: new Map(), status: '', fixture: null }, slots: null, scorers: [], netBuf: [], endT: 0, news: null,
  quick: null, paused: false, ping: 0, lastSnap: 0, guestLobby: null, lastSent: 0, lastInp: '',
};

/* ================= perfil ================= */
const PKEY = 'crackfc.profile';
function loadProfile() {
  try {
    const p = JSON.parse(store.getItem(PKEY) || 'null');
    if (p && p.key && p.name) return { ...newProfile(p.key, p), xp: 0 };
  } catch { /* */ }
  return null;
}
function saveProfile(p) { store.setItem(PKEY, JSON.stringify({ key: p.key, name: p.name, pos: p.pos, style: p.style, num: p.num, look: p.look })); }
function randKey() { const a = new Uint8Array(12); crypto.getRandomValues(a); return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join(''); }
const recoveryCode = (p) => btoa(unescape(encodeURIComponent(JSON.stringify({ key: p.key, name: p.name, pos: p.pos, style: p.style, num: p.num, look: p.look }))));
function fromRecovery(s) { try { const o = JSON.parse(decodeURIComponent(escape(atob(String(s).trim())))); if (o && o.key) return newProfile(o.key, o); } catch { /* */ } return null; }

/* ================= UI helpers ================= */
const ui = $('ui');
function screen(name, html) {
  if (name !== 'match') { closePause(); voiceStop(); }
  { const ho = document.getElementById('hOut'); if (ho && name !== 'match') ho.style.display = 'none'; }
  // si se vuelve a dibujar la misma pantalla (la sala se refresca cada 3 s), no perder dónde estabas
  const same = G.screen === name && !G.noKeep; G.noKeep = false;
  const sc = same ? [...ui.querySelectorAll('.panel, .scrl')].map((e) => e.scrollTop) : null, op = same ? [...ui.querySelectorAll('details')].map((e) => e.open) : null;
  if (name !== 'estadio') { setVenueView(null); G.est = null; document.body.classList.remove('verpart'); }
  if (name !== 'menu' && name !== 'editor') setPreview(null); // el muñeco solo sale en el menú y en el editor
  document.body.classList.remove('fin'); if (name !== 'match' && G.loading) loadEnd();
  G.screen = name; ui.innerHTML = `<div class="screen">${html}</div>`;
  if (same) { ui.querySelectorAll('.panel, .scrl').forEach((e, i) => { if (sc[i]) e.scrollTop = sc[i]; }); ui.querySelectorAll('details').forEach((e, i) => { if (op[i]) e.open = true; }); } updateMusic(); if (name !== 'match') rainSound(false);
  $('hud').classList.add('hide');
}
function toast(s, team) {
  const e = $('toast'); e.textContent = s;
  e.style.color = team === 0 ? '#ffd62e' : team === 1 ? '#ff7b7b' : '#ffffff';
  e.classList.remove('show'); void e.offsetWidth; e.classList.add('show');
}
function chips(name, opts, val) { return `<div class="chips" data-chips="${name}">${opts.map(([v, l]) => `<span class="chip ${String(v) === String(val) ? 'on' : ''}" data-v="${v}">${l}</span>`).join('')}</div>`; }
function bindChips(root, cb) {
  root.querySelectorAll('[data-chips]').forEach((g) => g.addEventListener('click', (e) => {
    const c = e.target.closest('.chip'); if (!c) return;
    g.querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === c)); cb(g.dataset.chips, c.dataset.v);
  }));
}
const POS = [['POR', 'Portero'], ['DEF', 'Defensa'], ['MED', 'Medio'], ['DEL', 'Delantero']];
const SKINS = ['#ffdbac', '#f1c27d', '#e0ac69', '#c68642', '#a0662f', '#8d5524'];

/* ================= EDITOR DE JUGADOR (primera pantalla) ================= */
const CELEBS = [[0, 'Salto'], [1, 'Baile'], [2, 'Avioncito'], [3, 'De rodillas'], [4, 'Al cielo'], [5, 'Robot'], [18, 'Giro en el aire'], [19, 'Arquero'], [20, 'Arrullar al bebé'], [21, 'Corazón'], [22, 'Reverencia'], [6, 'Palmas'], [14, 'Puño'], [11, 'Saludo'], [8, 'Brazos cruzados']];
const HAIRS = ['Rapado', 'Corto', 'Raya', 'Volumen', 'Flequillo', 'Bob', 'Melena', 'Largo', 'Cola', 'Cresta', 'Afro', 'Rastas', 'Moño', 'Trenzas'], idx = (a) => a.map((n, i) => [i, n]);
const LKEY = 'crackfc.looks'; // tres aspectos guardados en esta PC
const ED_TABS = [['datos', 'Datos', 'cuerpo'], ['cara', 'Cara', 'cara'], ['pelo', 'Pelo', 'cara'], ['cuerpo', 'Cuerpo', 'cuerpo'], ['ropa', 'Ropa', 'botas'], ['juego', 'Gestos', 'cuerpo']];
function randomLook(old) {
  const R = Math.random, r = (n) => Math.floor(R() * n), of = (a) => a[r(a.length)], bell = () => Math.round((R() + R()) * 50);
  return { ...old, skin: of(SKINS), hair: r(HAIRS.length), hairC: of(['#1a1a1a', '#3a2410', '#6b4423', '#d9b26f', '#111111', '#7a2e12', '#c9c9c9', '#e23b6d']), eyeC: of(['#3b2212', '#5a3a1a', '#2f5d3a', '#2b5f8f', '#111111']), face: r(5), nose: r(5), brow: r(5), eyes: r(4), mouth: r(4), mark: R() < 0.45 ? 1 + r(4) : 0, beard: R() < 0.5 ? 1 + r(6) : 0,
    tall: bell(), wide: bell(), mus: bell(), legs: bell(), tat: R() < 0.4 ? 1 + r(3) : 0, tatS: r(3), boots: of(['#111111', '#ffffff', '#ff3d3d', '#2dff7a', '#ffd62e', '#2563eb']), acc: R() < 0.4 ? 1 + r(4) : 0, sleeve: r(2), sock: r(2), tuck: r(2), run: r(5), celeb: of(CELEBS)[0], pose: r(5) };
}
function showEditor(first) {
  const p = G.profile || newProfile(randKey(), { name: '', pos: 'DEL', num: 10, look: {} });
  let L = sanitizeLook(p.look), tab = 'datos', raf = 0;
  const st = { name: first ? '' : p.name, pos: p.pos, style: p.style, num: p.num };
  const bar = (k, n, a, b) => `<div class="ebar"><span>${n}</span><small>${a}</small><input type="range" min="0" max="100" step="5" data-bar="${k}" value="${L[k]}"><small>${b}</small></div>`, col = (k, n) => `<label class="ecol">${n} <input type="color" data-col="${k}" value="${L[k]}"></label>`, sec = (t, h) => `<h3>${t}</h3>${h}`;
  const TABS = {
    datos: () => `<div class="row"><input id="eName" maxlength="20" placeholder="Tu nombre" value="${esc(st.name)}" style="flex:1"><input id="eNum" type="number" min="1" max="99" value="${st.num}" style="width:76px" title="Dorsal"></div>` + sec('Posición', chips('pos', POS, st.pos)) + sec('Estilo de juego', chips('style', Object.entries(STYLES).map(([k, v]) => [k, v.label]), st.style))
      + sec('Aspectos guardados', `<div class="eslots">${[0, 1, 2].map((i) => `<div><b>${i + 1}</b><button class="alt" data-use="${i}" ${slots()[i] ? '' : 'disabled'}>Usar</button><button class="alt" data-keep="${i}">Guardar</button></div>`).join('')}</div>`)
      + `<details style="margin-top:12px"><summary class="muted">Código de recuperación (si cambias de PC)</summary>${first ? '' : '<div class="row"><button class="alt" id="eCopyRec">Copiar mi código</button></div>'}<div class="row"><input id="eRec" placeholder="Pega tu código aquí" style="flex:1"><button class="alt" id="eRestore">Restaurar</button></div></details>`,
    cara: () => sec('Piel', chips('skin', SKINS.map((c) => [c, `<span class="esw" style="background:${c}"></span>`]), L.skin)) + sec('Forma de la cara', chips('face', idx(['Normal', 'Redonda', 'Cuadrada', 'Alargada', 'Fina']), L.face)) + sec('Ojos', chips('eyes', idx(['Normales', 'Rasgados', 'Grandes', 'Caídos']), L.eyes) + col('eyeC', 'Color')) + sec('Cejas', chips('brow', idx(['Normales', 'Gruesas', 'Finas', 'Rectas', 'Bravas']), L.brow)) + sec('Nariz', chips('nose', idx(['Normal', 'Pequeña', 'Ancha', 'Aguileña', 'Respingada']), L.nose)) + sec('Boca', chips('mouth', idx(['Seria', 'Sonrisa', 'Labios gruesos', 'Con dientes']), L.mouth)) + sec('Marcas', chips('mark', idx(['Ninguna', 'Pecas', 'Corte en la ceja', 'Cicatriz', 'Lunar']), L.mark)),
    pelo: () => sec('Peinado', chips('hair', idx(HAIRS), L.hair)) + sec('Barba', chips('beard', idx(['Nada', 'Candado', 'Cerrada', 'Bigote', 'Larga', 'Chivo', 'Patillas']), L.beard)) + col('hairC', 'Color del pelo') + sec('Accesorio', chips('acc', [[0, 'Nada'], [1, 'Vincha'], [2, 'Gafas'], [3, 'Brazalete']], L.acc)),
    cuerpo: () => bar('tall', 'Altura', 'Bajo', 'Alto') + bar('wide', 'Peso', 'Flaco', 'Fornido') + bar('mus', 'Músculo', 'Poco', 'Mucho') + bar('legs', 'Piernas', 'Finas', 'Gruesas') + '<p class="muted">Es solo apariencia: no cambia tus estadísticas.</p>' + sec('Tatuajes', chips('tat', idx(['Ninguno', 'Brazos', 'Piernas', 'Brazos y piernas']), L.tat) + chips('tatS', idx(['Tribal', 'Rosas', 'Líneas']), L.tatS)),
    ropa: () => sec('Chimpunes', col('boots', 'Color')) + sec('Medias', chips('sock', idx(['Altas', 'Bajas']), L.sock)) + sec('Camiseta', chips('tuck', idx(['Por fuera', 'Por dentro']), L.tuck)) + sec('Mangas', chips('sleeve', [[1, 'Cortas'], [0, 'Largas']], L.sleeve)),
    juego: () => sec('Forma de correr', chips('run', idx(['Normal', 'Elegante', 'Pasitos', 'Potente', 'Brazos sueltos']), L.run)) + sec('Festejo de gol', chips('celeb', CELEBS, L.celeb)) + sec('Pose para la foto', chips('pose', idx(['Abrazado', 'Brazos cruzados', 'Puño', 'Saludo', 'Manos al cielo']), L.pose)),
  };
  function slots() { try { const a = JSON.parse(store.getItem(LKEY) || '[]'); return [0, 1, 2].map((i) => (a && a[i] ? a[i] : null)); } catch { return [null, null, null]; } }
  screen('editor', `<div class="editor"><div class="panel"><div class="logo" style="font-size:30px">CRACK FC<small>${first ? 'CREA TU JUGADOR' : 'EDITAR JUGADOR'}</small></div>
    <div class="etabs">${ED_TABS.map(([k, n]) => `<button data-tab="${k}">${n}</button>`).join('')}</div><div id="eBody" class="ebody"></div><div class="err-txt" id="eErr"></div>
    <div class="row"><button id="eSave" style="flex:1">${first ? '¡LISTO, A JUGAR!' : 'GUARDAR'}</button><button class="alt" id="eRand">Al azar</button>${first ? '' : '<button class="alt" id="eBack">Volver</button>'}</div></div></div><div class="ehint">Arrastra para girar${esTactil() ? '' : ' · Rueda para acercar'}</div>`);
  const upd = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (G.screen === 'editor') setPreview({ jersey: '#e11d48', shorts: '#ffffff', socks: '#ffffff', num: st.num, numCol: '#fff', look: sanitizeLook(L), keeper: st.pos === 'POR' }); }); };
  const err = (t) => { const e = $('eErr'); if (e) e.textContent = t || ''; };
  const openTab = (k) => {
    tab = k; const T = ED_TABS.find((x) => x[0] === k); PV.focus = T[2]; PV.zoom = 1; PV.yaw = k === 'cara' || k === 'pelo' ? 0.25 : 0.4; setPreviewMove(0);
    ui.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === k)); const B = $('eBody'); B.innerHTML = TABS[k](); B.scrollTop = 0;
    bindChips(B, (c, v) => { if (c === 'pos' || c === 'style') st[c] = v; else L[c] = c === 'skin' ? v : +v; setPreviewMove(c === 'run' ? 'run' : 0); upd(); if (c === 'celeb') setPreviewAnim(8, +v); if (c === 'pose') setPreviewAnim(8, [17, 8, 14, 11, 4][+v]); if (c === 'sleeve' || c === 'tuck') PV.focus = 'cuerpo'; if (c === 'sock') PV.focus = 'botas'; });
    B.querySelectorAll('[data-bar]').forEach((e) => { e.oninput = () => { L[e.dataset.bar] = +e.value; upd(); }; });
    B.querySelectorAll('[data-col]').forEach((e) => { e.oninput = () => { L[e.dataset.col] = e.value; if (e.dataset.col === 'boots') PV.focus = 'botas'; upd(); }; });
    if ($('eName')) $('eName').oninput = (e) => { st.name = e.target.value; err(''); };
    if ($('eNum')) $('eNum').oninput = (e) => { st.num = Math.round(clamp(+e.target.value || 10, 1, 99)); upd(); };
    B.querySelectorAll('[data-use]').forEach((e) => { e.onclick = () => { const l = slots()[+e.dataset.use]; if (l) { L = sanitizeLook(l); upd(); toast('Aspecto ' + (+e.dataset.use + 1), -1); } }; });
    B.querySelectorAll('[data-keep]').forEach((e) => { e.onclick = () => { const a = slots(); a[+e.dataset.keep] = sanitizeLook(L); store.setItem(LKEY, JSON.stringify(a)); toast('Guardado en el ' + (+e.dataset.keep + 1), -1); openTab('datos'); }; });
    if ($('eCopyRec')) $('eCopyRec').onclick = () => copyText(recoveryCode(p), null);
    if ($('eRestore')) $('eRestore').onclick = () => { const r = fromRecovery($('eRec').value); if (!r) { err('Código no válido'); return; } G.profile = r; saveProfile(r); setPreview(null); showMenu(); };
  };
  ui.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => openTab(b.dataset.tab); });
  { // girar arrastrando y acercar con la rueda
    const sc = ui.querySelector('.screen'), out = (e) => !e.target.closest('.panel'); let dr = null;
    sc.addEventListener('pointerdown', (e) => { if (out(e)) { dr = e.clientX; try { sc.setPointerCapture(e.pointerId); } catch { /* */ } } });
    sc.addEventListener('pointermove', (e) => { if (dr != null) { PV.yaw += (e.clientX - dr) * 0.011; dr = e.clientX; } });
    for (const n of ['pointerup', 'pointercancel']) sc.addEventListener(n, () => { dr = null; });
    sc.addEventListener('wheel', (e) => { if (out(e)) { e.preventDefault(); PV.zoom = clamp(PV.zoom * (e.deltaY > 0 ? 1.1 : 0.9), 0.65, 1.5); } }, { passive: false });
  }
  openTab('datos'); upd(); setPreviewAnim(8, -1);
  $('eRand').onclick = () => { L = sanitizeLook(randomLook(L)); openTab(tab); upd(); };
  $('eSave').onclick = () => {
    const nm = st.name.trim();
    if (!nm) { openTab('datos'); err('Ponle un nombre a tu crack'); return; }
    G.profile = newProfile(p.key, { name: nm, pos: st.pos, style: st.style, num: st.num, look: L });
    saveProfile(G.profile); setPreview(null); showMenu();
  };
  if ($('eBack')) $('eBack').onclick = () => { setPreview(null); showMenu(); };
}

/* ================= MENÚ ================= */
const isTemp = (c) => !!(c && c.club && c.club.name === 'Torneo FC' && c.club.short === 'TOR' && !(c.history || []).length && !(c.money | 0) && !(c.matchNo | 0));
function showMenu() {
  G.flashMode = false;
  stopVuvu(); closeDecision(); closeDV(); if (G.dv) { clearTimeout(G.dv.tm); G.dv = null; } if (G.dec) { clearTimeout(G.dec.t1); clearTimeout(G.dec.t2); G.dec = null; }
  leaveNet(); G.role = null; G.m = null; G.quick = null;
  const car0 = loadCareer(store).career, has = !!car0 && !isTemp(car0), shared = sharedClubs(store); // el club de relleno del torneo rápido no cuenta como club
  const hasSolo = !!loadCareer(soloStore).career;
  const car = loadCareer(store).career || loadCareer(soloStore).career, cc = (car && car.club && car.club.colors) || ['#e11d48', '#ffffff'], pr = G.profile;
  const items = [
    ['mSolo', 'CARRERA EN SOLITARIO', hasSolo ? 'Sigue tu carrera tú solo con 4 bots. Sin sala ni internet.' : 'Funda un club solo para ti y juega la carrera con 4 bots, sin sala ni internet.'],
    ['mHost', has ? 'CONTINUAR CON AMIGOS' : shared.length ? 'ABRIR SALA CON AMIGOS' : 'CREAR CLUB CON AMIGOS', shared.length ? 'Elige qué club abrir. Cualquiera del equipo puede ser el anfitrión.' : has ? 'Abre la sala de tu club para que entren tus amigos.' : 'Funda tu club y abre la sala para que entren tus amigos.'],
    ['mJoin', 'UNIRME A UN AMIGO', 'Entra a la sala de un amigo con el código de su club.'],
    ['mQuick', 'PARTIDO RÁPIDO', 'Un partido suelto contra bots, sin tocar tu carrera.'],
    ['mFlash', 'TORNEO RÁPIDO', 'Copa de una noche con amigos: les pasas el código y listo.'],
    ['mRetos', 'RETOS', 'Entrena por medallas, juega el desafío del día y reta a las leyendas.'],
    ['mEdit', 'EDITAR JUGADOR', 'Cambia la cara, el pelo, el cuerpo y el festejo.'],
    ['mAlbum', 'ÁLBUM DE RECUERDOS', 'Las fotos de sus goles, copas y celebraciones.'],
  ];
  screen('menu', `<div class="mm"><div class="mm-top"><div class="logo">CRACK FC<small>MODO CARRERA</small></div></div>
    <div class="mm-mid"><div class="menu-btns">${items.map(([id, l], i) => `<button id="${id}" style="--i:${i}">${l}</button>`).join('')}</div>
    <div class="mm-help" id="mHelp">${items[0][2]}</div>
    <div class="keys menukeys mm-opts"><button class="ctlbtn solotecla" id="mKeys">Configurar teclas</button><button class="ctlbtn" id="mCtlBtn">Controles</button><button class="ctlbtn solotactil" id="mTac">Mis botones</button>${INST.ev || INST.ios ? '<button class="ctlbtn solotactil" id="mInst">📲 Instalar</button>' : ''}${document.documentElement.requestFullscreen ? '<button class="ctlbtn" id="mFull">Pantalla completa</button>' : ''}<button class="ctlbtn" id="mMusic">${musicPref() ? 'Música: Sí' : 'Música: No'}</button><button class="ctlbtn" id="mGfx">Gráficos: ${{ baja: 'Baja', media: 'Media', alta: 'Alta' }[getQuality()]}</button><button class="ctlbtn" id="mFil">Filtro: ${FILTERS[getFilter()].name}</button></div></div>
    <div class="mm-bot">v${VERSION} · Sonidos: público por Gregor Quendel (CC-BY 4.0) · golpes y botones por Kenney (CC0)</div>
    <div class="mm-card"><div class="mn"><i>${pr.num | 0}</i>${esc(pr.name)}</div><div class="mp">${esc((POS.find((x) => x[0] === pr.pos) || [0, pr.pos])[1])}${car ? ' · ' + esc(car.club.name) : ''}</div>${car && car.trophies.length ? `<div class="mtro">${car.trophies.slice(-8).map((t) => `<span title="${esc(t.stage)}">${cupSVG(cupDesign(t.stage), 30)}<small>${esc(t.stage)}</small></span>`).join('')}</div>` : ''}</div></div>
    <div class="keys menuov"><div class="ctlbox hide" id="mCtl">${CONTROLS_HTML()}</div></div>`);
  setPreview({ jersey: cc[0], shorts: cc[1], socks: cc[0], num: pr.num, numCol: '#fff', look: sanitizeLook(pr.look), keeper: pr.pos === 'POR' }, true);
  setPreviewAnim(8, (pr.look && pr.look.celeb) || 0);
  for (const [id, , h] of items) $(id).onmouseenter = $(id).onfocus = () => { if ($('mHelp')) $('mHelp').textContent = h; };
  $('mSolo').onclick = () => { audioInit(); hasSolo ? hostCareer(false, true) : showCreateClub(true); };
  $('mHost').onclick = () => { audioInit(); shared.length ? showClubs(has ? car0 : null, shared) : has ? hostCareer() : showCreateClub(); };
  $('mJoin').onclick = () => { audioInit(); showJoin(); };
  $('mQuick').onclick = () => { audioInit(); showQuick(); };
  $('mFlash').onclick = () => { audioInit(); G.lobTab = 'flash'; G.flashMode = true; if (!loadCareer(store).career) saveCareer(store, newCareer({ name: 'Torneo FC', short: 'TOR', c1: '#e11d48', c2: '#ffffff', pattern: 'liso' }, (Date.now() ^ (Math.random() * 1e9)) >>> 0)); hostCareer(); };
  $('mEdit').onclick = () => showEditor(false);
  $('mRetos').onclick = () => { audioInit(); showRetos(); };
  $('mAlbum').onclick = () => showAlbum(showMenu);
  controlsToggle('mCtlBtn', 'mCtl'); $('mTac').onclick = () => guiaTactil();
  if ($('mInst')) $('mInst').onclick = () => { if (INST.ev) { INST.ev.prompt(); INST.ev = null; $('mInst').remove(); } else toast('Toca Compartir y luego «Agregar a inicio»', -1); };
  $('mKeys').onclick = () => { G.keysBack = showMenu; showKeys(); };
  $('mGfx').onclick = () => { const order = ['baja', 'media', 'alta'], q = order[(order.indexOf(getQuality()) + 1) % 3]; setQuality(q); try { localStorage.setItem('crackfc.gfx', q); } catch { /* */ } $('mGfx').textContent = 'Gráficos: ' + { baja: 'Baja', media: 'Media', alta: 'Alta' }[q]; };
  $('mFil').onclick = () => { const o = Object.keys(FILTERS), k = o[(o.indexOf(getFilter()) + 1) % o.length]; setFilter(k); try { localStorage.setItem('crackfc.filter', k); } catch { /* */ } $('mFil').textContent = 'Filtro: ' + FILTERS[k].name; };
  if ($('mFull')) $('mFull').onclick = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); } catch { /* */ } };
  $('mMusic').onclick = () => { audioInit(); try { localStorage.setItem('crackfc.music', musicPref() ? '0' : '1'); } catch { /* */ } $('mMusic').textContent = musicPref() ? 'Música: Sí' : 'Música: No'; updateMusic(); };
}

// CUALQUIERA PUEDE SER ANFITRIÓN: tu club y los de tus amigos (cada uno guarda una copia al jugar)
function showClubs(own, list) {
  const card = (c, i, t) => `<div class="rcard" style="margin:8px 0"><small>${t}</small><b>${esc(c.club.name)}</b><span class="muted">${esc((STAGES[c.stage] || {}).name || '')} · ${c.matchNo | 0} partidos · 🪙 ${c.money | 0} · ${esc(c.club.code)}</span><div class="row"><button data-cl="${i}">ABRIR SALA</button></div></div>`;
  screen('clubs', `<div class="panel"><h2>¿Qué club abres?</h2><p class="muted">El que abre la sala es el anfitrión. Los demás entran con el mismo código de siempre y el avance se comparte entre todos.</p>
    ${own ? card(own, -1, 'TU CLUB') : ''}${list.map((x, i) => card(x.c, i, 'CLUB DE TUS AMIGOS')).join('')}
    <div class="row">${own ? '' : '<button class="alt" id="clNew">Crear club nuevo</button>'}<button class="alt" id="clBack">Volver</button></div></div>`);
  for (const b of document.querySelectorAll('[data-cl]')) b.onclick = () => (+b.dataset.cl < 0 ? hostCareer() : hostCareer(false, false, list[+b.dataset.cl].code));
  $('clBack').onclick = showMenu; if ($('clNew')) $('clNew').onclick = () => showCreateClub();
}

function showCreateClub(solo) {
  screen('club', `<div class="panel"><h2>Crea tu club${solo ? ' en solitario' : ''}</h2>
    <div class="row"><input id="cName" maxlength="22" placeholder="Nombre del club" value="Barrio FC" style="flex:1"><input id="cShort" maxlength="3" placeholder="ABC" value="BFC" style="width:70px"></div>
    <div class="row">Camiseta <input type="color" id="c1" value="#e11d48"> Short <input type="color" id="c2" value="#ffffff"></div>
    <h3>Diseño de camiseta</h3>${chips('pat', KIT_PATTERNS.map((p) => [p, PATTERN_LBL[p]]), 'liso')}
    <p class="muted">Empiezan en <b>Segunda Categoría</b>. Ganen para subir: Serie B → Serie A → Sudamericana → Libertadores → Mundial de Clubes → Modo Leyenda.</p>
    <div class="row"><button id="cGo">¡Fundar club!</button><button class="alt" id="cImp">Importar copia</button><button class="alt" id="cBack">Volver</button></div>
    <input type="file" id="cFile" accept=".json" class="hide"><div class="err-txt" id="cErr"></div></div>`);
  $('cGo').onclick = () => {
    const c = newCareer({ name: $('cName').value, short: $('cShort').value, c1: $('c1').value, c2: $('c2').value, pattern: G.newPat || 'liso' }, (Date.now() ^ (Math.random() * 1e9)) >>> 0);
    saveCareer(solo ? soloStore : store, c); hostCareer(false, solo);
  };
  G.newPat = 'liso'; bindChips(ui, (k, v) => { if (k === 'pat') G.newPat = v; });
  $('cBack').onclick = showMenu;
  $('cImp').onclick = () => $('cFile').click();
  $('cFile').onchange = (e) => importSave(e.target.files[0], $('cErr'), solo);
}

function importSave(file, errEl, solo) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const c = validateCareer(JSON.parse(String(r.result)));
      if (!c) throw new Error('archivo no válido');
      const cs = !solo && G.clubStore, cd = cs && G.career ? G.career.club.code : null; if (cs && c.club.code !== cd) throw new Error('esa copia es de otro club');
      saveCareer(solo ? soloStore : cs || store, c); if (!solo) jset(LIVE_KEY, null); errEl.textContent = '✅ Copia importada'; setTimeout(() => hostCareer(false, solo, cd), 600);
    } catch (e) { errEl.textContent = 'No se pudo importar: ' + e.message; }
  };
  r.readAsText(file);
}
function exportSave() {
  const blob = new Blob([JSON.stringify(G.career, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `crackfc-carrera-${G.soloCareer ? 'solo-' : ''}${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

/* ================= ANFITRIÓN (carrera) ================= */
function hostCareer(direct, solo, code, noBusy) {
  G.sedeB = null;
  const cs = !solo && code ? storeFor(store, code) : null;
  const { career, from } = loadCareer(solo ? soloStore : cs || store);
  if (!career) { showCreateClub(solo); return; }
  leaveNet(); G.soloCareer = !!solo; G.clubStore = cs && cs !== store ? cs : null; G.sharedV = -1; G.clubAsk = {};
  if (!solo) { const lv = jget(LIVE_KEY); if (direct !== true && lv && lv.fr && lv.code === career.club.code && Date.now() - lv.at < 45 * 60000) { seekRelay(career.club.code); return; } }
  if (from && from !== 'crackfc.career') window.__log('carrera recuperada desde ' + from);
  G.career = career; G.role = 'host';
  try { G.flash = sanitizeFlash(JSON.parse(cstore().getItem(FLASH_KEY) || 'null')); } catch { G.flash = null; }
  if (!solo) try { // quedó un resultado sin anotar de cuando se cayó el anfitrión: lo anota quien abre
    const pd = cleanPack(jget(PEND_KEY)); if (pd && !pd.fl && pd.code === career.club.code && pd.no === career.matchNo) { recordPack(career, pd); jset(PEND_KEY, null); toast('💾 Se anotó el partido que quedó pendiente', 0); }
  } catch (e) { window.__log('pendiente: ' + e.message); }
  // el anfitrión también está en la plantilla
  upsertCareerPlayer(G.profile.key, G.profile);
  G.lobby.players = new Map([[G.profile.key, { key: G.profile.key, prof: G.profile, online: true, ping: 0, host: true }]]);
  if (solo) { G.lobby.status = ''; showLobby(); return; } // en solitario no se abre ninguna sala
  G.lobby.status = 'Abriendo sala…';
  G.net = new Host(career.club.code, {
    onOpen: () => { G.lobby.status = '🟢 Sala abierta. Pasa el código a tus compas.'; renderLobby(); },
    onBusy: noBusy ? null : () => { // otro del equipo ya abrió esta sala: entrar en vez de pelear por ella
      const cc = career.club.code; toast('👋 Un amigo ya abrió la sala: entrando…', 0); joinRoom(cc); const n = G.net;
      setTimeout(() => { if (G.net === n && !n.connected && G.screen === 'lobby') hostCareer(true, false, code, true); }, 11000);
    },
    onStatus: (s) => { G.lobby.status = '🟡 ' + s; renderLobby(); },
    onError: (s) => { G.lobby.status = '🔴 ' + s + ' (puedes jugar solo igual)'; renderLobby(); },
    onJoin: (key, prof) => {
      if (key === G.profile.key) return { ok: false, why: 'Ese perfil ya está en la sala: usa otro jugador' };
      const p = newProfile(key, prof);
      const online = [...G.lobby.players.values()].filter((x) => x.online && x.key !== key).length;
      if (online >= 3) return { ok: false, why: 'La sala está llena (3 jugadores)' };
      G.lobby.players.set(key, { key, prof: p, online: true, ping: 0, fresh: true });
      upsertCareerPlayer(key, p);
      toast('👋 ' + p.name + ' entró', -1); tone(600, 900, 0.15, 'triangle', 0.12);
      if (G.m && G.screen === 'match') { liveFriends(); rejoinMatch(key); lateDV(key); } else { sendLobby(); shareClub(key); renderLobby(); if (G.news) G.net.send(key, { t: 'news', news: G.news }); lateDV(key); }
      return { ok: true };
    },
    ...hostBase(),
  });
  showLobby();
}
// lo que hace igual el anfitrión de siempre y el de relevo
function hostBase() {
  return {
    onLeave: (key) => {
      const pl = G.lobby.players.get(key); if (!pl) return;
      pl.online = false; toast('📴 ' + pl.prof.name + ' se desconectó · juega un bot mientras vuelve', -1);
      if (G.m) toBot(G.m.P.find((q) => q.ctl === key));
      if (G.dv) { const hs = humansOrdered(); if (hs.length && hs.every((h) => G.dv.v.has(h.key))) endDV(G.dv.id); } // ya no se espera al que se fue
      if (G.vote) voteCheck(false);
      if (G.screen === 'lobby') { sendLobby(); renderLobby(); } // en pleno partido NO: el aviso de sala sacaba a los demás de la cancha
    },
    onPing: (key, rtt) => { const pl = G.lobby.players.get(key); if (pl) pl.ping = rtt; },
    onMsg: (key, d) => { try { hostMsg(key, d); } catch (e) { window.__log('msg de ' + key + ' falló: ' + e.message); } },
  };
}
// un bot toma al jugador mientras su dueño no está (se desconectó o cambió de pestaña)
function toBot(p) { if (p) { p.human = false; p.in = { ...p.in, x: 0, z: 0, sp: 0, sh: 0, pa: 0, dr: 0 }; } }
function alignIn(p, c) { p.in = cleanInput(c, { shN: +c.shN || 0, paN: +c.paN || 0, drN: +c.drN || 0, ruN: +c.ruN || 0 }); for (const k of ['shN', 'paN', 'drN', 'ruN']) p.prev[k] = p.in[k]; }
function upsertCareerPlayer(key, prof) {
  const c = G.career; if (!c) return; const old = c.players[key];
  c.players[key] = { ...(old || { xp: 0, lvl: 1, tot: { pj: 0, g: 0, a: 0, sv: 0, mvp: 0 } }), key, name: sanitizeName(prof.name), pos: prof.pos, style: prof.style, num: prof.num, look: sanitizeLook(prof.look) };
}
function hostMsg(key, d) {
  if (d.t === 'rdy') { if (G.loading) G.loading.rdy.add(key); return; }
  if (d.t === 'in' && G.m) {
    const p = G.m.P.find((q) => q.ctl === key); if (!p) return;
    const pl = G.lobby.players.get(key);
    if (pl && !!pl.away !== !!d.aw) { pl.away = !!d.aw; if (pl.away) toBot(p); else { p.human = true; pl.fresh = true; } }
    if (pl && pl.away) return;
    p.lag = pl && pl.ping > 0 ? Math.min(0.15, pl.ping / 2000) : 0; // medio ping: ventanas de tiempo más anchas para el invitado
    if (pl && pl.fresh) { // primera entrada tras entrar/reconectar: alinear contadores
      p.in = cleanInput(d, { shN: +d.shN || 0, paN: +d.paN || 0, drN: +d.drN || 0, ruN: +d.ruN || 0 });
      p.prev.shN = p.in.shN; p.prev.paN = p.in.paN; p.prev.drN = p.in.drN; p.prev.ruN = p.in.ruN; pl.fresh = false;
    } else p.in = cleanInput(d, p.in);
  } else if (d.t === 'pos') { swapAsk(key, d.s | 0);
  } else if (d.t === 'clubv') { if (G.screen === 'lobby' && G.career && !G.relay && !G.soloCareer && +d.v > careerVer(G.career) && !(G.clubAsk = G.clubAsk || {})[key]) { G.clubAsk[key] = 1; G.net.send(key, { t: 'clubget' }); }
  } else if (d.t === 'clubdata') { if ((G.clubAsk || {})[key] === 1) { G.clubAsk[key] = 2; setTimeout(() => takeClub(key, d.c), 50); }
  } else if (d.t === 'pres') { takePack(key, d.pack);
  } else if (d.t === 'cel') { const p = G.m && G.m.P.find((q) => q.ctl === key); if (p) p.celeb = Math.max(0, Math.min(30, d.c | 0));
  } else if (d.t === 'num') { const p = G.m && G.m.P.find((q) => q.ctl === key); if (p) dtPress(G.m, p.i, d.n | 0);
  } else if (d.t === 'food') { buyFood(key);
  } else if (d.t === 'shop') { if (G.screen === 'lobby') doShop(key, d.id, d.act);
  } else if (d.t === 'train') { if (G.screen === 'lobby') trainMe(key, d.k);
  } else if (d.t === 'dvv') { castDV(key, d.id, d.i);
  } else if (d.t === 'vprop') { if (G.screen === 'lobby') startVote(key, d.kind, d.k);
  } else if (d.t === 'vote') { castVote(key, d.id, !!d.v);
  } else if (d.t === 'decr') { if (G.dec && G.dec.id === (d.id | 0) && (key === G.dec.who || G.dec.open)) resolveDecision(d.c | 0);
  } else if (d.t === 'prof') {
    const pl = G.lobby.players.get(key); if (!pl) return;
    pl.prof = newProfile(key, d.prof || {}); upsertCareerPlayer(key, pl.prof); sendLobby(); renderLobby();
  }
}
function humansOrdered() { return [...G.lobby.players.values()].filter((p) => p.online); }
function assignSlots(humans) {
  const want = { POR: [0], DEF: [1], MED: [2, 3], DEL: [4] }, slots = [null, null, null, null, null];
  const rest = [];
  for (const h of humans) { const w = (want[h.prof.pos] || []).find((s) => !slots[s]); if (w != null) slots[w] = h.key; else rest.push(h); }
  for (const h of rest) { const f = [4, 2, 3, 1, 0].find((s) => !slots[s]); if (f != null) slots[f] = h.key; }
  return slots;
}
// en ligas largas solo se muestran las fechas de alrededor
const cerca = (D, a = 3, b = 4) => { if (!Array.isArray(D) || D.length <= 10) return D; let k = D.findIndex((x) => x.now || x.status === 'next'); if (k < 0) k = D.length - 1; k = Math.max(0, Math.min(k - a, D.length - a - b)); return D.slice(k, k + a + b); };
function lobbyState() {
  const c = G.career, fx = nextFixture(c), slots = assignSlots(humansOrdered());
  return {
    t: 'lobby', dv: G.dv ? G.dv.id : 0, fm: !!G.flashMode, flash: flashView(G.flash), club: c.club, shop: Object.fromEntries(Object.entries(c.players || {}).map(([k, p]) => [k, shopOf(p)])), stage: c.stage, ladder: STAGES.map((s) => s.name), money: c.money, trophies: c.trophies.length,
    fixture: fx && { name: fx.rival.name, nick: fx.rival.nick, star: fx.rival.star, style: STYLE_LBL[fx.rival.style] || '', tip: STYLE_TIP[fx.rival.style] || '', colors: fx.rival.colors, round: fx.round, stage: fx.stage.name, stars: clamp(Math.round(fx.lv / 2), 1, 5), ko: fx.knockout, leg: fx.leg | 0, ida: fx.ida || null, loc: fx.home == null ? '' : fx.neutral ? 'N' : fx.home ? 'V' : 'L', classic: !!fx.classic, revenge: fx.rivalry && fx.rivalry.revenge ? fx.rivalry.lost - fx.rivalry.won : 0 },
    tour: tourSummary(c), status: G.lobby.status, cal: calendar(c), days: cerca(matchdays(c)), cua: cuadro(c),
    showcase: (c.showcase || []).slice(-4).reverse(), trophyList: c.trophies.map((t) => t.stage).slice(-10),
    nemesis: Object.entries(c.rivalry || {}).filter(([, v]) => v.lost > v.won).sort((a, b) => (b[1].lost - b[1].won) - (a[1].lost - a[1].won)).slice(0, 3).map(([id, v]) => ({ name: (teamById(id) || {}).name || '?', lost: v.lost, won: v.won })),
    up: UPGRADES.map((u) => ({ k: u.k, name: u.name, desc: u.desc, lvl: (c.up && c.up[u.k]) || 0, cost: upCost(c, u.k) })),
    meters: meters(c), med: panelMed(c), obj: c.obj ? { t: pedidoTxt(c.obj), p: Math.max(0, c.obj.p), n: c.obj.n, q: c.obj.q, m: c.obj.m, k: c.obj.k } : null, acc: accLibre(c) ? ACC.map((x) => ({ k: x.k, name: x.name, desc: x.desc, cost: accCosto(c, x) })) : null, noF: bloqueaFich(c), streak: c.streak | 0, sponsor: c.sponsor ? { brand: c.sponsor.brand, left: c.sponsor.left } : null,
    stad: { lv: c.stadium | 0, name: STADIUMS[c.stadium | 0].name, next: STADIUMS[(c.stadium | 0) + 1] ? { name: STADIUMS[(c.stadium | 0) + 1].name, cost: precio(c, STADIUMS[(c.stadium | 0) + 1].cost) } : null },
    sede: { nom: (c.sede && c.sede.nom) || '', it: SEDE_ITEMS.filter((x) => !tieneSede(c, x.id)).map((x) => ({ id: x.id, name: x.name, desc: x.desc, cost: precio(c, x.cost) })) },
    gear: GEAR.map((g) => ({ k: g.k, name: g.name, desc: g.desc, cost: precio(c, g.cost), have: !!(c.gear && c.gear[g.k]) })),
    slots: slots.map((k, s) => { const pl = k && G.lobby.players.get(k); return { s, role: ROLES[s], key: k, name: pl ? pl.prof.name : null, ping: pl ? pl.ping : 0, lvl: k && c.players[k] ? c.players[k].lvl : 0 }; }),
    players: [...G.lobby.players.values()].map((p) => ({ name: p.prof.name, online: p.online, ping: p.ping, host: !!p.host })),
    vote: voteState(), last: c.lastMatch || null, mkt: market(c), dt: dtOf(c.club.name).name, tac: tacOf(c) || '',
    squad: (() => { const se = (c.season && c.season.st) || {}; const hum = Object.entries(c.players || {}).map(([k, p]) => ({ k, name: p.name, pos: p.pos, num: p.num, lvl: p.lvl, h: 1, tr: trainOf(p), pts: trainPts(p), t: p.tot || {}, s: se[k] || {} })); const bots = squadNow(c).map(({ n, b, g }, i) => ({ name: n, pos: ROLES[i], h: 0, b, g, i, t: (c.botSt || {})[n] || {}, s: se['bot:' + n] || {}, inj: ((c.inj || {})[n]) | 0 })); return hum.concat(bots); })(),
  };
}
function sendLobby() { if (G.screen === 'match') return; if (G.role === 'host' && G.net && !G.relay) { G.net.broadcast(lobbyState()); shareClub(); } }
// reparte la copia del club para que cualquiera pueda abrir la sala otro día
function shareClub(key) {
  const c = G.career; if (G.role !== 'host' || !G.net || G.relay || G.soloCareer || !c || isTemp(c)) return; const v = careerVer(c);
  if (key) G.net.send(key, { t: 'club', c }); else if (v !== G.sharedV) { G.sharedV = v; G.net.broadcast({ t: 'club', c }); }
}
// un amigo trae una versión más avanzada (jugaron sin esta PC): se pregunta antes de usarla
function takeClub(key, raw) {
  const cur = G.career; if (G.screen !== 'lobby' || !cur || G.relay || G.soloCareer) return; const c = validateCareer(raw); if (!c || c.club.code !== cur.club.code || careerVer(c) <= careerVer(cur)) return;
  const pl = G.lobby.players.get(key), who = pl ? pl.prof.name : 'Un amigo';
  if (!confirm(who + ' tiene el club más avanzado: ' + (c.matchNo | 0) + ' partidos (aquí van ' + (cur.matchNo | 0) + '). ¿Seguir desde ahí?')) return;
  saveCareer(cstore(), c, true); G.career = c; for (const p of G.lobby.players.values()) upsertCareerPlayer(p.key, p.prof); toast('✅ Club actualizado', 0); sendLobby(); renderLobby();
}
function showLobby() { G.screen = 'lobby'; G.m = null; rainSound(false); renderLobby(); }
// escudo simple con las iniciales y los colores del equipo
function crest(name, colors, big, badge) {
  if (badge) return badgeSVG(badge, name, big ? 'big' : '');
  const c0 = esc((colors && colors[0]) || '#64748b'), c1 = esc((colors && colors[1]) || '#1e293b');
  const ini = String(name || '?').replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9 ]/g, '').split(' ').filter(Boolean).map((w) => w[0]).join('').slice(0, 3).toUpperCase() || '?';
  return `<div class="crest${big ? ' big' : ''}" style="--c0:${c0};--c1:${c1}"><span>${esc(ini)}</span></div>`;
}
const FLASH_TABS = [['flash', 'Torneo rápido'], ['plantilla', 'Plantilla'], ['tienda', 'Tienda']]; // sala abierta desde TORNEO RÁPIDO del inicio
const HUB_TABS = [['partido', 'Partido'], ['calendario', 'Calendario'], ['plantilla', 'Plantilla'], ['club', 'Club'], ['tienda', 'Tienda'], ['vitrina', 'Vitrina'], ['historia', 'Historia']];
function voteHTML(v) {
  const myName = G.profile.name, voted = v.yes.includes(myName) || v.no.includes(myName);
  return `<div class="votebar"><div class="vt1">🗳️ VOTACIÓN: <b>${esc(v.label)}</b> por 🪙 ${v.cost | 0} <span class="muted">· propuso ${esc(v.by)}</span></div>
    <div class="vt2"><span class="vy">👍 ${v.yes.length}</span> ${v.yes.map(esc).join(', ')} &nbsp; <span class="vn">👎 ${v.no.length}</span> ${v.no.map(esc).join(', ')} &nbsp; <span class="muted">⏱️ ${v.left | 0}s · gana la mayoría (son ${v.n | 0})</span></div>
    ${voted ? '<div class="muted">✅ Ya votaste, esperando a los demás…</div>' : '<div class="row"><button class="green vyes">👍 Sí, comprar</button><button class="red vno">👎 No</button></div>'}</div>`;
}
// calendario del torneo: nuestros partidos y, aparte, los de los demás
function calHTML(st, todo) {
  if (!st.cal || !st.cal.length) return '';
  const hechos = st.cal.filter((f) => f.score).length;
  return `<h3>Calendario ${st.stage < 6 ? `<span class="muted">· ${hechos} partidos jugados${st.tour && st.tour.real ? '' : ' de ' + st.cal.length}</span>` : ''}</h3><div class="cal">${(todo ? st.cal : cerca(st.cal, 2, 5)).map((f) => `<div class="cf ${f.status}"><div class="cr">${esc(f.round)}</div><div class="cb" style="background:${esc(f.colors[0])};border-color:${esc(f.colors[1])}"></div><div class="cn">${f.revenge ? '🔥 ' : ''}${esc(f.rival)}${f.loc ? `<span class="muted"> ${({ L: '🏠', V: '✈️', N: '🏟️' })[f.loc] || ''}</span>` : ''}</div><div class="cs">${f.status === 'next' ? 'PRÓXIMO' : f.status === 'pending' ? '—' : esc(f.score)}</div></div>`).join('')}</div>`;
}
// tabla de la fase con sus zonas, y en las copas las llaves y los 8 grupos
function faseHTML(st) {
  const T = st.tour; if (!T || !T.table) return '';
  if (!T.real) return `<h3>Tabla de posiciones</h3>${tableHTML(T.table)}<div class="muted">Los ${T.pass} primeros pasan a: ${esc(T.final)} · intento ${T.attempt}</div>`;
  return `<h3>${esc(T.fase)}</h3>${tableHTML(T.table)}<div class="muted">${esc(T.txt)}</div>`;
}
function cuadroHTML(q) {
  if (!q) return ''; const col = (x) => (/^#[0-9a-f]{6}$/i.test(x) ? x : '#64748b'), sum = (g, k) => g.reduce((s, x) => s + (x[k] | 0), 0);
  const ko = Array.isArray(q.ko) && q.ko.length ? `<h3>Llaves</h3><div class="bracket llaves">${q.ko.map((r) => `<div class="bcol"><div class="bh">${esc(r.n)}</div>${r.ties.map((t) => `<div class="bm ${t.me ? 'us' : ''}">${[0, 1].map((k) => `<div class="bt ${t.w == null ? '' : t.w === k ? 'win' : 'lose'}"><span class="dot" style="background:${col(k ? t.cb : t.ca)}"></span><span class="nm">${esc(k ? t.b : t.a)}</span><span class="gl">${t.g.length > 1 ? t.g.map((x) => x[k] | 0).join(' + ') + ' =' : ''}</span><b>${t.g.length ? sum(t.g, k) : ''}</b></div>`).join('')}${t.p ? `<div class="bp">penales ${t.p[0] | 0}-${t.p[1] | 0}</div>` : ''}</div>`).join('')}</div>`).join('')}</div>` : '';
  const gr = Array.isArray(q.grupos) ? `<h3>Todos los grupos</h3><div class="grus">${q.grupos.map((g) => `<div class="gru ${g.me ? 'us' : ''}"><b>Grupo ${esc(g.l)}</b>${g.filas.map((x) => `<div class="gf ${x.me ? 'me' : ''} ${x.z === 'a' ? 'za' : x.z === 'b' ? 'zb' : ''}"><span>${esc(x.n)}</span><span class="muted">${x.dg > 0 ? '+' : ''}${x.dg | 0}</span><b>${x.pts | 0}</b></div>`).join('')}</div>`).join('')}</div>` : '';
  return ko + gr;
}
function daysHTML(days) {
  if (!Array.isArray(days) || !days.length) return '';
  return `<h3>Todas las fechas</h3><div class="days">${days.map((D) => `<div class="day ${D.now ? 'now' : ''}"><div class="cr">Fecha ${D.d | 0}</div>${(D.games || []).map((g) => `<div class="dg ${g[4] ? 'me' : ''}"><span>${esc(g[0])}</span><b>${g[2] == null ? 'vs' : (g[2] | 0) + '-' + (g[3] | 0)}</b><span>${esc(g[1])}</span></div>`).join('')}</div>`).join('')}</div>`;
}
// POPULARIDAD, MORAL Y DIRECTIVA: cuánto tienen, para qué les sirve ahora y qué pueden hacer
function medHTML(st, vbtn) {
  if (!Array.isArray(st.med)) return ''; const o = st.obj, col = (v) => (v >= 65 ? '#3ddc84' : v >= 40 ? '#ffd62e' : '#ff6b5e');
  return `<h3 style="margin-top:0">Cómo está el club</h3><div class="medg">${st.med.map((x) => `<div class="med"><div class="medt"><span>${esc(x.ic)} ${esc(x.n)}</span><b>${x.v | 0}</b></div><div class="medb"><i style="width:${clamp(x.v | 0, 2, 100)}%;background:${col(x.v | 0)}"></i></div><div>${esc(x.tx)}</div><div class="muted">${esc(x.sg)}</div></div>`).join('')}</div>
    ${o ? `<div class="ped"><b>🏢 La directiva pide:</b> ${esc(o.t)} <span class="muted">· ${o.k === 'gana' || o.k === 'gol' ? `van ${o.p | 0} de ${o.n | 0} · ` : ''}${o.q === 1 ? 'queda 1 partido' : `quedan ${o.q | 0} partidos`} · premio 🪙 ${o.m | 0} y +10 de directiva</span></div>` : ''}${st.sponsor ? `<div class="ped"><b>🤝 Patrocinio:</b> ${esc(st.sponsor.brand)} <span class="muted">· quedan ${st.sponsor.left | 0} partidos</span></div>` : ''}
    <h3>Antes del próximo partido <span class="muted">· una sola cosa por partido</span></h3>${Array.isArray(st.acc) ? `<div class="ups">${st.acc.map((x) => `<div class="up"><div><b>${esc(x.name)}</b><div class="muted">${esc(x.desc)}</div></div>${vbtn('acc', x.k, x.cost | 0)}</div>`).join('')}</div>` : '<div class="muted">✅ Ya hicieron algo. Podrán otra vez después del partido.</div>'}`;
}
function lobbyHTML(st, isHost) {
  const fm = isHost ? !!G.flashMode : !!st.fm, TABS = fm ? FLASH_TABS : HUB_TABS, tab = TABS.some(([k]) => k === G.lobTab) ? G.lobTab : TABS[0][0], me = G.profile.key;
  const nOn = (st.players || []).filter((p) => p.online).length || 1;
  const fx = st.fixture, solo = isHost && G.soloCareer;
  const vbtn = (kind, k, cost) => `<button class="upb vprop" data-kind="${kind}" data-k="${esc(k || '')}" ${st.money < cost || st.vote || (kind === 'fich' && st.noF) ? 'disabled' : ''}>${nOn > 1 ? '🗳️ Proponer' : kind === 'fich' ? 'Fichar' : kind === 'acc' ? 'Hacer' : 'Comprar'}${cost ? ' 🪙 ' + cost : ' gratis'}</button>`;
  const vs = fx ? `<div class="vscard"><div class="vsm">${esc(fx.stage)} · ${esc(fx.round)}${fx.ko ? ' · <b class="ko">ELIMINATORIA</b>' : ''}${fx.loc ? ' · ' + ({ L: '🏠 en casa', V: '✈️ de visita', N: '🏟️ cancha neutral' })[fx.loc] : ''}</div>${fx.ida ? `<div class="vsi">En la ida: <b>${fx.ida[0] | 0}-${fx.ida[1] | 0}</b> · pasa el que gane el global; si empatan, penales directos</div>` : fx.leg === 1 ? '<div class="vsi">Llave de ida y vuelta: se suman los goles de los 2 partidos</div>' : ''}
      <div class="vsrow"><div class="vst">${crest(st.club.name, st.club.colors, 1, st.club.badge)}<b>${esc(st.club.name)}</b></div><div class="vsx">VS</div><div class="vst">${crest(fx.name, fx.colors, 1)}<b style="color:${esc(fx.colors[0])}">${esc(fx.name)}</b></div></div>
      <div class="vsi">"${esc(fx.nick)}" · su figura: <b>${esc(fx.star)}</b>${fx.style ? ' · juega: <b>' + esc(fx.style) + '</b>' : ''}</div>${fx.tip ? '<div class="vsi">💡 ' + esc(fx.tip) + '</div>' : ''}
      <div class="vsi"><span class="stars">${'★'.repeat(fx.stars)}${'☆'.repeat(5 - fx.stars)}</span>${fx.classic ? ' · <b style="color:#ffd62e">⚔️ ¡EL CLÁSICO!</b>' : ''}${fx.revenge ? ' · <b style="color:#fb7185">🔥 ¡REVANCHA PENDIENTE!</b>' : ''}</div></div>` : '<div class="vscard"><div class="vsm">Sin partido por ahora</div></div>';
  const left = `<div class="hub-l">
    <div class="clubh">${crest(st.club.name, st.club.colors, 0, st.club.badge)}<div><div class="logo" style="font-size:26px;margin:0">${esc(st.club.name)}</div><div class="muted">🪙 ${st.money} · 🏆 ${st.trophies}${st.streak >= 2 ? ' · 🔥 racha ' + st.streak : ''}</div></div></div>
    ${solo ? '<div class="muted">CARRERA EN SOLITARIO · tú y 4 bots</div>' : `<div class="codebar"><span class="muted">Código de la sala</span><span class="code-box">${esc(st.club.code)}</span></div>
    <div class="muted">${esc(st.status || '')}</div>`}
    ${fm ? '<div class="vscard"><div class="vsm">⚡ TORNEO RÁPIDO</div><div class="vsi">No cuenta para la carrera</div></div>' : vs}
    ${fm ? '' : isHost ? '<button id="lPlay" class="bigplay">¡A JUGAR!</button>' : '<div class="waitp">⏳ Esperando a que el anfitrión pite el partido…</div>'}
    <div class="row">${'<button class="alt" id="lAlb">Álbum</button>'}${isHost ? '<button class="alt" id="lExp">Exportar copia</button><button class="alt" id="lImp">Importar</button>' : ''}<button class="alt" id="lBack">${solo ? 'Volver al menú' : 'Salir'}</button></div>
    <input type="file" id="lFile" accept=".json" class="hide"><div class="err-txt" id="lErr"></div></div>`;
  let body = '';
  if (tab === 'partido') {
    const lad = st.ladder.map((n, i) => `<div class="${i < st.stage ? 'done' : i === st.stage ? 'now' : ''}">${esc(n)}</div>`).join('');
    const sl = st.slots.map((s) => `<div class="slot ${s.key ? 'h' : ''} ${s.key === me ? 'mine' : ''}"><b>${s.role}</b><div class="nm">${s.name ? esc(s.name) : '🤖 Bot'}</div>${s.key ? `<div class="pg">Nv ${s.lvl}${s.ping ? ' · ' + s.ping + ' ms' : ''}</div>` : ''}</div>`).join('');
    body = `<div class="ladder">${lad}</div>
      ${calHTML(st)}
      ${st.tour && st.tour.table ? faseHTML(st) : st.tour && st.tour.group && st.tour.group !== Infinity ? `<div class="muted">Puntos: <b>${st.tour.pts}</b> / necesitan ${st.tour.need} para la final · intento ${st.tour.attempt}</div>` : ''}
      ${st.last ? `<h3>Último partido</h3>${endStats(st.last)}` : ''}
      <h3>Alineación ${solo ? '(tú en tu posición; el resto son bots)' : '(los humanos van a su posición; el resto son bots)'}</h3><div class="slots">${sl}</div>
      ${solo ? '' : `<h3>En la sala</h3><div class="row">${(st.players || []).map((p) => `<span class="pchip ${p.online ? '' : 'off'}">${p.host ? '👑 ' : ''}${esc(p.name)}${p.online ? '' : ' (fuera)'}</span>`).join('')}</div>`}`;
  } else if (tab === 'calendario') {
    body = `${calHTML(st, true)}${isHost && st.stage < 3 ? `<h3>Duración de las ligas</h3><div class="row"><button class="${st.tour && st.tour.larga ? 'alt' : 'green'}" data-larga="0">Corta: una vuelta</button><button class="${st.tour && st.tour.larga ? 'green' : 'alt'}" data-larga="1">Completa: ida y vuelta, como en la vida real</button></div><div class="muted">Se puede cambiar antes del primer partido; si la liga ya empezó, vale desde la siguiente.</div>` : ''}${faseHTML(st)}${cuadroHTML(st.cua)}${daysHTML(st.days)}` || '<div class="muted">Este torneo no tiene calendario.</div>';
  } else if (tab === 'plantilla') {
    const sq = (st.squad || []).slice().sort((a, b) => (b.h - a.h) || ((b.t.g | 0) - (a.t.g | 0)));
    const mine = sq.find((x) => x.k && x.k === me);
    const box = (n, l) => `<div class="sbox"><b>${n | 0}</b><span>${l}</span></div>`;
    body = (mine ? `<div class="mine-card"><div class="mc-h">${shopFig(((st.shop || {})[me] || { eq: {} }).eq, (st.club && st.club.colors) || [], true)}<span class="mc-num">#${mine.num | 0}</span><div><div class="mc-n">${esc(mine.name)}</div><div class="muted">${esc(mine.pos || '')} · Nivel ${mine.lvl | 0} · ${mine.t.pj | 0} partidos · ${mine.t.w | 0} ganados</div></div></div>
        <div class="sboxes">${box(mine.t.g, '⚽ Goles')}${box(mine.t.a, '🅰️ Asistencias')}${box(mine.t.sv, '🧤 Atajadas')}${box(mine.t.tk, '🛡️ Quites')}${box(mine.t.sh, '🎯 Tiros')}${box(mine.t.mvp, '⭐ Figura')}</div>
        <div class="muted">Esta temporada: ${mine.s.g | 0} goles · ${mine.s.a | 0} asist. · ${mine.s.pj | 0} partidos</div></div>` : '')
      + (mine && mine.tr ? `<h3>Tu entrenamiento <span class="muted">· ${mine.pts ? 'tienes ' + mine.pts + ' punto' + (mine.pts > 1 ? 's' : '') : 'subes de nivel y ganas 1 punto'}</span></h3><div class="trg">${TRAIN.map((x) => { const l = mine.tr[x.k] | 0; return `<div class="trc"><b>${x.name}</b><div class="muted">${x.desc}</div><div class="bar2">${Array.from({ length: TR_MAX }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div><button class="trb" data-k="${x.k}" ${mine.pts && l < TR_MAX ? '' : 'disabled'}>${l >= TR_MAX ? 'Al máximo' : 'Entrenar'}</button></div>`; }).join('')}</div>` : '')
      + ((st.mkt || []).length ? `<h3>Fichajes <span class="muted">· cambian cada 2 partidos · DT: ${esc(st.dt)}</span></h3>${st.noF ? '<div class="muted">⛔ La directiva no autoriza fichajes: suban su confianza en la pestaña del club.</div>' : ''}<div class="ups">${st.mkt.map((f) => `<div class="up"><div><b>${esc(f.n)}</b> <span class="muted">${esc(f.pos)} · ${esc(f.t)}</span><div class="muted">Reemplaza a ${esc((sq.find((x) => !x.h && x.i === f.s) || {}).name || 'un compañero')}${f.g ? ' · mejora con cada partido' : ''}</div></div>${vbtn('fich', f.id, f.cost)}</div>`).join('')}</div>` : '')
      + (sq.some((x) => x.inj) ? `<h3>Enfermería</h3><div class="infirm">${sq.filter((x) => x.inj).map((x) => `<div class="injc">${CRUTCH_SVG}<div><b>${esc(x.name)}</b><div class="muted">${esc(x.pos || '')} · fuera ${x.inj | 0} partido${x.inj > 1 ? 's' : ''} más</div><div class="muted">Juega un suplente en su lugar.</div></div></div>`).join('')}</div>` : '')
      + `<h3>Números de todo el equipo (también los bots)</h3><table class="stt"><tr><th>Jugador</th><th>PJ</th><th>⚽</th><th>🅰️</th><th>🧤</th><th>🛡️</th><th>⭐</th><th>Temporada</th></tr>
      ${sq.map((x) => `<tr class="${x.k && x.k === me ? 'me' : ''} ${x.h ? '' : 'bot'}"><td>${x.h ? '' : x.inj ? '🩼 ' : '🤖 '}<b>${esc(x.name)}</b>${x.inj ? ` <span class="injt">lesionado · vuelve en ${x.inj | 0}</span>` : ''} <span class="muted">${esc(x.pos || '')}${x.h ? ' · Nv ' + (x.lvl | 0) : x.b >= 1 ? ' · ⭐ figura' : x.b >= 0.5 ? ' · 👍 refuerzo' : x.g ? ' · 🌱 promesa' : ''}</span></td><td>${x.t.pj | 0}</td><td>${x.t.g | 0}</td><td>${x.t.a | 0}</td><td>${x.t.sv | 0}</td><td>${x.t.tk | 0}</td><td>${x.t.mvp | 0}</td><td class="muted">${x.s.g | 0} ⚽ · ${x.s.a | 0} 🅰️</td></tr>`).join('')}</table>
      <div class="muted">Los quites y tiros se empiezan a contar desde esta versión.</div>`;
  } else if (tab === 'club') {
    body = `${isHost ? idHTML(st.club) : ''}${medHTML(st, vbtn)}
      <div class="muted">${nOn > 1 ? '🗳️ Cualquiera puede proponer una compra y todos votan: gana la mayoría (si empatan, decide el anfitrión).' : 'Juntan 🪙 ganando partidos.'}</div>
      ${st.up ? `<h3>Mejoras del club</h3><div class="ups">${st.up.map((u) => `<div class="up"><div><b>${esc(u.name)}</b> <span class="stars">${'★'.repeat(u.lvl)}${'☆'.repeat(UP_MAX - u.lvl)}</span><div class="muted">${esc(u.desc)}</div></div>${u.cost == null ? '<span class="muted">MÁX</span>' : vbtn('up', u.k, u.cost)}</div>`).join('')}</div>` : ''}
      ${st.stad ? `<h3>Estadio y utilería</h3>${isHost ? '<div class="row"><button class="green" id="lEst">🎨 Personalizar estadio</button></div>' : ''}<div class="ups"><div class="up"><div><b>🏟️ ${esc((st.sede && st.sede.nom) || st.stad.name)}</b><div class="muted">${st.stad.next ? 'Siguiente: ' + esc(st.stad.next.name) + ' (los partidos en casa se juegan aquí)' : '¡El mejor estadio!'}</div></div>${st.stad.next ? vbtn('stad', '', st.stad.next.cost) : '<span class="muted">MÁX</span>'}</div>${(st.gear || []).map((g) => `<div class="up"><div><b>${esc(g.name)}</b><div class="muted">${esc(g.desc)}</div></div>${g.have ? '<span class="muted">✅ Lo tienen</span>' : vbtn('gear', g.k, g.cost)}</div>`).join('')}${((st.sede && st.sede.it) || []).map((x) => `<div class="up"><div><b>${esc(x.name)}</b><div class="muted">${esc(x.desc)}, para personalizar el estadio</div></div>${vbtn('est', x.id, x.cost)}</div>`).join('')}</div>` : ''}`;
  } else if (tab === 'flash') {
    const F = st.flash, fc = G.flashCfg || (G.flashCfg = { n: 4, d: 2, h: 90 });
    const opt = (k, v, l) => `<button class="fopt ${fc[k] === v ? 'on' : ''}" data-fk="${k}" data-fv="${v}">${l}</button>`;
    const tn = (i) => F.teams[i] ? `<span class="fdot" style="background:${esc(F.teams[i].colors[0])}"></span>${esc(F.teams[i].short || F.teams[i].name)}` : '<span class="muted">—</span>';
    if (!F) {
      body = `<h3 style="margin-top:0">Torneo Rápido</h3><div class="muted">Un torneo de una sola noche: eliminación directa contra equipos del juego. <b>No cambia tu carrera</b> (ni monedas, ni nivel, ni trofeos). Perfecto cuando hay poco tiempo.</div>
        ${isHost ? `<h3>Equipos</h3><div class="row">${opt('n', 4, '4 equipos · 2 partidos')}${opt('n', 6, '6 equipos')}${opt('n', 8, '8 equipos · 3 partidos')}${opt('n', 7, 'Liga: 6 partidos + final')}</div>
        <h3>Dificultad</h3><div class="row">${FLASH_DIFF.map((d) => opt('d', d.k, d.name)).join('')}</div>
        <h3>Duración de cada partido</h3><div class="row">${opt('h', 60, '2 min')}${opt('h', 90, '3 min')}${opt('h', 120, '4 min')}</div>
        <div class="row" style="margin-top:14px"><button class="bigplay" id="fNew">¡Armar torneo!</button></div>` : '<div class="waitp">El anfitrión puede armar un Torneo Rápido desde aquí.</div>'}`;
    } else {
      const cols = F.rounds.map((Rr, ri) => `<div class="bcol"><div class="bh">${esc(F.names[ri] || 'Final')}</div>${Rr.map((Mt) => `<div class="bm ${(Mt.a === 0 || Mt.b === 0) ? 'us' : ''}">${[Mt.a, Mt.b].map((x, k) => `<div class="bt ${Mt.w === x && Mt.w != null ? 'win' : Mt.w != null ? 'lose' : ''}">${x < 0 ? '<span class="muted">pase directo</span>' : tn(x)}<b>${(k === 0 ? Mt.sa : Mt.sb) ?? ''}</b></div>`).join('')}${Mt.pen ? `<div class="bp">penales ${Mt.pen[0]}-${Mt.pen[1]}</div>` : ''}</div>`).join('')}</div>`).join('');
      const fin = F.champ != null ? (F.champ === 0 ? '<div class="fres ok">🏆 ¡CAMPEONES DEL TORNEO RÁPIDO!</div>' : `<div class="fres">🏆 Ganó ${esc(F.teams[F.champ].name)}</div>`) : F.out ? '<div class="fres bad">❌ Quedaron eliminados</div>' : '';
      body = `<h3 style="margin-top:0">Torneo Rápido <span class="muted">· ${F.liga ? 'Liga de 7' : F.n + ' equipos'} · ${(FLASH_DIFF.find((d) => d.k === F.diff) || {}).name || ''}</span></h3>
        ${F.liga ? tableHTML(F.table) + '<div class="muted">Los 2 primeros juegan la final.</div>' + (F.rounds.length === 7 ? `<div class="bracket">${cols.slice(cols.lastIndexOf('<div class="bcol">'))}</div>` : '') : `<div class="bracket">${cols}</div>`}${fin}
        ${F.next && !F.out && F.champ == null ? `<div class="vscard" style="margin-top:12px"><div class="vsm">${esc(F.next.round)}</div><div class="vsi">Rival: <b style="color:#fff;border-bottom:3px solid ${esc(F.next.colors[0])}">${esc(F.next.name)}</b>${F.next.nick ? ' · "' + esc(F.next.nick) + '"' : ''} · <span class="stars">${'★'.repeat(F.next.stars)}${'☆'.repeat(5 - F.next.stars)}</span></div>${isHost ? '<button class="bigplay" id="fPlay">¡Jugar: ' + esc(F.next.round) + '!</button>' : '<div class="waitp">⏳ El anfitrión inicia el partido…</div>'}</div>` : ''}
        ${isHost ? '<div class="row" style="margin-top:10px"><button class="alt" id="fEnd">' + (F.out || F.champ != null ? '🔁 Armar otro torneo' : '🚪 Abandonar torneo') + '</button></div>' : ''}`;
    }
  } else if (tab === 'tienda') {
    const mine = (st.shop || {})[me] || { inv: [], eq: {} };
    const kit = (st.club && st.club.colors) || ['#e11d48', '#ffffff'];
    body = `<div class="shop-top">${shopFig(mine.eq, kit)}<div><h3 style="margin-top:0">Tienda del club</h3><div class="muted">Accesorios para tu jugador. Se pagan con la plata del club (hay 🪙 ${st.money | 0}). Lo que te pones se ve en los partidos${solo ? '' : ' y tus amigos lo ven'}.</div></div></div>
      ${Object.entries(SHOP_SLOTS).map(([slot, lbl]) => `<h3>${lbl}</h3><div class="shopg">${SHOP.filter((x) => x.slot === slot).map((x) => { const has = mine.inv.includes(x.id), on = (mine.eq[slot] | 0) === x.v; return `<div class="shopi ${on ? 'on' : ''}"><span class="sw" style="background:${x.c}"></span><div class="sn">${esc(x.name)}</div>${on ? `<button class="alt sbtn" data-sh="${x.id}" data-act="off">Quitar</button>` : has ? `<button class="sbtn" data-sh="${x.id}" data-act="eq">Ponérmelo</button>` : `<button class="sbtn buy" data-sh="${x.id}" data-act="buy" ${(st.money | 0) < x.cost ? 'disabled' : ''}>🪙 ${x.cost}</button>`}</div>`; }).join('')}</div>`).join('')}`;
  } else if (tab === 'vitrina') {
    body = (st.trophyList || []).length || (st.showcase || []).length ? `<div class="vit">${(st.trophyList || []).length ? `<div class="vt">${st.trophyList.map((t) => `<span class="vtr">${cupSVG(cupDesign(t), 34)} ${esc(t)}</span>`).join('')}</div>` : ''}${(st.showcase || []).map((e) => `<div class="vs"><div class="vh"><b>${esc(e.title)}</b> <span>${esc(e.result)}</span></div>${e.awards.length ? e.awards.map((a) => `<div class="va">${esc(a.label)}: <b>${a.bot ? '🤖 ' : ''}${esc(a.name)}</b> <span class="muted">${a.val} ${esc(a.unit || '')}</span></div>`).join('') : '<div class="muted">sin premios esta vez</div>'}</div>`).join('')}</div>` : '<div class="muted">Todavía no hay copas. ¡A ganarlas!</div>';
  } else {
    const res = st.tour && st.tour.results.length ? `<table class="stt">${st.tour.results.map((r) => `<tr><td>${esc(r.round)}</td><td>${esc(r.rivalName)}</td><td><b>${r.gf}-${r.ga}</b></td></tr>`).join('')}</table>` : '<div class="muted">Aún no juegan en este torneo.</div>';
    body = `<h3>Resultados del torneo</h3>${res}${st.nemesis && st.nemesis.length ? `<h3>🔥 Cuentas pendientes</h3><div class="nem">${st.nemesis.map((n) => `${esc(n.name)} <span class="muted">(nos ganó ${n.lost}, les ganamos ${n.won})</span>`).join('<br>')}</div>` : ''}`;
  }
  const right = `<div class="hub-r">${st.vote ? voteHTML(st.vote) : ''}<div class="tabs">${TABS.map(([k, l]) => `<button class="tab ${k === tab ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div><div class="scrl">${body}</div></div>`;
  return `<div class="panel hubp"><div class="hub">${left}${right}</div></div>`;
}
// ===== CAMISETA Y ESCUDO DEL CLUB (solo el anfitrión: es su club) =====
function idHTML(club) {
  const b = club.badge || { s: 'clasico', f: 'mitad', y: 'iniciales', a: club.colors[0], b: club.colors[1], c: '#ffffff' }, pr = G.profile;
  const url = playerCard({ jersey: club.colors[0], jersey2: club.colors[1], shorts: club.colors[1], socks: club.colors[1], pattern: club.pattern || 'liso', num: pr.num, badge: club.badge || undefined, clubName: club.name, look: sanitizeLook(pr.look) }, 220, 330);
  const sel = (k, o, l, v) => `<label class="idl">${l}<select data-id="${k}">${Object.keys(o).map((x) => `<option value="${x}"${x === v ? ' selected' : ''}>${o[x]}</option>`).join('')}</select></label>`;
  const col = (k, l, v) => `<label class="idl">${l}<input type="color" data-id="${k}" value="${esc(v)}"></label>`;
  return `<div class="idc"><div class="idp">${url ? `<img class="shopfig" src="${url}" alt="">` : ''}${badgeSVG(b, club.name, 'big')}</div><div class="idf"><h3 style="margin-top:0">Camiseta</h3><div class="idg">${sel('pattern', PATTERN_LBL, 'Diseño', club.pattern || 'liso')}${col('c0', 'Color 1', club.colors[0])}${col('c1', 'Color 2', club.colors[1])}</div>
    <h3>Escudo</h3><div class="idg">${sel('s', SHAPE_LBL, 'Forma', b.s)}${sel('f', FILL_LBL, 'Fondo', b.f)}${sel('y', SYM_LBL, 'Figura', b.y)}${col('a', 'Color 1', b.a)}${col('b', 'Color 2', b.b)}${col('c', 'Figura', b.c)}</div></div></div>`;
}
function bindId() {
  for (const e of document.querySelectorAll('[data-id]')) {
    const c = G.career; if (!c) return; e.onfocus = e.onpointerdown = () => { G.idEdit = Date.now(); }; e.onblur = () => { G.idEdit = 0; };
    e.onchange = () => {
      const k = e.dataset.id, v = e.value, cl = c.club, b = cl.badge || { s: 'clasico', f: 'mitad', y: 'iniciales', a: cl.colors[0], b: cl.colors[1], c: '#ffffff' };
      if (k === 'pattern') setClubLook(c, { pattern: v }); else if (k === 'c0' || k === 'c1') setClubLook(c, { colors: k === 'c0' ? [v, cl.colors[1]] : [cl.colors[0], v] }); else setClubLook(c, { badge: { ...b, [k]: v } });
      G.idEdit = 0; saveCareer(cstore(), c); sendLobby(); renderLobby();
    };
  }
}
// ===== TU ESTADIO: editor con el estadio de verdad (solo el anfitrión: es su club) =====
const sedeVenue = () => venueFor(STAGES[G.career.stage].venue, STAGES[G.career.stage].legend, (G.career.seed | 0) >>> 0);
function showEstadio(borrador) {
  const c = G.career; if (!c || G.role !== 'host') return; const base = sedeVenue();
  const nombres = Object.fromEntries(VENUE_KEYS.map((k) => [k, VENUES[k].label])), vuelve = () => { G.lobTab = 'club'; showLobby(); };
  G.est = editorEstadio({ salida: salidaYa, $, ui, esc, chips, bindChips, setVenue, setVenueView, vista, screen, borrador, tactil: esTactil(), pantalla: () => G.screen, solo: () => humansOrdered().length <= 1, compra: (id) => doBuy('est', id), lleno: lleno(c),
    propone: (id, sede) => { G.sedeB = sede; startVote(G.profile.key, 'est', id); vuelve(); toast('🗳️ Propuesto a la sala. Tus cambios siguen en el editor', 0); },
    listo: (r) => { G.sedeB = null; if (r) { c.sede = r.sede; saveCareer(cstore(), c); sfx('ok'); toast('🏟️ Estadio guardado', 0); } vuelve(); sendLobby(); } }, c, basesSede(c, base), (s) => sedeTipo({ ...c, sede: s }, base), nombres);
}
// botones comunes de la sala (anfitrión e invitados)
function bindHub(isHost) {
  for (const b of document.querySelectorAll('.llaves')) b.scrollLeft = b.scrollWidth; // se ve primero la ronda actual
  for (const b of document.querySelectorAll('[data-larga]')) b.onclick = () => { const r = setLarga(G.career, b.dataset.larga === '1'); saveCareer(cstore(), G.career); toast(r === 'now' ? '✅ Calendario cambiado' : '✅ Listo: vale desde la próxima liga', 0); sendLobby(); renderLobby(); };
  if (isHost) bindId(); { const b = $('lEst'); if (b) b.onclick = () => showEstadio(G.sedeB); }
  for (const b of document.querySelectorAll('.tab')) b.onclick = () => { G.lobTab = b.dataset.tab; G.noKeep = true; renderLobby(); };
  for (const b of document.querySelectorAll('.vprop')) b.onclick = () => { b.disabled = true; if (isHost) startVote(G.profile.key, b.dataset.kind, b.dataset.k); else G.net && G.net.send({ t: 'vprop', kind: b.dataset.kind, k: b.dataset.k }); };
  const vote = (v) => { const st = isHost ? lobbyState() : G.guestLobby; const id = st && st.vote ? st.vote.id : 0; if (isHost) castVote(G.profile.key, id, v); else G.net && G.net.send({ t: 'vote', id, v: v ? 1 : 0 }); };
  for (const b of document.querySelectorAll('.vyes')) b.onclick = () => vote(true);
  for (const b of document.querySelectorAll('.vno')) b.onclick = () => vote(false);
  const al = $('lAlb'); if (al) al.onclick = () => showAlbum(showLobby);
  for (const b of document.querySelectorAll('.fopt')) b.onclick = () => { const fc = G.flashCfg || (G.flashCfg = { n: 4, d: 2, h: 90 }); fc[b.dataset.fk] = +b.dataset.fv; G.noKeep = true; renderLobby(); };
  { const b = $('fNew'); if (b) b.onclick = () => { const fc = G.flashCfg || { n: 4, d: 2, h: 90 }; G.flash = newFlash(G.career.club, fc.n, fc.d, fc.h, Date.now() ^ 0x5f3759df); try { cstore().setItem(FLASH_KEY, JSON.stringify(G.flash)); } catch { /* */ } sendLobby(); renderLobby(); }; }
  { const b = $('fEnd'); if (b) b.onclick = () => { if (G.flash && G.flash.champ == null && !G.flash.out && !confirm('¿Abandonar el torneo?')) return; G.flash = null; try { cstore().removeItem(FLASH_KEY); } catch { /* */ } sendLobby(); renderLobby(); }; }
  { const b = $('fPlay'); if (b) b.onclick = () => hostStartFlash(); }
  for (const b of document.querySelectorAll('.trb')) b.onclick = () => { b.disabled = true; if (isHost) trainMe(G.profile.key, b.dataset.k); else G.net && G.net.send({ t: 'train', k: b.dataset.k }); };
  for (const b of document.querySelectorAll('.sbtn')) b.onclick = () => { b.disabled = true; if (isHost) doShop(G.profile.key, b.dataset.sh, b.dataset.act); else G.net && G.net.send({ t: 'shop', id: b.dataset.sh, act: b.dataset.act }); };
}
function trainMe(key, k) { const c = G.career; if (!c) return; const r = doTrain(c, key, String(k || '')); if (r.ok) { saveCareer(cstore(), c); if (key === G.profile.key) sfx('ok'); } else if (key === G.profile.key) toast(r.why, -1); sendLobby(); renderLobby(); }
function doShop(key, id, act) {
  const c = G.career; if (!c || !['buy', 'eq', 'off'].includes(act)) return;
  const r = shopAction(c, key, String(id || ''), act);
  if (r.ok) { saveCareer(cstore(), c); if (r.msg) { toast(r.msg, 0); G.net && G.net.broadcast({ t: 'vres', ok: true, s: r.msg }); sfx('ok'); } }
  else if (key === G.profile.key) { const e = $('lErr'); if (e) e.textContent = r.why; }
  sendLobby(); renderLobby();
}
// tu jugador en 3D con lo que tiene puesto
function shopFig(eq, kit, bust) {
  const p = G.profile, look = sanitizeLook({ ...p.look }), url = playerCard({ jersey: kit[0] || '#e11d48', shorts: kit[1] || '#ffffff', socks: kit[0] || '#e11d48', num: p.num, numCol: '#fff', look: { ...look, ...eq }, keeper: p.pos === 'POR' }, bust ? 200 : 260, bust ? 200 : 380, bust);
  return url ? `<img class="shopfig${bust ? ' bust' : ''}" src="${url}" alt="">` : '';
}
function renderLobby() {
  if (G.screen !== 'lobby') return;
  if (G.role === 'host') {
    const st = lobbyState();
    screen('lobby', lobbyHTML(st, true));
    if ($('lPlay')) $('lPlay').onclick = () => hostStartMatch();
    $('lExp').onclick = exportSave;
    $('lImp').onclick = () => $('lFile').click();
    $('lFile').onchange = (e) => importSave(e.target.files[0], $('lErr'), G.soloCareer);
    $('lBack').onclick = () => { if (G.soloCareer || confirm('¿Cerrar la sala? Tus compas saldrán.')) showMenu(); };
    bindHub(true);
  } else if (G.role === 'guest') {
    const st = G.guestLobby;
    if (!st) { screen('lobby', `<div class="panel"><h2>Conectando…</h2><div class="muted">${esc(G.lobby.status)}</div>${jget(PEND_KEY) ? '<p class="muted">💾 Tienes guardado el resultado del último partido. Se entrega solo cuando el dueño del club abra la sala.</p>' : ''}<div class="row"><button class="alt" id="lBack">Cancelar</button></div></div>`); }
    else { screen('lobby', lobbyHTML({ ...st, status: G.lobby.status || st.status }, false)); bindHub(false); }
    $('lBack').onclick = showMenu;
  }
}
// ===== VOTACIONES DEL CLUB: cualquiera propone una compra, todos votan, gana la mayoría =====
function voteItem(kind, k) {
  const c = G.career;
  if (kind === 'fich') { const f = market(c).find((x) => x.id === k); return f ? { label: 'Fichar a ' + f.n + ' (' + f.pos + ')', cost: f.cost } : null; }
  if (kind === 'acc') { const x = ACC.find((q) => q.k === k); return x && accLibre(c) ? { label: x.name, cost: accCosto(c, x) } : null; }
  if (kind === 'up') { const u = UPGRADES.find((x) => x.k === k), cost = u ? upCost(c, k) : null; return u && cost != null ? { label: 'Mejorar ' + u.name, cost } : null; }
  if (kind === 'stad') { const nx = STADIUMS[(c.stadium | 0) + 1]; return nx ? { label: 'Ampliar a ' + nx.name, cost: precio(c, nx.cost) } : null; }
  if (kind === 'gear') { const g = GEAR.find((x) => x.k === k); return g && !(c.gear && c.gear[k]) ? { label: 'Comprar ' + g.name, cost: precio(c, g.cost) } : null; }
  if (kind === 'est') { const x = SEDE_ITEMS.find((y) => y.id === k); return x && !tieneSede(c, k) ? { label: 'Comprar ' + x.name + ' para el estadio', cost: precio(c, x.cost) } : null; }
  return null;
}
function doBuy(kind, k) {
  const c = G.career;
  const r = kind === 'acc' ? hazAcc(c, k) : kind === 'fich' ? sign(c, k) : kind === 'up' ? buyUpgrade(c, k) : kind === 'stad' ? buyStadium(c) : kind === 'est' ? buySede(c, k) : buyGear(c, k);
  if (r.ok) {
    saveCareer(cstore(), c);
    const msg = kind === 'acc' ? r.name + (r.txt ? ' → ' + r.txt : '') : kind === 'fich' ? '✍️ ¡' + r.name + ' firmó! Se va ' + r.out : kind === 'up' ? '🏗️ ¡Mejora comprada!' : kind === 'stad' ? '🏟️ ¡Nuevo estadio: ' + r.name + '!' : '✨ ¡' + r.name + '!';
    toast(msg, 0); G.net && G.net.broadcast({ t: 'vres', ok: true, s: msg });
  } else { const e = $('lErr'); if (e) e.textContent = r.why; }
  sendLobby(); renderLobby();
}
function startVote(byKey, kind, k) {
  if (G.role !== 'host' || G.vote || !G.career) return;
  kind = String(kind); k = String(k || '').slice(0, 12);
  const it = voteItem(kind, k); if (!it || G.career.money < it.cost) { sendLobby(); renderLobby(); return; }
  if (humansOrdered().length <= 1) { doBuy(kind, k); return; }
  const id = (G.voteId = (G.voteId | 0) + 1);
  G.vote = { id, kind, k, label: it.label, cost: it.cost, by: byKey, v: new Map([[byKey, 1]]), end: Date.now() + 20000 };
  G.vote.tm = setInterval(() => { if (!G.vote || G.vote.id !== id) return; if (Date.now() >= G.vote.end) voteCheck(true); else { sendLobby(); renderLobby(); } }, 1000);
  tone(520, 780, 0.2, 'triangle', 0.08);
  voteCheck(false); if (G.vote) { sendLobby(); renderLobby(); }
}
function castVote(key, id, v) {
  const V = G.vote; if (!V || V.id !== (id | 0) || !G.lobby.players.get(key)) return;
  V.v.set(key, v ? 1 : 0); voteCheck(false); if (G.vote) { sendLobby(); renderLobby(); }
}
function voteCheck(timeUp) {
  const V = G.vote; if (!V) return;
  const voters = humansOrdered(), n = voters.length; let y = 0, no = 0;
  for (const h of voters) { const x = V.v.get(h.key); if (x === 1) y++; else if (x === 0) no++; }
  let ok = null;
  if (y * 2 > n) ok = true; else if (no * 2 > n) ok = false;
  else if (timeUp || y + no >= n) ok = y > no ? true : no > y ? false : V.v.get(G.profile.key) === 1; // empate: decide el anfitrión
  if (ok === null) return;
  clearInterval(V.tm); G.vote = null;
  if (ok) doBuy(V.kind, V.k);
  else { const s = '🗳️ Rechazado: ' + V.label; toast(s, -1); G.net && G.net.broadcast({ t: 'vres', ok: false, s }); sendLobby(); renderLobby(); }
}
function voteState() {
  const V = G.vote; if (!V) return null;
  const nameOf = (k) => { const p = G.lobby.players.get(k); return p ? p.prof.name : '?'; };
  const yes = [], no = []; for (const [k, x] of V.v) (x ? yes : no).push(nameOf(k));
  return { id: V.id, label: V.label, cost: V.cost, by: nameOf(V.by), yes, no, n: humansOrdered().length, left: Math.max(0, Math.ceil((V.end - Date.now()) / 1000)) };
}
// refresco periódico del lobby (pings)
setInterval(() => { if (G.role === 'host' && !G.soloCareer && G.screen === 'lobby') { sendLobby(); if (!(G.idEdit && Date.now() - G.idEdit < 60000)) renderLobby(); } }, 3000); // mientras elige un color no se redibuja

// muñequito con muletas (enfermería de la sala)
const CRUTCH_SVG = '<svg class="crutch" width="56" height="74" viewBox="0 0 56 74" aria-hidden="true"><g class="cbob"><circle cx="28" cy="11" r="8" fill="#f1c27d"/><path d="M20 9q8-9 16 0" fill="#3b2a1a"/><rect x="19" y="20" width="18" height="22" rx="4" fill="var(--kit,#e11d48)"/><rect x="20" y="42" width="7" height="20" fill="#f1c27d"/><rect x="29" y="42" width="7" height="12" fill="#fff"/><rect x="28.5" y="44" width="8" height="10" rx="2" fill="#f8fafc" stroke="#cbd5e1"/><path d="M14 22l-3 48M42 22l3 48" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/><path d="M10 22h8M38 22h8" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/><rect x="19" y="62" width="9" height="4" rx="2" fill="#111"/></g></svg>';
const BOTN = ['Ñaño', 'Pana', 'Causa', 'Mijo', 'Veci', 'Compa', 'Loco', 'Flaco', 'Chiqui', 'Taco', 'Pelusa', 'Turbo', 'Cachete', 'Chispa', 'Pulga'];
const SUR = ['Caicedo', 'Valencia', 'Estupiñán', 'Plata', 'Hincapié', 'Preciado', 'Méndez', 'Arboleda', 'Cifuentes', 'Ibarra', 'Mena', 'Quiñónez', 'Castillo', 'Angulo', 'Bolaños', 'Ayoví', 'Corozo', 'Minda'];
function buildCfg(fx, slots, seed, half) {
  const r = makeRng(seed ^ 0x9e37);
  const c = G.career, casa = fx.home == null || fx.neutral ? seed & 1 : fx.home; // 0: jugamos en casa
  const sede0 = venueFor(fx.stage.venue, fx.stage.legend, seed), casita = !fx.neutral && casa === 0, sede = casita ? sanitizeSede(c.sede) : null, vt = casita ? sedeTipo(c, sede0) : sede0; // nuestro estadio personalizado, solo de local
  const ours = slots.map((key, s) => {
    const lv = mateLvFor(c, fx.mateLv, ROLES[s]) + (casita ? empuje(c) : 0);
    if (key && c.players[key]) { const pr = c.players[key]; return { name: pr.name, human: true, ctl: key, stats: clubStats(c, pr, ROLES[s]), look: trainLook(lookWithShop(pr), pr), num: pr.num, lv }; }
    const Q = squadNow(c), cs = Q.map((x) => x.n), b = Q[s].b;
    if (cs[s] && c.inj && c.inj[cs[s]]) { const sl2 = Math.max(0.5, lv - 0.5); return { name: 'Sup. ' + BOTN[Math.floor(r() * BOTN.length)], human: false, stats: botStats(sl2), num: [12, 13, 14, 15, 16][s], lv: sl2, iq: mateIqFor(c, c.stage, ROLES[s]) - 0.6 }; } // está lesionado: juega un suplente
    return { name: cs[s] || BOTN[Math.floor(r() * BOTN.length)], human: false, stats: botStats(lv + b), num: [1, 4, 8, 6, 9][s], lv: lv + b, iq: mateIqFor(c, c.stage, ROLES[s]) + b * 0.8 };
  });
  const sq = squadOf(fx.rival) || [];
  const theirs = [0, 1, 2, 3, 4].map((s) => {
    const st = botStats(fx.lv), star = s === 4;
    if (star) { st.pace = Math.min(99, st.pace + 4); st.shot = Math.min(99, st.shot + 7); st.drib = Math.min(99, st.drib + 6); }
    return { name: sq[s] || SUR[Math.floor(r() * SUR.length)], human: false, stats: st, num: [1, 2, 5, 8, 10][s], lv: fx.lv, star };
  });
  return {
    teams: [{ name: c.club.name, short: c.club.short, colors: c.club.colors, pattern: c.club.pattern || undefined, badge: c.club.badge || undefined, gear: { boots: !!(c.gear && c.gear.boots), gloves: !!(c.gear && c.gear.gloves), ball: !!(c.gear && c.gear.ball) && casa === 0 }, lv: mateLvFor(c, fx.mateLv, 'MED'), players: ours, style: tacOf(c) }, { name: fx.rival.name, short: fx.rival.short, colors: fx.rival.colors, lv: fx.lv, players: theirs, style: fx.rival.style || 'equilibrado' }],
    half, knockout: fx.knockout && fx.leg !== 1, leg: fx.leg | 0, ida: fx.ida || null, seed, round: fx.round, stage: fx.stage.name, halfBreak: 12, career: true, lvl: fx.stage.id, ...preScene(c, fx, seed), derby: !!fx.classic, revenge: fx.rivalry && fx.rivalry.revenge ? fx.rivalry.lost - fx.rivalry.won : 0,
    venue: { type: vt, home: casa, look: sede || undefined, lleno: casita ? lleno(c) : undefined },
    chant: (c.streak | 0) >= 3 ? c.club.name : null, tunnel: !!fx.knockout && /final/i.test(fx.round || ''),
    weather: climaDe(sede, pickWeather(seed, sede0)), night: nocheDe(sede, vt, pickNight(seed, sede0)),
  };
}
function hostStartMatch(skipDec) {
  if (G.dec || G.dv) return;
  if (G.vote) { clearInterval(G.vote.tm); G.vote = null; toast('🗳️ Se pitó el inicio: la compra queda para después', -1); sendLobby(); }
  const fx = nextFixture(G.career); if (!fx) { showErr('No hay rival (carrera dañada)'); return; }
  G.slots = assignSlots(humansOrdered());
  const seed = (Date.now() ^ (G.career.matchNo * 7919)) >>> 0;
  if (!skipDec) {
    let dec = null; const who = pickHuman(seed);
    try { dec = preMatchDecision(G.career, fx, seed, who ? who.name : 'el capitán'); } catch { dec = null; }
    if (dec && who) { runDecision(dec, who.key, who.name, () => hostStartMatch(true)); return; }
    try { dec = dtPre(G.career, fx, seed); } catch (e) { window.__log('dtPre: ' + e.message); dec = null; }
    if (dec) { runDV(dec, 20, false, () => hostStartMatch(true)); return; }
  }
  G.cfg = buildCfg(fx, G.slots, seed, 120);
  { const s = G.career.scn, k = G.cfg.lvl; if (s) { if (G.cfg.pre && !s.pre.includes(k)) s.pre.push(k); if (!s.promo.includes(k)) s.promo.push(k); saveCareer(cstore(), G.career); } }
  window.__log('partido ' + fx.rival.name + ' semilla ' + seed);
  sendStart(G.career.matchNo, false);
}
// deja anotado en esta PC qué partido está en juego y avisa a todos
function sendStart(no, fl) {
  for (const pl of G.lobby.players.values()) { pl.fresh = true; pl.away = false; }
  G.relay = null; G.rl = null;
  if (G.soloCareer) { beginMatch(G.cfg); return; } // sin sala ni relevo: no se toca el partido en juego de los amigos
  G.rl = { code: G.career.club.code, no: no | 0, n: 0, fl };
  jset(LIVE_KEY, { code: G.rl.code, no: G.rl.no, seed: G.cfg.seed >>> 0, fl, fr: !!(G.net && G.net.count()), at: Date.now() });
  G.net && G.net.broadcast({ t: 'start', cfg: G.cfg, rl: G.rl });
  beginMatch(G.cfg);
}
// TORNEO RÁPIDO: el partido de nuestro lado; no pasa por la carrera
function hostStartFlash() {
  const F = G.flash, nx = flashNext(F); if (!F || !nx) return;
  const c = G.career, slots = assignSlots(humansOrdered()), seed = (Date.now() ^ (F.played * 7919)) >>> 0, r = makeRng(seed ^ 0x51ed);
  const lvUs = Math.max(1, F.lv - 0.3);
  const ours = slots.map((key, s) => {
    if (key) { const pl = G.lobby.players.get(key), cp = c.players[key] || { ...pl.prof, xp: 0, lvl: 1, look: pl.prof.look }; return { name: cp.name || pl.prof.name, human: true, ctl: key, stats: playerStats(cp), look: lookWithShop({ ...cp, look: cp.look || pl.prof.look }), num: cp.num || pl.prof.num, lv: lvUs }; }
    return { name: BOTN[Math.floor(r() * BOTN.length)], human: false, stats: botStats(lvUs), num: [1, 4, 8, 6, 9][s], lv: lvUs };
  });
  const rv = nx.rival, tm = teamById(rv.id), sq = (tm && squadOf(tm)) || [];
  const theirs = [0, 1, 2, 3, 4].map((s) => { const st = botStats(rv.lv), star = s === 4; if (star) { st.pace = Math.min(99, st.pace + 4); st.shot = Math.min(99, st.shot + 7); st.drib = Math.min(99, st.drib + 6); } return { name: sq[s] || SUR[Math.floor(r() * SUR.length)], human: false, stats: st, num: [1, 2, 5, 8, 10][s], lv: rv.lv, star }; });
  const vt = VENUE_KEYS[(seed >>> 3) % VENUE_KEYS.length], home = seed & 1;
  G.cfg = {
    teams: [{ name: c.club.name, short: c.club.short, colors: c.club.colors, pattern: c.club.pattern || undefined, badge: c.club.badge || undefined, lv: lvUs, players: ours }, { name: rv.name, short: rv.short, colors: rv.colors, lv: rv.lv, players: theirs, style: (tm && tm.style) || 'equilibrado' }],
    half: F.half, knockout: !F.liga || nx.final, seed, round: nx.round, stage: FLASH_STAGE, halfBreak: 12, career: false, flash: true,
    venue: { type: vt, home }, chant: null, bus: false, tunnel: !!nx.final, weather: pickWeather(seed, vt), night: pickNight(seed, vt),
  };
  sendStart(F.played, true);
}
function flashOver(m) {
  const F = G.flash, R = m.result; if (!F || !R) { G.net && G.net.broadcast({ t: 'tolobby' }); showLobby(); sendLobby(); return; }
  const o = flashRecord(F, R.sc[0], R.sc[1], m.pens ? [m.pens.sc[0], m.pens.sc[1]] : null);
  try { cstore().setItem(FLASH_KEY, JSON.stringify(F)); } catch { /* */ }
  if (!G.soloCareer) jset(LIVE_KEY, null);
  const back = () => { if (G.screen !== 'match') return; G.net && G.net.broadcast({ t: 'tolobby' }); showLobby(); sendLobby(); };
  if (o && o.champion) {
    const cup = { stage: FLASH_STAGE, reward: '¡Campeones de una noche!', club: G.career.club.name };
    G.net && G.net.broadcast({ t: 'cup', cup });
    playCup(cup, () => { if (G.screen !== 'match') return; hostCine('photo', { cup: true, design: cupDesign(FLASH_STAGE), photoTitle: '📸 Campeones del Torneo Rápido' }, () => hostCine('lap', { design: cupDesign(FLASH_STAGE) }, () => hostCine('parade', { design: cupDesign(FLASH_STAGE) }, back))); });
    return;
  }
  const s = flashTxt(o, R.sc);
  G.net && G.net.broadcast({ t: 'flashres', s }); showFlashRes(s); setTimeout(back, 3600);
}
function flashTxt(o, sc) { return !o ? '' : o.fecha ? `${o.win ? '✅ Ganaron' : o.draw ? '🤝 Empataron' : '❌ Perdieron'} ${sc[0]}-${sc[1]} con ${o.rival.name} · van ${o.pos}º${o.out ? ' · eliminados' : ''}` : o.win ? `✅ ¡Pasaron! Ganaron ${sc[0]}-${sc[1]} a ${o.rival.name}` : `❌ Eliminados en ${o.round}: ${sc[0]}-${sc[1]} ante ${o.rival.name}`; }
function showFlashRes(s) { let e = $('flashRes'); if (!e) { e = document.createElement('div'); e.id = 'flashRes'; document.body.appendChild(e); } e.className = 'flashres'; e.textContent = s; clearTimeout(G.frTO); G.frTO = setTimeout(() => { e.className = 'flashres hide'; }, 3500); }
function rejoinMatch(key) {
  const p = G.m.P.find((q) => q.ctl === key);
  if (p) { p.human = true; const pl = G.lobby.players.get(key); if (pl) pl.away = false; }
  G.net.send(key, { t: 'start', cfg: G.cfg, rejoin: true, rl: G.rl });
}

/* ================= RELEVO DE ANFITRIÓN ================= */
function jget(k) { try { return JSON.parse(store.getItem(k) || 'null'); } catch { return null; } }
function jset(k, v) { try { if (v == null) store.removeItem(k); else store.setItem(k, JSON.stringify(v)); } catch { /* */ } }
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
function liveFriends() { const lv = jget(LIVE_KEY); if (lv && !lv.fr) { lv.fr = true; jset(LIVE_KEY, lv); } }
const myNet = () => ({ name: G.profile.name, pos: G.profile.pos, style: G.profile.style, num: G.profile.num, look: G.profile.look });
// entra a una sala de relevo si existe; devuelve la conexión ya abierta (con los mensajes que llegaron) o null
function tryRoom(room, ms) {
  return new Promise((res) => {
    let done = false, g = null; const q = [];
    const end = (ok) => { if (done) return; done = true; clearTimeout(tm); if (!ok) g && g.close(); res(ok ? { g, q } : null); };
    const tm = setTimeout(() => end(false), ms);
    g = new Guest(room, G.profile.key, myNet(), { onStatus: () => setTimeout(() => end(false), 0), onError: () => setTimeout(() => end(false), 0), onMsg: (d) => { q.push(d); if (d.t === 'start') end(true); } });
  });
}
function claimRoom(room, ms) {
  return new Promise((res) => {
    let done = false, h = null; const end = (r) => { if (done) return; done = true; clearTimeout(tm); if (r !== 'ok') h && h.close(); res(r === 'ok' ? h : r); };
    const tm = setTimeout(() => end('red'), ms);
    h = new Host(room, { onOpen: () => end('ok'), onTaken: (t) => setTimeout(() => end(t ? 'ocupada' : 'red'), 0), onError: () => setTimeout(() => end('red'), 0) }, true);
  });
}
function enterRelay(t, code) {
  if (G.net && G.net !== t.g) { try { G.net.close(); } catch { /* */ } }
  G.role = 'guest'; G.relay = null; G.relaying = null; G.net = t.g; t.g.h = guestHandlers(code); G.lastSnap = performance.now(); closeDV(); closeDecision();
  G.lobby.status = '🟢 Conectado';
  for (const d of t.q) t.g.h.onMsg(d);
}
// INVITADO: se perdió el anfitrión en pleno partido
async function relayFlow() {
  if (G.relaying || G.role !== 'guest' || G.screen !== 'match' || !G.m || !G.rl || G.hostDone || G.rl.n >= RELAY_MAX) return;
  const F = G.relaying = {}, cfg = G.cfg, rl = G.rl, t0 = performance.now(), old = G.net, next = rl.n + 1;
  const ok = () => G.relaying === F && G.screen === 'match' && G.cfg === cfg && !G.hostDone, back = () => G.net === old && old.connected && G.lastSnap > t0;
  toast('📶 Se cayó el anfitrión · un momento…', -1);
  // 1) si es un parpadeo, vuelve solo; si su sala ya no existe, no hay nada que esperar
  while (ok() && !back() && !old.gone && performance.now() - t0 < 6500) await nap(150);
  while (ok() && G.loading) await nap(200);
  // 2) por turnos (orden fijo de la plantilla) para que no abran dos a la vez
  const ks = G.m ? G.m.P.filter((p) => p.ctl).map((p) => p.ctl).sort() : [], turn = performance.now() + Math.max(0, ks.indexOf(G.profile.key)) * 1200;
  while (ok() && !back() && performance.now() < turn) await nap(100);
  if (!ok() || back()) { if (G.relaying === F) G.relaying = null; return; }
  old.close();
  const t1 = performance.now();
  while (ok() && performance.now() - t1 < 90000) {
    const h = await claimRoom(relayRoom(rl.code, next), 8000);
    if (typeof h !== 'string') { if (ok()) becomeRelay(h, next); else h.close(); return; }
    if (!ok()) return;
    if (h === 'ocupada') { const t = await tryRoom(relayRoom(rl.code, next), 8000); if (t) { if (ok()) enterRelay(t, rl.code); else t.g.close(); return; } }
    toast('📶 Buscando a los demás…', -1); await nap(1500);
  }
  if (ok()) { G.relaying = null; joinRoom(rl.code); }
}
function becomeRelay(h, n) {
  closeDV(); closeDecision(); // la votación era del anfitrión que se cayó
  const cfg = G.cfg, had = G.m; let m = null;
  try { if (G.copy) m = unpackMatch(cfg, G.copy.d); } catch (e) { window.__log('copia: ' + e.message); }
  if (!m) { m = createMatch(cfg); startMatch(m); m.ev.length = 0; }
  G.relaying = null; G.net = h; G.role = 'host'; G.career = null; G.flash = null; G.rl = { ...G.rl, n }; G.relay = G.rl;
  Object.assign(h.h, hostBase(), {
    onOpen: null, onError: null, onStatus: null, onTaken: null,
    onJoin: (key, prof) => {
      if (key === G.profile.key || !G.m || G.screen !== 'match' || !G.m.P.some((p) => p.ctl === key)) return { ok: false, why: 'Este partido ya empezó' };
      const p = newProfile(key, prof); G.lobby.players.set(key, { key, prof: p, online: true, ping: 0, fresh: true }); toast('👋 ' + p.name + ' volvió', -1);
      rejoinMatch(key); return { ok: true };
    },
  });
  G.lobby.players = new Map([[G.profile.key, { key: G.profile.key, prof: G.profile, online: true, ping: 0, host: true }]]);
  G.scorers = G.copy && Array.isArray(G.copy.sc) ? G.copy.sc.slice() : G.scorers;
  if (had) m.vuvu = had.vuvu;
  for (const p of m.P) if (p.ctl) { if (p.ctl === G.profile.key) p.human = true; else toBot(p); }
  G.m = m; G.me = m.P.findIndex((p) => p.ctl === G.profile.key); if (G.me >= 0) alignIn(m.P[G.me], readInput());
  G.pred = null; G.netBuf = []; G.endT = 0; G.rep = null; G.repGoal = null; setReplayCam(null); { const ov = $('repOv'); if (ov) ov.className = 'repov hide'; }
  IP.ok = false; acc = 0; simLast = performance.now(); G.stKey = '';
  if (m.elapsed > 0.3 && G.introT > 0) endIntro();
  G.hold = m.P.some((p) => p.ctl && p.ctl !== G.profile.key) ? 5 : 1.5; // respiro para que entren los demás
  showBanner('🔁 SIGUE EL PARTIDO', 'Ahora manda la PC de ' + G.profile.name); window.__log('relevo ' + n);
}
// DUEÑO DEL CLUB: volvió después de caerse; ¿sus amigos siguieron jugando?
async function seekRelay(code) {
  const F = G.relaying = {}; G.role = 'guest'; G.m = null; G.rl = null; G.screen = 'lobby';
  const ok = () => G.relaying === F;
  screen('lobby', `<div class="panel"><h2>Buscando tu partido…</h2><div class="muted">Se cortó un partido con tus amigos. Estoy viendo si lo siguieron sin ti para meterte otra vez.</div><div class="row"><button class="alt" id="skGo">Ir a la sala</button></div></div>`);
  const quit = () => { if (!ok()) return; G.relaying = null; const lv = jget(LIVE_KEY); if (lv) { lv.fr = false; jset(LIVE_KEY, lv); } hostCareer(true, false, lv ? lv.code : null); };
  $('skGo').onclick = quit;
  const t0 = performance.now();
  while (ok() && performance.now() - t0 < 14000) {
    for (let n = 1; n <= RELAY_MAX && ok(); n++) { const t = await tryRoom(relayRoom(code, n), 5000); if (t) { if (ok()) enterRelay(t, code); else t.g.close(); return; } }
    await nap(700);
  }
  quit();
}
// ANFITRIÓN que se quedó sin nadie de golpe (se le fue el internet): si los demás ya siguieron, se une a ellos
async function yieldFlow() {
  if (G.yielding || G.relay || G.role !== 'host' || G.screen !== 'match' || G.hostDone || !G.m || G.m.ph === PH.END || !G.net || G.net.count() || !G.rl) return;
  const lv = jget(LIVE_KEY); if (!lv || !lv.fr || lv.seed !== (G.cfg.seed >>> 0)) return;
  G.yielding = true; const cfg = G.cfg, code = G.rl.code;
  try {
    for (let n = 1; n <= RELAY_MAX; n++) {
      const t = await tryRoom(relayRoom(code, n), 5000); if (!t) continue;
      if (G.cfg === cfg && G.role === 'host' && G.screen === 'match' && !G.net.count() && !G.hostDone && G.m.ph !== PH.END) { enterRelay(t, code); showBanner('🔁 VOLVISTE', 'Tus amigos siguieron el partido'); } else t.g.close();
      return;
    }
  } finally { G.yielding = false; }
}
setInterval(yieldFlow, 6000);
// FINAL de un partido de relevo: todos guardan el resultado; el dueño del club lo anota en su carrera
function relayOver(m) {
  const pack = { code: G.rl.code, no: G.rl.no, seed: G.cfg.seed >>> 0, fl: !!G.rl.fl, ...matchPack(m) };
  G.net && G.net.broadcast({ t: 'rres', pack }); relayDone(pack);
  setTimeout(() => { if (G.relay && G.screen === 'match') G.net && G.net.broadcast({ t: 'rend' }); setTimeout(relayExit, 500); }, 4000);
}
function relayDone(raw) {
  const pack = cleanPack(raw); G.hostDone = true; G.exitTo = pack ? pack.code : null; if (!pack) return;
  if (packMatches(jget(LIVE_KEY), pack)) { G.owned = applyPack(pack); toast('✅ Resultado anotado en la carrera', 0); }
  else { G.owned = null; jset(PEND_KEY, pack); toast('💾 Resultado guardado: se anota cuando vuelva el dueño del club', -1); }
}
function relayExit() {
  if (G.screen !== 'match' || !G.exitTo) return;
  const code = G.exitTo, own = G.owned; G.exitTo = null; G.owned = null; G.relay = null; $('hud').classList.add('hide');
  if (own) { hostCareer(true, false, code); tellPack(own); } else joinRoom(code);
}
// anota el resultado (una sola vez: el partido en juego se borra al anotarlo)
function applyPack(pack) {
  const lv = jget(LIVE_KEY); if (!packMatches(lv, pack)) return null;
  if (pack.fl) {
    const F = sanitizeFlash(jget(FLASH_KEY)); if (!F || F.played !== pack.no) { jset(LIVE_KEY, null); return null; }
    const o = flashRecord(F, pack.res.gf, pack.res.ga, pack.res.pens); jset(FLASH_KEY, F); G.flash = F; jset(LIVE_KEY, null);
    return { flash: o && o.champion ? '🏆 ¡CAMPEONES DEL TORNEO RÁPIDO!' : flashTxt(o, [pack.res.gf, pack.res.ga]) };
  }
  const st1 = storeFor(store, pack.code); if (!G.career) G.clubStore = st1 && st1 !== store ? st1 : null;
  const c = G.career || loadCareer(cstore()).career; if (!c || c.club.code !== pack.code || c.matchNo !== pack.no) { jset(LIVE_KEY, null); return null; }
  return { news: recordPack(c, pack).news };
}
function tellPack(o) {
  if (!o) return;
  if (o.flash) { G.net && G.net.broadcast({ t: 'flashres', s: o.flash }); showFlashRes(o.flash); } else { G.net && G.net.broadcast({ t: 'news', news: o.news }); showNews(o.news, true); }
}
// un amigo trae el resultado de un partido que terminó sin el dueño
function takePack(key, raw) {
  const pack = cleanPack(raw); if (!pack || G.relay || !G.career) return;
  if (G.screen !== 'lobby') { if (G.cfg && (G.cfg.seed >>> 0) === pack.seed) return; }
  else { const o = applyPack(pack); if (o) { sendLobby(); renderLobby(); tellPack(o); } }
  G.net.send(key, { t: 'presok', seed: pack.seed });
}
addEventListener('pagehide', () => { const n = G.net; if (!n) return; try { if (G.role === 'host') n.broadcast({ t: 'bye' }); else n.send({ t: 'bye' }); } catch { /* */ } });

/* ----- señal de cada uno ----- */
const SIG = ['🟢', '🟡', '🔴', '💤', '🤖'];
let sigAcc = 0, stAcc = 0;
function sigHost() { // el anfitrión mide a todos y reparte la lista
  const l = [], m = G.m;
  for (const pl of G.lobby.players.values()) {
    if (!m.P.some((p) => p.ctl === pl.key)) continue;
    if (pl.host) { l.push([pl.key, G.away ? 3 : 0, 0, 1]); continue; }
    if (!pl.online) { l.push([pl.key, 4, 0, 0]); continue; }
    l.push([pl.key, pl.away ? 3 : sigLevel(pl.ping, G.net.gap(pl.key)), pl.ping | 0, 0]);
  }
  const gs = l.filter((x) => !x[3] && x[1] < 3); if (gs.length > 1 && gs.every((x) => x[1] === 2)) { const h = l.find((x) => x[3]); if (h && h[1] === 0) h[1] = 2; } // todos mal a la vez: el problema es la PC del anfitrión
  G.net.broadcast({ t: 'sig', l }); sigShow(l);
}
function sigShow(l) {
  const m = G.m; if (!m) return; G.sig = l; const now = performance.now(); G.sigT = G.sigT || {};
  for (const p of m.P) p.sig = 0;
  for (const [k, lv] of l) {
    const p = m.P.find((q) => q.ctl === k); if (!p) continue; p.sig = lv;
    const was = (G.sigL = G.sigL || {})[k] | 0; G.sigL[k] = lv;
    if (lv === 2 && was !== 2 && now - (G.sigT[k] || -1e9) > 25000) { G.sigT[k] = now; toast(k === G.profile.key ? '📶 Tu señal está mala: acércate al wifi o corta descargas' : '📶 ' + p.name + ' tiene mala señal', -1); }
  }
  const e = $('hPing'); if (!e) return;
  e.innerHTML = l.map(([k, lv, rtt, h]) => { const p = m.P.find((q) => q.ctl === k); return p ? `<div>${SIG[lv] || ''} ${esc(p.name)}${h ? ' 👑' : ''}<small>${lv === 3 ? 'en otra pestaña' : lv === 4 ? 'desconectado' : h ? '' : (rtt | 0) + ' ms'}</small></div>` : ''; }).join('');
}

/* ================= INVITADO ================= */
function showJoin() {
  screen('join', `<div class="panel"><h2>Unirme a la sala</h2><p class="muted">Pídele el código del club al amigo que abrió la sala (ej. CLUB-AB12). Se guarda para la próxima.</p>
    <div class="row"><input id="jCode" placeholder="CLUB-XXXX" value="${esc(store.getItem('crackfc.lastcode') || '')}" style="flex:1;text-transform:uppercase;font-size:22px"><button id="jGo">Entrar</button></div>
    <div class="err-txt" id="jErr"></div><div class="row"><button class="alt" id="jBack">Volver</button></div></div>`);
  $('jBack').onclick = showMenu;
  const go = () => {
    let code = $('jCode').value.trim().toUpperCase(); if (!code) { $('jErr').textContent = 'Escribe el código de la sala (ej. CLUB-AB12).'; $('jCode').focus(); return; }
    if (!code.startsWith('CLUB-') && code.length === 4) code = 'CLUB-' + code;
    store.setItem('crackfc.lastcode', code); joinRoom(code);
  };
  $('jGo').onclick = go; $('jCode').onkeydown = (e) => { if (e.key === 'Enter') go(); };
  $('jCode').focus();
}
function joinRoom(code) {
  leaveNet(); G.role = 'guest'; G.guestLobby = null; G.relay = null; G.rl = null; G.lobby.status = 'Conectando con ' + code + '…';
  G.net = new Guest(code, G.profile.key, myNet(), guestHandlers(code));
  showLobby();
}
function guestHandlers(code) {
  return {
    onOpen: () => { G.lobby.status = '🟢 Conectado'; const pd = jget(PEND_KEY); if (pd && pd.code === code) G.net.send({ t: 'pres', pack: pd }); if (G.screen === 'lobby') renderLobby(); },
    onLost: relayFlow,
    patience: () => (G.screen === 'match' && !G.loading && !G.hostDone && G.lastSnap > 0 ? 4500 : 12000),
    onStatus: (s) => { G.lobby.status = '🟡 ' + s; if (G.screen === 'lobby') renderLobby(); else if (G.screen === 'match') toast('📶 Reconectando…', -1); },
    onError: (s) => { G.lobby.status = '🔴 ' + s; alert(s); showMenu(); },
    onMsg: (d) => { try { guestMsg(d); } catch (e) { window.__log('msg del anfitrión falló: ' + e.message); } },
  };
}
function guestMsg(d) {
  if (['cup', 'news', 'cine', 'flashres', 'dec', 'tolobby'].includes(d.t)) G.hostDone = true; // el anfitrión ya anotó el resultado: no hace falta relevo
  if (d.t === 'lobby') {
    G.guestLobby = d; if (G.dvSeen && (d.dv | 0) !== G.dvSeen) { closeDV(); G.dvSeen = 0; }
    if (G.screen === 'match' && !G.news) { G.m = null; showLobby(); } // el anfitrión ya está en la sala (p. ej. se reinició)
    else if (G.screen === 'lobby') renderLobby();
  }
  else if (d.t === 'start' && d.rejoin && G.m && G.screen === 'match' && G.cfg && G.cfg.seed === d.cfg.seed) { G.rl = d.rl || null; G.pred = newPred(); G.hostDone = false; reSlot(d.cfg); if (G.loading) G.loading.go = true; else toast('✅ Conectado otra vez', -1); } // mismo partido: seguir sin volver a cargar
  else if (d.t === 'club') { const cc = G.net && G.net.code; try { if (keepClub(store, d.c, cc) === 'vieja') G.net.send({ t: 'clubv', v: careerVer(localClub(store, cc)) }); } catch (e) { window.__log('copia del club: ' + e.message); } }
  else if (d.t === 'clubget') { const c = localClub(store, G.net && G.net.code); if (c) G.net.send({ t: 'clubdata', c }); }
  else if (d.t === 'posno') { toast(String(d.s || '').slice(0, 60), -1); }
  else if (d.t === 'st') { G.copy = d; }
  else if (d.t === 'sig') { if (Array.isArray(d.l)) { const l = d.l.slice(0, 5).map((x) => [String(x[0]), x[1] | 0, x[2] | 0, x[3] ? 1 : 0]); sigShow(l); } }
  else if (d.t === 'rres') { relayDone(d.pack); }
  else if (d.t === 'rend') { relayExit(); }
  else if (d.t === 'presok') { const pd = jget(PEND_KEY); if (pd && pd.seed === d.seed) jset(PEND_KEY, null); }
  else if (d.t === 'start') { G.rl = d.rl || null; G.copy = null; G.relay = null; G.relaying = null; G.cfg = d.cfg; G.lateJoin = !!d.rejoin; beginMatch(d.cfg); }
  else if (d.t === 'go') { if (G.loading) G.loading.go = true; }
  else if (d.t === 's') {
    if (!G.m || (d.sd != null && G.cfg && d.sd !== (G.cfg.seed >>> 0) % 65536)) return; // foto de otro partido
    if (d.old) { for (const e of d.ev) handleEvent(e); return; }
    const now = performance.now(); G.lastSnap = now;
    const ev = applySnapshot(G.m, d);
    const me = G.m.P.findIndex((p) => p.ctl === G.profile.key);
    if (me !== G.me || !G.pred) G.pred = newPred();
    G.me = me;
    if (G.suM !== G.m) { G.su = newSuave(); G.suM = G.m; } G.pred.vb = G.su.b; suaveFoto(G.su, G.m, now, G.net ? G.net.base : 0, G.predOn !== false ? me : -1, d.late || 0);
    if (me >= 0 && G.predOn !== false) { predServer(G.pred, G.m.P[me], G.m.ball, d.late || 0); predApply(G.pred, G.m, me); }
    for (const e of ev) handleEvent(e);
  }
  else if (d.t === 'cup') { if (G.m && d.cup && typeof d.cup === 'object') playCup({ stage: String(d.cup.stage || ''), reward: String(d.cup.reward || ''), club: String(d.cup.club || '') }, null); }
  else if (d.t === 'news') { if (G.cupDone) G.cupDone(); showNews(d.news, false); }
  else if (d.t === 'flashres') { showFlashRes(String(d.s || '').slice(0, 120)); }
  else if (d.t === 'tolobby') { closeNews(); closeDecision(); closeDV(); showLobby(); }
  else if (d.t === 'dec') { showDecision(d, false); }
  else if (d.t === 'dv') { G.dvSeen = d.id; openDV(d); const id = d.id; setTimeout(() => { if (G.role === 'guest' && G.dvSeen === id) { closeDV(); G.dvSeen = 0; } }, ((+d.secs || 15) + 7) * 1000); } // si el anfitrión desaparece, la tarjeta no se queda pegada
  else if (d.t === 'dvs') { if (d.id === G.dvSeen) votesDV(d.v); }
  else if (d.t === 'dvr') { if (d.id === G.dvSeen) { resultDV(d); setTimeout(() => { if (G.dvSeen === d.id) closeDV(); }, 2300); } }
  else if (d.t === 'repskip') { if (G.rep) { G.rep.dur = 0; const ov = $('repOv'); G.rep = null; setReplayCam(null); if (ov) ov.className = 'repov hide'; } }
  else if (d.t === 'cineskip') { if (cineKind() === 'carrito' && G.cineEnd) G.cineEnd(); }
  else if (d.t === 'cine') { if (CINE_NET.includes(d.kind)) { if (G.cupDone) G.cupDone(); closeDecision(); playCine(d.kind, { kit: d.kit, looks: d.looks, cup: !!d.cup, design: d.design | 0, lvl: d.lvl | 0, lost: !!d.lost, name: String(d.name || '').slice(0, 24), num: d.num | 0, caption: d.caption ? String(d.caption).slice(0, 90) : '', photoTitle: typeof d.photoTitle === 'string' ? d.photoTitle.slice(0, 80) : null }, null); } }
  else if (d.t === 'vres') { toast(String(d.s || '').slice(0, 60), d.ok ? 0 : -1); }
  else if (d.t === 'decd') { decisionResult(d); }
}

/* ================= PARTIDO RÁPIDO (solo vs bots) ================= */
// el estadio de tu carrera, para jugar partidos rápidos ahí
function miSede() { for (const s of [store, soloStore]) { const c = loadCareer(s).career; if (c && c.sede) return { type: sedeTipo(c, venueFor(STAGES[c.stage].venue, STAGES[c.stage].legend, 0)), look: c.sede, kit: { name: c.club.name, short: c.club.short, colors: c.club.colors, pattern: c.club.pattern, badge: c.club.badge || undefined } }; } return null; }
function showQuick() {
  screen('quick', `<div class="panel"><h2>Partido rápido</h2>
    <h3>Dificultad del rival</h3>${chips('lv', [[2, 'Barrio'], [4, 'Serie B'], [6, 'Serie A'], [8, 'Libertadores'], [10, 'Leyenda']], 6)}
    <h3>Duración</h3>${chips('half', [[60, '2 min'], [90, '3 min'], [150, '5 min']], 90)}
    <h3>Cancha</h3>${chips('venue', [['rnd', 'Al azar'], ...(miSede() ? [['mio', '🏟️ Mi estadio']] : []), ...VENUE_KEYS.map((k) => [k, VENUES[k].label])], 'rnd')}
    <div class="row" style="margin-top:12px"><button id="qGo">JUGAR</button><button class="alt" id="qBack">Volver</button></div></div>`);
  const q = { lv: 6, half: 90, venue: 'rnd' }; bindChips(ui, (k, v) => { q[k] = k === 'venue' ? v : +v; });
  $('qBack').onclick = showMenu;
  $('qGo').onclick = () => startQuick(q);
}
// ===== RETOS: entrenamiento con medallas, desafío del día y partido leyenda =====
const MEDAL = ['—', '🥉', '🥈', '🥇'];
function showRetos() {
  const R = loadRetos(store), key = dayKey(), D = dailyOf(key, VENUE_KEYS), done = R.day.last === key, open = legendOpen(R, [store, soloStore].reduce((a, st) => { const c = loadCareer(st).career; return a + (c ? c.trophies.length : 0); }, 0)), n = medals(R);
  screen('retos', `<div class="panel retos"><h2>Retos</h2>
    <div class="rtop"><div class="rcard big ${done ? 'ok' : ''}"><small>DESAFÍO DEL DÍA</small><b>${esc(D.text)}</b><span class="muted">${esc(VENUES[D.venue].label)}${D.night ? ' · Noche' : ''}${D.weather !== 'clear' ? ' · ' + WEATHER_LBL[D.weather] : ''} · ${done ? '✅ Cumplido, vuelve mañana' : 'Es el mismo para todos hoy'}</span><div class="row"><button id="rDay">${done ? 'Jugar otra vez' : 'JUGAR'}</button><span class="muted">🔥 Racha: <b>${dailyStreak(R, key)}</b> · Cumplidos: <b>${R.day.total}</b></span></div></div>
    <div class="rcard big ${open ? '' : 'lock'}"><small>PARTIDO LEYENDA</small><b>Leyendas del Barrio</b><span class="muted">${open ? 'Las viejas glorias volvieron con todo. ¿Se atreven?' : '🔒 Se abre con 6 medallas o un título de carrera'}</span><div class="row"><button id="rLeg" ${open ? '' : 'disabled'}>RETAR</button><span class="muted">Ganados: <b>${R.leg.won}</b> de ${R.leg.played}</span></div></div></div>
    <h3>Entrenamiento <span class="muted">· ${n} de ${Object.keys(DRILLS).length * 3} medallas</span></h3>
    <div class="rgrid">${Object.entries(DRILLS).map(([k, d]) => { const b = R.best[k], md = medalOf(k, b); return `<button class="rcard rd" data-dr="${k}"><i>${d.ico}</i><b>${d.name}</b><span>${esTactil() ? d.help.replace('las flechas', 'la palanca') : d.help}</span><em>${MEDAL[md]} Récord: ${b} ${d.unit}</em><em class="mt">🥉 ${d.medal[0]} · 🥈 ${d.medal[1]} · 🥇 ${d.medal[2]}</em></button>`; }).join('')}</div>
    <div class="row"><button class="alt" id="rBack">Volver</button></div></div>`);
  $('rBack').onclick = showMenu; $('rDay').onclick = () => startReto('day'); $('rLeg').onclick = () => startReto('leg');
  for (const b of document.querySelectorAll('[data-dr]')) b.onclick = () => startDrill(b.dataset.dr);
}
function myKit() { const c = loadCareer(store).career || loadCareer(soloStore).career; return c ? { name: c.club.name, short: c.club.short, colors: c.club.colors, pattern: c.club.pattern, badge: c.club.badge || undefined } : { name: 'CRACK FC', short: 'CRK', colors: ['#e11d48', '#ffffff'] }; }
function startReto(kind) {
  const D = dailyOf(dayKey(), VENUE_KEYS), day = kind === 'day', R = loadRetos(store); if (!day) { R.leg.played++; saveRetos(store, R); }
  startQuick(day ? { mode: 'day', key: D.key, g: D.g, lv: D.lv, half: D.half, venue: D.venue, weather: D.weather, night: D.night, sc0: D.sc0, team: D.team, text: D.text } : { mode: 'leg', lv: 10, half: 120, venue: 'mundial', night: false, text: 'PARTIDO LEYENDA' });
}
function startDrill(kind) {
  const d = DRILLS[kind]; if (!d) return; G.role = 'solo'; G.quick = { mode: 'drill', kind }; const pr = G.profile, gk = d.role === 0, lv = kind === 'atajar' ? 6 : 5.5;
  const mk = (s, t) => ({ name: BOTN[(s * 3 + t * 5) % BOTN.length], stats: botStats(lv), lv, num: [1, 4, 8, 6, 9][s] }), ours = [0, 1, 2, 3, 4].map((s) => (s === (gk ? 0 : 4) ? { name: pr.name, human: true, ctl: pr.key, stats: playerStats({ ...pr, lvl: 5 }), look: pr.look, num: pr.num, lv: 5 } : mk(s, 0)));
  G.cfg = { drill: kind, teams: [{ ...myKit(), lv: 5, players: ours }, { name: 'SUPLENTES', short: 'SUP', colors: ['#64748b', '#e2e8f0'], pattern: 'liso', lv, players: [0, 1, 2, 3, 4].map((s) => mk(s, 1)) }], half: 60, knockout: false, seed: Date.now() >>> 0, round: d.name, stage: 'Entrenamiento', venue: { type: 'barrio', home: 0 }, weather: 'clear', night: false, reto: d.ico + ' ' + d.help };
  beginMatch(G.cfg);
}
// ¿cumplió? devuelve el texto para la pantalla final
function retoOver(m) {
  const q = G.quick || {}, R = loadRetos(store), res = m.result;
  if (q.mode === 'drill') { const s = m.drill ? m.drill.score : 0, md = medalOf(q.kind, s), d = DRILLS[q.kind], rec = s > R.best[q.kind]; if (rec) { R.best[q.kind] = s; saveRetos(store, R); } if (md) sfx('ok'); const nx = d.medal.find((x) => x > s); return `<div class="rend"><div class="rm">${MEDAL[md]}</div><b>${s} ${d.unit}</b><span>${rec ? '¡Nuevo récord!' : 'Tu récord: ' + R.best[q.kind]}${nx ? ' · Siguiente medalla: ' + nx : ''}</span></div>`; }
  const me = res.recs.find((r) => r.ctl === G.profile.key) || { g: 0, a: 0, tk: 0 }, x = { gf: res.sc[0], ga: res.sc[1], win: res.winner === 0, me };
  if (q.mode === 'day') { const ok = dailyCheck(q.g, x); let nw = false; if (ok) { nw = dailyDone(R, q.key); saveRetos(store, R); sfx('ok'); confetti && confetti(); } return `<div class="rend"><b>${ok ? '✅ ¡DESAFÍO CUMPLIDO!' : '❌ No se cumplió'}</b><span>${esc(q.text)}${ok ? ' · 🔥 Racha: ' + dailyStreak(R, q.key) : ''}</span></div>`; }
  if (q.mode === 'leg') { if (x.win) { R.leg.won++; saveRetos(store, R); } return `<div class="rend"><b>${x.win ? '👑 ¡LES GANARON A LAS LEYENDAS!' : 'Las leyendas siguen siendo leyendas'}</b></div>`; }
  return '';
}
function startQuick(q) {
  G.role = 'solo'; G.quick = q;
  const r = makeRng(Date.now() >>> 0);
  const slots = assignSlots([{ key: G.profile.key, prof: G.profile }]);
  const pr = G.profile;
  const ours = slots.map((k, s) => k ? { name: pr.name, human: true, ctl: pr.key, stats: playerStats({ ...pr, lvl: 5 }), look: pr.look, num: pr.num, lv: 5 } : { name: BOTN[Math.floor(r() * BOTN.length)], stats: botStats(Math.max(3, q.lv - 1)), lv: Math.max(3, q.lv - 1), num: [1, 4, 8, 6, 9][s] });
  const theirs = [0, 1, 2, 3, 4].map((s) => ({ name: SUR[Math.floor(r() * SUR.length)], stats: botStats(q.lv), lv: q.lv, num: [1, 2, 5, 8, 10][s] }));
  G.cfg = { teams: [{ name: 'CRACK FC', short: 'CRK', colors: ['#e11d48', '#ffffff'], lv: 5, players: ours }, { name: 'BOTS FC', short: 'BOT', colors: ['#2563eb', '#ffffff'], lv: q.lv, players: theirs }], half: q.half, halfBreak: 12, knockout: false, seed: (Date.now() >>> 0), round: 'Amistoso', stage: 'Partido rápido' };
  G.cfg.venue = { type: VENUES[q.venue] ? q.venue : VENUE_KEYS[(G.cfg.seed >>> 2) % VENUE_KEYS.length], home: 0 };
  G.cfg.weather = pickWeather(G.cfg.seed, G.cfg.venue.type); G.cfg.night = pickNight(G.cfg.seed, G.cfg.venue.type);
  if (q.venue === 'mio') { const e = miSede(); if (e) { G.cfg.venue = { type: e.type, home: 0, look: e.look }; Object.assign(G.cfg.teams[0], e.kit); G.cfg.weather = climaDe(e.look, pickWeather(G.cfg.seed, e.type)); G.cfg.night = nocheDe(e.look, e.type, pickNight(G.cfg.seed, e.type)); } }
  if (q.mode) {
    const T = G.cfg.teams; Object.assign(T[0], myKit()); G.cfg.reto = q.mode === 'day' ? '🎯 ' + q.text : '👑 PARTIDO LEYENDA'; G.cfg.stage = q.mode === 'day' ? 'Desafío del día' : 'Partido leyenda'; G.cfg.round = q.mode === 'day' ? q.text : 'Contra las viejas glorias'; if (q.sc0) G.cfg.sc0 = q.sc0; if (q.weather) G.cfg.weather = q.weather; if (q.night != null) G.cfg.night = q.night;
    if (q.mode === 'day') { const rv = ALL_TEAMS[q.team % ALL_TEAMS.length], sq = squadOf(rv) || []; Object.assign(T[1], { name: rv.name, short: rv.short, colors: rv.colors, style: rv.style }); T[1].players.forEach((p, s) => { if (sq[s]) p.name = sq[s]; }); }
    else { const pl = T[1].players; T[1] = { ...LEGENDS, lv: 10, style: 'presión alta', players: pl.map((p, s) => ({ ...p, ...LEGENDS.players[s], star: s === 4, look: { ...LEGENDS.players[s].look, boots: '#d4a017', acc: 0 } })) }; }
  }
  beginMatch(G.cfg);
}

/* ================= PARTIDO ================= */
function beginMatch(cfg) {
  closeNews(); if (G.cupDone) { G.cupT = 0; G.cupDone = null; stopCup(); $('hud').classList.remove('cupmode'); const ce = $('cupCine'); if (ce) ce.remove(); }
  closeDecision(); stopVuvu(); const ga = $('gala'); if (ga) ga.remove();
  G.m = createMatch(cfg); startMatch(G.m);
  G.scorers = []; G.netBuf = []; G.endT = 0; G.hostDone = false; G.hold = 0; G.stKey = ''; G.sig = null; G.sigL = {}; G.exitTo = null; G.paused = false; G.lastInp = '';
  G.me = G.m.P.findIndex((p) => p.ctl === G.profile.key);
  if (G.me >= 0) { const inp = readInput(); const p = G.m.P[G.me]; p.prev.shN = p.in.shN = inp.shN; p.prev.paN = p.in.paN = inp.paN; p.prev.drN = p.in.drN = inp.drN; p.prev.ruN = p.in.ruN = inp.ruN | 0; }
  closePause(); voiceReset(); G.screen = 'match'; ui.innerHTML = ''; updateMusic(); G.introT = INTRO_SEC; G.preCine = false; const oi = $('intro'); if (oi) oi.remove();
  loadMatch(cfg);
}
// ===== PANTALLA DE CARGA DEL PARTIDO: nadie ve la cancha hasta que está lista en todas las PCs =====
const TIPS = ['Toca el tiro para uno raso; mientras más lo mantengas, más fuerte y más arriba va.', 'Mantén el pase desde la banda para mandar un centro.', 'Tu stamina manda: corre solo cuando haga falta.', 'De espaldas al arco y con el balón alto: tiro es chilena.', 'La barrida quita más, pero si llegas tarde es falta.', 'Con C cambias de cámara en pleno partido.', 'En el medio tiempo puedes comprar encebollado y recuperar aire.', 'Con ' + keysOf('ask') + ' le pides a un compañero que pique al espacio.', 'Un pase corto a tiempo rompe más defensas que diez regates.', 'Si vas ganando, la hinchada canta más fuerte.'];
function loadUI(cfg) {
  let e = $('mload'); if (e) e.remove(); e = document.createElement('div'); e.id = 'mload'; e.className = 'ld mload'; const [a, b] = cfg.teams, v = VENUES[(cfg.venue || {}).type];
  e.innerHTML = `<div class="ls">${esc(cfg.stage || 'Amistoso')}${cfg.round ? ' · ' + esc(cfg.round) : ''}</div><div class="mlv"><div>${crest(a.name, a.colors, 1, a.badge)}<b>${esc(a.name)}</b></div><i>VS</i><div>${crest(b.name, b.colors, 1, b.badge)}<b>${esc(b.name)}</b></div></div><div class="mlp">${esc((cfg.venue && cfg.venue.look && (sanitizeSede(cfg.venue.look) || {}).nom) || (v ? v.name || v.label : ''))}</div><div class="lm"><span id="mTxt">Preparando…</span><b id="mPct">0%</b></div><div class="lb"><i id="mBar"></i></div><div class="lk">${esc(TIPS[Math.floor(Math.random() * TIPS.length)])}</div>`;
  document.body.appendChild(e);
}
function loadP(p, t) { const b = $('mBar'); if (!b) return; b.style.width = (p * 100) + '%'; $('mPct').textContent = Math.round(p * 100) + '%'; if (t) $('mTxt').textContent = t; }
function loadEnd() { G.loading = null; const e = $('mload'); if (e) { e.id = ''; e.classList.add('out'); setTimeout(() => e.remove(), 400); } }
async function loadMatch(cfg) {
  const Ld = G.loading = { rdy: new Set(), go: false, late: G.role === 'guest' && !!G.lateJoin }, ok = () => G.loading === Ld, nap = (ms) => new Promise((r) => setTimeout(r, ms)); G.lateJoin = false;
  const until = async (f, ms) => { const t0 = performance.now(); while (ok() && !f() && performance.now() - t0 < ms) await nap(40); };
  loadUI(cfg); const t0 = performance.now(); loadP(0.06, 'Vistiendo a los jugadores…'); await nap(60); if (!ok()) return;
  try {
    setupTeams(G.m, cfg.teams); loadP(0.3, 'Abriendo el estadio…'); await nap(30); if (!ok()) return;
    openVenue(cfg); loadP(0.6, 'Encendiendo las luces…'); await nap(30); if (!ok()) return;
    await warmMatch(G.m); if (!ok()) return; loadP(0.88, 'Afinando a la hinchada…');
  } catch (e) { window.__log('carga: ' + e.message); }
  await until(audioReady, 2500); if (!ok()) return;
  if (G.role === 'host' && G.net && G.net.count()) {
    const miss = () => [...G.net.conns.keys()].filter((k) => !Ld.rdy.has(k)); loadP(0.94, 'Esperando a tus amigos…'); await until(() => !miss().length, 15000); if (!ok()) return; G.net.broadcast({ t: 'go' });
  } else if (G.role === 'guest') { G.net && G.net.send({ t: 'rdy' }); if (!Ld.late) { loadP(0.94, 'Esperando a los demás…'); await until(() => Ld.go || (G.m && G.m.elapsed > 0.3), 17000); if (!ok()) return; } }
  await nap(Math.max(0, 700 - (performance.now() - t0))); if (!ok()) return;
  loadP(1, '¡Listo!'); acc = 0; simLast = performance.now();
  $('hud').classList.remove('hide'); buildHud(cfg); startIntro(cfg); loadEnd();
}
function openVenue(cfg) {
  { const v = cfg.venue || {}, h = v.home === 1 ? 1 : 0; const wx = ['rain', 'fog'].includes(cfg.weather) ? cfg.weather : 'clear'; G.venueTitle = setVenue({ type: v.type, look: sanitizeSede(v.look), home: cfg.teams[h], away: cfg.teams[1 - h], seed: cfg.seed, weather: wx, night: !!cfg.night, lleno: Number.isFinite(v.lleno) ? v.lleno : undefined }); if (cfg.night) G.venueTitle += ' · 🌙 De noche'; if (WEATHER_LBL[wx]) G.venueTitle += ' · ' + WEATHER_LBL[wx]; rainSound(wx === 'rain'); }
}
// PRESENTACIÓN: la cámara recorre el estadio y sale la tarjeta del partido. El anfitrión no arranca el reloj
// hasta que termina, así que en línea todos la ven a la vez.
let INTRO_SEC = 4.2;
function startIntro(cfg) {
  sceneReset(); INTRO_SEC = cfg.flash || cfg.reto ? 5.6 : cfg.knockout || cfg.tunnel || cfg.pre ? 13.1 : cfg.promo ? 10 : 9.1; // salida, himno, tu jugador y el corro; los partidos grandes traen himno completo y saludo de capitanes
  const vL = cfg.venue && cfg.venue.look, casa = cfg.teams[cfg.venue && cfg.venue.home === 1 ? 1 : 0], grande = !!(cfg.knockout || cfg.tunnel), fk = vL && vL.salida && vL.salida !== 'no' ? vL.salida : grande ? 'papel' : '', fiesta = { k: fk, cols: [(vL && vL.p1) || casa.colors[0], (vL && vL.p2) || casa.colors[1] || '#ffffff'], luces: grande && !!cfg.night };
  G.fiesta = fk;
  const LOCK = cfg.tunnel ? 5.8 : 0, P0 = cfg.pre || null, pre = cfg.tunnel ? LOCK + (P0 ? P0.dur : 5) + 4.6 : P0 ? P0.dur : 0;
  G.introT = pre + INTRO_SEC; G.kc0 = -1;
  let pre3d = false;
  if (pre) {
    try {
      const looks = (t) => (t.players || []).map((p) => lookP(p));
      const toIntro = () => { G.preCine = false; setIntro(INTRO_SEC, fiesta); const ie = $('intro'); if (ie) ie.classList.remove('pre'); };
      const fotoFinal = () => { const pt = document.querySelector('#intro .pretxt'); if (pt) pt.textContent = '📸 FOTO OFICIAL ANTES DE LA ' + String(cfg.round || 'FINAL').toUpperCase(); const ttl = '📸 Foto antes de la ' + (cfg.round || 'final') + ' · ' + (cfg.stage || ''); ['3', '2', '1', '📸'].forEach((n, i) => setTimeout(() => { const p2 = document.querySelector('#intro .pretxt'); if (p2 && cineKind() === 'photo') p2.textContent = n === '📸' ? '📸 ¡CLIC!' : '📸 FOTO OFICIAL · ' + n; }, 400 + i * 900)); if (!cineStart({ kind: 'photo', dur: 4.6, kit: cfg.teams[0], looks: looks(cfg.teams[0]), onSnap: (url) => { try { if (!albumHas(ttl, 'equipo')) albumAdd(ttl, 'equipo', url); } catch { /* */ } tone(1800, 600, 0.08, 'square', 0.05); }, onEnd: toIntro })) toIntro(); };
      const goTunnel = () => { const pt = document.querySelector('#intro .pretxt'); if (pt) pt.textContent = '🔥 SALEN LOS EQUIPOS · ' + String(cfg.round || 'FINAL').toUpperCase() + ' 🔥'; crowd(0.55, 5); if (!cineStart(tun)) toIntro(); };
      const tun = { kind: P0 ? P0.kind : 'tunnel', dur: P0 ? P0.dur : 5, lvl: cfg.lvl, title: cfg.stage, design: cupDesign(cfg.stage), round: cfg.round, kit: cfg.teams[0], teams: cfg.teams.map((t) => ({ name: t.name, colors: t.colors, pattern: t.pattern, badge: t.badge, looks: looks(t) })), onEnd: cfg.tunnel ? fotoFinal : toIntro };
      pre3d = cfg.tunnel ? cineStart({ kind: 'locker', dur: LOCK, kit: cfg.teams[0], looks: looks(cfg.teams[0]), onEnd: goTunnel }) : cineStart(tun);
    } catch { pre3d = false; }
  }
  setIntro(pre3d ? 0.01 + pre + INTRO_SEC : INTRO_SEC, pre3d ? null : fiesta); if (!pre3d) G.introT = INTRO_SEC;
  // mientras dura el bus/túnel/foto, la cuenta de la presentación espera (en PCs lentas la animación tarda más)
  G.preCine = !!pre3d; if (pre3d) { G.introT = INTRO_SEC + 0.3; const id = (G.preId = (G.preId | 0) + 1); setTimeout(() => { if (G.preId === id) G.preCine = false; }, (pre + 10) * 1000); }
  const [a, b] = cfg.teams;
  const el = document.createElement('div'); el.id = 'intro'; el.className = 'intro' + (pre3d ? ' pre' : '');
  el.innerHTML = `<div class="ibar"><span>${esc(cfg.stage || 'Amistoso')}</span><span>${esc(cfg.round || '')}</span></div>
    <div class="icard"><div class="iteam" style="--c:${esc(a.colors[0])}"><div class="ibadge">${esc((a.short || a.name.slice(0, 3)).toUpperCase())}</div><div class="iname">${esc(a.name)}</div></div>
    <div class="ivs">VS</div>
    <div class="iteam" style="--c:${esc(b.colors[0])}"><div class="ibadge">${esc((b.short || b.name.slice(0, 3)).toUpperCase())}</div><div class="iname">${esc(b.name)}</div></div></div>
    <div class="ivenue">🏟️ ${esc(G.venueTitle || '')}${cfg.leg === 1 ? ' · <b>PARTIDO DE IDA</b>' : cfg.ida ? ` · <b>VUELTA · en la ida: ${cfg.ida[0] | 0}-${cfg.ida[1] | 0}</b>` : cfg.knockout ? ' · <b>ELIMINATORIA</b>' : ''}</div>
    ${cfg.career && STYLE_TIP[b.style] ? `<div class="iestilo"><b>${esc(STYLE_LBL[b.style])}</b> ${esc(STYLE_TIP[b.style])}</div>` : ''}
    ${cfg.derby ? '<div class="irev">⚔️ EL CLÁSICO: HOY NO SE PIERDE ⚔️</div>' : ''}
    ${cfg.reto ? `<div class="irev">${esc(cfg.reto)}</div>` : ''}
    ${cfg.revenge && !cfg.derby ? `<div class="irev">🔥 REVANCHA · nos deben ${cfg.revenge} 🔥</div>` : ''}
    ${G.role !== 'guest' ? '<div class="iskip">' + (esTactil() ? 'Toca la pantalla' : esc(keysOf('shoot'))) + ' para saltar</div>' : ''}
    ${cfg.promo && PROMO[cfg.promo] ? `<div class="ipromo"><b>⬆️ ${esc(String(cfg.stage).toUpperCase())}</b>${esc(PROMO[cfg.promo])}</div>` : ''}
    ${pre3d && P0 && !cfg.tunnel ? `<div class="pretxt">${esc(String(P0.txt).replace('%', String(a.name).toUpperCase()))}</div>` : ''}
    ${pre3d && cfg.tunnel ? `<div class="pretxt">🗣️ LA CHARLA EN EL VESTUARIO</div>` : ''}`;
  const old = $('intro'); if (old) old.remove();
  document.body.appendChild(el);
  crowd(cfg.tunnel ? 0.55 : 0.35, cfg.tunnel ? 6 : 3); tone(220, 330, 0.5, 'triangle', 0.05);
  say('previa', 4); if (P0 && /camioneta|bus/.test(P0.kind)) setTimeout(() => { tone(330, 330, 0.25, 'square', 0.06); setTimeout(() => tone(262, 262, 0.35, 'square', 0.06), 280); }, 900);
}
// el invitado no recibe el tiempo jugado: sabe que el anfitrión ya empezó porque corre la cuenta del saque o ya rueda la pelota
function hostStarted(m) {
  if (!m) return false;
  if (m.ph !== PH.KICK) return true;
  if (!(G.kc0 >= 0)) { G.kc0 = m.kc; return false; }
  return m.kc < G.kc0 - 0.1;
}
function endIntro() {
  if (!(G.introT > 0) && !$('intro')) return;
  G.introT = 0; G.preCine = false; setIntro(0.01); if (cineActive()) cineStop();
  const el = $('intro'); if (el) { el.classList.add('out'); setTimeout(() => el.remove(), 450); }
  if (G.screen === 'match') {
    crowd(0.15, 2); whistle(true); toast('⚽ ¡A JUGAR!', -1);
    const cfg = G.cfg || {};
    if (canNum()) numHint('Grítale al DT cuando quieras', GRITOS.map((g) => g.name), 9000);
    if (cfg.derby) { crowd(0.6, 8); setTimeout(() => { showBanner('⚔️ EL CLÁSICO', 'Ganarlo paga más'); chant(); }, 700); }
    if (cfg.chant && !cfg.derby) setTimeout(() => { showBanner('🎶 ¡' + String(cfg.chant).toUpperCase() + '!', 'La hinchada canta por la racha'); chant(); }, 600);
    if (G.m && G.m.vuvu) startVuvu();
  }
}
// la ayuda de controles siempre muestra las teclas que cada uno configuró
const CONTROLS = () => [
  ['ATACANDO', [
    [keysOf('shoot'), 'Tiro'],
    [keysOf('pass'), 'Pase (mantén = largo)'],
    [keysOf('run'), 'Correr'],
    [keysOf('drib'), 'Regate'],
    [keysOf('ask'), 'Pedir que un compañero pique'],
    [keysOf('shoot'), 'Balón alto: cabezazo / chilena (de espaldas)'],
    [keysOf('pass'), 'Desde la banda (mantén): centro'],
  ]],
  ['DEFENDIENDO', [
    [keysOf('pass'), 'Barrida'],
    [keysOf('shoot'), 'Despeje / quitarla al pie'],
    [keysOf('run'), 'Presión / hombro a hombro'],
  ]],
  ['DE ARQUERO', [
    [keysOf('shoot'), 'Lanzarte: con flecha eliges el lado, sin flecha lo lee solo'],
    [keysOf('shoot'), 'Rival encima: te tiras a sus pies'],
    [keysOf('run'), 'Sin flechas: sales a achicar el arco'],
    [keysOf('pass'), 'Con el balón: saque (mantén = largo)'],
  ]],
  ['GENERAL', [
    [[keysOf('left'), keysOf('up'), keysOf('down'), keysOf('right')].join(' '), 'Moverse'],
    [keysOf('cam'), 'Cambiar cámara'],
    [keysOf('food'), 'Encebollado (medio tiempo)'],
    esTactil() ? ['II', 'Pausa'] : ['Esc', 'Pausa · M = menú'],
  ]],
];
const CONTROLS_HTML = () => CONTROLS().map(([t, rows]) => `<div class="ctlsec"><div class="ctlh">${t}</div>${rows.map(([k, a]) => `<div class="ctlrow"><span class="ctlk">${String(k).split(' / ').map((x) => '<kbd>' + esc(x) + '</kbd>').join(' / ')}</span><span class="ctla">${a}</span></div>`).join('')}</div>`).join('');
// ===== CONFIGURAR TECLAS (por PC, no toca la carrera) =====
function showKeys() {
  const back = G.pauseKeys ? () => { G.pauseKeys = false; drawPause(); } : G.keysBack || showMenu, put = (h) => { if (G.pauseKeys && $('pauseM')) $('pauseM').innerHTML = h; else screen('keys', h); };
  const row = ([a, l]) => { const b = getBinds()[a] || []; return `<div class="krow"><span class="kl">${l}</span><button class="kbtn" data-a="${a}" data-s="0">${b[0] ? esc(keyLabel(b[0])) : '—'}</button><button class="kbtn alt2" data-a="${a}" data-s="1">${b[1] ? esc(keyLabel(b[1])) : '+ otra'}</button>${b[1] ? `<button class="kx" data-a="${a}" title="Quitar la segunda">✕</button>` : ''}</div>`; };
  put(`<div class="panel"><h2>Configurar teclas</h2><p class="muted">Toca un botón y presiona la tecla que quieras. Se guarda solo en esta PC (no cambia la carrera). Esc, Enter y M están reservadas.</p>
    <div class="klist">${ACTIONS.map(row).join('')}</div><div class="err-txt" id="kMsg"></div>
    <div class="row"><button id="kOk">✅ Listo</button><button class="alt" id="kReset">↩️ Teclas de fábrica</button></div></div>`);
  const msg = (t) => { const e = $('kMsg'); if (e) e.textContent = t; };
  document.querySelectorAll('.kbtn').forEach((btn) => btn.onclick = (ev) => {
    ev.stopPropagation(); btn.textContent = '…presiona una tecla'; btn.classList.add('wait');
    captureNextKey((code) => {
      if (code === 'Escape') { showKeys(); return; }
      if (isReserved(code)) { showKeys(); msg('Esa tecla está reservada.'); return; }
      const stolen = bindKey(btn.dataset.a, code, +btn.dataset.s);
      showKeys();
      if (stolen) { const l = (ACTIONS.find(([a]) => a === stolen) || [])[1]; const left = (getBinds()[stolen] || []).length; msg(`"${keyLabel(code)}" se la quité a ${l}.` + (left ? '' : ' ¡Ponle otra tecla a esa acción!')); }
    });
  });
  document.querySelectorAll('.kx').forEach((b) => b.onclick = () => { clearSlot(b.dataset.a, 1); showKeys(); });
  $('kReset').onclick = () => { cancelCapture(); resetBinds(); showKeys(); msg('Teclas de fábrica restauradas.'); };
  $('kOk').onclick = () => {
    const miss = ACTIONS.filter(([a]) => !(getBinds()[a] || []).length);
    if (miss.length) { msg('Falta tecla para: ' + miss.map(([, l]) => l).join(', ')); return; }
    cancelCapture(); if (!G.pauseKeys) G.keysBack = null; back();
  };
}
function controlsToggle(btnId, boxId) {
  const btn = $(btnId), box = $(boxId); if (!btn || !box) return;
  btn.onclick = (e) => { e.stopPropagation(); box.classList.toggle('hide'); btn.blur(); };
  box.onclick = () => box.classList.add('hide'); // tocar el panel lo cierra
}
// MINIMAPA transparente (tecla M lo oculta)
G.mini = (() => { try { return localStorage.getItem('crackfc.minimap') !== '0'; } catch { return true; } })();
function drawMini(m) {
  const cv = $('hMini'); if (!cv) return;
  const on = G.mini && !m.drill && !penalVista(); cv.style.display = on ? '' : 'none'; if (!on) return;
  const c = cv.getContext('2d'), W = cv.width, H = cv.height, pad = 8, sx = (W - pad * 2) / (2 * L), sz = (H - pad * 2) / (2 * WD);
  const X = (x) => pad + (x + L) * sx, Z = (z) => pad + (z + WD) * sz;
  c.clearRect(0, 0, W, H);
  c.fillStyle = 'rgba(10,40,20,.38)'; c.fillRect(pad, pad, W - pad * 2, H - pad * 2);
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2; c.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
  c.beginPath(); c.moveTo(X(0), Z(-WD)); c.lineTo(X(0), Z(WD)); c.stroke();
  c.beginPath(); c.arc(X(0), Z(0), 5 * sx, 0, 7); c.stroke();
  for (const s of [-1, 1]) { c.strokeRect(s < 0 ? X(-L) : X(L - 6.5), Z(-8), 6.5 * sx, 16 * sz); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(s < 0 ? X(-L) - 3 : X(L), Z(-3.4), 3, 6.8 * sz); }
  const cols = G.miniCols || ['#e11d48', '#2563eb'];
  m.P.forEach((p, i) => {
    if (i === G.me) return;
    c.beginPath(); c.arc(X(p.x), Z(p.z), p.role === 'POR' ? 3.6 : 4.2, 0, 7); c.fillStyle = cols[p.t] || '#fff'; c.fill();
    c.lineWidth = 1.2; c.strokeStyle = p.human ? '#7dd3fc' : 'rgba(0,0,0,.6)'; c.stroke();
  });
  const me = m.P[G.me];
  if (me) { c.beginPath(); c.arc(X(me.x), Z(me.z), 6, 0, 7); c.fillStyle = cols[me.t] || '#fff'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = '#ffd62e'; c.stroke(); }
  const b = m.ball; c.beginPath(); c.arc(X(b.x), Z(b.z), 2.6 + Math.min(2.5, (b.y || 0) * 0.8), 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1; c.strokeStyle = '#000'; c.stroke();
}
// CELEBRACIÓN con un clic: al meter gol salen los festejos para elegir
// ===== REPETICIÓN DEL GOL: se graban los últimos segundos en cada PC y después del festejo se ven en cámara lenta =====
const REP_BACK = 4.6, REP_AFTER = 0.7, REP_SPEED = 0.6;
function replayRecord(m, t) {
  if (!m || G.screen !== 'match' || G.rep) return;
  if (G.rbM !== m) { G.rbM = m; G.rb = []; G.repGoal = null; }
  if (m.ph !== PH.PLAY && m.ph !== PH.GOAL) return;
  if (G.repGoal && t > G.repGoal.at + REP_AFTER + 0.1) return; // la jugada queda guardada hasta que le toque su repetición
  const rb = G.rb; if (rb.length && t - rb[rb.length - 1].t < 1 / 30) return;
  const b = m.ball;
  rb.push({ t, P: m.P.map((p) => [p.x, p.z, p.y || 0, p.f, p.anim | 0, p.vx, p.vz, p.chgT || 0, p.chg | 0]), b: [b.x, b.y, b.z, b.owner, b.vx || 0, b.vz || 0, b.vy || 0, (b.tiro ?? !!b.shot) ? 1 : 0] });
  while (rb.length && t - rb[0].t > 8) rb.shift();
}
function queueReplay() {
  const m = G.m; if (!m || G.screen !== 'match' || G.rep || G.repOff) return;
  const t = performance.now() / 1000;
  G.repGoal = { at: t, gx: (m.ball.x >= 0 ? 1 : -1) * L, side: m.ball.z >= 0 ? 1 : -1 };
}
function startReplay() {
  const g = G.repGoal; G.repGoal = null;
  if (!g || !G.rb || G.rb.length < 20 || cineActive()) return;
  const from = Math.max(G.rb[0].t, g.at - REP_BACK), to = g.at + REP_AFTER;
  G.rep = { t0: performance.now() / 1000, from, to, speed: REP_SPEED, dur: (to - from) / REP_SPEED, i: 0 };
  setReplayCam({ gx: g.gx, side: g.side });
  let ov = $('repOv'); if (!ov) { ov = document.createElement('div'); ov.id = 'repOv'; document.body.appendChild(ov); }
  ov.className = 'repov'; ov.innerHTML = '<div class="rbar top"></div><div class="rbar bot"></div><div class="rtag"><i></i> REPETICIÓN</div>' + (G.role !== 'guest' ? '<div class="rskip">' + (esTactil() ? 'Toca para saltar' : 'Espacio / Enter: saltar') + '</div>' : '');
  tone(900, 300, 0.25, 'sine', 0.06);
}
function endReplay() {
  if (!G.rep) return;
  G.rep = null; setReplayCam(null);
  const ov = $('repOv'); if (ov) ov.className = 'repov hide';
  if (G.role === 'host' && G.net) G.net.broadcast({ t: 'repskip' });
}
function replayFrame(m, t) {
  const R = G.rep, rb = G.rb;
  if (!m || G.screen !== 'match' || !rb || !rb.length) { endReplay(); return null; }
  const rt = R.from + (t - R.t0) * R.speed;
  if (rt >= R.to) { endReplay(); return null; }
  setReplayK(clamp((rt - R.from) / Math.max(0.1, R.to - R.from), 0, 1));
  while (R.i < rb.length - 2 && rb[R.i + 1].t <= rt) R.i++;
  const a = rb[R.i], c = rb[Math.min(rb.length - 1, R.i + 1)], k = c.t > a.t ? clamp((rt - a.t) / (c.t - a.t), 0, 1) : 0;
  const L2 = (x, y) => x + (y - x) * k;
  const P = m.P.map((p, i) => { const s = a.P[i], e = c.P[i]; if (!s || !e) return p; let df = e[3] - s[3]; df = Math.atan2(Math.sin(df), Math.cos(df)); return { ...p, x: L2(s[0], e[0]), z: L2(s[1], e[1]), y: L2(s[2], e[2]), f: s[3] + df * k, anim: k < 0.5 ? s[4] : e[4], vx: s[5], vz: s[6], chgT: s[7], chg: s[8] | 0, call: 0, outT: 0 }; });
  const bb = a.b, be = c.b;
  return { ...m, ph: PH.PLAY, P, ball: { ...m.ball, x: L2(bb[0], be[0]), y: L2(bb[1], be[1]), z: L2(bb[2], be[2]), owner: k < 0.5 ? bb[3] : be[3], vx: bb[4], vz: bb[5], vy: bb[6] || 0, tiro: !!bb[7], hold: false, shot: null }, fk: null, pkView: -1, dog: null, gf: null, fight: null, slowT: 0 };
}

// teclas 1, 2 y 3 en el partido: el DT, el capitán y el festejo en combo
const NUMS = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 };
function numKey(code, act) {
  const n = NUMS[code]; if (n === undefined || act || G.screen !== 'match' || !G.m || G.loading || G.paused || G.introT > 0 || document.getElementById('dvx')) return false;
  if (G.role === 'guest') { if (G.net) G.net.send({ t: 'num', n }); } else dtPress(G.m, G.me, n); return true;
}
function numHint(title, opts, ms) {
  const el = $('hNum'); if (!el) return; el.innerHTML = '<b>' + esc(title) + '</b>' + opts.map((o, i) => '<span data-n="' + (i + 1) + '"><i>' + (i + 1) + '</i>' + esc(o) + '</span>').join(''); el.classList.remove('hide');
  clearTimeout(G.numTO); G.numTO = setTimeout(() => { const x = $('hNum'); if (x) x.classList.add('hide'); }, ms);
}
const canNum = () => G.m && !G.m.drill && G.m.P[G.me] && G.m.P[G.me].t === 0;
function showCelebPick() {
  const box = $('celPick'); if (!box) return;
  box.innerHTML = '<div class="ct">Elige tu festejo</div>' + CELEBS.map(([i, n]) => `<button data-c="${i}" tabindex="-1">${esc(n)}</button>`).join('');
  box.classList.remove('hide'); clearTimeout(G.celTO);
  box.querySelectorAll('button').forEach((bt) => { bt.onclick = (ev) => { ev.stopPropagation(); const c = bt.dataset.c | 0; if (G.role === 'guest') G.net && G.net.send({ t: 'cel', c }); else { const p = G.m && G.m.P[G.me]; if (p) p.celeb = c; } box.classList.add('hide'); bt.blur(); }; });
  G.celTO = setTimeout(() => box.classList.add('hide'), 3000);
}
function buildHud(cfg) {
  const [a, b] = cfg.teams; G.miniCols = [a.colors[0], b.colors[0]];
  $('hud').innerHTML = `<div class="score"><div class="tm" style="background:${esc(a.colors[0])}">${esc(a.short || a.name)}</div><div class="sc" id="hSc">0 - 0</div><div class="tm" style="background:${esc(b.colors[0])}">${esc(b.short || b.name)}</div><div class="clk" id="hClk">2:00</div></div>
    <div class="ping" id="hPing"></div><div class="count" id="hCount"></div><div class="endbox" id="hEnd"></div>
    <div class="bars"><div class="lbl" id="hMe"></div><div class="lbl">STAMINA <span class="slidecd" id="hSlide">BARRIDA</span></div><div class="bar"><i id="hSta"></i></div><div class="lbl">FUERZA <span class="slidecd" id="hPowL"></span></div><div class="bar pow"><i id="hPow"></i></div></div>
    <canvas id="hMini" class="minimap" width="264" height="166"></canvas><div id="celPick" class="celpick hide"></div><div id="hNum" class="hnum hide"></div>
    <div class="keys"><button class="ctlbtn" id="hCtlBtn" tabindex="-1">Controles</button><div class="ctlbox hide" id="hCtl">${CONTROLS_HTML()}</div></div>`;
  controlsToggle('hCtlBtn', 'hCtl'); momReset();
}
let hudLast = '';
function updateHud() {
  const m = G.m; if (!m) return;
  const t = Math.max(0, Math.ceil(m.golden ? m.goldenT : m.time));
  const so = m.pens && m.ph !== PH.END ? m.pens : null, dots = (t) => so.seq.filter((s) => s.t === t).slice(-6).map((s) => (s.ok ? '⚽' : '❌')).join('') || '·';
  const clk = so ? `🎯 PENALES ${so.sc[0]}-${so.sc[1]} · ${dots(0)} | ${dots(1)}` : m.golden ? `⏱️ PRÓRROGA ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : `${m.half}T · ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  const sc = `${m.sc[0]} - ${m.sc[1]}`;
  const me = G.me >= 0 ? m.P[G.me] : null;
  const outs = m.P.filter((p) => p.outT > 0 && p.outT < 1e4).map((p) => `🟥 ${esc(p.name)} vuelve en ${Math.ceil(p.outT)} s`).join('<br>');
  const key = outs + clk + sc + (me ? Math.round(me.stam * 50) + ':' + Math.round((me.chg ? me.chgT : 0) * 30) + ':' + Math.ceil(me.cd.slide * 10) : '') + m.ph + G.ping + (G.paused ? 'P' : '');
  if (m.drill) { const v = drillView(m), k2 = key + v.i + ':' + v.score + v.res.length; if (k2 === hudLast) return; hudLast = k2; $('hSc').textContent = v.score; $('hClk').textContent = v.kind === 'eslalon' || v.kind === 'mano' ? '⏱️ ' + Math.ceil(m.time) : v.i + ' de ' + v.n; const el = document.querySelector('#hud .tm:nth-of-type(3)') || document.querySelectorAll('#hud .tm')[1]; if (el) el.textContent = v.n > 1 ? v.res.map((x) => (x ? '●' : '○')).join('') + '·'.repeat(v.n - v.res.length) : v.unit.toUpperCase(); }
  else { if (key === hudLast) return; hudLast = key;
  $('hClk').textContent = clk; $('hSc').textContent = sc; }
  if (me) {
    $('hMe').textContent = `${me.name} · ${me.role}`;
    $('hSta').style.width = (me.stam * 100) + '%'; $('hSta').style.background = me.stam < 0.22 ? '#ff5a5a' : '#2dd36f';
    // fuerza: tiro (Espacio) o pase largo (S mantenido)
    const pc = me.chg === 1 ? me.chgT : me.chg === 2 ? clamp((me.chgT - 0.22) / 0.6, 0, 1) : 0;
    $('hPow').style.width = (pc * 100) + '%';
    $('hPow').style.background = me.chg ? strengthColor(pc) : '';
    $('hPowL').textContent = me.chg === 1 ? 'TIRO ' + strengthLabel(pc) : me.chg === 2 ? (me.chgT > 0.22 ? 'PASE LARGO ' + strengthLabel(pc) : 'PASE CORTO') : '';
    const ok = me.cd.slide <= 0; const s = $('hSlide'); s.classList.toggle('ok', ok);
    s.textContent = ok ? 'BARRIDA ✓' : 'BARRIDA ' + (me.cd.slide / TUNE.pace).toFixed(1) + ' s';
  }
  { let el = $('hOut'); if (!el) { el = document.createElement('div'); el.id = 'hOut'; el.className = 'hout'; document.body.appendChild(el); } el.innerHTML = G.screen === 'match' ? outs : ''; el.style.display = outs && G.screen === 'match' ? '' : 'none'; }
  $('hCount').textContent = m.ph === PH.KICK && m.kc > 0 && !(G.introT > 0) ? Math.ceil(m.kc) : '';
  if (G.role === 'solo' || G.soloCareer) $('hPing').textContent = G.paused ? '⏸ PAUSA' + (G.soloCareer ? ' (el partido no se guarda)' : '') : '';
  document.body.classList.toggle('fin', m.ph === PH.END && !G.rep);
  if (m.ph === PH.END && m.result) {
    const w = m.result.winner;
    const R = m.result, mv = R.recs && R.mvp != null ? R.recs[R.mvp] : null;
    const mvpHTML = mv ? `<div class="mvp"><div class="mvp-l">⭐ MEJOR JUGADOR</div><div class="mvp-n" style="--c:${esc((G.cfg.teams[mv.t] || {}).colors?.[0] || '#facc15')}">${esc(mv.name)}</div><div class="mvp-s"><span>⚽ ${mv.g | 0} ${(mv.g | 0) === 1 ? 'gol' : 'goles'}</span><span>🅰️ ${mv.a | 0} asist.</span><span>🧤 ${mv.sv | 0} ${(mv.sv | 0) === 1 ? 'atajada' : 'atajadas'}</span><span>🛡️ ${mv.tk | 0} ${(mv.tk | 0) === 1 ? 'quite' : 'quites'}</span></div></div>` : '';
    if (G.endKey !== m.tick) { G.endKey = m.tick; $('hEnd').innerHTML = m.drill ? '' : (w < 0 ? 'EMPATE' : `${G.cfg.ida ? '✅ PASA' : '🏆 GANA'} ${esc(G.cfg.teams[w].name)}`) + (G.cfg.ida ? `<div style="font-size:24px">Global ${m.sc[0] + (G.cfg.ida[0] | 0)}-${m.sc[1] + (G.cfg.ida[1] | 0)}</div>` : '') + (m.pens ? `<div style="font-size:24px">Penales ${m.pens.sc[0]}-${m.pens.sc[1]}</div>` : '') + mvpHTML; }
  } else if (m.ph === PH.HALF && !G.paused) {
    // MEDIO TIEMPO o PAUSA: la tabla con los números de todos, en vivo
    const T = G.cfg && G.cfg.teams; G.endKey = 0;
    const R2 = { us: T ? T[0].name : '', them: T ? T[1].name : '', c0: T && T[0].colors, c1: T && T[1].colors, sc: m.sc, mvp: -1, recs: m.P.map((p) => ({ name: p.name, t: p.t, h: p.human ? 1 : 0, k: p.ctl || null, ...(p.rec || {}) })) };
    const html = `<div class="htab"><div class="htt">${m.ph === PH.HALF ? '⏸️ MEDIO TIEMPO' : '⏸️ PAUSA'}</div>${endStats(R2)}</div>`;
    if (G.statHTML !== html) { G.statHTML = html; $('hEnd').innerHTML = html; }
  } else { if (G.endKey) { G.endKey = 0; } if (G.statHTML) { G.statHTML = ''; } if ($('hEnd').innerHTML) $('hEnd').innerHTML = ''; }
  if (m.ph !== PH.END) { const d = (m.sc[0] | 0) - (m.sc[1] | 0); let q = d > 0 ? 1.7 : d < 0 ? 0.65 : 1;
    // la gente se tensa cuando la jugada llega cerca de un arco, y más todavía en los minutos finales con el partido apretado
    if (m.ph === PH.PLAY && !m.drill) { const near = clamp((Math.abs(m.ball.x) - 11) / 14, 0, 1), last = m.half >= 2 && m.time < 25 && Math.abs(d) <= 1 ? 0.35 : 0; G.tense = (G.tense || 0) + ((near * 0.9 + last) - (G.tense || 0)) * 0.05; q += Math.round(G.tense * 4) / 4; }
    crowdMood(q); }
}

// tabla con los números de los 10 jugadores (la ven todos, también los invitados)
function endStats(R) {
  try {
    if (!R || !Array.isArray(R.recs)) return '';
    const cc = [R.c0, R.c1], col = (t) => esc((Array.isArray(cc[t]) && cc[t][0]) || (t ? '#60a5fa' : '#facc15'));
    const rows = R.recs.map((r, i) => ({ ...r, i, human: r.h, me: r.k && r.k === G.profile.key })).sort((a, b) => (a.t - b.t) || ((b.g | 0) - (a.g | 0)) || ((b.a | 0) - (a.a | 0)));
    return `<div class="lastm"><b>${esc(R.us)}</b> <span class="lsc">${R.sc[0] | 0} - ${R.sc[1] | 0}</span> <b>${esc(R.them)}</b>${R.pens ? ` <span class="muted">(penales ${R.pens[0] | 0}-${R.pens[1] | 0})</span>` : ''}</div><table class="stt"><tr><th>Jugador</th><th>⚽</th><th>🅰️</th><th>🎯 Tiros</th><th>👟 Pases</th><th>🛡️ Quites</th><th>🧤</th></tr>${rows.map((r) => `<tr class="${r.me ? 'me' : ''}"><td><span class="dot" style="background:${col(r.t)}"></span>${r.human ? '' : '🤖 '}${esc(r.name)}${r.i === R.mvp ? ' ⭐' : ''}</td><td>${r.g | 0}</td><td>${r.a | 0}</td><td>${r.sh | 0}</td><td>${r.pc | 0}/${r.ps | 0}</td><td>${r.tk | 0}</td><td>${r.sv | 0}</td></tr>`).join('')}</table>`;
  } catch { return ''; }
}
function handleEvent(e) {
  try { voiceEvent(e, G.m, G.cfg); } catch (err) { window.__log('voz: ' + err.message); }
  switch (e.k) {
    case 'kick': { momKick(G.m); const pw = +e.pw || 0; if (!(pw > 0.55 ? sfx(Math.random() < 0.5 ? 'tiro1' : 'tiro2', 0.55 + pw * 0.6, vr()) : sfx(Math.random() < 0.5 ? 'pase1' : 'pase2', 0.45 + pw * 0.6, vr() * 1.08))) tone(130 + pw * 40, 40, 0.12, 'square', 0.12 + pw * 0.2); shake(pw * 0.25); break; }
    case 'poke': case 'shoulder': avisoQuite(e); break;
    case 'whiff': avisoQuite(e); tone(300, 200, 0.1, 'sine', 0.05); break;
    case 'header': if (!sfx('pase1', 0.7, 0.8)) tone(180, 90, 0.12, 'square', 0.12); crowd(0.12, 1.2); break;
    case 'jump': tone(220, 330, 0.08, 'sine', 0.04); break;
    case 'bump': avisoQuite(e); tone(120, 70, 0.12, 'sawtooth', 0.08); break;
    case 'bala': tone(900, 140, 0.9, 'sine', 0.12); crowd(0.3, 2); shake(0.3); break;
    case 'bounce': if (!sfx('bote', 0.15 + Math.min(1, +e.v || 0) * 0.35, vr())) tone(180, 90, 0.08, 'sine', 0.04 + (e.v || 0) * 0.1); break;
    case 'malla': soplo(2600, 0.28, 0.1 + 0.16 * (+e.v || 0)); break; // el balón estira la red
    case 'reflejo': G.refl = [e.i, performance.now()]; break;
    case 'post': vibra([40, 30, 40]); reactShooter(); if (!sfx('palo', 0.9, vr())) tone(900, 500, 0.25, 'triangle', 0.3); setTimeout(() => sfx('uy', 0.8, vr()), 150); crowd(0.2, 2); shake(0.4); toast('¡AL PALO!', -1); break;
    case 'save': { const R = G.refl; if (R && R[0] === e.i && performance.now() - R[1] < 1500 && e.i === G.me) { toast('⚡ ¡QUÉ REFLEJOS!', G.m.P[e.i].t); shake(0.15); } G.refl = null; if (e.i === G.me) vibra([30, 20, 50]); } reactShooter(); if (!sfx('quite', 0.7, 0.85)) tone(250, 60, 0.2, 'sawtooth', 0.14); sfx('uy', 0.6, vr()); crowd(0.13, 1.5); break;
    case 'msg': if (e.card) refEvent(e.card, e.i); toast(e.s, e.t); if (!/PARADÓN|ATAJADA/.test(e.s)) tone(500, 900, 0.12, 'triangle', 0.08); break;
    case 'reg': regHint(e.i, e.w, e.d, e.n); break;
    case 'fall': fallHint(e.i, e.h, e.v); if (!sfx('caida', 0.7, vr())) tone(200, 50, 0.35, 'sawtooth', 0.1); break;
    case 'slide': if (!sfx('barrida', 0.9, vr() * 0.8)) tone(500, 150, 0.3, 'sawtooth', 0.07); break;
    case 'steal': avisoQuite(e); if (Math.random() < 0.45) refEvent('siga'); if (!sfx('quite', 0.55, vr())) tone(700, 350, 0.1, 'square', 0.07); break;
    case 'foul': whistle(); refEvent('foul'); if (G.m && G.m.P[e.i]) bandaEvent('foul', G.m.P[e.i].t); if (G.role !== 'guest' && G.m && !(G.m.fk && G.m.fk.pen)) openCap(G.m, e.i); setTimeout(() => { if (Number.isInteger(e.i)) reactFig(e.i, 'reclamo'); }, 350); break;
    case 'penalty': vidaFlash(7); whistle(); break;
    case 'freekick': vidaFlash(3); if (e.i === G.me) setTimeout(() => toast('⚽ TIRO LIBRE: apunta con ' + (esTactil() ? 'la palanca' : 'las flechas') + ' · ' + keysOf('shoot') + ' patear · ' + keysOf('pass') + ' pasar', 0), 900); break;
    case 'call': reactFig(e.i, 'pide'); tone(900, 1200, 0.08, 'sine', 0.06); if (e.i === G.me) toast('🙋 ¡DÁMELA!', 0); else if (G.m && e.by === G.me) toast('🙋 ' + G.m.P[e.i].name + ' PIDE EL PASE (S)', 0); break;
    case 'ask': reactFig(e.i, 'senala'); tone(1000, 1500, 0.09, 'sine', 0.07); if (e.i === G.me) toast('🏃 ¡PICA, ' + String((G.m.P[e.q] || {}).name || '').toUpperCase() + '!', 0); break;
    case 'whistle': whistle(); break;
    case 'goal':
      if (G.m && G.m.drill) { crowd(0.2, 1.5); toast('⚽ ¡GOL!', e.team); if (!sfx('gol', 0.7)) tone(500, 800, 0.3, 'triangle', 0.14); break; }
      vibra(e.team === 0 ? [80, 50, 80, 50, 220] : 90); refEvent('goal'); if (e.team === 0 || e.team === 1) bandaEvent('goal', e.team); if (e.team === 0 && canNum()) numHint('Festejen juntos', ['Baile', 'Avioncito', 'De rodillas'], 4500);
      if (e.team === 0 || e.team === 1) reactTeam(1 - e.team, ['lamento', 'reclamo', 'rodillas', 'lamento']);
      queueReplay(); sceneGoal(Number.isInteger(e.scorer) ? e.scorer : -1, !!e.own);
      { const KD = { cabeza: '¡DE CABEZA! ', chilena: '🚲 ¡DE CHILENA! ', palomita: '¡DE PALOMITA! ', tijera: '✂️ ¡DE TIJERA! ', volea: '¡DE VOLEA! ', picadita: '¡PICADITA! ' }; toast(e.own ? '¡AUTOGOL!' : (KD[e.kd] || '') + '¡GOOOOL! ' + e.name, e.team); } crowd(0.3, 4); shake(1.2); confetti(e.team);
      if (!sfx('gol', 1.1)) [0, 0.15, 0.3, 0.5].forEach((d, i) => setTimeout(() => tone(400 + i * 120, 420 + i * 120, 0.3, 'triangle', 0.16), d * 1000));
      if (G.m && G.cfg && !G.m.drill) { const M = momGoal(e, G.m), p = G.m.P[e.scorer]; vidaFlash(4); if (M.hat) setTimeout(() => { if (G.screen !== 'match') return; vidaCaps(p ? p.x : 0, p ? p.z : 1, G.cfg.teams[e.team].colors[0]); crowd(0.5, 5); }, 1600); }
      if (!e.own && e.scorer >= 0 && e.scorer === G.me) showCelebPick();
      if (e.team === 0 && !e.own) G.scorers.push(e.name); else if (e.team === 0 && e.own) G.scorers.push('autogol rival');
      break;
    case 'gate': tone(700 + (e.n % 8) * 70, 1100 + (e.n % 8) * 70, 0.12, 'triangle', 0.14); toast('🌀 ' + e.n, 0); break;
    case 'end': if (G.m && G.m.drill) { whistle(); break; } whistle(true, 3); crowd(0.25, 3); break;
    case 'rep': if (G.repGoal && !G.rep) startReplay(); break; // el partido avisa cuando ya acabaron el VAR y los sucesos
    case 'gf': setTimeout(() => { if (G.m) takePhoto('💋 ¡La novia de ' + ((G.m.P[e.i] || {}).name || 'un crack') + ' entró a la cancha!', 'novia'); }, 2300); crowd(0.3, 3); break;
    case 'grandpa': setTimeout(() => { grandpaCam(2.4); toast('👴 ¡EL ABUELITO ENLOQUECIÓ EN LA TRIBUNA!', 0); }, 900); break;
    case 'fight': whistle(); crowd(0.45, 6); [1000, 1720, 2500, 3100].forEach((ms, i) => setTimeout(() => { if (!G.m || !G.m.fight) return; if (!sfx('caida', 0.6, vr())) tone(150, 60, 0.14, 'sawtooth', 0.12); shake(0.15); if (i < 2) sfx('uy', 0.7, vr()); }, ms)); setTimeout(() => { if (G.m && G.m.fight) whistle(); }, 4300); break;
    case 'rainstart': setRainNow(); rainSound(true); break;
    case 'dog': if (e.kind === 'dt') { crowd(0.35, 4); break; } if (e.kind === 'fan') { crowd(0.45, 4); for (let i = 0; i < 5; i++) setTimeout(() => tone(700 + i * 40, 900, 0.18, 'square', 0.04), i * 300); break; } if (e.kind === 'blackout') { crowd(0.3, 3); tone(120, 40, 0.6, 'sawtooth', 0.12); break; } if (e.kind === 'drone') { for (let i = 0; i < 6; i++) setTimeout(() => tone(180, 200, 0.4, 'sawtooth', 0.03), i * 380); crowd(0.2, 3); break; }
    setTimeout(() => { for (let i = 0; i < 4; i++) setTimeout(() => tone(620 + Math.random() * 80, 380, 0.12, 'square', 0.07), i * 260); }, 400); crowd(0.25, 5); break;
    case 'out': whistle(); refEvent('gk', e.t === 0 || e.t === 1 ? (G.m && G.m.ball.x > 0 ? 1 : 0) : 0); bandaEvent('out', G.m && G.m.ball.x > 0 ? 1 : 0); break;
    case 'plan': bandaEvent('plan', e.t | 0); break;
    case 'dtg': { const g = GRITOS[e.n | 0]; if (!g) break; bandaEvent('grito' + (e.n | 0), 0); toast('📋 ' + dtOf(G.cfg.teams[0].name).name + ': ' + g.say, 0); crowd(0.12, 1.5); break; }
    case 'cap': { const p = G.m && G.m.P[e.i]; if (!p) break; reactFig(e.i, 'reclamo'); if (e.i === G.me) numHint('Eres el capitán: habla con el árbitro', CAPI, 4000); break; }
    case 'capr': { const el = $('hNum'); if (el) el.classList.add('hide'); if ((e.n | 0) === 0) { reactFig(e.i, 'reclamo'); refEvent('siga'); bandaEvent('foul', 0); } break; }
    case 'combo': bandaEvent('combo', 0); showBanner('🕺 ¡FESTEJO EN COMBO!', 'Todo el equipo con el mismo paso, y el DT también'); confetti && confetti(); crowd(0.4, 3); break;
    case 'extra': showBanner('⏱️ PRÓRROGA', '2 minutos · si sigue empatado, penales'); whistle(true, 2); crowd(0.35, 3); break;
    case 'half': refEvent('half'); if (G.role === 'host') setTimeout(halfTalk, 1200); if (G.cfg && G.cfg.halfBreak > 9) setTimeout(() => { if (G.screen === 'match' && G.m && G.m.ph === PH.HALF && !cineActive()) { const T0 = G.cfg.teams[0]; playCine('carrito', { kit: T0, lvl: G.cfg.lvl | 0, looks: (T0.players || []).map((p) => lookP(p)) }, null); } }, 700);
      if (G.cfg && G.cfg.career) { G.foodBought = new Set(); setTimeout(() => G.m && G.m.ph === PH.HALF && toast('🍲 Encebollado para recuperar aire: ' + (esTactil() ? 'toca ' : 'tecla ') + keysOf('food') + ': 20 🪙 = +5% energía', 0), 7600); } break;
    case 'swap': swapDone(e); break;
    case 'dif': if (G.role === 'guest') setNivel(G.m, e.d | 0); toast('🎚️ Dificultad: ' + (DIFN[e.d | 0] || ''), -1); break;
    case 'tanda': showBanner('🎯 TANDA DE PENALES', 'Cinco por equipo · ' + keysOf('left') + ' ' + keysOf('right') + ' elige esquina · ' + keysOf('shoot') + ' patear'); crowd(0.12, 2); break;
    case 'pk': crowd(e.ok === (e.t === 0) ? 0.2 : 0.1, 2); if (e.ok) reactTeam(e.t, ['aplauso', 'senala']); else reactFig(e.i, 'lamento'); break;
    case 'pens': toast(`PENALES ${e.sc[0]}-${e.sc[1]}`, -1); break;
  }
}

// el final dura lo justo para ver el abrazo, a la figura del partido y a los que pierden
const endSec = (m) => (m.drill ? 0.6 : G.cfg && G.cfg.flash ? 6.4 : m.result && m.result.winner >= 0 ? 8.6 : 6.4);
// cada toma nueva de la previa y el duelo trae su sonido
function escenaSuena(s) {
  if (s.kind === 'duelo') { crowd(0.06, 2); for (let i = 0; i < 4; i++) setTimeout(() => { if (G.screen === 'match') { tone(62, 40, 0.13, 'sine', 0.3); setTimeout(() => tone(55, 38, 0.12, 'sine', 0.2), 150); } }, i * 480); return; }
  if (s.kind !== 'himno') return; const it = $('intro'); if (it) it.classList.add('visto'); if (/SALEN/.test(s.cap)) { crowd(0.5, 3.5); if (G.fiesta === 'fuegos') for (let i = 0; i < 6; i++) setTimeout(() => { if (G.introT > 0) { tone(150, 34, 0.5, 'sawtooth', 0.12); tone(1500, 500, 0.2, 'square', 0.02); } }, 300 + i * 420); else if (G.fiesta) tone(420, 120, 0.35, 'sawtooth', 0.05); } else if (/JUNTOS/.test(s.cap)) { crowd(0.45, 3); for (let i = 0; i < 3; i++) setTimeout(() => { if (G.introT > 0) sfx('palo', 0.18, 0.5); }, i * 420); } else if (/BATALLA|ARCO/.test(s.cap)) tone(98, 98, 0.9, 'triangle', 0.09);
}
// ayuda fija del penal, abajo: qué hacer si pateas, si atajas o si solo miras
function penalUi() {
  const m = G.m, on = G.screen === 'match' && !!m && !G.rep && penalVista() && !document.body.classList.contains('escena'); document.body.classList.toggle('penal', on);
  let s = ''; const pk = on && m.ph === 'play' ? penaltyTaker(m) : -1, k = pk >= 0 ? m.P[pk] : null, p = G.me >= 0 && m ? m.P[G.me] : null, fl = esTactil() ? 'Palanca a los lados' : keysOf('left') + ' ' + keysOf('right'), ti = keysOf('shoot');
  if (k) s = pk === G.me ? `🎯 <b>${esc(fl)}</b> esquina · mantén <b>${esc(ti)}</b> = más alto · suelta = patea` : p && p.role === 'POR' && p.t !== k.t ? `🧤 <b>${esc(fl)}</b> elige tu lado · <b>${esTactil() ? "ATAJAR" : esc(ti)}</b> = al centro` : `🎯 Patea <b>${esc(k.name)}</b>`;
  if (s === G.penS) return; G.penS = s; let e = $('penAy'); if (!e) { e = document.createElement('div'); e.id = 'penAy'; document.body.appendChild(e); } e.innerHTML = s; e.className = s ? '' : 'hide';
}
// barras de cine y título de las mini cinemáticas
function sceneUi() {
  penalUi();
  const s = G.screen === 'match' && !G.rep && !G.news ? sceneNow() : null, big = !!s && s.kind !== 'gol', key = big ? s.kind + s.cap : ''; document.body.classList.toggle('festejo', !!s && !big); if (key === G.scKey) return; G.scKey = key; if (s) escenaSuena(s);
  let ov = $('evOv'); if (!ov) { ov = document.createElement('div'); ov.id = 'evOv'; document.body.appendChild(ov); } document.body.classList.toggle('escena', big);
  if (!big) { ov.className = 'repov hide'; return; } ov.className = 'repov evov';
  ov.innerHTML = `<div class="rbar top"></div><div class="rbar bot"></div>${s.cap ? `<div class="evcap">${esc(s.cap)}</div>` : ''}${G.role !== 'guest' && s.kind !== 'tarjeta' && s.kind !== 'himno' && s.kind !== 'duelo' ? '<div class="rskip">' + (esTactil() ? 'Toca para saltar' : 'Espacio / Enter: saltar') + '</div>' : ''}`;
}
// resultado de un partido en limpio (sirve igual para la carrera de esta PC o para mandarlo a la del dueño)
function matchPack(m) {
  const R = m.result, mvp = R.recs[R.mvp], fx0 = G.cfg && G.cfg.teams;
  return {
    res: {
      gf: R.sc[0], ga: R.sc[1], pens: m.pens ? [m.pens.sc[0], m.pens.sc[1]] : null,
      recs: R.recs.filter((r) => r.ctl && r.t === 0), bots: R.recs.filter((r) => !r.ctl && !r.human && r.t === 0), mvpCtl: mvp && mvp.ctl, mvpName: mvp ? mvp.name : null, scorers: G.scorers.slice(), dog: !!R.dog, refErr: R.refErr | 0, wx: G.cfg ? G.cfg.weather : null, casa: !!(G.cfg && G.cfg.venue && G.cfg.venue.lleno), tipo: G.cfg && G.cfg.venue ? G.cfg.venue.type : null, night: !!(G.cfg && G.cfg.night),
    },
    last: { us: String((fx0 && fx0[0].name) || ''), them: String((fx0 && fx0[1].name) || ''), c0: (fx0 && fx0[0].colors) || null, c1: (fx0 && fx0[1].colors) || null, sc: [R.sc[0] | 0, R.sc[1] | 0], pens: m.pens ? [m.pens.sc[0], m.pens.sc[1]] : null, mvp: R.mvp | 0, recs: R.recs.map((r) => ({ name: String(r.name).slice(0, 20), t: r.t ? 1 : 0, h: r.human ? 1 : 0, k: r.ctl || null, g: r.g | 0, a: r.a | 0, sh: r.sh | 0, pc: r.pc | 0, ps: r.ps | 0, tk: r.tk | 0, sv: r.sv | 0 })) },
  };
}
// anota un resultado en la carrera y arma el periódico
function recordPack(c, pack) {
  const out = recordResult(c, pack.res); c.lastMatch = pack.last; saveCareer(cstore(), c); if (!G.soloCareer) jset(LIVE_KEY, null); if (G.career === c) shareClub();
  window.__log('resultado ' + pack.res.gf + '-' + pack.res.ga + ' => ' + out.kind);
  const news = out.news;
  try { news.galaLooks = Object.fromEntries(Object.values(c.players || {}).slice(0, 12).map((p) => [p.name, lookWithShop(p)])); } catch { /* */ }
  for (const [k, v] of Object.entries(out.xpGain || {})) if (v.up) news.sub += ` ¡${c.players[k].name} sube a nivel ${v.lvl}!`;
  return out;
}
function matchOver() {
  const m = G.m;
  if (G.role === 'solo') {
    hudLast = ''; updateHud(); // el cartel del final primero: los botones van encima
    const q = G.quick || {}, extra = q.mode ? retoOver(m) : '';
    $('hEnd').innerHTML = (q.mode === 'drill' ? '' : $('hEnd').innerHTML) + extra + `<div style="margin-top:20px;pointer-events:auto"><button id="qAgain">${q.mode ? 'OTRA VEZ' : 'REVANCHA'}</button> <button class="alt" id="qMenu">${q.mode ? 'RETOS' : 'MENÚ'}</button></div>`;
    $('qAgain').onclick = () => (q.mode === 'drill' ? startDrill(q.kind) : q.mode ? startReto(q.mode) : startQuick(q)); $('qMenu').onclick = q.mode ? showRetos : showMenu;
    return;
  }
  if (G.role !== 'host') return;
  if (G.relay) { relayOver(m); return; }
  G.hostDone = true;
  if (G.cfg && G.cfg.flash) { flashOver(m); return; }
  const R = m.result;
  let out;
  try { out = recordPack(G.career, matchPack(m)); } catch (e) { showErr('No se pudo registrar el resultado: ' + e.message, e.stack); return; }
  const news = out.news;
  if (out.trophy) {
    const cup = { stage: out.trophy.stage, reward: out.trophy.reward, club: G.career.club.name };
    G.net && G.net.broadcast({ t: 'cup', cup });
    playCup(cup, () => { if (G.screen !== 'match') return; hostCine('photo', { cup: true, design: cupDesign(cup.stage), photoTitle: '📸 Foto oficial de campeones · ' + cup.stage }, () => hostCine('lap', { design: cupDesign(cup.stage) }, () => hostCine('parade', { design: cupDesign(cup.stage) }, () => { if (G.screen !== 'match') return; G.net && G.net.broadcast({ t: 'news', news }); showNews(news, true); }))); });
    return;
  }
  let dec = null; const who = pickHuman(G.cfg ? G.cfg.seed : 1);
  try { dec = postMatchDecision(G.career, { gf: R.sc[0], ga: R.sc[1], rv: G.cfg && G.cfg.teams[1] ? G.cfg.teams[1].name : 'el rival', pens: m.pens ? [m.pens.sc[0], m.pens.sc[1]] : null }, (G.cfg ? G.cfg.seed : 1) ^ G.career.matchNo, who ? who.name : 'el capitán'); } catch { dec = null; }
  const send = (extra) => { if (extra) { news.extra = (news.extra || []).concat(extra).slice(0, 7); news.meters = { fame: G.career.fame, moral: G.career.moral, board: G.career.board }; } G.net && G.net.broadcast({ t: 'news', news }); showNews(news, true); };
  postCine(() => { if (dec && who) setTimeout(() => { if (G.screen === 'match') runDecision(dec, who.key, who.name, (txt) => send(txt ? dec.title + ' → ' + txt : null)); }, 600); else {
    let dv = null; try { dv = dtPost(G.career, R, (G.cfg ? G.cfg.seed : 1) ^ G.career.matchNo); } catch (e) { window.__log('dtPost: ' + e.message); }
    if (dv) runDV(dv, 20, false, (ch, txt) => { if (G.screen === 'match') send('📋 ' + ch.label.replace(/^\S+ /, '') + (txt ? ' · ' + txt : '')); }); else send(null);
  } });
}
// cartel grande en el centro (tiempo extra, etc.)
function showBanner(t1, t2) {
  try { const el = document.createElement('div'); el.className = 'cup-cine'; el.innerHTML = `<div class="cc-title" style="font-size:clamp(36px,6vw,70px)">${esc(t1)}</div><div class="cc-rw">${esc(t2)}</div>`; document.body.appendChild(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 500); }, 2600); } catch { /* */ }
}
// ENCEBOLLADO del medio tiempo: lo cobra el anfitrión de las monedas del club
function buyFood(key) {
  const m = G.m; if (G.role !== 'host' || !m || m.ph !== PH.HALF || !G.cfg.career || !G.career) return;
  G.foodBought = G.foodBought || new Set(); if (G.foodBought.has(key)) return;
  const p = m.P.find((q) => q.ctl === key); if (!p) return;
  if (G.career.money < 20) { m.ev.push({ k: 'msg', s: '🍲 No alcanzan las monedas para el encebollado', t: 0 }); return; }
  G.career.money -= 20; saveCareer(cstore(), G.career); G.foodBought.add(key);
  p.food = true; p.stam = 1;
  m.ev.push({ k: 'msg', s: '🍲 ' + p.name + ' se comió un encebollado: +5% energía', t: 0 });
}
// FOTO DE CAMPEONES: el cuadro de la copa + cartel con el club y los jugadores
function makeCupPhoto(cup) {
  const shot = snapshotJPG(); if (!shot) return;
  const img = new Image();
  img.onload = () => {
    try {
      const W = 1280, H = 720, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      const s = Math.max(W / img.width, H / img.height); x.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
      const g = x.createLinearGradient(0, H * 0.55, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.85)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.textAlign = 'center'; x.fillStyle = '#facc15'; x.font = 'italic 900 72px system-ui, sans-serif'; x.fillText('¡CAMPEONES!', W / 2, H - 150);
      x.fillStyle = '#fff'; x.font = '900 40px system-ui, sans-serif'; x.fillText((cup.club || '') + ' · ' + (cup.stage || ''), W / 2, H - 95);
      const names = ((G.cfg && G.cfg.teams[0].players) || []).filter((p) => p.human).map((p) => p.name).join(' · ');
      x.font = '600 26px system-ui, sans-serif'; x.fillText(names, W / 2, H - 52);
      x.font = '600 18px system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.7)'; x.fillText('CRACK FC · ' + new Date().toLocaleDateString('es-EC'), W / 2, H - 20);
      const cupUrl = c.toDataURL('image/jpeg', 0.9); try { albumAdd('🏆 Campeones · ' + (cup.stage || ''), 'copa', cupUrl); } catch { /* */ }
      G.cupPhoto = { url: cupUrl, name: 'campeones-' + String(cup.stage || 'copa').replace(/[^a-z0-9áéíóúñ]+/gi, '-').toLowerCase() + '.jpg' };
    } catch (e) { window.__log('foto falló: ' + e.message); }
  };
  img.src = shot;
}
const CUP_SEC = 7.5;
function playCup(cup, done) {
  voiceStop(); say('campeones', 5, { cut: 1, gap: 0 }); sayAfter('sube', 8);
  try {
    G.cupT = CUP_SEC; startCup(CUP_SEC, cupDesign(cup.stage)); G.cupPhoto = null; setTimeout(() => { if (G.cupT > 0) makeCupPhoto(cup); }, 5200);
    $('hud').classList.add('cupmode');
    const el = document.createElement('div'); el.id = 'cupCine'; el.className = 'cup-cine';
    el.innerHTML = `<div class="cc-top">${esc(cup.stage)} · ${esc(CUP_NAMES[cupDesign(cup.stage)])}</div><div class="cc-title">¡CAMPEONES!</div><div class="cc-club">${esc(cup.club || '')}</div><div class="cc-rw">${esc(cup.reward || '')}</div>`;
    const old = $('cupCine'); if (old) old.remove();
    document.body.appendChild(el);
    crowd(0.6, 6); if (!sfx('copa', 1.2)) whistle(true);
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, f, i === 3 ? 0.9 : 0.25, 'triangle', 0.09), 700 + i * 260));
    for (let i = 0; i < 6; i++) setTimeout(() => tone(140 + Math.random() * 60, 40, 0.35, 'sawtooth', 0.05), 1800 + i * 900);
  } catch (e) { window.__log('copa falló: ' + e.message); }
  G.cupDone = () => { G.cupT = 0; G.cupDone = null; stopCup(); $('hud').classList.remove('cupmode'); const el = $('cupCine'); if (el) { el.classList.add('out'); setTimeout(() => el.remove(), 500); } done && done(); };
}
// los nuestros corren a rodear la copa y celebran (el anfitrión los mueve; los invitados lo ven por la red)
function cupGather(m, dt) {
  const ours = m.P.filter((p) => p.t === 0);
  ours.forEach((p, i) => {
    const a = (i / ours.length) * Math.PI * 2 + 0.4, tx = Math.cos(a) * 2.6, tz = Math.sin(a) * 2.6;
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), sp = Math.min(d, 7 * dt);
    if (d > 0.05) { p.x += dx / d * sp; p.z += dz / d * sp; p.vx = dx / d * 7 * (d > 0.3 ? 1 : 0); p.vz = dz / d * 7 * (d > 0.3 ? 1 : 0); }
    else { p.vx = p.vz = 0; }
    p.f = d > 0.3 ? Math.atan2(dz, dx) : Math.atan2(-p.z, -p.x);
    p.anim = d > 0.3 ? 0 : 8; p.runPh += Math.hypot(p.vx, p.vz) * dt * 0.95;
  });
  for (const p of m.P) if (p.t === 1) { p.vx = p.vz = 0; }
  m.celeb = 0; m.ball.x = 0; m.ball.z = 6; m.ball.y = 0.11; m.ball.vx = m.ball.vz = m.ball.vy = 0; m.ball.owner = -1;
}
function showNews(n, isHost) {
  if (n && n.season && Array.isArray(n.season.awards) && n.season.awards.length && !n._gala) { n._gala = true; playGala(n.season, () => showNews(n, isHost), n.galaLooks); return; }
  const el = $('news');
  try {
    const wh = (() => { try { return wallHTML(n.wall); } catch { return ''; } })();
    el.innerHTML = `<div class="newsrow${wh ? ' haswall' : ''}">` + newsHTML(n, { button: isHost ? '<button id="nGo">Continuar ▶</button>' : '<span class="muted" style="color:#555">Esperando al anfitrión… (puedes cerrar con Enter)</span>' }) + wh + '</div>';
    if (wh) liveWall(n.wall);
    el.classList.remove('hide');
    if (!sfx('papel', 0.9)) { tone(300, 150, 0.6, 'sawtooth', 0.05); setTimeout(() => tone(150, 60, 0.2, 'square', 0.12), 1000); }
  } catch (e) { window.__log('periódico falló: ' + e.message); el.classList.add('hide'); } // si el periódico falla, se salta
  G.news = n; sceneUi(); // la escena final (franjas negras y título) se quita: tapaba el botón
  try { if (n.trophy && G.cupPhoto) { const f = document.querySelector('#paper .foot'); if (f) { const a = document.createElement('a'); a.className = 'photo-btn'; a.href = G.cupPhoto.url; a.download = G.cupPhoto.name; a.textContent = '📸 Descargar foto de campeones'; f.prepend(a); } } } catch { /* */ }
  if (isHost) {
    const go = () => { closeNews(); G.net && G.net.broadcast({ t: 'tolobby' }); showLobby(); sendLobby(); };
    const b = $('nGo'); if (b) b.onclick = go; else go();
  }
}
// CELEBRACIÓN: cuando ganan un torneo sale el trofeo con confeti
function showTrophy(n) {
  if (!n || n.edition !== 'especial' || !n.trophy) return;
  const el = document.createElement('div'); el.className = 'trophy-cine'; el.id = 'trophyCine';
  const conf = Array.from({ length: 60 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 12) * 0.12}s;background:hsl(${(i * 47) % 360} 90% 60%)"></i>`).join('');
  el.innerHTML = `<div class="tconf">${conf}</div><div class="tbox"><div class="tcup">🏆</div><div class="ttitle">¡CAMPEONES!</div><div class="tsub">${esc(n.trophy.stage)}</div><div class="treward">${esc(n.trophy.reward || '')}</div><div class="muted">toca para seguir</div></div>`;
  el.onclick = () => el.remove();
  document.body.appendChild(el);
  tone(523, 523, 0.25, 'triangle', 0.08); setTimeout(() => tone(659, 659, 0.25, 'triangle', 0.08), 250); setTimeout(() => tone(784, 784, 0.6, 'triangle', 0.09), 500);
  setTimeout(() => { if (el.isConnected) el.remove(); }, 9000);
}
// ===== DECISIONES EN LÍNEA: responde uno elegido al azar, los demás miran =====
const lookP = (p) => (p ? p.look || nameLook(p.name) : null);
// ===== DECISIONES DEL DT: votan todos los que están conectados; gana la mayoría y, si empatan, decide el DT =====
function dtFace(club) { try { const D = dtOf(club); return playerCard({ jersey: D.suit, jersey2: '#f1f5f9', shorts: D.pants, socks: D.pants, pattern: 'liso', num: 0, crest: 'DT', look: D.look }, 200, 200, true); } catch { return null; } }
function runDV(dec, secs, mini, then) {
  const id = (G.dvId = (G.dvId | 0) + 1), club = G.career.club.name, n = Math.max(1, humansOrdered().length);
  const msg = { t: 'dv', id, title: dec.title, text: dec.text, choices: dec.choices.map((c) => c.label), secs, mini: !!mini, n, dt: dtOf(club).name + ' · DT de ' + club, club };
  G.dv = { id, dec, v: new Map(), then, msg, end: performance.now() + secs * 1000, tm: setTimeout(() => endDV(id), secs * 1000) };
  G.net && G.net.broadcast(msg); openDV(msg);
}
// el que entra con la votación abierta también vota
function lateDV(key) {
  const D = G.dv; if (!D || !G.net) return; const left = Math.ceil((D.end - performance.now()) / 1000); if (left < 2) return;
  G.net.send(key, { ...D.msg, secs: left, n: Math.max(1, humansOrdered().length) }); G.net.send(key, { t: 'dvs', id: D.id, v: D.dec.choices.map((_, k) => [...D.v.values()].filter((x) => x === k).length) });
}
function openDV(d) { if (!d.mini) closeDecision(); tone(520, 780, 0.2, 'triangle', 0.08); showDV(d, dtFace(String(d.club || '')), (i) => { if (G.role === 'host') castDV(G.profile.key, d.id, i); else G.net && G.net.send({ t: 'dvv', id: d.id, i }); }); }
function castDV(key, id, i) {
  const D = G.dv, hs = humansOrdered(); if (!D || D.id !== (id | 0) || D.v.has(key) || !(D.dec.choices[i | 0]) || !(key === G.profile.key || hs.some((h) => h.key === key))) return;
  D.v.set(key, i | 0); const v = D.dec.choices.map((_, k) => [...D.v.values()].filter((x) => x === k).length); votesDV(v); G.net && G.net.broadcast({ t: 'dvs', id: D.id, v });
  if (hs.every((h) => D.v.has(h.key))) endDV(D.id);
}
function endDV(id) {
  const D = G.dv; if (!D || D.id !== id) return; clearTimeout(D.tm); G.dv = null;
  const v = D.dec.choices.map((_, k) => [...D.v.values()].filter((x) => x === k).length), top = Math.max(...v), tie = v.map((x, k) => (x === top ? k : -1)).filter((k) => k >= 0), i = tie.length === 1 ? tie[0] : tie.includes(D.dec.rec) ? D.dec.rec : tie[0];
  let txt = ''; try { txt = applyDT(G.career, D.dec, i); saveCareer(cstore(), G.career); } catch (e) { window.__log('DT falló: ' + e.message); }
  const res = { t: 'dvr', id, i, v, how: !top ? '📋 Nadie votó: decide el DT.' : tie.length > 1 ? '⚖️ Empate: decide el DT.' : v.reduce((a, b) => a + b, 0) > 1 ? '🗳️ Ganó la votación.' : '', txt };
  G.net && G.net.broadcast(res); resultDV(res); crowd(0.12, 1.2);
  setTimeout(() => { if (!G.dv) closeDV(); try { D.then(D.dec.choices[i], txt); } catch (e) { showErr('Error tras la decisión del DT: ' + e.message, e.stack); } }, 2300);
}
// medio tiempo: el DT pregunta y el equipo cambia de plan para el segundo tiempo
function halfTalk() {
  const m = G.m; if (G.role !== 'host' || G.relay || !G.career || !G.cfg || !G.cfg.career || !m || m.ph !== PH.HALF || G.dv) return;
  runDV(dtHalf(m.sc), 8, true, (ch) => { if (G.m === m && ch.tac) { m.cfg.teams[0].style = ch.tac; if (m.dtl) m.dtl.was = null; m.ev.push({ k: 'msg', s: '📋 ' + dtOf(G.career.club.name).name + ': ' + ch.label, t: 0 }); } });
}
function pickHuman(seed) {
  const hs = humansOrdered().map((p) => ({ key: p.key, name: p.prof.name }));
  if (!hs.length) return G.profile ? { key: G.profile.key, name: G.profile.name } : null;
  return hs[(seed >>> 3) % hs.length];
}
// la misma pregunta, contada según la categoría: en el barrio no hay prensa, hay vecinos con celular
function pressTxt(s) {
  const l = G.career ? G.career.stage | 0 : 3, T = String(s || ''); if (l > 1 && l < 5) return T;
  const W = l === 0 ? [[/Sala llena de periodistas/g, 'Los vecinos rodean la cancha con sus celulares'], [/Un periodista/g, 'Un vecino con celular'], [/un periodista/g, 'un vecino con celular'], [/Las cámaras/g, 'Los celulares de los vecinos'], [/las cámaras/g, 'los celulares de los vecinos'], [/La prensa/g, 'El grupo del barrio'], [/la prensa/g, 'el grupo del barrio']]
    : l === 1 ? [[/Sala llena de periodistas/g, 'La radio local transmite desde la cancha'], [/Un periodista/g, 'El locutor de la radio'], [/un periodista/g, 'el locutor de la radio'], [/Las cámaras/g, 'Los de la radio'], [/La prensa/g, 'La radio local']]
      : [[/La prensa/g, 'La prensa mundial'], [/la prensa/g, 'la prensa mundial'], [/Un periodista/g, 'Un periodista internacional'], [/Sala llena de periodistas/g, 'Sala llena, periodistas de 120 países']];
  return W.reduce((t, [a, b]) => t.replace(a, b), T);
}
function runDecision(dec, whoKey, whoName, then) {
  const id = (G.decId = (G.decId | 0) + 1);
  G.dec = { id, dec, who: whoKey, whoName, then, open: false };
  const pl = G.career && G.career.players ? G.career.players[whoKey] : null;
  const club = G.career ? G.career.club : {};
  const msg = { t: 'dec', id, who: whoKey, whoName, title: dec.title, text: pressTxt(dec.text), choices: dec.choices.map((c) => c.label), look: pl ? pl.look : (G.profile && G.profile.look) || null, num: pl ? pl.num : 10, kit: { name: club.name, short: club.short, colors: club.colors, pattern: club.pattern }, lvl: G.career ? G.career.stage | 0 : 3 };
  G.net && G.net.broadcast(msg);
  showDecision(msg, true);
  G.dec.t1 = setTimeout(() => { if (G.dec && G.dec.id === id) { G.dec.open = true; showDecision({ ...msg, hostPick: true }, true); } }, 15000);
  G.dec.t2 = setTimeout(() => { if (G.dec && G.dec.id === id) resolveDecision(0); }, 30000);
}
function resolveDecision(c) {
  const D = G.dec; if (!D) return;
  clearTimeout(D.t1); clearTimeout(D.t2);
  const ch = D.dec.choices[c] ? c : 0;
  let txt = '';
  try { txt = applyDecision(G.career, D.dec, ch, D.whoName); saveCareer(cstore(), G.career); } catch (e) { window.__log('decisión falló: ' + e.message); }
  const good = (String(txt).match(/[+-]\d+/g) || []).reduce((a, b) => a + +b, 0) >= 0;
  const res = { t: 'decd', id: D.id, c: ch, label: D.dec.choices[ch].label, txt, good };
  G.net && G.net.broadcast(res);
  decisionResult(res);
  G.dec = null;
  const anim = D.dec.choices[ch].anim === 'party' ? 'party' : null;
  setTimeout(() => { closeDecision(); const go = () => { try { D.then(txt ? D.dec.choices[ch].label + ' · ' + txt : ''); } catch (e) { showErr('Error tras la decisión: ' + e.message, e.stack); } }; if (anim) hostCine(anim, null, go); else go(); }, 2600);
}
function showDecision(d, isHost) {
  closeDecision();
  const mine = d.who === G.profile.key || d.hostPick;
  try { const k = d.kit && typeof d.kit === 'object' ? d.kit : {}; const ok = Array.isArray(k.colors) && k.colors.every((c) => /^#[0-9a-f]{6}$/i.test(c)); if (cineKind() !== 'gala' && cineStart({ kind: 'interview', lvl: Number.isInteger(d.lvl) ? clamp(d.lvl, 0, 6) : 3, look: d.look ? sanitizeLook(d.look) : null, name: String(d.whoName || ''), num: clamp(d.num | 0, 1, 99), kit: { name: String(k.name || '').slice(0, 30), short: String(k.short || '').slice(0, 6), colors: ok ? k.colors.slice(0, 2) : null, pattern: typeof k.pattern === 'string' ? k.pattern.slice(0, 12) : undefined } })) document.body.classList.add('cine'); } catch { /* sin cinemática no pasa nada */ }
  const el = document.createElement('div'); el.id = 'decx'; el.className = 'decx';
  el.innerHTML = `<div class="dcard"><div class="dmic">🎤</div><div class="dtitle">${esc(d.title)}</div><div class="dtext">${esc(d.text)}</div>
    <div class="dwho">${mine ? (d.hostPick && d.who !== G.profile.key ? 'Nadie respondió: decide el anfitrión' : '¡Te toca responder!') : '⏳ ' + esc(d.whoName || '') + ' está eligiendo…'}</div>
    <div class="dch">${(d.choices || []).map((c, i) => `<button class="dopt" data-i="${i}" ${mine ? '' : 'disabled'}>${esc(c)}</button>`).join('')}</div><div class="dres" id="dres"></div></div>`;
  document.body.appendChild(el); camOverlay(Number.isInteger(d.lvl) ? d.lvl : 3, d.whoName);
  tone(520, 780, 0.2, 'triangle', 0.08);
  if (mine) for (const b of el.querySelectorAll('.dopt')) b.onclick = () => {
    for (const x of el.querySelectorAll('.dopt')) x.disabled = true; b.classList.add('pick');
    if (G.role === 'host') resolveDecision(+b.dataset.i); else G.net && G.net.send({ t: 'decr', id: d.id, c: +b.dataset.i });
  };
}
function decisionResult(d) {
  const el = $('decx'); if (!el) return;
  for (const b of el.querySelectorAll('.dopt')) { b.disabled = true; if (+b.dataset.i === (d.c | 0)) b.classList.add('pick'); }
  const r = $('dres'); if (r) r.textContent = String(d.txt || 'Decisión tomada');
  cineReact(d.good !== false);
  crowd(0.2, 1.5);
  if (G.role !== 'host') setTimeout(closeDecision, 2800);
}
// quién graba: el celular del vecino, la cámara de la radio, la tele nacional o la transmisión internacional
function camOverlay(lvl, name) {
  const old = $('camx'); if (old) old.remove(); if (cineKind() !== 'interview' && cineKind() !== 'mixta' && cineKind() !== 'barrio') return;
  const el = document.createElement('div'); el.id = 'camx'; const n = esc(String(name || '').toUpperCase().slice(0, 20)), k = lvl <= 0 ? 0 : lvl === 1 ? 1 : lvl === 2 ? 2 : lvl < 5 ? 3 : 4; el.className = 'camx c' + k;
  el.innerHTML = k === 0 ? '<div class="ph"><i class="notch"></i><span class="rec">● 00:0<b>1</b></span><span class="bat">🔋 12%</span><span class="hd">Grabado por: la vecina 📱</span><i class="shut"></i></div>'
    : k === 1 ? '<span class="rec">● REC</span><span class="bat">▮▮▯ BAT</span><i class="fr a"></i><i class="fr b"></i><i class="fr c"></i><i class="fr d"></i><span class="hd">RADIO BARRIO 98.5 · en directo</span>'
    : '<span class="tv">' + (k === 2 ? 'CANGUIL TV' : k === 3 ? 'COPA EN VIVO' : '🌎 SEÑAL MUNDIAL · 4K') + '</span><div class="low"><b>' + n + '</b><span>' + (k === 2 ? 'Habla para todo el país' : k === 3 ? 'Conferencia de prensa' : 'En vivo para 120 países') + '</span></div>';
  document.body.appendChild(el); if (k === 0) { let s = 1; const tm = setInterval(() => { const b = el.querySelector('.rec b'); if (!el.isConnected || !b) { clearInterval(tm); return; } s = (s + 1) % 10; b.textContent = s; }, 1000); }
}
function closeDecision() { const cx = $('camx'); if (cx) cx.remove(); const el = $('decx'); if (el) { el.remove(); if (cineKind() === 'interview') { cineStop(); document.body.classList.remove('cine'); } } }
// ===== CINEMÁTICAS EXTRA: fiesta, foto oficial y desfile (el anfitrión avisa a todos) =====
function ourKitLooks() {
  const t0 = (G.cfg && G.cfg.teams && G.cfg.teams[0]) || null, c = G.career;
  const kit = t0 ? { name: t0.name, colors: t0.colors, pattern: t0.pattern, badge: t0.badge } : c ? { name: c.club.name, colors: c.club.colors, pattern: c.club.pattern, badge: c.club.badge } : {};
  const looks = t0 && t0.players ? t0.players.map((p) => lookP(p)) : c ? Object.values(c.players || {}).slice(0, 5).map((p) => lookWithShop(p)) : [];
  return { kit, looks };
}
function cleanKit(k) { k = k && typeof k === 'object' ? k : {}; const ok = Array.isArray(k.colors) && k.colors.length >= 2 && k.colors.every((x) => /^#[0-9a-f]{6}$/i.test(x)); return { name: String(k.name || '').slice(0, 30), colors: ok ? k.colors.slice(0, 2) : null, pattern: typeof k.pattern === 'string' ? k.pattern.slice(0, 12) : undefined, badge: sanitizeBadge(k.badge) || undefined }; }
const CINE_TXT = { party: '🎉 ¡FIESTA EN EL VESTUARIO!', photo: '📸 ¡FOTO DE CAMPEONES!', parade: '🚌 ¡DESFILE DE CAMPEONES POR EL BARRIO!', lap: '🏆 ¡VUELTA OLÍMPICA!', carrito: '🍲 ¡LLEGARON LOS ENCEBOLLADOS!', barrio: '🥤 COLA HELADA Y ENCEBOLLADO CON LOS VECINOS', autografos: '✍️ LOS NIÑOS PIDEN AUTÓGRAFOS', mixta: '🎤 ZONA DE PRENSA', mvp: '⭐ JUGADOR DEL PARTIDO' };
const CINE_DUR = { party: 6.5, photo: 5.2, parade: 6.5, lap: 6.5, carrito: 6.6, barrio: 5.6, autografos: 5.6, mixta: 5.4, mvp: 6 };
const CINE_NET = Object.keys(CINE_DUR);
function playCine(kind, data, done) {
  let fin = false; const d = data || {};
  const end = () => { if (fin) return; fin = true; clearTimeout(tm); const o = $('cineOv'); if (o) o.remove(); { const x = $('camx'); if (x) x.remove(); } if (cineKind() === kind) cineStop(); document.body.classList.remove('cine'); try { done && done(); } catch (e) { showErr('Error tras la animación: ' + e.message, e.stack); } };
  const onSnap = kind === 'photo' && d.photoTitle ? (url) => { try { if (!albumHas(d.photoTitle, 'equipo')) { albumAdd(d.photoTitle, 'equipo', url); const fl = document.createElement('div'); fl.className = 'flash'; document.body.appendChild(fl); setTimeout(() => fl.remove(), 600); } } catch { /* */ } tone(1800, 600, 0.08, 'square', 0.05); } : null;
  const ok = cineStart({ kind, dur: CINE_DUR[kind] || 6, kit: cleanKit(d.kit), looks: (Array.isArray(d.looks) ? d.looks : []).slice(0, 5).map((l) => (l && typeof l === 'object' ? sanitizeLook(l) : null)), cup: !!d.cup, design: Number.isInteger(d.design) ? Math.max(0, Math.min(6, d.design)) : 2, lvl: Math.max(0, Math.min(6, d.lvl | 0)), lost: !!d.lost, name: d.name || '', num: d.num | 0, look: Array.isArray(d.looks) && d.looks[0] && typeof d.looks[0] === 'object' ? sanitizeLook(d.looks[0]) : null, onSnap, onEnd: end });
  if (!ok) { done && done(); return; }
  document.body.classList.add('cine');
  const old = $('cineOv'); if (old) old.remove();
  const ov = document.createElement('div'); ov.id = 'cineOv'; ov.className = 'cineov';
  ov.innerHTML = `<div class="cvt">${esc(d.caption || CINE_TXT[kind] || '')}</div>${kind === 'photo' ? '<div class="cvc" id="cvc"></div>' : ''}${G.role !== 'guest' || kind === 'carrito' ? '<button class="alt gskip" id="cvSkip">Saltar ▶</button>' : ''}`;
  document.body.appendChild(ov); G.cineEnd = end; if (kind === 'mixta' || kind === 'barrio') camOverlay(kind === 'barrio' ? 0 : 2, d.name);
  const sk = $('cvSkip'); if (sk) sk.onclick = () => skipCine();
  if (kind === 'photo') ['3', '2', '1', '📸'].forEach((n, i) => setTimeout(() => { const c2 = $('cvc'); if (c2) { c2.textContent = n; c2.classList.remove('pop'); void c2.offsetWidth; c2.classList.add('pop'); } if (i < 3) tone(660, 660, 0.12, 'square', 0.05); else setTimeout(() => { const c3 = $('cvc'); if (c3) c3.textContent = ''; }, 900); }, 400 + i * 900));
  if (kind === 'party') { for (let i = 0; i < 12; i++) setTimeout(() => { if (!fin) tone([196, 247, 294, 392][i % 4], [196, 247, 294, 392][i % 4], 0.18, 'square', 0.05); }, i * 450); crowd(0.25, 4); }
  if (kind === 'carrito') { [0, 180, 360, 900, 1080].forEach((ms) => setTimeout(() => { if (!fin) tone(1500, 1450, 0.14, 'sine', 0.09); }, 200 + ms)); crowd(0.2, 5); }
  if (kind === 'mvp') crowd(0.5, 6); if (kind === 'autografos' || kind === 'barrio') crowd(0.15, 4);
  if (kind === 'parade') { crowd(0.5, 6); confetti(0); }
  const tm = setTimeout(end, ((CINE_DUR[kind] || 6) + 1.5) * 1000); // por si acaso
}
// saltar: en el medio tiempo el anfitrión también acorta el descanso para todos
function skipCine() {
  const k = cineKind(), f = G.cineEnd; if (k === 'carrito' && G.role !== 'guest' && G.m && G.m.ph === PH.HALF) { G.m.hT = Math.min(G.m.hT, 3); G.net && G.net.broadcast({ t: 'cineskip' }); } if (f) f();
}
// después del partido, según la categoría
function postCine(next) {
  const m = G.m, c = G.career; let p = null; try { p = postScene(c, G.cfg, m); } catch { p = null; } if (!p) { next(); return; }
  if (c.scn && !c.scn.post.includes(G.cfg.lvl)) { c.scn.post.push(G.cfg.lvl); saveCareer(cstore(), c); }
  hostCine(p.kind, p.data, () => { if (G.screen === 'match') next(); });
}
// anfitrión: la reproduce y la manda a los invitados
function hostCine(kind, extra, done) { const { kit, looks } = ourKitLooks(); const d = { kind, kit, looks, ...(extra || {}) }; G.net && G.net.broadcast({ t: 'cine', ...d }); playCine(kind, d, done); }
// ===== NOCHE DE GALA: alfombra roja y premios uno por uno =====
const SPEECHES = ['"Le agradezco a mi mamá… y al encebollado de la esquina."', '"Este premio es para el barrio. ¡Para todos ustedes!"', '"Yo sabía. Desde chiquito lo sabía."', '"Gracias a mis compas… aunque nunca me la pasan."', '"No preparé nada… ¡VAMOS CARAJO!"', '"Se lo dedico al utilero, el verdadero crack."', '"Prometo seguir entrenando… desde mañana."', '"A los que no creyeron: ¡aquí está su premio!"', '"Quiero agradecer al árbitro… no, mentira."', '"Esto es para mi abuelita que me mira desde la tribuna."'];
const hashS = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
function playGala(season, done, looks) {
  const old = $('gala'); if (old) old.remove();
  const t0 = (G.cfg && G.cfg.teams && G.cfg.teams[0]) || {};
  const has3d = cineStart({ kind: 'gala', title: season.title, kit: { name: t0.name, colors: t0.colors, pattern: t0.pattern } }); if (has3d) document.body.classList.add('cine');
  const lookOf = (nm) => { try { const l = looks && typeof looks === 'object' && Object.prototype.hasOwnProperty.call(looks, nm) ? looks[nm] : null; return l && typeof l === 'object' ? sanitizeLook(l) : null; } catch { return null; } };
  const aw = (season.awards || []).slice(0, 9);
  const el = document.createElement('div'); el.id = 'gala'; el.className = 'gala' + (has3d ? ' g3d' : '');
  el.innerHTML = `${has3d ? '' : '<div class="gbeam b1"></div><div class="gbeam b2"></div><div class="gcarpet"></div>'}<div class="gtitle">✨ NOCHE DE GALA ✨<small>${esc(season.title || '')}</small></div><div class="gaward" id="gAw"></div><div class="gprog" id="gProg"></div><button class="alt gskip" id="gSkip">Saltar ▶</button>`;
  document.body.appendChild(el);
  let i = 0, fin = false; const tms = [];
  const later = (f, ms) => tms.push(setTimeout(() => { if (!fin) f(); }, ms));
  // al final: foto de la gala y fiesta (cada uno lo ve en su pantalla)
  const after = () => { const kl = ourKitLooks(); playCine('photo', { ...kl, caption: '📸 ¡FOTO DE LA GALA!', photoTitle: '📸 Noche de gala · ' + String(season.title || '').slice(0, 50) }, () => playCine('party', { ...kl, caption: '🎉 ¡LA FIESTA DESPUÉS DE LA GALA!' }, done)); };
  const end = (skip) => { if (fin) return; fin = true; tms.forEach(clearTimeout); el.classList.add('out'); setTimeout(() => { el.remove(); cineStop(); document.body.classList.remove('cine'); if (skip) { done && done(); } else after(); }, 500); };
  const drum = () => { for (let k = 0; k < 14; k++) later(() => tone(110 + (k % 2) * 8, 90, 0.06, 'square', 0.05), k * 85); };
  const next = () => {
    if (fin) return;
    if (i >= aw.length) { later(() => end(false), 900); return; }
    const a = aw[i++], box = $('gAw'); if (!box) return;
    const pr = $('gProg'); if (pr) pr.textContent = `Premio ${i} de ${aw.length}`;
    // 1) nominados
    const noms = Array.isArray(a.noms) && a.noms.length ? a.noms.slice(0, 3) : [{ name: a.name, val: a.val }];
    box.innerHTML = `<div class="gcard"><div class="glabel">${esc(a.label)}</div><div class="gnomt">LOS NOMINADOS SON…</div><div class="gnoms">${noms.map((n, k) => `<div class="gnom" style="animation-delay:${k * 0.35}s"><b>${esc(n.name)}</b><span>${esc(String(n.val))} ${esc(a.unit || '')}</span></div>`).join('')}</div></div>`;
    tone(440, 660, 0.2, 'triangle', 0.06);
    // 2) el sobre
    later(() => { box.innerHTML = `<div class="gcard"><div class="glabel">${esc(a.label)}</div><div class="genv">✉️</div><div class="gnomt">Y EL GANADOR ES…</div></div>`; drum(); }, 2600);
    // 3) el ganador sube al escenario y da su discurso
    later(() => {
      const lk = lookOf(a.name); if (has3d) cineGalaNext({ name: a.name, look: lk, celeb: lk ? lk.celeb : undefined });
      if (!has3d) { const old2 = el.querySelector('.gwalk'); if (old2) old2.remove(); const wk = document.createElement('div'); wk.className = 'gwalk'; wk.innerHTML = '<span>🕺</span><b>' + esc(a.name) + '</b>'; el.appendChild(wk); }
      box.innerHTML = `<div class="gcard win"><div class="glabel">${esc(a.label)}</div><div class="gname">${a.bot ? '🤖 ' : ''}${esc(a.name)}</div><div class="gval">${esc(String(a.val))} ${esc(a.unit || '')}</div><div class="gtro">🏆</div><div class="gspeech" id="gSp"></div></div>`;
      crowd(0.35, 2); tone(660, 990, 0.25, 'triangle', 0.08); confetti(0);
      later(() => { const sp = $('gSp'); if (sp) sp.textContent = '🎤 ' + SPEECHES[hashS(a.name + a.label) % SPEECHES.length]; }, has3d ? 3000 : 1000);
      later(next, has3d ? 6400 : 3200);
    }, 3900);
  };
  $('gSkip').onclick = () => end(true);
  crowd(0.35, 3); later(next, 1300);
}
// ===== FOTOS Y ÁLBUM (se guarda en esta PC, aparte de la carrera) =====
const ALBUM = 'crackfc.album';
function albumList() { try { const a = JSON.parse(store.getItem(ALBUM) || '[]'); if (!Array.isArray(a)) return []; const seen = new Set(); return a.filter((x) => { if (!x || typeof x.img !== 'string' || !x.img.startsWith('data:image/')) return false; const k = albumKey(x.title, x.kind); if (seen.has(k)) return false; seen.add(k); return true; }); } catch { return []; } }
// cada recuerdo se guarda UNA vez: si vuelve a pasar lo mismo, no se repite (las copas sí, cada título es un logro distinto)
function albumKey(title, kind) { return kind === 'copa' ? 'copa:' + Math.random() : String(title).slice(0, 80); }
function albumHas(title, kind) { if (kind === 'copa') return false; const k = albumKey(title, kind); return albumList().some((x) => albumKey(x.title, x.kind) === k); }
function albumAdd(title, kind, url) {
  const img = new Image();
  img.onload = () => {
    try {
      const c = document.createElement('canvas'); c.width = 480; c.height = 270; const x = c.getContext('2d');
      const s = Math.max(480 / img.width, 270 / img.height); x.drawImage(img, (480 - img.width * s) / 2, (270 - img.height * s) / 2, img.width * s, img.height * s);
      if (albumHas(title, kind)) return;
      let list = albumList(); list.push({ title: String(title).slice(0, 80), kind, at: Date.now(), img: c.toDataURL('image/jpeg', 0.72) }); list = list.slice(-30);
      for (let k = 0; k < 5; k++) { try { store.setItem(ALBUM, JSON.stringify(list)); break; } catch { list = list.slice(Math.ceil(list.length / 3)); } }
    } catch (e) { window.__log('álbum: ' + e.message); }
  };
  img.src = url;
}
function takePhoto(caption, kind) {
  if (albumHas(caption, kind)) return; // ya está en el álbum: no se repite la foto
  const url = snapshotJPG(); if (!url) return;
  const fl = document.createElement('div'); fl.className = 'flash'; document.body.appendChild(fl); setTimeout(() => fl.remove(), 600);
  tone(1800, 600, 0.08, 'square', 0.05);
  const p = document.createElement('div'); p.className = 'polaroid';
  p.innerHTML = `<img src="${url}" alt=""><div>${esc(caption)}</div>`;
  document.body.appendChild(p);
  setTimeout(() => { p.classList.add('out'); setTimeout(() => p.remove(), 700); }, 3200);
  albumAdd(caption, kind, url);
}
function showAlbum(back) {
  const list = albumList().reverse();
  screen('album', `<div class="panel"><h2>🖼️ Álbum de recuerdos</h2><p class="muted">Fotos de campeones, de la novia, del equipo antes de las finales… Se guardan en esta PC.</p>
    ${list.length ? `<div class="album">${list.map((a, i) => `<a class="aph" href="${a.img}" download="crackfc-${i}.jpg"><img src="${a.img}" alt=""><span>${esc(a.title)}</span><small>${new Date(a.at).toLocaleDateString('es-EC')}</small></a>`).join('')}</div>` : '<p class="muted">Todavía no hay fotos. ¡Ganen copas y hagan locuras!</p>'}
    <div class="row"><button class="alt" id="abBack">Volver</button></div></div>`);
  $('abBack').onclick = back;
}
// ===== SONIDOS DE HINCHADA: cántico de racha y vuvuzela =====
function chant() { const beats = [0, 0.3, 0.6, 1.2, 1.5, 1.8, 2.4, 2.7, 3.0, 3.6]; beats.forEach((b, i) => setTimeout(() => { crowd(0.32, 0.35); tone(i % 3 === 2 ? 180 : 150, 120, 0.12, 'square', 0.06); }, b * 1000)); }
function startVuvu() { stopVuvu(); toast('📯 Un hincha trajo vuvuzela…', -1); const play = () => { if (G.screen !== 'match' || !G.m) { stopVuvu(); return; } tone(233, 228, 1.3, 'sawtooth', 0.035); }; play(); G.vuvuT = setInterval(play, 6500); }
function stopVuvu() { if (G.vuvuT) { clearInterval(G.vuvuT); G.vuvuT = null; } }
G.dbg = { showNews: (n) => showNews(n, true), playGala: (...a) => playGala(...a), takePhoto: (...a) => takePhoto(...a), runDecision: (...a) => runDecision(...a), startIntro: (c) => startIntro(c), cine: (k, x) => playCine(k, { ...ourKitLooks(), ...(x || {}) }, null) };
// Con la cámara detrás del jugador, "arriba" es hacia el arco rival y los lados son los de la pantalla.
function camInput() {
  const inp = readInput();
  try {
    if (G.camMode === 3 && G.m && G.me >= 0 && G.m.P[G.me] && penaltyTaker(G.m) < 0) {
      const sg = (G.m.P[G.me].t === 0) !== (G.m.half >= 2) ? 1 : -1, x = inp.x, z = inp.z;
      inp.x = -sg * z; inp.z = sg * x;
    }
  } catch { /* si algo falla, controles normales */ }
  return inp;
}
// el muro se va llenando solo: comentarios que llegan, likes que suben y gente mirando
function liveWall(w) {
  clearInterval(G.wallTm); let i = 0, tick = 0;
  const items = [...document.querySelectorAll('#fwList .fw-c')];
  for (const b of document.querySelectorAll('.fw-like')) b.onclick = (ev) => { ev.stopPropagation(); if (b.classList.contains('on')) return; b.classList.add('on'); const s = b.querySelector('span'); s.textContent = (+s.textContent || 0) + 1; tone(880, 1320, 0.08, 'sine', 0.04); };
  const show = () => { const c = items[i++]; if (!c) return; c.style.display = ''; c.classList.add('in'); const L = $('fwList'); if (L) L.scrollTop = L.scrollHeight; tone(1200, 1500, 0.04, 'sine', 0.025); };
  setTimeout(show, 700); setTimeout(show, 1200); setTimeout(show, 1800);
  G.wallTm = setInterval(() => {
    if (!$('fanWall')) { clearInterval(G.wallTm); return; }
    tick++;
    if (i < items.length && tick % 2 === 0) show();
    const ty = $('fwTyping'); if (ty) ty.style.visibility = i < items.length ? 'visible' : 'hidden';
    for (const c of items) if (c.style.display !== 'none' && Math.random() < 0.35) { const s = c.querySelector('.fw-like span'); if (s) s.textContent = (+s.textContent || 0) + 1 + Math.floor(Math.random() * 4); }
    const vw = $('fwView'); if (vw) vw.textContent = Math.max(1, (+vw.textContent || 0) + Math.floor(Math.random() * 7) - 2);
  }, 700);
}
function closeNews() {
  clearInterval(G.wallTm); $('news').classList.add('hide'); $('news').innerHTML = ''; G.news = null; }

/* ================= MENÚ DE PAUSA ================= */
// solo: detiene el partido. Con amigos se abre igual, pero el partido sigue para todos.
const mayPause = () => G.role === 'solo' || (G.soloCareer && G.m && G.m.ph !== PH.END);
function openPause() {
  if (G.screen !== 'match' || !G.m || $('pauseM')) return; G.paused = !!mayPause(); G.pauseKeys = false;
  const el = document.createElement('div'); el.id = 'pauseM'; el.className = 'pausem'; document.body.appendChild(el); drawPause();
}
function closePause() { const e = $('pauseM'); if (e) { e.remove(); cancelCapture(); G.paused = false; } G.pauseKeys = false; }
// CAMBIAR DE PUESTO desde la pausa
const PNAME = ['Arquero', 'Defensa', 'Volante 1', 'Volante 2', 'Delantero'];
function posRow() {
  const m = G.m, me = m && m.P[G.me]; if (!me || m.drill || m.tanda || m.ph === PH.END) return '';
  return `<div class="muted" style="margin:8px 0 4px">Tu puesto (cambias de lugar con un bot)</div><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:8px">${PNAME.map((n, s) => { const q = m.P[me.t * 5 + s], mine = q === me, tk = !mine && q.ctl; return `<button class="${mine ? '' : 'alt'}" data-ps="${s}" style="margin:0;padding:8px 4px;font-size:14px;min-width:0" ${mine || tk ? 'disabled' : ''} title="${tk ? 'Lo tiene ' + esc(q.name) : ''}">${mine ? '✔ ' : ''}${n}${tk ? ' · ' + esc(q.name) : ''}</button>`; }).join('')}</div>`;
}
// DIFICULTAD desde la pausa, solo en línea: la cambia el anfitrión y los demás ven cuál está puesta
const DIFN = ['Original', ...FLASH_DIFF.map((d) => d.name)];
function difRow() {
  const m = G.m, T = m && m.cfg.teams && m.cfg.teams[1]; if (!T || G.soloCareer || !['host', 'guest'].includes(G.role) || m.drill || m.tanda || m.ph === PH.END) return '';
  const d = m.difQ ?? T.dif ?? 0; if (G.role === 'guest') return `<div class="muted" style="margin:8px 0 4px">Dificultad: <b>${DIFN[d]}</b> · la cambia el anfitrión</div>`;
  return `<div class="muted" style="margin:8px 0 4px">Dificultad del rival (cambia para todos)</div><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:8px">${DIFN.map((n, k) => `<button class="${k === d ? '' : 'alt'}" data-dif="${k}" style="margin:0;padding:8px 4px;font-size:14px;min-width:0" ${k === d ? 'disabled' : ''}>${k === d ? '✔ ' : ''}${n}</button>`).join('')}</div>`;
}
function swapAsk(key, s) {
  const m = G.m, i = m ? m.P.findIndex((p) => p.ctl === key) : -1; if (i < 0 || s < 0 || s > 4) return;
  const r = askSwap(m, i, s), t = { ocupado: 'Ese puesto lo tiene un amigo', roja: 'Espera: hay un expulsado', espera: 'Recién cambiaste: espera unos segundos', no: 'Ahora no se puede cambiar de puesto', ok: '🔁 Cambio pedido: se hace apenas se calme la jugada' }[r];
  if (key === G.profile.key) toast(t, -1); else G.net && G.net.send(key, { t: 'posno', s: t });
}
// al volver de un corte: por si hubo un cambio de puesto mientras no estaba
function reSlot(cfg) {
  const m = G.m; if (!m || !cfg.teams) return; let ch = false;
  m.P.forEach((p) => { const q = cfg.teams[p.t] && cfg.teams[p.t].players[p.s]; if (q && q.name !== p.name) { ch = true; p.name = q.name; p.num = q.num; p.look = q.look; p.ctl = q.ctl ?? null; p.human = !!q.human; } });
  if (ch) { G.cfg = cfg; m.cfg = cfg; G.me = m.P.findIndex((p) => p.ctl === G.profile.key); IP.ok = false; setupTeams(m, cfg.teams); }
}
function swapDone(e) {
  const m = G.m; if (!m) return; if (G.role === 'guest') applySwap(m, e.a, e.b);
  const a = m.P[e.b]; G.me = m.P.findIndex((p) => p.ctl === G.profile.key); G.pred = G.role === 'guest' ? newPred() : null; IP.ok = false; setupTeams(m, G.cfg.teams); if (a) toast('🔁 ' + a.name + ' ahora juega de ' + PNAME[a.s].replace(/ \d/, '').toLowerCase(), a.t);
}
async function netLine() {
  const n = G.net, e0 = $('pmNet'); if (!n || !e0) return; const c = G.role === 'guest' ? n.c : [...(n.conns || new Map()).values()][0]; if (!c) return;
  const w = await pathOf(c), e = $('pmNet'); if (e) e.textContent = 'Conexión: ' + (G.role === 'guest' ? (n.rtt | 0) + ' ms · ' : '') + (w || 'midiendo') + (w === 'por servidor intermedio' ? ' (más lenta: prueben otra red o sin VPN)' : '');
}
function drawPause() {
  const el = $('pauseM'); if (!el) return; const pc = (k) => Math.round(getVol(k) * 100);
  const bar = (k, l) => `<label class="pv" style="margin:3px 0"><span>${l}</span><input type="range" min="0" max="100" step="5" value="${pc(k)}" data-k="${k}"><b id="pv_${k}">${pc(k)}</b></label>`;
  el.innerHTML = `<div class="panel pmbox" style="width:min(620px,94vw);max-width:none;padding-top:10px;padding-bottom:10px"><h2 style="margin:0 0 6px">${G.paused ? 'PAUSA' : 'OPCIONES'}</h2>${G.paused ? '' : '<p class="muted">El partido sigue: estás jugando con amigos.</p>'}
    <button id="pmGo" class="bigplay" style="padding:10px;font-size:20px;margin:4px 0">SEGUIR JUGANDO</button>
    ${posRow()}
    ${difRow()}
    ${bar('g', 'Volumen general')}${bar('v', 'Narrador')}${bar('m', 'Música del menú')}
    <div class="row"><button class="alt" id="pmVoice"></button><button class="alt solotecla" id="pmKeys">Cambiar controles</button><button class="alt solotactil" id="pmTac">Mis botones</button></div>
    <div class="muted" id="pmNet"></div>
    <button class="alt" id="pmOut">${mayPause() ? 'Salir al menú' : G.role === 'host' ? 'Terminar y salir al menú' : 'Dejar el partido'}</button></div>`;
  const vb = $('pmVoice'), vt = () => { vb.textContent = 'Comentarios: ' + (voiceOn() ? 'Sí' : 'No'); }; vt();
  netLine(); for (const b of el.querySelectorAll('[data-ps]')) b.onclick = () => { const s = +b.dataset.ps; if (G.role === 'guest') G.net && G.net.send({ t: 'pos', s }); else swapAsk(G.profile.key, s); closePause(); };
  for (const b of el.querySelectorAll('[data-dif]')) b.onclick = () => { if (G.role === 'host' && G.m) G.m.difQ = +b.dataset.dif; closePause(); };
  $('pmGo').onclick = closePause; $('pmOut').onclick = exitMatch;
  vb.onclick = () => { setVoiceOn(!voiceOn()); vt(); };
  $('pmTac').onclick = () => guiaTactil(); $('pmKeys').onclick = () => { G.pauseKeys = true; showKeys(); };
  el.querySelectorAll('input').forEach((i) => { i.oninput = () => { audioInit(); setVol(i.dataset.k, i.value / 100); musicVol(); i.nextElementSibling.textContent = i.value; }; i.onchange = () => { i.blur(); if (i.dataset.k === 'g') sfx('pase1', 0.8); if (i.dataset.k === 'v') say('ataja', 5, { cut: 1, gap: 0 }); }; });
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
function exitMatch() {
  const live = G.m && G.m.ph !== PH.END, net = G.role === 'host' || G.role === 'guest';
  if (net && live && !confirm(G.soloCareer ? '¿Salir al menú? Este partido no se guarda.' : G.role === 'host' ? '¿Salir? Eres el anfitrión: el partido puede cortarse para tus amigos.' : '¿Dejar el partido? Un bot jugará por ti.')) return;
  closePause(); G.paused = false; voiceStop(); G.rep = null; setReplayCam(null); if (cineActive()) { if (G.cineEnd) G.cineEnd(); cineStop(); } const it = $('intro'); if (it) it.remove(); G.introT = 0; G.preCine = false;
  $('hud').classList.add('hide'); if (net) leaveNet(); showMenu();
}

/* ================= teclas globales ================= */
const teclaGlobal = (code, e, act) => {
  audioInit();
  let canPause = false; if ($('pauseM') && code !== 'Escape' && (G.paused || code === 'Enter' || code === 'Space')) return;
  if ((act === 'shoot' || code === 'Enter' || code === 'Space') && cineKind() === 'carrito') { skipCine(); return; }
  if ((act === 'shoot' || code === 'Enter') && G.role !== 'guest' && G.screen === 'match' && !G.loading && G.introT > 0) { endIntro(); return; }
  if ((act === 'shoot' || code === 'Enter' || code === 'Space') && G.rep && G.role !== 'guest') { endReplay(); return; }
  if ((act === 'shoot' || code === 'Enter' || code === 'Space') && G.screen === 'match' && G.m && G.role !== 'guest' && !G.paused) {
    if (G.m.ph === PH.END && G.endT > 1.2 && G.endT < endSec(G.m)) { G.endT = endSec(G.m) - 0.01; return; }
    if (sceneNow() && skipScene(G.m)) return;
  }
  if (act === 'food' && G.screen === 'match' && G.m && G.m.ph === PH.HALF && G.cfg && G.cfg.career) { if (G.role === 'host') buyFood(G.profile.key); else if (G.net) G.net.send({ t: 'food' }); }
  if (numKey(code, act)) return;
  if (act === 'cam' && G.screen === 'match') { const cm = toggleCam(); G.camMode = cm; toast(CAM_NAMES[cm] || '🎥', -1); }
  canPause = G.role === 'solo' || (G.soloCareer && G.m && G.m.ph !== PH.END); // con el partido terminado ya no se pausa: el resultado tiene que anotarse
  if (code === 'Escape' && G.screen === 'match' && !G.loading) { if ($('pauseM')) { if (G.pauseKeys) { G.pauseKeys = false; cancelCapture(); drawPause(); } else closePause(); } else if (G.paused) G.paused = false; else openPause(); }
  else if (code === 'KeyM' && !G.paused && G.screen === 'match') { G.mini = !G.mini; try { localStorage.setItem('crackfc.minimap', G.mini ? '1' : '0'); } catch { /* */ } }
  else if (code === 'Escape' && G.screen !== 'match' && !G.loading) { const b = ['qBack', 'jBack', 'rBack', 'abBack', 'eBack', 'kOk'].map((k) => $(k)).find((el) => el && el.offsetParent); if (b) b.click(); } // Esc = volver
  else if (code === 'KeyM' && G.paused && canPause && G.screen === 'match') exitMatch();
  if (code === 'Enter' && G.news) { if (G.role === 'host') { const b = $('nGo'); if (b) b.click(); } else closeNews(); }
};
setKeyHandler(teclaGlobal);
function leaveNet() { if (G.vote) { clearInterval(G.vote.tm); G.vote = null; } G.clubStore = null; /* una votación abierta no puede comprar después, ya en tu propio club */ if (G.soloCareer) { G.soloCareer = false; G.career = null; G.flash = null; } G.relaying = null; G.relay = null; G.exitTo = null; if (G.net) { try { G.net.close(); } catch { /* */ } G.net = null; } G.guestLobby = null; }

/* ================= bucle ================= */
// Animación extra (cabeza que mira el balón, pasos que no patinan, pisada al frenar, patada con continuación) e interpolación del dibujo.
setAnimHook((f, p, t, dt) => {
  const m = G.m; if (!m || G.screen !== 'match' || p.i > 9) return;
  const st = p.anim, b = m.ball, mp = m.P[p.i];
  if (f.head && (st === 0 || st === 13 || st === 12 || st === 22)) {
    let want = 0;
    if (mp && mp.outT !== 999) { const th = Math.atan2(b.z - f.rz, b.x - f.rx); let d = th - f.rf; d = Math.atan2(Math.sin(d), Math.cos(d)); want = Math.max(-0.75, Math.min(0.75, -d * 0.7)); }
    f.hy = (f.hy || 0) + (want - (f.hy || 0)) * Math.min(1, dt * 9);
    f.head.rotation.y = f.hy;
  }
  const v = Math.hypot(p.vx, p.vz);
});

const IP = { P: [], b: { x: 0, y: 0, z: 0 }, ok: false, tick: -1 };
function ipSave() {
  while (IP.P.length < G.m.P.length) IP.P.push({ x: 0, y: 0, z: 0, f: 0 });
  for (let i = 0; i < G.m.P.length; i++) { const p = G.m.P[i], q = IP.P[i]; q.x = p.x; q.y = p.y || 0; q.z = p.z; q.f = p.f; }
  const b = G.m.ball; IP.b.x = b.x; IP.b.y = b.y; IP.b.z = b.z; IP.ok = true; IP.tick = G.m.tick;
}
function ipApply(a) {
  if (!IP.ok || a <= 0 || a >= 1 || G.m.tick - IP.tick > 1) return null;
  const sv = [];
  for (let i = 0; i < G.m.P.length; i++) {
    const p = G.m.P[i], q = IP.P[i], dx = p.x - q.x, dz = p.z - q.z; sv.push(p.x, p.z, p.f, p.y);
    if (dx * dx + dz * dz > 9) continue;
    p.x = q.x + dx * a; p.z = q.z + dz * a; p.y = q.y + ((p.y || 0) - q.y) * a;
    let df = p.f - q.f; df = Math.atan2(Math.sin(df), Math.cos(df)); p.f = q.f + df * a;
  }
  const b = G.m.ball, qb = IP.b, bx = b.x, by = b.y, bz = b.z, ok = (bx - qb.x) ** 2 + (bz - qb.z) ** 2 < 36;
  if (ok) { b.x = qb.x + (bx - qb.x) * a; b.y = qb.y + (by - qb.y) * a; b.z = qb.z + (bz - qb.z) * a; }
  return () => { for (let i = 0, k = 0; i < G.m.P.length; i++, k += 4) { const p = G.m.P[i]; p.x = sv[k]; p.z = sv[k + 1]; p.f = sv[k + 2]; p.y = sv[k + 3]; } if (ok) { b.x = bx; b.y = by; b.z = bz; } };
}


// lo que ve un invitado en este cuadro: los demás adelantados y sin saltos; tú, avanzado hasta este instante
function guestView(m, now, dt) {
  const p = G.me >= 0 && G.predOn !== false && G.pred && G.pred.on ? m.P[G.me] : null, a = p && p.anim < 1 && G.predT ? Math.min(0.02, Math.max(0, (now - G.predT) / 1000)) * (m.ph === 'play' ? TUNE.pace : 1) : 0;
  const undo = suaveCuadro(G.su, m, p ? G.me : -1, now, dt, G.net ? G.net.base || 0 : 0); if (!undo || !a) return undo;
  const x = p.x, z = p.z, b = m.ball, bx = b.x, bz = b.z, dx = G.pred.vx * a, dz = G.pred.vz * a; p.x += dx; p.z += dz; if (b.owner === G.me) { b.x += dx; b.z += dz; }
  return () => { p.x = x; p.z = z; b.x = bx; b.z = bz; undo(); };
}

// La simulación y la red van en un temporizador propio: siguen aunque la ventana esté minimizada
// (requestAnimationFrame se pausa en segundo plano; el dibujo sí puede pausarse, el partido no).
let last = performance.now(), acc = 0, sendAcc = 0, drawErrs = 0, simLast = performance.now(), simErrs = 0;
const DT = 1 / 60;
function simTick() {
  const now = performance.now();
  const dt = Math.min(1, (now - simLast) / 1000); simLast = now;
  const m = G.m;
  try {
    if (m && G.screen === 'match' && !G.loading) {
      if (!G.paused) voiceTick(m);
      if (cineKind() === 'carrito' && m.ph !== PH.HALF && G.cineEnd) G.cineEnd();
      if (G.role === 'host' || G.role === 'solo') {
        if (G.cupT > 0) { cupGather(m, dt); G.cupT -= dt; if (G.cupT <= 0 && G.cupDone) G.cupDone(); }
        if (G.introT > 0) { if (!G.preCine) G.introT -= dt; if (G.introT <= 0) endIntro(); acc = 0; }
        else if (G.hold > 0) { G.hold -= dt; acc = 0; if (G.hold > 0.8 && G.net && G.net.count() >= m.P.filter((p) => p.ctl).length - 1) G.hold = 0.8; } // relevo: esperar a que entren los demás
        else if (G.rep) { acc = 0; } // repetición: el partido espera
        else if (!G.paused) {
          acc += dt; let n = 0;
          while (acc >= DT && n++ < 70) {
            if (G.me >= 0 && !G.away) Object.assign(m.P[G.me].in, camInput());
            ipSave();
            step(m, DT); dtTick(m);
            if (m.ev.length) { const evs = m.ev.splice(0); for (const e of evs) handleEvent(e); if (G.role === 'host' && G.net) G.netBuf.push(...evs); }
            acc -= DT;
          }
          if (acc > DT * 70) acc = 0;
        }
        if (G.role === 'host' && G.net) {
          sendAcc += dt; const medio = sendAcc >= 1 / 60 - 0.004 && !G.medio && G.net.count();
          if (medio && sendAcc < 1 / 30 - 0.004) { G.medio = true; if (!m.ev.length) { const sl = snapshot(m); sl.sd = (G.cfg.seed >>> 0) % 65536; sl.ht = Math.round(performance.now()); G.net.sendLite(sl); } } // 60 fotos por segundo a quien tiene canal rápido
          if (sendAcc >= 1 / 30 - 0.004) { G.medio = false;
            sendAcc = Math.min(0.02, Math.max(-0.01, sendAcc - 1 / 30)); // parejo: lo que sobra cuenta para el próximo envío
            stAcc += 1 / 30; sigAcc += 1 / 30;
            const k = m.ph + '/' + m.half + '/' + m.sc.join('-') + '/' + (m.golden ? 1 : 0);
            if (G.net.count() && (stAcc >= 2 || k !== G.stKey)) { stAcc = 0; G.stKey = k; G.net.broadcast({ t: 'st', d: packMatch(m), sc: G.scorers }); } // copia completa para el relevo
            if (m.ev.length) { const ex = m.ev.splice(0); for (const e of ex) handleEvent(e); G.netBuf.push(...ex); } // avisos que nacen fuera del partido (encebollado, táctica): antes se perdían
            m.ev = G.netBuf.slice(-120); G.netBuf = []; const sn = snapshot(m); sn.sd = (G.cfg.seed >>> 0) % 65536; sn.ht = Math.round(performance.now()); G.net.sendSnap(sn);
            if (sigAcc >= 1) { sigAcc = 0; sigHost(); }
          }
        }
        if (m.ph === PH.END) { G.endT += dt; const es = endSec(m); if (G.endT > es && G.endT - dt <= es) matchOver(); }
      } else if (G.role === 'guest') {
        const inp = camInput(); if (G.away) inp.aw = 1; const s = JSON.stringify(inp);
        if (s !== G.lastInp) G.inRep = 3; if (G.inRep > 0 || now - G.lastSent > 80) { G.net && G.net.fast({ t: 'in', ...inp }); G.inRep = Math.max(0, (G.inRep | 0) - 1); G.lastInp = s; G.lastSent = now; } // cada cambio va tres veces: si una se pierde, llega la otra
        G.ping = G.net ? G.net.rtt : 0;
        if (G.introT > 0) { if (!G.preCine) G.introT -= dt; if (G.introT <= 0 || hostStarted(G.m)) endIntro(); }
        if (G.cupT > 0) { G.cupT -= dt; if (G.cupT <= 0 && G.cupDone) G.cupDone(); }
        if (G.m && G.me >= 0 && G.pred && G.predOn !== false && !(G.m.P[G.me].outT > 0)) { predStep(G.pred, G.m, G.me, inp, G.net ? G.net.base || 0 : 0, Math.min(0.05, dt)); G.predT = now; predApply(G.pred, G.m, G.me); }
      }
    }
    simErrs = 0;
  } catch (e) {
    simErrs++; window.__log('sim: ' + e.message);
    if (simErrs > 20) { simErrs = -1e9; showErr('El partido se trabó: ' + e.message, e.stack); }
  }
}
setInterval(() => { if (G.rep && performance.now() / 1000 - G.rep.t0 > G.rep.dur + 0.6) endReplay(); }, 250); // por si la ventana está minimizada
setInterval(simTick, 1000 / 60);
// Con la pestaña oculta el navegador deja el reloj normal en 1 golpe por segundo y el partido les iría a saltos a todos.
// Un reloj en segundo plano (worker) no se frena: solo se usa mientras la pestaña está oculta.
try {
  const w = new Worker(URL.createObjectURL(new Blob(['let t=0;onmessage=(e)=>{clearInterval(t);t=0;if(e.data)t=setInterval(()=>postMessage(0),16)}'], { type: 'text/javascript' })));
  w.onmessage = () => { if (document.hidden) simTick(); };
  const vis = () => w.postMessage(document.hidden ? 1 : 0); document.addEventListener('visibilitychange', vis); vis();
} catch (e) { window.__log('reloj: ' + e.message); }
// si te vas a otra pestaña más de un momento, un bot juega por ti hasta que vuelvas
function setAway(v) {
  if (!!G.away === v) return; G.away = v;
  if (G.screen !== 'match' || !G.m) return;
  if (G.role === 'solo') { if (v && G.introT <= 0 && !G.loading && G.m.ph !== PH.END) openPause(); return; }
  if (G.soloCareer) { if (v && G.m.ph !== PH.END) { if (G.loading) G.paused = true; else openPause(); } return; } // también en la carga y la presentación: nadie juega por ti
  const p = G.m.P[G.me]; if (G.role === 'host' && p) { if (v) toBot(p); else { p.human = true; alignIn(p, readInput()); } }
}
document.addEventListener('visibilitychange', () => { clearTimeout(G.awT); if (document.hidden) G.awT = setTimeout(() => setAway(document.hidden), 1200); else setAway(false); });
// en celular el sonido solo se puede encender al levantar el dedo (pointerup)
const firstGesture = (e) => { audioInit(); updateMusic(); if (e && e.type === 'pointerdown' && e.pointerType !== 'mouse') return; for (const k of ['pointerdown', 'pointerup', 'keydown']) window.removeEventListener(k, firstGesture, true); };
for (const k of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(k, firstGesture, true);
// el menú principal también se maneja con las flechas y Enter, como en consola
window.addEventListener('keydown', (e) => {
  if (G.screen !== 'menu' || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
  const bs = [...ui.querySelectorAll('.menu-btns button')]; if (!bs.length) return;
  const i = bs.indexOf(document.activeElement), d = e.key === 'ArrowDown' ? 1 : -1;
  bs[i < 0 ? 0 : (i + d + bs.length) % bs.length].focus(); sfx('click', 0.2);
}, true);
// clic de botones del menú
document.addEventListener('click', (ev) => { const b = ev.target && ev.target.closest && ev.target.closest('button'); if (b && !b.disabled) sfx(b.classList.contains('upb') ? 'ok' : 'click', b.classList.contains('upb') ? 0.6 : 0.35); }, true);
// ===== celular =====
// guía y ajustes de los botones táctiles: sale sola la primera vez (contra bots) y después desde el menú o la pausa
function guiaTactil(cierra) {
  if ($('tGuia')) return; const el = document.createElement('div'); el.id = 'tGuia'; el.className = 'tguia';
  el.innerHTML = `<div class="panel"><h2>Así se juega con el dedo</h2><ul><li><b>Palanca</b>: muévete. Llévala a fondo para correr</li><li><b>TIRO</b>: un toque = raso. Mantén = más fuerte y alto</li><li><b>PASE</b>: un toque = corto. Mantén = largo</li><li><b>REGATE</b>: esquiva al que te marca</li><li><b>PICA</b>: tu compañero corre al hueco</li><li><b>Sin balón</b>: cambian a QUITAR, BARRIDA y PRESIÓN</li></ul><h3>Tus botones</h3>${ajustesHTML()}<div class="row"><button id="tgOk" style="flex:1">¡LISTO!</button></div></div>`;
  document.body.appendChild(el); ligaAjustes(el); $('tgOk').onclick = () => { el.remove(); try { localStorage.setItem('crackfc.guia', '1'); } catch { /* */ } if (cierra) cierra(); };
}
let guiaVista = (() => { try { return localStorage.getItem('crackfc.guia') === '1'; } catch { return true; } })();
// el teléfono avisa cuando se puede instalar como app (Android); en iPhone se hace desde Compartir
const INST = window.__inst || (window.__inst = { ev: null, ios: false }); INST.ios = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); INST.ev = e; if (esTactil() && G.screen === 'menu' && !$('mInst')) showMenu(); });
initTactil({
  tecla: (code, act) => teclaGlobal(code, null, act), num: (n) => { numKey('Digit' + n, null); const x = $('hNum'); if (x) x.classList.add('hide'); },
  dt: () => { const x = $('hNum'); if (!x) return; if (canNum() && x.classList.contains('hide')) numHint('Grítale al DT', GRITOS.map((g) => g.name), 5000); else x.classList.add('hide'); },
  // si te llaman o cambias de app jugando solo, el partido queda en pausa
  fondo: () => { if (G.screen === 'match' && G.m && !G.loading && mayPause() && !G.paused && G.m.ph !== PH.END && !(G.introT > 0)) openPause(); },
  // botón atrás: true = ya se atendió dentro del juego
  atras: () => {
    if ($('tGuia')) { $('tgOk').click(); return true; } if (G.screen === 'match') { if (!G.loading) teclaGlobal('Escape', null, null); return true; } if (G.screen === 'menu') return false;
    if (G.screen === 'estadio' && G.est) { G.est.atras(); return true; }
    if (G.screen === 'lobby') { toast('Usa «Volver al menú» para salir de la sala', -1); return true; }
    const b = [...document.querySelectorAll('#ui button')].find((x) => x.offsetParent && /^(←\s*)?(Volver|Cancelar)/.test(x.textContent.trim())); if (b) { b.click(); return true; } return false;
  },
  cambio: () => { if (G.screen === 'menu') showMenu(); const c = $('hCtl'); if (c) c.innerHTML = CONTROLS_HTML(); },
});
function tactilCuadro() {
  if (!esTactil()) return; const m = G.m, en = G.screen === 'match' && !!m && !G.loading, b = en && m.ball, me = en && m.P[G.me], o = b && (b.owner >= 0 ? m.P[b.owner] : b.lastTouch >= 0 ? m.P[b.lastTouch] : null);
  const juega = en && !!me && !(G.introT > 0) && !G.rep && !G.paused && !$('pauseM') && !G.news && !cineActive() && !sceneNow() && ![PH.END, PH.GOAL, PH.HALF].includes(m.ph);
  if (juega && !guiaVista && mayPause() && m.ph === PH.PLAY && !m.drill) { guiaVista = true; G.paused = true; guiaTactil(() => { G.paused = false; }); }
  const pc = me ? (me.chg === 1 ? me.chgT : me.chg === 2 ? clamp((me.chgT - 0.22) / 0.6, 0, 1) : -1) : -1;
  cuadroTactil(juega, { fuerza: pc >= 0 ? [me.chg === 1 ? 'shoot' : 'pass', pc, strengthColor(pc)] : null, partido: en && !(G.introT > 0) && !$('pauseM') && !G.news && m.ph !== PH.END, ataca: !me || !o || o.t === me.t, arq: me && me.role === 'POR' ? (b.owner === me.i && b.hold ? 2 : (!o || o.t !== me.t) && Math.abs(me.x) > 26 ? 1 : 0) : 0, dt: juega && canNum(), medio: en && m.ph === PH.HALF && !!(G.cfg && G.cfg.career) });
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now; const t = now / 1000;
  const m = G.m;
  tactilCuadro();
  if (G.loading) return; // tapado por la pantalla de carga
  try {
    replayRecord(m, t);
    if (G.repGoal && (!m || (m.ph !== PH.GOAL && t > G.repGoal.at + 1))) G.repGoal = null;
    if (G.rep) { const rm = replayFrame(m, t); if (rm) { draw(rm, dt * G.rep.speed, t, G.me, { smooth: false, showBots: true }); drawErrs = 0; return; } }
    if (m && G.screen === 'match') { updateHud(); if (!G.paused && !G.rep) momFrame(m, dt, () => crowd(0.35, 6), () => { tone(62, 40, 0.13, 'sine', 0.3); setTimeout(() => tone(55, 36, 0.12, 'sine', 0.22), 170); }); } sceneUi();
    if (G.screen === 'match' && m && (G.miniF = (G.miniF | 0) + 1) % 2 === 0) drawMini(m); // minimapa a 30 cuadros: suficiente y ahorra
    const undoIp = (m && G.screen === 'match' && (G.role === 'host' || G.role === 'solo') && !G.paused && G.introT <= 0) ? ipApply(acc / DT) : m && G.screen === 'match' && G.role === 'guest' && G.su && G.suM === m ? guestView(m, now, dt) : null;
    try { draw(G.screen === 'match' ? m : null, dt, t, G.me, { fino: G.role === 'guest' && !!undoIp, cheer: m && m.ph === PH.GOAL, follow: G.me >= 0 ? G.me : null, showBots: true, inp: G.screen === 'match' ? camInput() : null }); } finally { if (undoIp) undoIp(); }
    drawErrs = 0;
  } catch (e) {
    drawErrs++; window.__log('frame: ' + e.message);
    if (drawErrs > 30) { drawErrs = -1e9; showErr('El juego se trabó dibujando: ' + e.message, e.stack); }
  }
}

/* ================= arranque ================= */
try {
  if (esCelular()) setCelular(); initRender($('gl'), $('labels'));
  try { setQuality(localStorage.getItem('crackfc.gfx') || suggestQuality()); setFilter(localStorage.getItem('crackfc.filter') || 'retro'); } catch { /* */ }
  G.profile = loadProfile();
  window.__booted = true; { const b = $('boot'); if (window.__bootP) window.__bootP(1, '¡Listo!', ''); if (b) { b.id = ''; b.classList.add('out'); setTimeout(() => b.remove(), 400); } }
  if (!G.profile) showEditor(true); else showMenu();
  requestAnimationFrame(frame);
  window.__G = G; // para pruebas
} catch (e) { window.__bootErr && window.__bootErr(e.message); throw e; }
