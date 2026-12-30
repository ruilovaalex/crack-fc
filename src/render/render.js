// Escena 3D (three.js): estadio, porterías, público, balón y 10 muñecos personalizables.
import { celebrate, resetJoints, grab, fade, startFade, festKind } from './pose.js';
import { suave } from './suave.js';
import { PALOS, esNocturna } from '../career/sede.js';
import { LUCES } from './sede3d.js';
import { faseVieja } from './balon.js';
import { cuerpo, mezcla, cargarFisica, pasoFisica, apunta, cuerpoVivo, avisoRegate, avisoGolpe } from './fisica.js';
import { pickKick, kickPose, mirror, footTo, groundShift, floorFix, pickFall, fallPose, fallAir, slideUp, risePose, react, reactPose, gait, gaitLen, trick, TRICK, footwork, addFeet, plantLeg } from './moves.js';
import * as THREE from '../../vendor/three.module.js';
import { L, WD, GW, GHT, GD, BR, clamp } from '../sim/const.js';
import { Red, palos } from './red.js';
import { cruce, vuelco, alza, ATRAS } from '../sim/tiro.js';
import { TUNE } from '../sim/tune.js';
import { buildFigure, PATTERNS } from './figure.js';
import { buildVenue, disposeVenue } from './stadium.js';
import { initFx, fxFrame, trailColor } from './fx.js';
import { vidaSet, vidaFrame, vidaFlash, vidaCaps } from './vida.js';
export { vidaFlash, vidaCaps };
import { initAim, aimFrame } from './aim.js';
import { sale } from './entrada.js';
import { salidaIni, salidaFrame, salidaFin } from './salida.js';
import { penaltyTaker } from '../sim/match.js';
import { initCine, cineFrame } from './cine.js';
import { cupModel } from './cups.js';
import { gateModel, flares, dogModel, droneModel } from './props.js';
import { sceneFrame, sceneCard } from './scenes.js';
import { nameLook, dtOf } from '../data/caras.js';
import { bandaReset, bandaFrame, bandaEvent, bandaHide, bandaFigs } from './banda.js'; export { bandaEvent };
import { sceneNow } from './scenes.js'; export { sceneNow, sceneGoal, sceneReset } from './scenes.js';
import { present, precompile, setSmooth, FILTERS, setFilter, getFilter } from './look.js';
export { FILTERS, setFilter, getFilter };
export { cineStart, cineStop, cineReact, cineGalaNext, cineActive, cineKind } from './cine.js';

const penCam = new THREE.Vector3(0, 27, 30); let rodX = 0, rodZ = 0; const rodQ = new THREE.Quaternion(), rodV = new THREE.Vector3();
let penOn = false, penHold = 0, penLast = -1, penVe = false, penT = 0, penG = 1; export const penalVista = () => penVe; // penVe: la cámara del penal está puesta
let renderer, scene, camera, sun, hemi, canvas, venue = null, sunOff = [-18, 40, 24];
let ballOfX = 0, ballOfZ = 0, ballMesh, ballShadow, trail, trailPos, crowd, crowdBase = [], conf, confGeo, confPos, confVel, confLife = 0;
let blobT = null; const softDot = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }; // sombra suave bajo los pies (compartida)
const figs = []; const blobs = []; const rings = [];
let labelsEl, labelEls = [];
let ref = null, refCard = null; const refS = { x: 0, z: -7, vx: 0, vz: 0, f: 0, cardT: 0, ci: -1, pointT: 0 };
// calidad gráfica: baja (PC básica) / media / alta
let GFX = 'media', skyDome = null, pmrem = null, envRT = null, nets = {}, netMats = {}, prints = null, printI = 0, printOn = false;
const QUAL = { baja: { pr: 1, sh: 0 }, media: { pr: 1.5, sh: 2048 }, alta: { pr: 2, sh: 4096 } };
// CELULAR: la pantalla es chica pero muy nítida (más puntos por centímetro), así que se dibuja con más nitidez y sombras más livianas; la cámara normal se acerca un poco
let CEL = false; export function setCelular() { CEL = true; QUAL.baja = { pr: 1.25, sh: 0 }; QUAL.media = { pr: 1.75, sh: 1024 }; QUAL.alta = { pr: 2.25, sh: 2048 }; }
export function setQuality(q) {
  GFX = QUAL[q] ? q : 'media'; if (!renderer) return GFX;
  setSmooth(GFX === 'alta' ? 4 : 2); const Q = QUAL[GFX];
  dynPR = Math.min(devicePixelRatio || 1, Q.pr); renderer.setPixelRatio(dynPR); perfT = 0; perfN = 0;
  setPerf(CEL && GFX === 'media' ? 2 : 0); // en celular solo los jugadores hacen sombra
  renderer.shadowMap.type = GFX === 'alta' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; renderer.shadowMap.needsUpdate = true;
  if (Q.sh && sun.shadow.mapSize.x !== Q.sh) { sun.shadow.mapSize.set(Q.sh, Q.sh); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  dispatchEvent(new Event('resize'));
  return GFX;
}
// en baja no hay filtro, así que el lienzo se encarga del suavizado (solo se puede elegir al arrancar)
function lowStart() { try { return localStorage.getItem('crackfc.gfx') === 'baja'; } catch { return false; } }
export function getQuality() { return GFX; }
// resolución automática: si la PC no llega a ~50 cuadros por segundo, baja la resolución de a poco (y la sube cuando sobra)
let dynPR = 1, perfT = 0, perfN = 0;
let prHold = 0, prFrom = 0, prFps = 0, prFail = 0;
// CALIDAD AUTOMÁTICA: si ni con menos nitidez llega, afloja lo que menos se nota: 1 sombras a medio ritmo · 2 solo los jugadores hacen sombra y de menor detalle · 3 sin sombras
let perfLv = 0, shTick = 0;
export function perfLevel(n) { if (Number.isInteger(n)) setPerf(n); return perfLv; }
function setPerf(n) {
  perfLv = clamp(n, 0, 3); if (!renderer || !sun) return; const Q = QUAL[GFX], sz = perfLv >= 2 ? Math.min(1024, Q.sh) : Q.sh;
  sun.castShadow = Q.sh > 0 && perfLv < 3; if (Q.sh && sun.shadow.mapSize.x !== sz) { sun.shadow.mapSize.set(sz, sz); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  renderer.shadowMap.autoUpdate = perfLv === 0; renderer.shadowMap.needsUpdate = true; if (venue) venueShadow(venue.group);
}
function venueShadow(g) { g.traverse((o) => { if (!o.isMesh) return; if (o.userData.sh0 == null) o.userData.sh0 = o.castShadow; o.castShadow = o.userData.sh0 && perfLv < 2; }); }
// primera vez en esta PC: si dibuja sin tarjeta gráfica, arranca en baja
export function suggestQuality() {
  try { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), n = String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''); return /swiftshader|llvmpipe|basic render|software/i.test(n) || ((navigator.deviceMemory || 8) <= (CEL ? 3 : 2)) ? 'baja' : 'media'; } catch { return 'media'; }
}
function autoRes(dt) {
  if (typeof document !== 'undefined' && (document.hidden || !document.hasFocus())) { perfT = 0; perfN = 0; return; } // sin foco el navegador va más lento a propósito
  if (!renderer || dt <= 0 || dt > 0.25) return;
  perfT += dt; perfN++;
  if (perfT < 1.5) return;
  const fps = perfN / perfT; perfT = 0; perfN = 0;
  const max = Math.min(devicePixelRatio || 1, QUAL[GFX].pr), min = Math.min(max, 0.6);
  let pr = dynPR; if (prHold > 0) { prHold--; return; }
  if (fps < 45 && perfLv < (fps < 27 ? 3 : 2) && GFX !== 'baja' && (dynPR <= min + 0.001 || prFail >= 1)) { setPerf(perfLv + 1); prHold = 2; return; }
  if (fps < 48) {
    // si bajar la nitidez no dio más cuadros, el freno es otro (ventana sin foco, pantalla de 30 Hz, procesador): se devuelve la imagen nítida
    if (prFrom && fps < prFps * 1.07) prFail++; else prFail = 0;
    if (prFail >= 2) { pr = prFrom; prFrom = 0; prFail = 0; prHold = 14; }
    else { if (!prFrom) prFrom = dynPR; prFps = fps; pr = Math.max(min, dynPR - (fps < 35 ? 0.2 : 0.1)); }
  } else { prFrom = 0; prFail = 0; if (fps > 58 && dynPR < max) pr = Math.min(max, dynPR + 0.05); }
  if (Math.abs(pr - dynPR) > 0.001) { dynPR = pr; renderer.setPixelRatio(pr); dispatchEvent(new Event('resize')); }
}
// cielo con degradado (y su reflejo suave en balón y camisetas)
function skyColors(hex, night) {
  const c = new THREE.Color(hex), hsl = {}; c.getHSL(hsl);
  const top = new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.1), hsl.l * (night ? 0.5 : 0.62));
  const hor = new THREE.Color().setHSL(hsl.h, hsl.s * 0.75, Math.min(0.92, hsl.l * (night ? 1.9 : 1.22) + 0.05));
  return [top, hor];
}
function setSky(hex, night) {
  const [top, hor] = skyColors(hex, night);
  if (!skyDome) {
    const geo = new THREE.SphereGeometry(260, 32, 16), col = new Float32Array(geo.attributes.position.count * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    skyDome = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); skyDome.renderOrder = -10; skyDome.frustumCulled = false; scene.add(skyDome);
  }
  const pos = skyDome.geometry.attributes.position, col = skyDome.geometry.attributes.color, tc = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 260; const k = Math.pow(Math.max(0, y), 0.55); tc.copy(hor).lerp(top, k); if (y < 0) tc.copy(hor).multiplyScalar(0.85); col.setXYZ(i, tc.r, tc.g, tc.b); }
  col.needsUpdate = true;
  // reflejo ambiental (solo media/alta)
  if (GFX !== 'baja') {
    try {
      if (!pmrem) pmrem = new THREE.PMREMGenerator(renderer);
      const es = new THREE.Scene(); const d2 = skyDome.clone(); d2.material = skyDome.material; es.add(d2);
      const gnd = new THREE.Mesh(new THREE.CircleGeometry(250, 16), new THREE.MeshBasicMaterial({ color: venue ? venue.env.outer : '#1a4a22' })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -1; es.add(gnd);
      if (envRT) envRT.dispose(); envRT = pmrem.fromScene(es, 0.04); scene.environment = envRT.texture; gnd.geometry.dispose(); gnd.material.dispose();
    } catch (er) { console.warn('env', er); scene.environment = null; }
  } else scene.environment = null;
}
let clasOn = false; const clas = { x: 0, z: 0, h: 17 }; // cámara clásica: alta, inclinada y pegada a la jugada
const cineOnly = (p) => p.outT > 0; const ver = { x: 0, z: 0, D: 1, on: false }; let camMode = 5, cx = 0, shakeAmt = 0, preview = null;
const tmpM = new THREE.Matrix4(), tmpV = new THREE.Vector3();
const trailHist = [];

const mkTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const MAT = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 });

// DISEÑOS DE PELOTA: cambian según el partido y siempre contrastan con la cancha (con lluvia, niebla o noche va una fosforescente)
const pent = (c, x, y, r) => { c.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); };
const SPOTS = [[60, 60], [200, 40], [340, 80], [460, 60], [120, 180], [260, 190], [400, 180], [20, 200]];
const waves = (c, w, h, cols, lw) => cols.forEach((col, i) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let x = -8; x <= w + 8; x += 8) c.lineTo(x, h * (0.3 + 0.4 * i / Math.max(1, cols.length - 1)) + Math.sin(x / w * Math.PI * 6 + i * 2) * h * 0.13); c.stroke(); });
export const BALLS = {
  clasica: ['#ffffff', (c) => { c.fillStyle = '#111'; SPOTS.forEach(([x, y]) => pent(c, x, y, 27)); }],
  estrella: ['#ffffff', (c) => { c.fillStyle = '#1b2f8f'; SPOTS.forEach(([x, y]) => { c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * 0.6283 - 1.57, r = k % 2 ? 14 : 34; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); }); }],
  ondas: ['#ffffff', (c, w, h) => waves(c, w, h, ['#e11d2e', '#1546d6', '#f6b800'], 17)],
  roja: ['#ffffff', (c, w, h) => { c.fillStyle = '#e1121f'; for (let i = 0; i < 6; i++) c.fillRect(i * w / 6, 0, w / 12, h); c.fillStyle = '#fff'; c.fillRect(0, h * 0.44, w, h * 0.12); }],
  naranja: ['#ff6a00', (c) => { c.fillStyle = '#1a0d00'; SPOTS.forEach(([x, y]) => pent(c, x, y, 24)); }],
  amarilla: ['#ffe81a', (c, w, h) => waves(c, w, h, ['#1b1f6b', '#1b1f6b'], 15)],
  rosa: ['#ff2f92', (c, w, h) => { waves(c, w, h, ['#ffffff', '#ffffff'], 20); c.fillStyle = '#2b0a3d'; SPOTS.forEach(([x, y]) => pent(c, x, y, 13)); }],
  azul: ['#1d5bff', (c) => { c.fillStyle = '#fff'; SPOTS.forEach(([x, y]) => pent(c, x, y, 29)); }],
};
export function ballFor(cfg) {
  const s = (cfg && cfg.seed) >>> 0, v = (cfg && cfg.venue && cfg.venue.type) || 'grande', arena = v === 'tierra' || v === 'playa', bad = cfg && (cfg.night || cfg.weather === 'rain' || cfg.weather === 'fog');
  const L2 = arena ? (bad ? ['rosa', 'azul'] : ['clasica', 'rosa', 'azul', 'ondas']) : bad ? ['naranja', 'rosa', 'amarilla'] : v === 'mundial' || (cfg && cfg.knockout) ? ['estrella', 'ondas', 'roja', 'amarilla'] : ['clasica', 'clasica', 'naranja', 'amarilla', 'rosa', 'roja', 'ondas', 'estrella'];
  return L2[((Math.imul(s ^ 0x5bd1e995, 0x9e3779b1) >>> 0) >>> 12) % L2.length];
}
const ballTexs = {};
function ballSkin(k) { const B = BALLS[k] || BALLS.clasica; return ballTexs[k] || (ballTexs[k] = mkTex(512, 256, (c, w, h) => { c.fillStyle = B[0]; c.fillRect(0, 0, w, h); B[1](c, w, h); })); }

export function initRender(cv, labels) {
  canvas = cv; labelsEl = labels;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: lowStart(), powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; // color de transmisión de TV
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#0a1830'); scene.fog = new THREE.Fog('#0a1830', 80, 170);
  camera = new THREE.PerspectiveCamera(42, 1, 0.5, 320);
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  hemi = new THREE.HemisphereLight('#bcd8ff', '#1a4a22', 1.5); scene.add(hemi);
  sun = new THREE.DirectionalLight('#fff3d6', 2.6); sun.position.set(-18, 40, 24); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 32, bottom: -32, near: 5, far: 130 }); sun.shadow.bias = -0.0004;
  scene.add(sun); scene.add(sun.target);
  cargarFisica(); // en segundo plano: si no carga, quedan las caídas de antes
  initCine({ renderer, env: () => envRT && envRT.texture, present: (s, c) => present(renderer, s, c, GFX !== 'baja'), buildFigure, animFig: (...x) => animFig(...x), botLook: (sd) => botLook(sd) });

  // porterías
  const white = paloM = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.4 });
  for (const side of [1, -1]) { const red = nets[side] = new Red(side); netMats[side] = [red.mat]; scene.add(palos(side, white), red.malla); }

  // balón
  const ballTex = ballSkin('clasica');
  ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BR * 1.15, 24, 16), new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.4 })); ballMesh.castShadow = true; scene.add(ballMesh);
  ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.38, 16), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.35, depthWrite: false })); ballShadow.rotation.x = -Math.PI / 2; ballShadow.position.y = 0.02; scene.add(ballShadow);
  trailPos = new Float32Array(18 * 3); const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  trail = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 })); trail.frustumCulled = false; scene.add(trail);

  // confeti
  const CN = 360; confPos = new Float32Array(CN * 3); confVel = new Float32Array(CN * 3); const confCol = new Float32Array(CN * 3);
  confGeo = new THREE.BufferGeometry(); confGeo.setAttribute('position', new THREE.BufferAttribute(confPos, 3)); confGeo.setAttribute('color', new THREE.BufferAttribute(confCol, 3));
  conf = new THREE.Points(confGeo, new THREE.PointsMaterial({ size: 0.35, vertexColors: true })); conf.frustumCulled = false; conf.visible = false; scene.add(conf);
  { const pg = new THREE.CircleGeometry(0.14, 7); pg.scale(1.7, 1, 1); pg.rotateX(-Math.PI / 2);
    prints = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ color: '#2a1806', transparent: true, opacity: 0.38, depthWrite: false }), 360);
    prints.count = 0; prints.frustumCulled = false; prints.renderOrder = 1; scene.add(prints); }
  try { // ÁRBITRO: corre detrás de la jugada y saca tarjetas
    ref = buildFigure({ jersey: '#141414', jersey2: '#f5c542', shorts: '#111111', socks: '#111111', pattern: 'hombros', num: 0, crest: '', look: { skin: '#a86b3c', hair: 1, hairC: '#111111', body: 1, height: 1, boots: '#111111' } });
    ref.root.visible = false; ref.rx = 0; ref.rz = -7; ref.rf = 0; scene.add(ref.root);
    refCard = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.01), new THREE.MeshBasicMaterial({ color: '#ffd400' })); refCard.position.set(0, -0.38, 0); refCard.visible = false;
    (ref.armR.fore || ref.armR).add(refCard);
  } catch (er) { console.warn('arbitro', er); ref = null; }
  initFx(scene);
  initAim(scene);
  setVenue({ type: 'grande', seed: 7 });
}

// Cambia el estadio (solo visual). spec = { type, home, away, seed }
// CLIMA (solo visual): lluvia con gotas que caen y cielo oscuro, o neblina espesa
let rain = null, rainPos = null, rainOn = false;
const RAIN_N = 1400;
function buildRain() {
  const g = new THREE.BufferGeometry(); rainPos = new Float32Array(RAIN_N * 6);
  for (let i = 0; i < RAIN_N; i++) { const x = (Math.random() - 0.5) * 90, y = Math.random() * 32, z = (Math.random() - 0.5) * 70; rainPos.set([x, y, z, x + 0.06, y + 0.7, z], i * 6); }
  g.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#b9cce6', transparent: true, opacity: 0.45 }));
  rain.frustumCulled = false; rain.visible = false; scene.add(rain);
}
function rainFrame(dt) {
  if (!rain || !rainOn) return;
  const sp = 26 * Math.min(dt, 0.05);
  for (let i = 0; i < RAIN_N; i++) {
    const o = i * 6; rainPos[o + 1] -= sp; rainPos[o + 4] -= sp; rainPos[o] -= sp * 0.08; rainPos[o + 3] -= sp * 0.08;
    if (rainPos[o + 1] < 0) { const x = (Math.random() - 0.5) * 90, y = 28 + Math.random() * 4, z = (Math.random() - 0.5) * 70; rainPos[o] = x; rainPos[o + 1] = y; rainPos[o + 2] = z; rainPos[o + 3] = x + 0.06; rainPos[o + 4] = y + 0.7; rainPos[o + 5] = z; }
  }
  rain.geometry.attributes.position.needsUpdate = true;
}
// el perrito que invade la cancha (modelo en props.js)
let dogG = null, dogM = null, droneM = null;
function dogFrame(m, t, dt) {
  if (!m || !m.dog) { if (dogG) dogG.visible = false; return; }
  if (!dogM) { dogM = dogModel(); dogG = dogM.root; scene.add(dogG); }
  const d = m.dog, u = dogG.userData; if (!dogG.visible || d.t < 0.1) { u.px = d.x; u.pz = d.z; u.v = 0; u.new = 1; } dogG.visible = true;
  const mx = d.x - u.px, mz = d.z - u.pz, v = Math.min(12, Math.hypot(mx, mz) / Math.max(dt, 1e-3)); u.px = d.x; u.pz = d.z; u.v += (v - u.v) * Math.min(1, dt * 10); dogG.position.set(d.x, 0, d.z);
  if (v > 0.3) { let df = -Math.atan2(mz, mx) - dogG.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); dogG.rotation.y += df * (u.new ? 1 : Math.min(1, dt * 14)); u.new = 0; }
  dogM.tick(t, dt, u.v, u.v < 0.5);
}
// foto: renderiza este cuadro y devuelve la imagen
export function snapshotJPG() { try { present(renderer, scene, camera, GFX !== 'baja'); return canvas.toDataURL('image/jpeg', 0.88); } catch { return null; } }
// foto del muñeco en 3D con fondo transparente (tienda y ficha del jugador); se guarda para no dibujarla otra vez
const cards = new Map();
export function playerCard(o, w = 260, h = 380, bust = false) {
  const key = JSON.stringify([o, w, h, bust]); if (cards.has(key)) return cards.get(key);
  let f = null, rt = null, url = null;
  const oldT = renderer.getRenderTarget(), oldA = renderer.getClearAlpha(), oldC = renderer.getClearColor(new THREE.Color());
  try {
    const sc = new THREE.Scene(); sc.environment = envRT ? envRT.texture : null;
    sc.add(new THREE.HemisphereLight('#dcecff', '#5a5a48', 1.5)); const d = new THREE.DirectionalLight('#fff3dc', 2.6); d.position.set(2, 3, 4); sc.add(d);
    f = buildFigure(o); f.root.rotation.y = -Math.PI / 2 + 0.42; sc.add(f.root);
    for (let i = 0; i < 40; i++) animFig(f, fakeCard, i / 30, 1 / 30);
    f.root.position.set(0, 0, 0); f.root.rotation.y = -Math.PI / 2 + 0.42;
    const cam = new THREE.PerspectiveCamera(24, w / h, 0.1, 30), y = bust ? 1.55 : 0.95; cam.position.set(0, y + 0.1, bust ? 2.1 : 5.2); cam.lookAt(0, y, 0);
    rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 });
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam);
    const px = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, h, px);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), im = c.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = ((h - 1 - j) * w + i) * 4, b = (j * w + i) * 4; for (let k = 0; k < 3; k++) im.data[b + k] = 255 * Math.pow(px[a + k] / 255, 1 / 2.2); im.data[b + 3] = px[a + 3]; }
    c.putImageData(im, 0, 0); url = cv.toDataURL('image/png');
  } catch (e) { console.warn('ficha', e); } finally {
    renderer.setRenderTarget(oldT); renderer.setClearColor(oldC, oldA); if (rt) rt.dispose(); if (f) disposeFig(f);
  }
  if (url) { if (cards.size > 14) cards.delete(cards.keys().next().value); cards.set(key, url); }
  return url;
}
const fakeCard = { i: 0, vx: 0, vz: 0, anim: 8, celeb: 12, chgT: 0, runPh: 0 };
// ===== EVENTOS ESPECIALES EN 3D: novia, dron + utilero, abuelito, apagón =====
let gfFig = null, heart = null, droneG = null, utilFig = null, gpFig = null, gpT = 0, gpDur = 2.4, phones = null, lightK = 1, baseSun = 2.6, baseHemi = 1.5;
const emojiTex = (ch) => mkTex(128, 128, (c) => { c.font = '96px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, 64, 70); });
function personFig(o) { const f = buildFigure(o); f.root.visible = false; scene.add(f.root); return f; }
function fakeP(i, vx, vz, anim) { return { i, vx, vz, anim, chgT: 0, runPh: 0, celeb: 0 }; }
function gfFrame(m, t, dt) {
  if (!m || !m.gf || !figs[m.gf.i]) { if (gfFig) gfFig.root.visible = false; if (heart) heart.visible = false; return; }
  if (!gfFig) gfFig = personFig({ jersey: '#c2476f', jersey2: '#c2476f', shorts: '#2f4a6d', socks: '#2f4a6d', pattern: 'liso', num: 0, crest: '', look: { skin: '#d9a273', hair: 7, hairC: '#4a2a18', wide: 8, tall: 30, mus: 5, legs: 25, fem: 1, lip: '#b5343f', pants: '#2f4a6d', mouth: 1, eyes: 2, eyeC: '#5a3a1c', beard: 0, boots: '#f4f4f4', acc: 0, sleeve: 0, chain: 1 } });
  if (!heart) { heart = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex('💋'), transparent: true, depthWrite: false })); heart.scale.set(1.4, 1.4, 1); scene.add(heart); }
  const s = figs[m.gf.i], k = clamp(m.gf.t / 1.7, 0, 1), sx = s.rx + 3, sz = Math.sign(s.rz || 1) * (WD + 1.5);
  const tx = s.rx + 0.65, tz = s.rz + 0.15, x = sx + (tx - sx) * k, z = sz + (tz - sz) * k;
  const f = gfFig; f.root.visible = true;
  const vx = k < 1 ? (tx - sx) / 1.7 : 0, vz = k < 1 ? (tz - sz) / 1.7 : 0;
  f.rx = x; f.rz = z; f.rf = k < 1 ? Math.atan2(vz, vx) : Math.atan2(s.rz - z, s.rx - x);
  animFig(f, fakeP(98, vx, vz, k < 1 ? 0 : 8), t, dt);
  heart.visible = k >= 1; heart.position.set((x + s.rx) / 2, 2.6 + Math.sin(t * 4) * 0.12, (z + s.rz) / 2);
}
function droneFrame(m, t, dt) {
  const on = m && m.dog && m.dog.kind === 'drone';
  if (!on) { if (droneG) droneG.visible = false; if (utilFig) utilFig.root.visible = false; return; }
  if (!droneG) { droneM = droneModel(); droneG = droneM.root; scene.add(droneG); }
  if (!utilFig) utilFig = personFig({ jersey: '#f97316', jersey2: '#facc15', shorts: '#1e3a8a', socks: '#111111', pattern: 'franja', num: 0, numCol: '#111', crest: 'UT', look: { skin: '#8d5524', hair: 0, hairC: '#111', body: 2, height: 1, beard: 3, boots: '#111', acc: 0, sleeve: 1 } });
  const d = m.dog; droneG.visible = true; const dk = clamp(d.t / (d.dur || 9), 0, 1), low = clamp((dk - 0.72) / 0.14, 0, 1); droneG.position.set(d.x, 3.6 - low * 1.35 + Math.sin(t * 3) * 0.3 * (1 - low), d.z); { const u = droneG.userData, q = Math.max(dt, 1e-3); droneM.tick(t, dt, (d.x - (u.px ?? d.x)) / q, (d.z - (u.pz ?? d.z)) / q); u.px = d.x; u.pz = d.z; }
  const f = utilFig; f.root.visible = true; const px = f.rx, pz = f.rz;
  const tx = d.x - 1.5 * (1 - low), tz = d.z - d.dir * 2.5 * (1 - low); if (f._t == null || d.t < 0.1) { f.rx = d.x - 3; f.rz = -d.dir * (WD + 3); }
  f.rx += (tx - f.rx) * Math.min(1, dt * 2.2); f.rz += (tz - f.rz) * Math.min(1, dt * 2.2); f._t = d.t;
  const vx = (f.rx - px) / Math.max(dt, 1e-3), vz = (f.rz - pz) / Math.max(dt, 1e-3); f.rf = Math.atan2(vz, vx);
  animFig(f, fakeP(97, vx, vz, 0), t, dt); f.armL.rotation.set(-0.25 + Math.sin(t * 9) * 0.2, 0, 2.6); f.armR.rotation.set(0.25 + Math.sin(t * 9 + 0.8) * 0.2, 0, 2.6);
}
let fanFig = null, fanGuard = null;
function fanFrame(m, t, dt) {
  const on = m && m.dog && m.dog.kind === 'fan';
  if (!on) { if (fanFig) fanFig.root.visible = false; if (fanGuard) fanGuard.root.visible = false; return; }
  if (!fanFig) fanFig = personFig({ jersey: '#fde047', jersey2: '#dc2626', shorts: '#1d4ed8', socks: '#ffffff', pattern: 'rayas', num: 12, numCol: '#111', crest: '', look: { skin: '#c68642', hair: 4, hairC: '#1a1a1a', body: 1, height: 0, beard: 0, boots: '#ffffff', acc: 0, sleeve: 0 } });
  if (!fanGuard) fanGuard = personFig({ jersey: '#111827', jersey2: '#facc15', shorts: '#111827', socks: '#111111', pattern: 'liso', num: 0, numCol: '#facc15', crest: 'SEG', look: { skin: '#8d5524', hair: 0, hairC: '#111', body: 2, height: 1, beard: 3, boots: '#111', acc: 0, sleeve: 1 } });
  const d = m.dog, f = fanFig, g = fanGuard; f.root.visible = true; g.root.visible = true;
  const px = f.rx, pz = f.rz, gx0 = g.rx, gz0 = g.rz;
  if (f._t == null || d.t < 0.1) { f.rx = d.x; f.rz = d.z; g.rx = d.x - 4; g.rz = -d.dir * (WD + 4); }
  f._t = d.t; f.rx = d.x; f.rz = d.z;
  const vx = (f.rx - px) / Math.max(dt, 1e-3), vz = (f.rz - pz) / Math.max(dt, 1e-3); if (Math.abs(vx) + Math.abs(vz) > 0.1) f.rf = Math.atan2(vz, vx);
  animFig(f, fakeP(96, vx, vz, 0), t, dt); f.armL.rotation.set(-0.25 + Math.sin(t * 9) * 0.2, 0, 2.6); f.armR.rotation.set(0.25 + Math.sin(t * 9 + 0.8) * 0.2, 0, 2.6);
  const nr = clamp((d.t / (d.dur || 10) - 0.66) / 0.2, 0, 1), fd = 2.8 - nr * 2.1; g.rx += (f.rx - Math.cos(f.rf) * fd - g.rx) * Math.min(1, dt * (1.4 + nr * 3)); g.rz += (f.rz - Math.sin(f.rf) * fd - g.rz) * Math.min(1, dt * (1.4 + nr * 3));
  const gvx = (g.rx - gx0) / Math.max(dt, 1e-3), gvz = (g.rz - gz0) / Math.max(dt, 1e-3); g.rf = Math.atan2(f.rz - g.rz, f.rx - g.rx);
  animFig(g, fakeP(95, gvx, gvz, 0), t, dt);
}
let dtFig = null;
function dtFrame(m, t, dt) {
  if (!(m && m.dog && m.dog.kind === 'dt')) { if (dtFig) dtFig.root.visible = false; return; }
  const D = dtOf(((m.cfg.teams || [])[m.dog.x > 0 ? 1 : 0] || {}).name || 'Equipo'); if (dtFig && dtFig.who !== D.name) { disposeFig(dtFig); dtFig = null; }
  if (!dtFig) dtFig = personFig({ jersey: D.suit, jersey2: '#f1f5f9', shorts: D.pants, socks: D.pants, pattern: 'liso', num: 0, numCol: '#1f2937', crest: 'DT', look: { ...D.look, pants: D.pants } });
  dtFig.who = D.name; dtFig.root.visible = true; dtFig.rx = m.dog.x; dtFig.rz = -(WD - 0.6); dtFig.rf = Math.PI / 2; animFig(dtFig, fakeP(94, 0, 0, 0), t, dt);
}
function grandpaSpot() {
  let best = null;
  for (const c of crowdBase) { if (c[2] > 0) continue; const s = Math.abs(c[0] - 6) + Math.abs(c[2]) * 0.6; if (!best || s < best.s) best = { c, s }; }
  return best ? best.c : [6, 0.5, -(WD + 3)];
}
export function grandpaCam(sec = 2.4) { gpT = gpDur = sec; }
function grandpaFrame(m, t, dt) {
  if (gpT <= 0) { if (gpFig) gpFig.root.visible = false; return false; }
  if (!gpFig) gpFig = personFig({ jersey: '#e11d48', jersey2: '#ffffff', shorts: '#4b5563', socks: '#ffffff', pattern: 'rayas', num: 80, numCol: '#fff', crest: '', look: { skin: '#e0ac69', hair: 1, hairC: '#d1d5db', body: 2, height: 0, beard: 3, boots: '#3b2414', acc: 2, sleeve: 0 } });
  const c = grandpaSpot(), f = gpFig; f.root.visible = true; f.rx = c[0]; f.rz = c[2] + 0.6; f.rf = Math.PI / 2;
  animFig(f, fakeP(96, 0, 0, 8), t, dt);
  gpT = Math.max(0, gpT - dt);
  camera.position.set(c[0] + 2.2, c[1] + 2.4, c[2] + 6.5); camera.lookAt(c[0], c[1] + 1.2, c[2] + 0.6);
  return true;
}
function blackoutFrame(m, t, dt) {
  const on = !!(m && m.dog && m.dog.kind === 'blackout' && m.dog.t < (m.dog.dur || 7) * 0.82) || !!(introF && introF.luces && introT > 0 && introDur > 1 && introDur - introT < 2.1); // en las noches grandes el estadio espera a oscuras y se prende cuando salen
  lightK += ((on ? 0.12 : 1) - lightK) * Math.min(1, dt * (on ? 6 : 2));
  if (Math.abs(lightK - 1) > 0.005 || on) { sun.intensity = baseSun * lightK; hemi.intensity = baseHemi * Math.max(0.25, lightK); if (nightG) nightG.visible = lightK > 0.6; }
  if (on && !phones && crowdBase.length) {
    const n = Math.min(500, crowdBase.length), pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const c = crowdBase[Math.floor(i * crowdBase.length / n)]; pos[i * 3] = c[0]; pos[i * 3 + 1] = c[1] + 1.1; pos[i * 3 + 2] = c[2]; }
    const gq = new THREE.BufferGeometry(); gq.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    phones = new THREE.Points(gq, new THREE.PointsMaterial({ color: '#fff8dc', size: 0.9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(phones);
  }
  if (phones) { phones.visible = on || lightK < 0.6; phones.material.opacity = 0.6 + Math.sin(t * 9) * 0.3; }
}
export function setRainNow() { try { if (venue) { applyWeather('rain', venue.env); setSky('#' + scene.background.getHexString(), true); baseSun = sun.intensity; baseHemi = hemi.intensity; } } catch { /* */ } }
let prevCel = 0, prevCelT = 0;
export function setPreviewAnim(anim, celeb) { prevCel = celeb | 0; prevCelT = celeb < 0 ? 0 : celeb === 18 || celeb === 22 ? 3.2 : 2.8; }
export const CAM_NAMES = ['🎥 Cámara normal', '🛰️ Cámara aérea', '📺 Cámara TV', '🏃 Detrás de mi jugador', '⚽ Cámara clásica', '🎥 Cámara normal con zoom', '🎬 Cámara cercana'];
// ===== HINCHADA: cabezas, banderas y bengalas (todo dentro del grupo del estadio, se borra con él) =====
let crowdX = null, olaT = 0, hypeK = 0, paloM = null;
function buildCrowdExtras(v, spec) {
  crowdX = null; const base = v.crowdBase; if (!base || !base.length) return;
  const N = base.length, SK = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];
  const hc = [...((spec.home && spec.home.colors) || ['#e11d48', '#ffffff'])], ac = (spec.away && spec.away.colors) || ['#2563eb', '#ffffff'];
  const K = spec.look || null, fc = v.fans || hc; if (K && (K.p1 || K.p2)) { hc[0] = fc[0]; hc[1] = fc[1]; }
  const flags = []; const nF = Math.min(K && K.band === 'pocas' ? 5 : K && K.band === 'muchas' ? 22 : 14, Math.floor(N / (K && K.band === 'muchas' ? 12 : 25))), pm = [];
  for (let k = 0; k < nF; k++) {
    const c = base[Math.floor((k + 0.5) * N / nF)], cs = k % 4 === 3 ? ac : hc;
    const tx = mkTex(64, 40, (x, w, h) => { x.fillStyle = cs[0]; x.fillRect(0, 0, w, h); x.fillStyle = cs[1] || '#fff'; x.fillRect(0, h * 0.36, w, h * 0.28); });
    const g = new THREE.PlaneGeometry(1.5, 0.95, 8, 1); g.translate(0.75, 0, 0);
    const fm = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: 0.9 })); fm.position.set(c[0], c[1] + 1.6, c[2]); fm.rotation.y = Math.atan2(c[0], c[2]) + Math.PI / 2; v.group.add(fm);
    pm.push(c);
    flags.push({ g, p0: g.attributes.position.array.slice(), ph: k * 1.7, fm });
  }
  if (pm.length) { const po = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.025, 0.025, 1.8, 4), new THREE.MeshStandardMaterial({ color: '#dddddd' }), pm.length), M = new THREE.Matrix4(); pm.forEach((c, i) => po.setMatrixAt(i, M.makeTranslation(c[0], c[1] + 1.1, c[2]))); po.frustumCulled = false; v.group.add(po); } // todos los palos en un solo dibujo
  const ft = mkTex(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, '#ff4400'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); });
  const fronts = base.filter((c) => Math.abs(c[2]) < WD + 6 && Math.abs(c[0]) < L).slice(0, 400);
  const flares = []; for (let k = 0; k < 8 && fronts.length; k++) { const c = fronts[Math.floor(Math.random() * fronts.length)]; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.set(c[0], c[1] + 1.3, c[2]); sp.scale.setScalar(1.6); sp.visible = false; v.group.add(sp); flares.push(sp); }
  crowdX = { flags, flares, flareT: 0 };
}
function crowdXFrame(t, dt, cheer) {
  for (const f of crowdX.flags) { const a = f.g.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const u = f.p0[i] / 1.5; a[i + 2] = Math.sin(t * 5 + u * 5 + f.ph) * 0.22 * u; } f.g.attributes.position.needsUpdate = true; f.fm.rotation.z = Math.sin(t * 1.5 + f.ph) * 0.12; }
  if (cheer) crowdX.flareT = 6; else crowdX.flareT = Math.max(0, crowdX.flareT - dt);
  const on = crowdX.flareT > 0;
  for (const [i, s] of crowdX.flares.entries()) { s.visible = on; if (on) s.scale.setScalar(1.4 + Math.sin(t * 37 + i * 2) * 0.25 + Math.random() * 0.2); }
}
let nightG = null;
function applyNight(on, e, luz) {
  if (nightG) { scene.remove(nightG); nightG.traverse((o) => { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); nightG = null; }
  if (!on) return;
  nightG = new THREE.Group();
  const poleM = new THREE.MeshStandardMaterial({ color: '#4b5563', roughness: 0.6 }), lampM = new THREE.MeshBasicMaterial({ color: luz || '#fffbe6' });
  const glowT = mkTex(64, 64, (c, w, h) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.3, 'rgba(255,240,190,.55)'); g.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  for (const [x, z] of [[-L - 6, -WD - 6], [L + 6, -WD - 6], [-L - 6, WD + 6], [L + 6, WD + 6]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 26, 8), poleM); pole.position.set(x, 13, z); nightG.add(pole);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 0.4), lampM); panel.position.set(x, 26.5, z); panel.lookAt(0, 0, 0); nightG.add(panel);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: luz || '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.set(16, 16, 1); sp.position.set(x * 0.98, 26.5, z * 0.98); nightG.add(sp);
  }
  scene.add(nightG);
  const sky = new THREE.Color('#050913'); scene.background = sky; scene.fog = new THREE.Fog(sky, e.fog[0], e.fog[1]);
  hemi.color.set('#8ea6dc'); hemi.groundColor.set('#0d1a12'); hemi.intensity = e.hemi[2] * 0.42; sun.color.set('#eef4ff'); sun.intensity = e.sun[1] * 0.85; sun.position.set(0, 50, 8);
}
function applyWeather(w, e) {
  if (!rain) buildRain();
  rainOn = w === 'rain'; rain.visible = rainOn;
  if (w === 'rain') {
    const sky = new THREE.Color(e.sky).lerp(new THREE.Color('#3b4654'), 0.65);
    scene.background = sky; scene.fog = new THREE.Fog(sky, 35, 120);
    hemi.intensity = e.hemi[2] * 0.72; sun.intensity = e.sun[1] * 0.45;
  } else if (w === 'fog') {
    const sky = new THREE.Color(e.sky).lerp(new THREE.Color('#c9ced4'), 0.75);
    scene.background = sky; scene.fog = new THREE.Fog(sky, 26, 118); // que se sienta la neblina pero se vean los jugadores
    hemi.intensity = e.hemi[2] * 0.95; sun.intensity = e.sun[1] * 0.6;
  }
}
export function setVenue(spec) {
  try {
    const v = buildVenue({ ...(spec || {}), detail: GFX !== 'baja', fine: GFX === 'alta', cel: CEL });
    if (venue) disposeVenue(venue);
    venue = v; scene.add(v.group); if (perfLv >= 2) venueShadow(v.group); renderer.shadowMap.needsUpdate = true;
    crowd = v.crowd; crowdBase = v.crowdBase;
    try { vidaSet(scene, v.type, v.crowdBase || [], GFX === 'baja', !!(spec && spec.night)); } catch (er) { console.warn('vida', er); }
    try { buildCrowdExtras(v, spec || {}); } catch (er) { console.warn('hinchada', er); crowdX = null; }
    const e = v.env;
    scene.background = new THREE.Color(e.sky); scene.fog = new THREE.Fog(e.sky, e.fog[0], e.fog[1]);
    hemi.color.set(e.hemi[0]); hemi.groundColor.set(e.hemi[1]); hemi.intensity = e.hemi[2];
    sun.color.set(e.sun[0]); sun.intensity = e.sun[1]; sunOff = e.sunPos; sun.position.set(...e.sunPos);
    const K = v.look; { paloM.color.set(PALOS[K ? K.palo : 0]); for (const s of [1, -1]) nets[s].pinta(K && K.red, !!K && K.redD === 'franjas'); } // de visita vuelven a ser blancos
    try { applyNight(!!(spec && spec.night), e, K && K.luz !== 'auto' ? LUCES[K.luz] || (spec.home && spec.home.colors[0]) : null); } catch (er) { console.warn('noche', er); }
    try { applyWeather((spec && spec.weather) || 'clear', e); } catch (er) { console.warn('clima', er); }
    const night = esNocturna(K, v.type, spec && spec.night);
    try { setSky(scene.background && scene.background.isColor ? '#' + scene.background.getHexString() : e.sky, night); } catch (er) { console.warn('cielo', er); }
    if (scene.environment) { hemi.intensity *= night ? 0.75 : 0.55; sun.intensity *= night ? 1 : 0.9; } // el reflejo del cielo ya ilumina: no quemar los colores
    v.group.traverse((o) => { if (o.userData && o.userData.glow) { o.material.opacity = night ? 0.95 : 0.28; } });
    printOn = (v.type === 'tierra' || v.type === 'playa') && GFX !== 'baja'; if (prints) { prints.count = 0; printI = 0; prints.visible = printOn; }
    baseSun = sun.intensity; baseHemi = hemi.intensity; lightK = 1; if (phones) { scene.remove(phones); phones.geometry.dispose(); phones = null; }
    return v.title;
  } catch (err) { console.warn('estadio', err); return ''; }
}
// deja todo listo antes de mostrar el partido: programas, texturas y sombras (evita el tirón del primer cuadro)
export async function warmMatch(m) {
  const slow = new Promise((r) => setTimeout(r, 6000));
  try { await Promise.race([precompile(renderer, scene, camera, GFX !== 'baja'), slow]); } catch (e) { console.warn('preparar', e); }
  try { const tx = new Set(); scene.traverse((o) => { for (const mt of [].concat(o.material || [])) for (const k of ['map', 'emissiveMap', 'alphaMap', 'normalMap']) if (mt[k] && mt[k].image) tx.add(mt[k]); }); let n = 0; for (const t of tx) { renderer.initTexture(t); if (++n % 12 === 0) await new Promise((r) => setTimeout(r, 0)); } } catch { /* */ }
  for (let i = 0; i < 2; i++) { draw(m, 1 / 60, performance.now() / 1000, -1, { showBots: true }); await new Promise((r) => setTimeout(r, 0)); }
  perfT = 0; perfN = 0;
}
export function venueSurface() { return venue ? venue.type : 'grande'; }

/* ---------- muñecos ---------- */
function disposeFig(f) {
  f.root.traverse((o) => {
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of ms) { if (m.map && typeof m.map.dispose === 'function') { m.map.dispose(); m.dispose(); } } // solo el material de la camiseta es propio; los demás son compartidos
  });
  scene.remove(f.root);
}

const KEEPER_C = ['#f2c200', '#19c47a'];
function similar(a, b) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) < 110;
}
// teams: [{colors:[c1,c2]}, ...]; players: m.P
let blobG = null, ringG = null; // sombra y aro: una sola malla para todos los jugadores y todos los partidos
export function setupTeams(m, teams) {
  for (const f of figs) disposeFig(f);
  figs.length = 0;
  for (const b of blobs) { scene.remove(b); b.material.dispose(); } blobs.length = 0;
  for (const r of rings) { scene.remove(r); r.material.dispose(); } rings.length = 0;
  let c0 = teams[0].colors || ['#e11d48', '#ffffff'], c1 = teams[1].colors || ['#2563eb', '#ffffff'];
  if (similar(c0[0], c1[0])) c1 = [c1[1], c1[0]];
  if (similar(c0[0], c1[0])) c1 = ['#ffffff', '#111111'];
  const cols = [c0, c1], gear = teams[0].gear || {};
  try { ballMesh.material.color.set(gear.ball ? '#f5c542' : '#ffffff'); ballMesh.material.metalness = gear.ball ? 0.6 : 0; const sk = ballSkin(gear.ball ? 'clasica' : ballFor(m.cfg)), M = ballMesh.material; M.map = M.emissiveMap = sk; M.emissive.set(gear.ball ? '#3a2600' : '#5a5a5a'); M.needsUpdate = true; } catch { /* */ }
  for (const p of m.P) {
    const cc = cols[p.t], keeper = p.role === 'POR';
    let lk = p.look || nameLook(p.name || 'bot' + p.i);
    if (p.t === 0 && p.human && gear.boots) lk = { ...lk, boots: '#e8b923' };
    const pat = teams[p.t].pattern || PATTERNS[(teams[p.t].name || '').length % PATTERNS.length];
    const f = buildFigure({ jersey: keeper ? KEEPER_C[p.t] : cc[0], jersey2: keeper ? '#222222' : cc[1], sleeveC: keeper ? '#222222' : undefined, shorts: keeper ? '#222' : cc[1], socks: keeper ? KEEPER_C[p.t] : cc[1], pattern: keeper ? 'hombros' : pat, num: p.num, numCol: keeper ? '#111' : undefined, crest: keeper ? '' : (teams[p.t].name || '').slice(0, 2).toUpperCase(), badge: teams[p.t].badge, clubName: teams[p.t].name, look: lk, keeper, gloveC: keeper && p.t === 0 && gear.gloves ? '#f5c542' : undefined });
    f.rx = p.x; f.rz = p.z; f.rf = p.f;
    scene.add(f.root); figs.push(f);
    const b = new THREE.Mesh(blobG || (blobG = new THREE.CircleGeometry(0.62, 20)), new THREE.MeshBasicMaterial({ color: '#000', map: blobT || (blobT = softDot()), transparent: true, opacity: 0.5, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.position.y = 0.025; scene.add(b); blobs.push(b);
    const r = new THREE.Mesh(ringG || (ringG = new THREE.RingGeometry(0.62, 0.8, 28)), new THREE.MeshBasicMaterial({ color: '#ffd62e', transparent: true, opacity: 0.9, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.04; r.visible = false; scene.add(r); rings.push(r);
  }
  try { bandaReset(m, personFig, (f) => disposeFig(f)); refS.mT = 0; } catch (er) { console.warn('banda', er); }
  labelsEl.innerHTML = '';
  labelEls = m.P.map(() => { const d = document.createElement('div'); d.className = 'lab'; labelsEl.appendChild(d); return d; });
}

const SKINS = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#a0662f'];
const HAIRC = ['#1a1a1a', '#3a2410', '#6b4423', '#d9b26f', '#111111', '#7a2e12'];
function botLook(seed) {
  const r = (k) => ((seed * 9301 + k * 49297) % 233280) / 233280;
  return { skin: SKINS[Math.floor(r(1) * SKINS.length)], hair: Math.floor(r(2) * 12), hairC: HAIRC[Math.floor(r(3) * HAIRC.length)], body: Math.floor(r(4) * 3), height: Math.floor(r(5) * 3), beard: r(6) < 0.3 ? Math.floor(r(7) * 4) : 0, boots: ['#111111', '#ffffff', '#ff3d3d', '#2dff7a', '#ffd62e'][Math.floor(r(8) * 5)], acc: 0, sleeve: r(9) < 0.75 ? 1 : 0 };
}

const figT = []; let BL = null, lastShot = null; const footP = new THREE.Vector3(), footV = new THREE.Vector3(); // BL: balón que se ve en el partido (null en cinemáticas)
export function regHint(i, w, d, n) { avisoRegate(figs[i], w, d === -1 ? -1 : 1, !!n); } // qué regate hizo y hacia qué lado engañó
export function avisoQuite(e) { avisoGolpe(figs, e); } // quién le quitó el balón a quién, para que los dos reaccionen
export function fallHint(i, h, v) { if (figs[i] && h) figs[i].hint = { h, v: +v || 0, at: performance.now() }; } // cómo lo golpearon, para elegir la caída
export const dbgFig = (i) => figs[i];
export function reactFig(i, k) { if (figs[i]) react(figs[i], k); }
export function reactTeam(t, k) { figs.forEach((f, i) => { if (f && figT[i] === t && (i % 5)) react(f, Array.isArray(k) ? k[i % k.length] : k); }); }
export function reactShooter() { if (lastShot) { const f = lastShot; lastShot = null; setTimeout(() => react(f, 'lamento'), 350); } }
let animHook = null; export function setLabBall(b) { BL = b; if (b && (!ballMesh || ballMesh.lab)) { ballMesh = ballMesh || { lab: 1, position: new THREE.Vector3() }; ballMesh.position.set(b.x, b.y, b.z); } } export function setAnimHook(fn) { animHook = fn; } // solo la usa la página de prueba (en el juego queda apagada)
const EZ = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, SOFT = new Set([0, 1, 12, 13, 22, 24]), ease1 = (a, b, k) => (a || 0) + (b - (a || 0)) * Math.min(1, k);
// EL PIE VA A LA PELOTA: en cada toque (y un instante antes, cuando la alcanza) un pie llega de verdad al balón; si queda lejos, el cuerpo da un pasito
const TOCA = new Set([0, 2, 12, 13, 17, 18, 22, 24]), TC = { i: -1, at: -9, x: 0, y: 0, z: 0, vx: 0, vz: 0 }, toP = new THREE.Vector3();
function seeTouch(b, bp, t, P) { // la pelota cambió de golpe de velocidad cerca de un jugador = la tocó
  const dv = Math.hypot(b.vx - TC.vx, b.vz - TC.vz); TC.vx = b.vx; TC.vz = b.vz; if (dv < 0.9 || b.hold) return;
  const i = b.owner >= 0 ? b.owner : b.lastTouch, f = figs[i], an = P[i] ? P[i].anim : -1, punt = bp.y > 0.75 && an === 2 && P[i].role === 'POR', hi = bp.y > 0.75 && !punt; if (!f || Math.hypot(bp.x - f.rx, bp.z - f.rz) > 1.5 || hi && f.animCode !== 15 && f.animCode !== 16 && an !== 15 && an !== 16) return;
  TC.hi = hi; TC.punt = punt; TC.i = i; TC.at = t; TC.x = bp.x; TC.y = punt ? Math.min(bp.y, 0.62) : bp.y; TC.z = bp.z;
}
// el cuerpo se acerca al balón deslizándose, nunca de un salto (S: cuánto se corrió, en metros del mundo)
function glide(f, dt, x, y, z, sp) {
  const S = f.gl || (f.gl = new THREE.Vector3()), dx = x - S.x, dy = y - S.y, dz = z - S.z, d = Math.hypot(dx, dy, dz), k = d > 1e-4 ? Math.min(1, sp * dt / d) : 1, c = Math.cos(f.rf), s = Math.sin(f.rf);
  S.x += dx * k; S.y += dy * k; S.z += dz * k; f.glOn = true; f.tilt.position.x += S.x * c + S.z * s; f.tilt.position.z += -S.x * s + S.z * c; f.tilt.position.y += S.y;
}
function footTouch(f, p, st, at, t, dt, v) {
  const bp = ballMesh.position, c = Math.cos(f.rf), s = Math.sin(f.rf), age = t - TC.at, hit = !TC.hi && TC.i === p.i && age >= 0 && age < 0.2; let w = 0; toP.copy(bp);
  if (hit) { w = st === 2 ? 1 - clamp(age / 0.035, 0, 1) : 1 - clamp((age - 0.07) / 0.13, 0, 1); const k = st === 2 ? 1 : clamp(age / 0.12, 0, 1) * 0.5; if (st === 2) toP.set(TC.x, TC.y, TC.z); else toP.set(TC.x + (bp.x - TC.x) * k, TC.y, TC.z + (bp.z - TC.z) * k); }
  else if ((BL.owner === p.i || BL.passTo === p.i) && !BL.hold && bp.y < 0.6 && !f.rc && st !== 2) { // se acerca: ya va estirando el pie
    const dx = bp.x - f.rx, dz = bp.z - f.rz, d = Math.hypot(dx, dz) || 1, cl = ((p.vx - BL.vx) * dx + (p.vz - BL.vz) * dz) / d; if (cl > 0.3) w = 0.9 * clamp((0.95 - d) / 0.35, 0, 1) * clamp((0.16 - (d - 0.45) / cl) / 0.12, 0, 1);
  }
  f.tw = (f.tw || 0) + (w - (f.tw || 0)) * Math.min(1, dt * (w > (f.tw || 0) ? (st === 2 ? 60 : 45) : st === 2 ? 55 : 14)); if (f.tw < 0.02) { f.tF = 0; return; }
  if (w < 0.02 && f.tp) toP.copy(f.tp); else (f.tp || (f.tp = new THREE.Vector3())).copy(toP);
  let dx = toP.x - f.rx, dz = toP.z - f.rz; const d = Math.hypot(dx, dz) || 1, lz = -dx * s + dz * c; if (d > 1.95) { f.tw = 0; return; }
  if (!f.tF) f.tF = st === 2 || st === 24 || st === 18 ? (f.mir ? -1 : 1) : lz < -0.09 ? -1 : lz > 0.09 ? 1 : f.legL.rotation.z > f.legR.rotation.z ? -1 : 1; // el pie del lado de la pelota, o el que ya iba adelante
  const lun = (st === 2 ? clamp(d - 0.48, 0, 1) : clamp(d - 0.56, 0, 0.5)) * f.tw; glide(f, dt, dx / d * lun, -lun * 0.22, dz / d * lun, st === 2 ? 11 : 8);
  toP.x -= dx / d * 0.17; toP.z -= dz / d * 0.17; toP.y -= 0.04; footTo(f, f.tF > 0, toP, Math.min(1, f.tw), footV); if (st === 2) (f.tG || (f.tG = new THREE.Vector3())).copy(toP);
}
// ninguna parte del cuerpo queda por debajo del pasto
const lowV = new THREE.Vector3();
function noSink(f) {
  f.root.updateWorldMatrix(true, false); f.tilt.updateWorldMatrix(false, true); let lo = 9;
  const see = (o, x, y, r) => { if (!o) return; lowV.set(x, y, 0); o.localToWorld(lowV); lo = Math.min(lo, lowV.y - r); };
  for (const l of [f.legL, f.legR]) { see(l.shin, 0, 0, 0.05); if (l.shin && l.shin.foot) { see(l.shin.foot, 0, -0.03, 0.03); see(l.shin.foot, 0.15, -0.03, 0.02); } }
  see(f.head, 0, 0.05, 0.1); see(f.tilt, 0, 0.98, 0.13); see(f.tilt, 0, 1.35, 0.14); for (const a of [f.armL, f.armR]) if (a.fore) { see(a.fore, 0, 0, 0.04); see(a.fore, 0, -0.3, 0.03); }
  if (lo < 0) f.tilt.position.y += Math.min(0.7, -lo);
}
// lleva el cuerpo hasta que la frente (o las manos) toquen de verdad el balón
function bodyTo(f, from, to, w, max, dt, sp) {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, d = Math.hypot(dx, dy, dz) || 1, k = Math.min(1, max / d) * w; glide(f, dt, dx * k, Math.max(dy * k, -0.25), dz * k, sp);
}
const hA = new THREE.Vector3(), hB = new THREE.Vector3(), hE = new THREE.Vector3(); let holdW = 0; const enManos = (c) => (c > 9 && c < 14) || c === 15 || c === 20;
function headTouch(f, p, t, dt) {
  const age = t - TC.at, hit = TC.hi && TC.i === p.i && age >= 0 && age < 0.24, near = !hit && BL.owner < 0 && Math.hypot(ballMesh.position.x - f.rx, ballMesh.position.z - f.rz) < 1.3;
  const w = hit ? 1 - clamp((age - 0.05) / 0.19, 0, 1) : near ? 0.6 : 0; f.hw = (f.hw || 0) + (w - (f.hw || 0)) * Math.min(1, dt * (hit && age < 0.04 ? 60 : 16)); if (f.hw < 0.02 || !f.head) return;
  if (hit) hB.set(TC.x, TC.y, TC.z); else if (near) hB.copy(ballMesh.position); else if (f.hp) hB.copy(f.hp); else return; (f.hp || (f.hp = new THREE.Vector3())).copy(hB);
  f.tilt.updateWorldMatrix(true, true); hA.set(0.2, 0.1, 0); f.head.localToWorld(hA); bodyTo(f, hA, hB, f.hw, 0.9, dt, 10);
}
function handReach(f, dt, max) {
  if (!f.armL.fore) return; f.tilt.updateWorldMatrix(true, true); hA.set(0, -0.36, 0); f.armL.fore.localToWorld(hA); hB.set(0, -0.36, 0); f.armR.fore.localToWorld(hB); hA.add(hB).multiplyScalar(0.5);
  const d = hA.distanceTo(ballMesh.position), w = clamp((2.1 - d) / 0.9, 0, 1); f.gw2 = (f.gw2 || 0) + (w - (f.gw2 || 0)) * Math.min(1, dt * 18); if (f.gw2 > 0.02) bodyTo(f, hA, ballMesh.position, f.gw2, max, dt, 13);
}
function anchor(f, dt) { const A = f.anc || (f.anc = { L: { on: 0, x: 0, z: 0, cx: 0, cz: 0 }, R: { on: 0, x: 0, z: 0, cx: 0, cz: 0 } }); A.x = f.rx; A.z = f.rz; A.c = Math.cos(f.rf); A.s = Math.sin(f.rf); A.dt = dt; return A; }
export function animFig(f, p, t, dt) {
  const v = Math.hypot(p.vx, p.vz), k = Math.min(1, v / 6.5), amp = Math.min(1.05, 0.3 + 0.09 * v) * Math.min(1, v / 1.5);
  const vf = p.vx * Math.cos(f.rf) + p.vz * Math.sin(f.rf), vl = -p.vx * Math.sin(f.rf) + p.vz * Math.cos(f.rf), mv = v > 0.6;
  // cuánto va de espaldas o de lado (0 a 1): cambia poco a poco, no de golpe
  const wB = f.wB = ease1(f.wB, mv ? clamp((-vf / v - 0.2) / 0.3, 0, 1) : 0, dt * 9), wS = f.wS = ease1(f.wS, mv ? clamp((Math.abs(vl) / v - 0.6) / 0.3, 0, 1) : 0, dt * 9) * (1 - wB);
  let ph = (f.ph = (f.ph || 0) + (f.trT > 0 ? f.trR * dt : (v / gaitLen(v, wS, wB, f.run | 0) + Math.min(3, Math.abs(f.turnS || 0)) * 0.3 * (1 - Math.min(1, v))) * dt * 2 * Math.PI / 1.3)); if (f.trT > 0 && (f.trT -= dt) <= 0 && f.trR2) { f.trT = 0.2; f.trR = f.trR2; f.trR2 = 0; } // la cadencia sale del largo del paso: el pie no patina
  f.gvx = ease1(f.gvx, vf, dt * 14); f.gvz = ease1(f.gvz, vl, dt * 14);
  if (p.anim !== f.animCode) {
    if (p.anim === 2) { pickKick(f, p, BL); if (f.kick >= 4 && f.kick <= 6) lastShot = f; }
    else if (TRICK[p.anim]) { // el regate empieza con el pie que ya venía en el aire: se ajusta el ritmo de los pasos para que calce
      const A = TRICK[p.anim], th = ph * 1.3, n = Math.round((th + v / gaitLen(v, wS, wB, f.run | 0) * A.tp * 2 * Math.PI) / Math.PI);
      f.trS = n % 2 ? 1 : -1; f.mir = f.trS < 0; f.trV = ((f.trV | 0) + 1 + (p.i | 0) % 2) % 3; f.trT = A.tp; f.trR = clamp((n * Math.PI - th) / A.tp / 1.3, -12, 24); f.trR2 = p.anim === 23 && f.trV === 2 ? Math.PI / 0.2 / 1.3 : 0;
      if (p.anim === 24 && Math.abs(f.turnS || 0) > 1) f.trV = Math.sign(f.turnS) === f.trS ? 1 : 2; // en curva: con el exterior hacia su lado, con el interior hacia el otro
      f.trD = Math.abs(vl) > 0.5 ? Math.sign(vl) : -f.trS; f.trF = 0;
    }
    else if (p.anim === 7) pickFall(f, p);
    else if (p.anim === 20) f.gkMode = !BL ? 0 : Math.hypot(BL.vx, BL.vz) > 9 && BL.y > 1.1 && BL.vx * Math.cos(f.rf) + BL.vz * Math.sin(f.rf) > 3 ? 1 : BL.owner < 0 && BL.y < 1.2 && Math.hypot(BL.vx, BL.vz) > 3 && (p.y || 0) < 0.05 ? 2 : 0; // puños, saque rodado o arriba
    if (p.anim === 11) { // al empezar la estirada: lado y altura quedan fijos
      f.diveSide = (p.vz * Math.cos(f.rf) - p.vx * Math.sin(f.rf)) >= 0 ? 1 : -1;
      f.diveY = BL ? clamp(cruce(BL, p.x).y, 0.3, 2.4) : 0.5;
    }
    if (f.animCode === 2 && (p.anim === 0 || p.anim === 1) && v > 0.6) { // la pierna con la que pateó baja y se vuelve el siguiente paso
      const D = clamp(0.64 - 0.042 * v, 0.3, 0.6), w0 = 2 * Math.PI * (D / 2 + 0.6 * (1 - D) + (f.mir ? 0.5 : 0)), th = ph * 1.3; ph = f.ph = (th + ((w0 - th) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)) / 1.3; }
    f.prevAnim = f.animCode; f.animCode = p.anim; f.animT = 0; { const z = mezcla(f.prevAnim, p.anim); f.une = f.prevAnim === 7 && p.anim === 10 ? 0.45 : z ? Math.max(0.12, z * 1.25) : 0; if (p.anim === 7) f.jfr = null; }
    // transición suave entre animaciones (más corta en golpes rápidos)
    if (p.anim === 8 || f.prevAnim === 8) { startFade(f); f.fadeD = 0.3; f.celT0 = 0; } f.blendDur = TRICK[p.anim] ? 0.13 : TRICK[f.prevAnim] ? 0.2 : [2, 9, 11, 15, 16, 19].includes(p.anim) ? 0.09 : p.anim === 7 || p.anim === 3 ? 0.14 : 0.24; f.offP = null; f.blendT = f.lastPose ? f.blendDur : 0; f.fromPose = f.lastPose ? f.lastPose.slice() : null;
  } else if (p.anim === 8 && f.celK !== p.celeb) { startFade(f); f.fadeD = 0.3; f.animT = 0; f.celT0 = 0; } // cambia de festejo
  else f.animT += dt;
  f.celK = p.celeb;
  resetJoints(f); f.glOn = false;
  const py = Math.max(0, p.y || 0), vyR = (py - (f.py ?? py)) / Math.max(dt, 1e-3);
  if ((f.py || 0) > 0.06 && py <= 0.01) f.landT = 0.18; // aterrizaje
  f.py = py; f.landT = Math.max(0, (f.landT || 0) - dt);
  f.root.rotation.y = -f.rf; f.root.position.set(f.rx, py, f.rz);
  f.tilt.rotation.set(0, 0, 0); f.tilt.position.set(0, 0, 0);
  const TK = TRICK[p.anim], rn = p.anim === 0 || !!TK; // corriendo (también mientras toca el balón)
  let lL = Math.sin(ph * 1.3) * amp, lR = -lL, aL = -lL * 0.8, aR = -aL;
  const cph = Math.cos(ph * 1.3), kRun = Math.min(1, v / 4);
  let kL = -(0.08 + 1.15 * Math.max(0, cph)) * kRun, kR = -(0.08 + 1.15 * Math.max(0, -cph)) * kRun; // rodillas: se doblan al llevar la pierna adelante
  let eL = 0.2 + 1.05 * Math.min(1, v / 5), eR = eL; // codos doblados al correr
  const st = p.anim, at = f.animT;
  if (st === 0 && v < 0.3) { lL = lR = 0; kL = kR = -0.06; const q = Math.sin(t * 1.9 + p.i * 1.7); aL = 0.06 + q * 0.05; aR = 0.06 - q * 0.04; eL = 0.38 + q * 0.06; eR = 0.42 - q * 0.05; f.armL.rotation.x = 0.12; f.armR.rotation.x = -0.12; }
  else if (rn) { eL += 0.38 * Math.max(0, aL) - 0.22 * Math.max(0, -aL); eR += 0.38 * Math.max(0, aR) - 0.22 * Math.max(0, -aR); } // el codo se cierra al subir la mano y se abre atrás
  if (rn) {
    f.tilt.rotation.z = -0.1 * k - 0.12 * clamp((v - 6) / 2.4, 0, 1); // esprintando va más inclinado
    if (v > 0.6) { f.tilt.rotation.x = Math.sin(ph * 1.3) * 0.035 * k; f.tilt.position.y = -0.03 * clamp((v - 6) / 2.4, 0, 1); } // balanceo de cada paso
  }
  const mx1 = (a, b, w) => a + (b - a) * w;
  if (rn && wB + wS > 0.01) { // de espaldas (jockey) o de lado: pasos cortos
    lL = mx1(lL, lL * 0.6, wB); lR = mx1(lR, lR * 0.6, wB); aL = mx1(aL, -0.35, wB); aR = mx1(aR, 0.35, wB); f.tilt.rotation.z = mx1(f.tilt.rotation.z, 0.1, wB);
    const s1 = Math.sin(ph * 1.3) * 0.3; lL = mx1(lL, s1, wS); lR = mx1(lR, -s1 * 0.6, wS); aL = mx1(aL, -0.45, wS); aR = mx1(aR, 0.45, wS);
  }
  const rF = 1 - Math.max(wB, wS), r0 = [lL, lR, kL, kR, aL, aR, eL, eR, f.tilt.rotation.z, f.tilt.position.y];
  if (rn && f.run) { // forma de correr elegida en el editor
    if (f.run === 1) { f.tilt.rotation.z += 0.07 * k; aL *= 0.7; aR *= 0.7; eL = eR = 1.1; } // elegante, bien derecho
    else if (f.run === 2) { const s2 = Math.sin(ph * 1.75) * amp * 0.72, c2 = Math.cos(ph * 1.75); lL = s2; lR = -s2; aL = -s2; aR = s2; kL = -(0.2 + 0.95 * Math.max(0, c2)) * kRun; kR = -(0.2 + 0.95 * Math.max(0, -c2)) * kRun; eL = eR = 1.55; } // pasitos cortos y rápidos
    else if (f.run === 3) { f.tilt.rotation.z -= 0.1 * k; aL *= 1.35; aR *= 1.35; eL = eR = 1.6; f.tilt.position.y -= 0.03 * k; } // potente
    else if (f.run === 4) { f.armL.rotation.x = -0.35 * k; f.armR.rotation.x = 0.35 * k; aL = aL * 0.6 - 0.35 * k; aR = aR * 0.6 - 0.35 * k; eL = eR = 0.45; } // brazos sueltos
    const w = rF * clamp(v / 1.5, 0, 1); [lL, lR, kL, kR, aL, aR, eL, eR] = [lL, lR, kL, kR, aL, aR, eL, eR].map((x, i) => mx1(r0[i], x, w)); f.tilt.rotation.z = mx1(r0[8], f.tilt.rotation.z, w); f.tilt.position.y = mx1(r0[9], f.tilt.position.y, w); f.armL.rotation.x *= w; f.armR.rotation.x *= w;
  }
  { // peso del cuerpo: se inclina hacia adelante al arrancar, hacia atrás al frenar y hacia adentro en las curvas
    const id = Math.max(dt, 1e-3), pv = f.pv ?? v; f.pv = v;
    f.accS = (f.accS || 0) + (clamp((v - pv) / id, -40, 40) - (f.accS || 0)) * Math.min(1, dt * 9);
    let dfa = f.rf - (f.pf ?? f.rf); dfa = Math.atan2(Math.sin(dfa), Math.cos(dfa)); f.pf = f.rf;
    f.turnS = (f.turnS || 0) + (clamp(dfa / id, -9, 9) - (f.turnS || 0)) * Math.min(1, dt * 9);
    if (rn || st === 12 || st === 1) {
      f.tilt.rotation.z += -clamp(f.accS * 0.0115, -0.3, 0.27) * (1 - wB);
      f.tilt.rotation.x += clamp(f.turnS * Math.min(1, v / 4) * 0.07, -0.42, 0.42) * (1 - wS);
      if (rn && v > 0.3) f.tilt.position.y += 0;
      const wF = f.wF = ease1(f.wF, clamp((-f.accS - 9) / 12, 0, 1) * clamp((v - 1) / 1.5, 0, 1), dt * 14), wT = f.wT = ease1(f.wT, rn ? clamp((Math.abs(f.turnS) - 3) / 4, 0, 1) * clamp((v - 0.8) / 1.2, 0, 1) : 0, dt * 14);
      if (wF > 0.01) { lL = mx1(lL, 0.55, wF); lR = mx1(lR, 0.2, wF); kL = mx1(kL, -0.15, wF); kR = mx1(kR, -0.6, wF); f.tilt.position.y -= 0.06 * wF; } // frenazo: planta el pie adelante y flexiona
      if (wT > 0.01) { f.tilt.position.y -= 0.07 * wT; if (f.turnS > 0) { kL -= 0.35 * wT; f.armR.rotation.x -= 0.45 * wT; } else { kR -= 0.35 * wT; f.armL.rotation.x += 0.45 * wT; } } // media vuelta: baja el cuerpo y abre el brazo
    }
  }
  let tk = null; if (TK) { // regates: se suman a la carrera, así las piernas nunca se detienen de golpe
    if (st === 5 && v > 1) { const c = Math.abs(vl) / v; if (at < 0.09 && c > 0.35) f.trD = Math.sign(vl); f.trF = ease1(f.trF, clamp((0.75 - c) / 0.4, 0, 1), dt * 20); }
    tk = trick(st, at / TK.T, f.trS || 1, f.trD || 1, f.trV | 0, f.trF || 0); const w = tk.w; f.tilt.rotation.x += tk.rx; f.tilt.rotation.z += tk.rz; f.tilt.rotation.y = tk.ry; f.tilt.position.x += tk.hx; f.tilt.position.z += tk.hz;
    aL = mx1(aL, tk.aL, w); aR = mx1(aR, tk.aR, w); eL = mx1(eL, tk.eL, w); eR = mx1(eR, tk.eR, w); f.armL.rotation.x = mx1(f.armL.rotation.x, tk.oL, w); f.armR.rotation.x = mx1(f.armR.rotation.x, -tk.oR, w);
  }
  f.tk = tk;
  if (st === 22) { // protegiendo de espaldas: agachado, culo atrás, brazos abiertos
    f.tilt.rotation.z = 0.14; f.tilt.position.y = -0.09; kL += -0.35; kR += -0.35; aL = -0.35; aR = -0.35; eL = eR = 0.5;
    f.armL.rotation.x = 0.85; f.armR.rotation.x = -0.85;
  }
  else if (st === 1) { const c = Math.min(1, (p.chgT || 0) * 3); lL = 0.25; kL = -0.35; lR = -0.9 * c - 0.2; kR = -1.5 * c - 0.2; f.tilt.rotation.z = -0.2; aL = 0.7; aR = -0.6; eL = eR = 0.4; f.tilt.position.y = -0.05; }
  else if (st === 2) { // patada: echa la pierna atrás con la rodilla doblada, golpea con la pierna estirada y sigue
    const K = kickPose(f.kick, at);
    if (K) { let o = plantLeg({ lL: K.lL, lR: K.lR, kL: K.kL, kR: K.kR, aL: K.aL, aR: K.aR, eL: K.el, eR: K.el }, at, v); if (f.mir) o = mirror(o); ({ lL, lR, kL, kR, aL, aR, eL, eR } = o); const s = f.mir ? -1 : 1; f.tilt.rotation.z = K.tz; f.tilt.rotation.x = -s * K.tx; f.tilt.position.y = K.y; f.armL.rotation.x = K.sp * (f.mir ? 0.35 : 1); f.armR.rotation.x = -K.sp * (f.mir ? 1 : 0.35); f.kRy = K.ry; f.kTw = s * K.tw; }
    else { const q = clamp(at / 0.3, 0, 1), s1 = Math.min(1, q * 2.2);
    lR = -0.9 + 2.4 * s1; kR = -1.5 * (1 - s1) - 0.05; lL = 0.25; kL = -0.35; f.tilt.rotation.z = 0.12 + 0.12 * s1; aL = 0.9; aR = -0.7; eL = eR = 0.35; f.tilt.position.y = -0.05; } }
  else if (st === 3) { // barrida: se tira, estira la pierna de adelante y arrastra la otra doblada, apoyado en la mano
    const e = clamp(at / 0.16, 0, 1), b2 = clamp((at - 0.3) / 0.2, 0, 1), j = Math.sin(at * 46) * 0.03 * Math.min(1, v / 6);
    f.tilt.rotation.z = 0.75 + 0.5 * e - 0.18 * b2 + j; f.tilt.rotation.x = -0.2 * e; f.tilt.position.set(-0.1, -0.34, 0); lL = 0.5 + 0.1 * b2; lR = 0.75 - 0.5 * e + j; kL = -1.2 - 0.7 * e; kR = -0.7 * (1 - e) - 0.05 - 0.2 * b2; aL = -2.2; aR = 0.6 - 1.5 * e; eL = 0.2; eR = 0.7; f.armR.rotation.x = -0.75; }
  else if (st === 7) { if (f.fall == null) pickFall(f, p); const o = fallPose(f, at, t); f.roT = o.ro || 0; f.tilt.rotation.set(o.tx, o.ty || 0, o.tz); f.tilt.position.set(o.px, o.py, 0); ({ lL, lR, kL, kR, aL, aR, eL, eR } = o); }
  else if (st === 14) { const s2 = Math.sin(t * 11 + p.i); f.tilt.rotation.z = 0.25 + s2 * 0.12; aL = -1.5 + s2 * 0.5; aR = 1.5 + s2 * 0.5; f.armL.rotation.x = -0.6; f.armR.rotation.x = 0.6; lL = 0.35; lR = -0.25; } // empujones
  else if (st === 9) { // CHILENA: voltereta hacia atrás con tijera de piernas
    const q = clamp(at / 0.55, 0, 1), e = q * q * (3 - 2 * q);
    f.tilt.rotation.z = e * Math.PI * 1.05; f.tilt.position.set(-0.15 * e, 0.15 + Math.sin(q * Math.PI) * 0.55, 0);
    lL = 0.9 - e * 1.8; lR = -0.7 + e * 2.6; aL = -1.6 + e * 0.4; aR = 1.6 - e * 0.4; f.armL.rotation.x = -0.6; f.armR.rotation.x = 0.6;
  }
  else if (st === 15) { // CABEZAZO: salta, se echa atrás y remata con la frente
    const air = py > 0.04, hit = at < 0.35 && f.prevAnim !== 15 ? 0 : 1;
    const up = f.hUp = ease1(f.hUp ?? 1, air ? clamp((vyR + 1.6) / 2.4, 0, 1) : 0, dt * 13), lean = air ? -0.42 + 0.74 * up : -0.35 * clamp(1 - at / 0.3, 0, 1);
    f.tilt.rotation.z = lean; aL = -0.35 + 1.45 * up; aR = aL + 0.15; eL = eR = 0.9; f.armL.rotation.x = 0.7; f.armR.rotation.x = -0.7;
    lL = air ? 0.75 : 0.15; lR = air ? -0.35 : -0.1; kL = air ? -1.2 : -0.2; kR = air ? -0.5 : -0.1;
  }
  else if (st === 16) { // PALOMITA: vuela de cabeza, horizontal, y cae
    const q = clamp(at / 0.5, 0, 1);
    f.tilt.rotation.z = -1.4 * Math.min(1, at / 0.1); f.tilt.position.set(0.35 * q, 0.62 * (1 - q * q), 0);
    aL = 2.5 - 1.6 * EZ((q - 0.3) / 0.3); aR = aL + 0.2; eL = eR = 0.35; f.armL.rotation.x = 0.5; f.armR.rotation.x = -0.5; lL = -0.35 - 0.2 * q; lR = -0.1 - 0.2 * q; kL = -0.85 * (1 - 0.6 * q); kR = -0.45;
  }
  else if (st === 17) { const e = EZ(at / 0.12), r = EZ((at - 0.14) / 0.2); f.tilt.rotation.z = 0.36 * e - 0.4 * r; aL = -0.5 * e + 0.5 * r; aR = -0.35 * e + 0.4 * r; f.armL.rotation.x = 0.95 * e - 0.45 * r; f.armR.rotation.x = -0.95 * e + 0.45 * r; lL = 0.28 * e; lR = -0.12 * e; kL = -0.42 * e; kR = -0.4 * e; f.tilt.position.y = -0.07 * e; } // control de pecho
  else if (st === 18) { const e = EZ(at / 0.12), r = EZ((at - 0.16) / 0.2), w = e * (1 - r); f.tilt.rotation.z = 0.14 * w; lR = 1.4 * w; kR = -1.35 * w - 0.1; lL = -0.06; kL = -0.16 - 0.12 * w; aL = 0.55 * w; aR = -0.5 * w; f.armL.rotation.x = 0.65 * w; f.armR.rotation.x = -0.65 * w; } // control de muslo
  else if (st === 19) { // TIJERA: de costado en el aire, piernas que se cruzan
    const q = clamp(at / 0.45, 0, 1);
    f.tilt.rotation.x = 1.15 * Math.min(1, at / 0.12); f.tilt.position.set(0, 0.2 + Math.sin(q * Math.PI) * 0.3, 0.2);
    lL = 1.3 - q * 2.1; lR = -0.6 + q * 2.3; aL = -1.7; aR = 1.7;
  }
  else if (st === 20 && f.gkMode === 1) { const q = clamp(at / 0.16, 0, 1); aL = aR = 1.1 + 1.0 * q; eL = eR = 1.6 * (1 - q) + 0.08; f.armL.rotation.x = -0.18; f.armR.rotation.x = 0.18; f.tilt.rotation.z = 0.18 - 0.4 * q; lL = 0.7; kL = -1.2; lR = -0.3; kR = -0.35; } // de puños
  else if (st === 20 && f.gkMode === 2) { const q = clamp(at / 0.3, 0, 1); aR = -1.1 + 2.5 * q; aL = 0.5; eR = 0.15; eL = 0.6; f.tilt.rotation.z = -0.5; f.tilt.position.y = -0.16; lL = 0.85; kL = -0.95; lR = -0.55; kR = -0.5; } // saque rodado con la mano
  else if (st === 20) { aL = aR = 2.75; eL = eR = 0.2; f.tilt.rotation.z = 0.1; kL = py > 0.04 ? -0.9 : -0.1; lL = py > 0.04 ? 0.6 : 0.05; lR = py > 0.04 ? -0.25 : -0.05; f.armL.rotation.x = -0.2; f.armR.rotation.x = 0.2; } // arquero arriba / saque
  else if (st === 21) { const w = Math.sin(at * 20); const s3 = Math.sin(at * 16); f.tilt.rotation.z = -0.42 + w * 0.08; f.tilt.rotation.x = s3 * 0.22; f.tilt.position.y = -0.09; aL = -1.0 + w * 0.6; aR = 1.0 - w * 0.6; f.armL.rotation.x = 0.7; f.armR.rotation.x = -0.7; lL = 0.25 + s3 * 0.65; lR = 0.25 - s3 * 0.65; kL = -0.35 - 0.5 * Math.max(0, -s3); kR = -0.35 - 0.5 * Math.max(0, s3); } // trastabilla: pasos torpes buscando el equilibrio
  else if (st === 10 && f.prevAnim === 9) { // tras la chilena: de espaldas en el piso y se levanta
    const q = clamp(at / 0.45, 0, 1); f.tilt.rotation.z = 1.45 * (1 - q * q); f.tilt.position.set(-0.1, -0.34 * (1 - q), 0); aL = -2.2 * (1 - q); aR = 2.2 * (1 - q); lL = 0.4 * (1 - q); lR = 0.3 * (1 - q);
  }
  else if (st === 10 && f.prevAnim === 16) { // tras la palomita: boca abajo y se levanta
    const q = clamp(at / 0.5, 0, 1); f.tilt.rotation.z = -1.4 * (1 - q * q); f.tilt.position.set(0.35 * (1 - q), -0.5 * (1 - q), 0); aL = -2.4 * (1 - q); aR = 2.4 * (1 - q);
  }
  else if (st === 10 && f.prevAnim === 3) { const o = slideUp(at); f.tilt.rotation.set(o.tx, 0, o.tz); f.tilt.position.set(o.px, o.py, 0); ({ lL, lR, kL, kR, aL, aR, eL, eR } = o); f.armL.rotation.x = o.ax; f.armR.rotation.x = -o.ax; }
  else if (st === 10 && f.prevAnim !== 11) { const r = EZ(at / 0.4), w = 1 - r; f.tilt.rotation.z = -0.38 * w; f.tilt.position.set(0, -0.2 * w, 0); lL = 0.75 * w; kL = -1.15 * w - 0.05; lR = 0.1 * w; kR = -0.9 * w - 0.05; aL = 0.6 * w; aR = 0.2 * w; f.armL.rotation.x = 0.4 * w; f.armR.rotation.x = -0.4 * w; } // recupera el equilibrio
  else if (st === 11) { // estirada de arquero: despega, vuela de lado con los brazos estirados y cae
    const side = f.diveSide || 1, q = clamp(at / 0.42, 0, 1);
    const roll = Math.min(1, at / 0.12) * vuelco(f.diveY || 0.5);
    const lift = Math.sin(q * Math.PI) * alza(f.diveY || 0.5);
    f.tilt.rotation.x = side * roll; f.tilt.position.set(0, lift + 0.15 * (1 - q), -side * ATRAS * Math.min(1, at / 0.12)); // igual que el cuerpo de la simulación: a la pelota llegan las MANOS
    aL = aR = 0.6 + 2.3 * EZ(at / 0.13); eL = eR = 0.15; f.armL.rotation.x = side * 0.25; f.armR.rotation.x = side * 0.25;
    lL = 0.35; lR = -0.25; kL = -0.25; kR = -0.85; if (at < 0.05) { f.tilt.position.y -= 0.15; kL = kR = -0.9; } // impulso y vuelo
  }
  else if (st === 10 && f.prevAnim === 11) { // queda tirado en el pasto y se levanta
    const side = f.diveSide || 1, q = clamp(at / 0.45, 0, 1);
    f.tilt.rotation.x = side * 1.45 * (1 - q * q); f.tilt.position.set(0, 0.05, -side * ATRAS * (1 - q));
    aL = aR = 2.6 * (1 - q); lL = 0.3; lR = -0.2; kL = kR = -0.5 * (1 - q);
  }
  else if (st === 13) { // postura de arquero: agachado, rodillas dobladas, manos adelante, saltitos de lado
    const lat = Math.abs(-p.vx * Math.sin(f.rf) + p.vz * Math.cos(f.rf));
    f.tilt.position.y = -0.17 + Math.abs(Math.sin(t * 7 + p.i)) * 0.025; f.tilt.rotation.z = -0.28;
    lL = lR = 0.55; kL = kR = -1.0; aL = aR = 0.45; eL = eR = 0.75; f.armL.rotation.x = 0.5; f.armR.rotation.x = -0.5;
    if (v > 0.3 && lat > 0.6 * v) { const s2 = Math.sin(ph * 2.2); lL = 0.55 + s2 * 0.18; lR = 0.55 - s2 * 0.18; f.tilt.position.y += Math.abs(s2) * 0.05; f.tilt.rotation.x = s2 * 0.06; } // pasos laterales
    else if (v > 0.3) { lL = 0.4 + Math.sin(ph * 1.6) * 0.35; lR = 0.4 - Math.sin(ph * 1.6) * 0.35; }
  }
  else if (st === 12) { aL = aR = 0.42; eL = eR = 0.95; f.armL.rotation.x = 0.12; f.armR.rotation.x = -0.12; f.tilt.rotation.z = 0.05; } // balón entre las dos manos, contra la barriga (el ajuste fino lo hace handsTo)
  if (f.prevAnim === 7 && (st === 0 || st === 13 || st === 22) && at < 0.46) { // se levanta apoyando una rodilla
    const o = risePose(at), w = o.w, mx = (a, b) => a + (b - a) * w; lL = mx(lL, o.lL); lR = mx(lR, o.lR); kL = mx(kL, o.kL); kR = mx(kR, o.kR); aL = mx(aL, o.aL); aR = mx(aR, o.aR); f.tilt.position.y = mx(f.tilt.position.y, o.y); f.tilt.rotation.z = mx(f.tilt.rotation.z, o.tz);
  }
  if ((rn || st === 1 || st === 2 || st === 12 || st === 22 || st === 13) && py <= 0.01 && !(f.prevAnim === 7 && at < 0.46)) f.tilt.position.y = Math.max(f.tilt.position.y, -0.02) + groundShift(lL, kL, lR, kR) * (rn ? 0.8 : 0.95); // el pie de apoyo pisa el pasto
  if (rn && BL && p.stam < 0.3) { const c = (0.3 - p.stam) / 0.3; if (v < 0.4) { const br = Math.sin(t * 5.2 + p.i) * 0.05; f.tilt.rotation.z -= (0.5 + br) * c; lL += 0.55 * c; lR += 0.55 * c; kL -= 0.35 * c; kR -= 0.35 * c; aL += 0.75 * c; aR += 0.75 * c; eL += 0.25 * c; eR += 0.25 * c; f.tilt.position.y -= 0.03 * c; } else { f.tilt.rotation.z -= 0.1 * c; f.tilt.rotation.x += Math.sin(ph * 1.3) * 0.05 * c; eL -= 0.35 * c; eR -= 0.35 * c; } } // cansado: manos en las rodillas o corre pesado
  if (f.landT > 0) f.tilt.position.y -= 0.14 * Math.sin(Math.PI * f.landT / 0.18); // flexiona al caer
  let gL = 0, gR = 0; f.gw = 0; f.fwB = null;
  if ((rn || (st === 1 && v > 0.5) || st === 12 || st === 13 || st === 22) && py <= 0.01) { // pies plantados de verdad
    const s = f.sm && f.smN ? f.sm : (f.sm = { x: f.tilt.rotation.x, z: f.tilt.rotation.z }), kk = Math.min(1, dt * (tk ? 30 : 16)), id = v < 0.4 && st === 0 ? 1 : 0; f.smN = true;
    f.idl = ease1(f.idl, id, dt * 4); const sw = Math.sin(t * 0.7 + p.i * 2.1) * f.idl; f.tilt.position.z += sw * 0.035; f.tilt.rotation.x += sw * 0.02;
    s.x += (f.tilt.rotation.x - s.x) * kk; s.z += (f.tilt.rotation.z - s.z) * kk; f.tilt.rotation.x = s.x; f.tilt.rotation.z = s.z;
    const w = st === 1 ? clamp((v - 0.5) / 1.5, 0, 0.85) : 1 - 0.7 * (rn ? f.wF || 0 : 0), fw = st === 12 ? null : footwork(f, p, BL, f.vivo19 && f.fis ? faseVieja(f.fis, v) : ph * 1.3, v, vf, t, dt, st === 22), dn = (fw && !(tk && st !== 24) ? fw.hy : 0) + (st === 13 ? 0.13 : st === 22 ? 0.08 : 0) + 0.06 * (f.wT || 0) + 0.012 * Math.sin(t * 1.9 + p.i) * f.idl + 0.1 * (f.landT || 0) / 0.18 + (tk ? tk.hy : 0);
    const o = gait(ph * 1.3, f.gvx, f.gvz, gaitLen(v, wS, wB, f.run | 0), { rx: s.x, ry: f.tilt.rotation.y, rz: s.z, x: f.tilt.position.x, z: f.tilt.position.z }, f.legL, f.legR, dn, clamp((Math.abs(f.turnS || 0) - 0.6) / 2, 0, 1), fw && (!tk || st === 24) ? addFeet(tk, fw) : tk, anchor(f, dt)); if (fw && BL && BL.owner === p.i && (!tk || st === 24)) f.fwB = fw;
    f.fwU = fw; if (f.rc && fw) { const R = f.rc, q = R.w * (1 - 0.45 * clamp((v - 4) / 4, 0, 1)); aL = mx1(aL, R.aL, q); aR = mx1(aR, R.aR, q); eL = mx1(eL, R.e, q); eR = mx1(eR, R.e, q); f.armL.rotation.x = mx1(f.armL.rotation.x, R.oL, q); f.armR.rotation.x = mx1(f.armR.rotation.x, -R.oR, q); }
    lL = mx1(lL, o.lL, w); lR = mx1(lR, o.lR, w); kL = mx1(kL, o.kL, w); kR = mx1(kR, o.kR, w); f.tilt.position.y = mx1(f.tilt.position.y, o.y, w); gL = o.xL * w; gR = o.xR * w; f.gw = w; f.gpL = o.pL; f.gpR = o.pR;
  } else { f.smN = false; f.fw = null; f.rc = null; }
  const pose = [lL, lR, aL, aR, f.tilt.rotation.x, f.tilt.rotation.y, f.tilt.rotation.z, f.tilt.position.x, f.tilt.position.y, f.tilt.position.z, f.armL.rotation.x, f.armR.rotation.x, kL, kR, eL, eR, gL, gR];
  if (f.blendT > 0 && f.fromPose) { // mezcla con la pose anterior
    f.blendT -= dt; const w = 1 - Math.max(0, f.blendT) / f.blendDur, e = w * w * (3 - 2 * w);
    if (!f.offP) f.offP = pose.map((x, i) => (i !== 5 && f.fromPose[i] != null ? f.fromPose[i] - x : 0)); // la diferencia con la pose de antes se va borrando mientras la nueva ya se mueve
    for (let i = 0; i < pose.length; i++) pose[i] += f.offP[i] * (1 - e);
  }
  if (SOFT.has(st) && f.softP && f.lastPose) { const qa = 30 * dt, qt = 7 * dt, qp = 2.6 * dt; for (let i = 0; i < pose.length; i++) { if (i === 5) continue; const q = i === 4 || i === 6 ? qt : i > 6 && i < 10 ? qp : i > 11 && i < 14 ? qa * 1.08 : qa, d = pose[i] - f.lastPose[i]; if (Math.abs(d) > q) pose[i] = f.lastPose[i] + Math.sign(d) * q; } } // ninguna articulación salta de un cuadro a otro
  f.softP = SOFT.has(st);
  f.lastPose = pose.slice();
  if (st !== 0 && st !== 8 || f.blendT > 0) { const tl = Math.cos(pose[4]) * Math.cos(pose[6]); if (tl < 0.8) pose[8] = floorFix(pose[4], pose[5], pose[6], pose[8], pose[0], pose[12], pose[1], pose[13], tl < 0.55 && (st === 3 || st === 7 || (st === 10 && py < 0.05))); }
  if (st === 7) pose[8] += fallAir(f, at); else f.roT = 0;
  f.ro = (f.ro || 0) + ((f.roT || 0) - (f.ro || 0)) * Math.min(1, dt * 16); // rueda sobre su propio eje (de la cabeza a los pies) y vuelve suave
  f.legL.rotation.z = pose[0]; f.legR.rotation.z = pose[1]; f.armL.rotation.z = pose[2]; f.armR.rotation.z = pose[3];
  f.tilt.rotation.set(pose[4], pose[5], pose[6]); f.tilt.position.set(pose[7], pose[8], pose[9]); f.armL.rotation.x = pose[10]; f.armR.rotation.x = pose[11];
  if (f.legL.shin) { f.legL.shin.rotation.z = pose[12]; f.legR.shin.rotation.z = pose[13]; }
  if (f.armL.fore) { f.armL.fore.rotation.z = pose[14]; f.armR.fore.rotation.z = pose[15]; }
  if (rn && v > 0.6) { f.chest.rotation.y = -pose[0] * 0.24 * kRun; f.chest.rotation.x = -f.tilt.rotation.x * 0.4; } // hombros al revés de la cadera
  else if (st === 0) f.chest.rotation.z = Math.sin(t * 1.9 + p.i) * 0.012 - 0.015;
  if (st === 2 && f.kick) f.chest.rotation.y = (f.kTw || 0) * Math.sin(clamp(at / 0.3, 0, 1) * Math.PI);
  if (tk) { f.chest.rotation.y = f.chest.rotation.y * (1 - tk.w) + tk.tw; f.chest.rotation.x -= tk.rx * 0.5; }
  if (f.legL.shin.foot && (rn || st === 12)) for (const l of [f.legL, f.legR]) l.shin.foot.rotation.z = clamp(-(l.rotation.z + l.shin.rotation.z) * 0.55, -0.35, 0.5); // tobillo
  if (f.gw > 0.3 && f.legL.shin.foot && !(f.blendT > 0)) { f.legL.shin.foot.rotation.z = clamp(f.gpL, -0.7, 0.6); f.legR.shin.foot.rotation.z = clamp(f.gpR, -0.7, 0.6); }
  if (f.rc) { f.chest.rotation.y = f.chest.rotation.y * (1 - f.rc.w) + f.rc.tw; f.chest.rotation.x += f.rc.bx; f.chest.rotation.z += f.rc.bz; }
  if (f.head) f.head.rotation.z = (st === 0 || st === 13 || st === 12) ? -pose[6] * 0.45 : 0; // la cabeza mira al frente
  { const s = Math.min(1, dt * 20), s2 = Math.min(1, dt * 40), S = f.smJ || (f.smJ = [0, 0, 0, 0, 0, 0]), J = [[f.chest.rotation, 'x'], [f.chest.rotation, 'y'], [f.chest.rotation, 'z'], [f.head && f.head.rotation, 'z'], [f.legL.shin && f.legL.shin.foot && f.legL.shin.foot.rotation, 'z'], [f.legR.shin && f.legR.shin.foot && f.legR.shin.foot.rotation, 'z']]; J.forEach(([o, a], i) => { if (o) o[a] = S[i] += (o[a] - S[i]) * (i > 3 ? s2 : s); }); } // tronco, cabeza y tobillos también cambian suave
  const cK = f.contact || 0; // hombro a hombro: se apoya contra el rival y saca el brazo
  if (Math.abs(cK) > 0.02) { f.tilt.rotation.x += -cK * 0.22; if (cK > 0) f.armR.rotation.x += -0.5 * cK; else f.armL.rotation.x += 0.5 * cK; }
  const bK = f.block || 0; // arquero achica: piernas abiertas y brazos abajo a los costados
  f.legL.rotation.x = 0.32 * bK + pose[16]; f.legR.rotation.x = -0.32 * bK + pose[17];
  f.legL.rotation.y = f.legR.rotation.y = 0;
  if (f.legL.shin.foot) { // hacia dónde apunta la punta del pie en el toque
    const T = st === 24 && tk ? tk : null, yL = (f.rc ? f.rc.yL : 0) + (T && T.s < 0 ? T.fy || 0 : 0), yR = (f.rc ? f.rc.yR : 0) + (T && T.s > 0 ? T.fy || 0 : 0), k = Math.min(1, dt * 26); f.yL = (f.yL || 0) + (yL - (f.yL || 0)) * k; f.yR = (f.yR || 0) + (yR - (f.yR || 0)) * k;
    f.legL.rotation.y = f.yL * 0.3; f.legL.shin.foot.rotation.y = f.yL * 0.7; f.legR.rotation.y = f.yR * 0.3; f.legR.shin.foot.rotation.y = f.yR * 0.7;
    const pt = (f.rc ? f.rc.pit : 0) + (T ? T.fp || 0 : 0); if (pt) ((f.rc ? f.rc.k : T.s) < 0 ? f.legL : f.legR).shin.foot.rotation.z += pt;
  }
  if (st === 2 && f.kick) { if (f.mir) f.legL.rotation.y = -(f.kRy || 0); else f.legR.rotation.y = f.kRy || 0; if (f.legL.shin.foot) { const ft = (f.mir ? f.legL : f.legR).shin.foot; ft.rotation.z = f.kick === 5 || f.kick === 2 ? -0.55 : f.kick === 6 ? 0.1 : 0.12; } }
  if (f.fis) f.fis.fwN = f.fwU; f.fwU = null;
  const FIS = cuerpo(f, p, t, dt, v, BL ? ballMesh.position : null, BL, TC.i === p.i ? t - TC.at : -1), RAG = st === 7 && FIS; f.vivo19 = FIS; if (FIS) f.ro = f.roT = 0; // movimientos y caídas de la 1.9.0
  if (BL && py < 0.3 && (st === 24 || st === 2 || st === 18)) { // el pie va de verdad al balón
    const bp = ballMesh.position, d = Math.hypot(bp.x - f.rx, bp.z - f.rz);
    if (st === 18 && d < 1.15 && bp.y < 1.0 && (BL.owner === p.i || at < 0.14)) { footP.copy(bp); footTo(f, !f.mir, footP, 0.45, footV); }
  }
  if (st === 3 || (st === 7 && !RAG) || st === 9 || st === 10 || st === 11 || st === 16 || st === 19 || st === 21) noSink(f);
  if (BL && py < 0.3 && TOCA.has(st)) footTouch(f, p, st, at, t, dt, v); else f.tw = 0;
  if (BL && (st === 15 || st === 16)) headTouch(f, p, t, dt); else f.hw = 0;
  if (st === 11 && BL && at > 0.04) { // las manos del arquero buscan el balón
    footV.copy(ballMesh.position); f.tilt.updateWorldMatrix(true, false); f.tilt.worldToLocal(footV); const dx = footV.x, dy = footV.y - 1.57, d = Math.hypot(dx, dy); f.hq = ease1(at < 0.06 ? 0 : f.hq, d < 1.6 && dy > -0.6 ? 0.7 : 0, dt * 9); if (f.hq > 0.01 && !FIS) { f.ha = ease1(f.hq < 0.12 ? 2.9 : f.ha, clamp(Math.atan2(dx, -dy), 1.3, 3.3), dt * 14); const a = f.ha, q = f.hq; f.armL.rotation.z += (a - f.armL.rotation.z) * q; f.armR.rotation.z += (a - f.armR.rotation.z) * q; }
    handReach(f, dt, 1.3);
  }
  if (!RAG && !f.glOn && f.gl && f.gl.lengthSq() > 1e-5) glide(f, dt, 0, 0, 0, 5);
  if (tk && f.head) f.head.rotation.y = tk.hd - f.chest.rotation.y * 0.6;
  if (f.head) { const R = f.rc, y = R ? R.hz : 0, z = R ? (R.look < 0 ? -0.34 * -R.look : 0.2 * R.look) : 0, k = Math.min(1, dt * 16); f.hY = (f.hY || 0) + (y - (f.hY || 0)) * k; f.hZ = (f.hZ || 0) + (z - (f.hZ || 0)) * k; f.head.rotation.y += f.hY; f.head.rotation.z += f.hZ; }
  if (st === 0 || (st === 13 && !FIS)) reactPose(f, t, dt, v); else if (f.rk && st !== 7) f.rk = null;
  if (Math.abs(f.ro) > 0.004) f.tilt.rotateY(f.ro);
  f.sadK = (f.sadK || 0) + ((f.sad && v > 0.3 ? 1 : 0) - (f.sadK || 0)) * Math.min(1, dt * 4); if (f.sadK > 0.02) { const q = f.sadK; f.chest.rotation.z -= 0.2 * q; if (f.head) { f.head.rotation.z -= 0.45 * q; f.head.rotation.y += Math.sin(t * 1.4) * 0.12 * q; } for (const a of [f.armL, f.armR]) a.rotation.z *= 1 - 0.5 * q; } // expulsado: cabeza abajo
  if (animHook) animHook(f, p, t, dt);
  if (bK > 0.02 && !FIS) { f.armL.rotation.x = f.armL.rotation.x * (1 - bK) + 0.95 * bK; f.armR.rotation.x = f.armR.rotation.x * (1 - bK) - 0.95 * bK; f.armL.rotation.z *= 1 - bK * 0.7; f.armR.rotation.z *= 1 - bK * 0.7; f.tilt.position.y -= 0.08 * bK; }
  if (st === 8) { // el festejo cuenta desde que deja de correr
    if (v > 1.1 || f.fsK !== p.celeb || at < dt * 1.5) { f.fsT = 0; f.fsK = p.celeb; f.fsN = p.celeb | 0; } else f.fsT += dt;
    const kd = f.fest ? festKind(p.celeb | 0, f.fsT) : p.celeb | 0; if (f.fest && kd !== f.fsN) { startFade(f); f.fadeD = 0.3; f.fsN = kd; f.celT0 = at; }
    celebrate(f, kd, at, p.i, v, dt, p.co); f.lastPose = null; }
  if (f.jfr) { f.fadeT += dt; const k = f.fadeT / (f.fadeD || 0.3); if (k >= 1) f.jfr = null; else fade(f, k); }
  const pega = f.fis && ((f.fis.kt >= 0 && f.fis.kt < 0.55)); suave(f, dt, f.une || 0, !pega && !(st === 2 && at < 0.14) && !(p.role === 'POR' && st !== 0 && st !== 13 && st !== 8) && st !== 9 && st !== 19, st === 7, f.une && (st === 2 || st === 1 || st === 25) ? 0.06 : f.une || 0, st === 10 || st === 7); f.une = 0;
  if (st === 2 && at < 0.045 && f.tw > 0.02 && f.tG) footTo(f, f.tF > 0, f.tG, Math.min(1, f.tw) * (1 - EZ(at / 0.045)), footV); // en el golpe manda el balón, no la inercia
  grab(f);
}

export function refEvent(kind, i) { if (kind === 'foul') { refS.pointT = 1.7; return; } if (kind === 'goal' || kind === 'half' || kind === 'siga' || kind === 'gk') { if (kind === 'siga' && refS.mT > 0) return; refS.m = kind; refS.mT = kind === 'siga' ? 1.1 : kind === 'gk' ? 1.6 : 3; refS.mx = i || 0; return; } if (i === -2) return; refS.cardT = 3.0; refS.ci = i; sceneCard(kind, i); if (refCard) refCard.material.color.set(kind === 'r' ? '#e11d2e' : '#ffd400'); }
export function shake(v) { shakeAmt = Math.max(shakeAmt, v); }
let bulletK = 0; const bQ = new THREE.Quaternion(), bV = new THREE.Vector3(), camLook3 = new THREE.Vector3();
// presentación antes del partido: la cámara da una vuelta por el estadio
let introT = 0, introDur = 1;
// CINEMÁTICA DE CAMPEONES: copa dorada que sube en el centro, cámara girando y confeti
// ===== PITAZO FINAL: el partido ya no avanza, pero la cancha sigue viva (solo dibujo, igual para el anfitrión y los invitados) =====
// los ganadores corren a abrazarse al centro, los que pierden se quedan apenados y el balón termina de rodar
let endS = null; const endV = new THREE.Vector3(), endL = new THREE.Vector3();
function endScene(m, dt) {
  if (m.ph !== 'end' || repCam) { endS = null; return; }
  if (!endS) { const w = m.result ? m.result.winner : m.celeb; let k = 0; endS = { t: 0, w, b: { ...m.ball, owner: -1 }, P: m.P.map((p) => ({ ...p, vx: p.vx || 0, vz: p.vz || 0, y: p.y || 0, k: p.t === w ? k++ : -1, chgT: 0, stun: 0 })) }; }
  endS.t += dt; const S = endS, b = S.b;
  b.vy -= 18 * dt; b.y += b.vy * dt; if (b.y < BR) { b.y = BR; b.vy = Math.abs(b.vy) > 1.5 ? -b.vy * 0.5 : 0; } const fr = Math.exp(-1.1 * dt); b.vx *= fr; b.vz *= fr; b.x += b.vx * dt; b.z += b.vz * dt; b.spin = b.top = 0;
  if (Math.abs(b.x) > L + 0.8) { b.x = Math.sign(b.x) * (L + 0.8); b.vx = 0; } if (Math.abs(b.z) > WD) { b.z = Math.sign(b.z) * WD; b.vz *= -0.4; }
  for (const p of S.P) {
    p.y = Math.max(0, p.y - 4 * dt); let wx = 0, wz = 0;
    if (p.k >= 0 && S.t > 0.35) { const a = 0.45 + p.k * 1.2566, tx = Math.cos(a) * 1.75, tz = Math.sin(a) * 1.35 + 1.5, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), v = Math.min(6.4, d * 3); if (d > 0.06) { wx = dx / d * v; wz = dz / d * v; } }
    else if (p.k < 0 && S.w >= 0) { const d = Math.hypot(p.x, p.z - 1.5) || 1; if (d < 5.5) { wx = (p.x || 0.3) / d * 1.3; wz = (p.z - 1.5) / d * 1.3 - 0.5; } } // los que pierden dejan sitio
    const q = Math.min(1, dt * 5); p.vx += (wx - p.vx) * q; p.vz += (wz - p.vz) * q; p.x += p.vx * dt; p.z += p.vz * dt;
    const v = Math.hypot(p.vx, p.vz), want = v > 0.8 ? Math.atan2(p.vz, p.vx) : p.k >= 0 ? Math.PI / 2 + (p.k - 2) * 0.22 : p.f; let df = want - p.f; df = Math.atan2(Math.sin(df), Math.cos(df)); p.f += df * Math.min(1, dt * 7);
    p.anim = 8; p.celeb = p.k >= 0 ? (p.human ? p.celeb | 0 : [0, 4, 14, 1, 6][p.k % 5]) : S.w < 0 ? 12 : 13;
  }
}
let cupT = 0, cupDur = 1, cupObj = null, cupBurst = 0;
export function startCup(sec, design) {
  if (!scene) return;
  const d = Number.isInteger(design) ? design : 2;
  if (cupObj && cupObj.userData.d !== d) { if (cupObj.parent) cupObj.parent.remove(cupObj); cupObj = null; }
  if (!cupObj) { cupObj = cupModel(d); cupObj.userData.d = d; }
  if (!cupObj.parent) scene.add(cupObj);
  cupT = cupDur = Math.max(0.01, sec); cupBurst = 0; introT = 0;
}
export function stopCup() { cupT = 0; if (cupObj && cupObj.parent) cupObj.parent.remove(cupObj); }
export function cupActive() { return cupT > 0; }
let introF = null; // fiesta de la salida: { k: papel|humo|fuegos, cols, luces }
export function setIntro(sec, fiesta) { introT = introDur = Math.max(0.01, sec); if (fiesta !== undefined) introF = fiesta; if (sec < 0.5) { introF = null; salidaFin(); } }
export function salidaYa(k, cols) { salidaIni(scene, k, cols, { lite: perfLv < 2 || CEL }); } // para verla en el editor
let repCam = null, repK = 0; export function setReplayK(k) { repK = k; } const repV = new THREE.Vector3(), repL = new THREE.Vector3();
export function setReplayCam(v) { repCam = v && Number.isFinite(v.gx) ? { gx: v.gx, side: v.side >= 0 ? 1 : -1, on: false } : null; }
export function toggleCam() { camMode = (camMode + 1) % 7; clasOn = false; ver.on = false; return camMode; }
export function confetti(team) {
  confLife = 4; conf.visible = true;
  const pal = [[1, 0.2, 0.2], [0.2, 0.5, 1], [1, 0.85, 0.2], [1, 1, 1], [0.2, 1, 0.5]]; const col = confGeo.attributes.color.array;
  for (let i = 0; i < confPos.length / 3; i++) {
    confPos[i * 3] = (Math.random() - 0.5) * 14 + (team === 0 ? 12 : team === 1 ? -12 : 0); confPos[i * 3 + 1] = 8 + Math.random() * 4; confPos[i * 3 + 2] = (Math.random() - 0.5) * 12;
    confVel[i * 3] = (Math.random() - 0.5) * 8; confVel[i * 3 + 1] = Math.random() * 5; confVel[i * 3 + 2] = (Math.random() - 0.5) * 8;
    const c = pal[(Math.random() * pal.length) | 0]; col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
  }
  confGeo.attributes.color.needsUpdate = true;
}

// Vista previa del editor: un muñeco grande en el centro de la cancha
// menu = true: el muñeco va a la derecha, mirando a la cámara, y de vez en cuando festeja
let prevMenu = false, prevNext = 0;
// vista del editor: qué parte se mira, giro con el mouse y acercamiento
export const PV = { focus: 'cuerpo', yaw: 0, zoom: 1, cy: 1, d: 4.4, move: 0 };
export function setPreviewMove(kind) { PV.move = kind || 0; }
// VISTA DEL ESTADIO para personalizarlo: gira alrededor de lo que se está cambiando. marco = lo que tapa el panel [derecha, abajo]
export const vista = { yaw: 0, pitch: 0.4, zoom: 1 }; let VV = null;
const MIRA = { cancha: [0, 0, 1, 58, 0.62, 0], vallas: [0, 1, -WD, 27, 0.3, 0.25], arcos: [L, 1.1, 0, 15, 0.3, -1.05], tribuna: [0, 4, -WD - 5, 46, 0.3, 0.3], hinchada: [0, 5, -WD - 7, 36, 0.3, 0], ambiente: [0, 7, -6, 66, 0.3, 0.35], extras: [-L * 0.55, 5, -4, 44, 0.24, 0.75], techo: [0, 7, -WD - 7, 45, 0.14, 0.32], gradas: [0, 2, 0, 64, 0.5, 0.35], torre: [0, 9, 0, 78, 0.34, 0.5], pant: [-L - 9, 7.5, 0, 38, 0.1, 1.15], estat: [-L - 2.2, 1.9, -WD - 1.5, 9, 0.16, 0.7], centro: [0, 0, 0, 24, 0.85, 0], salida: [0, 5, 0, 46, 0.22, 0.2] }; // punto, distancia, altura y giro
export function setVenueView(k, marco = [0, 0]) {
  if (!k) { if (VV) { VV = null; camera.clearViewOffset(); camera.fov = 42; camera.updateProjectionMatrix(); } return; }
  let M = MIRA[k] || null; if (M && venue && venue.sur && (k === 'tribuna' || k === 'hinchada' || k === 'techo')) M = [M[0], 1.6, -M[2] - 2, 27, 0.26, Math.PI + 0.25]; // la única tribuna está del lado de la cámara: se mira desde el otro
  if (k === 'ambiente' && venue && venue.techoSur.length) M = [0, 3, 0, 68, 0.62, 0.35]; // por encima del techo
  else if (k === 'techo') { if (venue && ['grande', 'mundial'].includes(venue.type)) M = [0, 11, -WD - 10, 42, 0.02, 0.3]; }
  else if (M && venue && venue.type === 'mundial' && ['tribuna', 'hinchada', 'ambiente', 'extras'].includes(k)) M = [M[0], 5, M[2], 29, 0.24, M[5]]; // bajo el techo
  const nueva = !VV || VV.k !== k; if (nueva && M) { vista.zoom = 1; vista.pitch = M[4]; vista.yaw = M[5]; } VV = { ...(VV || { p: M ? [...M] : null, o: [...marco] }), k, M, marco }; if (M && !VV.p) VV.p = [...M];
}
// el techo del lado de la cámara se quita mientras se juega para no tapar la cancha
function techoSurFrame(v) { if (venue && venue.techoSur.length && v !== venue.techoVe) { venue.techoVe = v; for (const o of venue.techoSur) o.visible = v; } }
function venueCam(dt) {
  techoSurFrame(!!VV.M);
  const f = Math.min(1, dt * 6); for (const i of [0, 1]) VV.o[i] += (VV.marco[i] - VV.o[i]) * f; const w = innerWidth, h = innerHeight, vfov = VV.M ? 42 : 2 * Math.atan(Math.tan(21 * Math.PI / 180) * 0.72 * (CEL ? 0.84 : 1)) * 57.2958;
  if (camera.fov !== vfov) camera.fov = vfov; camera.setViewOffset(w, h, VV.o[0] / 2, VV.o[1] / 2, w, h);
  if (!VV.M) { camera.position.set(0, 27, 30); camera.lookAt(0, 0, 1); return; }
  vista.pitch = clamp(vista.pitch, 0.1, 1.35); vista.zoom = clamp(vista.zoom, 0.5, 1.6); const P = VV.p; for (let i = 0; i < 6; i++) P[i] += ((i === 4 ? vista.pitch : i === 5 ? vista.yaw : VV.M[i]) - P[i]) * f;
  const util = Math.max(0.45, (w - VV.o[0]) / Math.max(1, h - VV.o[1])), c = Math.cos(P[4]); let d = P[3] * vista.zoom * clamp(1.35 / util, 1, 1.9); if (venue && venue.look && venue.look.ent !== 'auto') { const e = Math.hypot((P[0] + Math.sin(P[5]) * c * d) / (L + 32), (P[2] + Math.cos(P[5]) * c * d) / (WD + 32)); if (e > 1) d /= e; } // sin meterse dentro de los edificios
  camera.position.set(P[0] + Math.sin(P[5]) * c * d, Math.max(1.2, P[1] + Math.sin(P[4]) * d), P[2] + Math.cos(P[5]) * c * d); camera.lookAt(P[0], P[1], P[2]);
}
export function setPreview(o, menu = false) {
  prevMenu = menu; prevNext = 0;
  if (preview) { disposeFig(preview); preview = null; }
  if (!o) return;
  preview = buildFigure(o); preview.root.scale.setScalar(1.0); scene.add(preview.root);
}

/* ---------- dibujar ---------- */
// m: partido (o null en menús). me: índice del jugador local (-1 ninguno). smooth: suavizado (invitados)
let gateM = null, flareM = null; // aros del eslalon y bengalas del clásico
function extrasFrame(m, t) {
  const tg = m && m.drill && m.drill.tg; if (tg && !gateM) { gateM = gateModel(); scene.add(gateM.root); } if (gateM) { gateM.root.visible = !!tg; if (tg) { gateM.root.position.set(tg[0], 0, tg[1]); gateM.tick(t); } }
  const d = !!(m && m.cfg && m.cfg.derby); if (d && !flareM) { const T = m.cfg.teams; flareM = flares([T[0].colors[0], T[1].colors[0]], GFX === 'baja' ? 3 : 7); scene.add(flareM.root); } if (!d && flareM) { scene.remove(flareM.root); flareM.dispose(); flareM = null; } if (flareM) flareM.tick(t);
}
export function draw(m, dt, t, me, opts = {}) {
  autoRes(dt);
  if (cineFrame(dt, t)) { for (const l of labelEls) l.style.display = 'none'; return; } // cinemática 3D a pantalla completa
  // público: saltan con los goles, se paran cuando hay peligro, hacen la ola, flamean banderas y prenden bengalas
  const hype = m && m.ph === 'play' && Math.abs(m.ball.x) > L - 10 ? 1 : 0;
  hypeK += (hype - hypeK) * Math.min(1, dt * 2);
  if (m && m.ph === 'play' && olaT <= 0 && Math.random() < dt / 40) olaT = 7;
  if (olaT > 0) olaT -= dt;
  const olaW = -Math.PI + (1 - olaT / 7) * Math.PI * 3;
  if (crowd && crowd.userData.tick) crowd.userData.tick(t, dt, !!opts.cheer, hypeK, olaT > 0 && !opts.cheer ? olaW : -99);
  if (crowdX) { try { crowdXFrame(t, dt, !!opts.cheer); } catch { /* */ } }
  if (venue && venue.update) { try { venue.update(t, dt); } catch { /* */ } }
  // confeti
  try { rainFrame(dt); extrasFrame(m, t); } catch { /* */ }
  try { dogFrame(m && m.dog && m.dog.kind === 'dog' ? m : null, t, dt); } catch { /* */ }
  try { gfFrame(m, t, dt); droneFrame(m, t, dt); fanFrame(m, t, dt); dtFrame(m, t, dt); blackoutFrame(m, t, dt); salidaFrame(dt); } catch { /* */ }
  try { if (m && figs.length) bandaFrame(m, ballMesh.position, t, dt, animFig, fakeP, GFX === 'baja' || CEL, m.dog && m.dog.kind === 'dt' ? (m.dog.x > 0 ? 1 : 0) : -1); else bandaHide(); } catch { /* */ }
  if (confLife > 0) {
    confLife -= dt;
    for (let i = 0; i < confPos.length / 3; i++) { confVel[i * 3 + 1] -= 6 * dt; confVel[i * 3] *= 0.99; confVel[i * 3 + 2] *= 0.99; for (let k = 0; k < 3; k++) confPos[i * 3 + k] += confVel[i * 3 + k] * dt; if (confPos[i * 3 + 1] < 0) confPos[i * 3 + 1] = 0; }
    confGeo.attributes.position.needsUpdate = true; if (confLife <= 0) conf.visible = false;
  }
  if (!m) { // menú: cámara orbitando
    for (const f of figs) f.root.visible = false;
    for (const b of blobs) b.visible = false; for (const r of rings) r.visible = false;
    ballMesh.visible = false; ballShadow.visible = false; trail.visible = false; if (ref) ref.root.visible = false;
    for (const l of labelEls) l.style.display = 'none';
    if (VV) { venueCam(dt); present(renderer, scene, camera, GFX !== 'baja'); return; }
    if (preview) {
      const ry = prevMenu ? -Math.PI / 2 + 0.38 + Math.sin(t * 0.5) * 0.1 : -Math.PI / 2 + PV.yaw;
      if (prevMenu) { if (!prevNext) prevNext = t + 3; else if (t > prevNext) { prevNext = t + 9; prevCelT = 2.6; } }
      preview.root.visible = true; preview.root.position.set(0, 0, 0); preview.root.rotation.y = ry;
      preview.f = preview.f || { anim: 0 };
      prevCelT = Math.max(0, prevCelT - dt);
      if (!prevMenu && PV.move === 'run') animFig(preview, { i: 0, vx: 5.4 * Math.cos(preview.rf), vz: 5.4 * Math.sin(preview.rf), anim: 0, celeb: 0, chgT: 0, runPh: 0 }, t, dt);
      else animFig(preview, { i: 0, vx: 0, vz: 0, anim: 8, celeb: prevCelT > 0 ? prevCel : 12, chgT: 0, runPh: 0 }, t, dt);
      preview.root.rotation.y = ry; preview.root.position.set(0, 0, 0);
      if (!prevMenu) { const F = { cara: [1.76, 1.35], cuerpo: [0.98, 4.3], botas: [0.3, 1.9] }[PV.focus] || [0.98, 4.3], kf = Math.min(1, dt * 7); PV.cy += (F[0] * (0.94 + 0.06 * preview.body.scale.y) - PV.cy) * kf; PV.d += (F[1] * PV.zoom - PV.d) * kf; const ox = PV.d * 0.36 * camera.aspect * 0.36; camera.position.set(ox, PV.cy + PV.d * 0.06, PV.d); camera.lookAt(ox, PV.cy, 0); present(renderer, scene, camera, GFX !== 'baja'); return; }
      const ox = prevMenu ? -Math.min(1.35, Math.max(0, camera.aspect - 0.75) * 1.05) : 1.1;
      camera.position.set(ox, prevMenu ? 1.15 : 1.5, prevMenu ? 4.1 : 4.6); camera.lookAt(ox, prevMenu ? 1.12 : 1.0, 0); // muñeco a la izquierda, panel a la derecha
    } else {
      camera.position.set(Math.sin(t * 0.08) * 40, 22, Math.cos(t * 0.08) * 40); camera.lookAt(0, 0, 0);
    }
    present(renderer, scene, camera, GFX !== 'baja');
    return;
  }
  if (preview) preview.root.visible = false;
  ballMesh.visible = true; ballShadow.visible = true; trail.visible = true;
  const k = Math.min(1, opts.fino ? 1 : dt * (opts.smooth ? 14 : 30)); // fino: ya viene suavizado (invitados)
  endScene(m, dt); BL = endS ? endS.b : m.ball; if (m.ph === 'play') seeTouch(BL, ballMesh.position, t, m.P);
  m.P.forEach((p0, i) => {
    figT[i] = p0.t;
    let p = endS ? endS.P[i] : p0; const f = figs[i], SA = introT > dt && introDur > 1 ? sale(introDur - introT, introDur, p0.t, i % 5) : null; if (!f || !p) return; if (SA) { p = { ...p0, ...SA, anim: 0 }; f.rx = SA.x; f.rz = SA.z; f.rf = SA.f; } // salen caminando
    f.root.visible = true; blobs[i].visible = true; f.fest = m.ph === 'goal' && !m.drill; f.sad = p.outT > 0 && p.outT < 1e4;
    f.rx += (p.x - f.rx) * k; f.rz += (p.z - f.rz) * k;
    let df = p.f - f.rf; df = Math.atan2(Math.sin(df), Math.cos(df)); f.rf += df * Math.min(1, dt * 18);
    { // contacto con el rival más cercano (forcejeo) y arquero achicando el mano a mano
      let best = null, bd = 0.95;
      for (const q of m.P) { if (q.t === p.t) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); const air = (p.y || 0) > 0.04 && (q.y || 0) > 0.04 && d < 1.4; if ((d < bd || air) && (m.ball.owner === p.i || m.ball.owner === q.i || air)) { bd = d; best = q; } }
      const tgt = best && p.role !== 'POR' && (p.anim === 0 || p.anim === 12 || p.anim === 15) ? Math.sign(-(best.x - p.x) * Math.sin(f.rf) + (best.z - p.z) * Math.cos(f.rf)) || 1 : 0;
      f.contact = (f.contact || 0) + (tgt - (f.contact || 0)) * Math.min(1, dt * 10);
      const car = m.ball.owner >= 0 ? m.P[m.ball.owner] : null;
      const blk = p.role === 'POR' && p.anim === 13 && car && car.t !== p.t && Math.hypot(car.x - p.x, car.z - p.z) < 4.5 ? 1 : 0;
      f.block = (f.block || 0) + (blk - (f.block || 0)) * Math.min(1, dt * 8);
    }
    { const kv = m.ph === 'play' || m.rp ? TUNE.pace : 1, vx0 = p.vx, vz0 = p.vz; p.vx *= kv; p.vz *= kv; animFig(f, p, t, dt); p.vx = vx0; p.vz = vz0;
      let cer = i === me || m.ball.owner === i; if (!cer && !endS) for (const q of m.P) if (q !== p0 && Math.abs(q.x - p.x) < 2.2 && Math.abs(q.z - p.z) < 2.2) { cer = true; break; } apunta(f, p, cer && !endS && !cineOnly(p)); } // los pasos van al ritmo real del juego: el pie no patina
    if (printOn && (p.y || 0) < 0.05) { // huellas
      f.stepD = (f.stepD || 0) + Math.hypot(p.vx, p.vz) * dt;
      if (f.stepD > 0.75) { f.stepD = 0; f.stepS = -(f.stepS || 1); const ox = -Math.sin(f.rf) * 0.12 * f.stepS, oz = Math.cos(f.rf) * 0.12 * f.stepS;
        tmpM.makeRotationY(-f.rf); tmpM.setPosition(f.rx + ox, 0.03, f.rz + oz); prints.setMatrixAt(printI, tmpM); printI = (printI + 1) % 360; prints.count = Math.max(prints.count, printI === 0 ? 360 : printI); prints.instanceMatrix.needsUpdate = true; }
    }
    blobs[i].position.set(f.rx, 0.025, f.rz); { const hy = Math.max(0, p.y || 0); blobs[i].scale.setScalar(1 - Math.min(0.45, hy * 0.5)); blobs[i].material.opacity = 0.5 - Math.min(0.28, hy * 0.3); } // sombra más chica al saltar
    rings[i].visible = !endS && !!(p.human || p.star); rings[i].position.set(f.rx, 0.04, f.rz);
    rings[i].material.color.set(i === me ? '#ffd62e' : p.human ? '#7dd3fc' : '#ff9d00');
    if (p.star && !p.human) { rings[i].material.opacity = 0.55 + Math.sin(t * 6) * 0.35; rings[i].scale.setScalar(1.1 + Math.sin(t * 6) * 0.12); } else { rings[i].material.opacity = 0.9; rings[i].scale.setScalar(1); }
  });
  BL = null; cuerpoVivo(perfLv < 2); pasoFisica(m, figs, Math.max(0, dt) * (m.slowT > 0 ? 0.4 : 1), t);
  if (ref) { // árbitro: diagonal a unos metros del balón; con tarjeta va hacia el jugador
    const bp = ballMesh.position; let tx, tz;
    refS.cardT = Math.max(0, refS.cardT - dt); refS.pointT = Math.max(0, refS.pointT - dt);
    if (refS.cardT > 0 && figs[refS.ci]) { const cf = figs[refS.ci]; tx = cf.rx - 1.3; tz = cf.rz + (cf.rz > 0 ? -1.3 : 1.3); }
    else { tx = bp.x * 0.82; tz = bp.z + (bp.z > 0 ? -6.5 : 6.5); }
    refS.mT = Math.max(0, (refS.mT || 0) - dt); const md = refS.mT > 0 && !(refS.cardT > 0) ? refS.m : ''; if (md === 'goal' || md === 'half') { tx = 0; tz = -2; }
    tx = clamp(tx, -(L - 2), L - 2); tz = clamp(tz, -(WD - 1), WD - 1);
    const SA = introT > dt && introDur > 1 ? sale(introDur - introT, introDur, 0, -1) : null; if (SA) { refS.x = SA.x; refS.z = SA.z; tx = SA.x; tz = SA.z; }
    const dx = tx - refS.x, dz = tz - refS.z, dd = Math.hypot(dx, dz), want = dd < 0.6 ? 0 : Math.min(7.2, dd * 1.4);
    const ax = (dd ? dx / dd * want : 0) - refS.vx, az = (dd ? dz / dd * want : 0) - refS.vz, kk = Math.min(1, dt * 3.5);
    refS.vx += ax * kk; refS.vz += az * kk; refS.x += refS.vx * dt; refS.z += refS.vz * dt;
    const fa = refS.cardT > 0 && figs[refS.ci] ? Math.atan2(figs[refS.ci].rz - refS.z, figs[refS.ci].rx - refS.x) : md === 'goal' ? Math.atan2(-refS.z, -refS.x) : md === 'gk' ? Math.atan2(-refS.z, (refS.mx ? L : -L) - refS.x) : Math.atan2(bp.z - refS.z, bp.x - refS.x);
    if (SA) { refS.vx = 0; refS.vz = SA.vz; refS.f = SA.f; } let df = (SA ? SA.f : fa) - refS.f; df = Math.atan2(Math.sin(df), Math.cos(df)); refS.f += df * Math.min(1, dt * 6);
    ref.rx = refS.x; ref.rz = refS.z; ref.rf = refS.f; ref.root.visible = true;
    animFig(ref, { i: 77, vx: refS.vx, vz: refS.vz, anim: 0, chgT: 0, runPh: 0, celeb: 0, role: 'ARB', y: 0 }, t, dt);
    if (refS.cardT > 0 && refS.cardT < 2.0) { ref.armR.rotation.z = 2.9; if (ref.armR.fore) ref.armR.fore.rotation.z = 0.1; refCard.visible = true; }
    else { refCard.visible = false; const aL = ref.armL, aR = ref.armR; if (refS.pointT > 1.3) { aR.rotation.set(-0.45, 0, 1.75); if (aR.fore) aR.fore.rotation.z = 1.85; } /* pita */ else if (refS.pointT > 0) { aR.rotation.z = 1.5; aR.rotation.x = -0.3; if (aR.fore) aR.fore.rotation.z = 0.05; }
      else if (md === 'goal' || md === 'gk') { const k = Math.min(1, refS.mT * 4); aR.rotation.z += (1.35 - aR.rotation.z) * k; aR.rotation.x *= 1 - k; if (aR.fore) aR.fore.rotation.z *= 1 - k; } // señala la media cancha o el arco
      else if (md === 'half') { const k = Math.min(1, refS.mT * 4); for (const a of [aL, aR]) { a.rotation.z += (2.75 - a.rotation.z) * k; if (a.fore) a.fore.rotation.z *= 1 - k; } }
      else if (md === 'siga') { const q = Math.sin((1.1 - refS.mT) / 1.1 * Math.PI), z = 0.35 + q * 1.15; for (const a of [aL, aR]) { a.rotation.z = z; if (a.fore) a.fore.rotation.z = 0.25; } } }
  }
  // balón (los invitados extrapolan un poco con la velocidad)
  const b = endS ? endS.b : m.ball;
  const bx = b.x + (opts.smooth ? b.vx * (opts.lag || 0) : 0), bz = b.z + (opts.smooth ? b.vz * (opts.lag || 0) : 0);
  // pelota más chica SOLO en el dibujo (la física sigue con BR): ~36 cm de lejos para que se vea, ~26 cm detrás del jugador (real: 22)
  const bS = sceneNow() ? 0.34 : camMode === 5 ? 0.46 : camMode === 6 ? 0.36 : camMode === 3 ? 0.38 : camMode === 0 || camMode === 4 ? 0.52 : 0.44, vr = BR * 1.15 * bS; ballMesh.scale.setScalar(bS);
  const of = !endS && b.owner >= 0 ? figs[b.owner] : null, kb = of && of.vivo19 && of.fis && of.fis.mv ? of.fis.bo || [0, 0] : null, kt = kb ? { bx: kb[0], bz: kb[1] } : of && (of.fwB || of.tk); ballOfX += ((kt ? kt.bx * Math.cos(of.rf) - kt.bz * Math.sin(of.rf) : 0) - ballOfX) * Math.min(1, dt * 26); ballOfZ += ((kt ? kt.bx * Math.sin(of.rf) + kt.bz * Math.cos(of.rf) : 0) - ballOfZ) * Math.min(1, dt * 26); // en los regates el balón va con el pie
  ballMesh.position.lerp(tmpV.set(bx + ballOfX, Math.max(vr, b.y - BR + vr), bz + ballOfZ), opts.smooth ? Math.min(1, dt * 20) : 1);
  if (TC.punt && t - TC.at < 0.12 && t >= TC.at && !b.hold) ballMesh.position.y -= 0.42 * (1 - (t - TC.at) / 0.12); // el arquero la suelta y le pega abajo
  { const g = b.hold && b.owner >= 0 ? figs[b.owner] : null; if (g && g.vivo19 && holdW < 0.02 && enManos(g.animCode)) holdW = 1; holdW += ((g && enManos(g.animCode) && g.armL.fore ? 1 : 0) - holdW) * Math.min(1, dt * 14); // el arquero la tiene de verdad entre las manos
    if (g && holdW > 0.02 && g.armL.fore) { g.root.updateWorldMatrix(true, true); hA.set(0, -0.3, 0); g.armL.fore.localToWorld(hA); hB.set(0, -0.3, 0); g.armR.fore.localToWorld(hB); hA.add(hB).multiplyScalar(0.5); if (g.vivo19) { hE.lerp(hA, Math.min(1, dt * 30)); hA.copy(hE); } ballMesh.position.lerp(hA, holdW); } else hE.copy(ballMesh.position); }
  for (const side of [-1, 1]) if (nets[side]) nets[side].mueve(ballMesh.position, vr, dt * (m.slowT > 0 ? 0.4 : 1)); // la red de tela: el balón la estira
  { // rueda de verdad: gira justo lo que avanza, sobre el eje que toca (antes patinaba y giraba para cualquier lado)
    const px = ballMesh.position.x, pz = ballMesh.position.z, dx = px - rodX, dz = pz - rodZ, d = Math.hypot(dx, dz); rodX = px; rodZ = pz; if (d > 1e-4 && d < 2) { rodV.set(dz / d, 0, -dx / d); rodQ.setFromAxisAngle(rodV, Math.min(0.9, d / vr * (b.y > BR + 0.1 ? 0.45 : 1))); ballMesh.quaternion.premultiply(rodQ); }
    if (b.spin) { rodV.set(0, 1, 0); rodQ.setFromAxisAngle(rodV, b.spin * dt * 14); ballMesh.quaternion.premultiply(rodQ); }
  }
  ballShadow.position.set(ballMesh.position.x, 0.02, ballMesh.position.z); ballShadow.scale.setScalar(clamp(1 - b.y * 0.08, 0.4, 1) * (bS + 0.06));
  trailHist.unshift([ballMesh.position.x, ballMesh.position.y, ballMesh.position.z]); if (trailHist.length > 18) trailHist.pop();
  const bsp = Math.hypot(b.vx, b.vz), fx = Math.abs(b.spin || 0) > 0.3 ? '#ffd23f' : (b.top || 0) > 0.45 ? '#ff6b5d' : (b.top || 0) < -0.45 ? '#7de3ff' : null, fast = bsp > 13 || (fx && bsp > 8 && b.y > 0.5);
  for (let i = 0; i < 18; i++) { const h = trailHist[Math.min(i, trailHist.length - 1)]; trailPos[i * 3] = h[0]; trailPos[i * 3 + 1] = h[1]; trailPos[i * 3 + 2] = h[2]; }
  trail.geometry.attributes.position.needsUpdate = true; trail.material.opacity = fast ? Math.min(0.9, 0.35 + (bsp - 13) * 0.04) : 0; trail.material.color.set(fx || trailColor(bsp));
  try { vidaFrame(m, ballMesh.position, t, dt); } catch { /* adorno */ }
  try { fxFrame(m, figs, ballMesh.position, dt, venueSurface()); } catch (err) { /* un efecto nunca debe romper el partido */ }
  try { aimFrame(m, me, opts.inp, figs, t, penVe); } catch (err) { /* idem */ }
  for (const sd of [-1, 1]) { const o = repCam && Math.sign(repCam.gx) === sd ? 0.3 : 0.6; for (const mt of netMats[sd] || []) mt.opacity += (o - mt.opacity) * Math.min(1, dt * 6); } // en la repetición la red no tapa la jugada
  // cámara
  const target = opts.follow != null && figs[opts.follow] ? figs[opts.follow].rx * 0.35 + ballMesh.position.x * 0.65 : ballMesh.position.x;
  const tx = clamp(target * 0.75, -17, 17); cx += (tx - cx) * Math.min(1, dt * 4);
  const sh = shakeAmt; shakeAmt *= Math.pow(0.02, dt);
  const rnd = () => (Math.random() - 0.5) * sh;
  const goalZoom = m.ph === 'goal' ? 1 : 0; let fov = 42;
  if (cupT > 0 && cupObj) {
    cupT = Math.max(0, cupT - dt);
    const el = cupDur - cupT, k = Math.min(1, el / 1.6), e = 1 - Math.pow(1 - k, 3);
    cupObj.position.set(0, -1.9 + e * 2.3 + Math.sin(el * 2.2) * 0.06 * e, 0);
    cupObj.rotation.y = el * 0.9; cupObj.scale.setScalar(1.25);
    const st = cupObj.getObjectByName('star'); if (st) st.rotation.y = el * 3;
    const ang = 0.6 + el * 0.42, rad = 13 - Math.min(1, el / 3) * 5.5;
    camera.position.set(Math.sin(ang) * rad, 3.2 + Math.max(0, 3 - el) * 1.6, Math.cos(ang) * rad);
    camera.lookAt(0, 1.5, 0);
    cupBurst -= dt; if (el > 1.2 && cupBurst <= 0) { confetti(2); cupBurst = 1.3; }
    if (cupT <= 0) stopCup();
  }
  const C = { m, figs, blobs, rings, ref, refCard, camera, dt, t, me, dog: dogG, drone: droneG, util: utilFig, fan: fanFig, guard: fanGuard, dt3: dtFig, gf: gfFig, dts: bandaFigs(), pk: penaltyTaker(m), introT: introT > dt ? introT : 0, introDur, introK: 1 - introT / introDur, endS, off: !!repCam || cupT > 0 || introDur < 0.5 && introT > 0, all: [...figs, ref, utilFig, fanFig, fanGuard, dtFig, gfFig] };
  if (introT > 0) {
    if (introF && introF.k && introDur - introT > (introDur < 7 ? 1.35 : 2.1)) { salidaIni(scene, introF.k, introF.cols, { lite: perfLv < 2 || CEL }); introF.k = null; }
    introT = Math.max(0, introT - dt);
    const k = 1 - introT / introDur, e = k * k * (3 - 2 * k), ang = -2.4 + e * 2.9;
    const rad = 1 - e * 0.18, hgt = 11.5 - e * 3.5;
    camera.position.set(Math.sin(ang) * rad * 27, hgt, Math.cos(ang) * rad * 21);
    camera.lookAt(0, 0.5, 0);
    if (introT <= 0) cx = 0;
  }
  let evOn = false; try { evOn = sceneFrame(C); } catch (er) { console.warn('escena', er); }
  let pk = introT > 0 || cupT > 0 || evOn ? -1 : penaltyTaker(m);
  if (pk >= 0) { if (pk !== penLast || penHold <= 0) penT = 0; penLast = pk; penHold = m.pens ? 9 : 2.4; } else if (penHold > 0 && !evOn && introT <= 0 && cupT <= 0 && !repCam && (m.ph === 'play' || m.ph === 'goal') && (m.pens || m.ph === 'goal' || penHold > 1.1)) { penHold -= dt; pk = penLast; } // ver entrar el balón; en la tanda se queda hasta el siguiente
  else { penHold = 0; penLast = -1; }
  penVe = pk >= 0 && !!figs[pk];
  if (penVe) { // penal: cámara fija detrás y a un costado del que patea: se ven él, el balón y el arquero
    if (penaltyTaker(m) >= 0) penG = Math.sign(m.ball.x) || 1; const sg = penG, sX = sg * (L - 4.5); penT += dt; const e = Math.min(1, penT / 6), zoom = 0.9 * e * (2 - e); // se acerca despacio
    penCam.set(sX - sg * (7.6 - zoom), 2.75, sg * 1.9); camera.position.copy(penCam); camera.lookAt(sg * L, 0.45, sg * 0.1);
    penOn = true;
  }
  else if (introT > 0 || cupT > 0 || evOn) { if (evOn) penOn = false; /* presentación, copa o mini cinemática */ }
  else if (repCam) { // REPETICIÓN: desde atrás del arco, a un costado, siguiendo el balón
    const bp = ballMesh.position, sg = Math.sign(repCam.gx) || 1;
    const A = repK < 0.52, sd2 = repCam.side; // 1ª toma: a ras de cancha siguiendo la jugada; 2ª: desde atrás del arco
    const tx = A ? bp.x - sg * 5 : repCam.gx + sg * 7.5, ty = A ? 1.9 + Math.max(0, bp.y - 1) * 0.3 : 5.2 + Math.max(0, bp.y - 1.5) * 0.4, tz = A ? clamp(bp.z + (bp.z > 0 ? -1 : 1) * 8, -WD, WD) : clamp(bp.z * 0.45 + sd2 * 6.5, -16, 16);
    if (!repCam.on || repCam.A !== A) { repCam.on = true; repCam.A = A; repV.set(tx, ty, tz); repL.set(bp.x, 0.8, bp.z); }
    const kq = Math.min(1, dt * 2.2); repV.x += (tx - repV.x) * kq; repV.y += (ty - repV.y) * kq; repV.z += (tz - repV.z) * kq;
    repL.lerp(tmpV.set(bp.x, Math.max(0.6, bp.y * 0.7), bp.z), Math.min(1, dt * 4));
    camera.position.copy(repV); camera.lookAt(repL);
  }
  else if (endS && endS.t > 1.1) { // pitazo final: la cámara se acerca despacio a los que festejan
    const e = endS.t - 1.1, a = 0.35 - Math.min(0.7, e * 0.05), r = 10.5; if (!endS.cam) { endS.cam = 1; endV.copy(camera.position); endL.set(cx * 0.95, 0.5, 0); }
    const q = Math.min(1, dt * 1.6); endV.lerp(tmpV.set(Math.sin(a) * r, 3.1, 1.5 + Math.cos(a) * r), q); endL.lerp(tmpV.set(0, 3, 0.5), q); camera.position.copy(endV); camera.lookAt(endL);
  }
  else if (grandpaFrame(m, t, dt)) { /* el abuelito festeja */ }
  else if (camMode === 2) { if (penOn) penOn = false; camera.position.set(cx * 0.95 + rnd(), 9 - goalZoom * 1.5 + rnd(), 23 - goalZoom * 3 + rnd()); camera.lookAt(cx * 0.95, 0.6, 0); }
  else if (camMode === 3 && me >= 0 && figs[me]) { // detrás de tu jugador, pero se aleja para que siempre veas el balón
    if (penOn) penOn = false;
    const f = figs[me], sg = (m.P[me].t === 0) !== (m.half >= 2) ? 1 : -1, bp = ballMesh.position;
    const dB = Math.hypot(bp.x - f.rx, bp.z - f.rz), far = clamp(dB / 18, 0, 1);
    const rear = sg * Math.min(sg * f.rx, sg * bp.x + 2); // lo que esté más atrás: tu jugador o el balón
    let tx = rear - sg * (9 + far * 8), ty = 6.5 + far * 6 + Math.max(0, bp.y - 2) * 0.5; const tz = (f.rz * 0.6 + bp.z * 0.4) * 0.8;
    const lim = L + 2.5, over = Math.abs(tx) - lim; if (over > 0) { tx = Math.sign(tx) * lim; ty += over * 0.9; } // no entrar a la tribuna
    const k3 = Math.min(1, dt * 3.5);
    penCam.x += (tx - penCam.x) * k3; penCam.y += (ty - penCam.y) * k3; penCam.z += (tz - penCam.z) * k3;
    camLook3.lerp(tmpV.set((f.rx + bp.x) * 0.5 + sg * (4 - far * 2.5 - Math.min(6, Math.max(0, over) * 1.4)), 0.5, (f.rz + bp.z) * 0.5 * 0.75), Math.min(1, dt * 4));
    camera.position.set(penCam.x + rnd(), penCam.y + rnd(), penCam.z + rnd()); camera.lookAt(camLook3);
  }
  else if (camMode === 4) { // CLÁSICA: desde arriba y en diagonal, siguiendo de cerca el balón; se abre si tu jugador queda lejos
    if (penOn) penOn = false;
    const bp = ballMesh.position, f = me >= 0 ? figs[me] : null, b = m.ball, own = b.owner >= 0 ? m.P[b.owner] : null, vx = own ? own.vx : b.vx, vz = own ? own.vz : b.vz;
    let ax = bp.x + clamp(vx * 0.32, -4, 4), az = bp.z + clamp(vz * 0.22, -2.5, 2.5), h = 17;
    if (f && m.P[me].outT <= 0) { const dx = f.rx - bp.x, dz = f.rz - bp.z, d = Math.hypot(dx, dz), w = clamp((d - 5) / 12, 0, 1); ax += dx * 0.42 * w; az += dz * 0.42 * w; h += clamp(d - 9, 0, 22) * 0.62; }
    ax = clamp(ax, -(L - 5), L - 5); az = clamp(az, -(WD - 6), WD - 5);
    if (!clasOn) { clasOn = true; clas.x = ax; clas.z = az; clas.h = h; }
    clas.x += (ax - clas.x) * Math.min(1, dt * 3.4); clas.z += (az - clas.z) * Math.min(1, dt * 3.4); clas.h += (h - clas.h) * Math.min(1, dt * 1.6);
    const H = clas.h - goalZoom * 2; camera.position.set(clas.x - H * 0.2 + rnd(), H + rnd(), clas.z + H * 0.72 + rnd()); camera.lookAt(clas.x, 0, clas.z);
  }
  else if (camMode === 5) { // NORMAL CON ZOOM: el mismo ángulo de la normal, más cerca; se abre si tu jugador y el balón se separan
    if (penOn) penOn = false; const bp = ballMesh.position, f = me >= 0 && m.P[me].outT <= 0 ? figs[me] : null, dx = f ? f.rx - bp.x : 0, dz = f ? f.rz - bp.z : 0, w = clamp((Math.hypot(dx, dz) - 6) / 12, 0, 1) * 0.45, ax = clamp((bp.x + dx * w) * 0.88, -21, 21), az = clamp((bp.z + dz * w) * 0.4, -5, 5), D = clamp(0.72 + Math.max(0, Math.abs(dx) / Math.max(1, camera.aspect) * 1.7 - 9) * 0.03 + Math.max(0, Math.abs(dz) - 12) * 0.02, 0.72, 1.05);
    if (!ver.on) { ver.on = true; ver.x = ax; ver.z = az; ver.D = D; } ver.x += (ax - ver.x) * Math.min(1, dt * 4); ver.z += (az - ver.z) * Math.min(1, dt * 3); ver.D += (D - ver.D) * Math.min(1, dt * 2); const g = (ver.D - goalZoom * 0.08) * (CEL ? 0.84 : 1); fov = clamp(2 * Math.atan(Math.tan(21 * Math.PI / 180) * g) * 57.2958, 18, 46);
    camera.position.set(ver.x + rnd(), 27 + rnd(), 30 + ver.z * 0.5 + rnd()); camera.lookAt(ver.x, 0, 1 + ver.z);
  }
  else if (camMode === 6) { // CERCANA (la de la beta): de costado y con zoom, sigue a tu jugador y al balón; se abre si quedan lejos
    if (penOn) penOn = false; const bp = ballMesh.position, f = me >= 0 && m.P[me].outT <= 0 ? figs[me] : null, d = f ? Math.hypot(f.rx - bp.x, f.rz - bp.z) : 0, mz = d > 16 ? 0.62 : 0.5; let ax = f ? f.rx + (bp.x - f.rx) * mz + clamp(m.P[me].vx * 0.35, -3, 3) : bp.x, az = f ? f.rz + (bp.z - f.rz) * mz : bp.z; const an = f ? Math.max(Math.abs(f.rx - bp.x) / Math.max(1, camera.aspect), Math.abs(f.rz - bp.z) * 0.55) : 0, D = 1.12 + Math.max(0, an - 6.5) * 0.085;
    if (!ver.on) { ver.on = true; ver.x = ax; ver.z = az; ver.D = D; } const q = 1 - Math.exp(-4.5 * dt); ver.x += (ax - ver.x) * q; ver.z += (az - ver.z) * q; ver.D += (D - ver.D) * (1 - Math.exp(-2 * dt)); const g = ver.D * (1 - goalZoom * 0.12);
    const pz = Math.min(ver.z * 0.6 + 25 * g, 23.5), py = 10.2 * Math.min(g, 1.5), dist = Math.hypot(py - 0.9, pz - ver.z * 0.85 + 0.6); fov = clamp(2 * Math.atan(5.95 * g / dist) * 57.2958, 14, 62) * (camera.aspect < 1.2 ? 1.25 : 1); camera.position.set(ver.x * 0.96 + rnd(), py + rnd(), pz + rnd()); camera.lookAt(ver.x, 0.9, ver.z * 0.85 - 0.6);
  }
  else if (camMode === 0) { if (penOn) { penOn = false; cx = ballMesh.position.x * 0.75; } camera.position.set(cx + rnd(), 27 - goalZoom * 3 + rnd(), 30 - goalZoom * 5 + rnd()); camera.lookAt(cx, 0, 1.5); }
  else { camera.position.set(cx * 0.8 + rnd(), 50 + rnd(), 9); camera.lookAt(cx * 0.8, 0, 0); }
  techoSurFrame(!(camera.position.z > WD + 1 && Math.abs(camera.position.x) < L + 9 && camera.position.y > 4));
  if (venue && venue.marca && m.sc && venue.mk !== m.sc.join()) { venue.mk = m.sc.join(); const h = m.cfg && m.cfg.venue ? m.cfg.venue.home | 0 : 0; venue.marca(m.sc[h], m.sc[1 - h]); }
  if (!sceneNow() && Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  bulletK += (((m.slowT || 0) > 0 && m.ph === 'play' && pk < 0 && introT <= 0 && cupT <= 0 && !repCam && !evOn ? 1 : 0) - bulletK) * Math.min(1, dt * ((m.slowT || 0) > 0 ? 6 : 2.5));
  if (bulletK > 0.01) { // TIEMPO BALA: se acerca de costado a la chilena y vuelve suave
    const bp = ballMesh.position; bQ.copy(camera.quaternion);
    camera.position.lerp(bV.set(bp.x + 3.2, 2.4, bp.z + 7), bulletK);
    camera.lookAt(bp.x, Math.max(0.6, bp.y * 0.7), bp.z); camera.quaternion.copy(bQ.slerp(camera.quaternion, bulletK));
  }
  if (!perfLv || (shTick = (shTick + 1) % 2) === 0) { sun.position.set(cx + sunOff[0], sunOff[1], sunOff[2]); sun.target.position.set(cx, 0, 0); if (perfLv) renderer.shadowMap.needsUpdate = true; }
  present(renderer, scene, camera, GFX !== 'baja');
  // nombres
  const W = innerWidth, H = innerHeight;
  m.P.forEach((p, i) => {
    const el = labelEls[i], f = figs[i]; if (!el || !f) return; if (evOn || p.outT > 1e4) { el.style.display = 'none'; return; }
    tmpV.set(f.rx, 2.6, f.rz).project(camera);
    if (tmpV.z > 1) { el.style.display = 'none'; return; }
    el.style.display = 'block';
    el.style.left = ((tmpV.x + 1) / 2 * W) + 'px'; el.style.top = ((1 - tmpV.y) / 2 * H) + 'px';
    const clean = camMode === 4; // pantalla limpia: solo la flechita
    const txt = clean ? (p.human ? '▼' : '') : p.human ? (i === me ? '▼ ' : '') + p.name : (opts.showBots ? p.name : '');
    const cls = 'lab' + (i === me ? ' me' : '');
    const sg = p.sig === 2 ? '📶❗ ' : p.sig === 3 ? '💤 ' : p.sig === 4 ? '🤖 ' : '';
    if (el._t !== txt + cls + sg + (p.call ? 1 : 0)) {
      el._t = txt + cls + sg + (p.call ? 1 : 0); el.className = cls;
      el.textContent = sg + (p.call ? '🙋 ' : '') + txt;
      el.style.color = i === me ? '#ffd62e' : p.human ? '#7dd3fc' : 'rgba(255,255,255,.65)';
    }
  });
}

export function renderInfo() { return renderer ? { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, pr: dynPR } : null; }
export const stats = () => ({ ...renderer.info.memory, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, pr: dynPR }); // para pruebas
export const dbg = () => ({ scene, renderer, sun, camera, figs, ballMesh });
