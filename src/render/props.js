// PERRO Y DRON: mismo estilo que los jugadores (formas torneadas, textura pintada, pocas caras y sombreado a medias)
import * as THREE from '../../vendor/three.module.js';
import { loft, halfNormals } from './figure.js';

const TAU = Math.PI * 2, cl = (x, a, b) => (x < a ? a : x > b ? b : x);
const canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.flipY = false; return t; }; // v = 0 arriba, como en los jugadores
const part = (geo, mat, k = 0.35) => { const m = new THREE.Mesh(halfNormals(geo, k), mat); m.castShadow = true; return m; };
const lying = (g) => g.rotateZ(-Math.PI / 2); // torneado acostado: lo que era "arriba" queda adelante y el "frente" queda abajo

// pelaje: mechones cortos, lomo oscuro y panza clara (u .25 = panza, u .75 = lomo)
const fur = (w, h, base, dark, light, extra) => canvas(w, h, (c) => {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  const band = (u, wd, col) => { for (const o of [-1, 0, 1]) { const g = c.createLinearGradient((u + o - wd) * w, 0, (u + o + wd) * w, 0); g.addColorStop(0, col + '00'); g.addColorStop(0.5, col); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(0, 0, w, h); } };
  band(0.75, 0.24, dark); band(0.25, 0.2, light);
  for (let i = 0; i < w * h / 90; i++) { const x = Math.random() * w, y = Math.random() * h; c.strokeStyle = Math.random() < 0.5 ? 'rgba(40,20,8,.22)' : 'rgba(255,226,180,.2)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (Math.random() - 0.5) * 3, y + 5 + Math.random() * 5); c.stroke(); }
  if (extra) extra(c, w, h);
});

export function dogModel() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const B = '#b9783c', D = '#80502a', W = '#f1dfc0';
  const M = (map) => new THREE.MeshLambertMaterial({ map }), blob = (c, x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
  const mBody = M(fur(256, 256, B, D, W, (c, w, h) => { blob(c, w * 0.25, h * 0.97, w * 0.17, h * 0.16, W); }));
  const mHead = M(fur(256, 256, B, '#96592a', W, (c, w, h) => { // v = 0 nuca … 1 trufa; u .25 mandíbula, .75 frente
    c.fillStyle = W; c.fillRect(0, h * 0.62, w, h * 0.38); c.fillStyle = B; c.beginPath(); c.moveTo(w * 0.62, h * 0.6); c.lineTo(w * 0.7, h * 0.92); c.lineTo(w * 0.8, h * 0.92); c.lineTo(w * 0.88, h * 0.6); c.fill(); // hocico claro con franja
    for (const s of [-1, 1]) { const x = (0.75 + s * 0.135) * w, y = h * 0.55; blob(c, x, y, 10, 9, '#f4e3c8'); blob(c, x, y, 7, 7.5, '#1a0d06'); blob(c, x - 2, y - 2.5, 2.2, 2.2, '#ffffff'); blob(c, x + s * 2, y - 19, 9, 4, '#e9c08c'); }
    c.strokeStyle = '#3a1d10'; c.lineWidth = 4; c.beginPath(); c.moveTo(w * 0.02, h * 0.98); c.quadraticCurveTo(w * 0.03, h * 0.75, w * 0.07, h * 0.66); c.moveTo(w * 0.48, h * 0.98); c.quadraticCurveTo(w * 0.47, h * 0.75, w * 0.43, h * 0.66); c.stroke(); }));
  const mLeg = M(fur(64, 128, B, B, '#d6a26a')), mShin = M(fur(64, 128, B, B, W, (c, w, h) => { const g = c.createLinearGradient(0, h * 0.3, 0, h * 0.75); g.addColorStop(0, W + '00'); g.addColorStop(1, W); c.fillStyle = g; c.fillRect(0, 0, w, h); })), mDark = M(fur(64, 64, D, '#3b2010', B)), mPaw = new THREE.MeshLambertMaterial({ color: W }), black = new THREE.MeshLambertMaterial({ color: '#17100d' }), pink = new THREE.MeshLambertMaterial({ color: '#e8788a' }), red = new THREE.MeshLambertMaterial({ color: '#d3202f' }), gold = new THREE.MeshLambertMaterial({ color: '#f2c14e' });
  // tronco: [largo, panza, lomo, ancho, desplazamiento]
  body.add(part(lying(loft([[-0.42, 0.03, 0.05, 0.05, -0.05], [-0.38, 0.1, 0.1, 0.105, -0.02], [-0.27, 0.13, 0.14, 0.135, 0], [-0.12, 0.105, 0.14, 0.125, 0], [0.02, 0.13, 0.135, 0.13, 0.005], [0.16, 0.18, 0.145, 0.145, 0.01], [0.28, 0.18, 0.15, 0.135, 0], [0.36, 0.12, 0.14, 0.1, -0.03], [0.4, 0.05, 0.08, 0.055, -0.05]], 12)), mBody));
  const neck = new THREE.Group(); neck.position.set(0.3, 0.07, 0); body.add(neck);
  { const n = part(lying(loft([[-0.04, 0.13, 0.1, 0.105], [0.1, 0.1, 0.09, 0.085], [0.24, 0.08, 0.08, 0.075]], 10)), mBody); n.rotation.z = 0.85; neck.add(n); const k = part(lying(loft([[0.125, 0.104, 0.092, 0.09], [0.155, 0.1, 0.09, 0.087]], 12)), red); k.rotation.z = 0.85; neck.add(k); const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.01, 10), gold); tag.rotation.x = Math.PI / 2; tag.position.set(0.17, 0.0, 0); neck.add(tag); }
  const head = new THREE.Group(); head.position.set(0.17, 0.2, 0); neck.add(head);
  head.add(part(lying(loft([[-0.11, 0.045, 0.05, 0.05, -0.02], [-0.07, 0.085, 0.095, 0.095, -0.01], [0.01, 0.095, 0.108, 0.108, -0.01], [0.07, 0.085, 0.085, 0.092, 0], [0.105, 0.065, 0.045, 0.062, 0.012], [0.17, 0.055, 0.035, 0.05, 0.02], [0.215, 0.04, 0.03, 0.04, 0.02], [0.23, 0.02, 0.016, 0.022, 0.018]], 14)), mHead));
  { const n = part(lying(loft([[0.205, 0.012, 0.018, 0.026, -0.012], [0.24, 0.014, 0.02, 0.028, -0.01], [0.255, 0.006, 0.01, 0.015, -0.008]], 8)), black); head.add(n); }
  const jaw = new THREE.Group(); jaw.position.set(0.05, -0.055, 0); head.add(jaw); jaw.add(part(lying(loft([[0, 0.022, 0.014, 0.05], [0.09, 0.02, 0.012, 0.04], [0.15, 0.012, 0.01, 0.026]], 8)), mPaw)); const ton = part(lying(loft([[0.05, 0.006, 0.006, 0.022], [0.13, 0.006, 0.006, 0.022], [0.185, 0.02, -0.006, 0.02, 0.012], [0.195, 0.034, -0.026, 0.012, 0.01]], 6)), pink); ton.position.y = 0.016; jaw.add(ton);
  const ears = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(-0.02, 0.085, s * 0.075); e.add(part(loft([[0.02, 0.02, 0.03, 0.008], [0, 0.045, 0.05, 0.016], [-0.06, 0.05, 0.045, 0.014, 0.012], [-0.12, 0.03, 0.025, 0.01, 0.02], [-0.15, 0.008, 0.008, 0.005, 0.024]], 8), mDark)); e.rotation.x = -s * 0.5; head.add(e); return e; });
  const tail = new THREE.Group(); tail.position.set(-0.39, 0.07, 0); body.add(tail); const seg = (l, r0, r1, m) => part(loft([[0, r0, r0, r0], [l * 0.5, (r0 + r1) * 0.55, (r0 + r1) * 0.55, (r0 + r1) * 0.55], [l, r1, r1, r1]], 8), m); tail.add(seg(0.15, 0.036, 0.034, mDark)); const tail2 = new THREE.Group(); tail2.position.y = 0.14; tail.add(tail2); tail2.add(seg(0.16, 0.034, 0.01, mPaw));
  // patas: muslo + caña + almohadilla, con rodilla
  const legs = [[0.25, 0.085, 1], [0.25, -0.085, 1], [-0.27, 0.085, 0], [-0.27, -0.085, 0]].map(([x, z, fr]) => {
    const g = new THREE.Group(), s = new THREE.Group(); g.position.set(x, -0.04, z); body.add(g);
    g.add(part(loft(fr ? [[0.08, 0.06, 0.07, 0.045], [0, 0.062, 0.066, 0.045], [-0.12, 0.042, 0.046, 0.034], [-0.22, 0.03, 0.032, 0.026]] : [[0.09, 0.07, 0.07, 0.045], [0, 0.092, 0.088, 0.052], [-0.12, 0.062, 0.056, 0.038], [-0.22, 0.034, 0.036, 0.027]], 9), mLeg)); s.position.y = -0.205; g.add(s);
    s.add(part(loft([[0.02, 0.03, 0.032, 0.026], [-0.1, 0.022, 0.024, 0.02], [-0.2, 0.024, 0.024, 0.022]], 8), mShin)); const p = part(loft([[0.03, 0.026, 0.024, 0.024], [0, 0.056, 0.026, 0.034], [-0.026, 0.062, 0.028, 0.036]], 8), mPaw); p.position.y = -0.2; s.add(p); g.k = s; g.p = p; return g;
  });
  root.scale.setScalar(1.18); let ph = 0, sit = 0, wag = 0;
  return { root, get sit() { return sit; }, tick(t, dt, speed, wantSit) {
    ph += speed * dt * 2.1; sit += ((wantSit ? 1 : 0) - sit) * Math.min(1, dt * 6); const r = cl(speed / 3, 0, 1) * (1 - sit), s = Math.sin(ph), a = 0.62 * sit; wag += dt * (13 + sit * 7);
    body.rotation.z = a + r * 0.11 * Math.cos(ph); body.position.y = (0.435 - 0.25 * Math.sin(a) + 0.04 * (1 - Math.cos(a))) + r * 0.055 * Math.max(0, Math.sin(ph + 0.6)) + (1 - r) * Math.sin(t * 5) * 0.003;
    legs.forEach((g, i) => { const front = i < 2, off = (front ? 0 : 2.5) + (i % 2 ? 0.5 : 0), w = Math.sin(ph + off), lift = Math.max(0, Math.cos(ph + off)); let th = w * 0.85 * r, kn = front ? -lift * 1.15 * r : lift * 0.5 * r - 0.0; if (!front) { th += 0.22 * (1 - sit); kn -= 0.4 * (1 - sit); }
      if (front) { th += -a * 0.97; } else { th += sit * 0.98; kn -= sit * 1.75; } // sentado: atrás dobladas, adelante estiradas
      g.rotation.z = th; g.k.rotation.z = kn; g.p.rotation.z = -(th + kn + body.rotation.z) * (r > 0.5 ? 0.45 : 1); g.rotation.x = front ? 0 : (i % 2 ? -1 : 1) * 0.16 * sit; });
    neck.rotation.z = -a * 0.75 - r * 0.42 + r * 0.1 * s; head.rotation.set(sit * Math.sin(t * 0.9) * 0.32, sit * Math.sin(t * 0.7) * 0.3, 0.08 - a * 0.25 + r * 0.32 - r * 0.08 * s);
    jaw.rotation.z = -0.2 - 0.12 * Math.abs(Math.sin(t * 9)); ears.forEach((e, i) => { const sd = i ? 1 : -1; e.rotation.set(-sd * (0.42 + r * (0.35 + 0.35 * Math.sin(ph * 1 + 1.2))), 0, -r * 0.7); });
    tail.rotation.set(Math.sin(wag) * 0.75, 0, 0.75 + 0.2 * r + a * 0.5); tail2.rotation.set(Math.sin(wag - 0.9) * 0.6, 0, -0.35);
  } };
}

// aro del eslalon: anillo parado que gira y brilla
export function gateModel() {
  const root = new THREE.Group(), g = new THREE.TorusGeometry(1.35, 0.09, 6, 24), m = new THREE.MeshBasicMaterial({ color: '#ffd62e' }), r = new THREE.Mesh(g, m); r.position.y = 1.5; root.add(r);
  const d = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.5, 28), new THREE.MeshBasicMaterial({ color: '#ffd62e', transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true })); d.rotation.x = -Math.PI / 2; d.position.y = 0.04; root.add(d);
  return { root, tick(t) { r.rotation.y = t * 1.6; d.scale.setScalar(1 + Math.sin(t * 5) * 0.06); } };
}
// bengalas y humo de los colores de cada hinchada (noche de clásico)
export function flares(cols, n = 7) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(cv), root = new THREE.Group(), L0 = [];
  for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const x = (k ? 1 : -1) * (5 + i * 3.6), z = -(21.5 + (i % 3) * 1.6), y = 2.6 + (i % 3) * 0.9; const mk = (col, o, add) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: col, transparent: true, opacity: o, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); s.position.set(x, y, z); root.add(s); return s; };
    const sm = [0, 1, 2].map(() => mk(cols[k], 0.3, false)), fl = mk('#ff5a3c', 1, true); L0.push({ x, y, z, sm, fl, p: i * 1.7 + k }); }
  return { root, tick(t) { for (const f of L0) { const w = 0.7 + 0.5 * Math.abs(Math.sin(t * 17 + f.p) * Math.sin(t * 7.3 + f.p)); f.fl.scale.setScalar(w * 1.3); f.sm.forEach((s, i) => { const q = (t * 0.22 + i / 3 + f.p) % 1; s.position.set(f.x + q * 1.8 * Math.sin(f.p), f.y + q * 5, f.z); s.scale.setScalar(1.4 + q * 4.2); s.material.opacity = 0.36 * (1 - q) * Math.min(1, q * 6); }); } }, dispose() { map.dispose(); root.traverse((o) => { if (o.material) o.material.dispose(); }); } };
}
export function droneModel() {
  const root = new THREE.Group(), inn = new THREE.Group(); root.add(inn);
  const shell = canvas(256, 128, (c, w, h) => { c.fillStyle = '#e9edf2'; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(30,40,60,.35)'); g.addColorStop(0.25, 'rgba(30,40,60,.55)'); g.addColorStop(0.5, 'rgba(30,40,60,.25)'); g.addColorStop(0.75, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(30,40,60,.35)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#f2611c'; c.fillRect(0, h * 0.3, w, h * 0.1); c.fillStyle = '#1d232d'; c.fillRect(0, h * 0.42, w, 3); c.fillRect(w * 0.6, h * 0.5, w * 0.3, h * 0.26); c.fillStyle = '#ffffff'; c.font = '900 22px Arial'; c.textAlign = 'center'; c.fillText('TV', w * 0.75, h * 0.7); });
  const mS = new THREE.MeshLambertMaterial({ map: shell }), wh = new THREE.MeshLambertMaterial({ color: '#d9dee6' }), dk = new THREE.MeshLambertMaterial({ color: '#2a303b' }), or = new THREE.MeshLambertMaterial({ color: '#f2611c' }), lens = new THREE.MeshBasicMaterial({ color: '#3aa0ff' });
  inn.add(part(lying(loft([[-0.27, 0.03, 0.03, 0.05], [-0.22, 0.06, 0.055, 0.1], [-0.08, 0.075, 0.085, 0.14, 0, 0, 2.6], [0.1, 0.07, 0.08, 0.13, 0, 0, 2.6], [0.22, 0.05, 0.05, 0.09], [0.28, 0.02, 0.02, 0.045]], 14)), mS, 0.3));
  const blur = canvas(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 6, 64, 64, 63); g.addColorStop(0, 'rgba(220,230,245,.5)'); g.addColorStop(0.8, 'rgba(210,222,240,.22)'); g.addColorStop(0.94, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), mB = new THREE.MeshBasicMaterial({ map: blur, transparent: true, depthWrite: false, side: THREE.DoubleSide }), rotors = [], leds = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const x = sx * 0.33, z = sz * 0.36, len = Math.hypot(x - sx * 0.1, z - sz * 0.08), arm = part(lying(loft([[0, 0.03, 0.026, 0.042], [len * 0.6, 0.02, 0.018, 0.026], [len, 0.026, 0.024, 0.032]], 8)), wh); arm.position.set(sx * 0.1, 0.01, sz * 0.08); arm.rotation.y = -Math.atan2(z - sz * 0.08, x - sx * 0.1); inn.add(arm);
    const mo = part(new THREE.CylinderGeometry(0.036, 0.046, 0.09, 10).toNonIndexed(), dk); mo.position.set(x, 0.045, z); inn.add(mo); const cap = part(new THREE.CylinderGeometry(0.046, 0.046, 0.018, 10).toNonIndexed(), or); cap.position.set(x, 0.0, z); inn.add(cap);
    const r = new THREE.Group(); r.position.set(x, 0.1, z); inn.add(r); const ds = new THREE.Mesh(new THREE.CircleGeometry(0.25, 24), mB); ds.rotation.x = -Math.PI / 2; r.add(ds); for (const k of [0, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.007, 0.034), dk); b.position.x = k ? 0.115 : -0.115; b.rotation.x = k ? 0.25 : -0.25; r.add(b); } r.dir = sx * sz; rotors.push(r);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: sx > 0 ? '#5dff7a' : '#ff3b3b' })); l.position.set(x + sx * 0.03, -0.012, z + sz * 0.03); inn.add(l); leds.push(l);
  }
  for (const s of [-1, 1]) { const sk = part(new THREE.CapsuleGeometry(0.014, 0.36, 3, 8).toNonIndexed(), dk); sk.rotation.z = Math.PI / 2; sk.position.set(0, -0.2, s * 0.15); inn.add(sk); for (const x of [-0.1, 0.1]) { const p = part(new THREE.CylinderGeometry(0.011, 0.011, 0.17, 6).toNonIndexed(), dk); p.position.set(x, -0.125, s * 0.12); p.rotation.x = -s * 0.36; inn.add(p); } }
  const gim = new THREE.Group(); gim.position.set(0.16, -0.1, 0); inn.add(gim); gim.add(part(new THREE.SphereGeometry(0.052, 12, 9).toNonIndexed(), dk)); { const c = part(new THREE.CylinderGeometry(0.03, 0.034, 0.05, 12).toNonIndexed(), dk); c.rotation.z = Math.PI / 2; c.position.x = 0.05; gim.add(c); const e = new THREE.Mesh(new THREE.CircleGeometry(0.021, 12), lens); e.rotation.y = Math.PI / 2; e.position.x = 0.0765; gim.add(e); }
  root.scale.setScalar(1.45); let vx = 0, vz = 0, yaw = 0;
  return { root, tick(t, dt, mx, mz) {
    const q = Math.min(1, dt * 5); vx += (cl(mx, -9, 9) - vx) * q; vz += (cl(mz, -9, 9) - vz) * q; if (Math.hypot(vx, vz) > 0.6) { let d = -Math.atan2(vz, vx) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * Math.min(1, dt * 2.2); }
    root.rotation.y = yaw; const c = Math.cos(yaw), s = Math.sin(yaw), fw = vx * c - vz * s, lt = vx * s + vz * c; inn.rotation.set(lt * 0.045 + Math.sin(t * 2.3) * 0.03, 0, -fw * 0.05 + Math.sin(t * 1.9) * 0.03); // se inclina hacia donde va
    for (const r of rotors) r.rotation.y += r.dir * dt * 47; leds.forEach((l, i) => { l.visible = i % 2 ? Math.sin(t * 9) > -0.2 : true; }); gim.rotation.set(0, Math.sin(t * 0.8) * 0.7, -0.45);
  } };
}
