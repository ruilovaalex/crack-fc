// Ayudas visuales: dónde cae el balón, línea de pase (a quién va y con qué fuerza).
// Solo lee el estado del partido, así funciona igual para el anfitrión y los invitados.
import * as THREE from '../../vendor/three.module.js';
import { selectPassTarget, penaltyTaker, passPlan } from '../sim/match.js';
import { BR, GRAV, L, GW, GHT } from '../sim/const.js';
import { cruce, penAlto } from '../sim/tiro.js';

let penX = 0, penC = 0, penZ = 0, penY = 1, penK = -1, penS = false;
let mira, miraIn, miraP, miraT = 0, land, landIn, line, lineMat, tgtRing, dashTex;
const COLS = { suave: '#ffffff', medio: '#ffd23a', fuerte: '#ff7a1a', hueco: '#5ee0ff' };

export function strengthLabel(c) { return c < 0.34 ? 'SUAVE' : c < 0.7 ? 'MEDIO' : 'FUERTE'; }
export function strengthColor(c) { return c < 0.34 ? COLS.suave : c < 0.7 ? COLS.medio : COLS.fuerte; }

export function initAim(scene) {
  const ringMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  land = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 32), ringMat('#ffd23a', 0.85));
  land.rotation.x = -Math.PI / 2; land.visible = false; scene.add(land);
  landIn = new THREE.Mesh(new THREE.CircleGeometry(0.18, 16), ringMat('#ffd23a', 0.7));
  landIn.rotation.x = -Math.PI / 2; landIn.visible = false; scene.add(landIn);
  mira = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.47, 32), ringMat('#5ee0ff', 0.9)); miraIn = new THREE.Mesh(new THREE.CircleGeometry(0.14, 14), ringMat('#ffffff', 0.95)); const mirar = function (r, s, c) { this.quaternion.copy(c.quaternion); this.updateMatrixWorld(); this.modelViewMatrix.multiplyMatrices(c.matrixWorldInverse, this.matrixWorld); }; mira.onBeforeRender = miraIn.onBeforeRender = mirar; // siempre de frente a la cámara
  miraP = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 1), ringMat('#ffffff', 0.55)); miraP.onBeforeRender = function (r, s, c) { this.rotation.y = Math.atan2(c.position.x - this.position.x, c.position.z - this.position.z); this.updateMatrixWorld(); this.modelViewMatrix.multiplyMatrices(c.matrixWorldInverse, this.matrixWorld); }; miraP.visible = false; miraP.renderOrder = 6; scene.add(miraP); for (const o of [mira, miraIn]) { o.visible = false; o.renderOrder = 6; scene.add(o); }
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
// PENAL: el que patea ve un aro donde va a ir el tiro; el arquero, un aro en el lado que eligió. A los demás no se les muestra nada.
function penMira(m, me, inp, ve) {
  const pk = m.ph === 'play' ? penaltyTaker(m) : -1, p = me >= 0 ? m.P[me] : null, k = p && pk >= 0 ? m.P[pk] : null; if (!k || !ve || !(pk === me || (p.role === 'POR' && p.t !== k.t))) { if (pk < 0) penK = -1; return; }
  if (penK !== pk) { penK = pk; penX = penC = penZ = 0; penY = 1; penS = false; }
  const sg = Math.sign(m.ball.x) || 1, x = inp ? inp.x || 0 : 0; let z, y;
  if (pk === me) { if (p.chg === 1) { penC = p.chgT; penS = true; } if (Math.abs(x) > 0.25) penX = x; else if (!penS || p.chg === 1) penX = 0; z = sg * penX * (GW - 0.6); y = penAlto(penS ? Math.max(0.12, penC) : 0.12); mira.material.color.set(penC > 0.92 ? '#ff5a3c' : penS ? strengthColor(penC) : '#ffffff'); }
  else { if (Math.abs(x) > 0.3) penX = Math.sign(x); else if (inp && (inp.sh || inp.z > 0.6)) penX = 0; z = sg * penX * 2.1; y = 1; mira.material.color.set('#5ee0ff'); }
  penZ += (z - penZ) * 0.35; penY += (y - penY) * 0.35; mira.position.set(sg * (L - 0.1), penY, penZ); miraIn.position.copy(mira.position); mira.scale.setScalar(1); mira.visible = miraIn.visible = true;
}
export function aimFrame(m, me, inp, figs, t, penVe) {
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
  const p = me >= 0 ? m.P[me] : null;
  // 2) soy el arquero y me tiran: un aro marca por dónde va a pasar y se cierra cuando toca lanzarse (en los penales no: ahí hay que adivinar)
  mira.visible = miraIn.visible = miraP.visible = false; const tiro = p && p.role === 'POR' && m.ph === 'play' && b.owner < 0 && !!(b.tiro ?? b.shot) && penaltyTaker(m) < 0 && !m.fk && !m.tanda;
  if (!tiro) miraT = 0; else { if (!miraT) miraT = t; const q = cruce(b, p.x); if (t - miraT > 0.1 && q.t < 1.1 && Math.abs(q.z) < GW + 0.9 && q.y < GHT + 0.8 && Math.hypot(b.x - p.x, b.z - p.z) < 34) { const y = Math.max(0.35, q.y); mira.position.set(p.x, y, q.z); miraIn.position.set(p.x, y, q.z); mira.scale.setScalar(1 + 2.4 * Math.max(0, q.t - 0.12)); mira.material.color.set(q.t < 0.3 ? '#ff5a3c' : '#5ee0ff'); miraP.position.set(p.x, y / 2, q.z); miraP.scale.y = y; mira.visible = miraIn.visible = miraP.visible = true; } }
  penMira(m, me, inp, penVe);
  // 3) línea de pase de mi jugador (también al sacar con las manos)
  line.visible = tgtRing.visible = false;
  if (!p || b.owner !== p.i || m.ph !== 'play' || penaltyTaker(m) >= 0) return;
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
export function aimStats() { return { land: !!(land && land.visible), line: !!(line && line.visible), target: !!(tgtRing && tgtRing.visible), mira: !!(mira && mira.visible), color: lineMat ? '#' + lineMat.color.getHexString() : null, dashed: !!(lineMat && lineMat.map) }; }
