// MINI CINEMÁTICAS DENTRO DEL PARTIDO: bronca, perro, dron, hincha, apagón, DT, novia, VAR, tarjetas, gol, himno y final.
// Solo dibujo: mira el estado del partido (el mismo para el anfitrión y los invitados), acomoda a los muñecos y pone la cámara.
import * as THREE from '../../vendor/three.module.js';
import { L, WD, clamp } from '../sim/const.js';
import { act, grab, fade } from './pose.js';

const PI = Math.PI, sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const E = { kind: null, T: 0, shot: '', card: null, goal: null, cap: '' };
const pos = new THREE.Vector3(), tgt = new THREE.Vector3(), a0 = new THREE.Vector3(), b0 = new THREE.Vector3();
let fov = 42;
export const sceneNow = () => (E.kind ? { kind: E.kind, cap: E.cap } : null);
export function sceneCard(kind, i) { if (i >= 0) E.card = { i, kind, t: 0 }; }
export function sceneGoal(i, own) { E.goal = i >= 0 && !own ? { i, t: -0.95 } : null; } // primero se ve un momento la red estirarse; después, el festejo
export function sceneReset() { E.kind = null; E.T = 0; E.shot = ''; E.card = E.goal = null; }

// gesto encima de la animación normal, con mezcla para que no salte
const cp = (s) => ({ q: s.q.map((q) => q.clone()), p: s.p.clone(), b: s.b.clone(), y: s.y });
function play(f, kind, T, n, dt, o) {
  if (!f) return; const keep = f.jsn;
  if (f.actK !== kind) { const src = f.actK != null && f.actJ ? f.actJ : keep; f.actF = src ? cp(src) : null; f.actFT = 0; f.actK = kind; }
  act(f, kind, T, n, o || {}); f.actSeen = 1;
  if (f.actF) { f.actFT += dt; const k = f.actFT / 0.22; if (k >= 1) f.actF = null; else { const j = f.jfr; f.jfr = f.actF; fade(f, k); f.jfr = j; } }
  f.jsn = f.actJ || null; grab(f); f.actJ = f.jsn; f.jsn = keep;
}
// los que dejaron de actuar vuelven a la animación normal sin salto
function settle(list) { for (const f of list) { if (!f) continue; if (f.actK != null && !f.actSeen) { if (f.actJ) { f.jfr = cp(f.actJ); f.fadeT = 0; } f.actK = null; f.actF = null; f.evF = null; } f.actSeen = 0; } }
function turn(f, x, z, dt) { const w = Math.atan2(z - f.root.position.z, x - f.root.position.x), c = f.evF ?? f.rf; let d = w - c; d = Math.atan2(Math.sin(d), Math.cos(d)); f.evF = c + d * Math.min(1, dt * 6); f.root.rotation.y = -f.evF; }
function put(C, i, x, z, face) { const f = C.figs[i]; f.root.position.set(x, 0, z); f.root.rotation.y = -face; f.evF = face; if (C.blobs[i]) C.blobs[i].position.set(x, 0.025, z); if (C.rings[i]) C.rings[i].visible = false; f.rx = x; f.rz = z; }
function putRef(C, x, z, face) { const r = C.ref; if (!r) return; r.root.position.set(x, 0, z); r.root.rotation.y = -face; r.root.visible = true; }

// una toma: si cambia el nombre es un corte; si es la misma, la cámara sigue suave
function shot(C, id, px, py, pz, lx, ly, lz, f = 38, ease = 4) {
  px = clamp(px, -(L + 1.5), L + 1.5); pz = clamp(pz, -(WD + 1.2), WD + 1.2); a0.set(px, py, pz); b0.set(lx, ly, lz);
  if (E.shot !== id) { E.shot = id; pos.copy(a0); tgt.copy(b0); fov = f; } else { const q = Math.min(1, C.dt * ease); pos.lerp(a0, q); tgt.lerp(b0, q); fov += (f - fov) * q; }
  const h = 0.012; C.camera.position.set(pos.x + Math.sin(C.t * 1.7) * h, pos.y + Math.sin(C.t * 2.3) * h, pos.z); C.camera.lookAt(tgt);
  if (Math.abs(C.camera.fov - fov) > 0.01) { C.camera.fov = fov; C.camera.updateProjectionMatrix(); }
}
const side = (z) => (z > WD - 5 ? -1 : 1); // la cámara siempre queda dentro de la cancha

function fight(C, T) {
  const F = C.m.fight, A = C.figs[F.a], B = C.figs[F.b], n = C.figs.length; if (!A || !B) return false;
  const ax = A.rx, az = A.rz, bx = B.rx, bz = B.rz, d = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / d, uz = (bz - az) / d, mx = (ax + bx) / 2, mz = (az + bz) / 2;
  let nx = -uz, nz = ux; if (nz * side(mz) < 0) { nx = -nx; nz = -nz; }
  if (d < 4) { play(A, 23, T, F.a, C.dt); play(B, 24, T, F.b, C.dt); }
  const P = C.m.P, ta = P[F.a].t;
  for (let i = 0; i < n; i++) {
    const p = P[i], f = C.figs[i]; if (i === F.a || i === F.b || p.outT > 0 || Math.hypot(p.vx, p.vz) > 0.7) continue;
    const mine = p.t === ta ? A : B, dd = Math.hypot(f.rx - mine.rx, f.rz - mine.rz);
    if (p.role === 'POR') play(f, 28, T, i, C.dt); else if (dd < 1.15 && T > 2.3) { turn(f, mine.rx, mine.rz, C.dt); play(f, 25, T, i, C.dt); }
    else { turn(f, mx, mz, C.dt); play(f, [26, 27, 33, 26][i % 4], T, i, C.dt); }
  }
  const go = sm(0.4, 2.1, T), inn = sm(3.6, 4.1, T), rx = mx - nx * (4.6 - go * 3.2 - inn * 1.1), rz = mz - nz * (4.6 - go * 3.2 - inn * 1.1), rf = Math.atan2(nz, nx) + (T > 5.2 ? -0.5 : T > 4.4 ? 0.5 : 0);
  if (C.ref) { putRef(C, rx, rz, rf); if (T > 2.1 || T < 0.4) play(C.ref, 31, T, 7, C.dt); C.refCard.material.color.set('#ffd400'); C.refCard.visible = T > 4.55; }
  if (T < 1.62) shot(C, 'f1', mx + nx * (3.5 - T * 0.4) - ux * 0.7, 1.5, mz + nz * (3.5 - T * 0.4) - uz * 0.7, mx, 1.35, mz, 36);
  else if (T < 2.45) shot(C, 'f2', bx + ux * 1.7 + nx * 1.2, 1.8, bz + uz * 1.7 + nz * 1.2, ax, 1.35, az, 40);
  else if (T < 4.25) { const a = Math.atan2(nz, nx) - 0.55 + (T - 2.45) * 0.45; shot(C, 'f3', mx + Math.cos(a) * 5, 2.2, mz + Math.sin(a) * 5, mx, 1.15, mz, 40, 8); }
  else shot(C, 'f4', rx + nx * 3.9 + ux * 0.9, 1.15, rz + nz * 3.9 + uz * 0.9, rx, 1.6, rz, 36);
  E.cap = '🥊 ¡BRONCA! ' + P[F.a].name + ' vs ' + P[F.b].name; return true;
}

function watchers(C, x, z, kinds, T) { C.m.P.forEach((p, i) => { const f = C.figs[i]; if (p.outT > 0 || Math.hypot(p.vx || 0, p.vz || 0) > 0.6) return; turn(f, x, z, C.dt); play(f, kinds[i % kinds.length], T, i, C.dt); }); }
function invader(C, T) {
  const d = C.m.dog, k = clamp(T / (d.dur || 9), 0, 1), x = d.x, z = d.z, s = side(z);
  if (d.kind === 'dog') {
    watchers(C, x, z, [29, 28, 29, 27, 26], T); E.cap = '🐕 ¡PERRO EN LA CANCHA!'; const g = C.dog; if (!g) return false; const h = -g.rotation.y;
    if (k < 0.22) shot(C, 'd1', x + 2.6, 0.9, z + d.dir * 4.4, x, 0.45, z, 40);
    else if (k < 0.62) shot(C, 'd2', x + 2.9, 0.85, z + 3.1 * s, x, 0.45, z, 40, 6);
    else if (k < 0.78) shot(C, 'd3', x + Math.cos(h + 0.6) * 2.3, 0.75, z + Math.sin(h + 0.6) * 2.3, x, 0.55, z, 34);
    else shot(C, 'd4', x - 7, 2.4, clamp(z - d.dir * 6, -WD + 2, WD - 2), x, 0.5, z, 38, 3);
    return true;
  }
  if (d.kind === 'drone') {
    const u = C.util, g = C.drone; if (!u || !g) return false; watchers(C, x, z, [28, 27, 29, 26], T); E.cap = '🎈 ¡UN DRON EN LA CANCHA!';
    if (k < 0.24) shot(C, 'r1', g.position.x + 0.9, g.position.y + 0.9, g.position.z + d.dir * 2.6, g.position.x * 0.45 + u.rx * 0.55, g.position.y * 0.5, g.position.z * 0.45 + u.rz * 0.55, 46, 8);
    else if (k < 0.52) shot(C, 'r2', g.position.x - 1.6, 2.7, clamp(g.position.z + 2.7 * s, -WD, WD), g.position.x, g.position.y - 0.25, g.position.z, 42, 7);
    else if (k < 0.8) shot(C, 'r3', (u.rx + x) / 2 + 1, 1.7, (u.rz + z) / 2 + 6 * s, (u.rx + x) / 2, 2.1, (u.rz + z) / 2, 44, 6);
    else shot(C, 'r4', u.rx + 1.4, 1.3, u.rz + 4.2 * s, u.rx, 1.7, u.rz, 38);
    return true;
  }
  if (d.kind === 'fan') {
    const f = C.fan, g = C.guard; if (!f || !g) return false; watchers(C, x, z, [29, 28, 27, 29], T); E.cap = '🏃 ¡INVASIÓN DE HINCHA!';
    const h = f.rf;
    if (k > 0.48 && k < 0.62) { f.root.rotation.y = -(PI / 2) * s; play(f, 14, T - 0.48 * d.dur, 3, C.dt); }
    if (k > 0.87) { const gx = x - Math.cos(h) * 0.62, gz = z - Math.sin(h) * 0.62; g.root.position.set(gx, 0, gz); g.root.rotation.y = -h; play(g, 25, T, 1, C.dt); play(f, 27, T, 2, C.dt); }
    if (k < 0.2) shot(C, 'h1', x + 4, 1.6, z + d.dir * 7, x, 1.1, z, 42);
    else if (k < 0.48) shot(C, 'h2', x + 3.4, 1.2, z + 4 * s, x, 1.1, z, 42, 3.4);
    else if (k < 0.62) shot(C, 'h3', x + 0.6, 1.5, z + 2.9 * s, x, 1.3, z, 36);
    else if (k < 0.87) shot(C, 'h4', x + 1, 3.2, z + 8.5 * s, (x + g.rx) / 2, 0.9, (z + g.rz) / 2, 42, 3.5);
    else shot(C, 'h5', x + 1.6, 1.4, z + 3.4 * s, x, 1.25, z, 36);
    return true;
  }
  if (d.kind === 'blackout') {
    watchers(C, 0, -WD - 8, [28, 27, 12, 28], T); E.cap = '💡 ¡APAGÓN EN EL ESTADIO!';
    if (k < 0.62) { const a = -PI / 2 - 0.9 + k * 2.4; shot(C, 'b1', 0, 1.8, 7, Math.cos(a) * 30, 5.5, 7 + Math.sin(a) * 30, 50, 8); }
    else { const f = C.figs[C.me >= 0 ? C.me : 3]; const h = f.evF ?? f.rf; shot(C, 'b2', f.rx + Math.cos(h + 0.4) * 2.8, 1.6, f.rz + Math.sin(h + 0.4) * 2.8, f.rx, 1.4, f.rz, 38); }
    return true;
  }
  if (d.kind === 'dt') {
    const f = C.dt3; if (!f) return false; const Z = -(WD - 0.6), X = d.x; E.cap = '🟨 ¡TARJETA AL DIRECTOR TÉCNICO!';
    f.root.visible = true; f.root.position.set(X, 0, Z); const face = T > 2 ? Math.atan2(1.5, 1.1) : PI / 2 - 0.3; f.root.rotation.y = -face; play(f, 33, T, 5, C.dt);
    const w = sm(0.6, 2.3, T), rx = X + 1.1 + (1 - w) * 5, rz = Z + 1.5 + (1 - w) * 4; putRef(C, rx, rz, Math.atan2(Z - rz, X - rx)); if (T > 2.3) play(C.ref, 31, T + 2.1, 7, C.dt); C.refCard.material.color.set('#ffd400'); C.refCard.visible = T > 2.65;
    if (T < 1.9) shot(C, 'c1', X + 0.9, 1.6, Z + 3.4, X, 1.4, Z, 36);
    else if (T < 3.4) shot(C, 'c2', X - 1.1, 1.75, Z - 1.1, rx, 1.6, rz, 46);
    else shot(C, 'c3', X + 0.3, 1.6, Z + 2.5, X, 1.5, Z, 36);
    return true;
  }
  return false;
}
function girlfriend(C, T) {
  const i = C.m.gf.i, s = C.figs[i], g = C.gf; if (!s || !g) return false; const sd = side(s.rz); E.cap = '💋 ¡LA NOVIA DE ' + String(C.m.P[i].name).toUpperCase() + '!';
  if (T < 1.7) { turn(s, g.rx, g.rz, C.dt); play(s, 38, 0, i, C.dt); shot(C, 'g1', (g.rx + s.rx) / 2 - 1.6, 1.6, (g.rz + s.rz) / 2 + 4.6 * sd, (g.rx + s.rx) / 2, 1.2, (g.rz + s.rz) / 2, 42); return true; }
  const x = g.rx - 0.3, z = g.rz; s.root.position.set(x - 0.12, 0, z); s.root.rotation.y = 0; s.evF = 0; g.root.position.set(x + 0.32, 0, z); g.root.rotation.y = PI; play(s, 30, T, 2, C.dt); play(g, 30, T, 1, C.dt);
  const a = PI / 2 * sd + (T - 1.7) * 0.22; shot(C, 'g2', x + Math.cos(a) * 3, 1.6, z + Math.sin(a) * 3, x + 0.1, 1.4, z, 36, 8); return true;
}
function himno(C, k, sec) {
  // formados mirando a la cámara principal: nuestro equipo a la izquierda, el rival a la derecha, el árbitro al medio
  const P = C.m.P, T = k * sec, n = [0, 0], cap = [P.findIndex((p) => p.t === 0 && p.human), P.findIndex((p) => p.t === 1 && p.human)]; if (cap[0] < 0) cap[0] = 4; if (cap[1] < 0) cap[1] = 9;
  const long = sec > 7, tA = long ? 2.3 : 1.6, tC = long ? sec - 2.6 : 99; if (T < tA - 0.05) return false;
  const greet = T >= tC;
  P.forEach((p, i) => { const s = p.t ? 1 : -1, j = n[p.t]++; if (greet && i === cap[p.t]) { put(C, i, s * 0.52, 1.7, s < 0 ? 0 : PI); play(C.figs[i], 38, T - tC, i, C.dt); } else { put(C, i, s * (1.15 + j * 0.95), 0, PI / 2); play(C.figs[i], greet ? 12 : 36, T, i, C.dt); } });
  if (C.ref) { putRef(C, 0, greet ? 0.9 : 0, PI / 2); play(C.ref, 12, T, 7, C.dt); C.refCard.visible = false; }
  if (greet) { shot(C, 'k2', 1.3, 1.65, 5.4, 0, 1.25, 1.5, 36); E.cap = '🤝 SALUDO DE CAPITANES'; }
  else { const q = (T - tA) / ((long ? tC : sec) - tA), x = -5.4 + q * 10.8; shot(C, 'k1', x - 0.5, 1.62, 2.9, x, 1.5, 0, 38, 14); E.cap = '🎶 SUENAN LOS HIMNOS'; }
  return true;
}
function final(C, S) {
  const r = C.m.result; if (!r) return false; const e = S.t, w = S.w; let J = C.m.P.findIndex((p) => p.t !== w && p.human); if (J < 0) J = (1 - w) * 5 + 3; const i = Number.isInteger(r.mvp) ? r.mvp : -1;
  if (e > 3.6 && w >= 0) C.m.P.forEach((p, j) => { if (p.t !== w && !(p.outT > 0)) play(C.figs[j], j !== J && j % 3 === 2 ? 27 : 35, e, j, C.dt); });
  if (e > 3.7 && e < 6.3 && C.figs[i]) { const f = C.figs[i], h = f.rf + 0.45 - (e - 3.7) * 0.2; shot(C, 'm1', f.rx + Math.cos(h) * 3.1, 1.35, f.rz + Math.sin(h) * 3.1, f.rx, 1.35, f.rz, 38, 8); E.cap = '⭐ FIGURA DEL PARTIDO: ' + String(C.m.P[i].name).toUpperCase(); return true; }
  if (e >= 6.3 && w >= 0) { const f = C.figs[J], h = f.rf + 0.5; shot(C, 'm2', f.rx + Math.cos(h) * 4, 0.95, f.rz + Math.sin(h) * 4, f.rx, 0.75, f.rz, 38); E.cap = '💔 LA CARA DE LA DERROTA'; return true; }
  return false;
}

// EL GOLEADOR: la cámara corre a su lado, lo rodea de frente mientras festeja y termina bajita, con los compañeros y la gente detrás
function scorer(C, T) {
  const f = C.figs[E.goal.i], p = C.m.P[E.goal.i]; if (!f || !p) return false;
  const v = Math.hypot(p.vx || 0, p.vz || 0), y = 1.42 + clamp((f.tilt.position.y || 0) * 0.75, -0.55, 0.6) + (f.root.position.y || 0) * 0.6, sd = f.rz >= 0 ? 1 : -1;
  if (E.goal.still == null && T > 1 && v < 1) E.goal.still = T;
  const q = E.goal.still == null ? -1 : T - E.goal.still;
  if (q < 0) { const h = v > 1 ? Math.atan2(p.vz, p.vx) : f.rf, a = h + 0.75 * (Math.cos(h) * sd > 0 ? -1 : 1); shot(C, 'o1', f.rx + Math.cos(a) * 4.2, 1.15, f.rz + Math.sin(a) * 4.2, f.rx, y, f.rz, 42, 5); }
  else if (q < 2.1) { const a = -PI / 2 * sd - 0.75 + q * 0.6, r = 5.6 - q * 0.45; shot(C, 'o2', f.rx + Math.cos(a) * r, 1.35 + q * 0.08, f.rz + Math.sin(a) * r, f.rx, y, f.rz, 36, 7); }
  else { const a = -PI / 2 * sd + 0.5 - (q - 2.1) * 0.3; shot(C, 'o3', f.rx + Math.cos(a) * (5 + (q - 2.1) * 0.6), 0.85 + (q - 2.1) * 0.35, f.rz + Math.sin(a) * (5 + (q - 2.1) * 0.6), f.rx, y + 0.1, f.rz, 46, 6); }
  return true;
}
// EXPULSADO: se va con la cabeza abajo y la cámara lo acompaña
function sentOff(C, T) {
  const f = C.figs[E.card.i], p = C.m.P[E.card.i]; if (!f || !p) return false;
  const h = Math.hypot(p.vx || 0, p.vz || 0) > 0.3 ? Math.atan2(p.vz, p.vx) : f.rf; E.cap = '🟥 ' + String(p.name).toUpperCase() + ' SE VA EXPULSADO';
  if (C.ref) { C.refCard.material.color.set('#e11d2e'); C.refCard.visible = T < 0.8; }
  if (T < 2.1) shot(C, 'x1', f.rx + Math.cos(h + 0.45) * 3.1, 1.25, f.rz + Math.sin(h + 0.45) * 3.1, f.rx, 1.3, f.rz, 38, 5);
  else shot(C, 'x2', f.rx - Math.cos(h - 0.35) * 4.2, 1.9, f.rz - Math.sin(h - 0.35) * 4.2, f.rx + Math.cos(h) * 1.5, 1.2, f.rz + Math.sin(h) * 1.5, 42, 4);
  return true;
}
// se llama en cada cuadro, después de dibujar a todos. Devuelve true si la escena manda la cámara
export function sceneFrame(C) {
  const m = C.m; let kind = null, T = 0, ok = false;
  if (C.off) { if (E.kind) stop(C); if (E.goal) E.goal = null; settle(C.all); return false; }
  if (E.card && (E.card.t += C.dt) > (E.card.kind === 'r' ? 6 : 2.3)) E.card = null; if (E.goal && (E.goal.t += C.dt) > 6) E.goal = null;
  if (C.introT > 0) kind = 'himno';
  else if (m.drill) kind = null;
  else if (m.ph === 'end') kind = C.endS ? 'final' : null;
  else if (m.fight && m.ph === 'play') { kind = 'bronca'; T = m.fight.t; }
  else if (m.dog) { kind = m.dog.kind; T = m.dog.t; }
  else if (m.ph === 'goal' && m.varT > 0 && !(E.goal && E.goal.t < 1.2)) { kind = 'var'; T = 2.9 - m.varT; }
  else if (m.ph === 'goal' && m.gf) { kind = 'novia'; T = m.gf.t; }
  else if (m.ph === 'goal' && m.gs !== 'back' && m.gs !== 'rep' && E.goal && E.goal.t > 0.45) { kind = 'gol'; T = E.goal.t; }
  else if (E.card && E.card.t > 0.35 && ((m.fk && !m.fk.pen && m.fk.setup > 0.25) || m.fkSetup)) { kind = 'tarjeta'; T = E.card.t; }
  if (kind !== E.last) { E.last = kind; E.T = T; E.shot = ''; } else { E.T += C.dt * (m.slowT > 0 ? 0.4 : 1); const df = T - E.T; if (Math.abs(df) > 0.35) E.T = T; else E.T += df * Math.min(1, C.dt * 5); }
  T = Math.max(0, E.T); E.cap = '';
  if (kind === 'himno') ok = himno(C, C.introK, C.introDur);
  else if (kind === 'final') ok = final(C, C.endS);
  else if (kind === 'bronca') ok = fight(C, T);
  else if (kind === 'novia') ok = girlfriend(C, T);
  else if (kind === 'var') { const r = C.ref; if (r) { if (E.shot !== 'v1') E.vh = r.rf; const h = E.vh, x = r.root.position.x, z = r.root.position.z; r.root.rotation.y = -h; r.evF = h; play(r, 32, T, 7, C.dt); C.refCard.visible = false; shot(C, 'v1', x + Math.cos(h + 0.3) * 2.9, 1.65, z + Math.sin(h + 0.3) * 2.9, x, 1.5, z, 36, 16); E.cap = '📺 REVISIÓN DEL VAR'; ok = true; } }
  else if (kind === 'gol') ok = scorer(C, E.goal.t);
  else if (kind === 'tarjeta' && E.card.kind === 'r' && E.card.t > 2) ok = sentOff(C, E.card.t - 2);
  else if (kind === 'tarjeta') { const f = C.figs[E.card.i], r = C.ref; if (f && r) { const x = r.root.position.x, z = r.root.position.z, dx = x - f.rx, dz = z - f.rz, d = Math.hypot(dx, dz) || 1; if (d < 4) { shot(C, 't1', f.rx - dx / d * 1.5 + dz / d * 1.1, 1.85, f.rz - dz / d * 1.5 - dx / d * 1.1, x, 1.6, z, 44); E.cap = (E.card.kind === 'r' ? '🟥 ¡ROJA PARA ' : '🟨 AMARILLA PARA ') + String(m.P[E.card.i].name).toUpperCase(); ok = true; } } }
  else if (kind) ok = invader(C, T);
  settle(C.all);
  if (ok && kind !== 'himno') clear(C);
  if (ok) E.kind = kind; else if (E.kind) stop(C);
  return ok;
}
// quien se cruza pegado a la cámara y tapa la escena, no se dibuja en ese cuadro
function clear(C) {
  const c = C.camera.position, dx = tgt.x - c.x, dz = tgt.z - c.z, d = Math.hypot(dx, dz) || 1;
  const L0 = C.ref && !['bronca', 'var', 'tarjeta', 'dt'].includes(E.last) ? [...C.figs, C.ref] : C.figs; for (const r of C.rings) if (r) r.visible = false;
  const star = E.last === 'gol' && E.goal ? E.goal.i : -1, near = Math.min(d - 0.4, 1.5); // el que festeja nunca se oculta; los demás, solo si están pegados al lente
  L0.forEach((f, i) => { const x = f.root.position.x - c.x, z = f.root.position.z - c.z, al = (x * dx + z * dz) / d, lat = Math.abs(x * dz - z * dx) / d; if (i !== star && (al > -0.4 && al < near && lat < 0.5 + al * 0.2 || ((E.last === 'novia' && i !== C.m.gf.i || E.last === 'var') && Math.hypot(f.root.position.x - tgt.x, f.root.position.z - tgt.z) < 0.9))) { f.root.visible = false; if (C.blobs[i]) C.blobs[i].visible = false; } });
}
function stop(C) { E.kind = null; E.shot = ''; E.cap = ''; if (C.camera.fov !== 42) { C.camera.fov = 42; C.camera.updateProjectionMatrix(); } }
