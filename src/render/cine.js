// CINEMÁTICAS 3D con los muñecos del juego, cada una en su propia escena:
// entrevista (sala de prensa), noche de gala (alfombra roja), llegada del bus y salida del túnel en finales.
// Nada de esto toca el partido: si algo falla, la cinemática se apaga y el juego sigue.
import * as THREE from '../../vendor/three.module.js';
import { cupModel as cup0 } from './cups.js';
import { makeCrowd, grassMat, outerMat, cloth, applyLook } from './look.js';
import { house, tree } from './stadium.js';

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

const BUILD = {
  // ===== SALA DE PRENSA: el jugador elegido frente a los micrófonos =====
  interview(sp) {
    base('#0d1424'); sun(3, 7, 7, 7, '#fff3df', 1.7);
    const club = sp.kit || {}, c0 = (club.colors && club.colors[0]) || '#e11d48', c1 = (club.colors && club.colors[1]) || '#ffffff';
    const logos = [String(club.short || club.name || 'CRACK').slice(0, 8).toUpperCase(), 'CRACK FC', 'CHULPI COLA', 'ENCEBOLLADO TV', 'BANCO DEL BARRIO'];
    const wall = tex(1024, 512, (c, w, h) => { c.fillStyle = '#f4f4f4'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; let k = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) { const s = logos[(k++ + y) % logos.length]; c.fillStyle = s === logos[0] ? c0 : ['#0b3d91', '#d32f2f', '#f59e0b', '#16a34a'][(x + y) % 4]; c.font = `900 ${Math.min(30, 270 / s.length)}px Arial`; c.fillText(s, (x + 0.5 + (y % 2) * 0.5) * w / 5 - 50, (y + 0.5) * h / 4); } });
    const bw = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshStandardMaterial({ map: wall, roughness: 0.9 })); bw.position.set(0, 2.25, -1.4); scene.add(bw);
    box(30, 0.1, 30, std('#1c2333'), 0, -0.05, 0);
    box(2.6, 0.06, 0.9, std('#20262f'), 0, 0.78, 0.75); box(2.6, 0.78, 0.06, std(c0), 0, 0.39, 1.18); // mesa con faldón del club
    const mcols = ['#e11d48', '#2563eb', '#16a34a', '#f59e0b', '#111111'];
    mcols.forEach((col, i) => { const x = -0.6 + i * 0.3; box(0.03, 0.4, 0.03, std('#222'), x, 1.0, 0.5); const h = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), std('#333')); h.position.set(x, 1.24, 0.46); scene.add(h); box(0.13, 0.09, 0.13, std(col), x, 1.12, 0.49); });
    const pl = kitFig(club, lookFor(sp.look, sp.name), sp.num, false); pl.rx = 0; pl.rz = 0.05; pl.rf = Math.PI / 2;
    const reps = [];
    for (let i = 0; i < 6; i++) { const f = D.buildFigure({ jersey: ['#2b2f3a', '#3a3f4b', '#4a3b2b'][i % 3], jersey2: '#111', shorts: '#1d1f26', socks: '#111', pattern: 'liso', num: 0, crest: '', look: D.botLook(500 + i * 13) }); scene.add(f.root); const sd = i % 2 ? 1 : -1; f.rx = sd * (1.7 + Math.floor(i / 2) * 0.55); f.rz = 1.7 + Math.floor(i / 2) * 0.45; f.rf = Math.atan2(-f.rz, -f.rx); reps.push(f); }
    const fl = flashes(10, { x0: -2.6, x1: 2.6, y0: 1.6, y1: 2.3, z0: 2.2, z1: 3.2 });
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
