// Estilo visual "PS2 realista" compartido: textura de desgaste para todo el escenario, pasto, árboles, casas,
// público en 3D (animado en la tarjeta gráfica) y filtro de imagen final. Solo visual.
import * as THREE from '../../vendor/three.module.js';

const cv = (w, h, fn, rep = true, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData = { shared: true }; t.dispose = () => {}; return t; };
const seeded = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const once = (fn) => { let v; return () => v || (v = fn()); };
const lin = (c) => new THREE.Color(c);
export function mute(hex, s = 0.82, l = 0.9) { const h = {}, c = new THREE.Color(hex); c.getHSL(h); return '#' + c.setHSL(h.h, h.s * s, h.l * l).getHexString(); }

/* ---------- texturas compartidas ---------- */
const wrapDots = (c, w, h, n, r, seed, col) => { const R = seeded(seed); for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, q = r * (0.4 + R()), kc = col(R()); for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { if (x + dx < -q || x + dx > w + q || y + dy < -q || y + dy > h + q) continue; const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q); g.addColorStop(0, kc); g.addColorStop(1, 'rgba(128,128,128,0)'); c.fillStyle = g; c.fillRect(x + dx - q, y + dy - q, 2 * q, 2 * q); } } };
const gritTex = once(() => cv(256, 256, (c, w, h) => { // manchas, grano y chorreados (gris medio = no cambia)
  c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
  wrapDots(c, w, h, 60, 46, 11, (r) => r < 0.55 ? 'rgba(70,70,70,.28)' : 'rgba(190,190,190,.22)');
  wrapDots(c, w, h, 160, 9, 5, (r) => r < 0.6 ? 'rgba(50,50,50,.25)' : 'rgba(205,205,205,.2)');
  const R = seeded(3); for (let i = 0; i < 7000; i++) { c.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.09)'; c.fillRect(R() * w, R() * h, 1 + R() * 1.6, 1 + R() * 1.6); }
}, true, false));
const grassTex = once(() => cv(512, 512, (c, w, h) => { // hojas de pasto
  c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); wrapDots(c, w, h, 70, 60, 21, (r) => r < 0.5 ? 'rgba(80,80,80,.22)' : 'rgba(175,175,175,.2)');
  const R = seeded(9); c.lineCap = 'round'; for (let i = 0; i < 15000; i++) { const x = R() * w, y = R() * h, l = 4 + R() * 9, v = R(); c.strokeStyle = v < 0.5 ? `rgba(35,35,35,${0.1 + R() * 0.2})` : `rgba(225,225,225,${0.08 + R() * 0.17})`; c.lineWidth = 0.8 + R(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * 5, y - l); c.stroke(); }
}, true, false));
const leafTex = once(() => cv(256, 256, (c, w, h) => { const R = seeded(17); for (let i = 0; i < 900; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 108, x = w / 2 + Math.cos(a) * d * (0.85 + 0.15 * Math.sin(a * 5)), y = h / 2 + Math.sin(a) * d * 0.92, k = 0.45 + 0.55 * (1 - y / h) + (R() - 0.5) * 0.35, v = Math.max(40, Math.min(255, 235 * k)) | 0; c.fillStyle = `rgb(${v},${v},${v})`; c.save(); c.translate(x, y); c.rotate(R() * 6.28); c.beginPath(); c.ellipse(0, 0, 9, 4.5, 0, 0, 7); c.fill(); c.restore(); } }, false));
const frondTex = once(() => cv(256, 96, (c, w, h) => { c.lineCap = 'round'; for (let i = 0; i < 46; i++) { const x = 6 + i * 5.2, l = 42 * Math.sin(Math.min(1, (i + 6) / 20) * 1.57) * (1 - (i / 46) ** 3 * 0.8); for (const s of [-1, 1]) { const v = 150 + (i * 37 % 90); c.strokeStyle = `rgb(${v},${v},${v})`; c.lineWidth = 4; c.beginPath(); c.moveTo(x, h / 2); c.lineTo(x + 17, h / 2 + s * l); c.stroke(); } } c.strokeStyle = '#cfcfcf'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w - 12, h / 2); c.stroke(); }, false));

/* ---------- desgaste por posición: sirve para cualquier pieza sin tocar sus uv ---------- */
function weather(mat, { tex = gritTex(), scale = 0.35, amt = 0.85, base = 0.35, far = 0 } = {}) {
  if (mat.userData.look) return mat; mat.userData.look = true;
  mat.onBeforeCompile = (s) => {
    s.uniforms.uGrit = { value: tex }; s.uniforms.uG = { value: new THREE.Vector4(scale, amt, base, far) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP; varying vec3 vLN;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvLP = (modelMatrix * vec4(transformed, 1.0)).xyz; vLN = mat3(modelMatrix) * normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP; varying vec3 vLN; uniform sampler2D uGrit; uniform vec4 uG;').replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 an = abs(normalize(vLN)); vec2 q = an.y > 0.6 ? vLP.xz : (an.x > an.z ? vLP.zy : vLP.xy);
        float d1 = texture2D(uGrit, q * uG.x).r * 2.0, d2 = texture2D(uGrit, q * uG.x * 0.21 + 0.37).r * 2.0;
        diffuseColor.rgb *= mix(1.0, clamp(d1 * d2, 0.25, 1.9), uG.y);
        if (an.y < 0.6) diffuseColor.rgb *= mix(1.0 - uG.z, 1.0, smoothstep(0.0, 1.6, vLP.y)); }`);
  };
  mat.customProgramCacheKey = () => 'look'; return mat;
}
export const grassMat = (map, kind) => weather(new THREE.MeshLambertMaterial({ map }), kind === 'pasto' ? { tex: grassTex(), scale: 0.42, amt: 0.8, base: 0 } : { scale: 0.3, amt: 0.9, base: 0 });
export function outerMat(color, green) { return weather(new THREE.MeshLambertMaterial({ color: mute(color) }), { tex: green ? grassTex() : gritTex(), scale: green ? 0.3 : 0.16, amt: 0.9, base: 0 }); }
// pasa por todo el estadio: colores menos chillones y superficies gastadas
export function applyLook(g) {
  const seen = new Set(), bs = new THREE.Sphere();
  g.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (seen.has(m) || m.userData.look || !m.isMeshStandardMaterial || m.transparent) continue; seen.add(m);
      if (m.emissiveMap) continue;
      if (!m.map) m.color.set(mute('#' + m.color.getHexString()));
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); bs.copy(o.geometry.boundingSphere);
      weather(m, bs.radius > 14 && bs.radius < 60 && o.geometry.type === 'ConeGeometry' ? { scale: 0.035, amt: 1, base: 0 } : {});
    }
  });
}

/* ---------- piezas del escenario ---------- */
const leafM = new Map(); const leafMat = (col, tex) => { const k = col + (tex === frondTex() ? 'f' : 'l'); if (!leafM.has(k)) { const m = new THREE.MeshLambertMaterial({ map: tex, color: mute(col, 0.75, 1.15), alphaTest: 0.45, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }; m.customProgramCacheKey = () => 'hojas'; m.userData.shared = true; m.dispose = () => {}; leafM.set(k, m); } return leafM.get(k); };
export function leafCrown(x, y, z, r, col) { // copa de hojas con planos cruzados
  const P = [], N = [], U = []; const quad = (rx, ry, rz, ox, oy, oz, s) => { const e = new THREE.Euler(rx, ry, rz); const v = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; for (const [a, b] of v) { const p = new THREE.Vector3(a * s, b * s, 0).applyEuler(e); p.x += ox; p.y += oy; p.z += oz; P.push(p.x, p.y, p.z); const n = p.clone().setY(p.y + r * 0.7).normalize(); N.push(n.x, n.y, n.z); U.push((a + 1) / 2, (b + 1) / 2); } };
  for (let i = 0; i < 3; i++) quad(0, i * Math.PI / 3 + x, 0, 0, 0, 0, r * 1.12); quad(-1.25, 0.4, 0, 0, r * 0.25, 0, r); quad(-1.3, 2.4, 0, 0, -r * 0.1, 0, r * 1.08);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  const m = new THREE.Mesh(g, leafMat(col, leafTex())); m.position.set(x, y, z); return m;
}
export function frond(s) { // hoja de palma curvada
  const g = new THREE.PlaneGeometry(2.9 * s, 1.05 * s, 5, 1); g.rotateX(-Math.PI / 2); g.translate(1.45 * s, 0, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (2.9 * s); p.setY(i, 0.45 * s * Math.sin(u * 2.2) - 1.1 * s * u * u); } g.computeVertexNormals(); return new THREE.Mesh(g, leafMat('#4f9a3c', frondTex()));
}
const facades = new Map();
export function facade(col, k, hh0 = 4) {
  const fl = Math.max(1, Math.round(hh0 / 3.4)); // pared pintada: revoque, ventanas con reja, zócalo y manchas de humedad
  const key = col + (k % 3) + fl; if (facades.has(key)) return facades.get(key);
  const t = cv(256, 192 * fl, (c, w, H) => {
    const h = 192; c.fillStyle = mute(col, 0.55, 0.88); c.fillRect(0, 0, w, H); const R = seeded(k * 97 + 5);
    for (let f = 0; f < fl; f++) { c.save(); c.translate(0, f * h); const low = f === fl - 1; if (!low) { c.fillStyle = 'rgba(30,30,35,.35)'; c.fillRect(0, h - 6, w, 6); }
    if (k % 3 === 1) { c.fillStyle = 'rgba(120,60,40,.75)'; c.fillRect(w * 0.62, 0, w * 0.38, h); c.fillStyle = 'rgba(225,205,185,.45)'; for (let y = 0; y < h; y += 8) { c.fillRect(w * 0.62, y, w * 0.38, 1.5); for (let x = 0; x < w * 0.38; x += 16) c.fillRect(w * 0.62 + x + (y / 8 % 2) * 8, y, 1.5, 8); } } // ladrillo visto
    if (low) { c.fillStyle = 'rgba(40,40,50,.45)'; c.fillRect(0, h * 0.86, w, h); }
    for (const [x, y] of k % 3 === 2 ? [[0.16, 0.14], [0.6, 0.14], [0.16, 0.5]] : [[0.12, 0.3], [0.68, 0.3]]) { const X = x * w, Y = y * h, ww = 50, hh = 44; c.fillStyle = '#ded8c8'; c.fillRect(X - 5, Y - 5, ww + 10, hh + 12); const g = c.createLinearGradient(X, Y, X + ww, Y + hh); g.addColorStop(0, '#4c6072'); g.addColorStop(0.5, '#1d2731'); g.addColorStop(1, '#33424f'); c.fillStyle = g; c.fillRect(X, Y, ww, hh); c.strokeStyle = 'rgba(20,20,20,.9)'; c.lineWidth = 2; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(X + i * ww / 5, Y); c.lineTo(X + i * ww / 5, Y + hh); c.stroke(); } c.beginPath(); c.moveTo(X, Y + hh / 2); c.lineTo(X + ww, Y + hh / 2); c.stroke(); }
    if (low) { c.fillStyle = '#3d2c20'; c.fillRect(w * 0.42, h * 0.46, 36, h); c.fillStyle = '#5a4130'; c.fillRect(w * 0.42 + 4, h * 0.5, 28, 30); c.fillRect(w * 0.42 + 4, h * 0.7, 28, 36); }
    c.restore(); }
    for (let i = 0; i < 26; i++) { const x = R() * w, l = 20 + R() * 70, g = c.createLinearGradient(0, 0, 0, l); g.addColorStop(0, 'rgba(25,20,15,.28)'); g.addColorStop(1, 'rgba(25,20,15,0)'); c.fillStyle = g; c.fillRect(x, 0, 3 + R() * 7, l); }
  }, false);
  const m = weather(new THREE.MeshLambertMaterial({ map: t }), { scale: 0.3, amt: 0.6, base: 0.25 }); m.dispose = () => {}; facades.set(key, m); return m;
}
const clothCache = new Map();
export function cloth(text, a, b) { // trapo de hinchada pintado a mano
  const key = text + a + b; if (clothCache.has(key)) return clothCache.get(key);
  const t = cv(512, 96, (c, w, h) => { c.fillStyle = mute(a, 0.9, 0.85); c.fillRect(0, 0, w, h); c.fillStyle = mute(b, 0.9, 0.9); c.fillRect(0, 0, w, 8); c.fillRect(0, h - 8, w, 8); let z = 62; c.font = `900 ${z}px Impact, Arial Black`; while (c.measureText(text).width > w - 40) c.font = `900 ${--z}px Impact, Arial Black`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,.55)'; c.strokeText(text, w / 2, h / 2 + 2); c.fillText(text, w / 2, h / 2 + 2); for (let i = 0; i < 12; i++) { const x = (i * 83) % w, g = c.createLinearGradient(x, 0, x + 34, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,.24)'); g.addColorStop(1, 'rgba(255,255,255,.06)'); c.fillStyle = g; c.fillRect(x, 0, 34, h); } }, false);
  const m = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }); m.userData.look = true; m.dispose = () => {}; clothCache.set(key, m); if (clothCache.size > 60) clothCache.delete(clothCache.keys().next().value); return m;
}
export const seatTex = once(() => cv(64, 64, (c, w, h) => { c.fillStyle = '#3c3c3c'; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#9a9a9a'); c.fillStyle = g; c.beginPath(); c.roundRect(5, 4, w - 10, h - 8, 10); c.fill(); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(14, 16, w - 28, 5); }));

/* ---------- personas del público ---------- */
// piezas: 0 camiseta · 1 piel · 2 pelo · 3 pantalón. brazo: -1/1 (gira desde el hombro)
// los de las filas de arriba: mismo muñeco con menos caras
function fanLo() {
  const P = [], N = [], K = [], AR = [], add = (g, part, x, y, z, arm = 0) => { const q = g.index ? g.toNonIndexed() : g; q.translate(x, y, z); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) { K.push(part); AR.push(arm); } };
  const cyl = (a, b, h, s, sz = 1) => { const g = new THREE.CylinderGeometry(a, b, h, s, 1, true); g.rotateY(Math.PI / s); g.scale(1, 1, sz); return g; };
  add(cyl(0.235, 0.18, 0.62, 4, 0.72), 0, 0, 1.18, 0); add(cyl(0.05, 0.235, 0.08, 4, 0.72), 0, 0, 1.53, 0);
  add(new THREE.SphereGeometry(0.115, 5, 3), 1, 0, 1.66, 0.01); { const h = new THREE.SphereGeometry(0.13, 5, 2, 0, Math.PI * 2, 0, Math.PI * 0.5); h.rotateX(-0.42); add(h, 2, 0, 1.678, -0.02); }
  for (const s of [-1, 1]) { add(cyl(0.06, 0.05, 0.27, 3), 0, s * 0.245, 1.33, 0, s); add(cyl(0.045, 0.036, 0.32, 3), 1, s * 0.25, 1.05, 0, s); add(cyl(0.095, 0.066, 0.88, 3), 3, s * 0.088, 0.45, 0); }
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['part', K, 1], ['arm', AR, 1], ['opt', new Array(K.length).fill(0), 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g;
}
function fanGeo(sit) {
  const P = [], N = [], K = [], AR = [];
  const add = (g, part, x, y, z, arm = 0, rx = 0) => { const q = g.index ? g.toNonIndexed() : g; if (rx) q.rotateX(rx); q.translate(x, y, z); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) { K.push(part); AR.push(arm); } };
  const cyl = (a, b, h, s, open, sz = 1) => { const g = new THREE.CylinderGeometry(a, b, h, s, 1, open); g.scale(1, 1, sz); return g; };
  const dy = sit ? -0.36 : 0;
  add(cyl(0.225, 0.17, 0.6, 6, true, 0.68), 0, 0, 1.17 + dy, 0); add(cyl(0.06, 0.225, 0.09, 6, true, 0.68), 0, 0, 1.515 + dy, 0);
  add(new THREE.SphereGeometry(0.115, 6, 4), 1, 0, 1.66 + dy, 0.01); { const h = new THREE.SphereGeometry(0.128, 6, 2, 0, Math.PI * 2, 0, Math.PI * 0.5); h.scale(1, 1.02, 1.04); h.rotateX(-0.42); add(h, 2, 0, 1.678 + dy, -0.02); }
  for (const s of [-1, 1]) { const a = cyl(0.058, 0.046, 0.27, 4, true); add(a, 0, s * 0.245, 1.33 + dy, 0, s); add(cyl(0.042, 0.034, 0.32, 4, true), 1, s * 0.25, 1.05 + dy, 0, s); }
  if (sit) for (const s of [-1, 1]) { add(cyl(0.085, 0.075, 0.44, 5, true), 3, s * 0.1, 0.52, 0.2, 0, Math.PI / 2); add(cyl(0.065, 0.055, 0.48, 5, true), 3, s * 0.1, 0.26, 0.42); }
  else for (const s of [-1, 1]) add(cyl(0.092, 0.062, 0.88, 4, true), 3, s * 0.088, 0.45, 0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(K, 1)); g.setAttribute('arm', new THREE.Float32BufferAttribute(AR, 1)); return g;
}
// persona detallada: hombros, cuello, codos, manos, rodillas y zapatos. opt: 1 pelo largo · 2 gorra · 3 bufanda en alto · 4 bufanda al cuello
// piezas: 0 camiseta · 1 piel · 2 pelo · 3 pantalón · 4 zapato · 5 rasgos · 6 color del club
function fanHD(sit, opts, face) {
  const P = [], N = [], K = [], AR = [], OP = [];
  const put = (g, part, arm = 0, opt = 0) => { const q = g.index ? g.toNonIndexed() : g; P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) { K.push(part); AR.push(arm); OP.push(opt); } };
  const loft = (R, s, part, arm = 0, opt = 0, x0 = 0) => { // anillos [y, rx, rz, z, x]
    const v = [], ix = []; for (const [y, a, b, z = 0, x = 0] of R) for (let i = 0; i < s; i++) { const t = (i + 0.5) / s * Math.PI * 2; v.push(x0 + x + Math.sin(t) * a, y, z + Math.cos(t) * b); }
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < s; i++) { const a = j * s + i, b = j * s + (i + 1) % s, c = a + s, d = b + s; if (R[0][0] > R[R.length - 1][0]) ix.push(a, c, b, b, c, d); else ix.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); put(g, part, arm, opt); };
  const d = sit ? -0.36 : 0, Y = (R) => R.map((r) => [r[0] + d, ...r.slice(1)]);
  loft(Y([[1.545, 0.05, 0.05, -0.01], [1.525, 0.1, 0.075, -0.01], [1.49, 0.185, 0.1, -0.005], [1.4, 0.215, 0.118], [1.2, 0.185, 0.118, 0.008], [1.02, 0.178, 0.12, 0.004], [0.89, 0.186, 0.128]]), 8, 0); loft(Y([[0.89, 0.186, 0.128], [0.885, 0.02, 0.02]]), 8, 3);
  loft(Y([[1.6, 0.05, 0.052, -0.004], [1.52, 0.058, 0.056, -0.01]]), 6, 1);
  loft(Y([[1.81, 0.02, 0.03, -0.005], [1.785, 0.074, 0.088, -0.005], [1.725, 0.093, 0.108, 0], [1.665, 0.09, 0.106, 0.006], [1.605, 0.07, 0.088, 0.016], [1.565, 0.036, 0.045, 0.034]]), 8, 1);
  { const n = new THREE.ConeGeometry(0.017, 0.055, 4); n.rotateX(-0.25); n.translate(0, 1.672 + d, 0.112); put(n, 1); }
  loft(Y([[1.838, 0.02, 0.025, -0.012], [1.81, 0.082, 0.094, -0.014], [1.755, 0.104, 0.112, -0.016], [1.72, 0.103, 0.1, -0.028], [1.64, 0.092, 0.07, -0.05], [1.59, 0.06, 0.05, -0.055]]), 8, 2);
  if (opts) { loft(Y([[1.76, 0.108, 0.09, -0.04], [1.6, 0.112, 0.07, -0.062], [1.42, 0.1, 0.045, -0.105], [1.36, 0.05, 0.02, -0.115]]), 6, 2, 0, 1);
    loft(Y([[1.86, 0.03, 0.035, -0.01], [1.835, 0.092, 0.105, -0.01], [1.745, 0.112, 0.122, -0.006]]), 8, 6, 0, 2); { const v = new THREE.CylinderGeometry(0.1, 0.105, 0.012, 7, 1, false, -1.35, 2.7); v.scale(1, 1, 1.35); v.translate(0, 1.752 + d, 0.07); put(v, 6, 0, 2); }
    { const s = new THREE.PlaneGeometry(0.92, 0.17, 6, 1); const p = s.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 0.05 * Math.cos(p.getX(i) * 3.4)); s.translate(0, 2.06, 0.13); put(s, 6, 0, 3); const b = s.clone(); b.rotateY(Math.PI); b.translate(0, 0, 0.25); put(b, 6, 0, 3); }
    loft(Y([[1.585, 0.075, 0.08, 0], [1.55, 0.098, 0.1, 0], [1.5, 0.1, 0.1, 0.005]]), 7, 6, 0, 4); { const b = new THREE.BoxGeometry(0.07, 0.36, 0.02); b.translate(0.05, 1.33 + d, 0.128); put(b, 6, 0, 4); } }
  if (face) { for (const s of [-1, 1]) { const e = new THREE.BoxGeometry(0.026, 0.014, 0.01); e.translate(s * 0.036, 1.693 + d, 0.1); put(e, 5); const b = new THREE.BoxGeometry(0.036, 0.009, 0.012); b.rotateZ(-s * 0.12); b.translate(s * 0.037, 1.718 + d, 0.1); put(b, 2); } const m = new THREE.BoxGeometry(0.042, 0.009, 0.01); m.translate(0, 1.622 + d, 0.099); put(m, 5); }
  for (const s of [-1, 1]) {
    loft(Y([[1.505, 0.03, 0.04], [1.475, 0.06, 0.062, 0, s * 0.006], [1.36, 0.062, 0.062, 0, s * 0.012], [1.255, 0.064, 0.062, 0, s * 0.02]]), 6, 0, s, 0, s * 0.2);
    loft(Y([[1.27, 0.042, 0.044, 0, 0.02 * s], [1.195, 0.041, 0.042, 0, 0.024 * s], [1.1, 0.038, 0.038, 0, 0.026 * s], [0.965, 0.026, 0.028, 0.004, 0.028 * s], [0.93, 0.024, 0.04, 0.006, 0.028 * s], [0.865, 0.02, 0.036, 0.012, 0.026 * s], [0.835, 0.008, 0.012, 0.014, 0.024 * s]]), 5, 1, s, 0, s * 0.2);
    if (sit) { const T = new THREE.CylinderGeometry(0.075, 0.088, 0.44, 7); T.rotateX(Math.PI / 2); T.translate(s * 0.1, 0.52, 0.2); put(T, 3); const c = new THREE.CylinderGeometry(0.068, 0.052, 0.46, 7); c.translate(s * 0.1, 0.28, 0.42); put(c, 3); const f = new THREE.BoxGeometry(0.085, 0.07, 0.24); f.translate(s * 0.1, 0.035, 0.47); put(f, 4); }
    else { loft([[0.93, 0.098, 0.118], [0.8, 0.09, 0.1, 0, s * 0.004], [0.47, 0.066, 0.072, 0.008, s * 0.012], [0.3, 0.064, 0.07, -0.006, s * 0.014], [0.07, 0.054, 0.062, -0.012, s * 0.016]], 6, 3, 0, 0, s * 0.092); loft([[0.095, 0.046, 0.06, -0.01], [0.055, 0.05, 0.1, 0.03], [0, 0.052, 0.128, 0.045]], 6, 4, 0, 0, s * 0.108); }
  }
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['part', K, 1], ['arm', AR, 1], ['opt', OP, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g;
}
// junta los vértices repetidos: el mismo muñeco con 3 a 4 veces menos cuentas por cuadro
function weld(g) {
  const ks = Object.keys(g.attributes), n = g.attributes.position.count, seen = new Map(), ix = [], keep = [];
  for (let i = 0; i < n; i++) { let h = ''; for (const k of ks) { const a = g.attributes[k]; for (let j = 0; j < a.itemSize; j++) h += Math.round(a.array[i * a.itemSize + j] * 2e3) + ','; } let v = seen.get(h); if (v === undefined) { v = keep.length; seen.set(h, v); keep.push(i); } ix.push(v); }
  const o = new THREE.BufferGeometry(), tri = []; for (let i = 0; i < ix.length; i += 3) if (ix[i] !== ix[i + 1] && ix[i + 1] !== ix[i + 2] && ix[i] !== ix[i + 2]) tri.push(ix[i], ix[i + 1], ix[i + 2]);
  for (const k of ks) { const a = g.attributes[k], s = a.itemSize, r = new Float32Array(keep.length * s); keep.forEach((i, m) => { for (let j = 0; j < s; j++) r[m * s + j] = a.array[i * s + j]; }); o.setAttribute(k, new THREE.BufferAttribute(r, s)); }
  o.setIndex(tri); return o;
}
const stand0 = once(() => { const g = fanGeo(false); g.setAttribute('opt', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.part.count), 1)); return weld(g); }), standLo = once(() => weld(fanLo())), standHD = once(() => weld(fanHD(false, true, true))), one0 = once(() => weld(fanHD(false, false, true))), sit0 = once(() => weld(fanHD(true, false, true)));
const paintM = once(() => { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.dispose = () => {}; return m; });
export function bystander(shirt, pants = '#2b3340', skin = '#c68642', sit = false, hair = '#1a1410') { // persona suelta (suplente, DT, vendedor, camarógrafo)
  const g = (sit ? sit0() : one0()).clone(), k = g.attributes.part, c = new Float32Array(k.count * 3), col = [mute(shirt), skin, hair, mute(pants), '#17181b', '#1c1310', mute(shirt)].map(lin); for (let i = 0; i < k.count; i++) col[k.getX(i)].toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(g, paintM()); m.castShadow = true; return m;
}
const SKIN = ['#e3b48a', '#d09a68', '#c68642', '#a86b3c', '#7d4a28'], HAIR = ['#14100d', '#1f1610', '#2b1c12', '#3b2716', '#0f0f12', '#8b8b8b', '#6b4423'], CIV = ['#3b4a60', '#6b7078', '#a8a294', '#d8d4c8', '#2a2c31', '#5b4636', '#48583f', '#7c3b36', '#c9b27a', '#8fa3b5'], PANT = ['#26324a', '#1c2330', '#3a4a66', '#4a4238', '#22242a', '#6b6250', '#54657e'];
// público: los más cercanos a la cancha llevan el modelo detallado y los de atrás el liviano
export function makeCrowd(pts, rng, teamPal, edge, hd = 420, mid = 900, pat = null) {
  const U = { uT: { value: 0 }, uCheer: { value: 0 }, uHype: { value: 0 }, uOla: { value: -99 } }, near = pts.map((p) => Math.max(Math.abs(p[0]) - edge[0], Math.abs(p[2]) - edge[1]));
  const ix = pts.map((_, i) => i).sort((a, b) => near[a] - near[b]), md = hd + mid, A = ix.slice(0, hd).map((i) => pts[i]), B = ix.slice(hd, md).map((i) => pts[i]), C = ix.slice(md).map((i) => pts[i]);
  // por sectores: así la tarjeta gráfica solo dibuja la tribuna que se está viendo
  const m = new THREE.Group(), SC = pts.length > 900 ? 14 : 1, share = {};
  for (const [L, geo] of [[A, standHD], [B, stand0], [C, standLo]]) {
    if (!L.length) continue; const S = Array.from({ length: SC }, () => []); for (const p of L) S[Math.min(SC - 1, Math.floor((Math.atan2(p[2] / edge[1] || 0, p[0] / edge[0] || 0) / (Math.PI * 2) + 0.5) * SC))].push(p);
    const base = {}, g = geo(); for (const k in g.attributes) base[k] = g.attributes[k].clone(); const bi = g.index.clone();
    for (const s of S) if (s.length) m.add(crowdMesh(s, rng, teamPal, edge, U, base, share, bi, pat));
  }
  let ch = 0; m.userData.tick = (t, dt, cheer, hype, ola) => { ch += ((cheer ? 1 : 0) - ch) * Math.min(1, dt * 5); U.uT.value = t % 1000; U.uCheer.value = ch; U.uHype.value = hype; U.uOla.value = ola; }; return m;
}
function crowdMesh(pts, rng, teamPal, edge, U, base, share, bi, pat) {
  const n = pts.length, ig = new THREE.InstancedBufferGeometry(); for (const k in base) ig.setAttribute(k, base[k]); ig.setIndex(bi);
  const S = new Float32Array(n * 3), S2 = new Float32Array(n * 3), SK = new Float32Array(n * 3), HR = new Float32Array(n * 3), PN = new Float32Array(n * 3), SD = new Float32Array(n * 4);
  const mat = share.mat || (share.mat = new THREE.MeshLambertMaterial({ color: '#ffffff' })), pick = (a) => a[Math.floor(rng() * a.length)];
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float part, arm, opt; attribute vec3 aS, aS2, aK, aH, aP; attribute vec4 aD; uniform float uT, uCheer, uHype, uOla; varying vec3 vC, vC2, vL; varying float vPt, vPart, vSh;
      vec2 rt(vec2 p, vec2 c, float a) { p -= c; float k = cos(a), q = sin(a); return c + vec2(p.x * k - p.y * q, p.x * q + p.y * k); }`)
      .replace('#include <beginnormal_vertex>', `float h1 = fract(aD.x * 13.73), h2 = fract(aD.x * 29.31 + aD.z * 7.7), ty = fract(aD.x * 5.17 + aD.y * 3.3);
      vec3 ip = instanceMatrix[3].xyz; float olaD = uOla < -90.0 ? -1.0 : cos(atan(ip.z, ip.x) - uOla), ola = smoothstep(0.85, 1.0, olaD);
      float go = clamp(uCheer * (1.5 - aD.y * 0.8), 0.0, 1.0), up = max(max(go, ola), max(step(0.95, aD.y), step(1.0 - uHype * 0.28, aD.y)));
      float bt = uT * (5.6 + aD.z * 1.6) + aD.x * 0.5, sw = sin(uT * (0.8 + aD.z * 0.6) + aD.x), be = sin(bt), side = h1 > 0.5 ? 1.0 : -1.0;
      // brazos: af adelante y arriba, as hacia afuera, bf codo. Cada quien festeja distinto
      float af = 0.06 + 0.05 * sw * arm, as = 0.13, bf = 0.28 + 0.06 * sw; if (h2 > 0.72) { af = 0.62; as = -0.18; bf = 1.55; } else if (h2 > 0.55) { af = 0.15; as = 0.2; bf = 1.0; }
      float uf, us, ub; if (ty < 0.3) { uf = 2.6; us = -0.34 + 0.24 * be; ub = 0.45 + 0.35 * be; } // las dos en alto
      else if (ty < 0.55) { float c = pow(0.5 + 0.5 * cos(bt * 1.35), 2.0); uf = 2.25; us = mix(-0.42, 0.13, c); ub = 0.55; } // palmas
      else if (ty < 0.78) { if (arm * side > 0.0) { uf = 2.35 + 0.42 * be; us = -0.12; ub = 0.95 - 0.75 * be; } else { uf = 0.3; us = 0.18; ub = 1.45; } } // un puño
      else if (ty < 0.9) { uf = 2.95; us = -0.36 + 0.07 * be; ub = 0.12; } // bufanda en alto
      else { uf = 1.3; us = -0.16; ub = 0.75; } // filmando con el celular
      float pr = up * smoothstep(0.0, 0.35, up); af = mix(af, uf, pr); as = mix(as, us, pr); bf = mix(bf, ub, pr);
      vec3 objectNormal = normal;
      if (abs(arm) > 0.5) { if (position.y < 1.2) objectNormal.zy = rt(objectNormal.zy, vec2(0.0), bf).xy; objectNormal.zy = rt(objectNormal.zy, vec2(0.0), af); objectNormal.xy = rt(objectNormal.xy, vec2(0.0), arm * as); }`)
      .replace('#include <begin_vertex>', `vec3 transformed = position;
      if (abs(arm) > 0.5) { if (position.y < 1.2) transformed.zy = rt(transformed.zy, vec2(0.0, 1.2), bf); transformed.zy = rt(transformed.zy, vec2(0.0, 1.46), af); transformed.xy = rt(transformed.xy, vec2(arm * 0.2, 1.46), arm * as); }
      if (opt > 0.5) { bool on = opt < 1.5 ? h1 < 0.3 : opt < 2.5 ? (h1 > 0.3 && h1 < 0.52) : opt < 3.5 ? (ty >= 0.78 && ty < 0.9 && up > 0.5) : (h2 < 0.24 || (ty >= 0.78 && ty < 0.9 && up <= 0.5)); if (!on) transformed = vec3(0.0, 1.3, 0.0); else if (opt > 2.5 && opt < 3.5) transformed += vec3(0.05 * be, 0.03 * sin(uT * 7.0 + position.x * 6.0 + aD.x), 0.05 * sin(uT * 5.0 + position.x * 5.0)); }
      float amp = go * (ty < 0.9 ? 1.0 : 0.15), hs = sin(bt * 1.12), cr = max(0.0, -hs) * amp + 0.35 * abs(sin(uT * 2.6 + aD.x)) * uHype * step(0.5, aD.z), y0 = transformed.y; // flexiona, salta y cae
      transformed.y -= cr * 0.15 * smoothstep(0.0, 0.9, y0); transformed.z += cr * 0.16 * sin(clamp(y0 / 0.9, 0.0, 1.0) * 3.1416) + (cr * 0.14 - 0.03) * smoothstep(0.9, 1.7, y0);
      transformed.x += (sw * 0.035 + 0.05 * go * sin(bt * 0.5)) * smoothstep(0.0, 1.5, y0); if (y0 > 1.52 && abs(arm) < 0.5 && opt < 2.9) { transformed.xz = rt(transformed.xz, vec2(0.0), 0.45 * sin(uT * (0.35 + aD.w * 0.3) + aD.x * 3.0) * (1.0 - up)); }
      transformed.y += max(0.0, hs) * 0.27 * amp + ola * 0.2;
      vC = part < 0.5 ? aS : part < 1.5 ? aK : part < 2.5 ? aH : part < 3.5 ? aP : part < 4.5 ? (h2 < 0.35 ? vec3(0.6) : vec3(0.02)) : part < 5.5 ? vec3(0.012, 0.007, 0.005) : aS2;
      vC2 = aS2; vL = position; vPt = aD.w; vPart = part; vSh = abs(arm) > 0.5 ? 0.0 : 1.0; if (part > 5.5) { vC = aS; vC2 = aS2; } else if (part > 2.5 && part < 3.5) vC2 = h1 > 0.72 ? aK : aP;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC, vC2, vL; varying float vPt, vPart, vSh;').replace('#include <map_fragment>', `vec3 k = vC;
      if (vPart < 0.5) { if (vPt > 0.8) k = fract(vL.x * 7.0) < 0.5 ? vC : vC2; else if (vPt > 0.66) k = fract(vL.y * 6.0) < 0.5 ? vC : vC2; else if (vPt > 0.5 && vL.y > 1.4) k = vC2; else if (vPt > 0.4 && abs(vL.y - 1.28) < 0.05 && vSh > 0.5) k = vC2;
        k *= (0.7 + 0.3 * smoothstep(0.85, 1.4, vL.y)) * (0.93 + 0.07 * sin(vL.x * 34.0 + vL.y * 21.0)); }
      else if (vPart > 5.5) { if (fract(vL.x * 6.0 + vL.y * 3.0) > 0.5) k = vC2; }
      else if (vPart > 2.5 && vPart < 3.5) k = (vL.y < 0.5 ? vC2 : vC) * (0.62 + 0.38 * smoothstep(0.0, 0.9, vL.y) + 0.06 * sin(vL.y * 40.0));
      else if (vPart > 0.5 && vPart < 1.5 && vL.y > 1.5) k *= 0.72 + 0.28 * smoothstep(1.5, 1.66, vL.y);
      diffuseColor.rgb *= k;`);
  };
  mat.customProgramCacheKey = () => 'publico';
  const m = new THREE.InstancedMesh(ig, mat, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), po = new THREE.Vector3();
  pts.forEach((p, i) => {
    const ox = Math.abs(p[0]) - edge[0], oz = Math.abs(p[2]) - edge[1], ry = (p[3] ?? (oz > ox ? (p[2] > 0 ? Math.PI : 0) : (p[0] > 0 ? -Math.PI / 2 : Math.PI / 2))) + (rng() - 0.5) * 0.5, h = (rng() < 0.07 ? 0.72 : 0.9) + rng() * 0.13, w = 0.88 + rng() * 0.24;
    M.compose(po.set(p[0], p[1] - 0.42, p[2]), q.setFromAxisAngle(up, ry), sc.set(h * w, h, h * (w * 0.6 + 0.4))); m.setMatrixAt(i, M);
    const team = rng() < 0.62, k = 0.72 + rng() * 0.3; let a = team ? pick(teamPal) : pick(CIV); if (pat && (team || i % 5)) a = pat(p[0], p[1], p[2]); // mosaico: casi todos llevan el color de su sector
    lin(mute(a, 0.85, 0.9)).multiplyScalar(k).toArray(S, i * 3); lin(mute(team ? teamPal[2] : pick(CIV), 0.85, 0.9)).multiplyScalar(k).toArray(S2, i * 3); lin(pick(SKIN)).multiplyScalar(0.9).toArray(SK, i * 3); lin(pick(HAIR)).toArray(HR, i * 3); lin(pick(PANT)).multiplyScalar(0.7 + rng() * 0.4).toArray(PN, i * 3); SD.set([rng() * 6.28, rng(), rng(), rng()], i * 4);
  });
  for (const [k, a, z] of [['aS', S, 3], ['aS2', S2, 3], ['aK', SK, 3], ['aH', HR, 3], ['aP', PN, 3], ['aD', SD, 4]]) ig.setAttribute(k, new THREE.InstancedBufferAttribute(a, z));
  m.computeBoundingSphere(); m.boundingSphere.radius += 1.2; return m;
}

/* ---------- filtro de imagen ---------- */
export const FILTERS = {
  retro: { name: 'Clásico PS2', sat: 0.84, con: 1.07, bri: 1.0, warm: 0.012, vig: 0.3, bloom: 0.3, sharp: 0.25, grain: 0.012 },
  tv: { name: 'Transmisión TV', sat: 1.04, con: 1.12, bri: 1.02, warm: -0.012, vig: 0.2, bloom: 0.38, sharp: 0.5, grain: 0 },
  vivo: { name: 'Colores vivos', sat: 1.22, con: 1.06, bri: 1.04, warm: 0.006, vig: 0.12, bloom: 0.32, sharp: 0.3, grain: 0 },
  off: { name: 'Sin filtro' },
};
let cur = 'retro'; export function setFilter(f) { cur = FILTERS[f] ? f : 'retro'; return FILTERS[cur].name; } export const getFilter = () => cur;
const PLAIN = { sat: 1, con: 1, bri: 1, warm: 0, vig: 0, bloom: 0, sharp: 0, grain: 0 };
let post = null, msaa = 2; export function setSmooth(n) { if (n === msaa) return; msaa = n; if (post) { post.main.dispose(); post.main.samples = n; } }
function mkPost() {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; const sc = new THREE.Scene(); sc.add(quad); const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', sm = (fs, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, ...o });
  const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }), T = (v = null) => ({ value: v });
  const bright = sm('uniform sampler2D t; varying vec2 vUv; void main(){ vec3 c = min(texture2D(t, vUv).rgb, vec3(6.0)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.85, 1.7, l), 1.0); }', { t: T() }, { toneMapped: false });
  const blur = sm('uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227; c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * 0.316; c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * 0.07; gl_FragColor = vec4(c, 1.0); }', { t: T(), d: T(new THREE.Vector2()) }, { toneMapped: false });
  const fin = sm(`uniform sampler2D t, b; uniform vec2 px; uniform float sat, con, bri, warm, vig, bloom, sharp, grain, time; varying vec2 vUv;
    void main(){ vec3 c = texture2D(t, vUv).rgb; vec3 n = (texture2D(t, vUv + vec2(px.x, 0.0)).rgb + texture2D(t, vUv - vec2(px.x, 0.0)).rgb + texture2D(t, vUv + vec2(0.0, px.y)).rgb + texture2D(t, vUv - vec2(0.0, px.y)).rgb) * 0.25;
      c = max(c + clamp(c - n, -0.25, 0.25) * sharp, 0.0) + texture2D(b, vUv).rgb * bloom; gl_FragColor = vec4(c * bri, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 g = gl_FragColor.rgb; float l = dot(g, vec3(0.299, 0.587, 0.114)); g = mix(vec3(l), g, sat); g = (g - 0.45) * con + 0.45; g += vec3(warm, warm * 0.3, -warm) * (0.4 + l);
      vec2 q = vUv - 0.5; g *= 1.0 - vig * smoothstep(0.28, 0.85, length(q)); g += (fract(sin(dot(vUv * 917.0 + time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * grain; gl_FragColor.rgb = clamp(g, 0.0, 1.0); }`,
    { t: T(), b: T(), px: T(new THREE.Vector2()), sat: T(1), con: T(1), bri: T(1), warm: T(0), vig: T(0), bloom: T(0), sharp: T(0), grain: T(0), time: T(0) });
  return { quad, sc, cam, main: rt({ depthBuffer: true, samples: msaa }), a: rt(), b: rt(), bright, blur, fin, w: 0, h: 0 };
}
const sz = new THREE.Vector2();
// prepara los programas de la tarjeta gráfica sin trabar la página (se usa en la pantalla de carga)
export async function precompile(renderer, scene, camera, allow) {
  const old = renderer.getRenderTarget(); let p = null;
  try { if (allow && cur !== 'off') { if (!post) post = mkPost(); renderer.setRenderTarget(post.main); } p = renderer.compileAsync(scene, camera); } finally { renderer.setRenderTarget(old); }
  await p;
}
export function present(renderer, scene, camera, allow = true) {
  // la pantalla ya no se suaviza dos veces: con filtro lo hace 'main'; en baja, el propio lienzo
  const plain = cur === 'off'; if (!allow || (plain && renderer.getContext().getContextAttributes().antialias)) { renderer.info.autoReset = true; renderer.render(scene, camera); return; }
  if (!post) post = mkPost(); const p = post, F = plain ? PLAIN : FILTERS[cur]; renderer.getDrawingBufferSize(sz);
  if (sz.x !== p.w || sz.y !== p.h) { p.w = sz.x; p.h = sz.y; p.main.setSize(p.w, p.h); const a = Math.max(2, p.w >> 2), b = Math.max(2, p.h >> 2); p.a.setSize(a, b); p.b.setSize(a, b); }
  renderer.info.autoReset = false; renderer.info.reset();
  const pass = (m, to) => { p.quad.material = m; renderer.setRenderTarget(to); renderer.render(p.sc, p.cam); }, sh = renderer.shadowMap.autoUpdate;
  renderer.setRenderTarget(p.main); renderer.render(scene, camera); renderer.shadowMap.autoUpdate = false;
  if (!plain) { p.bright.uniforms.t.value = p.main.texture; pass(p.bright, p.a); }
  if (!plain) for (let i = 0; i < 2; i++) { const k = 1 + i * 1.6; p.blur.uniforms.t.value = p.a.texture; p.blur.uniforms.d.value.set(k / p.a.width, 0); pass(p.blur, p.b); p.blur.uniforms.t.value = p.b.texture; p.blur.uniforms.d.value.set(0, k / p.a.height); pass(p.blur, p.a); }
  const u = p.fin.uniforms; u.t.value = p.main.texture; u.b.value = p.a.texture; u.px.value.set(1 / p.w, 1 / p.h); for (const k of ['sat', 'con', 'bri', 'warm', 'vig', 'bloom', 'sharp', 'grain']) u[k].value = F[k]; u.time.value = (performance.now() / 1000) % 10; pass(p.fin, null); renderer.shadowMap.autoUpdate = sh;
}
