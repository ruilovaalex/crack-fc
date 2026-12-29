// Efectos visuales: polvo/pasto al patear y barrer, onda del disparo, marcas de barrida,
// estela del balón según la potencia. Todo sale del estado del partido (sirve igual para invitados).
import * as THREE from '../../vendor/three.module.js';

const N = 700;
let pts, pos, col, vel, life, maxLife, head = 0;
const rings = [], marks = [];
let markHead = 0, ringHead = 0;
const prevAnim = [], lastSpawn = [];
let prevBallV = 0, scene;

const SURF_COL = {
  tierra: ['#9c6b40', '#c8a073', '#7d5330'], barrio: ['#2fc257', '#1f8f3e', '#111111'],
  playa: ['#e6cf95', '#f3e2b5', '#cdb27a'], calle: ['#9aa0a6', '#c7cbd1', '#6e7379'],
  def: ['#3fae4f', '#2b8a3c', '#7a5a35'],
};
const tc = new THREE.Color();

export function initFx(sc) {
  scene = sc;
  const g = new THREE.BufferGeometry();
  pos = new Float32Array(N * 3); col = new Float32Array(N * 3); vel = new Float32Array(N * 3); life = new Float32Array(N); maxLife = new Float32Array(N);
  for (let i = 0; i < N; i++) pos[i * 3 + 1] = -50;
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.3, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false }));
  pts.frustumCulled = false; scene.add(pts);
  for (let i = 0; i < 8; i++) {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.85, 32), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false }));
    r.rotation.x = -Math.PI / 2; r.visible = false; r.userData.t = 0; scene.add(r); rings.push(r);
  }
  for (let i = 0; i < 40; i++) {
    const mk = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.35), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0, depthWrite: false }));
    mk.rotation.x = -Math.PI / 2; mk.position.y = 0.03; mk.visible = false; mk.userData.t = 0; scene.add(mk); marks.push(mk);
  }
}

function spawn(x, y, z, vx, vy, vz, color, l) {
  const i = head; head = (head + 1) % N;
  pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
  vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
  tc.set(color); col[i * 3] = tc.r; col[i * 3 + 1] = tc.g; col[i * 3 + 2] = tc.b;
  life[i] = maxLife[i] = l;
}
export function fxBurst(x, z, n, power, surface, white = 0) {
  if (!pts) return;
  const pal = SURF_COL[surface] || SURF_COL.def;
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2, sp = (1.5 + Math.random() * 3.5) * (0.6 + power);
    spawn(x, 0.12, z, Math.cos(a) * sp, 1.5 + Math.random() * 3.5 * (0.5 + power), Math.sin(a) * sp, k < white ? '#ffffff' : pal[k % pal.length], 0.45 + Math.random() * 0.45);
  }
}
function ring(x, y, z, color, size) {
  const r = rings[ringHead]; ringHead = (ringHead + 1) % rings.length;
  r.position.set(x, y, z); r.material.color.set(color); r.userData.t = 0.35; r.userData.size = size; r.visible = true;
}
function mark(x, z, ang) {
  const mk = marks[markHead]; markHead = (markHead + 1) % marks.length;
  mk.position.set(x, 0.03 + markHead * 0.0004, z); mk.rotation.z = ang; mk.userData.t = 6; mk.visible = true;
}

// Llamar una vez por cuadro. figs: muñecos (rx, rz, rf); ballPos: posición mostrada del balón.
export function fxFrame(m, figs, ballPos, dt, surface) {
  if (!pts || !m) return;
  const dusty = surface === 'tierra' || surface === 'playa';
  // jugadores
  m.P.forEach((p, i) => {
    const f = figs[i]; if (!f) return;
    const a = p.anim, was = prevAnim[i];
    lastSpawn[i] = (lastSpawn[i] || 0) - dt;
    const fx = f.rx + Math.cos(f.rf) * 0.4, fz = f.rz + Math.sin(f.rf) * 0.4;
    if (a === 3) { // barrida: pasto/tierra saltando y marca en el suelo
      if (lastSpawn[i] <= 0) {
        lastSpawn[i] = 0.03;
        const pal = SURF_COL[surface] || SURF_COL.def;
        for (let k = 0; k < 3; k++) spawn(fx, 0.1, fz, Math.cos(f.rf) * 2 + (Math.random() - 0.5) * 3, 1 + Math.random() * 2.5, Math.sin(f.rf) * 2 + (Math.random() - 0.5) * 3, pal[k % pal.length], 0.5);
        if (Math.random() < 0.5) mark(f.rx, f.rz, -f.rf);
      }
      if (was !== 3) fxBurst(fx, fz, 10, 0.4, surface);
    }
    if (a === 11 && was !== 11) fxBurst(f.rx, f.rz, 14, 0.5, surface); // estirada del arquero
    if ((a === 7 || a === 10) && was !== a) fxBurst(f.rx, f.rz, 8, 0.3, surface); // caída
    // polvo al correr en tierra/arena
    const v = Math.hypot(p.vx, p.vz);
    if (dusty && v > 5.5 && lastSpawn[i] <= 0) { lastSpawn[i] = 0.09; const pal = SURF_COL[surface]; spawn(f.rx - Math.cos(f.rf) * 0.3, 0.08, f.rz - Math.sin(f.rf) * 0.3, (Math.random() - 0.5), 0.8 + Math.random(), (Math.random() - 0.5), pal[0], 0.6); }
    prevAnim[i] = a;
  });
  // disparo / pase fuerte: salto de velocidad del balón
  const b = m.ball, bv = Math.hypot(b.vx, b.vy, b.vz);
  if (bv - prevBallV > 7 && b.y < 1.2) {
    const pw = Math.min(1, bv / 30);
    fxBurst(ballPos.x, ballPos.z, 8 + Math.round(pw * 18), pw, surface, Math.round(pw * 6));
    ring(ballPos.x, Math.max(0.06, ballPos.y), ballPos.z, pw > 0.75 ? '#ffb02e' : '#ffffff', 1 + pw * 2.5);
  }
  prevBallV = bv;
  // actualizar partículas
  for (let i = 0; i < N; i++) {
    if (life[i] <= 0) continue;
    life[i] -= dt;
    vel[i * 3 + 1] -= 9 * dt;
    pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
    if (pos[i * 3 + 1] < 0.03) { pos[i * 3 + 1] = 0.03; vel[i * 3] *= 0.6; vel[i * 3 + 2] *= 0.6; vel[i * 3 + 1] = 0; }
    if (life[i] <= 0) pos[i * 3 + 1] = -50;
  }
  pts.geometry.attributes.position.needsUpdate = true; pts.geometry.attributes.color.needsUpdate = true;
  for (const r of rings) {
    if (!r.visible) continue;
    r.userData.t -= dt; const k = 1 - r.userData.t / 0.35;
    r.scale.setScalar(0.4 + k * r.userData.size); r.material.opacity = Math.max(0, 0.8 * (1 - k));
    if (r.userData.t <= 0) r.visible = false;
  }
  for (const mk of marks) {
    if (!mk.visible) continue;
    mk.userData.t -= dt; mk.material.opacity = Math.max(0, Math.min(0.28, mk.userData.t * 0.08));
    if (mk.userData.t <= 0) mk.visible = false;
  }
}

// Color de la estela del balón según velocidad
export function trailColor(speed) { return speed > 24 ? '#ff7a1a' : speed > 18 ? '#ffd23a' : '#ffffff'; }
export function fxStats() { let a = 0; for (let i = 0; i < N; i++) if (life && life[i] > 0) a++; return { alive: a, rings: rings.filter((r) => r.visible).length, marks: marks.filter((m) => m.visible).length }; }
