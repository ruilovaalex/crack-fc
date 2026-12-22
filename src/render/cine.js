// CINEMÁTICAS 3D con los muñecos del juego, cada una en su propia escena:
// entrevista (sala de prensa), noche de gala (alfombra roja), llegada del bus y salida del túnel en finales.
// Nada de esto toca el partido: si algo falla, la cinemática se apaga y el juego sigue.
import * as THREE from '../../vendor/three.module.js';
import { cupModel as cup0 } from './cups.js';
import { makeCrowd, grassMat, outerMat, cloth, applyLook } from './look.js';
import { house, tree } from './stadium.js';
import { dogModel } from './props.js';

const cupModel = (d) => { const g = cup0(d), L = []; g.traverse((o) => { if (o.isLight) L.push(o); }); L.forEach((l) => l.removeFromParent()); return g; }; // sin su luz propia: quemaba la escena
let D = null, scene = null, cam = null, cur = null;
export function initCine(deps) { D = deps; }
export const cineActive = () => !!cur;
export const cineKind = () => (cur ? cur.kind : null);

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
const tex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
const glowTex = (col) => tex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
const sprite = (t, s, x, y, z, add = true) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); sp.scale.set(s, s, 1); sp.position.set(x, y, z); scene.add(sp); return sp; };
const fake = (i, anim = 0, vx = 0, vz = 0, celeb = 0) => ({ i, vx, vz, anim, chgT: 0, runPh: 0, celeb });
const ease = (k) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);

function base(bg, fogFar) {
  scene = new THREE.Scene(); scene.background = new THREE.Color(bg); if (fogFar) scene.fog = new THREE.Fog(bg, fogFar * 0.4, fogFar);
  cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 400);
  scene.add(new THREE.HemisphereLight('#ffffff', '#333344', 1.3));
  const d = new THREE.DirectionalLight('#fff4e0', 1.6); d.position.set(4, 10, 8); scene.add(d); scene.userData.sun = d;
}
// muñeco con la camiseta del club
function kitFig(kit, look, num, keeper) {
  const k = kit || {}, c0 = (k.colors && k.colors[0]) || '#e11d48', c1 = (k.colors && k.colors[1]) || '#ffffff';
  const kc = typeof keeper === 'string' ? keeper : '#f2c200';
  const f = D.buildFigure({ jersey: keeper ? kc : c0, jersey2: keeper ? '#222222' : c1, shorts: keeper ? '#222222' : c1, socks: keeper ? kc : c1, pattern: keeper ? 'hombros' : (k.pattern || 'liso'), num: num || 10, numCol: keeper ? '#111' : undefined, crest: (k.name || '').slice(0, 2).toUpperCase(), badge: k.badge, clubName: k.name, look, keeper: !!keeper });
  scene.add(f.root); return f;
}
const lookFor = (look, name) => look || D.botLook([...String(name || 'x')].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) * 7919 % 9973);

// vestuario del club (lo usan la charla y la fiesta)
function vest(club, c0, c1) {
  const tile = tex(256, 256, (c) => { c.fillStyle = '#8f989f'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = `hsl(205 8% ${54 + ((x * 7 + y * 5) % 4) * 3}%)`; c.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); } }); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(7, 7);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: tile, roughness: 0.4 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  const wall = std('#cfd3cc'), low = std(c0); box(16, 5, 0.3, wall, 0, 2.5, -4); for (const s of [-1, 1]) { box(0.3, 5, 12, wall, s * 7, 2.5, 2); box(0.06, 1.1, 12, low, s * 6.84, 0.55, 2); }
  const lock = tex(128, 256, (c, w, h) => { c.fillStyle = '#5d6875'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a3038'; c.lineWidth = 5; c.strokeRect(3, 3, w - 6, h - 6); c.fillStyle = '#2f3740'; for (let i = 0; i < 5; i++) c.fillRect(30, 24 + i * 11, w - 60, 5); c.fillStyle = '#c9ced4'; c.fillRect(w - 26, h * 0.5, 9, 24); c.fillStyle = c0; c.fillRect(10, h * 0.33, w - 20, 26); }), lm = std('#ffffff', { map: lock }), ls = std('#4d5763');
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.3, 0.55), [ls, ls, ls, ls, lm, ls]); m.position.set(-5.9 + i * 1.07, 1.15, -3.55); m.castShadow = m.receiveShadow = true; scene.add(m); }
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.72), new THREE.MeshLambertMaterial({ map: shirtTex(c0, c1, [9, 1, 7, 4, 11, 8][i]), alphaTest: 0.5, side: THREE.DoubleSide })); s.position.set(-5.35 + i * 2.14, 1.42, -3.24); s.rotation.z = (i % 2 ? 1 : -1) * 0.05; scene.add(s); } // camisetas colgadas
  const wood = std('#7b5533'); box(11, 0.08, 0.5, wood, 0, 0.47, -2.55); for (let i = 0; i < 5; i++) box(0.08, 0.45, 0.42, ls, -4.8 + i * 2.4, 0.23, -2.55);
  for (const [x, z, r] of [[-3.1, -2.5, 0.2], [2.2, -2.55, 1], [4.4, -1.9, 0.6]]) { const b = box(0.7, 0.3, 0.32, std(x > 0 ? '#20262f' : c0), x, z < -2 ? 0.66 : 0.16, z); b.rotation.y = r; } // bolsos
  const bn = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.35), cloth('¡' + String(club.name || 'CAMPEONES').toUpperCase().slice(0, 18) + '!', c0, c1)); bn.position.set(0, 3.55, -3.82); scene.add(bn);
  return ls;
}

export function cineStop() {
  if (!scene) { cur = null; return; }
  scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) { if (m.map) m.map.dispose(); m.dispose(); } });
  scene = null; cur = null;
}
export function cineStart(spec) {
  try {
    cineStop(); if (!D || !spec) return false;
    const b = BUILD[spec.kind]; if (!b) return false;
    const b0 = b(spec); applyLook(scene); const env = D.env && D.env(); if (env) scene.traverse((o) => { if (o.isMesh && o.material && o.material.metalness > 0.3) { o.material.envMap = env; o.material.envMapIntensity = 1.6; } }); // que la copa refleje
    cur = { kind: spec.kind, t: 0, dur: spec.dur || 0, onEnd: spec.onEnd || null, ...b0 };
    return true;
  } catch (e) { console.warn('cine', e); cineStop(); return false; }
}
export function cineReact(v) { try { if (cur && cur.react) cur.react(v); } catch { /* */ } }
export function cineGalaNext(a) { try { if (cur && cur.next) cur.next(a); } catch (e) { console.warn('gala', e); } }
export function cineFrame(dt, t) {
  if (!cur || !scene) return false;
  try {
    cur.t += dt; cur.update(dt, t);
    cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
    D.present(scene, cam);
  } catch (e) { console.warn('cine', e); const f = cur && cur.onEnd; cineStop(); if (f) f(); return false; }
  if (cur.dur && cur.t >= cur.dur) { const f = cur.onEnd; cineStop(); if (f) f(); }
  return true;
}

// destellos de cámaras de fotos
function flashes(n, area) {
  const gt = glowTex('#ffffff'), list = [];
  for (let i = 0; i < n; i++) { const s = sprite(gt, 0.9, area.x0 + Math.random() * (area.x1 - area.x0), area.y0 + Math.random() * (area.y1 - area.y0), area.z0 + Math.random() * (area.z1 - area.z0)); s.material.opacity = 0; list.push({ s, t: Math.random() * 2 }); }
  return (dt, rate = 1) => { for (const f of list) { f.t -= dt * rate; if (f.t <= 0) { f.t = 0.4 + Math.random() * 1.8; f.s.material.opacity = 1; f.s.position.x = area.x0 + Math.random() * (area.x1 - area.x0); } else f.s.material.opacity *= Math.pow(0.0005, dt); } };
}
// humo de colores que sube
function smoke(n, cols, area) {
  const ts = cols.map((c) => tex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }));
  const list = [];
  for (let i = 0; i < n; i++) { const s = sprite(ts[i % ts.length], 2, 0, 0, 0, false); s.material.opacity = 0.55; list.push({ s, a: Math.random() }); }
  return (dt) => { for (const p of list) { p.a += dt * 0.35; if (p.a > 1) p.a -= 1; const side = list.indexOf(p) % 2 ? 1 : -1; p.s.position.set(side * (area.x + p.a * 1.2) + Math.sin(p.a * 9) * 0.3, 0.3 + p.a * area.h, area.z + (p.a * 3) % 2); p.s.scale.setScalar(1.2 + p.a * 3.5); p.s.material.opacity = 0.6 * (1 - p.a); } };
}
// bengalas: puntos rojos que titilan con su luz
function flares(pos) {
  const gt = glowTex('#ff4400'), list = pos.map(([x, y, z]) => { const s = sprite(gt, 1.2, x, y, z); const l = new THREE.PointLight('#ff3300', 3, 7); l.position.set(x, y + 0.3, z); scene.add(l); return { s, l }; });
  return (t) => { for (const [i, f] of list.entries()) { const k = 0.75 + Math.sin(t * 40 + i * 3) * 0.15 + Math.random() * 0.15; f.s.scale.setScalar(1.2 * k); f.l.intensity = 3 * k; } };
}
// público con el mismo modelo de las tribunas, mirando hacia la cámara y al centro
function fans(pts, cols) {
  const m = makeCrowd(pts.map((p) => [p[0], p[1] + 0.42, p[2], p[3] ?? Math.atan2(-p[0], 6)]), Math.random, [...cols, ...cols, ...cols], [0, 0], 700); scene.add(m); let lt = 0;
  return (t, amp = 0.35) => { const dt = Math.min(0.1, Math.max(0, t - lt)); lt = t; m.userData.tick(t, dt, amp > 0.15, amp, -99); };
}
// bandera que flamea
function flag(cols, x, y, z, s = 1) {
  const t = tex(64, 40, (c, w, h) => { cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, i * h / cols.length, w, h / cols.length + 1); }); });
  const g = new THREE.PlaneGeometry(1.2 * s, 0.75 * s, 8, 1); g.translate(0.6 * s, 0, 0);
  const pole = box(0.04, 1.6 * s, 0.04, std('#dddddd'), x, y + 0.8 * s, z);
  const fl = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide })); fl.position.set(x, y + 1.25 * s, z); scene.add(fl);
  const p0 = g.attributes.position.array.slice();
  return (tt) => { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const u = p0[i] / (1.2 * s); a[i + 2] = Math.sin(tt * 6 + u * 5 + x) * 0.18 * u * s; } g.attributes.position.needsUpdate = true; pole.rotation.z = Math.sin(tt * 2 + x) * 0.05; };
}

/* ---------- piezas del mismo mundo que los estadios ---------- */
const colsOf = (k) => [(k && k.colors && k.colors[0]) || '#e11d48', (k && k.colors && k.colors[1]) || '#ffffff'];
const move = (f, kind, i, t, dt, co) => D.animFig(f, { ...fake(i, 8, 0, 0, kind), co }, t, dt); // festejo o gesto (ver pose.js)
const hp = new THREE.Vector3(), ha = new THREE.Vector3(); function inHands(f, o, dy) { f.root.updateWorldMatrix(true, true); hp.set(0, 0, 0); for (const a of [f.armL, f.armR]) hp.add(a.fore.localToWorld(ha.set(0, -0.34, 0))); o.position.copy(hp.multiplyScalar(0.5)); o.position.y += dy; } // la copa va en las manos
function sun(x, y, z, r, col = '#fff1d2', k = 2.1) { const d = scene.userData.sun; d.color.set(col); d.intensity = k; d.position.set(x, y, z); d.castShadow = true; Object.assign(d.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: 80 }); d.shadow.mapSize.set(2048, 2048); d.shadow.bias = -0.0006; d.shadow.normalBias = 0.03; }
function sky(city = true) { // cielo pintado con nubes y cerros
  scene.background = tex(1024, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5f97c6'); g.addColorStop(0.62, '#c3d9e6'); g.addColorStop(1, '#dfe3da'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { const x = (i * 197) % w, y = 40 + (i * 71) % 190, r = 26 + (i * 13) % 46, q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.34)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(x - r * 2, y - r, r * 4, r * 2); }
    if (city) for (const [y, col, a] of [[262, '#8ba3b0', 46], [300, '#6f8a80', 34]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 8) c.lineTo(x, y - a * Math.abs(Math.sin(x * 0.0063 + y)) - a * 0.4 * Math.sin(x * 0.021 + y * 2)); c.lineTo(w, h); c.fill(); } });
}
function tierra(w, d) { // cancha de tierra con piedritas y la raya de cal
  const t = tex(512, 512, (c) => { c.fillStyle = '#b98a57'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 1500; i++) { c.fillStyle = ['rgba(90,60,30,.22)', 'rgba(235,200,150,.22)', 'rgba(120,85,50,.25)'][i % 3]; const s = 1 + Math.random() * 5; c.fillRect(Math.random() * 512, Math.random() * 512, s, s * 0.6); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 8, d / 8);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m);
  const l = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.12), new THREE.MeshStandardMaterial({ color: '#f2ece0', roughness: 1, transparent: true, opacity: 0.75 })); l.rotation.x = -Math.PI / 2; l.position.set(0, 0.006, -0.9); scene.add(l);
}
function pitch(w, d, z) { // pasto con franjas, igual que la cancha
  const t = tex(512, 512, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#3f7d38' : '#4a8b40'; c.fillRect(0, i * 64, 512, 64); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, d / 26);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), grassMat(t, 'pasto')); m.rotation.x = -Math.PI / 2; m.position.z = z; m.receiveShadow = true; scene.add(m);
}
function confetti(n, cols, xr, h, zr, size) { const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), cc = new THREE.Color(), R = Math.random; for (let i = 0; i < n; i++) { pos[i * 3] = xr[0] + R() * (xr[1] - xr[0]); pos[i * 3 + 1] = R() * h; pos[i * 3 + 2] = zr[0] + R() * (zr[1] - zr[0]); cc.set(cols[i % cols.length]).toArray(col, i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size, vertexColors: true })); p.frustumCulled = false; scene.add(p); let T = 0; return (dt) => { T += dt; for (let i = 0; i < n; i++) { pos[i * 3 + 1] -= dt * (1 + (i % 7) * 0.12); pos[i * 3] += Math.sin(T * 3 + i) * dt * 0.5; if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = h; } g.attributes.position.needsUpdate = true; }; }
const shirtTex = (a, b, n) => tex(128, 150, (c) => { c.fillStyle = a; c.beginPath(); c.moveTo(42, 8); c.lineTo(86, 8); c.lineTo(126, 34); c.lineTo(112, 62); c.lineTo(98, 54); c.lineTo(98, 146); c.lineTo(30, 146); c.lineTo(30, 54); c.lineTo(16, 62); c.lineTo(2, 34); c.closePath(); c.fill(); c.fillStyle = b; c.font = '900 62px Impact, Arial Black'; c.textAlign = 'center'; c.fillText(n, 64, 106); });
// calle del barrio: casas con fachada, veredas, árboles, postes con cables y banderines
function street(c0, c1, name) {
  const plane = (w, d, y, z, m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(0, y, z); p.receiveShadow = true; scene.add(p); return p; };
  plane(200, 90, -0.02, 20, outerMat('#a99c86')); const road = plane(200, 7.4, 0.01, 0, outerMat('#5a5d62'));
  for (let x = -60; x < 60; x += 5) plane(2.2, 0.16, 0.02, 0, std('#d9d4c2')).position.x = x;
  const wt = tex(256, 256, (c) => { c.fillStyle = '#a7a39a'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#7f7b73'; c.lineWidth = 3; for (let i = 0; i <= 4; i++) { c.strokeRect(i * 64, 0, 64, 256); c.strokeRect(0, i * 64, 256, 64); } }); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(60, 1);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(120, 0.2, 2.6), std('#ffffff', { map: wt })); w.position.set(0, 0.1, s * 5); w.receiveShadow = true; scene.add(w); box(120, 0.22, 0.18, std('#cfc8b4'), 0, 0.11, s * 3.72); }
  const HC = ['#d9986a', '#7fa7b8', '#d8c07a', '#b56b57', '#8fae86', '#c9b3d0', '#d7cfc0']; let x = -46, i = 0;
  while (x < 34) { const w = 4.6 + (i * 5) % 3 * 0.9, h = [3.6, 6.8, 3.4, 7, 6.6, 3.8][i % 6]; house(scene, x + w / 2, -9, w - 0.12, 5, h, HC[i % HC.length], ['#8d4a35', '#6d6f73', '#7a5a43'][i % 3]); if (i % 3 === 1) { const aw = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, 1.1), cloth(['PANADERÍA', 'TIENDA DOÑA ROSA', 'PELUQUERÍA', 'CEVICHERÍA'][(i / 3 | 0) % 4], i % 2 ? '#1d5c34' : '#7c2f2a', '#f1e6c8')); aw.position.set(x + w / 2, 2.95, -6.1); aw.rotation.x = -0.75; scene.add(aw); } x += w; i++; }
  for (const [tx, tz, s] of [[-19, -5.9, 0.95], [-8.5, -5.9, 0.8], [4.5, -5.9, 1], [15, -5.9, 0.9]]) tree(scene, tx, tz, s, '#3f7d3a');
  const wood = std('#6a5238'), wire = std('#1c1c1e'); for (const px of [-26, -13, 0.4, 13.4]) { box(0.2, 7.4, 0.2, wood, px, 3.7, -6.05); box(0.12, 0.12, 1.7, wood, px, 7, -6.05); for (const oz of [-0.7, 0, 0.7]) box(13.2, 0.025, 0.025, wire, px + 6.6, 7.05, -6.05 + oz).castShadow = false; }
  const P = [], C = [], a = new THREE.Color(c0), b = new THREE.Color(c1); for (let k = 0; k < 6; k++) { const bx = -21 + k * 7; for (let j = 0; j < 22; j++) { const u = j / 21, z = -6 + u * 12, y = 6.3 - Math.sin(u * Math.PI) * 0.75, cc = j % 2 ? a : b; P.push(bx, y, z - 0.2, bx, y, z + 0.2, bx + 0.05, y - 0.42, z); for (let q = 0; q < 3; q++) C.push(cc.r, cc.g, cc.b); } } // banderines cruzando la calle
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  for (const [tx, s] of [[-15, 'BIENVENIDOS CRACKS'], [7.6, ('VAMOS ' + name).toUpperCase().slice(0, 20)]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.05), cloth(s, c0, c1)); p.position.set(tx, 4.6, -6.35); scene.add(p); }
  return road;
}
// bus con carrocería redondeada, pasarruedas, vidrios, faros y espejos. open: descubierto con baranda
function busModel(club, c0, c1, open) {
  const bus = new THREE.Group(), bx = new THREE.Group(); bus.add(bx); const H = open ? 2.42 : 3.25, F = 5.25, keep = (m) => { m.userData.look = true; return m; }, lam = (c, o = {}) => keep(new THREE.MeshLambertMaterial({ color: c, ...o }));
  const nm = String(club.name || 'CRACK FC').toUpperCase().slice(0, 20), R = (i) => ((i * 7919) % 97) / 97, WY = open ? 1.05 : 0.86, fy = (y, h) => h - y / H * h;
  const side = tex(1024, 320, (c, w, h) => {
    const px = (x) => (x + 5.4) / 10.8 * w; c.fillStyle = c0; c.fillRect(0, 0, w, h);
    c.fillStyle = c1; c.beginPath(); c.moveTo(0, fy(0.95, h)); c.bezierCurveTo(w * 0.35, fy(0.75, h), w * 0.6, fy(1.5, h), w, fy(1.35, h)); c.lineTo(w, fy(1.05, h)); c.bezierCurveTo(w * 0.6, fy(1.2, h), w * 0.35, fy(0.45, h), 0, fy(0.62, h)); c.fill();
    const y1 = fy(H - 0.32, h), y0 = fy(open ? 1.55 : 1.72, h); c.fillStyle = '#14181d'; c.beginPath(); c.roundRect(px(-4.95), y1, px(4.7) - px(-4.95), y0 - y1, 12); c.fill();
    for (let i = 0; i < 7; i++) { const x = px(-4.85 + i * 1.36), ww = px(1.28) - px(0); const g = c.createLinearGradient(x, y1, x + ww, y0); g.addColorStop(0, '#7f9bb0'); g.addColorStop(0.45, '#2f4252'); g.addColorStop(1, '#4b6172'); c.fillStyle = g; c.fillRect(x + 3, y1 + 5, ww - 6, y0 - y1 - 10); c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.moveTo(x + ww * 0.2, y1 + 5); c.lineTo(x + ww * 0.45, y1 + 5); c.lineTo(x + ww * 0.2, y0 - 5); c.lineTo(x + 3, y0 - 5); c.fill();
      if (!open) for (const o of [0.3, 0.72]) if (R(i * 3 + o * 10 | 0) < 0.8) { const hx = x + ww * o, hy = y0 - 30; c.fillStyle = c0; c.fillRect(hx - 13, hy + 13, 26, 14); c.fillStyle = ['#c68642', '#8d5524', '#e0ac69'][i % 3]; c.beginPath(); c.arc(hx, hy, 11, 0, 7); c.fill(); c.fillStyle = '#17110d'; c.beginPath(); c.arc(hx, hy - 3, 11, Math.PI, 0); c.fill(); } } // jugadores en las ventanas
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; for (const x of [-2.2, -0.9, 0.4, 1.7]) c.strokeRect(px(x), fy(0.72, h), px(1.2) - px(0), h); c.fillStyle = c1; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 6; c.font = 'italic 900 50px Impact, Arial Black'; c.textAlign = 'center'; c.strokeText(nm, w * 0.47, fy(1.22, h)); c.fillText(nm, w * 0.47, fy(1.22, h));
    const g = c.createLinearGradient(0, fy(0.9, h), 0, h); g.addColorStop(0, 'rgba(60,45,30,0)'); g.addColorStop(1, 'rgba(60,45,30,.55)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1e22'; c.fillRect(0, fy(0.42, h), w, h);
  });
  const sh = new THREE.Shape(); sh.moveTo(-5.2, 0.38); sh.lineTo(-5.12, H - 0.2); sh.quadraticCurveTo(-5.1, H, -4.9, H); sh.lineTo(4.45, H); sh.quadraticCurveTo(4.75, H, 4.84, H - 0.25); sh.lineTo(5.2, 1.45); sh.lineTo(5.25, 0.38); for (const x of [3.3, -3.2]) { sh.lineTo(x + 0.66, 0.38); sh.absarc(x, 0.5, 0.66, -0.18, Math.PI + 0.18, false); sh.lineTo(x - 0.66, 0.38); } sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 2.34, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.09, bevelSegments: 2, curveSegments: 7 }); g.translate(0, 0, -1.17);
  { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getZ(i)) > 0.45; if (a) { const q = (p.getX(i) + 5.4) / 10.8; u.setXY(i, n.getZ(i) > 0 ? q : 1 - q, p.getY(i) / H); } else u.setXY(i, 0.004, n.getY(i) < -0.6 ? 0.05 : 0.93); } }
  const body = new THREE.Mesh(g, lam('#ffffff', { map: side })); body.castShadow = body.receiveShadow = true; bx.add(body);
  const front = tex(256, 320, (c, w, h) => { c.fillStyle = c0; c.fillRect(0, 0, w, h); const g2 = c.createLinearGradient(0, 0, w, h * 0.55); g2.addColorStop(0, '#8ba7ba'); g2.addColorStop(0.5, '#2b3b48'); g2.addColorStop(1, '#506676'); c.fillStyle = '#111417'; c.fillRect(8, open ? 6 : 34, w - 16, h * 0.55); c.fillStyle = g2; c.fillRect(14, open ? 12 : 40, w - 28, h * 0.51); if (!open) { c.fillStyle = '#0c0d0f'; c.fillRect(30, 6, w - 60, 28); c.fillStyle = '#ffb02e'; c.font = '900 22px Arial'; c.textAlign = 'center'; c.fillText(nm.slice(0, 14), w / 2, 28); } c.strokeStyle = '#0c0d0f'; c.lineWidth = 4; c.beginPath(); c.moveTo(w * 0.3, h * 0.65); c.lineTo(w * 0.45, h * 0.4); c.moveTo(w * 0.62, h * 0.65); c.lineTo(w * 0.77, h * 0.4); c.stroke(); c.fillStyle = c1; c.fillRect(0, h * 0.7, w, 14); c.fillStyle = '#15181b'; c.fillRect(70, h * 0.78, w - 140, 34); c.fillRect(0, h * 0.93, w, h); for (const x of [14, w - 60]) { c.fillStyle = '#20242a'; c.fillRect(x - 3, h * 0.76, 52, 38); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(x + 14, h * 0.76 + 19, 13, 0, 7); c.arc(x + 36, h * 0.76 + 19, 9, 0, 7); c.fill(); } c.fillStyle = '#e9e4cf'; c.fillRect(w / 2 - 30, h * 0.9, 60, 18); c.fillStyle = '#222'; c.font = '900 14px Arial'; c.textAlign = 'center'; c.fillText('CRK-010', w / 2, h * 0.9 + 14); });
  { const zz = 1.16, Q = [[5.36, 0.36], [5.305, 1.45], [4.955, H - 0.26]], hh = Q[2][1] - Q[0][1], P = [], U = []; for (let i = 0; i < 2; i++) { const [xa, ya] = Q[i], [xb, yb] = Q[i + 1], va = (ya - Q[0][1]) / hh, vb = (yb - Q[0][1]) / hh; for (const [x, y, z, u, v] of [[xa, ya, zz, 0, va], [xa, ya, -zz, 1, va], [xb, yb, -zz, 1, vb], [xa, ya, zz, 0, va], [xb, yb, -zz, 1, vb], [xb, yb, zz, 0, vb]]) { P.push(x, y, z); U.push(u, v); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.computeVertexNormals(); bx.add(new THREE.Mesh(q, lam('#ffffff', { map: front }))); }
  const add = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; bx.add(o); return o; }, dk = lam('#17191d'), gy = lam('#8d9299');
  add(0.22, 0.26, 2.5, dk, 5.36, 0.42, 0); add(0.2, 0.26, 2.5, dk, -5.3, 0.45, 0); for (const s of [-1, 1]) { add(0.08, 0.08, 0.34, dk, 5.2, H - 0.42, s * 1.4); add(0.1, 0.46, 0.24, dk, 5.28, H - 0.66, s * 1.56); add(0.05, 0.3, 0.22, keep(new THREE.MeshBasicMaterial({ color: '#c1121f' })), -5.32, 1, s * 1); add(9.4, 0.05, 0.05, gy, -0.1, WY + 0.6, s * 1.29); }
  if (open) { const vin = cloth('CAMPEONES · ' + nm, c1, c0); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 0.62), vin); p.position.set(-0.15, H + 0.42, s * 1.23); if (s < 0) p.rotation.y = Math.PI; bx.add(p); add(9.5, 0.06, 0.06, gy, -0.15, H + 0.84, s * 1.2); for (let x = -4.8; x < 4.8; x += 1.9) add(0.05, 0.85, 0.05, gy, x, H + 0.42, s * 1.2); } for (const x of [-4.88, 4.58]) add(0.06, 0.06, 2.4, gy, x, H + 0.84, 0); }
  else { add(2.4, 0.26, 1.7, lam('#c9ccd0'), -1.6, H + 0.16, 0); add(1.1, 0.12, 1, lam('#c9ccd0'), 2.4, H + 0.1, 0); }
  const wt = tex(128, 128, (c) => { c.fillStyle = '#17181a'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#9ba1a8'; c.beginPath(); c.arc(64, 64, 36, 0, 7); c.fill(); c.fillStyle = '#3a3e43'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(64 + Math.cos(i * 1.047) * 23, 64 + Math.sin(i * 1.047) * 23, 6, 0, 7); c.fill(); } c.beginPath(); c.arc(64, 64, 10, 0, 7); c.fill(); }), wm = [lam('#17181a'), lam('#ffffff', { map: wt }), lam('#ffffff', { map: wt })], wheels = [];
  for (const x of [3.3, -3.2]) for (const s of [-1, 1]) { const w = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.34, 18), wm); m.rotation.x = Math.PI / 2; m.castShadow = true; w.add(m); w.position.set(x, 0.5, s * 1.08); bus.add(w); wheels.push(w); }
  bus.userData.wheels = wheels; bus.userData.box = bx; return bus;
}

// lo que se ve detrás según la categoría: casas y vecinos → una tribuna → estadio grande con techo → estadio mundial de noche
function fondo(lvl, c0, c1) {
  const R = Math.random, pts = [];
  if (lvl <= 1) {
    const HC = ['#d9986a', '#7fa7b8', '#d8c07a', '#b56b57', '#8fae86']; for (let i = 0; i < 9; i++) house(scene, -23 + i * 5.7, -15, 5.2, 5, [3.6, 5.4, 3.4, 6.4][i % 4], HC[i % 5], ['#8d4a35', '#6d6f73', '#7a5a43'][i % 3]);
    for (const [x, s] of [[-14, 0.95], [-4.5, 0.8], [7, 1], [16, 0.9]]) tree(scene, x, -11, s, '#3f7d3a'); const post = std('#8a7a62'); for (let x = -24; x <= 24; x += 3) box(0.1, 1.15, 0.1, post, x, 0.57, -7.4); for (const y of [0.55, 1.05]) box(48, 0.05, 0.05, post, 0, y, -7.4);
    for (let x = -18; x < 18; x += 0.75) if (R() < (lvl ? 0.8 : 0.42)) pts.push([x + R() * 0.3, 0, -8.1 - R() * 0.7, (R() - 0.5) * 0.5]);
  } else {
    const n = lvl === 2 ? 6 : lvl < 5 ? 11 : 14; box(76, 1.1, 0.3, std('#30353e'), 0, 0.55, -8.6);
    for (let r = 0; r < n; r++) { box(76, 0.5, 0.95, std('#5a606b'), 0, 0.95 + r * 0.6, -9.6 - r * 0.95); for (let x = -30; x < 30; x += 0.66) if (R() < 0.9) pts.push([x + R() * 0.12, 1.2 + r * 0.6, -9.6 - r * 0.95, (R() - 0.5) * 0.4]); }
    if (lvl >= 3) { box(78, 0.35, 10, std('#454b55'), 0, 2.6 + n * 0.62 + 2.2, -9.4 - n * 0.95 + 1); const lt = new THREE.MeshBasicMaterial({ color: '#fff6da' }); for (let x = -30; x <= 30; x += 6) box(2.4, 0.16, 0.3, lt, x, 2.4 + n * 0.62 + 2.2, -9.4 - n * 0.95 + 5.9).castShadow = false; }
    for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.9), cloth(['CHULPI COLA', 'CRACK FC', 'ENCEBOLLADO TV', 'BANCO DEL BARRIO'][i % 4], lvl >= 5 ? '#03060f' : i % 2 ? c0 : '#14305e', '#ffffff')); p.position.set(-24 + i * 6, 0.55, -8.42); scene.add(p); }
  }
  const f = fans(pts, [c0, c1, c0]); return (t, dt, a) => f(t, a);
}
// fuegos artificiales
function fireworks(cols) {
  const N = 56, B = []; for (let b = 0; b < 5; b++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ color: cols[b % cols.length], size: 0.3, map: glowTex('#ffffff'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); p.frustumCulled = false; p.visible = false; scene.add(p); B.push({ p, t: -b * 0.42, v: Array.from({ length: N }, () => { const a = Math.random() * 6.28, u = Math.random() * 2 - 1, s = 2.4 + Math.random(), q = Math.sqrt(1 - u * u); return [Math.cos(a) * q * s, u * s, Math.sin(a) * q * s]; }), o: [0, 0, 0] }); }
  return (dt, on) => { if (!on) return; for (const b of B) { const t0 = b.t; b.t += dt; if (b.t < 0) continue; if (t0 < 0) { b.o = [(Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 5), 4.6 + Math.random() * 2.4, -13]; b.p.visible = true; } if (b.t > 1.7) { b.t = -Math.random() * 0.5; b.p.visible = false; continue; } const a = b.p.geometry.attributes.position, k = 1 - Math.exp(-2.2 * b.t); for (let i = 0; i < N; i++) a.setXYZ(i, b.o[0] + b.v[i][0] * k, b.o[1] + b.v[i][1] * k - 0.8 * b.t * b.t, b.o[2] + b.v[i][2] * k); a.needsUpdate = true; b.p.material.opacity = Math.max(0, 1 - b.t / 1.7); } };
}

// mujer adulta: rasgos, pelo y ropa de calle propios (blusa de manga larga y pantalón)
function woman(i, seat = {}) {
  const K = [['#2f6f73', '#f2e3cf', '#2f4a6d', 7, '#3a2416'], ['#d8a23a', '#ffffff', '#3b3f4a', 8, '#1d1512'], ['#8c4a6b', '#f7ece4', '#26324a', 7, '#8a4b22'], ['#1f2937', '#e8edf2', '#1f2937', 5, '#2a1a12']][i % 4];
  const f = D.buildFigure({ jersey: K[0], jersey2: K[0], shorts: K[2], socks: K[2], pattern: 'liso', num: 0, crest: '', look: { skin: ['#d9a273', '#8d5a34', '#e6b98f', '#b97a4b'][i % 4], hair: K[3], hairC: K[4], wide: 10, tall: 34, mus: 6, legs: 25, fem: 1, lip: ['#b5343f', '#8e2f3c', '#c4555a', '#a83246'][i % 4], pants: K[2], mouth: 1, eyes: i % 2 ? 0 : 2, sleeve: 0, boots: ['#f4f4f4', '#2a2020'][i % 2], chain: i % 2, ...seat } }); scene.add(f.root); return f;
}
// niño o niña: cabeza grande, cuerpo corto y delgado, sin barba
function kid(i, kit) {
  const f = D.buildFigure({ ...kit, look: { skin: ['#c68642', '#e0ac69', '#8d5524', '#f1c27d'][i % 4], hair: [4, 8, 1, 10, 5, 4, 8][i % 7], mark: i % 3 === 2 ? 1 : 0, hairC: ['#1a1a1a', '#3a2410', '#120d0a'][i % 3], wide: 30, tall: 40, mus: 0, legs: 10, kid: 1, eyes: 2, mouth: i % 2 ? 3 : 1, beard: 0, sleeve: 1, boots: ['#ffffff', '#1f2937', '#d9442b'][i % 3] } }); scene.add(f.root); f.root.scale.multiplyScalar([0.62, 0.7, 0.58, 0.66, 0.6, 0.72, 0.56][i % 7]); return f;
}

const BUILD = {
  // ===== ENTREVISTA EN LA CANCHITA: en Segunda la graba un vecino con el celular; en Serie B llega la radio con una cámara vieja =====
  callejera(sp) {
    const lvl = sp.lvl | 0, cel = lvl === 0; base(cel ? '#e7c79a' : '#a9cbe4', 120); sky(); sun(-9, 9, 10, 12, cel ? '#ffd9a0' : '#fff3df', 2.2);
    const club = sp.kit || {}, [c0, c1] = colsOf(club); if (cel) tierra(90, 60); else pitch(90, 60, 0); const fondoF = fondo(lvl, c0, c1);
    const pl = kitFig(club, lookFor(sp.look, sp.name), sp.num, false); pl.rx = 0; pl.rz = 0; pl.rf = Math.PI / 2;
    const cur = []; if (cel) { for (let i = 0; i < 4; i++) { const f = kid(i, { jersey: i % 2 ? c1 : c0, jersey2: i % 2 ? c0 : c1, shorts: '#3a4a63', socks: '#ffffff', pattern: 'liso', num: 9, crest: '' }); [f.rx, f.rz] = [[-1.05, -0.75], [1.0, -0.6], [-1.7, -1.3], [1.75, -1.2]][i]; f.rf = Math.PI / 2; cur.push(f); } const dog = dogModel(); scene.add(dog.root); dog.root.position.set(-1.6, 0, -0.1); dog.root.rotation.y = -0.5; cur.dog = dog; }
    const per = cel ? woman(1) : D.buildFigure({ jersey: '#2f6f73', jersey2: '#f2e3cf', shorts: '#2b2f3a', socks: '#111111', pattern: 'liso', num: 0, crest: '', look: D.botLook(613) }); if (!cel) scene.add(per.root); per.rx = cel ? 1.05 : 0.95; per.rz = cel ? 0.35 : 0.55; per.rf = Math.atan2(-per.rz, -per.rx);
    { const g = new THREE.Group(); if (cel) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 10), std('#7ec8e3', { roughness: 0.3 })); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 8), std('#ffffff')); t.position.y = 0.12; g.add(b, t); } else { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8), std('#222222')), b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), std('#d9442b')), q = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.1), std('#ffffff')); b.position.y = 0.15; q.position.y = 0.05; g.add(a, b, q); } g.position.set(0.05, -0.36, 0); g.rotation.z = -1.5; per.armR.fore.add(g); } // de micrófono, una botella
    if (!cel) { const lona = tex(1024, 256, (c, w, h) => { c.fillStyle = c0; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.fillRect(0, h - 26, w, 26); c.font = '900 82px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('RADIO BARRIO 98.5', w / 2, h / 2 - 10); }), l = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), new THREE.MeshStandardMaterial({ map: lona, roughness: 0.95 })); l.position.set(0, 1.75, -1.3); scene.add(l); for (const x of [-2.12, 2.12]) box(0.06, 2.4, 0.06, std('#8a8f98'), x, 1.2, -1.32); }
    let mood = 0, moodT = 0; const amp = cel ? 1 : 0.4;
    return {
      react(good) { mood = good ? 1 : -1; moodT = 0; },
      update(dt, t) {
        moodT += dt; fondoF(t, dt, 0.6); const T = this.t, k = ease(T / 4);
        move(pl, mood > 0 && moodT < 3 ? 14 : mood < 0 && moodT < 3.5 ? 13 : 15, 1, t, dt);
        move(per, 12, 30, t, dt); per.armR.rotation.set(0.1, 0, 1.45 + Math.sin(t * 1.3) * 0.04); per.armR.fore.rotation.set(0, 0, 0.35);
        cur.forEach((f, i) => move(f, mood > 0 ? 0 : [11, 6, 0, 11][i], 60 + i, t, dt, { off: i * 0.4 })); if (cur.dog) cur.dog.tick(t, dt, 0, true);
        // pulso de quien graba: se mueve, respira y de repente acerca
        const sx = (Math.sin(t * 1.9) * 0.05 + Math.sin(t * 5.3) * 0.014) * amp, sy = (Math.sin(t * 2.4) * 0.035 + Math.sin(t * 6.1) * 0.012) * amp, z = 3.7 - k * 0.5 - (cel && T > 3 ? 0.35 * ease((T - 3) / 0.4) : 0);
        cam.position.set(0.12 + sx * 2, 1.62 + sy, z); cam.lookAt(0.18 + sx, 1.32 + sy * 1.4, 0); cam.rotateZ((Math.sin(t * 1.1) * 0.018 + 0.012) * amp);
      },
    };
  },
  // ===== SALA DE PRENSA: el jugador elegido frente a los micrófonos =====
  interview(sp) {
    if (sp.lvl === 0 || sp.lvl === 1) return BUILD.callejera(sp);
    const top = sp.lvl >= 5; // Mundial: más periodistas y más flashes
    base('#0d1424'); sun(3, 7, 7, 7, '#fff3df', 1.7);
    const club = sp.kit || {}, c0 = (club.colors && club.colors[0]) || '#e11d48', c1 = (club.colors && club.colors[1]) || '#ffffff';
    const logos = [String(club.short || club.name || 'CRACK').slice(0, 8).toUpperCase(), 'CRACK FC', 'CHULPI COLA', 'ENCEBOLLADO TV', 'BANCO DEL BARRIO'];
    const wall = tex(1024, 512, (c, w, h) => { c.fillStyle = top ? '#101a36' : '#f4f4f4'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; let k = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) { const s = logos[(k++ + y) % logos.length]; c.fillStyle = top ? (s === logos[0] ? '#f5c542' : 'rgba(255,255,255,.75)') : s === logos[0] ? c0 : ['#0b3d91', '#d32f2f', '#f59e0b', '#16a34a'][(x + y) % 4]; c.font = `900 ${Math.min(30, 270 / s.length)}px Arial`; c.fillText(s, (x + 0.5 + (y % 2) * 0.5) * w / 5 - 50, (y + 0.5) * h / 4); } });
    const bw = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshStandardMaterial({ map: wall, roughness: 0.9 })); bw.position.set(0, 2.25, -1.4); scene.add(bw);
    box(30, 0.1, 30, std('#1c2333'), 0, -0.05, 0);
    box(2.6, 0.06, 0.9, std('#20262f'), 0, 0.78, 0.75); box(2.6, 0.78, 0.06, std(c0), 0, 0.39, 1.18); // mesa con faldón del club
    const mcols = ['#e11d48', '#2563eb', '#16a34a', '#f59e0b', '#111111'];
    mcols.forEach((col, i) => { const x = -0.6 + i * 0.3; box(0.03, 0.4, 0.03, std('#222'), x, 1.0, 0.5); const h = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), std('#333')); h.position.set(x, 1.24, 0.46); scene.add(h); box(0.13, 0.09, 0.13, std(col), x, 1.12, 0.49); });
    const pl = kitFig(club, lookFor(sp.look, sp.name), sp.num, false); pl.rx = 0; pl.rz = 0.05; pl.rf = Math.PI / 2;
    const reps = [];
    for (let i = 0; i < (top ? 10 : sp.lvl === 2 ? 4 : 6); i++) { const f = D.buildFigure({ jersey: ['#2b2f3a', '#3a3f4b', '#4a3b2b'][i % 3], jersey2: '#111', shorts: '#1d1f26', socks: '#111', pattern: 'liso', num: 0, crest: '', look: D.botLook(500 + i * 13) }); scene.add(f.root); const sd = i % 2 ? 1 : -1; f.rx = sd * (1.7 + Math.floor(i / 2) * 0.55); f.rz = 1.7 + Math.floor(i / 2) * 0.45; f.rf = Math.atan2(-f.rz, -f.rx); reps.push(f); }
    const fl = flashes(top ? 22 : sp.lvl === 2 ? 5 : 10, { x0: -2.6, x1: 2.6, y0: 1.6, y1: 2.3, z0: 2.2, z1: 3.2 });
    const flashL = new THREE.PointLight('#ffffff', 0, 12); flashL.position.set(0, 2, 2.5); scene.add(flashL);
    let mood = 0, moodT = 0, rate = 1;
    return {
      react(good) { mood = good ? 1 : -1; moodT = 0; rate = 3.5; },
      update(dt, t) {
        moodT += dt; rate = Math.max(1, rate - dt * 0.8);
        move(pl, mood > 0 && moodT < 3 ? 14 : mood < 0 && moodT < 3.5 ? 13 : 15, 1, t, dt);
        reps.forEach((f, i) => { move(f, i % 2 ? 15 : 11, 20 + i, t, dt); });
        fl(dt, rate); flashL.intensity = Math.random() < dt * 3 * rate ? 6 : flashL.intensity * Math.pow(0.001, dt);
        const k = ease(this.t / 5);
        cam.position.set(Math.sin(t * 0.25) * 0.35, 2.05 - k * 0.15, 5.2 - k * 1.4); cam.lookAt(0, 1.05, 0);
      },
    };
  },

  // ===== NOCHE DE GALA: alfombra roja, escenario y el ganador sube por su premio =====
  gala(sp) {
    base('#12061c', 90); sun(3, 12, 14, 14, '#ffe6c2', 1.3);
    box(60, 0.1, 60, std('#0a0a0f', { roughness: 0.3, metalness: 0.4 }), 0, -0.05, 0);
    const carpet = box(2.4, 0.04, 22, std('#b3122a'), 0, 0.02, 7); carpet.receiveShadow = true;
    for (const s of [-1, 1]) for (let z = -1; z < 18; z += 2.5) { box(0.08, 0.9, 0.08, std('#f5c542', { metalness: 0.8, roughness: 0.3 }), s * 1.5, 0.45, z); const r = box(0.04, 0.04, 2.5, std('#7f1020'), s * 1.5, 0.75, z + 1.25); r.rotation.x = 0.05; }
    box(9, 0.8, 4, std('#1e1b2e'), 0, 0.4, -4); box(9.2, 0.06, 4.2, std('#f5c542', { metalness: 0.8, roughness: 0.3 }), 0, 0.81, -4);
    for (let i = 0; i < 3; i++) box(2.4, 0.27, 0.5, std('#2a2540'), 0, 0.135 + i * 0.27, -1.6 - i * 0.4); // escalones
    const bd = tex(1024, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b0a3d'); g.addColorStop(1, '#0d0414'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = '#f5c542'; c.lineWidth = 14; c.strokeRect(20, 20, w - 40, h - 40); c.fillStyle = '#f5c542'; c.textAlign = 'center'; c.font = '900 92px Arial'; c.fillText('NOCHE DE GALA', w / 2, h / 2 - 10); c.font = '700 44px Arial'; c.fillStyle = '#ffffff'; c.fillText(String(sp.title || 'PREMIOS DE LA TEMPORADA').toUpperCase().slice(0, 34), w / 2, h / 2 + 70); });
    const bw = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), new THREE.MeshBasicMaterial({ map: bd })); bw.position.set(0, 4.1, -6); scene.add(bw);
    const beamT = tex(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,248,210,0.16)'); g.addColorStop(1, 'rgba(255,248,210,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    const beams = [-3, 3].map((x) => { const m = new THREE.Mesh(new THREE.ConeGeometry(1.6, 9, 20, 1, true), new THREE.MeshBasicMaterial({ map: beamT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.position.set(x, 4.5, -1); scene.add(m); return m; });
    const spot = new THREE.SpotLight('#fff3c4', 40, 30, 0.45, 0.5); spot.position.set(0, 9, 4); scene.add(spot); scene.add(spot.target);
    const cupG = new THREE.Group(), gold = std('#f5c542', { metalness: 0.55, roughness: 0.3, emissive: '#a86a08', emissiveIntensity: 0.7 });
    const cp = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.08, 0.32, 14), gold); cp.position.y = 0.3; cupG.add(cp);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8), gold); st.position.y = 0.08; cupG.add(st);
    const bs = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.18), gold); cupG.add(bs); scene.add(cupG);
    const pap = []; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) pap.push([s * (2.4 + (i % 2) * 0.5), 0, i * 2.6 + 1]);
    pap.forEach((p) => { p.push(p[0] > 0 ? -Math.PI / 2 : Math.PI / 2); }); const crowdF = fans(pap, ['#222630', '#30343f', '#3b2f2f']);
    // presentador de terno en el escenario, con micrófono
    const mc = D.buildFigure({ jersey: '#111111', jersey2: '#f5f5f5', shorts: '#111111', socks: '#111111', pattern: 'liso', num: 0, crest: '', look: D.botLook(321) }); scene.add(mc.root); mc.rx = -3.2; mc.rz = -4.3; mc.rf = Math.PI / 2;
    const mic = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), std('#333')); mic.position.set(0.07, -0.33, 0); mc.armL.fore.add(mic);
    const fl = flashes(14, { x0: -3.2, x1: 3.2, y0: 1.2, y1: 1.9, z0: 0, z1: 15 });
    const conf = (() => { const n = 300, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), cc = new THREE.Color(); for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 9; pos[i * 3 + 1] = 2 + Math.random() * 6; pos[i * 3 + 2] = -5 + Math.random() * 4; cc.set(['#f5c542', '#ffffff', '#e11d48'][i % 3]); col.set([cc.r, cc.g, cc.b], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.09, vertexColors: true })); p.visible = false; scene.add(p); return p; })();
    let w = null, wT = 0, holder = null;
    const club = sp.kit || {};
    return {
      next(a) {
        if (w) { holder.remove(w.root); w.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); scene.remove(holder); }
        holder = new THREE.Group(); scene.add(holder);
        w = kitFig(club, lookFor(a && a.look, a && a.name), 10, false); scene.remove(w.root); holder.add(w.root);
        w.rx = 0; w.rz = 14; w.rf = -Math.PI / 2; wT = 0; conf.visible = false; w.celeb = (a && Number.isInteger(a.celeb)) ? a.celeb : [0, 1, 2, 3, 4, 5, 18, 21, 22][Math.floor(Math.random() * 9)];
      },
      update(dt, t) {
        beams.forEach((b, i) => { b.rotation.z = Math.sin(t * 0.8 + i * 2) * 0.35; });
        move(mc, 15, 99, t, dt, { mic: 1 }); mc.root.position.y = 0.82;
        crowdF(t, 0.12); fl(dt, w ? 2 : 1);
        if (!w) { cam.position.set(0, 3, 18); cam.lookAt(0, 1.5, 0); return; }
        wT += dt;
        const walk = wT < 2.6, k = Math.min(1, wT / 2.6), z = 14 - k * 17.5; // de la alfombra hasta el centro del escenario
        w.rz = z; holder.position.y = z < -1.3 ? Math.min(0.8, (-1.3 - z) * 1.1) : 0;
        w.rf = walk ? -Math.PI / 2 : Math.PI / 2; // camina hacia el escenario y luego mira al público
        if (walk) D.animFig(w, fake(3, 0, 0, -3.2), t, dt); else move(w, 10, 3, t, dt, { still: 1 });
        spot.target.position.set(0, holder.position.y, z); spot.position.set(0, 9, z + 4);
        const onStage = !walk;
        cupG.visible = onStage; if (onStage) { inHands(w, cupG, -0.02); cupG.rotation.y = Math.sin(t * 1.6) * 0.7; conf.visible = true; const a = conf.geometry.attributes.position.array; for (let i = 1; i < a.length; i += 3) { a[i] -= dt * 1.6; if (a[i] < 0.9) a[i] = 7; } conf.geometry.attributes.position.needsUpdate = true; }
        if (walk) { cam.position.set(3.2, 1.9, z + 4.2); cam.lookAt(0, 1.3, z); }
        else { const e = ease((wT - 2.6) / 1.2); cam.position.set(3.2 * (1 - e), 1.9 + e * 0.6, z + 4.2 + e * 1.6); cam.lookAt(0, holder.position.y + 1.4, z); }
      },
    };
  },

  // ===== LLEGADA DEL BUS: la hinchada recibe al equipo en el barrio =====
  bus(sp) {
    base('#b9d3e6', 120); sky(); sun(-14, 20, 16, 26);
    const [c0, c1] = colsOf(sp.kit), club = sp.kit || {}; street(c0, c1, String(club.name || 'CRACK FC'));
    const R = Math.random, pts = []; for (const s of [-1, 1]) for (let x = -27; x < 25; x += 0.62) for (let k = 0; k < 2; k++) if (R() < (s > 0 ? (k ? 0.45 : 0.2) : 0.75)) pts.push([x + R() * 0.3, 0.2, s * (4.35 + k * 0.75 + R() * 0.25), (s > 0 ? Math.PI : 0) + (R() - 0.5) * 0.7]);
    const fansF = fans(pts, [c0, c1, c0]);
    const flags = [[-14, 4.9], [-7.5, -4.9], [-2, -5], [6.9, 5.2], [9, -4.7], [15, 4.9]].map(([x, z]) => flag([c0, c1, c0], x, 1.7, z, 0.95));
    const fla = flares([[-10, 2.2, 5], [6, 2.2, -5.2], [12, 2.2, 5.4]]), sm = smoke(16, [c0, '#ffffff', c1], { x: 7, z: -4.6, h: 5 });
    const bus = busModel(club, c0, c1, !!sp.open); scene.add(bus);
    return {
      bus,
      update(dt, t) {
        const k = ease(this.t / 3.6), x = -45 + k * 45, br = Math.sin(Math.min(1, this.t / 3.6) * Math.PI) * 0.012; // frena y cabecea
        bus.position.set(x, 0, 0.6); bus.userData.box.rotation.z = -br - Math.sin(Math.max(0, this.t - 2.6) * 5) * 0.012 * Math.exp(-Math.max(0, this.t - 2.6) * 1.6); bus.userData.box.position.y = Math.sin(t * 13) * 0.012;
        bus.userData.wheels.forEach((w) => { w.rotation.z = -x / 0.5; });
        fansF(t, 0.9); flags.forEach((f) => f(t)); fla(t); sm(dt);
        cam.position.set(x * 0.45 + 8.5, 4.4 - k * 1.1, 19 - k * 5.5); cam.lookAt(x * 0.8 + 0.6, 1.9, 0);
      },
    };
  },

  // ===== TÚNEL EN LA FINAL: los dos equipos salen entre humo y bengalas =====
  tunnel(sp) {
    base('#0a1020', 90); sun(6, 16, 14, 16, '#cfdcff', 1.5);
    const teams = sp.teams || [{}, {}], [a0] = colsOf(teams[0]), [b0] = colsOf(teams[1]), R = Math.random;
    pitch(60, 40, 12);
    const conc = std('#5b616b'), dark = std('#22262e');
    for (const s of [-1, 1]) { box(0.7, 4, 12, conc, s * 2.65, 2, -9); const col = s < 0 ? a0 : b0; box(0.04, 0.5, 12, std(col), s * 2.28, 1.35, -9); box(0.04, 0.09, 12, std('#e8e8e8'), s * 2.27, 1.68, -9); box(0.9, 0.35, 12, dark, s * 2.4, 0.17, -9); }
    box(6, 0.6, 12, conc, 0, 4.3, -9); box(6, 4.6, 0.4, dark, 0, 2.3, -15); const fl = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 12), std('#30343c')); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.012, -9); fl.receiveShadow = true; scene.add(fl);
    const cr = tex(256, 256, (c) => { c.fillStyle = '#3a4049'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#f5c542'; c.font = '900 92px Impact, Arial Black'; c.textAlign = 'center'; c.fillText('CRACK', 128, 126); c.fillText('FC', 128, 214); });
    { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), std('#ffffff', { map: cr })); p.position.set(0, 2.3, -14.78); scene.add(p); }
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.9), cloth(String(sp.round || 'GRAN FINAL').toUpperCase().slice(0, 18), '#15181f', '#f5c542')); sg.position.set(0, 4.3, -2.93); scene.add(sg);
    for (let z = -14; z < -3; z += 2.5) { const l = new THREE.PointLight('#ffe9b0', 5, 6); l.position.set(0, 3.5, z); scene.add(l); const tb = box(1.4, 0.06, 0.16, new THREE.MeshBasicMaterial({ color: '#fff2c8' }), 0, 3.95, z); tb.castShadow = false; }
    // tribuna a los lados y arriba del túnel
    const pts = []; const row = (x0, x1, y, z) => { box(x1 - x0, 0.5, 0.95, std('#4a4f59'), (x0 + x1) / 2, y - 0.25, z); for (let x = x0 + 0.3; x < x1; x += 0.55) if (R() < 0.9) pts.push([x + R() * 0.12, y, z, (R() - 0.5) * 0.3 - Math.sign(x) * Math.min(0.5, Math.abs(x) * 0.03)]); };
    for (let r = 0; r < 8; r++) { if (r < 5) for (const s of [-1, 1]) row(s < 0 ? -20 : 3.1, s < 0 ? -3.1 : 20, 1.3 + r * 0.72, -4 - r * 0.95); else row(-20, 20, 1.3 + r * 0.72, -4 - r * 0.95); }
    for (const s of [-1, 1]) { box(16.9, 1.1, 0.25, dark, s * 11.55, 0.55, -3.3); for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 0.8), cloth(['¡VAMOS CARAJO!', 'HASTA EL FINAL', 'LA DEL BARRIO', 'NUNCA SOLOS'][i], s < 0 ? a0 : b0, '#ffffff')); p.position.set(s * (5.1 + i * 4.2), 0.58, -3.16); scene.add(p); } }
    const fansF = fans(pts, [a0, b0, '#ffffff']);
    const rows = [];
    teams.slice(0, 2).forEach((tm, ti) => { for (let i = 0; i < 5; i++) { const f = kitFig(tm, lookFor(tm.looks && tm.looks[i], (tm.name || '') + i), i + 1, i === 0 ? (ti ? '#19c47a' : '#f2c200') : false); f.rx = ti ? 0.95 : -0.95; f.rz = -14 - i * 1.4; f.rf = Math.PI / 2; rows.push({ f, d: i * 0.25, ti }); } });
    const fla = flares([[-5, 1.2, -2.6], [5, 1.2, -2.6], [-8.5, 1.2, -2.6], [8.5, 1.2, -2.6]]), sm = smoke(22, [a0, '#ffffff', b0], { x: 3.4, z: -2.6, h: 6 });
    return {
      update(dt, t) {
        rows.forEach((r, ri) => { const i = ri % 5, k = Math.max(0, this.t - r.d), cap = 2 - i * 1.4, z = -14 - i * 1.4 + k * 3.4, stop = z >= cap; r.f.rz = Math.min(cap, z); if (stop) move(r.f, i === 0 ? 6 : [12, 14, 12, 6, 11][(i + r.ti) % 5], 40 + ri, t, dt); else D.animFig(r.f, fake(40 + ri, 0, 0, 3.4), t, dt); });
        fla(t); sm(dt); fansF(t, 0.8);
        const k = ease(this.t / 4.5);
        cam.position.set(Math.sin(t * 0.3) * 0.6 + 1.2 * k, 1.5 + k * 0.7, 6.4 - k * 0.6); cam.lookAt(0, 1.45, -6 + k * 5);
      },
    };
  },

  // ===== FIESTA EN EL VESTUARIO: luces de colores, bola disco, todos bailando =====
  party(sp) {
    base('#0a0812'); sun(3, 9, 6, 9, '#ffe2bd', 0.9);
    const club = sp.kit || {}, [c0, c1] = colsOf(club);
    const ls = vest(club, c0, c1);
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 2), std('#dfe7f2', { metalness: 1, roughness: 0.15, flatShading: true })); ball.position.set(0, 4.3, 0.5); scene.add(ball); box(0.03, 1, 0.03, ls, 0, 5, 0.5);
    const cols = ['#ff2d55', '#2dd4ff', '#a3ff2d', '#ffd62e', '#b54dff'];
    const lights = cols.map((c) => { const l = new THREE.SpotLight(c, 30, 20, 0.5, 0.6); l.position.set(0, 4.3, 0.5); scene.add(l); scene.add(l.target); return l; });
    const figs = [], looks = sp.looks || [], PL = [[-1.55, 0.2, 1], [0, -0.5, 10], [1.55, 0.2, 1], [-2.75, -0.75, 14], [2.75, -0.75, 6]];
    for (let i = 0; i < 5; i++) { const f = kitFig(club, lookFor(looks[i], (club.name || '') + i), [1, 4, 8, 6, 9][i], false); [f.rx, f.rz, f.mv] = PL[i]; f.rf = Math.PI / 2 - f.rx * 0.22; figs.push(f); }
    const conf = confetti(360, cols, [-6, 6], 5, [-3, 5], 0.07);
    const bottle = new THREE.Group(), gl = std('#2b1a10', { roughness: 0.2 }); bottle.add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.2, 8), gl)); { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.04, 0.12, 8), gl); n.position.y = 0.16; bottle.add(n); const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.08, 8), std('#e11d48')); bottle.add(lb); }
    bottle.position.set(0.05, -0.33, 0); bottle.rotation.z = Math.PI; figs[3].armL.fore.add(bottle); // en la mano, boca arriba cuando sube el brazo
    const drops = []; for (let i = 0; i < 40; i++) drops.push({ s: sprite(glowTex('#e0b070'), 0.1, 0, -9, 0, false), v: [0, 0, 0], t: Math.random() }); const bp = new THREE.Vector3();
    return {
      update(dt, t) {
        ball.rotation.y = t * 1.5; lights.forEach((l, i) => { const a = t * (0.9 + i * 0.25) + i * 1.3; l.target.position.set(Math.cos(a) * 4, 0, 0.5 + Math.sin(a * 1.3) * 3); l.intensity = 26 + Math.sin(t * 9 + i) * 10; });
        const sw = Math.floor(this.t / 5) % 2; figs.forEach((f, i) => move(f, sw && f.mv !== 10 ? 7 : f.mv, 60 + i * 2, t, dt, { still: 1, off: i * 0.31 }));
        conf(dt); bottle.getWorldPosition(bp);
        if (this.t > 1.5) for (const d of drops) { d.t -= dt; if (d.t <= 0) { d.t = 0.6 + Math.random() * 0.5; d.s.position.copy(bp); d.v = [(Math.random() - 0.2) * 1.6, 1.8 + Math.random() * 1.8, (Math.random() - 0.3) * 1.5]; } d.v[1] -= 6 * dt; d.s.position.x += d.v[0] * dt; d.s.position.y += d.v[1] * dt; d.s.position.z += d.v[2] * dt; }
        cam.position.set(Math.sin(t * 0.35) * 2.4, 1.9 + Math.sin(t * 0.7) * 0.2, 6.3 + Math.cos(t * 0.35) * 0.6); cam.lookAt(0, 1.35, -0.4);
      },
    };
  },

  // ===== CHARLA EN EL VESTUARIO: el DT habla, los jugadores escuchan en la banca y salen gritando =====
  locker(sp) {
    base('#0d1016'); sun(3, 9, 6, 9, '#ffe9c8', 1.5); const club = sp.kit || {}, [c0, c1] = colsOf(club), looks = sp.looks || []; vest(club, c0, c1);
    const figs = []; for (let i = 0; i < 5; i++) { const f = kitFig(club, lookFor(looks[i], (club.name || '') + i), [1, 4, 8, 6, 9][i], i === 0 ? '#f2c200' : false); f.rx = -3 + i * 1.5; f.rz = -2.45; f.rf = Math.PI / 2; figs.push(f); }
    const dt3 = D.buildFigure({ jersey: '#4b5f80', jersey2: '#f1f5f9', shorts: '#2c3850', socks: '#2c3850', pattern: 'liso', num: 0, crest: 'DT', look: { skin: '#d6a77a', hair: 2, hairC: '#6b7280', body: 2, height: 1, beard: 3, boots: '#111111' } }); scene.add(dt3.root); dt3.rx = 0; dt3.rz = 0.2; dt3.rf = -Math.PI / 2;
    return {
      update(dt, t) {
        const T = this.t, up = T > 4.1, w = Math.max(0, Math.min(1, (T - 4.1) / 0.9));
        figs.forEach((f, i) => { if (!up) { move(f, 37, i, t, dt, { still: 1 }); return; } const a = Math.PI * (1.12 + i * 0.19), tx = Math.cos(a) * 1.25, tz = 0.2 + Math.sin(a) * 1.1, x0 = -3 + i * 1.5, z0 = -2.45; f.rx = x0 + (tx - x0) * w; f.rz = z0 + (tz - z0) * w; f.rf = Math.atan2(0.2 - f.rz, -f.rx); if (w < 1) D.animFig(f, fake(i, 0, (tx - x0) / 0.9, (tz - z0) / 0.9), t, dt); else move(f, 14, i, t, dt, { still: 1 }); });
        dt3.rf = -Math.PI / 2 + Math.sin(T * 0.9) * 0.5 * (up ? 0 : 1); move(dt3, up ? 14 : T < 2.2 ? 15 : 33, 5, up ? t : Math.min(t, t), dt);
        if (T < 2.1) { cam.position.set(1.5 - T * 0.15, 1.95, 2.9); cam.lookAt(-0.3, 1.05, -1.6); } else if (T < 4.1) { const q = (T - 2.1) / 2; cam.position.set(-3 + q * 5, 1.25, -0.35); cam.lookAt(-3 + q * 5.6, 0.95, -2.5); } else { cam.position.set(Math.sin(T * 0.5) * 0.8, 1.9, 4.3 - (T - 4.1) * 0.35); cam.lookAt(0, 1.2, -0.2); }
      },
    };
  },

  // ===== VUELTA OLÍMPICA: el equipo corre con la copa frente a la tribuna =====
  lap(sp) {
    base('#a9cbe4', 130); sky(); sun(-7, 13, 12, 20); const club = sp.kit || {}, [c0, c1] = colsOf(club), looks = sp.looks || [], R = Math.random; pitch(90, 60, 0); const pts = [];
    box(80, 1.1, 0.3, std('#30353e'), 0, 0.55, -5.6); for (let r = 0; r < 9; r++) { box(80, 0.5, 0.95, std('#5a606b'), 0, 0.95 + r * 0.6, -6.6 - r * 0.95); for (let x = -34; x < 34; x += 0.6) if (R() < 0.92) pts.push([x + R() * 0.12, 1.2 + r * 0.6, -6.6 - r * 0.95, (R() - 0.5) * 0.4]); }
    for (let i = 0; i < 12; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.9), cloth(['¡CAMPEONES!', String(club.name || 'CRACK FC').toUpperCase().slice(0, 18), 'DALE CAMPEÓN', 'DEL BARRIO AL CIELO'][i % 4], i % 2 ? c0 : '#15181f', '#ffffff')); p.position.set(-31 + i * 5.6, 0.55, -5.42); scene.add(p); }
    const fansF = fans(pts, [c0, c1, c0]), figs = []; for (let i = 0; i < 5; i++) { const f = kitFig(club, lookFor(looks[i], (club.name || '') + i), [1, 4, 8, 6, 9][i], i === 0 ? '#f2c200' : false); f.rf = 0; figs.push(f); }
    const cup = cupModel(sp.design); cup.scale.setScalar(0.34); scene.add(cup); const conf = confetti(500, ['#f5c542', '#ffffff', c0], [-20, 20], 9, [-5, 4], 0.1), OX = [-2.6, -1.2, 0.6, -1.3, -2.9], OZ = [-0.9, 0.9, 0, -1.2, 0.7], V = 3.9;
    return {
      update(dt, t) {
        const T = this.t, x = -13 + T * V, lead = figs[2]; fansF(t, 0.95); conf(dt);
        figs.forEach((f, i) => { f.rx = x + OX[i] + Math.sin(T * 1.1 + i) * 0.25; f.rz = OZ[i] - 1.2; D.animFig(f, fake(i + (i === 2 ? 1 : 0), 8, V, 0, 0), t, dt); });
        cup.position.set(lead.rx + 0.12, 2.02 + Math.abs(Math.sin(T * 8)) * 0.05, lead.rz); cup.rotation.y = T * 1.2;
        for (const a of [lead.armL, lead.armR]) a.rotation.set(0, 0, 2.75);
        if (T < 3.4) { cam.position.set(x + 4.4, 1.5, 4.4); cam.lookAt(x - 0.4, 1.35, -1.6); } else { cam.position.set(x - 1.5 + (T - 3.4) * 0.6, 3, 7.4); cam.lookAt(x - 0.6, 1.7, -3); }
      },
    };
  },

  // ===== FOTO OFICIAL: 2 filas (atrás de pie, adelante agachados), cuenta 3-2-1 y flash =====
  photo(sp) {
    base('#a9cbe4', 130); sky(false); sun(-7, 13, 12, 13);
    const club = sp.kit || {}, [c0, c1] = colsOf(club), R = Math.random; pitch(90, 70, 0);
    const pts = []; box(60, 1.2, 0.3, std('#30353e'), 0, 0.6, -11.6);
    for (let r = 0; r < 9; r++) { box(60, 0.5, 0.95, std('#5a606b'), 0, 1.05 + r * 0.6, -12.6 - r * 0.95); for (let x = -26; x < 26; x += 0.58) if (R() < 0.93 && Math.abs(Math.abs(x) - 9) > 0.6) pts.push([x + R() * 0.12, 1.3 + r * 0.6, -12.6 - r * 0.95, (R() - 0.5) * 0.4]); }
    box(62, 0.3, 11, std('#454b55'), 0, 9.6, -17); for (let x = -24; x <= 24; x += 12) box(0.35, 9.6, 0.35, std('#6b7280'), x, 4.8, -21);
    ['CHULPI COLA', 'CRACK FC', 'ENCEBOLLADO TV', 'BANCO DEL BARRIO', String(club.name || 'CRACK FC').toUpperCase().slice(0, 18), 'CANGUIL TV', 'CHULPI COLA'].forEach((s, i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1), cloth(s, ['#14305e', c0, '#1d5c34', '#15181f'][i % 4], '#ffffff')); p.position.set(-17.4 + i * 5.8, 0.55, -9.4); scene.add(p); box(5.7, 1.05, 0.12, std('#20242b'), -17.4 + i * 5.8, 0.52, -9.5); });
    const fansF = fans(pts, [c0, c1, c0]);
    const figs = [], looks = sp.looks || [], pos = [[-0.78, -0.85], [0, -0.95], [0.78, -0.85], [-0.62, 0.1], [0.62, 0.1]]; // atrás 3 abrazados, adelante 2 agachados
    for (let i = 0; i < 5; i++) { const f = kitFig(club, lookFor(looks[i], (club.name || '') + i), [1, 4, 8, 6, 9][i], i === 0 ? '#f2c200' : false); f.rx = pos[i][0]; f.rz = pos[i][1]; f.rf = Math.PI / 2 - pos[i][0] * 0.12; f.front = i >= 3; f.pz = sp.poses ? sp.poses[i] | 0 : looks[i] ? looks[i].pose | 0 : 0; if (f.front && f.pz) { f.rx = Math.sign(f.rx) * 1.55; f.rz = -0.5; } figs.push(f); }
    let cup = null; if (sp.cup) { cup = cupModel(sp.design); cup.scale.setScalar(0.36); cup.position.set(0, 0.11, 0.45); cup.traverse((o) => { o.castShadow = true; }); scene.add(cup); }
    const ph = D.buildFigure({ jersey: '#3a3f47', jersey2: '#1b1d22', shorts: '#22252b', socks: '#111', pattern: 'liso', num: 0, crest: '', look: D.botLook(77) }); scene.add(ph.root); ph.rx = 2.5; ph.rz = 3.2; ph.rf = Math.atan2(-3.4, -2.5);
    const cb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.2), std('#15171a')); cb.position.set(0.3, 0.72, 0); ph.chest.add(cb); // cámara a la altura de los ojos
    const flashL = new THREE.PointLight('#ffffff', 0, 18); flashL.position.set(2, 1.8, 3); scene.add(flashL);
    let shot = false;
    return {
      update(dt, t) {
        fansF(t, 0.75);
        figs.forEach((f, i) => { if (this.t > 3.45) move(f, [0, 10, 0, 14, 14][i], i * 3 + 1, t, dt, { off: i * 0.13, still: 1 }); else if (f.pz) move(f, [0, 8, 14, 11, 4][f.pz], i * 3, t, dt, { still: 1 }); else move(f, f.front ? 9 : 17, i === 3 ? 1 : i === 4 ? 0 : i, t, dt, { side: i === 0 ? 1 : i === 2 ? -1 : 0 }); });
        move(ph, 16, 90, t, dt);
        if (cup) cup.rotation.y = Math.sin(t) * 0.2;
        if (!shot && this.t >= 3.1) { shot = true; flashL.intensity = 0.8; try { if (sp.onSnap) { cam.position.set(0, 1.45, 5.2); cam.lookAt(0, 0.98, -0.5); D.present(scene, cam); sp.onSnap(D.renderer.domElement.toDataURL('image/jpeg', 0.88)); } } catch { /* */ } flashL.intensity = 3.5; }
        flashL.intensity *= Math.pow(0.002, dt);
        const k = ease(this.t / 3);
        cam.position.set(-(1 - k) * 2.4, 1.45 + (1 - k) * 0.8, 5.2 + (1 - k) * 2); cam.lookAt(0, 0.98, -0.5);
      },
    };
  },

  // ===== DEL BARRIO A LO PROFESIONAL: las escenas de antes, del medio tiempo y de después cambian con la categoría (sp.lvl 0 a 6) =====
  // LLEGADA DE LOS ENCEBOLLADOS: el carrito entra a la cancha, todos corren y comen
  carrito(sp) {
    const lvl = sp.lvl | 0, pro = lvl >= 3; base('#a9cbe4', 130); sky(lvl < 3); sun(-7, 13, 12, 14); const club = sp.kit || {}, [c0, c1] = colsOf(club), looks = sp.looks || []; pitch(90, 60, 0); const fondoF = fondo(lvl, c0, c1);
    const cart = new THREE.Group(); scene.add(cart); const add = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; cart.add(o); return o; };
    const paint = std(pro ? '#e9edf2' : '#d9442b'), trim = std(pro ? c0 : '#f6c945'), steel = std('#b9c0c8', { roughness: 0.35 }), wood = std('#7b5533');
    add(2.1, 0.85, 0.95, paint, 0, 0.78, 0); add(2.3, 0.07, 1.15, steel, 0, 1.24, 0); add(2.12, 0.1, 0.97, trim, 0, 0.42, 0);
    for (const x of [-0.98, 0.98]) for (const z of [-0.42, 0.42]) add(0.05, 1.25, 0.05, steel, x, 1.86, z);
    { const aw = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.5), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: tex(256, 64, (c, w, h) => { for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#ffffff' : pro ? c0 : '#d9442b'; c.fillRect(i * w / 10, 0, w / 10 + 1, h); } }) })); aw.rotation.x = -Math.PI / 2 + 0.16; aw.position.set(0, 2.52, 0.05); aw.castShadow = true; cart.add(aw); }
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 0.62), cloth(pro ? 'ENCEBOLLADO OFICIAL' : lvl ? 'ENCEBOLLADO EL RICO' : 'ENCEBOLLADOS DOÑA ROSA', pro ? '#15181f' : '#fff3d6', pro ? '#f5c542' : '#b3122a')); sg.position.set(0, 0.8, 0.485); cart.add(sg);
    const wheels = []; for (const x of [-0.7, 0.7]) for (const z of [-0.5, 0.5]) { const w = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16), std('#1b1d20')); m.rotation.x = Math.PI / 2; w.add(m); for (let q = 0; q < 3; q++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.045, 0.1), steel); s.rotation.z = q * 1.047; w.add(s); } w.position.set(x, 0.32, z); cart.add(w); wheels.push(w); }
    { const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.29, 0.4, 16), steel); pot.position.set(0.45, 1.47, -0.05); pot.castShadow = true; cart.add(pot); const so = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 16), std('#d98a3a')); so.position.set(0.45, 1.67, -0.05); cart.add(so); }
    const bowlM = std('#f8f4ea'), soupM = std('#d98a3a'), bowl = () => { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.075, 0.09, 12), bowlM), s = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.012, 12), soupM), o = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 5, 10), std('#b04a86')); s.position.y = 0.045; o.position.y = 0.055; o.rotation.x = Math.PI / 2; g.add(b, s, o); return g; };
    for (let i = 0; i < 3; i++) { const b = bowl(); b.position.set(-0.75 + i * 0.34, 1.33, 0.25); cart.add(b); }
    const st = glowTex('#ffffff'), steam = []; for (let i = 0; i < 9; i++) { const s = sprite(st, 0.4, 0, -9, 0, false); s.material.opacity = 0.3; steam.push({ s, a: i / 9 }); }
    const vend = D.buildFigure({ jersey: '#f4f4f4', jersey2: pro ? c0 : '#d9442b', shorts: '#3a3f47', socks: '#2a2d33', pattern: 'hombros', num: 0, crest: '', look: { ...D.botLook(611), hair: 0, body: 2 } }); scene.add(vend.root);
    const figs = [], SP = [[-1.75, 1.0], [-0.85, 1.45], [0.1, 1.6], [1.05, 1.4], [1.95, 0.9]]; for (let i = 0; i < 5; i++) { const f = kitFig(club, lookFor(looks[i], (club.name || '') + i), [1, 4, 8, 6, 9][i], i === 0 ? '#f2c200' : false); f.sx = 3.6 + (i * 1.3) % 3.4; f.sz = 0.2 + (i % 3) * 0.95; figs.push(f); const b = bowl(); b.visible = false; scene.add(b); f.bw = b; const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.03), steel); sp2.position.set(0.05, -0.4, 0); sp2.visible = false; f.armR.fore.add(sp2); f.sp = sp2; }
    return {
      update(dt, t) {
        const T = this.t, k = ease(T / 2.6), x = -9.5 + k * 9.5, v = T < 2.6 ? 3.65 * 3 * Math.pow(1 - Math.min(1, T / 2.6), 2) : 0; fondoF(t, dt, T > 2 ? 0.7 : 0.4);
        cart.position.set(x, Math.abs(Math.sin(x * 5)) * 0.012, 0); wheels.forEach((w) => { w.rotation.z = -x / 0.32; });
        steam.forEach((q) => { q.a = (q.a + dt * 0.5) % 1; q.s.position.set(x + 0.45 + Math.sin(q.a * 7 + t) * 0.08 - v * q.a * 0.12, 1.75 + q.a * 0.95, -0.05); q.s.scale.setScalar(0.25 + q.a * 0.6); q.s.material.opacity = 0.34 * (1 - q.a); });
        const w = Math.max(0, Math.min(1, (T - 2.6) / 0.7)); vend.rx = x - 1.55 + w * 1.7; vend.rz = -Math.sin(w * Math.PI / 2) * 0.95; vend.rf = w > 0 ? (w < 1 ? -0.4 : Math.PI / 2) : 0;
        if (v > 0.4) { D.animFig(vend, fake(50, 0, v, 0), t, dt); for (const a of [vend.armL, vend.armR]) { a.rotation.set(0, 0, 1.15); a.fore.rotation.set(0, 0, 0.35); } } else if (w < 1) D.animFig(vend, fake(50, 0, 2.2, -0.9), t, dt); else { move(vend, 15, 50, t, dt); vend.armR.rotation.set(0, 0, 0.85 + Math.sin(T * 5) * 0.18); vend.armR.fore.rotation.set(0, 0, 0.7); }
        figs.forEach((f, i) => {
          const t0 = 1.5 + i * 0.16, q = Math.max(0, Math.min(1, (T - t0) / 1.5)), e = q * q * (3 - 2 * q), [px, pz] = SP[i]; f.rx = f.sx + (px - f.sx) * e; f.rz = f.sz + 0.8 + (pz - f.sz - 0.8) * e;
          if (q <= 0) { f.rf = Math.PI; move(f, [0, 14, 0, 11, 14][i], i, t, dt, { still: 1, off: i * 0.2 }); return; }
          if (q < 1) { const vv = 6 * q * (1 - q) / 1.5, vx = (px - f.sx) * vv, vz = (pz - f.sz - 0.8) * vv; f.rf = Math.atan2(vz, vx); D.animFig(f, fake(i, 0, vx, vz), t, dt); return; }
          const to = i === 2 ? 1.2 : Math.PI / 2 - (px - 0.1) * 0.35; f.rf += Math.atan2(Math.sin(to - f.rf), Math.cos(to - f.rf)) * Math.min(1, dt * 6); move(f, 12, i, t, dt);
          const eat = T - t0 - 1.5 > 0.35, m = 0.5 + 0.5 * Math.sin(T * 4.2 + i * 1.7); f.bw.visible = f.sp.visible = eat; if (!eat) return;
          f.armL.rotation.set(0.18, 0, 0.62); f.armL.fore.rotation.set(0, 0, 1.15); f.armR.rotation.set(-0.22, 0, 0.62 + m * 0.35); f.armR.fore.rotation.set(0, 0, 1.15 + m * 0.95); f.head.rotation.z = -0.22 + m * 0.12;
          f.root.updateWorldMatrix(true, true); f.armL.fore.localToWorld(ha.set(0.03, -0.38, 0)); f.bw.position.copy(ha); f.bw.position.y += 0.03;
        });
        if (T < 2.5) { cam.position.set(x * 0.55 + 3.4, 1.7, 7.4 - k * 0.8); cam.lookAt(x * 0.8 + 0.6, 1.15, 0); } else { const e = ease((T - 2.5) / 3); cam.position.set(3.4 - e * 4.2, 1.7 + e * 0.15, 6.6 - e * 1.1); cam.lookAt(0.1, 1.15, 0.4); }
      },
    };
  },
  // SEGUNDA CATEGORÍA: el equipo llega parado en el balde de una camioneta y el perro los sigue
  camioneta(sp) {
    base('#b9d3e6', 120); sky(); sun(-14, 20, 16, 26); const club = sp.kit || {}, [c0, c1] = colsOf(club), looks = sp.looks || [], R = Math.random; street(c0, c1, String(club.name || 'CRACK FC'));
    const pts = []; for (const s of [-1, 1]) for (let x = -18; x < 18; x += 1.5) if (R() < (s > 0 ? 0.16 : 0.5)) pts.push([x + R() * 0.5, 0.2, s * (4.4 + R() * 0.4), s > 0 ? Math.PI : 0]); const fansF = fans(pts, [c0, c1, '#e8dcc2']);
    const tr = new THREE.Group(); scene.add(tr); const pa = std('#3f7fa8', { roughness: 0.55 }), dk = std('#1b1d20'), gl = std('#27343f', { roughness: 0.2 }), ru = std('#8a5a3a'), add = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; tr.add(o); return o; };
    { const s = new THREE.Shape(); s.moveTo(0.55, 0.55); s.lineTo(0.55, 1.95); s.quadraticCurveTo(0.6, 2.05, 0.75, 2.05); s.lineTo(1.7, 2.05); s.lineTo(2.25, 1.3); s.lineTo(3.25, 1.18); s.quadraticCurveTo(3.4, 1.1, 3.4, 0.95); s.lineTo(3.4, 0.55); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 1.8, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }); g.translate(0, 0, -0.9); const m = new THREE.Mesh(g, pa); m.castShadow = true; tr.add(m); }
    for (const s of [-1, 1]) { add(0.95, 0.52, 0.03, gl, 1.25, 1.65, s * 0.96); add(3.1, 0.55, 0.08, pa, -1.05, 1.0, s * 0.92); add(0.7, 0.2, 0.03, ru, -1.9, 0.86, s * 0.97); add(0.06, 0.16, 0.3, std('#fff3c0', { emissive: '#ffd98a', emissiveIntensity: 0.6 }), 3.46, 0.92, s * 0.62); }
    { const w = add(0.04, 0.62, 1.55, gl, 1.99, 1.68, 0); w.rotation.z = 0.63; } add(3.1, 0.1, 1.85, dk, -1.05, 0.74, 0); add(0.08, 0.55, 1.85, pa, -2.6, 1.0, 0); add(0.1, 0.2, 1.95, dk, 3.48, 0.6, 0);
    const vin = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.46), cloth(('ARRIBA ' + (club.name || 'CRACK')).toUpperCase().slice(0, 20), c1, c0)); vin.position.set(-1.05, 1.02, 0.975); tr.add(vin);
    const wheels = []; for (const x of [2.45, -1.7]) for (const s of [-1, 1]) { const w = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 16), dk); m.rotation.x = Math.PI / 2; m.castShadow = true; w.add(m); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.28, 8), std('#9ba1a8')), h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.31, 6), dk); h.rotation.x = h2.rotation.x = Math.PI / 2; w.add(h, h2); for (let q = 0; q < 5; q++) { const o = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.3), dk); o.position.set(Math.cos(q * 1.257) * 0.155, Math.sin(q * 1.257) * 0.155, 0); w.add(o); } w.position.set(x, 0.42, s * 0.88); tr.add(w); wheels.push(w); }
    const figs = []; for (let i = 0; i < 5; i++) { const f = kitFig(club, lookFor(looks[i], (club.name || '') + i), [1, 4, 8, 6, 9][i], i === 0 ? '#f2c200' : false); figs.push(f); }
    const dog = dogModel(); scene.add(dog.root);
    return {
      update(dt, t) {
        const T = this.t, k = ease(T / 3.8), x = -30 + k * 30.5, v = T < 3.8 ? 30.5 * 3 * Math.pow(1 - T / 3.8, 2) / 3.8 : 0, y = Math.abs(Math.sin(x * 1.7)) * 0.05 * Math.min(1, v / 3);
        tr.position.set(x, y, 0.5); tr.rotation.z = Math.sin(x * 1.3) * 0.012 * Math.min(1, v / 3) - 0.02 * Math.sin(Math.min(1, T / 3.8) * Math.PI); wheels.forEach((w) => { w.rotation.z = -x / 0.42; });
        figs.forEach((f, i) => { f.rx = x - 2.25 + i * 0.6; f.rz = 0.5 + (i % 2 ? 0.42 : -0.3); f.rf = Math.PI / 2 - 0.3; move(f, [11, 14, 6, 0, 14][i], 80 + i, t, dt, { still: 1, off: i * 0.37 }); f.root.position.y = 0.8 + y; });
        const dx = x - 5.2 + Math.max(0, T - 3.4) * 1.6, dv = v + (T > 3.4 ? 1.6 : 0); dog.root.position.set(Math.min(dx, 0.6), 0.02, 3); dog.tick(t, dt, dx < 0.6 ? Math.min(7, dv) : 0, dx >= 0.6); fansF(t, 0.8);
        cam.position.set(x * 0.5 + 5.6, 2.5 - k * 0.5, 11.5 - k * 3.4); cam.lookAt(x * 0.85 - 0.3, 1.45, 0.4);
      },
    };
  },
  // SERIE A: el bus llega y la prensa espera con cámaras y micrófonos
  busprensa(sp) {
    const b = BUILD.bus(sp), reps = []; for (let i = 0; i < 6; i++) { const f = i % 3 === 1 ? woman(3 + i) : D.buildFigure({ jersey: ['#2b2f3a', '#3a4f6b', '#5b3b2b'][i % 3], jersey2: '#111111', shorts: '#1d1f26', socks: '#111111', pattern: 'liso', num: 0, crest: '', look: D.botLook(540 + i * 17) }); scene.add(f.root); f.rx = 0.4 + i * 1.05; f.rz = 2.75 + (i % 2) * 0.45; f.rf = -Math.PI / 2 - 0.25 + (i % 3) * 0.2; const o = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.22), std('#15171a')); o.position.set(0.3, 0.72, 0); if (i % 2 === 0) f.chest.add(o); reps.push(f); }
    const fl = flashes(9, { x0: 0, x1: 6, y0: 1.5, y1: 1.8, z0: 2.4, z1: 3 });
    return { update(dt, t) { b.update.call(this, dt, t); reps.forEach((f, i) => move(f, i % 2 ? 15 : 16, 30 + i, t, dt)); fl(dt, this.t > 2 ? 2.5 : 0.8); } };
  },
  // COPAS INTERNACIONALES Y MUNDIAL: los dos equipos formados, fuego, banderas gigantes y, arriba del todo, la copa en el centro
  ceremonia(sp) {
    const lvl = sp.lvl | 0, big = lvl >= 5; base(big ? '#0a1226' : '#1a2740', 150); sun(-6, 15, 13, 16, '#fff0d8', big ? 1.9 : 2); const teams = sp.teams || [{}, {}], [a0, a1] = colsOf(teams[0]), [b0, b1] = colsOf(teams[1]); pitch(100, 70, 0); const fondoF = fondo(lvl, a0, b0);
    const rows = []; teams.slice(0, 2).forEach((tm, ti) => { for (let i = 0; i < 5; i++) { const f = kitFig(tm, lookFor(tm.looks && tm.looks[i], (tm.name || '') + i), [1, 4, 8, 6, 9][i], i === 0 ? (ti ? '#19c47a' : '#f2c200') : false); f.tx = (ti ? 1 : -1) * (1.35 + i * 0.86); f.rf = Math.PI / 2; rows.push(f); } });
    const wave = [[-6.2, [a0, a1, a0]], [6.2, [b0, b1, b0]]].map(([x, cs]) => { const g = new THREE.PlaneGeometry(6.4, 3.4, 16, 6), m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: tex(128, 64, (c, w, h) => cs.forEach((q, i) => { c.fillStyle = q; c.fillRect(0, i * h / 3, w, h / 3 + 1); })) })); m.position.set(x, 2.6, -4.6); scene.add(m); const p0 = g.attributes.position.array.slice(); return (t) => { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) a[i + 2] = Math.sin(t * 3.2 + p0[i] * 1.1 + x) * 0.32 + Math.sin(t * 2 + p0[i + 1] * 2) * 0.1; g.attributes.position.needsUpdate = true; }; });
    const cir = new THREE.Mesh(new THREE.CircleGeometry(2.1, 40), new THREE.MeshLambertMaterial({ map: tex(512, 512, (c) => { c.fillStyle = '#0e1730'; c.fillRect(0, 0, 512, 512); c.strokeStyle = '#f5c542'; c.lineWidth = 16; c.beginPath(); c.arc(256, 256, 238, 0, 7); c.stroke(); c.fillStyle = '#f5c542'; c.textAlign = 'center'; const w = String(sp.title || 'COPA').toUpperCase().split(' '); let s = 84; c.font = `900 ${s}px Impact, Arial Black`; while (Math.max(...w.map((x) => c.measureText(x).width)) > 380) c.font = `900 ${--s}px Impact, Arial Black`; w.slice(0, 4).forEach((x, i) => c.fillText(x, 256, 256 + s * 0.35 + (i - (Math.min(4, w.length) - 1) / 2) * s * 1.05)); }) })); cir.rotation.x = -Math.PI / 2; cir.position.set(0, 0.02, 3.1); cir.receiveShadow = true; scene.add(cir);
    const fire = [], ft = glowTex('#ff7a1a'); for (const x of [-7.4, -4.4, 4.4, 7.4]) { box(0.4, 0.3, 0.4, std('#22262e'), x, 0.15, -2.4); for (let i = 0; i < 9; i++) fire.push({ s: sprite(ft, 1, x, -9, -2.4), x, a: i / 9 }); }
    let cup = null, fw = null; if (big) { box(0.62, 1, 0.62, std('#15181f'), 0, 0.5, 2.2); cup = cupModel(sp.design); cup.scale.setScalar(0.34); cup.position.set(0, 1.02, 2.2); scene.add(cup); fw = fireworks([a0, '#f5c542', '#ffffff', b0]); }
    return {
      update(dt, t) {
        const T = this.t; fondoF(t, dt, 0.9); wave.forEach((w) => w(t));
        rows.forEach((f, i) => { const k = Math.min(1, Math.max(0, T / 2.1 - (i % 5) * 0.03)), z = -4 + k * 4; f.rx = f.tx; f.rz = z; if (k < 1 && k > 0) D.animFig(f, fake(i, 0, 0, 1.9), t, dt); else move(f, T < 4.2 ? 12 : [11, 6, 12, 14, 6][i % 5], i, t, dt, { off: i * 0.2, still: 1 }); });
        const on = T > 1.9 && T < 3.2 || T > 4.2; fire.forEach((p) => { p.a = (p.a + dt * 1.9) % 1; p.s.visible = on; p.s.position.set(p.x + Math.sin(p.a * 9 + p.x) * 0.12, 0.3 + p.a * 3.1, -2.4); p.s.scale.setScalar(1.3 * (1 - p.a * 0.75)); p.s.material.opacity = 1 - p.a; });
        if (cup) cup.rotation.y = t * 0.8; if (fw) fw(dt, T > 2.2);
        if (T < 2.6) { const e = ease(T / 2.6); cam.position.set(-7 + e * 7, 5.5 - e * 3.2, 13 - e * 2.6); cam.lookAt(0, 1.5 + (1 - e) * 1.5, -1); } else { const e = Math.min(1, (T - 2.6) / 3.4); cam.position.set(-3.6 + e * 7.2, 1.75, 5.9); cam.lookAt(-2.6 + e * 5.2, 1.35, 0); }
      },
    };
  },
  // DESPUÉS DEL PARTIDO EN SEGUNDA: mesa de plástico, cola bien helada y los vecinos
  barrio(sp) {
    base('#e7c79a', 120); sky(); sun(-13, 8, 9, 13, '#ffd9a0', 2.3); const club = sp.kit || {}, [c0, c1] = colsOf(club), looks = sp.looks || []; pitch(90, 60, 0); const fondoF = fondo(0, c0, c1);
    const pl = std('#f2f2ee', { roughness: 0.5 }), cola = std('#e0a526', { roughness: 0.25 }), cap = std('#c1121f'); { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.05, 24), pl); t.position.set(0, 0.86, 0); t.castShadow = true; scene.add(t); for (const [x, z] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) box(0.05, 0.86, 0.05, pl, x, 0.43, z); }
    const bottle = (s = 1) => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.24, 10), cola), n = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.1, 10), cola), c = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 8), cap), l = new THREE.Mesh(new THREE.CylinderGeometry(0.0615, 0.0615, 0.08, 10), std('#ffffff')); n.position.y = 0.17; c.position.y = 0.23; g.add(a, n, c, l); g.scale.setScalar(s); return g; };
    for (const [x, z] of [[-0.25, 0.1], [0.2, -0.15], [0.05, 0.3]]) { const b = bottle(1.35); b.position.set(x, 1.05, z); scene.add(b); }
    const cups = [], figs = []; for (let i = 0; i < 5; i++) { const f = kitFig(club, lookFor(looks[i], (club.name || '') + i), [1, 4, 8, 6, 9][i], i === 0 ? '#f2c200' : false), a = Math.PI * (1.08 + i * 0.21); f.rx = Math.cos(a) * 1.55; f.rz = Math.sin(a) * 1.25 + 0.15; f.rf = Math.atan2(0.5 - f.rz, -f.rx); figs.push(f); const b = bottle(); b.position.set(0.04, -0.36, 0); b.rotation.z = -1.3; f.armR.fore.add(b); cups.push(b); }
    const vec = []; for (let i = 0; i < 4; i++) { const f = i === 1 || i === 2 ? woman(i) : D.buildFigure({ jersey: ['#7fa7b8', '#d9986a', '#8fae86', '#c9b3d0'][i], jersey2: '#efe6d2', shorts: '#3a3f47', socks: '#2a2d33', pattern: 'liso', num: 0, crest: '', look: D.botLook(700 + i * 31) }); scene.add(f.root); [f.rx, f.rz] = [[-3.1, 0.2], [3, 0.1], [-3.7, -0.9], [3.7, -1]][i]; f.rf = Math.atan2(-f.rz + 0.2, -f.rx); vec.push(f); }
    const dog = dogModel(); scene.add(dog.root); dog.root.position.set(1.75, 0, 1.75); dog.root.rotation.y = 2.4;
    return {
      update(dt, t) {
        const T = this.t; fondoF(t, dt, 0.5); figs.forEach((f, i) => { const up = T > 2 && T < 3.4 || (T + i * 0.7) % 3 > 1.9; move(f, sp.lost ? 12 : [12, 15, 12, 15, 12][i], i, t, dt); const s = f.dk = (f.dk || 0) + ((up ? 1 : 0) - (f.dk || 0)) * Math.min(1, dt * 7); f.armR.rotation.set(-0.1, 0, 0.55 + s * (T > 2 && T < 3.4 ? 1.35 : 0.75)); f.armR.fore.rotation.set(0, 0, T > 2 && T < 3.4 ? 0.9 - s * 0.5 : 1.0 + s * 1.05); });
        vec.forEach((f, i) => move(f, sp.lost ? 12 : [6, 15, 14, 6][i], 20 + i, t, dt)); dog.tick(t, dt, 0, true); const e = ease(T / 5); cam.position.set(-2.6 + e * 3, 2.3 - e * 0.5, 6.6 - e * 1.5); cam.lookAt(0, 1.05, -0.1);
      },
    };
  },
  // SERIE B: los niños del barrio piden autógrafos
  autografos(sp) {
    base('#a9cbe4', 120); sky(); sun(-7, 13, 12, 13); const club = sp.kit || {}, [c0, c1] = colsOf(club), looks = sp.looks || []; pitch(90, 60, 0); const fondoF = fondo(1, c0, c1), figs = [], kids = [];
    for (let i = 0; i < 3; i++) { const j = [4, 2, 3][i], f = kitFig(club, lookFor(looks[j], (club.name || '') + j), [9, 8, 6][i], false); f.rx = (i - 1) * 2.5; f.rz = -0.2; f.rf = Math.PI / 2; figs.push(f); const p = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16, 0.02), std('#1a4fd6')); p.position.set(0.04, -0.4, 0); f.armR.fore.add(p); }
    const paper = std('#ffffff'); for (let i = 0; i < 7; i++) { const f = kid(i, { jersey: i % 3 ? c0 : c1, jersey2: i % 3 ? c1 : c0, shorts: '#3a4a63', socks: '#ffffff', pattern: 'liso', num: 9, crest: '' }); const g = i % 3; f.tx = (g - 1) * 2.5 + (i < 6 ? (Math.floor(i / 3) ? 0.62 : -0.5) : 0.05); f.tz = 0.72 + (i % 2) * 0.22 + (i === 6 ? 0.45 : 0); f.d = i * 0.22; f.who = g; const s = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.3, 0.22), paper); s.position.set(0.06, -0.42, 0); f.armR.fore.add(s); kids.push(f); }
    return {
      update(dt, t) {
        const T = this.t; fondoF(t, dt, 0.6);
        kids.forEach((f, i) => { const q = Math.max(0, Math.min(1, (T - f.d) / 1.5)), z = 5.5 + (f.tz - 5.5) * q; f.rx = f.tx; f.rz = z; const p = figs[f.who]; f.rf = Math.atan2(p.rz - z, p.rx - f.rx); if (q < 1) D.animFig(f, fake(60 + i, 0, 0, -3), t, dt); else { move(f, i % 3 === 1 ? 0 : 12, 60 + i, t, dt, { still: 1, off: i * 0.3 }); if (i % 3 !== 1) { f.armR.rotation.set(0, 0, 1.75 + Math.sin(T * 6 + i) * 0.12); f.armR.fore.rotation.set(0, 0, 0.35); } } });
        figs.forEach((f, i) => { const sg2 = T > 1.9 + i * 0.3; f.rf = Math.PI / 2 + Math.sin(T * 0.8 + i) * 0.15; move(f, sg2 ? 12 : 11, i, t, dt); if (sg2) { f.armL.rotation.set(0.15, 0, 0.7); f.armL.fore.rotation.set(0, 0, 0.7); f.armR.rotation.set(-0.3, 0, 0.75); f.armR.fore.rotation.set(Math.sin(T * 14) * 0.12, 0, 0.75 + Math.sin(T * 17 + i) * 0.12); f.head.rotation.z = -0.35; f.tilt.rotation.z = -0.12; } });
        const e = ease(T / 5); cam.position.set(4.2 - e * 2.6, 2.4 - e * 0.5, 6.4 - e * 1.7); cam.lookAt(0, 0.95, 0);
      },
    };
  },
  // COPAS Y MUNDIAL: premio al mejor jugador frente al panel de patrocinadores
  mvp(sp) {
    const lvl = sp.lvl | 0, big = lvl >= 5; base(big ? '#0a1226' : '#1a2740', 150); sun(4, 10, 10, 12, '#fff0d8', 2); const club = sp.kit || {}, [c0, c1] = colsOf(club); pitch(100, 70, 0); const fondoF = fondo(lvl, c0, c1);
    const wall = tex(1024, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#101a36'); g.addColorStop(1, '#0a1020'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.textAlign = 'center'; const L2 = ['CRACK FC', 'CHULPI COLA', 'ENCEBOLLADO TV', 'CANGUIL TV']; c.font = '900 26px Arial'; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { c.fillStyle = 'rgba(255,255,255,.2)'; c.fillText(L2[(x + y * 2) % 4], (x + 0.5 + (y % 2) * 0.5) * w / 5 - 50, 150 + y * 78); } c.fillStyle = '#f5c542'; c.fillRect(0, 0, w, 96); c.fillStyle = '#10131a'; c.font = '900 62px Impact, Arial Black'; c.fillText('JUGADOR DEL PARTIDO', w / 2, 70); });
    const bw = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.7), new THREE.MeshLambertMaterial({ map: wall })); bw.position.set(0, 1.5, -1.25); scene.add(bw); box(5.6, 2.9, 0.1, std('#20242b'), 0, 1.5, -1.33); box(3, 0.22, 1.7, std('#15181f'), 0, 0.11, 0.1); box(3.02, 0.04, 1.72, std('#f5c542'), 0, 0.22, 0.1);
    const w = kitFig(club, lookFor((sp.looks || [])[0], sp.name), sp.num || 10, false), suit = D.buildFigure({ jersey: '#1b2233', jersey2: '#f5f5f5', shorts: '#1b2233', socks: '#111111', pattern: 'liso', num: 0, crest: '', look: D.botLook(321) }); scene.add(suit.root); const cup = cupModel(1); cup.scale.setScalar(0.2); scene.add(cup);
    const fl = flashes(16, { x0: -11, x1: 11, y0: 2, y1: 6, z0: -13, z1: -9.5 }), conf = confetti(big ? 420 : 220, ['#f5c542', '#ffffff', c0], [-4, 4], 5, [-1, 3], 0.07), fw = big ? fireworks(['#f5c542', '#ffffff', c0, c1]) : null;
    return {
      update(dt, t) {
        const T = this.t, k = Math.min(1, T / 1.5), got = T > 2.3; fondoF(t, dt, 0.9); fl(dt, got ? 3 : 1); if (got) conf(dt); if (fw) fw(dt, got);
        w.rx = 3.6 - k * 3.45; w.rz = 0.15; w.rf = k < 1 ? Math.PI : Math.PI / 2; if (k < 1) D.animFig(w, fake(3, 0, -2.3, 0), t, dt); else move(w, got ? 10 : 12, 3, t, dt, { still: 1 }); w.root.position.y = 0.24 * Math.min(1, Math.max(0, (k - 0.55) * 6));
        suit.rx = -0.95; suit.rz = 0.1; suit.rf = got ? Math.PI / 2 - 0.3 : 0.1; move(suit, got ? 6 : 10, 9, t, dt, { still: 1 }); suit.root.position.y = 0.24; inHands(got ? w : suit, cup, -0.04); cup.rotation.y = Math.sin(t * 1.3) * 0.5;
        const e = ease(T / 4.5); cam.position.set(2.4 - e * 2.2, 1.9 - e * 0.15, 6 - e * 1.7); cam.lookAt(0, 1.3, 0);
      },
    };
  },
  // SERIE A: entrevista de pie apenas acaba el partido
  mixta(sp) { return BUILD.interview(sp); },

  // ===== DESFILE DE CAMPEONES: bus descubierto con la copa entre la hinchada =====
  parade(sp) {
    const b = BUILD.bus({ ...sp, open: true }), club = sp.kit || {}, looks = sp.looks || [], [c0] = colsOf(club), figs = [];
    for (let i = 0; i < 5; i++) { const f = kitFig(club, lookFor(looks[i], (club.name || '') + i), [1, 4, 8, 6, 9][i], false); f.mv = [6, 1, 10, 14, 11][i]; figs.push(f); }
    const cup = cupModel(sp.design); cup.scale.setScalar(0.36); scene.add(cup); const conf = confetti(500, ['#f5c542', '#ffffff', c0], [-22, 14], 11, [-6, 7], 0.11);
    return {
      update(dt, t) {
        b.update.call(this, dt, t); const bx = b.bus.position.x;
        figs.forEach((f, i) => { f.rx = bx - 3.4 + i * 1.65; f.rz = 0.75; f.rf = Math.PI / 2; move(f, f.mv, 70 + i, t, dt, { still: 1, off: i * 0.4 }); f.root.position.y = 2.38 + b.bus.userData.box.position.y; });
        inHands(figs[2], cup, -0.08); cup.rotation.y = Math.sin(t * 1.4) * 0.6;
        conf(dt);
      },
    };
  },
};
