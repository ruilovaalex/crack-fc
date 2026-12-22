// DETALLES QUE DAN VIDA (solo adorno: nada de esto toca el partido): palomas en el pasto,
// flashes y celulares en la tribuna, y gorras que caen cuando alguien hace tres goles.
import * as THREE from '../../vendor/three.module.js';
import { L, WD } from '../sim/const.js';

const R = Math.random; let G = null, doves = [], pts = null, caps = null, capV = [], fl = [], burst = 0, glow = 0, low = false;
const dovesIn = { tierra: 9, barrio: 7, provincia: 7, altura: 6, calle: 5 };
let bodyG, wingG;
function geos() {
  if (bodyG) return; bodyG = new THREE.SphereGeometry(0.11, 6, 5); bodyG.scale(1.7, 0.9, 0.9); bodyG.translate(0, 0.13, 0);
  wingG = new THREE.BufferGeometry(); wingG.setAttribute('position', new THREE.Float32BufferAttribute([0.12, 0, 0, -0.14, 0, 0, -0.06, 0, 0.32], 3)); wingG.computeVertexNormals();
}
function dove(i) {
  const g = new THREE.Group(), c = ['#8d95a3', '#b9bec8', '#e9e6df', '#6f7684'][i % 4], m = new THREE.MeshLambertMaterial({ color: c }), w = new THREE.MeshLambertMaterial({ color: '#5d6472', side: THREE.DoubleSide });
  g.add(new THREE.Mesh(bodyG, m)); const h = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), new THREE.MeshLambertMaterial({ color: '#4f5a6b' })); g.add(h);
  const a = new THREE.Mesh(wingG, w), b = new THREE.Mesh(wingG, w); a.position.y = b.position.y = 0.17; b.scale.z = -1; g.add(a, b); g.userData = { h, a, b }; return g;
}
export function vidaSet(scene, type, base, lite, night) {
  if (G) { scene.remove(G); G.traverse((o) => { if (o.material) o.material.dispose(); if (o.geometry && o.geometry !== bodyG && o.geometry !== wingG) o.geometry.dispose(); }); }
  geos(); G = new THREE.Group(); scene.add(G); doves = []; low = lite; burst = 0; glow = 0; caps = null; capV = [];
  const n = night ? 0 : Math.round((dovesIn[type] || 0) * (lite ? 0.5 : 1)), cx = (R() < 0.5 ? -1 : 1) * (8 + R() * 8), cz = (R() < 0.5 ? -1 : 1) * (WD - 3.5);
  for (let i = 0; i < n; i++) { const g = dove(i), x = cx + (R() - 0.5) * 5, z = cz + (R() - 0.5) * 3; g.position.set(x, 0, z); g.rotation.y = R() * 6.28; G.add(g); doves.push({ g, st: 0, t: R() * 5, hx: x, hz: z, vx: 0, vz: 0, ph: R() * 6 }); }
  // luces de la tribuna: un solo objeto de puntos para todos los flashes y celulares
  const N = Math.min(lite ? 60 : 160, base.length), pos = new Float32Array(N * 3), col = new Float32Array(N * 3); fl = [];
  for (let i = 0; i < N; i++) { const p = base[Math.floor(R() * base.length)]; pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1] + 1.35; pos[i * 3 + 2] = p[2]; fl.push({ t: 0, k: R() }); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  const mt = new THREE.PointsMaterial({ size: 1.1, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); mt.addEventListener('dispose', () => mt.map.dispose());
  pts = N ? new THREE.Points(q, mt) : null; if (pts) { pts.frustumCulled = false; pts.visible = false; G.add(pts); } G.userData.night = night;
}
// ráfaga de flashes (gol, penal, tiro libre) durante s segundos
export function vidaFlash(s) { burst = Math.max(burst, s); }
// gorras al campo: el festejo clásico de los tres goles
export function vidaCaps(x, z, color) {
  if (!G) return; if (caps) { G.remove(caps); caps.geometry.dispose(); caps.material.dispose(); caps.dispose(); }
  const n = low ? 14 : 34, g = new THREE.SphereGeometry(0.17, 8, 4, 0, 6.28, 0, 1.5); caps = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), n); caps.frustumCulled = false; capV = [];
  const cc = [color, '#ffffff', '#111827', '#facc15'], c = new THREE.Color(), sz = z >= 0 ? 1 : -1;
  for (let i = 0; i < n; i++) { caps.setColorAt(i, c.set(cc[i % 4])); const tx = Math.max(-L + 1, Math.min(L - 1, x + (R() - 0.5) * 12)), tz = z - sz * R() * 7, T = 1.3 + R() * 1.1, x0 = tx + (R() - 0.5) * 8, z0 = sz * (WD + 5), y0 = 4; capV.push({ x: x0, y: y0, z: z0, vx: (tx - x0) / T, vz: (tz - z0) / T, vy: (0.05 - y0 + 4.5 * T * T) / T, r: R() * 6, s: 3 + R() * 6, d: R() * 1.2 }); }
  G.add(caps); caps.userData.t = 0;
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), O = new THREE.Vector3(1, 1, 1);
export function vidaFrame(m, ball, t, dt) {
  if (!G || !m) return; dt = Math.min(dt, 0.05);
  // palomas: picotean; si se acerca el balón o alguien, vuelan y vuelven al rato
  for (const d of doves) {
    const g = d.g, p = g.position, u = g.userData; d.t -= dt;
    if (d.st === 0) {
      const peck = Math.sin(t * 1.7 + d.ph) > 0.3 ? Math.abs(Math.sin(t * 9 + d.ph)) : 0; u.h.position.set(0.2 + peck * 0.05, 0.26 - peck * 0.17, 0); u.a.rotation.x = -1.35; u.b.rotation.x = 1.35;
      if (d.t < 0) { d.t = 1 + R() * 4; g.rotation.y += (R() - 0.5) * 2; d.w = R() < 0.6 ? 0.6 : 0; } if (d.w > 0) { d.w -= dt; p.x += Math.cos(g.rotation.y) * dt * 0.5; p.z -= Math.sin(g.rotation.y) * dt * 0.5; }
      let nx = p.x - ball.x, nz = p.z - ball.z, near = Math.hypot(nx, nz) < 4.2; if (!near) for (const q of m.P) if (Math.abs(q.x - p.x) < 3 && Math.abs(q.z - p.z) < 3) { nx = p.x - q.x; nz = p.z - q.z; near = true; break; }
      if (near) { const a = Math.atan2(nz, nx) + (R() - 0.5) * 1.2, v = 6 + R() * 3; d.vx = Math.cos(a) * v; d.vz = Math.sin(a) * v; d.st = 1; d.t = 9 + R() * 10; g.rotation.y = -a; }
    } else {
      const f = Math.sin(t * 26 + d.ph) * 0.9; u.a.rotation.x = f; u.b.rotation.x = -f; u.h.position.set(0.22, 0.2, 0);
      if (d.st === 1) { p.x += d.vx * dt; p.z += d.vz * dt; p.y = Math.min(16, p.y + dt * 4.5); if (d.t < 0) { d.st = 2; p.set(d.hx + (R() < 0.5 ? -26 : 26), 14, d.hz * 2.4); } }
      else { const dx = d.hx - p.x, dz = d.hz - p.z, k = Math.hypot(dx, dz), v = Math.min(8, 1 + k * 1.2); if (k > 0.2) { p.x += dx / k * v * dt; p.z += dz / k * v * dt; g.rotation.y = -Math.atan2(dz, dx); } p.y = Math.max(0, Math.min(p.y, k * 0.6)); if (k < 0.25) { p.y = 0; d.st = 0; d.t = 2; } }
    }
  }
  // tribuna
  if (pts) {
    burst = Math.max(0, burst - dt); const end = m.ph === 'half' || m.ph === 'end'; glow += ((G.userData.night && end ? 1 : 0) - glow) * Math.min(1, dt * 1.5); const on = burst > 0 || glow > 0.02 || fl.some((f) => f.t > 0); pts.visible = on;
    if (on) { const c = pts.geometry.attributes.color; for (let i = 0; i < fl.length; i++) { const f = fl[i]; f.t = Math.max(0, f.t - dt * 7); if (burst > 0 && R() < dt * 0.9) f.t = 1; const g = f.k < 0.75 ? glow * (0.4 + 0.15 * Math.sin(t * 2 + f.k * 60)) : 0, v = Math.min(1, f.t + g); c.setXYZ(i, v, v, v * 0.95 + f.t * 0.05); } c.needsUpdate = true; }
  }
  if (caps) {
    caps.userData.t += dt; const T = caps.userData.t; for (let i = 0; i < capV.length; i++) { const c = capV[i]; if (T > c.d && c.y > 0.02) { c.vy -= 9 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y = Math.max(0.02, c.y + c.vy * dt); c.r += c.s * dt; } const air = c.y > 0.03; E.set(air ? c.r : 0, c.r, air ? c.r * 0.6 : 0); M.compose(V.set(c.x, T > c.d ? c.y : -5, c.z), Q.setFromEuler(E), O); caps.setMatrixAt(i, M); } caps.instanceMatrix.needsUpdate = true;
    if (T > 14 || (T > 3 && m.ph === 'play')) { // al reanudar el juego se quitan, para no confundirlas con la pelota
      G.remove(caps); caps.geometry.dispose(); caps.material.dispose(); caps.dispose(); caps = null; }
  }
}
