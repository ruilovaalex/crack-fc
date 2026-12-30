// Estadios: cada escalón de la carrera tiene su cancha, y el equipo local la pinta con sus colores.
// La zona de juego (medidas, bordes, arcos) es SIEMPRE la misma: solo cambia lo visual.
import * as THREE from '../../vendor/three.module.js';
import { L, WD } from '../sim/const.js';
import { makeBoards, addLife } from './stadium-life.js';
import { TONOS, esNocturna } from '../career/sede.js';
import { HORAS, LUCES, tifo, entorno, mosaico } from './sede3d.js';
import { techar, estatua, pantalla, centro, despeja } from './obra.js';
import { applyLook, grassMat, outerMat, leafCrown, frond, facade, cloth, seatTex, bystander, makeCrowd, mute } from './look.js';

export const VENUES = {
  tierra:    { name: 'Cancha de tierra del barrio', label: 'Tierra' },
  barrio:    { name: 'Sintética del barrio', label: 'Sintética' },
  provincia: { name: 'Estadio de provincia', label: 'Provincia' },
  grande:    { name: 'Estadio grande', label: 'Grande (noche)' },
  altura:    { name: 'Estadio en la altura', label: 'Altura' },
  mundial:   { name: 'Estadio moderno', label: 'Moderno' },
  playa:     { name: 'Cancha de playa', label: 'Playa' },
  calle:     { name: 'Cancha de cemento', label: 'Calle' },
};
export const VENUE_KEYS = Object.keys(VENUES);

const mkTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...o });
const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
function shade(hex, f) { const c = new THREE.Color(hex); c.multiplyScalar(f); return '#' + c.getHexString(); }

// ---------- superficie ----------
function pitchTexture(sf, stripe, cen = null) {
  const PW = 2 * (L + 5), PH = 2 * (WD + 4), PX = 28;
  return mkTex(PW * PX / 2, PH * PX / 2, (c, w, h) => {
    const sx = w / PW, sz = h / PH, X = (x) => (x + PW / 2) * sx, Z = (z) => (z + PH / 2) * sz;
    c.fillStyle = sf.a; c.fillRect(0, 0, w, h);
    c.fillStyle = sf.b;
    if (stripe === 'franjas') for (let i = 0; i < PW / 4; i++) { if (i % 2) c.fillRect(i * 4 * sx, 0, 4 * sx + 1, h); }
    else if (stripe === 'finas') for (let i = 0; i < PW / 2; i++) { if (i % 2) c.fillRect(i * 2 * sx, 0, 2 * sx + 1, h); }
    else if (stripe === 'cuadros') for (let i = 0; i < PW / 4; i++) for (let j = 0; j < PH / 4; j++) { if ((i + j) % 2) c.fillRect(i * 4 * sx, j * 4 * sz, 4 * sx + 1, 4 * sz + 1); }
    else if (stripe === 'circulos') for (let r = 40; r > 0; r -= 4) { c.beginPath(); c.arc(X(0), Z(0), r * sx, 0, 7); c.fillStyle = (r / 4) % 2 ? sf.a : sf.b; c.fill(); }
    // textura (grano / piedritas / arena)
    c.globalAlpha = sf.noise ?? 0.07;
    const gr = rnd(99); for (let i = 0; i < (sf.grains ?? 9000); i++) { c.fillStyle = i % 2 ? '#000' : '#fff'; const s = sf.grainSize ?? 2; c.fillRect(gr() * w, gr() * h, s, s); }
    if (sf.patches) { const pr = rnd(7); for (let i = 0; i < 40; i++) { c.fillStyle = sf.patches; c.beginPath(); c.ellipse(pr() * w, pr() * h, 20 + pr() * 50, 10 + pr() * 30, pr() * 3, 0, 7); c.fill(); } }
    c.globalAlpha = 1;
    if (sf.blades) { const br = rnd(31); for (let i = 0; i < 5000; i++) { c.fillStyle = i % 3 ? 'rgba(255,255,230,.07)' : 'rgba(0,30,0,.09)'; c.fillRect(br() * w, br() * h, 1, 3 + br() * 3); } } // hojitas de pasto
    if (sf.wear) { // pasto gastado: frente a los arcos, punto penal y círculo central
      const spot = (x, z, rx, rz, a) => { const g = c.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), Math.max(rx, rz) * sx); g.addColorStop(0, sf.wear + a + ')'); g.addColorStop(1, sf.wear + '0)'); c.save(); c.translate(X(x), Z(z)); c.scale(1, rz / rx); c.translate(-X(x), -Z(z)); c.fillStyle = g; c.beginPath(); c.arc(X(x), Z(z), rx * sx, 0, 7); c.fill(); c.restore(); };
      for (const s of [-1, 1]) { spot(s * (L - 1.2), 0, 2.6, 3.6, 0.45); spot(s * (L - 4.5), 0, 1.3, 1.3, 0.32); spot(s * (L - 3), 0, 4.5, 5.5, 0.14); }
      spot(0, 0, 2.2, 2.2, 0.3); spot(0, 0, 7, 9, 0.08);
    }
    if (cen) cen(c, X(0), Z(0), 4.9 * sx);
    c.globalAlpha = sf.lineA ?? 1;
    c.strokeStyle = sf.line || '#fff'; c.lineWidth = Math.max(2, 0.14 * sx); c.fillStyle = sf.line || '#fff';
    c.strokeRect(X(-L), Z(-WD), 2 * L * sx, 2 * WD * sz);
    c.beginPath(); c.moveTo(X(0), Z(-WD)); c.lineTo(X(0), Z(WD)); c.stroke();
    c.beginPath(); c.arc(X(0), Z(0), 5 * sx, 0, 7); c.stroke(); c.beginPath(); c.arc(X(0), Z(0), 0.3 * sx, 0, 7); c.fill();
    [-1, 1].forEach((s) => {
      c.strokeRect(s < 0 ? X(-L) : X(L - 6.5), Z(-8), 6.5 * sx, 16 * sz); c.strokeRect(s < 0 ? X(-L) : X(L - 2.5), Z(-4.4), 2.5 * sx, 8.8 * sz);
      c.beginPath(); c.arc(X(s * (L - 4.5)), Z(0), 0.25 * sx, 0, 7); c.fill();
    });
    c.globalAlpha = 1;
  });
}
const SURF = {
  cesped:    { a: '#5c8f45', b: '#4c7f3a', wear: 'rgba(146,150,96,', blades: 1 },
  cespedOsc: { a: '#527f40', b: '#446f36', wear: 'rgba(120,126,80,', blades: 1 },
  sintetico: { a: '#4f9a52', b: '#438a47', noise: 0.04 },
  tierra:    { a: '#9d7350', b: '#9d7350', noise: 0.07, grains: 9000, grainSize: 1, patches: '#8a6444', line: '#f4ead2', lineA: 0.75 },
  arena:     { a: '#d8c08a', b: '#d8c08a', noise: 0.07, grains: 9000, grainSize: 1, patches: '#d6bc7c', line: '#2f5fc0', lineA: 0.9 },
  cemento:   { a: '#8e9399', b: '#8e9399', noise: 0.1, grains: 15000, patches: '#7d8187', line: '#e0bd3c', lineA: 0.95 },
};

// ---------- piezas ----------
function adBoardTex(texts, bg, cols) {
  const t = mkTex(2048, 64, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.font = '900 38px Arial Black'; c.textBaseline = 'middle'; for (let i = 0; i < 10; i++) { c.fillStyle = cols[i % cols.length]; c.fillText(texts[i % texts.length], 20 + i * 205, 34); } });
  t.wrapS = THREE.RepeatWrapping; return t;
}
function boards(g, tex, frameCol) {
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: '#223', emissiveMap: tex, emissiveIntensity: 0.5 });
  [[0, -(WD + 0.7), 0], [0, WD + 0.7, Math.PI]].forEach(([x, z, ry]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2 * L + 6, 0.9, 0.3), mat); m.position.set(x, 0.45, z); m.rotation.y = ry; g.add(m); });
  const fm = std(frameCol);
  [-1, 1].forEach((s) => [-1, 1].forEach((zs) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, WD - 3.4), fm); m.position.set(s * (L + 0.6), 0.45, zs * (3.4 + (WD - 3.4) / 2)); g.add(m); }));
}
const mergeG = (l) => { let n = 0; const q = l.map((x) => (x.index ? x.toNonIndexed() : x)); for (const x of q) n += x.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let i = 0; for (const x of q) { P.set(x.attributes.position.array, i * 3); N.set(x.attributes.normal.array, i * 3); U.set(x.attributes.uv.array, i * 2); i += x.attributes.position.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); return g; };
// esquina curva que une dos tribunas
function corner(g, crowd, sx, sz, { cx0, cz0, r0 = 0.6, rows = 10, rise = 0.62, depth = 1.05, h0 = 0.4, base, seat, fill = 0.9 }) {
  const pr = [new THREE.Vector2(r0, 0)]; for (let i = 0; i < rows; i++) { const y = h0 + i * rise + 0.15; pr.push(new THREE.Vector2(r0 + i * depth, y), new THREE.Vector2(r0 + (i + 1) * depth, y)); } const R1 = r0 + rows * depth, top = h0 + rows * rise; pr.push(new THREE.Vector2(R1, top + 1.2), new THREE.Vector2(R1 + 0.5, top + 1.2), new THREE.Vector2(R1 + 0.5, 0));
  const ph = sx > 0 ? (sz > 0 ? 0 : Math.PI / 2) : (sz > 0 ? -Math.PI / 2 : Math.PI), m = new THREE.Mesh(new THREE.LatheGeometry(pr, 10, ph, Math.PI / 2), std(base, { side: THREE.DoubleSide })); m.position.set(sx * cx0, 0, sz * cz0); g.add(m);
  for (let i = 0; i < rows; i++) { const r = r0 + (i + 0.5) * depth, n = Math.floor(r * 1.57 / 0.64); for (let k = 0; k < n; k++) { if (crowd.rng() > fill) continue; const a = ph + (k + 0.5) / n * Math.PI / 2, x = Math.sin(a), z = Math.cos(a); crowd.add([sx * cx0 + x * r, h0 + i * rise + 0.57, sz * cz0 + z * r, Math.atan2(-x, -z)]); } }
}
// cercha y fila de reflectores bajo el borde del techo
function roofLights(g, sgn, z, y, len, luz) { const st = std('#c3c8cf', { metalness: 0.3 }), l = []; for (let x = -len / 2; x <= len / 2; x += 5) { const q = new THREE.BoxGeometry(0.16, 0.9, 13); q.translate(x, y + 0.55, sgn * (z + 6.5)); l.push(q); } g.add(new THREE.Mesh(mergeG(l), st)); const L2 = []; for (let x = -len / 2 + 2; x < len / 2; x += 3.1) { const q = new THREE.BoxGeometry(1.1, 0.42, 0.3); q.translate(x, y - 0.5, sgn * z); L2.push(q); } g.add(new THREE.Mesh(mergeG(L2), new THREE.MeshBasicMaterial({ color: luz ? new THREE.Color(luz).multiplyScalar(2.4) : new THREE.Color(2.6, 2.6, 2.4) }))); for (let x = -len / 2 + 8; x < len / 2; x += 15.5) glow(g, x, y - 0.5, sgn * (z - 0.3), 5, luz || '#f4f8ff'); }
// grada escalonada. side: 'n' (z-), 's' (z+), 'w' (x-), 'e' (x+)
function stand(g, crowd, o) {
  const { side, d0 = 3.2, rows = 8, len = 2 * L + 10, rise = 0.62, depth = 1.05, h0 = 0.4, seat = '#2a3445', base = '#3b4250', fill = 0.9, roof = null, gap = 0 } = o;
  const sgn = side === 'n' || side === 'w' ? -1 : 1, alongX = side === 'n' || side === 's';
  const edge = alongX ? WD : L;
  const put = (m, along, out, y) => { if (alongX) m.position.set(along, y, sgn * (edge + out)); else m.position.set(sgn * (edge + out), y, along); g.add(m); };
  const seatM = new THREE.MeshLambertMaterial({ map: seatTex(), color: mute(seat) }), baseM = std(base), stepM = std(shade('#a9a7a0', 0.95)), railM = std('#8b9097', { metalness: 0.3 });
  const conc = [], seats = [], steps = [], nA = Math.max(1, Math.round(len / 10)), aisles = []; for (let i = 0; i <= nA; i++) aisles.push(-len / 2 + i * len / nA);
  const bx = (list, wAlong, h, wOut, along, out, y, ur) => { const q = alongX ? new THREE.BoxGeometry(wAlong, h, wOut) : new THREE.BoxGeometry(wOut, h, wAlong); if (ur) { const u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * ur); } q.translate(alongX ? along : sgn * (edge + out), y, alongX ? sgn * (edge + out) : along); list.push(q); };
  for (let r = 0; r < rows; r++) {
    const y = h0 + r * rise, out = d0 + r * depth + depth / 2;
    bx(conc, len, rise + 0.3, depth, 0, out, y + 0.15 - (rise + 0.3) / 2);
    for (let i = 0; i < nA; i++) { const w = len / nA - 1.2; bx(seats, w, 0.4, 0.07, (aisles[i] + aisles[i + 1]) / 2, out + depth * 0.36, y + 0.4, Math.round(w / 0.55)); }
    for (const a of aisles) { const e = Math.abs(a) > len / 2 - 0.1; bx(steps, e ? 0.6 : 1.1, 0.06, depth, e ? a - Math.sign(a) * 0.3 : a, out, y + 0.18); bx(steps, e ? 0.6 : 1.1, rise * 0.5, depth * 0.5, e ? a - Math.sign(a) * 0.3 : a, out + depth * 0.25, y + 0.15 + rise * 0.25); }
    const n = Math.floor(len / 0.62);
    for (let i = 0; i < n; i++) {
      if (crowd.rng() > fill) continue;
      const a = -len / 2 + (i + 0.5) * len / n + (crowd.rng() - 0.5) * 0.15;
      if (gap && Math.abs(a) < gap) continue; if (aisles.some((q) => Math.abs(q - a) < 0.72)) continue;
      crowd.add(alongX ? [a, y + 0.57, sgn * (edge + out)] : [sgn * (edge + out), y + 0.57, a]);
    }
  }
  for (const [l, m] of [[conc, baseM], [seats, seatM], [steps, stepM]]) g.add(new THREE.Mesh(mergeG(l), m));
  { const w = [], rl = []; if (h0 > 6) bx(w, len, 1.7, 0.35, 0, d0 - 0.1, h0 + 0.1); else bx(w, len, h0 + 0.95, 0.18, 0, d0 - 0.05, (h0 + 0.95) / 2); g.add(new THREE.Mesh(mergeG(w), baseM)); const wy = h0 > 6 ? h0 + 0.95 : h0 + 0.95; bx(rl, len, 0.05, 0.05, 0, d0, wy + 0.32); for (let a = -len / 2; a <= len / 2; a += 2) bx(rl, 0.05, 0.34, 0.05, a, d0, wy + 0.16); g.add(new THREE.Mesh(mergeG(rl), railM));
    if (o.trapos) { let a = -len / 2 + 3; let i = 0; while (a < len / 2 - 3) { const tw = 4 + crowd.rng() * 3.5, tx = o.trapos[(i++ + (o.tk || 0)) % o.trapos.length]; const pl = new THREE.Mesh(new THREE.PlaneGeometry(tw, 0.95, 6, 1), cloth(...tx)); put(pl, a + tw / 2, d0 - (h0 > 6 ? 0.32 : 0.17), h0 > 6 ? h0 + 0.2 : h0 + 0.42); pl.rotation.y = alongX ? (sgn < 0 ? 0 : Math.PI) : (sgn < 0 ? Math.PI / 2 : -Math.PI / 2); a += tw + 0.4 + crowd.rng() * 3; } } }
  // estructura de atrás
  const back = d0 + rows * depth, topY = h0 + rows * rise;
  const bg = alongX ? new THREE.BoxGeometry(len, topY + 1.2, 0.6) : new THREE.BoxGeometry(0.6, topY + 1.2, len);
  put(new THREE.Mesh(bg, baseM), 0, back + 0.3, (topY + 1.2) / 2);
  if (roof && o.forma) techar(g, { alongX, sgn, edge, len, d0, fondo: rows * depth, base: topY + 3.2, suelo: h0 > 6 ? topY : 0 }, o.forma, roof, o.techo2, o.luz, o.luces);
  else if (roof) {
    const rg = alongX ? new THREE.BoxGeometry(len + 1, 0.35, rows * depth + 2) : new THREE.BoxGeometry(rows * depth + 2, 0.35, len + 1);
    const rm = new THREE.Mesh(rg, std(roof, { side: THREE.DoubleSide })); rm.castShadow = false; put(rm, 0, d0 + rows * depth / 2, topY + 3.2);
    const colM = std('#666'); for (const a of [-len / 2 + 1, -len / 6, len / 6, len / 2 - 1]) put(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, topY + 3.2, 6), colM), a, back, (topY + 3.2) / 2);
  }
  return { back, topY };
}
let glowTex = null; const gV = new THREE.Vector3();
function glow(g, x, y, z, s, col = '#fff6d8') {
  if (!glowTex) glowTex = mkTex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  sp.scale.set(s, s, 1); sp.position.set(x, y, z); sp.userData.glow = true; sp.userData.base = s; g.add(sp);
  sp.onBeforeRender = (r, sc, cam) => { const d = cam.position.distanceTo(sp.getWorldPosition(gV)), k = Math.min(1, Math.max(0.12, (d - 6) / 34)); if (Math.abs(k - sp.userData.k) > 0.01) { sp.userData.k = k; sp.scale.set(s * k, s * k, 1); } }; sp.userData.k = 1; // de cerca no debe tapar la cancha
  return sp;
}
function lightTower(g, x, z, h, emissive = '#fffbe0') {
  const steel = std('#5b616b', { metalness: 0.3 });
  for (const [ox, oz] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, h, 5), steel); leg.position.set(x + ox * (1 - 0), h / 2, z + oz); g.add(leg); }
  for (let y = 3; y < h; y += 3.2) { const r = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 1.0), steel); r.position.set(x, y, z); g.add(r); }
  const head = new THREE.Group(); head.position.set(x, h + 0.8, z); g.add(head); head.lookAt(0, 0, 0);
  head.add(new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.6, 0.35), steel));
  const lampM = new THREE.MeshBasicMaterial({ color: emissive });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.62, 0.12), lampM); l.position.set(-1.9 + i * 1.27, -0.82 + j * 0.82, 0.22); head.add(l); }
  glow(g, x * 0.985, h + 0.8, z * 0.985, 14, emissive);
}
function lamp(g, x, z, h, luz) {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, h, 6), std('#4a4a4a')); p.position.set(x, h / 2, z); g.add(p);
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 0.6), new THREE.MeshBasicMaterial({ color: luz || '#fff6cc' })); b.position.set(x * 0.98, h, z * 0.98); g.add(b);
  glow(g, x * 0.97, h - 0.1, z * 0.97, 6, luz || undefined);
}
// bancas de suplentes con techo de acrílico, suplentes y DT
function dugout(g, x, side, kit, kit2) {
  const z = side * (WD + 2.0), grp = new THREE.Group(); grp.position.set(x, 0, z); g.add(grp);
  const shellM = new THREE.MeshStandardMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 5.2, 12, 1, true, 0, Math.PI), shellM); roof.rotation.z = Math.PI / 2; roof.rotation.y = side > 0 ? 0 : Math.PI; roof.position.y = 0.6; grp.add(roof);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.12, 0.55), std('#2b2f36')); bench.position.set(0, 0.5, side * 0.25); grp.add(bench);
  const kitM = std(kit), skin = std('#c68642'), dark = std(kit2 || '#222');
  for (let i = 0; i < 5; i++) { // suplentes sentados con chaleco
    const px = -1.9 + i * 0.95;
    const su = bystander(kit, kit2 || '#222', ['#c68642', '#8d5524', '#e0ac69'][i % 3], true); su.position.set(px, 0.02, side * 0.3); su.rotation.y = side > 0 ? Math.PI : 0; grp.add(su);
  }
}
// cámara de TV en trípode o plataforma
function tvCam(g, x, z, ry, h = 0) {
  const grp = new THREE.Group(); grp.position.set(x, h, z); grp.rotation.y = ry; g.add(grp);
  const legM = std('#30343b');
  if (h > 0) { const plat = new THREE.Mesh(new THREE.BoxGeometry(2, 0.2, 2), std('#3a3f47')); plat.position.y = -0.1; grp.add(plat); const col = new THREE.Mesh(new THREE.BoxGeometry(0.3, h, 0.3), legM); col.position.y = -h / 2; grp.add(col); }
  for (let i = 0; i < 3; i++) { const a = i * 2.09; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 4), legM); l.position.set(Math.cos(a) * 0.25, 0.65, Math.sin(a) * 0.25); l.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); grp.add(l); }
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.35), std('#1b1e23')); body.position.set(0, 1.45, 0); grp.add(body);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.45, 10), std('#0b0c0e', { metalness: 0.6, roughness: 0.3 })); lens.rotation.z = Math.PI / 2; lens.position.set(0.55, 1.45, 0); grp.add(lens);
  const tally = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: '#ff2d2d' })); tally.position.set(0.2, 1.7, 0); grp.add(tally);
  const op = bystander('#374151', '#22262d'); op.position.set(-0.62, 0, 0); op.rotation.y = Math.PI / 2; grp.add(op);
}
// postes de luz del barrio con cables
function powerLine(g, z, x0, x1, step = 10) {
  const woodM = std('#6d5a45'), wireM = new THREE.MeshBasicMaterial({ color: '#111' });
  let prev = null;
  for (let x = x0; x <= x1 + 0.01; x += step) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 8, 6), woodM); p.position.set(x, 4, z); g.add(p);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.6), woodM); arm.position.set(x, 7.6, z); g.add(arm);
    if (prev !== null) for (const oz of [-0.7, 0, 0.7]) { const len = x - prev; const w = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, len, 3), wireM); w.rotation.z = Math.PI / 2; w.position.set(prev + len / 2, 7.55 - 0.25, z + oz); g.add(w); }
    if (Math.abs(x) % 20 < 1) { const lb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.3), new THREE.MeshBasicMaterial({ color: '#ffe9a8' })); lb.position.set(x, 7.0, z - Math.sign(z) * 0.5); g.add(lb); glow(g, x, 6.9, z - Math.sign(z) * 0.6, 4, '#ffd98a'); }
    prev = x;
  }
}
export function house(g, x, z, w, d, h, col, roofCol, rot = 0) {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = rot;
  const fa = facade(col, Math.abs(Math.round(x * 3 + z)), h), sd = std(col), b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [sd, sd, sd, sd, fa, sd]); b.position.y = h / 2; b.castShadow = true; grp.add(b);
  const r = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.15, d + 0.6), std(roofCol)); r.position.y = h + 0.08; r.rotation.z = 0.06; grp.add(r);
  g.add(grp); return grp;
}
export function tree(g, x, z, s = 1, col = '#2f7d32') {
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * s, 0.22 * s, 1.6 * s, 5), std('#6b4a2b')); t.position.set(x, 0.8 * s, z); g.add(t);
  g.add(leafCrown(x, 2.5 * s, z, 1.45 * s, col));
}
function palm(g, x, z, s = 1) {
  const pg = new THREE.Group(); pg.position.set(x, 0, z); g.add(pg); (g.userData.sway = g.userData.sway || []).push(pg);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.22 * s, 5 * s, 5), std('#8a6a43')); t.position.set(0, 2.5 * s, 0); t.rotation.z = 0.12; pg.add(t);
  for (let i = 0; i < 9; i++) { const l = frond(s); l.position.set(-0.3 * s, 4.95 * s, 0); l.rotation.set(0, i * Math.PI * 2 / 9, (i % 3) * 0.16 - 0.1); pg.add(l); }
}
function mountains(g, rng, snow) {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + rng() * 0.2, R = 120 + rng() * 40, h = 28 + rng() * 34;
    const m = new THREE.Mesh(new THREE.ConeGeometry(18 + rng() * 14, h, 11), std(i % 2 ? '#5d7a52' : '#6d6a5e')); m.position.set(Math.cos(a) * R, h / 2 - 2, Math.sin(a) * R); g.add(m);
    if (snow && h > 42) { const c = new THREE.Mesh(new THREE.ConeGeometry(6.5, h * 0.22, 6), std('#f4f7fb')); c.position.set(m.position.x, h - 2 - h * 0.11, m.position.z); g.add(c); }
  }
}
function fence(g, col, h) {
  const tex = mkTex(64, 64, (c, w) => { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, w); c.moveTo(w, 0); c.lineTo(0, w); c.stroke(); });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const sides = [[0, -(WD + 3), 2 * L + 8, 0], [0, WD + 3, 2 * L + 8, 0], [-(L + 4), 0, 2 * WD + 6, Math.PI / 2], [L + 4, 0, 2 * WD + 6, Math.PI / 2]];
  for (const [x, z, len, ry] of sides) {
    const t = tex.clone(); t.needsUpdate = true; t.repeat.set(len / 0.8, h / 0.8);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false })); m.position.set(x, h / 2, z); m.rotation.y = ry; g.add(m);
    for (let i = 0; i <= len / 6; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, h, 5), std('#555')); const o = -len / 2 + i * 6; if (ry) p.position.set(x, h / 2, o); else p.position.set(o, h / 2, z); g.add(p); }
  }
}
function banner(g, x, y, z, ry, col1, col2, text) {
  const t = mkTex(512, 96, (c, w, h) => { c.fillStyle = col1; c.fillRect(0, 0, w, h); c.fillStyle = col2; c.fillRect(0, h * 0.78, w, h * 0.22); c.fillStyle = col2; c.font = '900 52px Arial Black'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h * 0.42); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.7), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m);
}

const LLENO = ['grande', 'mundial'];
const CRECE = ['barrio', 'provincia', 'altura', 'playa', 'calle']; // donde la grada puede ser más chica o más grande
// ---------- estadio completo ----------
// spec = { type, home: {name, short, colors}, away: {...}, seed, night? }
export function buildVenue(spec) {
  const type = VENUES[spec.type] ? spec.type : 'grande';
  const home = spec.home || { name: 'Local', short: 'LOC', colors: ['#e11d48', '#ffffff'] };
  const away = spec.away || { name: 'Visita', short: 'VIS', colors: ['#2563eb', '#ffffff'] };
  const rng = rnd((spec.seed || 1) * 2654435761);
  const hc = home.colors[0], hc2 = home.colors[1] || '#ffffff';
  const K = spec.look || null, luz = K && K.luz !== 'auto' ? LUCES[K.luz] || hc : null; // K: lo que el club cambió de su estadio (null = de fábrica)
  const g = new THREE.Group();
  const crowdPts = [];
  let skip = 0; const crowd = { rng, add: (p) => { if (spec.detail === false ? skip++ % 2 : spec.cel && skip++ % 3 === 2) return; crowdPts.push(p); } }; // calidad baja: la mitad del público; celular: dos de cada tres
  let ledMat = null; const ups = [];
  const env = { sky: '#0a1830', fog: [80, 170], hemi: ['#bcd8ff', '#1a4a22', 1.5], sun: ['#fff3d6', 2.6], sunPos: [-18, 40, 24], outer: '#12331a', ambientBoost: 0 };
  // cada grada pasa por aquí: colores, tamaño y techo elegidos
  let nMas = 0; const lleno = Math.max(0.2, Math.min(1, spec.lleno ?? 1)), marcas = []; const gradas = [], st = (o) => {
    if (K) { if (K.as1 && (o.side === 'n' || o.side === 's') && !o.h0) o.seat = K.as1; if ((K.as2 || K.as1) && (o.side === 'w' || o.side === 'e' || o.h0)) o.seat = K.as2 || K.as1;
      if (CRECE.includes(type) && K.tam !== 'normal') { const m = K.tam === 'amplia' ? 3 : -Math.min(2, o.rows - 2); o.rows += m; if (o.side === 'n') nMas = m; }
      if (K.muro) o.base = K.muro; const abajo = type === 'grande' && o.side === 'n' && !o.h0; // en el estadio grande el techo va sobre la bandeja de arriba
      if (K.techo === 'no') o.roof = null; else if (!o.roof && !abajo && type !== 'mundial' && (K.techo === 'todo' || (K.techo === 'si' && type !== 'grande' && o.side === 'n'))) o.roof = '#dfe3e8';
      if (o.roof) { if (K.techoC) o.roof = K.techoC; Object.assign(o, { forma: K.techoE, techo2: hc, luz, luces: spec.detail !== false && !(type === 'grande' && o.h0 && K.techoE === 'plano') }); } }
    if (o.fill) o.fill *= lleno; gradas.push({ h0: 0.4, rise: 0.62, depth: 1.05, ...o }); return stand(g, crowd, o); };
  let surface = 'cesped', stripe = ['franjas', 'cuadros', 'circulos', 'finas'][Math.floor(rng() * 4)];
  let ads = ['CRACK FC', '★ LIGA CHULPI ★', 'ENCEBOLLADO PRO', 'GOLAZO', 'CANGUIL TV', 'COPA BARRIO'], adBg = '#0b1a2e', adCols = ['#ffd62e', '#2dff7a', '#ff6b6b', '#6ba5ff', '#fff', '#ff9e2e'];
  let frame = '#0e2a4a';
  const h1 = (K && K.p1) || hc, h2 = (K && K.p2) || hc2, fanPal = [h1, h1, h2, h1, shade(h1, 0.7), '#ffffff', away.colors[0]];
  let title = `Estadio ${home.name}`;

  const SH = (home.short || home.name || 'LOCAL').toUpperCase(), trapos = [['LA BANDA DEL ' + SH, hc, hc2], ['HASTA EL FINAL', '#1c1c20', '#f0f0f0'], ['VAMOS ' + SH, hc2, hc], ['EL BARRIO PRESENTE', '#7d1f22', '#f4e2a0'], ['AGUANTE', hc, '#f4f4f4'], ['12 JUGADOR', '#26324a', '#ffd76a'], [(home.name || 'LOCAL').toUpperCase(), '#efefef', hc], ['SI SE PUEDE', '#1f5a34', '#f4f4f4']];
  if (K && K.tr.length) { const p = K.tr.map((t, i) => (i % 2 ? [t, h2, h1] : [t, h1, h2])); for (let i = trapos.length - 1, j = 0; i >= 0; i--, j++) if (j % 2 === 0) trapos[trapos.length - 1 - i] = p[(j / 2) % p.length]; } // los trapos propios se alternan con los de siempre
  switch (type) {
    case 'tierra': {
      surface = 'tierra'; stripe = 'ninguno'; title = `Cancha del barrio · ${home.name}`;
      Object.assign(env, { sky: '#9fd0f5', fog: [90, 210], hemi: ['#ffffff', '#7a5a3a', 1.7], sun: ['#fff1d2', 2.8], sunPos: [-25, 45, 18], outer: '#8d6a45' });
      ads = ['TIENDA DOÑA ROSA', 'SE VENDE CANGUIL', 'CEVICHES EL GORDO', 'BAILABLE SÁBADO', 'LAVADORA DE CARROS'];
      adBg = '#e9e2d0'; adCols = ['#c62828', '#1565c0', '#2e7d32', '#6a1b9a', '#ef6c00']; frame = '#b8ad97';
      const cols = ['#e57373', '#64b5f6', '#ffd54f', '#81c784', '#ba68c8', '#ffb74d', '#4db6ac', '#f06292'];
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const w = 5 + rng() * 2, h = 3.2 + rng() * 2.6; house(g, -L - 6 + i * 7.6, s * (WD + 11 + rng() * 2), w, 5, h, cols[(i + (s > 0 ? 3 : 0)) % cols.length], '#9aa0a6', s > 0 ? Math.PI : 0); }
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) house(g, s * (L + 12), -WD + i * 10, 5, 5, 3 + rng() * 2, cols[(i * 3 + 1) % cols.length], '#8a9096', s > 0 ? -Math.PI / 2 : Math.PI / 2);
      for (let i = 0; i < 12; i++) tree(g, (rng() - 0.5) * 2 * (L + 20), (rng() < 0.5 ? -1 : 1) * (WD + 18 + rng() * 10), 0.9 + rng() * 0.6);
      // vecinos en la orilla, de pie y en sillas plásticas
      for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const x = -L + rng() * 2 * L; crowd.add([x, 0.45, s * (WD + 2.2 + rng() * 2)]); if (rng() < 0.4) { const ch = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.5), std(rng() < 0.5 ? '#ef5350' : '#42a5f5')); ch.position.set(x, 0.22, s * (WD + 2.2)); g.add(ch); } }
      if (spec.detail !== false) for (const s of [-1, 1]) powerLine(g, s * (WD + 8.6), -L - 10, L + 10);
      break;
    }
    case 'barrio': {
      surface = 'sintetico'; stripe = 'finas'; title = `Sintética ${home.name}`;
      Object.assign(env, { sky: '#0b1530', fog: [60, 150], hemi: ['#a9c4ff', '#16351f', 1.25], sun: ['#f4f8ff', 2.2], sunPos: [10, 40, 15], outer: '#50555c' });
      ads = ['FERRETERÍA EL MARTILLO', 'PAPAS CON CUERO', 'INTERNET PANA', 'GIMNASIO TITÁN', 'BOTICA SAN JUAN'];
      adBg = '#111827'; frame = '#1f2937';
      fence(g, '#3ddc84', 6);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) lamp(g, sx * (L + 3.6), sz * (WD + 3.6), 11, luz);
      for (const sx of [-0.33, 0.33]) for (const sz of [-1, 1]) lamp(g, sx * 2 * L, sz * (WD + 3.6), 11, luz);
      st({ trapos, tk: 3, side: 's', d0: 4.2, rows: 4, len: 26, rise: 0.55, depth: 0.9, seat: '#9aa3ad', base: '#6b7480', fill: 0.75 });
      for (let i = 0; i < 6; i++) house(g, -L + i * 11, -(WD + 13), 8, 6, 6 + rng() * 6, ['#cfd8dc', '#b0bec5', '#ffe0b2', '#c5cae9'][i % 4], '#455a64');
      if (spec.detail !== false) powerLine(g, -(WD + 9), -L - 10, L + 10);
      break;
    }
    case 'provincia': {
      surface = 'cesped';
      Object.assign(env, { sky: '#f3c38b', fog: [110, 230], hemi: ['#ffe2b8', '#2b4a22', 1.55], sun: ['#ffcf8a', 2.6], sunPos: [-45, 22, 10], outer: '#6f6a45' });
      // pista atlética
      const t2 = new THREE.Mesh(new THREE.PlaneGeometry(2 * L + 22, 2 * WD + 18), std('#94523f', { flatShading: false })); t2.rotation.x = -Math.PI / 2; t2.position.y = -0.03; g.add(t2);
      const lanes = mkTex(1024, 64, (c, w, h) => { c.fillStyle = '#94523f'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, i * h / 6); c.lineTo(w, i * h / 6); c.stroke(); } });
      for (const s of [-1, 1]) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(2 * L + 22, 4), new THREE.MeshStandardMaterial({ map: lanes })); ln.rotation.x = -Math.PI / 2; ln.position.set(0, -0.02, s * (WD + 6.5)); g.add(ln); }
      st({ trapos, tk: 0, side: 'n', d0: 9, rows: 9, len: 2 * L - 4, seat: hc, base: '#8d8d8d', roof: '#dfe3e8', fill: 0.85 });
      st({ trapos, tk: 3, side: 's', d0: 9, rows: 6, len: 2 * L + 6, seat: '#a8a8a8', base: '#909090', fill: 0.7 });
      st({ trapos, tk: 5, side: 'w', d0: 9, rows: 4, len: 18, seat: '#a0a0a0', base: '#8a8a8a', fill: 0.55 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) lightTower(g, sx * (L + 12), sz * (WD + 15), 20, luz || undefined);
      for (let i = 0; i < 14; i++) tree(g, (L + 22 + rng() * 10) * (rng() < 0.5 ? -1 : 1), (rng() - 0.5) * 60, 1.2 + rng());
      banner(g, 0, 7.4, -(WD + 8.7), 0, hc, hc2, (home.short || home.name).toUpperCase());
      break;
    }
    case 'grande': {
      surface = 'cespedOsc';
      Object.assign(env, { sky: '#060b18', fog: [90, 200], hemi: ['#b5ccff', '#14301c', 1.3], sun: ['#ffffff', 2.4], sunPos: [-12, 45, 20], outer: '#1d222b' });
      for (const s of ['n', 's']) st({ trapos, tk: 5, side: s, d0: 3.4, rows: 14, len: 2 * L + 12, seat: s === 'n' ? hc : shade(hc, 0.6), base: '#20252f', fill: 0.93, roof: null });
      if (spec.detail !== false) { st({ trapos, tk: 2, side: 'n', d0: 15.2, rows: 9, h0: 11.2, rise: 0.74, len: 2 * L + 12, seat: shade(hc, 0.85), base: '#2a303b', fill: 0.92, roof: '#39414f' }); if (!K || (K.techo !== 'no' && K.techoE === 'plano')) roofLights(g, -1, WD + 13.6, 20.6, 2 * L + 12, luz); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) corner(g, crowd, sx, sz, { cx0: L + 6, cz0: WD + 3, rows: 12, fill: 0.9 * lleno, base: (K && K.muro) || '#20252f', seat: (K && (K.as2 || K.as1)) || hc })
      for (const s of ['w', 'e']) st({ trapos, tk: 5, side: s, d0: 4.5, rows: 11, len: 2 * WD + 6, seat: shade(hc, 0.8), base: '#20252f', fill: 0.9 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) lightTower(g, sx * (L + 18), sz * (WD + 19), 30, luz || undefined);
      if (!K || K.pant === 'auto') marcas.push(pantalla(g, -(L + 17), 0, Math.PI / 2, 9, 1, home, away));
      
      break;
    }
    case 'altura': {
      surface = 'cesped';
      Object.assign(env, { sky: '#6fb6ff', fog: [150, 320], hemi: ['#ffffff', '#3a5a2e', 1.8], sun: ['#ffffff', 3.0], sunPos: [-10, 60, 30], outer: '#4d6b3f' });
      mountains(g, rng, true);
      for (const s of ['n', 's']) st({ trapos, tk: 5, side: s, d0: 3.6, rows: 10, len: 2 * L + 8, seat: s === 'n' ? hc : '#d0d4da', base: '#b8bcc4', fill: 0.88, roof: s === 'n' ? '#f1f1f1' : null });
      st({ trapos, tk: 5, side: 'e', d0: 4.5, rows: 7, len: 2 * WD, seat: hc2 === '#ffffff' ? shade(hc, 0.75) : hc2, base: '#b0b4bb', fill: 0.85 });
      banner(g, 0, 7.6 + nMas * 0.62, -(WD + 13.6 + nMas * 1.05), 0, hc, hc2, (home.short || home.name).toUpperCase());
      break;
    }
    case 'mundial': {
      surface = 'cespedOsc'; stripe = 'franjas';
      Object.assign(env, { sky: '#03050c', fog: [100, 220], hemi: ['#c9d8ff', '#14301c', 1.35], sun: ['#ffffff', 2.5], sunPos: [0, 50, 10], outer: '#121620' });
      for (const s of ['n', 's']) st({ trapos, tk: 5, side: s, d0: 3.2, rows: 16, len: 2 * L + 14, seat: '#1b2230', base: '#262e3d', fill: 0.96 });
      for (const s of ['w', 'e']) st({ trapos, tk: 5, side: s, d0: 4.4, rows: 13, len: 2 * WD + 8, seat: '#1b2230', base: '#262e3d', fill: 0.95 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) corner(g, crowd, sx, sz, { cx0: L + 7, cz0: WD + 4, rows: 13, base: (K && K.muro) || '#262e3d', seat: (K && (K.as2 || K.as1)) || undefined, fill: 0.95 * lleno });
      if (spec.detail !== false && !(K && (K.techo === 'no' || K.techoE !== 'plano'))) roofLights(g, -1, WD + 8.6, 15.0, 2 * L + 30, luz);
      // techo anillo con LED del color local
      const led = new THREE.MeshBasicMaterial({ color: luz || hc }); ledMat = led;
      const roofM = std((K && K.techoC) || '#d9dee6', { side: THREE.DoubleSide });
      if (K && K.techo !== 'no' && K.techoE !== 'plano') for (const s of [-1, 1]) for (const X of [true, false]) techar(g, { alongX: X, sgn: s, edge: X ? WD : L, len: X ? 2 * L + 38 : 2 * WD + 15, d0: X ? 9 : 10, fondo: 12, base: 15.5 }, K.techoE, K.techoC || '#d9dee6', hc, luz || hc, true);
      else if (!K || K.techo !== 'no') for (const s of [-1, 1]) {
        const r1 = new THREE.Mesh(new THREE.BoxGeometry(2 * L + 40, 0.5, 14), roofM); r1.position.set(0, 15.5, s * (WD + 15)); g.add(r1);
        const l1 = new THREE.Mesh(new THREE.BoxGeometry(2 * L + 40, 0.6, 0.4), led); l1.position.set(0, 15.2, s * (WD + 8.2)); g.add(l1);
        const r2 = new THREE.Mesh(new THREE.BoxGeometry(14, 0.5, 2 * WD + 16), roofM); r2.position.set(s * (L + 16), 15.5, 0); g.add(r2);
        const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.6, 2 * WD + 16), led); l2.position.set(s * (L + 9.2), 15.2, 0); g.add(l2);
      }
      for (const s of [-1, 1]) { const strip = new THREE.Mesh(new THREE.BoxGeometry(2 * L + 12, 0.25, 0.2), led); strip.position.set(0, 0.95, s * (WD + 2.9)); g.add(strip); }
      if (!K || K.pant === 'auto') marcas.push(pantalla(g, -(L + 15), 0, Math.PI / 2, 9, 1, home, away), pantalla(g, L + 15, 0, -Math.PI / 2, 9, 1, home, away));
      ads = ['MUNDIAL DE CLUBES', 'CRACK FC', 'GOLAZO', 'CANGUIL TV', '★ LEYENDAS ★']; adBg = '#05070c';
      break;
    }
    case 'playa': {
      surface = 'arena'; stripe = 'ninguno'; title = `Playa · ${home.name}`;
      Object.assign(env, { sky: '#ffb878', fog: [110, 260], hemi: ['#ffe3c4', '#c9a86b', 1.7], sun: ['#ffc98a', 2.7], sunPos: [-50, 18, -20], outer: '#e2c98b' });
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 160), std('#2f8fd8', { roughness: 0.3, flatShading: false })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.02, -(WD + 95)); g.add(sea);
      for (let i = 0; i < 16; i++) palm(g, (rng() - 0.5) * 2 * (L + 25), (rng() < 0.5 ? -1 : 1) * (WD + 9 + rng() * 10), 0.9 + rng() * 0.5);
      st({ trapos, tk: 3, side: 's', d0: 4, rows: 5, len: 30, seat: '#ffffff', base: '#c8a46a', fill: 0.8 });
      for (let i = 0; i < 6; i++) { const u = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.7, 8), std(['#ff5252', '#ffd740', '#40c4ff'][i % 3])); u.position.set(-L + i * 11, 2.2, -(WD + 6)); g.add(u); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 4), std('#eee')); st.position.set(-L + i * 11, 1.1, -(WD + 6)); g.add(st); crowd.add([-L + i * 11 + 0.8, 0.45, -(WD + 6.4)]); }
      ads = ['SALINAS FEST', 'COCO HELADO', 'CEVICHERÍA LA OLA', 'BRONCEADOR SOL', 'CRACK FC']; adBg = '#ffffff'; adCols = ['#ff6d00', '#00b0ff', '#00c853', '#d50000', '#6200ea']; frame = '#f5f5f5';
      break;
    }
    case 'calle': {
      surface = 'cemento'; stripe = 'ninguno'; title = `Cancha de cemento · ${home.name}`;
      Object.assign(env, { sky: '#0d1020', fog: [55, 140], hemi: ['#b8b4ff', '#2a2a33', 1.2], sun: ['#ffe9c4', 2.0], sunPos: [15, 40, -10], outer: '#3d4047' });
      fence(g, '#c0c4cc', 5);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) lamp(g, sx * (L + 3.6), sz * (WD + 3.6), 9, luz);
      const winTex = mkTex(128, 256, (c, w, h) => { c.fillStyle = '#2a2f3a'; c.fillRect(0, 0, w, h); for (let y = 10; y < h; y += 26) for (let x = 10; x < w; x += 28) { c.fillStyle = Math.random() < 0.45 ? '#ffd27a' : '#151922'; c.fillRect(x, y, 16, 14); } });
      for (const s of [-1]) for (let i = 0; i < 7; i++) { const h = 10 + rng() * 18; const b = new THREE.Mesh(new THREE.BoxGeometry(8, h, 8), new THREE.MeshStandardMaterial({ map: winTex, emissive: '#ffffff', emissiveMap: winTex, emissiveIntensity: 0.35 })); b.position.set(-L - 4 + i * 10, h / 2, s * (WD + 12)); g.add(b); }
      st({ trapos, tk: 3, side: 's', d0: 4, rows: 3, len: 24, seat: '#8a8f98', base: '#6c717a', fill: 0.7 });
      for (let i = 0; i < 6; i++) house(g, -L + i * 11, WD + 13, 8, 5, 3.5, ['#5c6370', '#7a6f63', '#4f5d6b'][i % 3], '#2f3238', Math.PI);
      for (let i = 0; i < 30; i++) crowd.add([-L + rng() * 2 * L, 0.45, -(WD + 4.2 + rng())]);
      if (spec.detail !== false) powerLine(g, WD + 9.5, -L - 10, L + 10);
      ads = ['GRAFITI CREW', 'SALCHIPAPAS 24H', 'BARRIO FC', 'RECARGAS AQUÍ', 'CRACK FC']; adBg = '#1a1a1a'; adCols = ['#ff4081', '#00e5ff', '#ffea00', '#76ff03', '#ffffff'];
      break;
    }
  }

  if (K) { if (K.nom) title = K.nom; if (K.corte !== 'auto') stripe = K.corte === 'liso' ? 'ninguno' : K.corte; if (HORAS[K.hora]) Object.assign(env, HORAS[K.hora]); if (K.luz === 'calida') env.sun = ['#ffe3b5', env.sun[1]]; }
  if (spec.detail !== false) {
    if (type !== 'tierra') { dugout(g, -7, -1, hc, hc2); dugout(g, 7, -1, away.colors[0], away.colors[1]); }
    if (['provincia', 'grande', 'altura', 'mundial'].includes(type)) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) tvCam(g, sx * (L + 2.1), sz * (WD - 1.5), sx > 0 ? Math.PI : 0);
      tvCam(g, 0, -(WD + 1.6), -Math.PI / 2);
    }
  }
  // césped / superficie (misma medida siempre)
  const sf = { ...SURF[surface] }; if (K) { const tn = (TONOS[surface === 'tierra' || surface === 'arena' || surface === 'cemento' ? surface : 'pasto'] || [])[K.tono]; if (tn) { sf.a = tn[0]; sf.b = tn[1]; if (sf.patches) sf.patches = shade(tn[0], 0.92); } if (sf.a === sf.b && stripe !== 'ninguno') sf.b = shade(sf.a, 0.9); if (K.lin) sf.line = K.lin; }
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(2 * (L + 5), 2 * (WD + 4)), grassMat(pitchTexture(sf, stripe, K && K.centro !== 'no' ? centro(K, home, h1, h2) : null), sf.blades || surface === 'sintetico' ? 'pasto' : 'tierra'));
  pitch.rotation.x = -Math.PI / 2; pitch.receiveShadow = true; g.add(pitch);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), outerMat(env.outer, ['altura', 'grande', 'mundial'].includes(type)));
  outer.rotation.x = -Math.PI / 2; outer.position.y = -0.05; outer.receiveShadow = true; g.add(outer);
  ups.push(...makeBoards(g, type, ads, frame, spec.detail !== false, K));
  if (spec.detail !== false) { try { ups.push(...addLife(g, type, { rng, hc, hc2, crowd, ledMat })); } catch (er) { console.warn('vida del estadio', er); } }
  if (K) try { // lo que el club añade: tribunas donde no había, torres, pantalla y estatuas
    const chica = CRECE.includes(type) || type === 'tierra', hay = (s) => gradas.some((q) => q.side === s);
    if (chica) { let quiere = { una: ['n'], dos: ['n', 's'], cuatro: ['n', 's', 'w', 'e'] }[K.gradas] || [], hay0 = hay('n'); if (!quiere.length && !hay0 && (K.techo === 'si' || K.techo === 'todo' || (type === 'tierra' && K.tifo !== 'no'))) quiere = ['n'];
      for (const u of ups) u(0, 0.016);
      for (const s of quiere) if (!hay(s)) { const X = s === 'n' || s === 's', G2 = type === 'provincia' || type === 'altura', d0 = type === 'provincia' ? 9 : X ? 4.2 : 4.6, rows = type === 'altura' ? 7 : 4, len = type === 'tierra' ? (X ? 34 : 18) : X ? 2 * L - 10 : 2 * WD - 6; despeja(g, crowdPts, s, d0, d0 + (rows + (K.tam === 'amplia' ? 3 : 0)) * (G2 ? 1.05 : 0.9), len);
        st({ trapos, tk: { n: 0, s: 3, w: 5, e: 6 }[s], side: s, d0, rows, len, rise: G2 ? 0.62 : 0.55, depth: G2 ? 1.05 : 0.9, seat: X ? hc : hc2, base: type === 'tierra' ? '#8a6a48' : type === 'playa' ? '#c8a46a' : '#7b838d', fill: 0.8 }); } }
    const atras = (s) => Math.max(0, ...gradas.filter((q) => q.side === s).map((q) => q.d0 + q.rows * q.depth));
    if (K.torre !== 'auto') { if (K.torre === 'torres' && !['provincia', 'grande'].includes(type)) for (const sx of [-1, 1]) for (const sz of [-1, 1]) lightTower(g, sx * (L + 14), sz * (WD + (type === 'mundial' ? 25 : 14)), type === 'mundial' ? 30 : 20, luz || undefined); else if (K.torre === 'postes' && !['barrio', 'calle'].includes(type)) for (const sx of [-1, 1]) for (const sz of [-1, 1]) lamp(g, sx * (L + 3.4), sz * (WD + 2.8), 9, luz); }
    if (K.pant === 'una' || K.pant === 'dos') for (const s of K.pant === 'dos' ? [-1, 1] : [-1]) { const b = atras(s < 0 ? 'w' : 'e'), k = LLENO.includes(type) ? 1 : 0.8; marcas.push(pantalla(g, s * (L + Math.max(b + 1.6, 8)), 0, -s * Math.PI / 2, b ? 9 : 6.4, k, home, away)); }
    if (K.estat !== 'no') for (const s of [-1, 1]) estatua(g, K.estat, s * (L + 2.2), -(WD + 1.5), h1, h2);
  } catch (er) { console.warn('obra', er); }
  if (g.userData.sway) ups.push((t) => g.userData.sway.forEach((p, i) => { p.rotation.z = Math.sin(t * 1.3 + i) * 0.025; p.rotation.x = Math.cos(t * 1.1 + i * 1.7) * 0.02; }));

  if (K) try { const S = gradas.find((q) => q.side === 'n') || gradas[0]; if (K.tifo !== 'no' && S) g.add(tifo(K, S, home, h1, h2, crowdPts)); if (K.ent !== 'auto') g.add(...entorno(K.ent, spec.seed || 1, esNocturna(K, type, spec.night))); } catch (er) { console.warn('estadio propio', er); }
  // hinchada (InstancedMesh, se anima en draw)
  const base = crowdPts.map((p) => [p[0], p[1], p[2], rng() * 6.28]);
  const crowdMesh = makeCrowd(crowdPts, rng, fanPal, [L, WD], spec.detail === false ? 0 : spec.fine ? 340 : spec.cel ? 0 : 90, spec.fine ? 900 : spec.cel ? 130 : 380, K ? mosaico(K, h1, h2) : null); g.add(crowdMesh);
  const techoSur = []; g.traverse((o) => { if (o.userData.sur) techoSur.push(o); });
  applyLook(g);
  try { fuse(g, ups); } catch (er) { console.warn('unir piezas', er); }

  g.traverse((o) => { if (o.isMesh && o !== pitch && o !== outer && !o.material.transparent) o.castShadow = o.castShadow || false; });
  return { group: g, crowd: crowdMesh, crowdBase: base, env, title, techoSur, marca: marcas.length ? (a, b) => { for (const f of marcas) f(a, b); } : null, type, look: K, fans: [h1, h2], sur: !gradas.some((q) => q.side === 'n') && gradas.some((q) => q.side === 's'), update: (t, dt) => { for (const u of ups) u(t, dt); } };
}

// une en una sola malla las piezas quietas que comparten material (menos órdenes para la tarjeta gráfica = más cuadros por segundo).
// Para saber cuáles se mueven, adelanta el reloj del estadio y mira cuáles cambiaron de sitio.
function fuse(g, ups) {
  const list = []; g.updateMatrixWorld(true);
  g.traverseVisible((o) => {
    const m = o.material; if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length || Array.isArray(m) || m.transparent || Object.keys(o.userData).length || o.matrixWorld.determinant() <= 0) return;
    let ok = true; for (let p = o; p && p !== g; p = p.parent) if (!p.visible || p.userData.coach) ok = false;
    if (ok) list.push({ o, m0: o.matrixWorld.clone(), v: o.geometry.attributes.position.version });
  });
  const still = new Set(list);
  for (const t of [0.13, 2.9, 7.7, 13.1, 31.7, 71.3]) { for (const u of ups) u(t, 0.016); g.updateMatrixWorld(true); for (const e of list) if (!e.o.visible || e.v !== e.o.geometry.attributes.position.version || !e.o.matrixWorld.elements.every((x, i) => Math.abs(x - e.m0.elements[i]) < 1e-5)) still.delete(e); }
  const by = new Map();
  for (const e of still) { const a = e.o.geometry.attributes, k = [e.o.material.uuid, e.o.castShadow, e.o.receiveShadow, e.o.renderOrder, Object.keys(a).sort().map((n) => n + a[n].itemSize)].join(); if (!by.has(k)) by.set(k, []); by.get(k).push(e.o); }
  const nm = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const os of by.values()) {
    if (os.length < 2) continue;
    const names = Object.keys(os[0].geometry.attributes), out = {}; for (const n of names) out[n] = [];
    for (const o of os) {
      const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, a = q.attributes; nm.getNormalMatrix(o.matrixWorld);
      for (const n of names) { const s = a[n].itemSize; for (let i = 0; i < a[n].count; i++) { if (n === 'position' || n === 'normal') { v.fromBufferAttribute(a[n], i); if (n === 'position') v.applyMatrix4(o.matrixWorld); else v.applyMatrix3(nm).normalize(); out[n].push(v.x, v.y, v.z); } else for (let c = 0; c < s; c++) out[n].push(a[n].getComponent(i, c)); } }
    }
    const geo = new THREE.BufferGeometry(); for (const n of names) geo.setAttribute(n, new THREE.Float32BufferAttribute(out[n], os[0].geometry.attributes[n].itemSize));
    const M = new THREE.Mesh(geo, os[0].material); M.castShadow = os[0].castShadow; M.receiveShadow = os[0].receiveShadow; M.renderOrder = os[0].renderOrder; g.add(M);
    for (const o of os) o.removeFromParent();
  }
}
export function disposeVenue(v) {
  if (!v) return;
  v.group.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) { for (const x of [m.map, m.emissiveMap, m.alphaMap]) if (x && !(x.userData && x.userData.shared)) x.dispose(); m.dispose(); } });
  v.group.parent && v.group.parent.remove(v.group);
}

// Elige estadio para un partido de carrera: el escalón manda; el Modo Leyenda rota.
export function venueFor(stageVenue, legend, seed) {
  if (legend) return VENUE_KEYS[(seed >>> 3) % VENUE_KEYS.length];
  return VENUES[stageVenue] ? stageVenue : 'grande';
}
