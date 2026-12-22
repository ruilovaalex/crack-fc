// Jugador realista estilo futbol de PS2 (proporciones reales, ropa holgada, sombreado suave). Todo pintado en UNA textura por jugador
// (como en esa época) y una malla por articulación. Los pivotes (cadera, rodilla, hombro, codo, cabeza) los mueve animFig en render.js.
import * as THREE from '../../vendor/three.module.js';
export const HAIR_NAMES = ['Rapado', 'Corto', 'Raya', 'Volumen', 'Flequillo', 'Bob', 'Melena', 'Largo', 'Cola', 'Cresta', 'Afro', 'Rastas'];
export const PATTERNS = ['liso', 'aros', 'rayas', 'mitades', 'franja', 'hombros'];
const fc = new Map(); export function flat(c) { if (!fc.has(c)) fc.set(c, new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.85 })); return fc.get(c); }
const sst = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2;
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

/* ---------- geometría ---------- */
const ringPt = (R, a) => { const [y, f, b, w, cx = 0, cz = 0, q = 2] = R, s = Math.sin(a), c = Math.cos(a), e = 2 / q; return [cx + Math.sign(s) * Math.abs(s) ** e * (s > 0 ? f : b), y, cz + Math.sign(c) * Math.abs(c) ** e * w]; };
// anillos [y, delante, detrás, ancho, cx, cz, cuadratura] -> triángulos sueltos con uv 0..1 (v=0 arriba; u=.25 es el frente)
function loft(rings, seg = 8, capT = true, capB = true) {
  const P = [], U = [], n = rings.length, y0 = rings[0][0], H = rings[n - 1][0] - y0, pt = (r, i) => ringPt(rings[r], (i % seg) / seg * TAU), uv = (r, i) => [i / seg, (rings[r][0] - y0) / H];
  const tri = (a, b, c) => { for (const [r, i] of [a, b, c]) { P.push(...pt(r, i)); U.push(...uv(r, i)); } };
  for (let r = 0; r < n - 1; r++) for (let i = 0; i < seg; i++) { tri([r, i], [r + 1, i], [r, i + 1]); tri([r, i + 1], [r + 1, i], [r + 1, i + 1]); }
  for (const [on, r] of [[capT, 0], [capB, n - 1]]) if (on) { const [y, , , , cx = 0, cz = 0] = rings[r]; for (let i = 0; i < seg; i++) { const a = [pt(r, i), uv(r, i)], b = [pt(r, i + 1), uv(r, i + 1)], o = [[cx, y, cz], [(i + 0.5) / seg, uv(r, 0)[1]]]; for (const [p, u] of r ? [o, b, a] : [o, a, b]) { P.push(...p); U.push(...u); } } }
  return mk(P, U);
}
function mk(P, U) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g; }
const prim = (g) => { const n = g.index ? g.toNonIndexed() : g, u = n.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); return n; };
// normales a medio camino entre suaves y por cara: se notan los polígonos sin verse "de cartón"
function halfNormals(g, k) {
  const p = g.attributes.position, m = new Map(), F = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), N = new Float32Array(p.count * 3), key = (i) => `${Math.round(p.getX(i) * 2000)},${Math.round(p.getY(i) * 2000)},${Math.round(p.getZ(i) * 2000)}`;
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); const n = b.clone().cross(c); F.push(n.clone().normalize()); for (let j = 0; j < 3; j++) { const q = key(i + j); m.set(q, (m.get(q) || new THREE.Vector3()).add(n)); } }
  for (let i = 0; i < p.count; i++) { const f = F[(i / 3) | 0], s = m.get(key(i)).clone().normalize().multiplyScalar(1 - k).addScaledVector(f, k); if (s.lengthSq() < 1e-6) s.copy(f); s.normalize(); N.set([s.x, s.y, s.z], i * 3); }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}

/* ---------- textura única (atlas 1024x512) ---------- */
const A = { kit: [0, 0, 512, 320], shorts: [0, 320, 256, 192], hip: [0, 325, 256, 90], sock: [256, 320, 256, 192], head: [512, 0, 512, 256], hair: [512, 256, 128, 128], arm: [640, 256, 128, 128], leg: [768, 256, 128, 128], hand: [896, 256, 128, 128], sleeve: [512, 384, 128, 128], boot: [640, 384, 128, 128] };
const SW = {}; ['trim', 'sole', 'dark', 'skin', 'band', 'wrist', 'glove', 'gold', 'tie'].forEach((k, i) => { SW[k] = [768 + (i % 4) * 64, 384 + ((i / 4) | 0) * 42, 64, 42]; }); Object.assign(A, SW);
const HY0 = 0.165, HH = 0.335; // rango vertical de la cabeza en la textura
function paint(o, look) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const x = cv.getContext('2d');
  const reg = (k, fn) => { const [X, Y, W, H] = A[k]; x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.translate(X, Y); fn(W, H); x.restore(); };
  const fill = (c, W, H) => { x.fillStyle = c; x.fillRect(0, 0, W, H); };
  const soft = (X, Y, rx, ry, c, rot = 0) => { x.save(); x.translate(X, Y); x.rotate(rot); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, c); g.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); };
  const lum = new THREE.Color(look.skin || '#c68642').getHSL({}).l, S = (a) => `rgba(20,5,10,${a})`, L = (a) => `rgba(255,240,215,${a})`, LS = (a) => `rgba(255,215,175,${a * (lum < 0.4 ? 0.45 : 0.75)})`;
  const grime = (W, H, n, a) => { for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? S(a) : L(a); x.fillRect((i * 73) % W, (i * 41) % H, 3, 2); } };
  const sides = (W, H, a) => { for (const u of [0, 0.5, 1]) soft(u * W, H / 2, W * 0.13, H * 0.8, S(a)); };
  const mute = (c) => { const h = {}; const k = new THREE.Color(c); k.getHSL(h); return '#' + k.setHSL(h.h, h.s * 0.92, h.l * 0.8 + 0.01).getHexString(); }; o = { ...o, jersey: mute(o.jersey), jersey2: mute(o.jersey2 || '#fff'), shorts: mute(o.shorts), socks: mute(o.socks || '#f2f2f2') }; if (o.sleeveC) o.sleeveC = mute(o.sleeveC);
  const J = o.jersey, J2 = o.jersey2, skin = look.skin || '#c68642', hc = look.hairC || '#1a1a1a';
  // ---- camiseta con pecho, abdominales y pliegues pintados
  reg('kit', (W, H) => {
    fill(J, W, H); x.fillStyle = J2;
    if (o.pattern === 'rayas') for (let i = 0; i < 16; i += 2) x.fillRect((i + 0.5) * W / 16, 0, W / 16, H);
    if (o.pattern === 'aros') for (let i = 1; i < 7; i += 2) x.fillRect(0, i * H / 7, W, H / 7);
    if (o.pattern === 'mitades') x.fillRect(W * 0.25, 0, W / 2, H);
    if (o.pattern === 'hombros') x.fillRect(0, 0, W, H * 0.24);
    if (o.pattern === 'franja') { x.save(); x.translate(W * 0.25, H * 0.55); x.rotate(-0.8); x.fillRect(-250, -24, 500, 48); x.restore(); }
    sides(W, H, 0.5);
    for (const s of [-1, 1]) { // caida de la tela: pecho suave, axilas y pliegues largos
      soft((0.25 + s * 0.055) * W, H * 0.3, 40, 40, L(0.13)); soft((0.25 + s * 0.07) * W, H * 0.47, 34, 16, S(0.16), s * -0.15); soft((0.75 + s * 0.06) * W, H * 0.27, 34, 34, L(0.12)); soft((0.75 + s * 0.04) * W, H * 0.45, 12, 50, S(0.14), s * 0.35);
      for (const [du, v, ry, r, a] of [[0.115, 0.42, 40, 0.75, 0.3], [0.1, 0.56, 46, 0.55, 0.26], [0.06, 0.78, 50, 0.3, 0.24], [0.13, 0.82, 44, 0.2, 0.28], [0.025, 0.86, 40, -0.12, 0.18]]) for (const c of [0.25, 0.75]) { soft((c + s * du) * W, H * v, 6, ry, S(a), s * r); soft((c + s * du) * W + s * 10, H * v, 7, ry * 0.9, L(a * 0.45), s * r); }
    }
    soft(W * 0.75, H * 0.4, 5, 70, S(0.12)); { const g = x.createLinearGradient(0, H * 0.7, 0, H); g.addColorStop(0, S(0)); g.addColorStop(1, S(0.22)); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    const nc = o.numCol || J2; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    const T = (s, u, v, z) => { x.font = `${z > 60 ? '400' : '700'} ${z}px ${z > 60 ? 'Impact' : '"Arial Narrow", Arial'}`; x.lineWidth = z > 60 ? 5 : 2.5; x.strokeStyle = o.numEdge || 'rgba(0,0,0,.8)'; x.strokeText(s, u * W, v * H); x.fillStyle = nc; x.fillText(s, u * W, v * H); };
    if (o.num) { x.save(); x.translate(W * 0.75, 0); x.scale(0.92, 1); x.translate(-W * 0.75, 0); T(String(o.num), 0.75, 0.47, 104); x.restore(); T(String(o.num), 0.2, 0.33, 20); }
    if (o.name) T(o.name, 0.75, 0.245, 20);
    if (o.num) { x.save(); x.translate(W * 0.302, H * 0.33); x.scale(0.8, 0.8); x.beginPath(); x.moveTo(-9, -11); x.lineTo(9, -11); x.lineTo(9, 2); x.lineTo(0, 13); x.lineTo(-9, 2); x.closePath(); x.fillStyle = '#f5c542'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#1b1b1b'; x.stroke(); x.restore(); T('CRACK', 0.25, 0.47, 24); }
    x.fillStyle = S(0.35); x.fillRect(0, H - 7, W, 2); grime(W, H, 120, 0.03);
  });
  reg('sleeve', (W, H) => { fill(o.sleeveC || J, W, H); if (o.pattern === 'aros') { x.fillStyle = J2; x.fillRect(0, H * 0.45, W, H * 0.22); } sides(W, H, 0.4); soft(W * 0.5, H * 0.3, 60, 30, L(0.18)); soft(W * 0.3, H * 0.72, 30, 7, S(0.3), 0.3); soft(W * 0.75, H * 0.66, 30, 7, S(0.3), -0.3); x.fillStyle = J2; x.fillRect(0, H * 0.88, W, H); });
  reg('shorts', (W, H) => { fill(o.shorts, W, H); sides(W, H, 0.38); for (const [u, r] of [[0.12, 0.3], [0.25, 0], [0.38, -0.3], [0.65, 0.25], [0.85, -0.25]]) { soft(u * W, H * 0.55, 6, 70, S(0.28), r); soft(u * W + 11, H * 0.55, 7, 60, L(0.14), r); } x.fillStyle = mix(o.shorts, o.shorts === J ? J2 : J, 1); x.fillRect(0, H * 0.92, W, H); });
  reg('sock', (W, H) => { const c = o.socks || '#f2f2f2'; fill(c, W, H); sides(W, H, 0.4); for (let i = 0; i < 24; i++) { x.fillStyle = S(0.1); x.fillRect(i * W / 24, H * 0.2, 2, H); } soft(W * 0.75, H * 0.35, 40, 50, L(0.15)); x.fillStyle = c === J ? J2 : J; x.fillRect(0, 0, W, H * 0.14); x.fillStyle = c; x.fillRect(0, H * 0.055, W, H * 0.03); });
  // ---- piel con músculo pintado
  const limb = (k, spots) => reg(k, (W, H) => { fill(skin, W, H); sides(W, H, 0.3); x.globalAlpha = 0.6; for (const [u, v, rx, ry, c, r] of spots) soft(u * W, v * H, rx, ry, c, r); });
  limb('arm', [[0.25, 0.22, 20, 22, L(0.3)], [0.25, 0.42, 24, 7, S(0.38)], [0.12, 0.25, 5, 26, S(0.32)], [0.38, 0.25, 5, 26, S(0.32)], [0.75, 0.2, 16, 26, L(0.18)], [0.75, 0.48, 18, 6, S(0.3)], [0.2, 0.66, 14, 24, L(0.24)], [0.34, 0.7, 5, 30, S(0.28), 0.2], [0.7, 0.68, 14, 22, L(0.15)]]);
  limb('leg', [[0.17, 0.25, 12, 34, L(0.26)], [0.33, 0.25, 12, 34, L(0.26)], [0.25, 0.25, 4, 36, S(0.34)], [0.25, 0.72, 15, 13, L(0.34)], [0.25, 0.87, 18, 6, S(0.42)], [0.25, 0.54, 20, 6, S(0.36)], [0.75, 0.3, 5, 40, S(0.25)], [0.75, 0.72, 20, 8, S(0.3)]]);
  reg('hand', (W, H) => { const c = o.keeper || GL[look.glove | 0] ? (o.gloveC || GL[look.glove | 0] || '#f4f4f4') : skin; fill(c, W, H); sides(W, H, 0.25); x.strokeStyle = S(0.6); x.lineWidth = 3; for (const u of [0, 0.5]) for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo((u + 0.4 + i * 0.07) % 1 * W, H * 0.55); x.lineTo((u + 0.4 + i * 0.07) % 1 * W, H); x.stroke(); } soft(W * 0.5, H * 0.5, 40, 6, S(0.35)); soft(W, H * 0.5, 40, 6, S(0.35)); soft(0, H * 0.5, 40, 6, S(0.35)); });
  reg('boot', (W, H) => { const c = SHOE[look.shoe | 0] || look.boots || '#111'; fill(c, W, H); soft(W * 0.25, H * 0.3, 26, 30, L(0.35)); soft(W * 0.75, H * 0.6, 40, 50, S(0.35)); x.strokeStyle = '#fff'; x.lineWidth = 4; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(W * 0.2, H * (0.22 + i * 0.12)); x.lineTo(W * 0.3, H * (0.25 + i * 0.12)); x.stroke(); } x.lineWidth = 7; x.strokeStyle = look.stripe || '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(W * (0.25 + s * 0.27), H * 0.3); x.quadraticCurveTo(W * (0.25 + s * 0.2), H * 0.95, W * (0.25 + s * 0.09), H * 0.62); x.stroke(); } x.fillStyle = S(0.35); x.fillRect(0, H * 0.9, W, H); });
  // ---- pelo: mechones pintados
  reg('hair', (W, H) => { fill(hc, W, H); for (let i = 0; i < 90; i++) { x.strokeStyle = i % 3 ? 'rgba(0,0,0,.2)' : 'rgba(255,225,190,.13)'; x.lineWidth = 1 + i % 3; const a = (i * 47) % W, b = (i * 29) % H; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 5, b + 16, a - 3, b + 34); x.stroke(); } });
  // ---- cara pintada
  reg('head', (W, H) => {
    const V = (y) => (HY0 - y) / HH * H, cx = W * 0.25, dark = mix(skin, '#1c0a08', 0.62), mid = mix(skin, '#5a1f14', 0.45);
    fill(skin, W, H); const hk = hairKind(look);
    if (hk !== 'rapado') for (const s of [-1, 1]) soft(cx + s * W * 0.235, V(0.075), W * 0.115, 50, new THREE.Color(hc).getStyle().replace('rgb(', 'rgba(').replace(')', ',.95)')); // degradado en las sienes
    if (hk !== 'rapado') { x.fillStyle = hc; x.fillRect(W * 0.5, 0, W * 0.5, V(-0.015)); soft(W * 0.75, V(-0.02), W * 0.26, 26, new THREE.Color(hc).getStyle().replace('rgb(', 'rgba(').replace(')', ',.9)')); }
    else soft(cx, 0, W * 0.8, V(0.075), new THREE.Color(hc).getStyle().replace('rgb(', 'rgba(').replace(')', ',.4)'));
    soft(cx, V(-0.16), W * 0.25, 40, S(0.45)); // bajo el mentón
    for (const s of [-1, 1]) {
      const ex = cx + s * 33, ey = V(0.022);
      soft(ex, ey - 2, 30, 20, S(0.42)); soft(cx + s * 52, V(-0.028), 26, 15, LS(0.32), s * -0.4); soft(cx + s * 56, V(-0.066), 15, 32, S(0.24), s * 0.45); // cuenca, pómulo, mejilla
      soft(cx + s * 12, V(0.0), 6, 26, S(0.4)); // costado de la nariz
      x.save(); x.translate(ex, ey); x.scale(s * 0.86, 0.82); // ojo
      x.beginPath(); x.moveTo(-17, 5); x.quadraticCurveTo(-4, -13, 18, -5); x.quadraticCurveTo(8, 10, -17, 5); x.closePath(); x.fillStyle = '#f3efe6'; x.fill(); x.save(); x.clip(); x.fillStyle = S(0.3); x.fillRect(-20, -12, 40, 7);
      x.fillStyle = look.eye || '#3b2212'; x.beginPath(); x.arc(-1, -1, 7.6, 0, 7); x.fill(); x.fillStyle = '#070404'; x.beginPath(); x.arc(-1, -1, 4, 0, 7); x.fill(); x.restore();
      x.fillStyle = '#fff'; x.fillRect(1, -5, 3, 3);
      x.strokeStyle = '#130807'; x.lineWidth = 3.6; x.beginPath(); x.moveTo(-18, 5); x.quadraticCurveTo(-4, -14, 20, -6); x.stroke(); x.lineWidth = 1.5; x.strokeStyle = dark; x.beginPath(); x.moveTo(-16, 6); x.quadraticCurveTo(6, 12, 19, -4); x.stroke();
      x.fillStyle = hk === 'rapado' ? mix(hc, '#000', 0.2) : mix(hc, '#000', 0.3); x.beginPath(); x.moveTo(-23, -10); x.lineTo(-20, -19); x.lineTo(12, -25); x.lineTo(25, -14); x.lineTo(10, -17.5); x.closePath(); x.fill(); // ceja en ángulo
      x.restore();
    }
    soft(cx, V(0.06), 34, 14, L(0.22)); soft(cx, V(0.0), 4, 32, L(0.4)); soft(cx, V(-0.044), 18, 6, S(0.55)); x.fillStyle = dark; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 7.5, V(-0.038), 4, 2.4, s * 0.3, 0, 7); x.fill(); }
    if (look.beard) { // barba cerrada, candado o bigote
      const hb = new THREE.Color(hc).getStyle().replace('rgb(', 'rgba(');
      if (look.beard === 2) { x.fillStyle = hb.replace(')', ',.82)'); x.beginPath(); x.moveTo(cx - 104, V(0.02)); x.quadraticCurveTo(cx - 74, V(-0.05), cx - 34, V(-0.056)); x.quadraticCurveTo(cx, V(-0.05), cx + 34, V(-0.056)); x.quadraticCurveTo(cx + 74, V(-0.05), cx + 104, V(0.02)); x.lineTo(cx + 104, V(-0.09)); x.quadraticCurveTo(cx + 60, H, cx, H); x.quadraticCurveTo(cx - 60, H, cx - 104, V(-0.09)); x.closePath(); x.fill(); x.fillStyle = skin; x.beginPath(); x.ellipse(cx, V(-0.083), 27, 12, 0, 0, 7); x.fill(); }
      if (look.beard === 1) { x.strokeStyle = hb.replace(')', ',.9)'); x.lineWidth = 9; x.beginPath(); x.ellipse(cx, V(-0.09), 30, 24, 0, 0, 7); x.stroke(); }
      if (look.beard === 3) { x.fillStyle = hb.replace(')', ',.95)'); x.beginPath(); x.moveTo(cx - 32, V(-0.066)); x.quadraticCurveTo(cx, V(-0.04), cx + 32, V(-0.066)); x.quadraticCurveTo(cx, V(-0.06), cx - 32, V(-0.066)); x.fill(); }
    }
    // boca seria con labios
    x.fillStyle = mid; x.beginPath(); x.moveTo(cx - 24, V(-0.082)); x.quadraticCurveTo(cx - 8, V(-0.071), cx, V(-0.075)); x.quadraticCurveTo(cx + 8, V(-0.071), cx + 24, V(-0.082)); x.quadraticCurveTo(cx, V(-0.1), cx - 24, V(-0.082)); x.fill();
    soft(cx, V(-0.09), 14, 4, L(0.35)); x.strokeStyle = '#260c0a'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 27, V(-0.083)); x.quadraticCurveTo(cx - 6, V(-0.08), cx, V(-0.083)); x.quadraticCurveTo(cx + 8, V(-0.08), cx + 28, V(-0.079)); x.stroke();
    soft(cx, V(-0.103), 20, 5, S(0.4)); soft(cx, V(-0.125), 16, 10, L(look.beard === 2 ? 0 : 0.2)); grime(W, H, 60, 0.03);
  });
  const sw = { trim: J2, sole: '#ececec', dark: '#17171a', skin, band: BAND[look.band | 0] || look.accC || '#fff', wrist: WR[look.wrist | 0] || '#fff', glove: '#fff', gold: '#f5c542', tie: look.accC || '#e11d48' };
  for (const k in sw) reg(k, (W, H) => { fill(sw[k], W, H); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t;
}
const SHOE = [null, '#f5c542', '#d9dee5', '#39ff14', '#ff2fb0', '#ff5a1f', '#7dd3fc'], BAND = [null, '#e11d48', '#2563eb', '#facc15', '#111111', '#f5c542'], GL = [null, '#111111', '#f8fafc', '#dc2626', '#f5c542'], WR = [null, '#f8fafc', '#111111', '#facc15'];
const hairKind = (l) => typeof l.hair === 'string' ? l.hair : ['rapado', 'corto', 'raya', 'puntas', 'flequillo', 'bob', 'melena', 'largo', 'cola', 'cresta', 'rizos', 'rastas'][Math.max(0, Math.round(l.hair ?? 1)) % 12];

/* ---------- cabeza ---------- */
const HR = [[0.16, 0.03, 0.04, 0.03, -0.01], [0.142, 0.075, 0.085, 0.07, -0.008], [0.1, 0.106, 0.118, 0.096, 0, 0, 2.2], [0.056, 0.117, 0.126, 0.103, 0, 0, 2.4], [0.04, 0.121, 0.127, 0.104, 0, 0, 2.5], [0.016, 0.109, 0.125, 0.104, 0, 0, 2.5], [-0.028, 0.113, 0.114, 0.107, 0, 0, 2.4], [-0.066, 0.113, 0.092, 0.099, 0, 0, 2.4], [-0.105, 0.114, 0.07, 0.096, 0, 0, 2.6], [-0.138, 0.11, 0.042, 0.076, 0, 0, 2.7], [-0.156, 0.08, 0.025, 0.05, 0.008, 0, 2.4]];
const hUV = (p) => { let a = Math.atan2(p[0], p[2]); if (a < 0) a += TAU; return [a / TAU, (HY0 - p[1]) / HH]; };
const hAt = (a, y, off) => { let i = 0; while (i < HR.length - 2 && HR[i + 1][0] > y) i++; const A0 = HR[i], B = HR[i + 1], t = Math.min(1, Math.max(0, (A0[0] - y) / (A0[0] - B[0]))), R = [0, 1, 2, 3, 4, 5, 6].map((k) => { const d = k === 6 ? 2 : 0; return (A0[k] ?? d) * (1 - t) + (B[k] ?? d) * t; }), p = ringPt(R, a), l = Math.hypot(p[0], p[2]) || 1; return [p[0] * (1 + off / l), y, p[2] * (1 + off / l)]; };
function hairCap(line, vol, seg = 16, rows = 4) { // casco de pelo que nace en la línea del pelo (con grosor)
  const P = [], U = [], pt = (r, i) => { const a = (i % seg) / seg * TAU, y0 = line(a); if (r > rows) return hAt(a, y0 - 0.004, -0.008); const t = r / rows, y = 0.15 * (1 - t) + y0 * t, o = vol(a, t, i % seg), p = hAt(a, y, r ? o : -0.02); p[1] += o * (1 - t) ** 0.7; return p; };
  const tri = (...c) => { for (const [r, i] of c) { P.push(...pt(r, i)); U.push(i / seg * 2 % 1.0001, Math.min(1, r / (rows + 1))); } };
  for (let r = 0; r <= rows; r++) for (let i = 0; i < seg; i++) { tri([r, i], [r + 1, i], [r, i + 1]); tri([r, i + 1], [r + 1, i], [r + 1, i + 1]); }
  const c = [-0.01, 0.152 + vol(0, 0, 0), 0]; for (let i = 0; i < seg; i++) { P.push(...c, ...pt(0, i), ...pt(0, i + 1)); U.push(0.5, 0.5, 0.2, 0.9, 0.8, 0.9); }
  return mk(P, U);
}
function headParts(add, look) {
  { const g = loft(HR, 16), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setY(i, (HY0 - p.getY(i)) / HH); add(g, 'head'); }
  { const T = [0.12, 0.034, 0], K = [0.158, -0.026, 0], B = [0.112, -0.046, 0], l = [0.108, -0.034, 0.026], r = [0.108, -0.034, -0.026], a = [0.113, 0.03, 0.011], b = [0.113, 0.03, -0.011]; const P = [], U = []; for (const t of [[a, l, K], [a, K, T], [b, K, r], [b, T, K], [K, l, B], [K, B, r]]) for (const v of t) { P.push(...v); const w = hUV(v); U.push(w[0], w[1]); } add(mk(P, U), 'head'); }
  for (const s of [-1, 1]) add(loft([[0.034, 0.012, 0.016, 0.006, 0, s * 0.01], [0.022, 0.018, 0.024, 0.012, 0, s * 0.012], [-0.018, 0.012, 0.018, 0.011, 0.004, s * 0.004], [-0.034, 0.006, 0.008, 0.005, 0.008]], 5), 'skin', -0.004, 0.0, s * 0.108, 0, s * 0.3);
  const k = hairKind(look), front = (a) => Math.max(0, Math.sin(a)), back = (a) => Math.max(0, -Math.sin(a)), side = (a) => Math.abs(Math.cos(a));
  const line = (hi, sd, bk) => (a) => front(a) ** 0.7 * hi + back(a) * bk + side(a) ** 3 * sd * (1 - 0.0 * a), jag = (i) => (i * 7 % 5) * 0.003;
  const spikes = (list) => list.forEach(([x, y, z, h, rz, rx, r = 0.03]) => add(prim(new THREE.ConeGeometry(r, h, 4)), 'hair', x, y, z, rz, 0, rx));
  if (k === 'corto' || k === 'fade') { add(hairCap(line(0.085, 0.06, -0.035), (a, t, i) => 0.026 * (1 - t * 0.55) + jag(i) + 0.014 * front(a) * (1 - t)), 'hair'); spikes([[0.1, 0.135, 0.04, 0.06, -0.9, 0.3], [0.108, 0.137, 0, 0.065, -0.95, 0], [0.1, 0.135, -0.04, 0.06, -0.9, -0.3]]); }
  const strand = (a, y, off, L, w, out = 0, seg = 4) => { const p = hAt(a, y, off), dx = Math.sin(a), dz = Math.cos(a); add(loft([[0.05, w * 0.8, w * 0.8, w], [0, w, w, w * 1.15, dx * out * 0.2, dz * out * 0.2], [-L * 0.65, w * 0.85, w * 0.85, w, dx * out * 0.7, dz * out * 0.7], [-L, w * 0.15, w * 0.15, w * 0.2, dx * out, dz * out]], seg), 'hair', p[0], y, p[2]); };
  if (k === 'raya') { // raya al costado: un lado bajito y el otro peinado con volumen
    add(hairCap(line(0.088, 0.062, -0.03), (a, t, i) => { const c = Math.cos(a); return 0.012 + (c < 0.35 ? 0.03 : 0.004) * (1 - t * 0.6) + 0.012 * front(a) * (1 - t) * (c < 0.35 ? 1 : 0); }, 20, 5), 'hair');
    for (let i = 0; i < 4; i++) add(loft([[0.075, 0.012, 0.012, 0.016], [0.01, 0.024, 0.024, 0.03], [-0.07, 0.008, 0.008, 0.012]], 5), 'hair', 0.092 - i * 0.034, 0.142 + (i ? 0.012 : 0), -0.02, 0.25, 0, -1.25);
  }
  if (k === 'flequillo') { // cerquillo recto sobre la frente
    add(hairCap(line(0.066, 0.02, -0.06), (a, t, i) => 0.02 + 0.01 * (1 - t) + jag(i) * 0.5, 18), 'hair');
    for (let i = 0; i < 7; i++) strand(Math.PI * (0.29 + i * 0.07), 0.085, 0.012, 0.045 + (i % 2) * 0.008, 0.019, 0.004);
  }
  if (k === 'bob') { // redondo hasta la mandíbula, tapa las orejas
    add(hairCap(line(0.082, 0.0, -0.09), (a, t, i) => 0.026 + 0.012 * side(a), 18), 'hair');
    for (let i = 0; i < 11; i++) strand(Math.PI * (0.93 + i * 0.114), 0.012, 0.004, 0.135, 0.034, -0.008, 5);
  }
  if (k === 'largo') { // hasta media espalda
    add(hairCap(line(0.09, 0.02, -0.1), (a, t, i) => 0.018 + 0.016 * back(a) + 0.008 * front(a) * (1 - t), 18), 'hair');
    for (let i = 0; i < 9; i++) { const b = Math.abs(i - 4); strand(Math.PI * (1.04 + i * 0.115), -0.02, 0.02, 0.42 - b * 0.045, 0.034, 0.03 + (4 - b) * 0.012, 5); }
  }
  if (k === 'puntas') { add(hairCap(line(0.088, 0.07, 0.05), (a, t, i) => 0.012 + 0.014 * (1 - t) + jag(i) * 0.6), 'hair'); const l = []; for (let i = 0; i < 5; i++) for (let j = -1; j <= 1; j++) l.push([0.09 - i * 0.045 + (j ? -0.012 : 0), 0.19 - Math.abs(j) * 0.028 - (i === 4 ? 0.035 : i ? 0 : 0.012), j * 0.056, 0.085, -0.95 + i * 0.36, j * 0.6, 0.04]); spikes(l); }
  if (k === 'cresta') { const l = []; for (let i = 0; i < 6; i++) l.push([0.095 - i * 0.042, 0.178 - (i > 3 ? (i - 3) * 0.03 : 0) - (i ? 0 : 0.02), 0, 0.15, -0.6 + i * 0.32, 0, 0.042]); spikes(l); add(hairCap((a) => 0.115, (a, t, i) => 0.012), 'hair'); }
  if (k === 'rizos') { add(hairCap(line(0.08, 0.02, -0.03), (a, t, i) => 0.035 + jag(i), 14), 'hair'); for (let i = 0; i < 34; i++) { const t = (i + 0.5) / 34, y = 0.19 - t * 0.19, a = i * 2.4; if (Math.sin(a) > 0.1 && y < 0.105) continue; const p = hAt(a, Math.min(0.15, y), 0.036); add(prim(new THREE.IcosahedronGeometry(0.042, 0)), 'hair', p[0] * (y > 0.15 ? 0.7 : 1), y, p[2] * (y > 0.15 ? 0.7 : 1), a, a); } }
  if (k === 'cola' || k === 'melena') { add(hairCap(line(0.09, 0.03, k === 'cola' ? -0.05 : -0.1), (a, t, i) => 0.014 + (k === 'melena' ? 0.02 * back(a) : 0) + 0.006 * front(a) * (1 - t)), 'hair');
    if (k === 'cola') { add(loft([[0.04, 0.014, 0.014, 0.014], [0, 0.04, 0.04, 0.042, -0.02], [-0.08, 0.044, 0.044, 0.046, -0.035], [-0.17, 0.028, 0.028, 0.03, -0.03], [-0.25, 0.004, 0.004, 0.004, -0.005]], 6), 'hair', -0.155, 0.085, 0, -0.3); add(prim(new THREE.TorusGeometry(0.024, 0.011, 4, 6)), 'tie', -0.146, 0.1, 0, 0, Math.PI / 2); }
    else for (let i = 0; i < 7; i++) { const a = Math.PI * (1.08 + i * 0.14), p = hAt(a, -0.03, 0.02); add(loft([[0.08, 0.03, 0.03, 0.034], [0, 0.03, 0.03, 0.036], [-0.12, 0.022, 0.022, 0.026], [-0.18, 0.003, 0.003, 0.003]], 4), 'hair', p[0], p[1] - 0.02, p[2]); } }
  if (k === 'rastas') { add(hairCap(line(0.09, 0.04, 0), (a, t, i) => 0.024 + jag(i)), 'hair'); for (let i = 0; i < 11; i++) { const a = Math.PI * (0.94 + i * 0.112), p = hAt(a, 0.02, 0.026); add(loft([[0.05, 0.016, 0.016, 0.016], [-0.12, 0.017, 0.017, 0.017], [-0.2 - (i % 3) * 0.02, 0.006, 0.006, 0.006]], 5), 'hair', p[0], p[1], p[2], 0.12 * Math.sin(a), 0, -0.14 * Math.cos(a)); } }
  if (look.band || look.acc === 1) add(loft([0.096, 0.066].map((y) => { const p = hAt(Math.PI / 2, y, 0.008)[0], q = -hAt(Math.PI * 1.5, y, 0.03)[0], w = hAt(0, y, 0.02)[2]; return [y, p, q, w, 0, 0, 2.3]; }), 16, false, false), 'band');
  if (look.acc === 2) { add(prim(new THREE.BoxGeometry(0.02, 0.042, 0.2)), 'dark', 0.128, 0.02, 0); for (const s of [-1, 1]) add(prim(new THREE.BoxGeometry(0.13, 0.014, 0.008)), 'dark', 0.06, 0.03, s * 0.112); }
}

/* ---------- cuerpo ---------- */
export function buildFigure(o) {
  const look = { ...(o.look || {}) }, root = new THREE.Group(), body = new THREE.Group(), tilt = new THREE.Group(); root.add(body); body.add(tilt);
  const wS = [0.92, 1, 1.1][look.body ?? 1], hS = [0.95, 1, 1.05][look.height ?? 1]; body.scale.set(wS, hS, wS);
  const mat = new THREE.MeshLambertMaterial({ map: paint(o, look) }), long = !!(o.keeper || look.sleeve === 0), J = [];
  const joint = (par, x, y, z, soft = 0.1) => { const g = new THREE.Group(); g.position.set(x, y, z); if (par) par.add(g); const list = []; J.push([g, list, soft]); g.part = (geo, r, px = 0, py = 0, pz = 0, rz = 0, ry = 0, rx = 0) => { geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); list.push([geo, r]); }; return g; };
  const tr = joint(tilt, 0, 0, 0), chest = new THREE.Group(), CY = 1.08; chest.position.y = CY; tilt.add(chest); // el pecho gira sobre la cintura
  // camiseta suelta por fuera del short
  tr.part(loft([[1.665, 0.06, 0.075, 0.08, -0.02], [1.645, 0.074, 0.096, 0.125, -0.018], [1.615, 0.094, 0.116, 0.188, -0.01], [1.565, 0.12, 0.13, 0.222, -0.004, 0, 2.1], [1.47, 0.14, 0.136, 0.226, 0, 0, 2.3], [1.35, 0.135, 0.13, 0.21, 0, 0, 2.3], [1.21, 0.129, 0.126, 0.2, 0, 0, 2.2], [1.09, 0.137, 0.139, 0.208, 0, 0, 2.2], [0.965, 0.15, 0.156, 0.222, 0, 0, 2.2]], 18), 'kit');
  tr.part(loft([[1.682, 0.062, 0.076, 0.079, -0.022], [1.655, 0.07, 0.086, 0.094, -0.02]], 12), 'trim');
  tr.part(loft([[1.8, 0.05, 0.06, 0.058, -0.028], [1.72, 0.05, 0.062, 0.06, -0.026], [1.65, 0.058, 0.07, 0.074, -0.022]], 10), 'skin');
  tr.part(loft([[1.06, 0.112, 0.116, 0.18], [0.99, 0.118, 0.13, 0.194], [0.945, 0.1, 0.112, 0.15], [0.925, 0.05, 0.06, 0.06]], 14), 'hip');
  if (look.chain) tr.part(prim(new THREE.TorusGeometry(0.085, 0.007, 4, 12)), 'gold', 0.012, 1.64, 0, 0.35, 0, Math.PI / 2);
  const mkLeg = (s) => {
    const p = joint(tilt, 0, 1.0, s * 0.098);
    p.part(loft([[0.05, 0.08, 0.09, 0.07], [-0.01, 0.119, 0.13, 0.102, 0, s * 0.003], [-0.14, 0.122, 0.126, 0.105, 0, s * 0.01], [-0.27, 0.128, 0.122, 0.114, 0, s * 0.016], [-0.375, 0.132, 0.12, 0.119, 0.004, s * 0.02]], 12, true, false), 'shorts');
    p.part(loft([[-0.372, 0.129, 0.117, 0.116, 0.004, s * 0.02], [-0.3, 0.07, 0.07, 0.065, 0, s * 0.01]], 12, false, false), 'dark');
    p.part(loft([[-0.2, 0.09, 0.088, 0.084, 0, s * 0.008], [-0.33, 0.08, 0.074, 0.073, 0, s * 0.006], [-0.41, 0.065, 0.06, 0.061], [-0.46, 0.063, 0.052, 0.056], [-0.51, 0.05, 0.05, 0.05]], 10), 'leg');
    const q = joint(p, 0, -0.46, 0); p.shin = q;
    q.part(loft([[0.03, 0.056, 0.05, 0.052], [-0.08, 0.053, 0.06, 0.054]], 10), 'skin');
    q.part(loft([[-0.055, 0.057, 0.064, 0.058], [-0.11, 0.057, 0.076, 0.063], [-0.19, 0.054, 0.079, 0.062], [-0.3, 0.044, 0.056, 0.047], [-0.41, 0.039, 0.043, 0.038], [-0.46, 0.043, 0.045, 0.04]], 10), 'sock');
    const ft = joint(q, 0, -0.47, 0); q.foot = ft; // tobillo
    ft.part(loft([[-0.415, 0.043, 0.05, 0.042], [-0.45, 0.068, 0.055, 0.046, 0.002], [-0.482, 0.118, 0.06, 0.051, 0.006, 0, 2.1], [-0.508, 0.152, 0.063, 0.054, 0.01, 0, 2.3], [-0.53, 0.162, 0.064, 0.055, 0.012, 0, 2.4]], 12), 'boot', 0, 0.47);
    ft.part(loft([[-0.527, 0.166, 0.067, 0.058, 0.012, 0, 2.4], [-0.541, 0.161, 0.063, 0.055, 0.012, 0, 2.4]], 12), 'sole', 0, 0.47);
    return p;
  };
  const legL = mkLeg(-1), legR = mkLeg(1);
  const mkArm = (s) => {
    const p = joint(chest, 0, 1.572 - CY, s * 0.208), f = s * 0.014;
    p.part(loft([[0.052, 0.03, 0.034, 0.03, -0.006, -s * 0.03], [0.036, 0.06, 0.066, 0.052, -0.003, -s * 0.018], [0, 0.079, 0.084, 0.066, 0, s * 0.002], [-0.09, 0.079, 0.083, 0.068, 0, f], [-0.18, 0.081, 0.083, 0.071, 0, f * 1.5], [-0.255, 0.085, 0.085, 0.075, 0, f * 1.8]], 12, true, long), 'sleeve');
    if (!long) p.part(loft([[-0.252, 0.082, 0.082, 0.072, 0, f * 1.8], [-0.2, 0.045, 0.045, 0.042, 0, f * 1.4]], 12, false, false), 'dark');
    p.part(loft(long ? [[-0.2, 0.078, 0.078, 0.068, 0, f * 1.6], [-0.29, 0.064, 0.066, 0.06, 0, f * 1.4], [-0.345, 0.04, 0.045, 0.042, 0, f]] : [[-0.13, 0.054, 0.052, 0.047, 0, f * 1.2], [-0.21, 0.052, 0.05, 0.046, 0, f * 1.4], [-0.29, 0.042, 0.044, 0.041, 0, f], [-0.33, 0.028, 0.034, 0.03, 0, f]], 10), long ? 'sleeve' : 'arm');
    const q = joint(p, 0, -0.3, f); p.fore = q;
    q.part(loft(long ? [[0.03, 0.05, 0.054, 0.05], [-0.04, 0.06, 0.056, 0.055], [-0.14, 0.05, 0.047, 0.047], [-0.235, 0.04, 0.038, 0.04]] : [[0.03, 0.032, 0.037, 0.034], [-0.01, 0.043, 0.043, 0.041], [-0.075, 0.046, 0.041, 0.042], [-0.17, 0.034, 0.031, 0.032], [-0.245, 0.027, 0.025, 0.028]], 10), long ? 'sleeve' : 'arm');
    if (WR[look.wrist | 0] && !long) q.part(loft([[-0.185, 0.04, 0.037, 0.038], [-0.23, 0.036, 0.034, 0.036]], 10), 'wrist');
    const k = o.keeper ? 1.25 : 1;
    q.part(loft([[-0.232, 0.027 * k, 0.026 * k, 0.025 * k], [-0.262, 0.042 * k, 0.038 * k, 0.026 * k, 0, 0, 2.4], [-0.305, 0.046 * k, 0.041 * k, 0.026 * k, 0, 0, 2.6], [-0.35, 0.042 * k, 0.037 * k, 0.023 * k, 0.004, -s * 0.01, 2.6], [-0.385, 0.028 * k, 0.026 * k, 0.015 * k, 0.006, -s * 0.026, 2.4]], 8), 'hand');
    q.part(loft([[0.016, 0.014, 0.014, 0.013], [-0.028, 0.014, 0.014, 0.013], [-0.058, 0.007, 0.007, 0.007]], 6), o.keeper || GL[look.glove | 0] ? 'hand' : 'skin', 0.038 * k, -0.275, -s * 0.008, 0.45);
    return p;
  };
  const armL = mkArm(-1), armR = mkArm(1);
  if (look.acc === 3) armL.part(loft([[-0.12, 0.084, 0.087, 0.073, 0, -0.018], [-0.18, 0.085, 0.087, 0.075, 0, -0.021]], 12, false, false), 'gold');
  const hd = joint(chest, 0.004, 1.862 - CY, 0, 0.12); headParts(hd.part, look); hd.scale.setScalar(0.86);
  let tris = 0;
  for (const [g, list, k] of J) { // una sola malla por articulación
    let n = 0; for (const [q] of list) n += q.attributes.position.count; const P = new Float32Array(n * 3), U = new Float32Array(n * 2), N = new Float32Array(n * 3); let i = 0;
    for (const [q, r] of list) { halfNormals(q, k); const [X, Y, W, H] = A[r], u = q.attributes.uv, c = u.count; P.set(q.attributes.position.array, i * 3); N.set(q.attributes.normal.array, i * 3); for (let j = 0; j < c; j++) { U[(i + j) * 2] = (X + 2 + Math.min(1, Math.max(0, u.getX(j))) * (W - 4)) / 1024; U[(i + j) * 2 + 1] = (Y + 2 + Math.min(1, Math.max(0, u.getY(j))) * (H - 4)) / 512; } i += c; q.dispose(); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(P, 3)); ge.setAttribute('normal', new THREE.BufferAttribute(N, 3)); ge.setAttribute('uv', new THREE.BufferAttribute(U, 2)); let m; if (g !== tr) m = new THREE.Mesh(ge, mat); else { // el torso se dobla: abajo sigue a la cadera y arriba al pecho
      const c = P.length / 3, si = new Uint16Array(c * 4), sw = new Float32Array(c * 4); for (let j = 0; j < c; j++) { const k0 = Math.min(1, Math.max(0, (P[j * 3 + 1] - 0.99) / 0.34)), w = k0 * k0 * (3 - 2 * k0); si[j * 4 + 1] = 1; sw[j * 4] = 1 - w; sw[j * 4 + 1] = w; }
      ge.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); ge.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      m = new THREE.SkinnedMesh(ge, mat.clone()); const sk = new THREE.Skeleton([tr, chest], [new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(0, -CY, 0)]); m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; ge.addEventListener('dispose', () => sk.dispose());
    }
    m.castShadow = true; m.receiveShadow = false; g.add(m); tris += n / 3; delete g.part;
  }
  root.userData.tris = tris;
  return { root, body, tilt, chest, legL, legR, armL, armR, head: hd, rx: 0, rz: 0, rf: 0, animCode: -1, animT: 0 };
}
