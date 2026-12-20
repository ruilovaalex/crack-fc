// Escena 3D (three.js): estadio, porterías, público, balón y 10 muñecos personalizables.
import * as THREE from '../../vendor/three.module.js';
import { L, WD, GW, GHT, GD, BR, clamp } from '../sim/const.js';
import { buildFigure, PATTERNS } from './figure.js';
import { buildVenue, disposeVenue } from './stadium.js';
import { initFx, fxFrame, trailColor } from './fx.js';
import { initAim, aimFrame } from './aim.js';
import { penaltyTaker } from '../sim/match.js';

const penCam = new THREE.Vector3(0, 27, 30); let penOn = false, penHold = 0, penLast = -1;
let renderer, scene, camera, sun, hemi, canvas, venue = null, sunOff = [-18, 40, 24];
let ballMesh, ballShadow, trail, trailPos, crowd, crowdBase = [], conf, confGeo, confPos, confVel, confLife = 0;
const figs = []; const blobs = []; const rings = [];
let labelsEl, labelEls = [];
let camMode = 0, cx = 0, shakeAmt = 0, preview = null;
const tmpM = new THREE.Matrix4(), tmpV = new THREE.Vector3();
const trailHist = [];

const mkTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const MAT = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 });

export function initRender(cv, labels) {
  canvas = cv; labelsEl = labels;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#0a1830'); scene.fog = new THREE.Fog('#0a1830', 80, 170);
  camera = new THREE.PerspectiveCamera(42, 1, 0.5, 320);
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  hemi = new THREE.HemisphereLight('#bcd8ff', '#1a4a22', 1.5); scene.add(hemi);
  sun = new THREE.DirectionalLight('#fff3d6', 2.6); sun.position.set(-18, 40, 24); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 32, bottom: -32, near: 5, far: 130 }); sun.shadow.bias = -0.0004;
  scene.add(sun); scene.add(sun.target);

  // porterías
  const white = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.4 });
  const netTex = mkTex(128, 128, (c, w, h) => { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * w / 4, 0); c.lineTo(i * w / 4, h); c.stroke(); c.beginPath(); c.moveTo(0, i * h / 4); c.lineTo(w, i * h / 4); c.stroke(); } });
  netTex.wrapS = netTex.wrapT = THREE.RepeatWrapping;
  const buildGoal = (side) => {
    const g = new THREE.Group(); g.position.x = side * L;
    const post = (x, y, z, h, horiz) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, h, 10), white); m.position.set(x, y, z); if (horiz) m.rotation.x = Math.PI / 2; m.castShadow = true; g.add(m); };
    post(0, GHT / 2, -GW, GHT); post(0, GHT / 2, GW, GHT); post(0, GHT, 0, GW * 2, true);
    const plane = (w, h, x, y, z, ry, rx) => { const t = netTex.clone(); t.needsUpdate = true; t.repeat.set(w / 0.5, h / 0.5); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.position.set(x, y, z); m.rotation.y = ry || 0; m.rotation.x = rx || 0; g.add(m); };
    plane(GW * 2, GHT, side * GD, GHT / 2, 0, Math.PI / 2);
    plane(GD, GHT, side * GD / 2, GHT / 2, -GW, 0); plane(GD, GHT, side * GD / 2, GHT / 2, GW, 0); plane(GD, GW * 2, side * GD / 2, GHT, 0, Math.PI / 2, Math.PI / 2);
    scene.add(g);
  };
  buildGoal(1); buildGoal(-1);

  // balón
  const ballTex = mkTex(256, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#161616'; [[30, 30], [100, 20], [170, 40], [230, 30], [60, 90], [130, 95], [200, 90], [10, 100]].forEach(([x, y]) => { c.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; c.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13); } c.fill(); }); });
  ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BR * 1.15, 24, 16), new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.4 })); ballMesh.castShadow = true; scene.add(ballMesh);
  ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.38, 16), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.35, depthWrite: false })); ballShadow.rotation.x = -Math.PI / 2; ballShadow.position.y = 0.02; scene.add(ballShadow);
  trailPos = new Float32Array(18 * 3); const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  trail = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 })); trail.frustumCulled = false; scene.add(trail);

  // confeti
  const CN = 360; confPos = new Float32Array(CN * 3); confVel = new Float32Array(CN * 3); const confCol = new Float32Array(CN * 3);
  confGeo = new THREE.BufferGeometry(); confGeo.setAttribute('position', new THREE.BufferAttribute(confPos, 3)); confGeo.setAttribute('color', new THREE.BufferAttribute(confCol, 3));
  conf = new THREE.Points(confGeo, new THREE.PointsMaterial({ size: 0.35, vertexColors: true })); conf.frustumCulled = false; conf.visible = false; scene.add(conf);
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
// el perrito (low-poly) que invade la cancha
let dogG = null;
function buildDog() {
  const g = new THREE.Group(), fur = new THREE.MeshStandardMaterial({ color: '#b5793f', roughness: 0.8 }), dark = new THREE.MeshStandardMaterial({ color: '#3b2414', roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 0.45), fur); body.position.y = 0.6; g.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.38), fur); head.position.set(0.68, 0.88, 0); g.add(head);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.22), dark); snout.position.set(0.95, 0.8, 0); g.add(snout);
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.12), dark); ear.position.set(0.62, 1.12, s * 0.14); g.add(ear); }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 0.09), fur); tail.position.set(-0.7, 0.85, 0); tail.rotation.z = 0.7; tail.name = 'tail'; g.add(tail);
  g.userData.legs = [];
  for (const [x, z] of [[0.38, 0.15], [0.38, -0.15], [-0.38, 0.15], [-0.38, -0.15]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.12), fur); l.geometry.translate(0, -0.21, 0); l.position.set(x, 0.42, z); g.add(l); g.userData.legs.push(l); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.scale.setScalar(1.3); g.visible = false; scene.add(g);
  return g;
}
function dogFrame(m, t) {
  if (!m || !m.dog) { if (dogG) dogG.visible = false; return; }
  if (!dogG) dogG = buildDog();
  const d = m.dog; dogG.visible = true;
  dogG.position.set(d.x, 0, d.z);
  const vx = Math.cos(d.t * 2.6) * 4 * 2.6, vz = d.dir * ((2 * WD + 6) / 6); dogG.rotation.y = -Math.atan2(vz, vx);
  dogG.userData.legs.forEach((l, i) => { l.rotation.z = Math.sin(t * 18 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.7; });
  const tl = dogG.getObjectByName('tail'); if (tl) tl.rotation.x = Math.sin(t * 20) * 0.6;
}
// foto: renderiza este cuadro y devuelve la imagen
export function snapshotJPG() { try { renderer.render(scene, camera); return canvas.toDataURL('image/jpeg', 0.88); } catch { return null; } }
let nightG = null;
function applyNight(on, e) {
  if (nightG) { scene.remove(nightG); nightG.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); nightG = null; }
  if (!on) return;
  nightG = new THREE.Group();
  const poleM = new THREE.MeshStandardMaterial({ color: '#4b5563', roughness: 0.6 }), lampM = new THREE.MeshBasicMaterial({ color: '#fffbe6' });
  const glowT = mkTex(64, 64, (c, w, h) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.3, 'rgba(255,240,190,.55)'); g.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  for (const [x, z] of [[-L - 6, -WD - 6], [L + 6, -WD - 6], [-L - 6, WD + 6], [L + 6, WD + 6]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 26, 8), poleM); pole.position.set(x, 13, z); nightG.add(pole);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 0.4), lampM); panel.position.set(x, 26.5, z); panel.lookAt(0, 0, 0); nightG.add(panel);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.set(16, 16, 1); sp.position.set(x * 0.98, 26.5, z * 0.98); nightG.add(sp);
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
    scene.background = sky; scene.fog = new THREE.Fog(sky, 18, 78);
    hemi.intensity = e.hemi[2] * 0.95; sun.intensity = e.sun[1] * 0.6;
  }
}
export function setVenue(spec) {
  try {
    const v = buildVenue(spec || {});
    if (venue) disposeVenue(venue);
    venue = v; scene.add(v.group);
    crowd = v.crowd; crowdBase = v.crowdBase;
    const e = v.env;
    scene.background = new THREE.Color(e.sky); scene.fog = new THREE.Fog(e.sky, e.fog[0], e.fog[1]);
    hemi.color.set(e.hemi[0]); hemi.groundColor.set(e.hemi[1]); hemi.intensity = e.hemi[2];
    sun.color.set(e.sun[0]); sun.intensity = e.sun[1]; sunOff = e.sunPos; sun.position.set(...e.sunPos);
    try { applyNight(!!(spec && spec.night), e); } catch (er) { console.warn('noche', er); }
    try { applyWeather((spec && spec.weather) || 'clear', e); } catch (er) { console.warn('clima', er); }
    return v.title;
  } catch (err) { console.warn('estadio', err); return ''; }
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
export function setupTeams(m, teams) {
  for (const f of figs) disposeFig(f);
  figs.length = 0;
  for (const b of blobs) scene.remove(b); blobs.length = 0;
  for (const r of rings) scene.remove(r); rings.length = 0;
  let c0 = teams[0].colors || ['#e11d48', '#ffffff'], c1 = teams[1].colors || ['#2563eb', '#ffffff'];
  if (similar(c0[0], c1[0])) c1 = [c1[1], c1[0]];
  if (similar(c0[0], c1[0])) c1 = ['#ffffff', '#111111'];
  const cols = [c0, c1];
  for (const p of m.P) {
    const cc = cols[p.t], keeper = p.role === 'POR';
    const pat = teams[p.t].pattern || PATTERNS[(teams[p.t].name || '').length % PATTERNS.length];
    const f = buildFigure({ jersey: keeper ? KEEPER_C[p.t] : cc[0], jersey2: keeper ? '#222222' : cc[1], sleeveC: keeper ? '#222222' : undefined, shorts: keeper ? '#222' : cc[1], socks: keeper ? KEEPER_C[p.t] : cc[1], pattern: keeper ? 'hombros' : pat, num: p.num, numCol: keeper ? '#111' : undefined, crest: keeper ? '' : (teams[p.t].name || '').slice(0, 2).toUpperCase(), look: p.look || botLook(p.i + p.t * 31), keeper });
    f.rx = p.x; f.rz = p.z; f.rf = p.f;
    scene.add(f.root); figs.push(f);
    const b = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.3, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.position.y = 0.025; scene.add(b); blobs.push(b);
    const r = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 28), new THREE.MeshBasicMaterial({ color: '#ffd62e', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.04; r.visible = false; scene.add(r); rings.push(r);
  }
  labelsEl.innerHTML = '';
  labelEls = m.P.map(() => { const d = document.createElement('div'); d.className = 'lab'; labelsEl.appendChild(d); return d; });
}

const SKINS = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#a0662f'];
const HAIRC = ['#1a1a1a', '#3a2410', '#6b4423', '#d9b26f', '#111111', '#7a2e12'];
function botLook(seed) {
  const r = (k) => ((seed * 9301 + k * 49297) % 233280) / 233280;
  return { skin: SKINS[Math.floor(r(1) * SKINS.length)], hair: Math.floor(r(2) * 12), hairC: HAIRC[Math.floor(r(3) * HAIRC.length)], body: Math.floor(r(4) * 3), height: Math.floor(r(5) * 3), beard: r(6) < 0.3 ? Math.floor(r(7) * 4) : 0, boots: ['#111111', '#ffffff', '#ff3d3d', '#2dff7a', '#ffd62e'][Math.floor(r(8) * 5)], acc: 0, sleeve: r(9) < 0.75 ? 1 : 0 };
}

function animFig(f, p, t, dt) {
  const v = Math.hypot(p.vx, p.vz), k = Math.min(1, v / 6.5), ph = (f.ph = (f.ph || 0) + v * dt * 0.95);
  if (p.anim !== f.animCode) {
    if (p.anim === 11) { // al empezar la estirada: lado y altura quedan fijos
      f.diveSide = (p.vz * Math.cos(f.rf) - p.vx * Math.sin(f.rf)) >= 0 ? 1 : -1;
      f.diveHigh = ballMesh && ballMesh.position.y > 1.25;
    }
    f.prevAnim = f.animCode; f.animCode = p.anim; f.animT = 0;
  } else f.animT += dt;
  f.armL.rotation.x = 0; f.armR.rotation.x = 0;
  f.root.rotation.y = -f.rf; f.root.position.set(f.rx, 0, f.rz);
  f.tilt.rotation.set(0, 0, 0); f.tilt.position.set(0, 0, 0);
  let lL = Math.sin(ph * 1.3) * 0.9 * k, lR = -lL, aL = -lL * 0.8, aR = -aL;
  const st = p.anim, at = f.animT;
  if (st === 0 && v < 0.3) { lL = lR = 0; aL = aR = 0; f.tilt.position.y = Math.sin(t * 3 + p.i) * 0.012; }
  if (st === 0) f.tilt.rotation.z = -0.12 * k;
  if (st === 1) { lL = 0.2; lR = -1.1 * Math.min(1, (p.chgT || 0) * 3) - 0.2; f.tilt.rotation.z = -0.2; aL = -0.6; aR = 0.6; }
  else if (st === 2) { const q = clamp(at / 0.3, 0, 1); lR = -1.0 + 2.6 * Math.min(1, q * 2.2); f.tilt.rotation.z = 0.18; aL = -1; aR = 1; }
  else if (st === 3) { f.tilt.rotation.z = 1.25; f.tilt.position.set(-0.1, -0.34, 0); lL = -0.2; lR = 0.1; aL = -2.2; aR = -2.0; }
  else if (st === 4) { const s = Math.sin(t * 34); lR = 0.2 + s; lL = -0.4; f.tilt.rotation.x = Math.sin(t * 17) * 0.3; f.tilt.rotation.z = 0.15; aL = 0.7; aR = -0.7; }
  else if (st === 5) { f.tilt.rotation.x = 0.45; lL = 0.6; lR = -0.6; f.tilt.rotation.z = -0.1; }
  else if (st === 6) { f.tilt.rotation.y = clamp(at / 0.55, 0, 1) * Math.PI * 2; lL = Math.sin(ph * 2) * 0.9; lR = -lL; f.tilt.rotation.z = -0.1; }
  else if (st === 7) { f.tilt.rotation.z = -1.45; f.tilt.position.set(0.35, -0.5, 0); lL = 0.3; lR = -0.2; aL = 2.4; aR = 2.6; }
  else if (st === 8) { f.tilt.position.y = Math.abs(Math.sin(t * 7 + p.i)) * 0.55; aL = -2.9; aR = 2.9; lL = Math.sin(t * 14) * 0.4; lR = -lL; }
  else if (st === 9) { f.tilt.rotation.z = 1.7; f.tilt.position.set(-0.15, 0.55, 0); lL = -0.7; lR = 1.7; aL = -1.5; aR = -1.2; }
  else if (st === 10) { f.tilt.rotation.z = 0.5; f.tilt.position.set(0, -0.2, 0); lL = -0.3; lR = 0.2; aL = -0.4; aR = 0.4; }
  else if (st === 11) { // estirada de arquero: despega, vuela de lado con los brazos estirados y cae
    const side = f.diveSide || 1, q = clamp(at / 0.42, 0, 1);
    const roll = Math.min(1, at / 0.12) * (f.diveHigh ? 1.25 : 1.45);
    const lift = Math.sin(q * Math.PI) * (f.diveHigh ? 0.75 : 0.35);
    f.tilt.rotation.x = side * roll; f.tilt.position.set(0, lift + 0.15 * (1 - q), side * 0.45 * Math.min(1, at / 0.12));
    aL = -3.0; aR = -3.0; f.armL.rotation.x = side * 0.25; f.armR.rotation.x = side * 0.25;
    lL = 0.35; lR = -0.25;
  }
  else if (st === 10 && f.prevAnim === 11) { // queda tirado en el pasto y se levanta
    const side = f.diveSide || 1, q = clamp(at / 0.45, 0, 1);
    f.tilt.rotation.x = side * 1.45 * (1 - q * q); f.tilt.position.set(0, 0.05, side * 0.45 * (1 - q));
    aL = -2.6 * (1 - q); aR = -2.6 * (1 - q); lL = 0.3; lR = -0.2;
  }
  else if (st === 13) { // postura de arquero: rodillas flexionadas, brazos abiertos, saltitos
    f.tilt.position.y = -0.1 + Math.abs(Math.sin(t * 6 + p.i)) * 0.03; f.tilt.rotation.z = 0.12;
    aL = -0.5; aR = -0.5; f.armL.rotation.x = 0.75; f.armR.rotation.x = -0.75;
    if (v > 0.3) { lL = Math.sin(ph * 1.6) * 0.45; lR = -lL; } else { lL = 0.25; lR = 0.25; }
  }
  else if (st === 12) { aL = -1.3; aR = -1.3; lL = Math.sin(ph * 1.3) * 0.5 * k; lR = -lL; }
  f.legL.rotation.z = lL; f.legR.rotation.z = lR; f.armL.rotation.z = aL; f.armR.rotation.z = aR;
}

export function shake(v) { shakeAmt = Math.max(shakeAmt, v); }
// presentación antes del partido: la cámara da una vuelta por el estadio
let introT = 0, introDur = 1;
// CINEMÁTICA DE CAMPEONES: copa dorada que sube en el centro, cámara girando y confeti
let cupT = 0, cupDur = 1, cupObj = null, cupBurst = 0;
function buildCup() {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: '#f5c542', metalness: 0.85, roughness: 0.22, emissive: '#5a3c00', emissiveIntensity: 0.35 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2b1a0e', roughness: 0.6 });
  const prof = [[0, 0], [0.55, 0], [0.55, 0.12], [0.4, 0.2], [0.14, 0.32], [0.11, 0.75], [0.2, 0.86], [0.5, 1.05], [0.62, 1.4], [0.64, 1.62], [0.58, 1.64], [0.5, 1.45], [0.38, 1.18], [0, 1.1]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), gold); body.castShadow = true; g.add(body);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.05, 8, 18, Math.PI * 1.25), gold); h.position.set(s * 0.62, 1.32, 0); h.rotation.z = s > 0 ? -Math.PI * 0.62 : Math.PI * 1.62; g.add(h); }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.32, 24), dark); base.position.y = -0.16; g.add(base);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), gold); star.position.y = 1.85; star.name = 'star'; g.add(star);
  const lt = new THREE.PointLight('#ffd45a', 30, 14, 1.6); lt.position.set(0, 3, 0); g.add(lt);
  return g;
}
export function startCup(sec) {
  if (!scene) return;
  if (!cupObj) cupObj = buildCup();
  if (!cupObj.parent) scene.add(cupObj);
  cupT = cupDur = Math.max(0.01, sec); cupBurst = 0; introT = 0;
}
export function stopCup() { cupT = 0; if (cupObj && cupObj.parent) cupObj.parent.remove(cupObj); }
export function cupActive() { return cupT > 0; }
export function setIntro(sec) { introT = introDur = Math.max(0.01, sec); }
export function toggleCam() { camMode = (camMode + 1) % 2; return camMode; }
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
export function setPreview(o) {
  if (preview) { disposeFig(preview); preview = null; }
  if (!o) return;
  preview = buildFigure(o); preview.root.scale.setScalar(1.0); scene.add(preview.root);
}

/* ---------- dibujar ---------- */
// m: partido (o null en menús). me: índice del jugador local (-1 ninguno). smooth: suavizado (invitados)
export function draw(m, dt, t, me, opts = {}) {
  // público
  for (let i = 0; i < crowdBase.length; i++) {
    const c = crowdBase[i]; const jump = opts.cheer ? Math.abs(Math.sin(t * 9 + c[3])) * 0.5 : Math.abs(Math.sin(t * 2 + c[3])) * 0.06;
    tmpM.makeTranslation(c[0], c[1] + jump, c[2]); crowd.setMatrixAt(i, tmpM);
  }
  crowd.instanceMatrix.needsUpdate = true;
  // confeti
  try { rainFrame(dt); } catch { /* */ }
  try { dogFrame(m, t); } catch { /* */ }
  if (confLife > 0) {
    confLife -= dt;
    for (let i = 0; i < confPos.length / 3; i++) { confVel[i * 3 + 1] -= 6 * dt; confVel[i * 3] *= 0.99; confVel[i * 3 + 2] *= 0.99; for (let k = 0; k < 3; k++) confPos[i * 3 + k] += confVel[i * 3 + k] * dt; if (confPos[i * 3 + 1] < 0) confPos[i * 3 + 1] = 0; }
    confGeo.attributes.position.needsUpdate = true; if (confLife <= 0) conf.visible = false;
  }
  if (!m) { // menú: cámara orbitando
    for (const f of figs) f.root.visible = false;
    for (const b of blobs) b.visible = false; for (const r of rings) r.visible = false;
    ballMesh.visible = false; ballShadow.visible = false; trail.visible = false;
    for (const l of labelEls) l.style.display = 'none';
    if (preview) {
      preview.root.visible = true; preview.root.position.set(0, 0, 0); preview.root.rotation.y = t * 0.6;
      preview.f = preview.f || { anim: 0 };
      animFig(preview, { i: 0, vx: 0, vz: 0, anim: opts.previewAnim ?? 0, chgT: 0, runPh: 0 }, t, dt);
      preview.root.rotation.y = t * 0.6; preview.root.position.set(0, 0, 0);
      camera.position.set(1.1, 1.5, 4.6); camera.lookAt(1.1, 1.0, 0); // muñeco a la izquierda, panel a la derecha
    } else {
      camera.position.set(Math.sin(t * 0.08) * 40, 22, Math.cos(t * 0.08) * 40); camera.lookAt(0, 0, 0);
    }
    renderer.render(scene, camera);
    return;
  }
  if (preview) preview.root.visible = false;
  ballMesh.visible = true; ballShadow.visible = true; trail.visible = true;
  const k = Math.min(1, dt * (opts.smooth ? 14 : 30));
  m.P.forEach((p, i) => {
    const f = figs[i]; if (!f) return;
    f.root.visible = true; blobs[i].visible = true;
    f.rx += (p.x - f.rx) * k; f.rz += (p.z - f.rz) * k;
    let df = p.f - f.rf; df = Math.atan2(Math.sin(df), Math.cos(df)); f.rf += df * Math.min(1, dt * 18);
    animFig(f, p, t, dt);
    blobs[i].position.set(f.rx, 0.025, f.rz);
    rings[i].visible = p.human; rings[i].position.set(f.rx, 0.04, f.rz);
    rings[i].material.color.set(i === me ? '#ffd62e' : '#7dd3fc');
  });
  // balón (los invitados extrapolan un poco con la velocidad)
  const b = m.ball;
  const bx = b.x + (opts.smooth ? b.vx * (opts.lag || 0) : 0), bz = b.z + (opts.smooth ? b.vz * (opts.lag || 0) : 0);
  ballMesh.position.lerp(tmpV.set(bx, Math.max(BR, b.y), bz), opts.smooth ? Math.min(1, dt * 20) : 1);
  ballMesh.rotation.z -= b.vx * dt * 2.5; ballMesh.rotation.x += b.vz * dt * 2.5;
  ballShadow.position.set(ballMesh.position.x, 0.02, ballMesh.position.z); ballShadow.scale.setScalar(clamp(1 - b.y * 0.08, 0.4, 1));
  trailHist.unshift([ballMesh.position.x, ballMesh.position.y, ballMesh.position.z]); if (trailHist.length > 18) trailHist.pop();
  const bsp = Math.hypot(b.vx, b.vz), fast = bsp > 13;
  for (let i = 0; i < 18; i++) { const h = trailHist[Math.min(i, trailHist.length - 1)]; trailPos[i * 3] = h[0]; trailPos[i * 3 + 1] = h[1]; trailPos[i * 3 + 2] = h[2]; }
  trail.geometry.attributes.position.needsUpdate = true; trail.material.opacity = fast ? Math.min(0.9, 0.35 + (bsp - 13) * 0.04) : 0; trail.material.color.set(trailColor(bsp));
  try { fxFrame(m, figs, ballMesh.position, dt, venueSurface()); } catch (err) { /* un efecto nunca debe romper el partido */ }
  try { aimFrame(m, me, opts.inp, figs, t); } catch (err) { /* idem */ }
  // cámara
  const target = opts.follow != null && figs[opts.follow] ? figs[opts.follow].rx * 0.35 + ballMesh.position.x * 0.65 : ballMesh.position.x;
  const tx = clamp(target * 0.75, -17, 17); cx += (tx - cx) * Math.min(1, dt * 4);
  const sh = shakeAmt; shakeAmt *= Math.pow(0.02, dt);
  const rnd = () => (Math.random() - 0.5) * sh;
  const goalZoom = m.ph === 'goal' ? 1 : 0;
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
  if (introT > 0) {
    introT = Math.max(0, introT - dt);
    const k = 1 - introT / introDur, e = k * k * (3 - 2 * k), ang = -2.4 + e * 2.9;
    const rad = 46 - e * 14, hgt = 16 - e * 4;
    camera.position.set(Math.sin(ang) * rad, hgt, Math.cos(ang) * rad);
    camera.lookAt(0, 0.5, 0);
    if (introT <= 0) cx = 0;
  }
  let pk = introT > 0 || cupT > 0 ? -1 : penaltyTaker(m);
  if (pk >= 0) { penLast = pk; penHold = 1.3; } else if (penHold > 0 && m.ph === 'play') { penHold -= dt; pk = penLast; } // ver entrar el balón
  else penHold = 0;
  if (pk >= 0 && figs[pk]) { // penal: cámara detrás del que patea, mirando al arco (como FIFA)
    const f = figs[pk], gx = m.P[pk].t === 0 ? L : -L, sg = Math.sign(gx);
    const tx = f.rx - sg * 4.2, ty = 2.1, tz = f.rz * 0.6;
    if (!penOn) penCam.copy(camera.position);
    const k2 = Math.min(1, dt * 5);
    penCam.x += (tx - penCam.x) * k2; penCam.y += (ty - penCam.y) * k2; penCam.z += (tz - penCam.z) * k2;
    camera.position.copy(penCam); camera.lookAt(gx, 1.1, 0);
    penOn = true;
  }
  else if (introT > 0 || cupT > 0) { /* presentación / copa */ }
  else if (camMode === 0) { if (penOn) { penOn = false; cx = ballMesh.position.x * 0.75; } camera.position.set(cx + rnd(), 27 - goalZoom * 3 + rnd(), 30 - goalZoom * 5 + rnd()); camera.lookAt(cx, 0, 1.5); }
  else { camera.position.set(cx * 0.8 + rnd(), 50 + rnd(), 9); camera.lookAt(cx * 0.8, 0, 0); }
  sun.position.set(cx + sunOff[0], sunOff[1], sunOff[2]); sun.target.position.set(cx, 0, 0);
  renderer.render(scene, camera);
  // nombres
  const W = innerWidth, H = innerHeight;
  m.P.forEach((p, i) => {
    const el = labelEls[i], f = figs[i]; if (!el || !f) return;
    tmpV.set(f.rx, 2.6, f.rz).project(camera);
    if (tmpV.z > 1) { el.style.display = 'none'; return; }
    el.style.display = 'block';
    el.style.left = ((tmpV.x + 1) / 2 * W) + 'px'; el.style.top = ((1 - tmpV.y) / 2 * H) + 'px';
    const txt = p.human ? (i === me ? '▼ ' : '') + p.name : (opts.showBots ? p.name : '');
    const cls = 'lab' + (i === me ? ' me' : '');
    if (el._t !== txt + cls + (p.call ? 1 : 0)) {
      el._t = txt + cls + (p.call ? 1 : 0); el.className = cls;
      el.textContent = (p.call ? '🙋 ' : '') + txt;
      el.style.color = i === me ? '#ffd62e' : p.human ? '#7dd3fc' : 'rgba(255,255,255,.65)';
    }
  });
}

export function renderInfo() { return renderer ? { calls: renderer.info.render.calls, tris: renderer.info.render.triangles } : null; }
