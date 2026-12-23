// LA BANDA: los dos DT en su zona técnica (caminan, gritan, festejan, reclaman) y los dos jueces de línea con su banderín.
import * as THREE from '../../vendor/three.module.js';
import { L, WD } from '../sim/const.js';
import { dtOf } from '../data/caras.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DX = 12.5, PX = 14.7, DZ = -(WD + 1.3), LZ = WD + 0.32;
let props = [null, null], dts = [null, null], lin = [null, null], flags = [], key = '', S = null;
const fresh = () => ({ d: [0, 1].map((i) => ({ x: i ? DX : -DX, k: '', T: 0, next: 1.5 + i * 2, f: Math.PI / 2 })), l: [0, 1].map((i) => ({ x: i ? L * 0.5 : -L * 0.5, up: 0, f: 0 })) });
export function bandaReset(m, make, drop) { // nuevos DT para cada partido
  const T = m.cfg && m.cfg.teams ? m.cfg.teams : [], k = T.map((t) => (t && t.name) || '').join('|'); S = fresh();
  if (k === key && dts[0]) return; key = k; for (const f of dts) if (f) drop(f);
  dts = [0, 1].map((i) => { const D = dtOf((T[i] && T[i].name) || 'Equipo ' + i); return make({ jersey: D.suit, jersey2: '#f1f5f9', shorts: D.pants, socks: D.pants, pattern: 'liso', num: 0, numCol: '#1f2937', crest: 'DT', look: { ...D.look, pants: D.pants } }); });
  props = [0, 1].map((i) => { if (props[i] && props[i].parent) props[i].parent.remove(props[i]); return mkProp(m.cfg && m.cfg.lvl, dts[i].root.parent, i); });
  if (!lin[0]) lin = [0, 1].map((i) => { const f = make({ jersey: '#141414', jersey2: '#f5c542', shorts: '#111111', socks: '#111111', pattern: 'hombros', num: 0, crest: '', look: i ? { skin: '#e0ac69', hair: 2, hairC: '#3a2410', beard: 3, tall: 62, wide: 40, boots: '#111111' } : { skin: '#8d5524', hair: 0, hairC: '#111111', beard: 1, tall: 40, wide: 60, boots: '#111111' } });
    const g = new THREE.Group(), st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 5), new THREE.MeshLambertMaterial({ color: '#e8e8e8' })), fl = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.26), new THREE.MeshLambertMaterial({ color: i ? '#ff7a1a' : '#ffd400', side: THREE.DoubleSide, emissive: i ? '#40200a' : '#403400' })); st.position.y = -0.31; fl.position.set(0.17, -0.47, 0); g.add(st, fl); g.position.set(0, -0.28, 0); (f.armR.fore || f.armR).add(g); flags.push(g); return f; });
}
// lo que el DT tiene a mano para desquitarse: en el barrio una jaba de colas, arriba una nevera con botellas
const PG = new THREE.BoxGeometry(0.42, 0.26, 0.3), BG = new THREE.CylinderGeometry(0.03, 0.035, 0.22, 6), PM = {};
const pm = (c) => PM[c] || (PM[c] = new THREE.MeshLambertMaterial({ color: c }));
function mkProp(lvl, scene, i) {
  if (!scene) return null; const g = new THREE.Group(), pro = (lvl | 0) >= 3, b = new THREE.Mesh(PG, pm(pro ? '#2f6fb0' : '#c0392b')); b.position.y = 0.13; g.add(b);
  for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(BG, pm(pro ? '#dbeafe' : '#4a2a18')); c.position.set(-0.13 + (k % 2) * 0.26, 0.32, k > 1 ? 0.08 : -0.08); g.add(c); }
  g.position.set(i ? PX : -PX, 0, DZ - 0.1); scene.add(g); return g;
}
// qué pasó: gol, falta, saque de arquero, tarjeta, grito del DT
export function bandaEvent(k, t) {
  if (!S) return; const go = (i, a, T) => { S.d[i].k = a; S.d[i].T = T; };
  if (k === 'goal') { go(t, 'fest', 4.5); go(1 - t, Math.random() < 0.55 ? 'berrinche' : 'cabeza', 4); S.d[1 - t].bt = 0; for (const l of S.l) l.up = 0; } else if (k === 'foul') { go(t, 'reclamo', 2.6); S.l[Math.random() < 0.5 ? 0 : 1].up = 1.4; } else if (k === 'out') S.l[t ? 1 : 0].up = 1.5; else if (k === 'uy') go(t, 'cabeza', 1.6); else if (k === 'plan') go(t, 'grita', 3); else if (k === 'grito0') go(t, 'aplaude', 3); else if (k === 'grito1') go(t, 'calma', 3); else if (k === 'grito2') go(t, 'grita', 3); else if (k === 'combo') go(t, 'fest', 4);
}
const mix = (g, x, y, z, w) => { g.rotation.x += (x - g.rotation.x) * w; g.rotation.y += (y - g.rotation.y) * w; g.rotation.z += (z - g.rotation.z) * w; };
export function bandaFrame(m, bp, t, dt, anim, fake, low, skipDt) {
  if (!S || !dts[0]) return; for (const p of props) if (p) p.visible = true; const play = m.ph === 'play', bx = bp.x, bz = bp.z, own = m.ball && m.ball.owner >= 0 ? m.P[m.ball.owner].t : -1;
  for (let i = 0; i < 2; i++) {
    const f = dts[i], s = S.d[i]; if (skipDt === i) { f.root.visible = false; continue; } f.root.visible = true; s.T = Math.max(0, s.T - dt); s.next -= dt; if (!s.T) s.k = '';
    if (play && !s.k && s.next <= 0) { s.next = 3.5 + Math.random() * 5; const c = own === i ? ['senala', 'grita', 'aplaude'] : ['grita', 'calma', 'brazos']; s.k = c[Math.floor(Math.random() * 3)]; s.T = 1.5 + Math.random() * 1.4; }
    const base = i ? DX : -DX, // a los lados: en el centro los tapaba el marcador
      tx = m.ph === 'half' ? base : base + clamp((bx - base) * 0.12, -1.3, 1.3), dx = tx - s.x, v = Math.abs(dx) < 0.25 || s.k === 'cabeza' ? 0 : clamp(dx * 1.1, -1.7, 1.7); s.x += v * dt; s.v = (s.v || 0) + (v - (s.v || 0)) * Math.min(1, dt * 6);
    if (s.k === 'berrinche') { tantrum(f, props[i], s, i, t, dt, anim, fake); continue; }
    if (props[i] && props[i].userData.off && !s.k) { props[i].userData.off = 0; props[i].rotation.set(0, 0, 0); props[i].position.set(i ? PX : -PX, 0, DZ - 0.1); }
    const want = Math.atan2(bz - DZ, bx - s.x); let d = want - s.f; d = Math.atan2(Math.sin(d), Math.cos(d)); s.f += d * Math.min(1, dt * 5); f.rx = s.x; f.rz = DZ; f.rf = s.f;
    anim(f, fake(80 + i, s.v, 0, s.k === 'fest' ? 8 : 0), t, dt); if (s.k === 'fest') continue;
    const A = f.armL, B = f.armR, eA = A.fore, eB = B.fore, w = s.k ? Math.min(1, s.T * 5) : 1, q = Math.sin(t * 9 + i); f.gw = s.k !== f.gk ? 0 : Math.min(1, (f.gw || 0) + dt * 6); f.gk = s.k; const W = w * f.gw, e = (g, z) => { if (g) g.rotation.z += (z - g.rotation.z) * W; };
    if (s.k === 'senala') { mix(B, -0.15, 0, 1.55, W); e(eB, 0.08); mix(A, 0.25, 0, 0.1, W); e(eA, 1.2); } // señala adónde ir
    else if (s.k === 'grita') { mix(A, 0.35, 0, 1.75, W); mix(B, -0.35, 0, 1.75, W); e(eA, 1.75); e(eB, 1.75); f.tilt.rotation.z -= 0.16 * W; } // manos en la boca
    else if (s.k === 'aplaude') { const z = 1.05 + q * 0.05; mix(A, -0.22 + Math.max(0, q) * 0.3, 0, z, W); mix(B, 0.22 - Math.max(0, q) * 0.3, 0, z, W); e(eA, 0.9); e(eB, 0.9); }
    else if (s.k === 'calma') { const z = 1.1 + Math.sin(t * 5) * 0.22; mix(A, 0.2, 0, z, W); mix(B, -0.2, 0, z, W); e(eA, 0.35); e(eB, 0.35); }
    else if (s.k === 'brazos' || s.k === 'reclamo') { mix(A, 1.15, 0, 0.7 + q * 0.12, W); mix(B, -1.15, 0, 0.7 - q * 0.12, W); e(eA, 0.7); e(eB, 0.7); if (s.k === 'reclamo') f.tilt.rotation.z -= 0.1; }
    else if (s.k === 'cabeza') { mix(A, 0.5, 0, 2.75, W); mix(B, -0.5, 0, 2.75, W); e(eA, 1.95); e(eB, 1.95); f.tilt.rotation.z -= 0.18 * W; }
    else if (Math.abs(s.v) < 0.4) { mix(A, 0.3, 0, 0.72, W); mix(B, -0.3, 0, 0.72, W); e(eA, 1.75); e(eB, 1.75); A.rotation.y += -0.5 * W; B.rotation.y += 0.5 * W; } // brazos cruzados
  }
  for (let i = 0; i < 2; i++) { // cada juez cuida una mitad, a la altura del último defensa (o del balón si está más adelante)
    const f = lin[i], s = S.l[i]; f.root.visible = !low; if (low) continue; const sd = i ? 1 : -1, z = sd * LZ, D = m.P.filter((p) => !(p.outT > 0) && sd * p.x > 0).map((p) => sd * p.x).sort((a, b) => b - a), tx = sd * clamp(m.ph === 'goal' || m.ph === 'half' ? L * 0.3 : Math.max(D[1] ?? 2, sd * bx), 0.5, L - 0.4);
    const v = clamp((tx - s.x) * 2.2, -7.4, 7.4) * (Math.abs(tx - s.x) < 0.25 ? 0 : 1); s.v = (s.v || 0) + (v - (s.v || 0)) * Math.min(1, dt * 5); s.x += s.v * dt; s.up = Math.max(0, s.up - dt);
    const fa = Math.abs(s.v) > 4.2 ? (s.v > 0 ? 0 : Math.PI) : Math.atan2(bz - z, bx - s.x); let d = fa - s.f; d = Math.atan2(Math.sin(d), Math.cos(d)); s.f += d * Math.min(1, dt * 7); f.rx = s.x; f.rz = z; f.rf = s.f;
    anim(f, fake(84 + i, s.v, 0, 0), t, dt); const k = Math.min(1, s.up * 5, (1.5 - s.up) * 6 + 0.2); if (s.up > 0) { mix(f.armR, 0, 0, 2.95, k); if (f.armR.fore) f.armR.fore.rotation.z *= 1 - k; }
  }
}
// BERRINCHE: va hasta la jaba, la patea y se agarra la cabeza
function tantrum(f, pr, s, i, t, dt, anim, fake) {
  const px = i ? PX : -PX, sd = i ? 1 : -1, tx = px - sd * 0.62; s.bt = (s.bt || 0) + dt; const far = Math.abs(tx - s.x) > 0.08 && !(pr && pr.userData.off) && s.bt < 1.6, vx = far ? clamp((tx - s.x) * 5, -3.4, 3.4) : 0; s.x += vx * dt; s.v = vx;
  const fa = sd > 0 ? 0 : Math.PI; let d = fa - s.f; d = Math.atan2(Math.sin(d), Math.cos(d)); s.f += d * Math.min(1, dt * 10); f.rx = s.x; f.rz = DZ; f.rf = s.f; anim(f, fake(80 + i, vx, 0, 0), t, dt);
  if (far) { s.kt = 0; return; } s.kt = (s.kt || 0) + dt; const k = s.kt, A = f.armL, B = f.armR;
  if (k < 0.5) { const q = k < 0.16 ? -0.9 * (k / 0.16) : -0.9 + 2.2 * Math.min(1, (k - 0.16) / 0.1), out = 1 - clamp((k - 0.36) / 0.14, 0, 1); f.legR.rotation.z += (q - f.legR.rotation.z) * out; if (f.legR.shin) f.legR.shin.rotation.z *= 1 - out; f.tilt.rotation.z += 0.14 * out; }
  else { const w = Math.min(1, (k - 0.5) * 4, s.T * 5); mix(A, 0.5, 0, 2.75, w); mix(B, -0.5, 0, 2.75, w); for (const g of [A.fore, B.fore]) if (g) g.rotation.z += (1.95 - g.rotation.z) * w; f.tilt.rotation.z -= 0.18 * w; }
  if (pr && k > 0.24) { const u = Math.min(0.9, k - 0.24); pr.userData.off = 1; pr.position.set(px + sd * u * 3.2, Math.max(0, 2.6 * u - 4.9 * u * u * 0.75), DZ - 0.1); pr.rotation.z = -sd * Math.min(Math.PI * 0.5, u * 4); if (pr.rotation.z && u > 0.6) pr.position.y = Math.max(pr.position.y, 0.2); }
}
export const bandaFigs = () => [...dts, ...lin];
export const bandaHide = () => { for (const p of props) if (p) p.visible = false; for (const f of [...dts, ...lin]) if (f) f.root.visible = false; };
