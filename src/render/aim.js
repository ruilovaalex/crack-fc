// Ayudas visuales: dónde cae el balón, línea de pase (a quién va y con qué fuerza).
// Solo lee el estado del partido, así funciona igual para el anfitrión y los invitados.
import * as THREE from '../../vendor/three.module.js';
import { selectPassTarget, penaltyTaker, passPlan } from '../sim/match.js';
import { BR, GRAV, L } from '../sim/const.js';

let land, landIn, line, lineMat, tgtRing, dashTex;
const COLS = { suave: '#ffffff', medio: '#ffd23a', fuerte: '#ff7a1a', hueco: '#5ee0ff' };

export function strengthLabel(c) { return c < 0.34 ? 'SUAVE' : c < 0.7 ? 'MEDIO' : 'FUERTE'; }
export function strengthColor(c) { return c < 0.34 ? COLS.suave : c < 0.7 ? COLS.medio : COLS.fuerte; }

export function initAim(scene) {
  const ringMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  land = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 32), ringMat('#ffd23a', 0.85));
  land.rotation.x = -Math.PI / 2; land.visible = false; scene.add(land);
  landIn = new THREE.Mesh(new THREE.CircleGeometry(0.18, 16), ringMat('#ffd23a', 0.7));
  landIn.rotation.x = -Math.PI / 2; landIn.visible = false; scene.add(landIn);
  dashTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 8; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 40, 8); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t; })();
  lineMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  const g = new THREE.PlaneGeometry(1, 0.22); g.translate(0.5, 0, 0);
  line = new THREE.Mesh(g, lineMat); line.rotation.x = -Math.PI / 2; line.visible = false; scene.add(line);
  tgtRing = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.78, 32), ringMat('#ffffff', 0.8));
  tgtRing.rotation.x = -Math.PI / 2; tgtRing.visible = false; scene.add(tgtRing);
}

// Simula la caída del balón (misma física que la simulación) y devuelve el punto y el tiempo.
function landing(b) {
  let x = b.x, y = b.y, z = b.z, vx = b.vx, vy = b.vy, vz = b.vz, t = 0;
  const h = 1 / 60, k = Math.exp(-0.06 * h);
  for (let i = 0; i < 360; i++) {
    vy -= GRAV * h; x += vx * h; z += vz * h; y += vy * h; vx *= k; vz *= k; t += h;
    if (y <= BR) return [x, z, t];
  }
  return null;
}

// inp: entrada local (flechas/shift) para apuntar en vivo; figs: muñecos renderizados.
export function aimFrame(m, me, inp, figs, t) {
  if (!land) return;
  const b = m.ball;
  // 1) dónde cae
  land.visible = landIn.visible = false;
  if (b.owner < 0 && b.y > 0.9 && m.ph === 'play' && Math.hypot(b.vx, b.vz) < 21) { // en un tiro no hace falta marcar dónde cae
    const r = landing(b);
    if (r && Math.abs(r[0]) < L + 3) {
      const s = 0.8 + Math.min(1.6, r[2] * 1.2); // más grande cuanto más tarda en caer
      land.position.set(r[0], 0.05, r[1]); land.scale.setScalar(s); land.visible = true;
      land.material.opacity = 0.55 + 0.3 * Math.sin(t * 10) ** 2;
      landIn.position.set(r[0], 0.051, r[1]); landIn.visible = true;
    }
  }
  // 2) línea de pase de mi jugador
  line.visible = tgtRing.visible = false;
  const p = me >= 0 ? m.P[me] : null;
  if (!p || b.owner !== p.i || b.hold || m.ph !== 'play' || penaltyTaker(m) >= 0) return;
  const ix = inp ? inp.x : 0, iz = inp ? inp.z : 0;
  const dir = Math.hypot(ix, iz) > 0.15 ? Math.atan2(iz, ix) : p.f;
  const charging = p.chg === 2;
  let long = charging && p.chgT > 0.22, q;
  const thru = false; // ya no hay pase al hueco con tecla
  if (long) q = selectPassTarget(m, p, dir, true);
  else { const pl = passPlan(m, p, dir); q = pl.q; long = pl.long; } // lo que hará la ayuda al pase
  const f = figs[p.i], fq = q ? figs[q.i] : null;
  const x0 = f ? f.rx : p.x, z0 = f ? f.rz : p.z;
  let x1, z1;
  if (q) { x1 = fq ? fq.rx : q.x; z1 = fq ? fq.rz : q.z; }
  else { // sin compañero en esa dirección: el balón va al espacio
    const cc = long && charging ? Math.min(1, (p.chgT - 0.22) / 0.6) : 0, dist = long ? 12 + 18 * cc : 9;
    x1 = Math.max(-L, Math.min(L, x0 + Math.cos(dir) * dist)); z1 = z0 + Math.sin(dir) * dist;
  }
  const dx = x1 - x0, dz = z1 - z0, d = Math.hypot(dx, dz);
  if (d < 1) return;
  const c = long ? (charging ? Math.min(1, (p.chgT - 0.22) / 0.6) : 0.7) : 0;
  const col = thru ? COLS.hueco : long ? strengthColor(0.34 + c * 0.66) : charging ? COLS.suave : '#ffffff';
  line.position.set(x0, 0.06, z0); line.rotation.set(-Math.PI / 2, 0, -Math.atan2(dz, dx));
  line.scale.set(d, charging ? 1.6 : 1, 1);
  lineMat.color.set(col); lineMat.opacity = charging ? 0.85 : 0.35;
  if ((lineMat.map === dashTex) !== thru) { lineMat.map = thru ? dashTex : null; lineMat.needsUpdate = true; }
  if (thru) { dashTex.repeat.set(d / 1.2, 1); dashTex.offset.x = -t * 2; }
  line.visible = true;
  tgtRing.position.set(x1, 0.055, z1); tgtRing.material.color.set(col);
  tgtRing.scale.setScalar(charging ? 1 + 0.15 * Math.sin(t * 12) : 0.85); tgtRing.material.opacity = charging ? 0.9 : 0.45;
  tgtRing.visible = true;
}
export function aimStats() { return { land: !!(land && land.visible), line: !!(line && line.visible), target: !!(tgtRing && tgtRing.visible), color: lineMat ? '#' + lineMat.color.getHexString() : null, dashed: !!(lineMat && lineMat.map) }; }
