// FÍSICAS DEL CUERPO (1.9.0): lleva a las figuras del juego los movimientos de la beta fisicas-futbol y las caídas con un cuerpo físico de verdad.
// Es solo dibujo: el partido (y el modo en línea) no depende de esto; cada PC calcula la caída por su cuenta. Si el motor no carga, quedan las caídas de antes.
import * as THREE from '../../vendor/three.module.js';
import * as P from './poses.js';
import { blando } from './pose.js';
import { cargaTiro, tiroPose, cargaPase, pasePose, marca, FIN, FINP } from './patada.js';
import { voleaPose, cabezaPose, palomaPose, tijeraPose, chilenaPose, FINT, FINC } from './aereo.js';
import { empujon, forcejeo, barridaPose, fuerza, DCH } from './contacto.js';
import { regatePose, picado, cuanto, tarda, DEN, DUR as DURG } from './regate.js';
import { quitePose, DQ } from './quite.js';
import { fija, vivo, gestos, acorta } from './fluido.js';
import { conBalon } from './balon.js';
import { rea0, reacciona, guantes, conGuantes } from './reaccion.js';
import { espera, estirada, enPiso, agarre, porAlto, DLEV } from './arquero.js';
const { clamp, sm, mix } = P, V3 = THREE.Vector3, Q4 = THREE.Quaternion, hyp = Math.hypot, TH = 0.46, SH = 0.47, S = 1.1;
const e = new THREE.Euler(), rot = (o, x, y, z) => o.setFromEuler(e.set(x, y, z, 'YXZ')), adif = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
// La beta usa x = izquierda, z = adelante; el juego usa x = adelante, z = derecha
const cv = (q) => q.set(q.z, q.y, -q.x, q.w), UP = new V3(0, 1, 0);
const JT = (f) => f.fj || (f.fj = [f.tilt, f.chest, f.head, f.armL, f.armL.fore, f.armR, f.armR.fore, f.legL, f.legL.shin, f.legL.shin.foot, f.legR, f.legR.shin, f.legR.shin.foot]), PAR = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 8, 0, 10, 11];
const Q = PAR.map(() => new Q4()), qy = new Q4(), q0 = new Q4(), q1 = new Q4(), q2 = new Q4(), qh = new Q4(), qk = new Q4(), H = new V3(), a = new V3(), b3 = new V3(), T = new V3(), X = new V3(), Y = new V3(), Z = new V3(), m4 = new THREE.Matrix4();
// pose de la beta → articulaciones de la figura. w: cuánto manda · yr, ox, oz: giro y corrimiento respecto del jugador (al levantarse)
function poner(f, p, w = 1, yr = 0, ox = 0, oz = 0) {
  if (w <= 0.001) return; qy.setFromAxisAngle(UP, yr); H.set(p.x, 0, p.z).applyQuaternion(qy); H.x += ox; H.z += oz; H.y = 0.07 + (p.y - 0.14) * S; rot(q0, p.pi, p.ya, p.ro).premultiply(qy); Q[0].copy(q0); rot(Q[1], p.cp, p.cy, p.cr); rot(Q[2], p.hp, p.hy, 0);
  for (const [L, s, i, j] of [['I', 1, 3, 7], ['D', -1, 5, 10]]) {
    rot(Q[i], 0, 0, s * p['ab' + L]).multiply(rot(q1, -p['sw' + L], 0, 0)); rot(Q[i + 1], -Math.max(0.03, p['el' + L]), 0, 0);
    T.set(s * 0.098, 0, 0).applyQuaternion(q0).add(H); a.set(p['fx' + L], 0, p['fz' + L]).applyQuaternion(qy); a.x += ox; a.z += oz; a.y = 0.07 + (p['fy' + L] - 0.09) * S;
    const lo = Math.max(p.loc, p['lo' + L]); if (lo > 0) { b3.set(p['fx' + L], (p['fy' + L] - 0.93) * S, p['fz' + L] * S).applyQuaternion(q0).add(H); a.lerp(b3, lo); }
    a.sub(T); const D = clamp(blando(a.length(), TH + SH - 0.004), 0.27, TH + SH - 0.004); a.normalize(); Z.set(0, 0, 1).applyQuaternion(q0); let ad = sm(0.5, 0.88, Math.abs(Z.dot(a))); X.crossVectors(Z, a); b3.set(1, 0, 0).applyQuaternion(q0); { const l = X.length(); if (l > 1e-3) ad = Math.max(ad, sm(0.2, -0.2, X.dot(b3) / l)); } /* la rodilla nunca apunta hacia atrás */ if (ad > 0) { b3.addScaledVector(a, -b3.dot(a)).normalize(); if (X.lengthSq() < 1e-4) X.copy(b3); X.normalize().lerp(b3, ad); } X.normalize(); // con la pierna hacia adelante (sentado, patada alta) la rodilla mira derecho y no se cruza
    const al = Math.acos(clamp((TH * TH + D * D - SH * SH) / (2 * TH * D), -1, 1)), kn = Math.PI - Math.acos(clamp((TH * TH + SH * SH - D * D) / (2 * TH * SH), -1, 1));
    Y.copy(a).applyAxisAngle(X, -al).negate(); Z.crossVectors(X, Y); qh.setFromRotationMatrix(m4.makeBasis(X, Y, Z)); rot(Q[j + 1], Math.max(0.03, kn), 0, 0); qk.copy(qh).multiply(Q[j + 1]);
    Q[j].copy(q0).invert().multiply(qh); Q[j + 2].copy(qy).slerp(q0, lo).multiply(rot(q1, p['fp' + L], p['fw' + L], 0)).premultiply(qk.invert());
  }
  const J = JT(f); for (let i = 0; i < 13; i++) { cv(Q[i]); if (w >= 0.999) J[i].quaternion.copy(Q[i]); else J[i].quaternion.slerp(Q[i], w); }
  a.set(0, 1, 0).applyQuaternion(Q[0]); b3.set(H.z - a.x, H.y - a.y, -H.x - a.z); f.tilt.position.lerp(b3, w);
}

/* ---------- MOVIMIENTOS: correr, patear, regatear, barrerse y levantarse ---------- */
const NOKICK = new Set([3, 7]), LOCO = new Set([0, 1, 2, 4, 5, 6, 10, 21, 23, 24, 25]), VUELO = new Set([3, 9, 15, 16, 19]), GRUPO = (s) => (s === 0 || s === 24 || s === 21 ? 0 : s);
const pin = (F, f, q, dt, p) => { q.t += dt; const dx = q.x - f.rx, dz = q.z - f.rz, c = Math.cos(f.rf), s = Math.sin(f.rf), z = dx * c + dz * s, x = dx * s - dz * c, w = sm(0, q.w, q.t) * (q.c ? 1 : 1 - sm(q.T - 0.1, q.T, q.t)); if (q.t > q.T || hyp(x, z) > 0.75) { F.plt = null; return; } const L = q.L; p['fx' + L] = mix(p['fx' + L], x, w); p['fz' + L] = mix(p['fz' + L], z, w); p['fy' + L] = mix(p['fy' + L], 0.09 + 0.1 * Math.sin(Math.PI * Math.min(1, q.t / q.w)), w); p['fp' + L] *= 1 - w; p['lo' + L] *= 1 - w; };
const tope = (x, a, b, c, d) => (x > a ? a + (b - a) * (1 - Math.exp(-(x - a) / (b - a))) : x < c ? c - (c - d) * (1 - Math.exp(-(c - x) / (c - d))) : x); // de a a b se frena de a poco (igual hacia el otro lado con c y d)
const clavar = (F, f, L, T1, w, v) => { const k = L === 'I' ? 1 : -1, c = Math.cos(f.rf), s = Math.sin(f.rf), d = 0.08 + Math.min(v, 5) * 0.07; F.plt = { L, t: 0, T: T1, w, x: f.rx + c * d + s * 0.16 * k, z: f.rz + s * d - c * 0.16 * k }; }; // pie de apoyo clavado en el pasto
// se llama desde animFig cuando ya está lista la pose de siempre. Devuelve true si esta pose manda
let lento = 1; // tiempo bala de la chilena: el cuerpo cae al mismo ritmo que el partido
export function cuerpo(f, p, t, dt, v, bp, B, toco = -1) {
  const F = f.fis || (f.fis = { ph: 0, lf: 0, ls: 0, mi: 0, gr: -1, kt: -1, mv: null, plt: null, co: null, lado: 1 }), st = p.anim, at = f.animT, g = GRUPO(st), nuevo = at === 0 && F.gr !== g, prev = F.gr; if (nuevo) F.gr = g;
  const c = Math.cos(f.rf), s = Math.sin(f.rf), vf = p.vx * c + p.vz * s, vl = -p.vx * s + p.vz * c, id = Math.max(dt, 1e-3), ez = 1 - Math.exp(-9 * dt);
  const ax = clamp((p.vx - (F.vx ?? p.vx)) / id, -40, 40), az = clamp((p.vz - (F.vz ?? p.vz)) / id, -40, 40); F.vx = p.vx; F.vz = p.vz; // el peso del cuerpo: se inclina al arrancar, frenar y girar
  F.lf += (clamp((ax * c + az * s) / 9.81 * 0.28, -0.3, 0.35) - F.lf) * ez; F.ls += (clamp((ax * s - az * c) / 9.81 * 0.3, -0.35, 0.35) - F.ls) * ez; const tu = -(f.turnS || 0); F.mi += (clamp(tu * 0.16, -1.2, 1.2) - F.mi) * (1 - Math.exp(-12 * dt));
  const sty = f.run | 0, esc = (sty === 2 ? 0.76 : 1) * (p.role === 'POR' ? 1 : acorta(F)), zan = P.stride(v) * esc * P.paso(v > 0.1 ? Math.abs(vl) / v : 0); F.ph = (F.ph + v * dt / zan) % 1; F.va = (F.va ?? v) + (v - (F.va ?? v)) * (1 - Math.exp(-(v > (F.va ?? v) ? 16 : 10) * dt));
  if (st === 7) { rea0(F).cayo = true; return ragdoll(f, p, t, dt, nuevo); } if (F.rag && !F.rag.vivo) soltar(f);
  if (st === 10 && prev === 7 || (st === 10 && F.sube)) { // LEVANTARSE: sentado o de rodillas, en cuclillas y de pie
    const u = F.sube; if (!u) return false; u.t += dt; const k = clamp(u.t / 1.0, 0, 1), r = 1 - sm(0.25, 1, k), yr = -(u.d = u.d == null ? adif(f.rf, u.yaw) : u.d + adif(u.d, adif(f.rf, u.yaw))) * r, /* sigue girando por el mismo lado aunque pase de media vuelta */ o = P.getup(0.12 + 0.88 * k, u.prone), dol = u.duele && !u.prone ? sm(0.05, 0.16, k) * (1 - sm(0.42, 0.62, k)) : 0, dx = u.x - f.rx, dz = u.z - f.rz; if (dol > 0) { for (const L of 'ID') { o['sw' + L] = mix(o['sw' + L], 0.95, dol); o['ab' + L] = mix(o['ab' + L], 0.05, dol); o['el' + L] = mix(o['el' + L], 0.5, dol); } o.cp += 0.25 * dol; o.hp += 0.2 * dol; } poner(f, o, 1, yr, (dx * s - dz * c) * r, (dx * c + dz * s) * r); return true; }
  if (st !== 10) F.sube = null;
  const pb = F.pb && bp && hyp(F.pb.x - f.rx, F.pb.z - f.rz) < 2.2 ? F.pb : bp; F.pp = pb; F.pb = bp ? { x: bp.x, y: bp.y, z: bp.z } : null; // dónde estaba el balón justo antes: al pegarle de primera ya salió disparado
  if (p.role === 'POR' && arquero(f, F, p, t, dt, v, vf, vl, bp, B, st, at, sty, toco, nuevo, prev)) { F.kt = -1; F.mv = null; F.plt = null; F.ar = null; return true; }
  const ar = aereo(f, F, p, t, dt, v, vf, vl, pb, B, st, at, sty, toco); if (ar) { F.kt = -1; F.mv = null; F.plt = null; return true; }
  if (!LOCO.has(st) || ((p.y || 0) > 0.05 && st !== 2)) { F.kt = -1; F.mv = null; F.plt = null; return false; }
  const cer = B && bp && hyp(bp.x - f.rx, bp.z - f.rz) < 1.7, lx = cer ? (bp.x - f.rx) * c + (bp.z - f.rz) * s : 0.4, lz = cer ? -(bp.x - f.rx) * s + (bp.z - f.rz) * c : 0;
  // PATADA: anim 1 sin cargar = echa la pierna atrás; anim 2 = el pie ya tocó el balón y sigue de largo
  if (st === 1 && p.chg) { F.kt = -1; { const pa = p.chg === 2; if (nuevo || !(F.cg > 0) || F.pas !== pa) { F.sab = true; F.pas = pa; F.cg = 0; F.L = Math.abs(lz) > 0.14 ? (lz < 0 ? 'I' : 'D') : 'D'; } F.cg = Math.max(0.01, Math.min(1, F.cg + clamp((p.chgT || 0) - F.cg, 0, dt * 2.5))); } }
  else if (st === 1 && B) { if (F.kt < 0 || F.kt > P.HIT) { if (F.kt > P.HIT) F.cg = 0; F.kt = 0.03; F.en = 1; F.fijo = false; if (!(F.cg > 0)) { F.sab = !!p.arm; F.pas = !(p.arm && p.arm.k === 'shot'); F.L = Math.abs(lz) > 0.14 ? (lz < 0 ? 'I' : 'D') : 'D'; F.cg = 0; } F.lg = F.pas && (F.cg > 0.22 || !!(p.arm && p.arm.long)); if (!(F.cg > 0.22)) F.mx = F.lg ? 1 : 0; F.pw = F.pas ? (F.lg ? 0.55 : 0.35) : 0.8; F.hi = 0; clavar(F, f, P.otro(F.L), 0.44, 0.08, v); } F.kt = Math.min(P.HIT, F.kt + dt * (P.HIT - 0.03) / 0.165); } // el pie llega al balón justo cuando sale
  else if (st === 2 && nuevo) { F.no = NOKICK.has(f.kick); if (F.kt < 0) { F.kt = prev === 25 ? 0.18 : 0.21; F.en = prev === 25 ? 0 : 0.05; F.sab = false; if (pb) { const X = (pb.x - f.rx) * c + (pb.z - f.rz) * s, Z = -(pb.x - f.rx) * s + (pb.z - f.rz) * c; if (Math.abs(Z) > 0.14) f.mir = Z < 0; F.b = { x: clamp(-Z, -0.4, 0.4), y: pb.y / S, z: clamp(X, 0.3, 1) / S }; F.fijo = true; } F.mx = B && B.vy > 3 ? 1 : 0; if (!(F.cg > 0)) F.L = f.mir ? 'I' : 'D'; if (!F.no) clavar(F, f, P.otro(F.L), 0.36, 0.03, v); } else F.kt = P.HIT; f.mir = F.L === 'I'; const sp = B ? hyp(B.vx, B.vz) : 12; if (!F.sab) F.pas = !(B && (B.tiro ?? !!B.shot)); // el juego avisa si fue tiro o pase
    F.lg = F.pas && !!B && B.vy > 3; F.pw = clamp(sp / 28, 0.25, 1); if (F.pas) F.pw = Math.min(F.pw, 0.7); F.hi = B ? clamp(B.vy / 9, 0, 1) : 0; }
  else if (F.kt >= 0) { F.kt += dt * (F.kt > 0.62 && (v > 0.8 || Math.abs(tu) > 1.5) ? 2.5 : 1); if (F.kt > (F.alt ? 0.95 : F.pas && !F.lg ? FINP : FIN) || st === 4 || st === 5 || st === 6 || st === 23) F.kt = -1; } // si ya se va corriendo, se acomoda más rápido
  if (F.kt < 0 && st !== 1) F.cg = 0;
  if (st !== 1 && F.kt < 0 && st !== 2) F.pas = null;
  if (st === 2 && F.no) { F.kt = -1; return false; } // taco y estirón: se quedan como estaban
  // REGATES
  { const g = F.reg && performance.now() - F.reg.at < 700 ? F.reg : null; if (!g) F.reg = null; const ya = g && (g.w === 'stop' || g.w === 'cano' || g.w === 'som'), ocu = F.mv && (F.mv.k === 'cano' || F.mv.k === 'som') && F.mv.t < 0.3; // d: hacia qué lado va el engaño (+1 derecha), lo avisa el partido
    if (ya || (nuevo && !ocu && (st === 4 || st === 23 || st === 5 || st === 6))) { const d = (g && g.d) || (F.lado *= -1), E = d > 0 ? 'D' : 'I', lat = Math.abs(vl) > 0.35 * v; F.kt = -1; F.reg = null;
      F.mv = ya ? { k: g.w === 'stop' ? 'freno' : g.w, L: Math.abs(lz) > 0.1 ? (lz < 0 ? 'I' : 'D') : 'D', d: -d, no: !g.n } : st === 6 ? { k: 'ruleta', L: E === 'D' ? 'I' : 'D', s: -d } : st === 5 ? (lat ? { k: 'elas', L: vl > 0 ? 'I' : 'D' } : { k: 'arranque', L: 'D' }) : { k: st === 23 ? 'bici' : 'amague', L: E };
      { F.nr = (F.nr | 0) + 1; const z = Math.sin(p.i * 12.9 + F.nr * 78.2) * 43758.5, u = z - Math.floor(z), K = F.mv.k; if (K === 'bici' && u > 0.5 && v < 5.8) F.mv.k = 'doble'; else if (K === 'amague' && u > 0.45) F.mv.k = 'falso'; else if (K === 'elas' && u > 0.5) F.mv.k = 'croq'; } // el mismo regate no sale siempre igual
      F.mv.t = 0; F.mv.sale = true; F.sal = null; F.plt = null; if (['bici', 'amague', 'freno', 'doble', 'falso'].includes(F.mv.k)) clavar(F, f, P.otro(F.mv.L), 0.28, 0.05, Math.min(v, 3)); } }
  if (F.qt) { F.qt.t += dt; if (F.qt.t >= DQ[F.qt.k] || F.mv || (F.kt >= 0 && F.qt.t > 0.1)) F.qt = null; } if (st === 21 && !F.s21 && !F.en2 && !F.qt) { const C = F.ch; if (C && C.t < 0.2) C.A = Math.max(C.A, 0.8); else { const vv = hyp(p.vx, p.vz); F.ch = { t: 0, A: 0.8, x: vv > 0.6 ? p.vx / vv : c, z: vv > 0.6 ? p.vz / vv : s, pie: true }; } } F.s21 = st === 21; // trastabilla
  let cw = 0; if (F.ch) { F.ch.t += dt; if (F.ch.t >= DCH(F.ch.A)) F.ch = null; else cw = sm(0, 0.05, F.ch.t) * (1 - sm(0.8, 1, F.ch.t / DCH(F.ch.A))); } if (F.en2) { const E = F.en2; E.t += dt; if (E.t >= DEN(E.A)) F.en2 = null; else cw = Math.max(cw, sm(0, 0.06, E.t) * (1 - sm(0.82, 1, E.t / DEN(E.A)))); } if (F.qt) cw = Math.max(cw, 1 - sm(DQ[F.qt.k] - 0.16, DQ[F.qt.k], F.qt.t)); const fo = F.fo && F.fo.w > 0.02 ? F.fo : null; if (fo) cw = Math.max(cw, sm(0, 0.5, fo.w));
  const w = F.kt >= 0 || F.mv || st === 1 || (B && !(p.y > 0)) ? 1 : Math.max(cw, sm(0.45, 1.5, v)); if (w <= 0) { F.plt = null; return false; } // quieto: la pose de siempre (respira, pisa el balón, espera en puntas de pie)
  const mio = !!(B && B.owner === p.i); let o = corre(F, v, vf, vl, t, sty, p, esc); { const li = st === 0 && F.kt < 0 && !F.mv && !F.en2 && !F.ch && !F.qt && !fo, G = gestos(F, f, o, p, v, t, dt, bp, B, mio, li); vivo(F, f, o, p, v, ax, az, t, dt, bp, mio, G); reacciona(F, f, o, p, v, t, dt, bp, B, li, G.de); if (p.role === 'POR' && li) conGuantes(F, o, p, v, t); } fija(F, f, o, v, v > 0.1 ? Math.abs(vl) / v : 0, esc, dt); conBalon(F, f, o, (st === 0 || st === 24) && F.kt < 0 && !F.mv && !F.en2 && !F.ch && !F.qt && !f.rk ? 1 : 0, v, dt); o.hy += F.mi * 0.5; o.cy += F.mi * 0.3; // la cabeza y los hombros giran antes que las piernas
  if (!F.co && v > 2 && Math.abs(tu) > 3.6) { F.co = { t: 0, s: Math.sign(tu), a: clamp(Math.abs(tu) / 7, 0.4, 1) }; const L = tu > 0 ? 'D' : 'I', fa = (F.ph + (L === 'I' ? 0 : 0.5)) % 1; if (st === 0 && F.kt < 0 && !F.mv && !F.plt && (fa > 0.78 || fa < 0.12)) { const y = L === 'I' ? 1 : -1, d = 0.1 + Math.min(v, 6) * 0.055; F.plt = { L, c: true, t: 0, T: 0.2, w: 0.08, x: f.rx + c * d + s * 0.3 * y, z: f.rz + s * d - c * 0.3 * y }; } } // quiebre: clava el pie de afuera, abierto, y sale empujándose
  if (F.co) { const C = F.co; C.t += dt; const k = Math.sin(Math.PI * Math.min(1, C.t / 0.36)) * C.a; o.y -= 0.1 * k; o.ro -= C.s * 0.17 * k; o.cy += C.s * 0.2 * k; o.abI += 0.4 * k; o.abD += 0.4 * k; o.cp += 0.08 * k; if (C.t > 0.36) F.co = null; }
  let yr = 0; const golpe = () => { if (F.qt) { const Q = F.qt, X = bp && cer2(bp, f) ? bp.x - f.rx : c, Z = bp && cer2(bp, f) ? bp.z - f.rz : s; quitePose(o, Q.k, Q.t, Q.A * (F.kt >= 0 ? 0.5 : 1), Q.x * s - Q.z * c, Q.x * c + Q.z * s, X * s - Z * c, X * c + Z * s, Q.L); } if (F.en2) { const E = F.en2, u = E.f, gi = clamp(adif(f.rf, E.rf), -1.4, 1.4) * tarda(E.t, E.A, E.k) * (F.kt >= 0 ? 0 : 1), c = Math.cos(f.rf + gi), s = Math.sin(f.rf + gi), X = u.rx - f.rx, Z = u.rz - f.rz; picado(o, E.t, E.A * (F.kt >= 0 ? 0.4 : 1), E.k, E.x * s - E.z * c, E.x * c + E.z * s, X * s - Z * c, X * c + Z * s); yr -= gi; } if (fo) forcejeo(o, t + p.i, fo.w * (F.kt >= 0 ? 0.5 : 1), fo.x * s - fo.z * c, fo.x * c + fo.z * s, !!B); if (F.ch) empujon(o, F.ch.t, F.ch.A * (F.kt >= 0 ? 0.6 : F.en2 || F.qt ? 0.45 : 1), F.ch.x * s - F.ch.z * c, F.ch.x * c + F.ch.z * s, F.ch.pie); };
  const jl = clamp((F.cg - 0.22) / 0.6, 0, 1), cL = F.pas ? mix(0.25, 0.8, jl) : F.cg; if (st === 1 && F.pas && p.chg) F.mx = sm(0, 0.5, jl); else if (F.pas && F.kt >= 0) F.mx += clamp((F.lg ? 1 : 0) - F.mx, -dt * 9, dt * 9);
  if (st === 1 && F.cg > 0 && p.chg) { const q = sm(0.4, 2.2, v); let g = !F.pas ? cargaTiro(F.cg, t, F.L, 1) : F.mx > 0 ? P.blend(cargaPase(1, F.L), cargaTiro(cL, t, F.L, 1), F.mx) : cargaPase(F.cg / 0.22, F.L); const z = {}; { const a = F.pas ? 0.3 : 0.32; g = marca(g, F.L, a * sm(0, 0.25, F.cg)); } for (const k in o) z[k] = /^(f[xyzpw]|lo)[ID]$|^[xyz]$/.test(k) ? mix(g[k], o[k], q) : mix(g[k], o[k], q * 0.3); z.z -= 0.12 * F.cg * q; o = z; } // corriendo, las piernas siguen y el tronco se prepara
  if (F.kt >= 0) { if ((F.kt < P.HIT && !F.fijo) || !F.b) F.b = { x: clamp(-lz, -0.3, 0.3), y: cer ? bp.y / S : 0.15, z: clamp(lx, 0.3, 1.2) / S }; const k = F.kt, q = sm(0.4, 2.2, v); if (k <= P.HIT) F.alt = F.b.y > 0.32; if (F.alt) o = P.blend(o, voleaPose(k, { x: F.b.x * S, y: F.b.y * S, z: F.b.z * S }, F.L, F.pw), 1 - sm(0.46, 0.68, k) * q);
    else { if (k <= P.HIT) F.q = q; const bb = { x: F.b.x * S, z: F.b.z * S }, mx = F.pas ? F.mx || 0 : 1, fin = F.pas && !F.lg ? FINP : FIN, c0 = F.cg || 0; let g = mx > 0 ? tiroPose(k, bb, F.L, F.pw, c0 && cL, F.q || 0, t, F.pas ? 1 : 0) : null; if (mx < 1) { const h = pasePose(k, bb, F.L, F.pw, Math.min(1, c0 / 0.22) * (1 - 0.6 * (F.q || 0)), F.q || 0); g = g ? P.blend(h, g, mx) : h; } g = marca(g, F.L, (F.pas ? 0.3 : 0.32) * (0.6 + 0.4 * F.pw), k);
      F.en = (F.en ?? 1) + dt; o = P.blend(o, g, (c0 > 0 ? 1 : sm(0, 0.08, k)) * sm(0, 0.08, F.en) * (1 - sm(0.46, 0.7, k) * q) * (1 - sm(fin - 0.12, fin, k))); } }
  if (st === 25) { const k = sm(0, 0.2, at), q = sm(0.4, 2.2, v); if (nuevo) f.mir = lz < -0.14; o = P.blend(o, tiroPose(0.03 + 0.09 * k, { x: 0, z: 0.55 }, f.mir ? 'I' : 'D', 0.4, 0, 0, t), k * (1 - 0.55 * q)); } // de primera: ya lleva la pierna atrás esperando el balón
  F.bo = null; if (F.mv) { const m = F.mv; m.t += dt; if ((st === 1 || st === 2 || F.kt >= 0) && m.t > 0.08 && m.t < DURG[m.k] - 0.1) m.t = DURG[m.k] - 0.1; if (m.t >= DURG[m.k]) { F.mv = null; if (v > 1.6 && m.k !== 'arranque' && !m.no) F.sal = 0; } else { o = regatePose(m, { x: clamp(-lz, -0.35, 0.35), z: clamp(lx, 0.12, 0.7) }, o, v); yr = m.yr; F.bo = m.bo; } }
  if (F.sal != null && !F.mv) { F.sal += dt; if (F.sal > 0.42 || F.kt >= 0) F.sal = null; else { const k = sm(0, 0.16, F.sal) * (1 - sm(0.16, 0.42, F.sal)); o.pi += 0.24 * k; o.cp += 0.08 * k; o.hp -= 0.2 * k; o.y -= 0.065 * k; for (const Q of 'ID') { o['sw' + Q] *= 1 + 0.45 * k; o['el' + Q] = mix(o['el' + Q], 1.5, k); } } } // sale del regate con el primer paso fuerte
  if (F.kt < 0 && !F.mv && st !== 1) { const s0 = o.pi + o.cp, s1 = tope(s0, 0.3, 0.5, -0.16, -0.34); o.pi = tope(o.pi, 0.2, 0.32, -0.14, -0.26); o.cp = s1 - o.pi; o.hp += (s0 - s1) * 0.7; } o.ro = tope(o.ro, 0.12, 0.27, -0.12, -0.27); // se suman la velocidad, el arranque, la curva y el regate: con tope, nadie corre doblado como si se cayera
  golpe(); if (F.plt) pin(F, yr && F.en2 ? { rx: f.rx, rz: f.rz, rf: f.rf - yr } : f, F.plt, dt, o);
  poner(f, o, w, yr); { const R = F.rea; if (R && R.pk > 0.01 && F.kt < 0) manos(f, null, 0, R.pk, R.ps); } return w > 0.5;
}
// ARQUERO: qué está haciendo y a dónde van sus manos
function arquero(f, F, p, t, dt, v, vf, vl, bp, B, st, at, sty, toco, nuevo, prev) {
  let A = F.gk; const d = dt * lento, hold = !!(B && B.hold && B.owner === p.i); if (st === 11 && (!A || A.k !== 11 || nuevo)) A = F.gk = { k: 11, t: 0, g: -1, s: -(f.diveSide || 1), y: f.diveY || 0.5 };
  if (A && ![0, 10, 11, 12, 13, 24, 25].includes(st)) A = F.gk = null; const pies = () => corre(F, v, vf, vl, t, sty, p); let o = null, w = 0, pecho = 0;
  // al atraparla, las manos se quedan donde estaba el balón y de ahí lo llevan al pecho
  if (!hold) F.cap = null; else { if (!F.cap && F.pp) { F.cap = f.chest.worldToLocal(new V3(F.pp.x, F.pp.y, F.pp.z)); if (F.cap.length() > 1) F.cap.setLength(1); F.capY = F.pp.y; } }
  const D = bp ? hyp(bp.x - f.rx, bp.y - 1.1, bp.z - f.rz) : 9;
  // el saltito: en cuanto sale el tiro
  const bv = B && B.owner < 0 ? hyp(B.vx, B.vz) : 0; F.tap = bv > 12 && !(F.bv > 9) ? 0 : (F.tap ?? 1) + d / 0.24; F.bv = bv; guantes(F, f, p, d, bp, B, st, hold); const lis = (k = 1) => conGuantes(F, espera(pies(), t + p.i, k * (1 - 0.55 * sm(3, 6, v)), F.tap, f.block || 0), p, v, t);
  if (A) {
    A.t += d; if (st !== 11 && A.g < 0) A.g = 0; if (A.g >= 0) A.g += d * (st !== 10 && v > 1.5 ? 1.7 : 1); if (hold) A.h = (A.h || 0) + d;
    if (A.g < 0) o = estirada(A.t, A.y, A.s); else { if (A.g >= DLEV) { F.gk = null; F.ag = { t: 9, y: 1 }; A = null; } else { const e = sm(0, 0.16, A.g); o = P.blend(estirada(Math.max(A.t, 0.36), A.y, A.s), enPiso(A.g, A.s, hold, hold ? agarre(pies(), 9, 1, v) : st === 13 ? lis() : pies()), e); } }
    if (A) { if (hold) pecho = sm(0.16, 0.46, A.h); w = hold ? 1 - pecho : sm(1.75, 1.0, D) * sm(0.05, 0.13, A.t) * (A.g > 0 ? 1 - sm(0, 0.15, A.g) : 1) * (toco >= 0 && toco < 1 ? 1 - sm(0.04, 0.2, toco) : 1); }
  }
  if (!A) {
    if (st === 12 || (st === 13 && hold)) { if (!F.ag) F.ag = prev === 10 || prev === 11 ? { t: 9, y: 1 } : { t: 0, y: F.cap ? F.capY : 1 }; F.ag.t += d; o = agarre(pies(), F.ag.t, F.ag.y, v); pecho = F.ag.y < 0.55 ? sm(0.25, 0.6, F.ag.t) : sm(0.05, 0.35, F.ag.t); w = (1 - pecho) * (F.ag.t < 1 ? 1 : 0); }
    else if (st === 13) { F.ag = null; o = lis(sm(0, 0.18, at));
      if (B && B.owner < 0 && bv > 7 && bp) { const x = f.rx - bp.x, z = f.rz - bp.z, tt = (B.vx * x + B.vz * z) / (bv * bv); if (tt > 0 && Math.abs(B.vx * z - B.vz * x) / bv < 0.75) { const y = Math.max(0.12, bp.y + (B.vy || 0) * tt - 4.9 * tt * tt); if (y < 2.3) o = P.blend(o, agarre(pies(), 0, y, v), sm(0.34, 0.1, tt)); } w = sm(1.9, 1.1, D) * (tt > 0 ? 1 : 0); } /* ya va bajando o subiendo a buscarla */ }
    else if (st === 20 || (st === 15 && hold)) { F.ag = null; const m = hold ? 0 : f.gkMode | 0; o = porAlto(pies(), at, m, sm(0.02, 0.15, p.y || 0)); if (hold) w = 1; else if (m < 2) w = sm(1.9, 1.1, D) * (toco >= 0 && toco < 1 ? 1 - sm(0.05, 0.2, toco) : 1); }
    else { F.ag = null; return false; }
  }
  poner(f, o, 1); if (hold && F.cap && w > 0.01) { f.tilt.updateWorldMatrix(true, true); bp = f.chest.localToWorld(mC.copy(F.cap)); bp.y = Math.max(0.13, bp.y); }
  if (w > 0.01 || pecho > 0.01) manos(f, bp, w, pecho); else if (st === 13 && F.rea.pk > 0.01) manos(f, null, 0, F.rea.pk, F.rea.ps); return true;
}
// lleva las dos manos a un punto: el balón (w) o contra el pecho (pecho). Hombro, codo y mano se resuelven con geometría
const mC = new V3(), mT = new V3(), mS = new V3(), mD = new V3(), mP = new V3(), mE = new V3(), mZ = new V3(), mq = new Q4(), mq2 = new Q4();
function manos(f, bp, w, pecho, sep = 0) { // sep: aplaudir, manos delante del pecho a esa distancia del centro
  if (!f.armL.fore) return; f.tilt.updateWorldMatrix(true, true); f.chest.getWorldQuaternion(mq2); mZ.set(0, 0, 1).applyQuaternion(mq2);
  for (const [a1, sg] of [[f.armL, -1], [f.armR, 1]]) {
    const U = a1.fore.position.length(), V = 0.33; a1.getWorldPosition(mS); if (sep) mT.set(a1.position.x + 0.36, a1.position.y - 0.1, sg * sep); else mT.set(a1.position.x + 0.27, a1.position.y - 0.27, sg * 0.1); f.chest.localToWorld(mT); if (w > 0.01 && bp) { mD.copy(bp).addScaledVector(mZ, sg * 0.11); mT.lerp(mD, w / (w + pecho)); }
    mD.copy(mT).sub(mS); const L = clamp(mD.length(), 0.16, U + V - 0.004); mD.normalize(); mP.copy(mZ).multiplyScalar(sg * 0.8).add(mE.set(-0.25, -0.75, 0).applyQuaternion(mq2)); mP.addScaledVector(mD, -mP.dot(mD)); if (mP.lengthSq() < 1e-4) mP.copy(mZ); mP.normalize(); // el codo, hacia abajo y afuera
    const ca = clamp((U * U + L * L - V * V) / (2 * U * L), -1, 1), sa = Math.sqrt(1 - ca * ca); Y.copy(mD).multiplyScalar(ca).addScaledVector(mP, sa).normalize(); mE.copy(mS).addScaledVector(Y, U); X.copy(mS).addScaledVector(mD, L).sub(mE).normalize(); const el = Math.acos(clamp(X.dot(Y), -1, 1)); // Y: brazo · X: antebrazo
    X.addScaledVector(Y, -X.dot(Y)); if (X.lengthSq() < 1e-6) X.set(1, 0, 0).applyQuaternion(mq2).addScaledVector(Y, -Y.x); X.normalize(); Y.negate(); Z.crossVectors(X, Y); mq.setFromRotationMatrix(m4.makeBasis(X, Y, Z)); mq.premultiply(q1.copy(mq2).invert()); const k = Math.min(1, w + pecho); a1.quaternion.slerp(mq, k); a1.fore.quaternion.slerp(mq.setFromAxisAngle(mE.set(0, 0, 1), el), k);
  }
}
// EN EL AIRE: cabezazo, palomita, tijera y chilena. Cada una sigue hasta que el jugador vuelve a estar de pie, aunque el partido ya lo deje correr
function aereo(f, F, p, t, dt, v, vf, vl, bp, B, st, at, sty, toco) {
  let A = F.ar; const d = dt * lento, y = p.y || 0;
  if (VUELO.has(st) && (!A || A.k !== st)) { const c = Math.cos(f.rf), s = Math.sin(f.rf); let yaw = f.rf; if (st === 9) yaw = p.f + Math.PI; const cy = st === 9 ? Math.cos(yaw) : c, sy = st === 9 ? Math.sin(yaw) : s, dx = bp ? bp.x - f.rx : 0.5, dz = bp ? bp.z - f.rz : 0, z = dx * cy + dz * sy, x = dx * sy - dz * cy; A = F.ar = { k: st, t: 0, h: -1, yaw, de: adif(yaw, f.rf), b: { x, y: bp ? bp.y : 1, z }, L: x > 0.1 ? 'I' : 'D', vy: 1, y, sue: 0 }; }
  if (!A) return false; const nat = VUELO.has(st), libre = st === 0 || st === 24 || st === 25 || st === 15; if (!nat && !libre && !((A.k === 16 || A.k === 3) && st === 10)) { F.ar = null; return false; } // festejo, caída, otra jugada: se corta
  A.t += d; if (d > 0) A.vy += ((y - A.y) / d - A.vy) * Math.min(1, dt * 30); A.y = y; if (toco >= 0 && toco < 0.05 && A.h < 0) A.h = 0; else if (A.h >= 0) A.h += d; if (!nat && v > 1.2 && A.t > 0.5) A.t += d * 0.9; // si ya arranca a correr, se levanta más rápido
  let o, w = 1, yr = 0; const pie = () => corre(F, v, vf, vl, t, sty, p);
  if (A.k === 15) { if (st !== 15) { A.sue += d; if (A.sue > 0.26) { F.ar = null; return false; } o = pie(); const q = Math.sin(Math.PI * Math.min(1, A.sue / 0.26)); o.y -= 0.13 * q * (1 - sm(1, 5, v) * 0.6); o.pi += 0.16 * q; o.abI += 0.4 * q; o.abD += 0.4 * q; } else o = cabezaPose(sm(-1.6, 1.4, A.vy), A.h, 1 - sm(0.01, 0.12, y)); } // al caer, las rodillas amortiguan
  else if (A.k === 16) { if (st === 16) { o = palomaPose(A.t, A.h); A.g = 0; } else { A.g += d; const u = clamp(A.g / 0.62, 0, 1); if (u >= 1) { F.ar = null; return false; } o = P.blend(P.getup(0.12 + 0.88 * u, true), pie(), sm(0.55, 1, u)); if (A.g < 0.1) o = P.blend(palomaPose(0.5, -1), o, sm(0, 0.1, A.g)); } }
  else if (A.k === 3) { if (st === 3) { o = barridaPose(A.t, A.b, A.L, A.h); A.g = 0; A.u = A.t; } else { A.g += d * (v > 2 ? 1.3 : 1); const u = clamp(A.g / 0.66, 0, st === 10 ? 0.85 : 1); if (u >= 1) { F.ar = null; return false; } o = P.blend(barridaPose(A.u, A.b, A.L, A.h), P.blend(P.getup(mix(0.45, 1, u), false), pie(), sm(0.5, 1, u)), sm(0, 0.32, u)); } } // se levanta con el mismo envión
  else if (A.k === 19) { if (A.t >= FINT) { F.ar = null; return false; } o = tijeraPose(A.t, A.b, A.L); }
  else { if (A.t >= FINC) { F.ar = null; return false; } o = chilenaPose(A.t, A.L); yr = -(adif(f.rf, A.yaw) + A.de * (1 - sm(0, 0.09, A.t))) * (1 - sm(0.6, FINC - 0.1, A.t)); } // patea de espaldas y recién al levantarse mira al arco
  if ((A.k === 19 || A.k === 9) && !nat) { const fin = A.k === 19 ? FINT : FINC; o = P.blend(o, pie(), Math.max(sm(fin - 0.2, fin, A.t), sm(0.5, 0.85, A.t) * sm(1.2, 3, v))); }
  poner(f, o, w, yr); return true;
}
function corre(F, v, vf, vl, t, sty, p, esc = sty === 2 ? 0.76 : 1) {
  if (v > 0.2) { F.dx = vf / v; F.dy = vl / v; } else { vf = (F.dx ?? 1) * 0.2; vl = (F.dy ?? 0) * 0.2; } const o = P.locomotion(F.ph, vf, -vl, t + p.i, 0, esc, F.va ?? v), k = Math.min(1, v / 5); // al arrancar y al parar, la pose cambia de a poco y no con la velocidad del cuadro
  o.pi += F.lf; o.ro -= F.ls; o.hp -= F.lf * 0.6; const br = (sw, el, ab = 0) => { for (const L of 'ID') { o['sw' + L] *= mix(1, sw, k); o['el' + L] = mix(o['el' + L], el, k); o['ab' + L] += ab * k; } };
  if (sty === 1) { o.pi -= 0.07 * k; br(0.7, 1.1); } else if (sty === 2) br(0.9, 1.55); else if (sty === 3) { o.pi += 0.1 * k; br(1.3, 1.6); } else if (sty === 4) br(0.6, 0.45, 0.3); // la forma de correr elegida en el editor
  if (p.stam < 0.3) { const q = (0.3 - p.stam) / 0.3 * k; o.pi += 0.12 * q; o.hp += 0.15 * q; } return o; // cansado: va más caído
}
// ¿hay que mezclar con la pose anterior? (cambios entre correr, patear, regatear, barrerse y caer)
export const mezcla = (a0, b0) => (GRUPO(a0) === GRUPO(b0) || a0 < 0 || b0 === 7 || (a0 === 1 && b0 === 2) || (a0 === 11 && b0 === 10) ? 0 : a0 === 7 ? 0.24 : [1, 2, 3, 9, 11, 15, 16, 19, 25].includes(b0) ? 0.08 : 0.15);

/* ---------- CAÍDAS: 13 piezas con peso unidas por articulaciones ---------- */
let R = null, W = null, EQ = null, vivoOn = true; const DE = new Map(); export const cuerpoVivo = (v) => { vivoOn = v; }; const kin = [], rags = new Set();
const cap = (r, h, y) => ({ r, h, y }), box = (x, y, z, r, oy, ox = 0) => ({ x, y2: y, z, r, y: oy, ox }), KN = [-2.4, -0.03], EL = [0.03, 2.4];
const HU = [ // kilos, forma de choque y topes (los mismos de la beta, a la medida de estas figuras)
  { kg: 11, c: box(0.05, 0.05, 0.09, 0.05, 0) }, { kg: 25, c: box(0.055, 0.19, 0.11, 0.05, 0.27), max: 0.7 }, { kg: 5, c: { b: 0.125, y: 0.02 }, max: 0.7 },
  { kg: 2.4, c: cap(0.045, 0.1, -0.15), max: 1.9 }, { kg: 1.8, c: cap(0.038, 0.12, -0.17), hin: EL }, { kg: 2.4, c: cap(0.045, 0.1, -0.15), max: 1.9 }, { kg: 1.8, c: cap(0.038, 0.12, -0.17), hin: EL },
  { kg: 9, c: cap(0.07, 0.15, -0.23), max: 1.25 }, { kg: 4, c: cap(0.048, 0.17, -0.23), hin: KN }, { kg: 1.3, c: box(0.09, 0.012, 0.022, 0.022, -0.036, 0.055), max: 0.6 },
  { kg: 9, c: cap(0.07, 0.15, -0.23), max: 1.25 }, { kg: 4, c: cap(0.048, 0.17, -0.23), hin: KN }, { kg: 1.3, c: box(0.09, 0.012, 0.022, 0.022, -0.036, 0.055), max: 0.6 }];
export async function cargarFisica() {
  try { const m = await import('../../vendor/rapier.js'), r = m.default && m.default.World ? m.default : m; await r.init(); W = new r.World({ x: 0, y: -9.81, z: 0 }); W.numSolverIterations = 6; EQ = new r.EventQueue(true); W.createCollider(r.ColliderDesc.cuboid(90, 0.5, 90).setTranslation(0, -0.5, 0).setFriction(0.8).setCollisionGroups((1 << 16) | 0xffff)); R = r; } catch { R = null; }
  return !!R;
}
export const fisicaLista = () => !!R;
const jq = PAR.map(() => new Q4()), jp = PAR.map(() => new V3()), rv = (q, o) => { const s = q.w < 0 ? -1 : 1, x = q.x * s, y = q.y * s, z = q.z * s, l = hyp(x, y, z), k = l < 1e-6 ? 2 : 2 * Math.atan2(l, q.w * s) / l; return o.set(x * k, y * k, z * k); };
const grupo = (i, todo) => ((1 << (2 + i % 12)) << 16) | (todo ? 0xffff & ~(1 << (2 + i % 12)) : 1);
function nace(f, p, yaPuesta) { // el cuerpo físico empieza exactamente en la pose y con la velocidad que llevaba
  const J = JT(f), s = f.jsn; if (s && !yaPuesta) { const L = [f.tilt, f.chest, f.head, f.legL, f.legR, f.legL.shin, f.legR.shin, f.legL.shin.foot, f.legR.shin.foot, f.armL, f.armR, f.armL.fore, f.armR.fore]; L.forEach((j, i) => j.quaternion.copy(s.q[i])); f.tilt.position.copy(s.p); }
  f.root.updateWorldMatrix(true, true); J.forEach((j, i) => { j.getWorldQuaternion(jq[i]); if (i) j.getWorldPosition(jp[i]); else { jp[0].set(0, 1, 0); f.tilt.localToWorld(jp[0]); } });
  const G = { b: [], j: [], t: 0, f, p, i: p.i, todo: false, vivo: false, mus: new Float32Array(13).fill(1), tone: 1, stag: 0, tp: PAR.map(() => new V3()), tq: PAR.map(() => new Q4()), pp: jp.map((v) => v.clone()), pq: jq.map((q) => q.clone()), v0: PAR.map(() => new V3(p.vx, 0, p.vz)), at: 0, sin: 0 };
  J.forEach((_, i) => { const o = HU[i], c = o.c, b = W.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(jp[i].x, Math.max(jp[i].y, 0.05), jp[i].z).setRotation(jq[i]).setLinvel(p.vx, 0, p.vz).setLinearDamping(0.05).setAngularDamping(0.4).setCanSleep(false));
    const d = (c.b ? R.ColliderDesc.ball(c.b) : c.h ? R.ColliderDesc.capsule(c.h, c.r) : R.ColliderDesc.roundCuboid(c.x, c.y2, c.z, c.r)).setTranslation(c.ox || 0, c.y, 0).setMass(o.kg).setFriction(i === 9 || i === 12 ? 0.5 : 0.7).setRestitution(0.2).setRestitutionCombineRule(R.CoefficientCombineRule.Min).setCollisionGroups(grupo(p.i, false)); G.b.push(b); d.setActiveEvents(R.ActiveEvents.COLLISION_EVENTS); const cl = W.createCollider(d, b); DE.set(cl.handle, [G, i]); (G.c || (G.c = [])).push(cl);
    if (i) { const k = PAR[i]; a.copy(jp[i]).sub(jp[k]).applyQuaternion(q1.copy(jq[k]).invert()); const z = { x: 0, y: 0, z: 0 }, j = o.hin ? R.JointData.revolute(a.clone(), z, { x: 0, y: 0, z: 1 }) : R.JointData.spherical(a.clone(), z); if (o.hin) { j.limitsEnabled = true; j.limits = o.hin; } W.createImpulseJoint(j, G.b[k], b, true).setContactsEnabled(false); } });
  rags.add(G); return G;
}
function derriba(G, p) { // se apagan los músculos y recibe el golpe
  const f = G.f, h = f.hint && performance.now() - f.hint.at < 1200 ? f.hint : null; f.hint = null; G.vivo = false; G.t = 0; G.todo = false; for (const c of G.c) c.setCollisionGroups(grupo(G.i, false));
  // el golpe: de quién viene, con cuánta fuerza y dónde pega (en las piernas si lo barren, en el pecho si chocan)
  let dx = Math.cos(f.rf), dz = Math.sin(f.rf), best = 2.4; for (const k of kin) { if (!k || k.f === f || k.t === p.t) continue; const x = f.rx - k.f.rx, z = f.rz - k.f.rz, d = hyp(x, z); if (d < best) { best = d; const kv = hyp(k.vx, k.vz); dx = kv > 2 ? k.vx / kv : x / (d || 1); dz = kv > 2 ? k.vz / kv : z / (d || 1); } }
  G.duele = !!h && h.h === 'pie' && h.v > 7.5; const F = clamp(h ? h.v : 6, 4, 11), hit = (i, k, y, mx = 9) => { const u = G.b[i].linvel(), j = Math.min(F * k, mx); G.b[i].setLinvel({ x: u.x + dx * j, y: clamp(u.y, -1, 0.5) + y, z: u.z + dz * j }, true); }; const h0 = G.b[0].linvel(), ux = h0.x + (p.vx - h0.x) * 0.5, uz = h0.z + (p.vz - h0.z) * 0.5; for (const b of G.b) { const v = b.linvel(), rx = v.x - h0.x, rz = v.z - h0.z, n = hyp(rx, rz), q = n > 0.01 ? Math.min(n * 0.5, 1.6) / n : 0; b.setLinvel({ x: ux + rx * q, y: clamp(v.y * 0.5, -1, 0.5), z: uz + rz * q }, true); /* ninguna pierna sale disparada */ const w = b.angvel(), l = hyp(w.x, w.y, w.z); if (l > 3) b.setAngvel({ x: w.x * 3 / l, y: w.y * 3 / l, z: w.z * 3 / l }, true); b.setAngularDamping(1.1); }
  if (h && h.h === 'cho') { hit(1, 0.42, 0.5); hit(2, 0.42, 0.5); hit(0, 0.24, 0.3); } else { for (const i of [8, 9, 11, 12]) hit(i, 0.42, 0.3, 3.1); hit(0, 0.12, 0.3, 1); hit(1, 0.03, 0.2); }
}
const com = HU.map((o) => new V3(o.c.ox || 0, o.c.y, 0)), g1 = new V3(), g2 = new V3(), g3 = new V3(), gq = new Q4(), gr = new Q4();
let roces = 0, tropiezos = 0;
function roce([A, i], [B, j]) { // un cuerpo toca a otro: los músculos de esa parte aflojan un momento y, si es fuerte, trastabilla
  if (!A.vivo || A.tone < 1) return; roces++; const v = g1.copy(B.v0[j]).sub(A.v0[i]).length(), M = B.vivo ? 40 : 60, loc = clamp(v * M / (M + HU[i].kg) / 9, 0, 0.85); let q = i, k = loc; while (q >= 0 && k > 0.05) { A.mus[q] = Math.min(A.mus[q], 1 - k); q = q ? PAR[q] : -1; k *= 0.55; } if (v > 2.6) tropiezos++, A.stag = Math.max(A.stag, 0.45 * clamp(v / 6, 0.4, 1));
}
function musculos(G, h, u) { // cada pieza busca su sitio en la pose según la fuerza que le queda
  if (G.sube != null) { G.sube += h; G.tone = sm(0, 0.38, G.sube); if (G.sube > 0.45) { G.sube = null; G.tone = 1; } } G.stag = Math.max(0, G.stag - h);
  for (let i = 0; i < 13; i++) {
    const b = G.b[i], m = (G.mus[i] = Math.min(1, G.mus[i] + h * 2.6)) * G.tone, k = 1 - Math.pow(1 - Math.min(0.85, m * m * 0.75), h * 120), t = b.translation(), r = b.rotation(), w = b.angvel(), v = b.linvel(), id = 1 / h; q1.set(r.x, r.y, r.z, r.w);
    gq.copy(G.pq[i]).slerp(G.nq[i], u); gr.copy(G.pq[i]).slerp(G.nq[i], Math.max(0, u - G.du)); // a dónde va la pose y de dónde viene
    q0.copy(q1).invert().premultiply(gq); rv(q0, a).multiplyScalar(34); q0.copy(gr).invert().premultiply(gq); rv(q0, b3).multiplyScalar(id); a.add(b3); if (a.lengthSq() > 1600) a.setLength(40); b.setAngvel({ x: w.x + (a.x - w.x) * k, y: w.y + (a.y - w.y) * k, z: w.z + (a.z - w.z) * k }, true);
    g1.copy(com[i]).applyQuaternion(gq).add(g3.copy(G.pp[i]).lerp(G.np[i], u)); g2.copy(com[i]).applyQuaternion(gr).add(g3.copy(G.pp[i]).lerp(G.np[i], Math.max(0, u - G.du))); X.copy(g1).sub(g2).multiplyScalar(id); b3.copy(com[i]).applyQuaternion(q1); b3.x += t.x; b3.y += t.y; b3.z += t.z;
    g1.sub(b3).multiplyScalar(34).add(X); if (g1.lengthSq() > 900) g1.setLength(30); const kl = k * (i ? 0.8 : 1), nx = v.x + (g1.x - v.x) * kl, ny = v.y + (g1.y - v.y) * kl + 9.81 * h * kl, nz = v.z + (g1.z - v.z) * kl; b.setLinvel({ x: nx, y: ny, z: nz }, true); G.v0[i].set(nx, ny, nz);
  }
}
// los que están en la jugada tienen cuerpo físico: el que controlas, el del balón y los que tienen a alguien cerca. Se llama después de animFig
export function apunta(f, p, cerca) {
  const F = f.fis; if (!R || !F || !f.root.visible) return; let G = F.rag; if (G && !G.vivo) return; const st = p.anim, no = !vivoOn || st === 7 || st === 8 || st === 14 || st === 12 || (!cerca && !(G && G.sube != null)); if (!G && (no || st === 10 && F.sube)) return;
  if (no) { G.sin += 1; if (G.sin > 20 || !vivoOn || st === 8 || st === 14 || st === 12) quitar(G); if (F.rag !== G) return; } else if (G) G.sin = 0;
  if (!G) { f.root.updateWorldMatrix(true, true); G = F.rag = nace(f, p, true); G.vivo = true; for (const c of G.c) c.setCollisionGroups(grupo(G.i, true)); }
  if (G.stag > 0) { const q = G.stag * 2; f.chest.rotation.z -= Math.sin(performance.now() / 59) * 0.25 * q; f.tilt.rotateX(Math.sin(performance.now() / 91) * 0.14 * q); }
  f.root.updateWorldMatrix(true, true); JT(f).forEach((j, i) => { j.getWorldQuaternion(G.tq[i]); if (i) j.getWorldPosition(G.tp[i]); else { G.tp[0].set(0, 1, 0); f.tilt.localToWorld(G.tp[0]); } });
  const x = G.b[0].translation(), lejos = hyp(x.x - G.tp[0].x, x.y - G.tp[0].y, x.z - G.tp[0].z); if (G.fresco || hyp(G.pp[0].x - G.tp[0].x, G.pp[0].z - G.tp[0].z) > 0.6) { G.fresco = false; G.pp.forEach((v, i) => v.copy(G.tp[i])); G.pq.forEach((q, i) => q.copy(G.tq[i])); }
  if (lejos > 1.1 && G.sube == null) quitar(G); // lo reubicaron de golpe (saque, gol): vuelve a empezar desde la pose
}
function pinta(G) { // del cuerpo físico a la figura
  const f = G.f, J = JT(f), x = G.b[0].translation(); if (!Number.isFinite(x.x)) { quitar(G); return; } G.b.forEach((b, i) => { const r = b.rotation(); jq[i].set(r.x, r.y, r.z, r.w); }); const par = f.tilt.parent; par.getWorldQuaternion(q1).invert(); f.tilt.quaternion.copy(q1).multiply(jq[0]); a.set(x.x, x.y, x.z); par.worldToLocal(a); b3.set(0, 1, 0).applyQuaternion(f.tilt.quaternion); f.tilt.position.copy(a).sub(b3); for (let i = 1; i < 13; i++) J[i].quaternion.copy(q2.copy(jq[PAR[i]]).invert()).multiply(jq[i]);
}
// CAE COMO UNA PERSONA: mientras vuela pone las manos o mete la cabeza, y si el golpe fue fuerte se agarra la pierna en el piso
const PRO = { b: [[2, 0, 0.35], [3, 0.35, 1.35], [4, 0, 0.6], [5, -0.35, 1.35], [6, 0, 0.6], [7, 0.1, 0.15], [8, 0, -0.55], [10, -0.1, 0.05], [11, 0, -0.4]], e: [[2, 0, -0.5], [3, 0.6, -0.5], [4, 0, 0.4], [5, -0.6, -0.5], [6, 0, 0.4], [7, 0.12, 0.4], [8, 0, -0.75], [10, -0.12, 0.25], [11, 0, -0.55]], d: [[1, 0, -0.35], [2, 0, -0.3], [3, 0.05, 0.95], [4, 0, 0.75], [5, -0.05, 0.95], [6, 0, 0.75], [7, 0.05, 0.85], [8, 0, -1.6], [10, -0.1, 0.3], [11, 0, -0.75]] };
function protege(G, h) {
  const t = G.t, s = t < 0.75 ? 0.75 * sm(0.03, 0.14, t) : G.duele ? 0.34 : 0.75 * (1 - sm(0.75, 1.05, t)) + 0.05; if (s < 0.02) return; const r = G.b[1].rotation(); q1.set(r.x, r.y, r.z, r.w); a.set(1, 0, 0).applyQuaternion(q1); const Tg = t > 0.75 && G.duele ? PRO.d : a.y < 0.05 ? PRO.b : PRO.e, k = 1 - Math.exp(-h * s * 26);
  for (const [i, x, z] of Tg) { const b = G.b[i], c = G.b[PAR[i]], u = c.rotation(), v = b.rotation(), w = b.angvel(), y = c.angvel(); q1.set(u.x, u.y, u.z, u.w); q2.setFromEuler(e.set(x, 0, z, 'XYZ')).premultiply(q1); q0.set(v.x, v.y, v.z, v.w).invert().premultiply(q2); rv(q0, a).multiplyScalar(11); if (a.lengthSq() > 81) a.setLength(9); b.setAngvel({ x: w.x + (y.x + a.x - w.x) * k, y: w.y + (y.y + a.y - w.y) * k, z: w.z + (y.z + a.z - w.z) * k }, true); const f = k * 0.25 * HU[i].kg / (HU[i].kg + HU[PAR[i]].kg); c.setAngvel({ x: y.x - a.x * f, y: y.y - a.y * f, z: y.z - a.z * f }, true); }
}
function floja(G, dt) { protege(G, dt); // topes de articulaciones y un poco de roce, para que no sea de goma; y no se aleja de donde el partido dice que está
  for (let i = 1; i < 13; i++) { const o = HU[i], k = PAR[i], b = G.b[i], c = G.b[k], w = b.angvel(), u = c.angvel(), r = b.rotation(), s = c.rotation(), fr = Math.min(0.25, dt * 8.4); a.set(w.x - u.x, w.y - u.y, w.z - u.z).multiplyScalar(-fr);
    if (o.max) { q1.set(s.x, s.y, s.z, s.w); q2.copy(q1).invert(); q0.set(r.x, r.y, r.z, r.w).premultiply(q2); rv(q0, b3); const l = b3.length(); if (l > o.max) { b3.applyQuaternion(q1).multiplyScalar(-(l - o.max) / l * 7); a.add(b3); } if (a.lengthSq() > 36) a.setLength(6); }
    const g = o.kg / (o.kg + HU[k].kg); b.setAngvel({ x: w.x + a.x * (1 - g), y: w.y + a.y * (1 - g), z: w.z + a.z * (1 - g) }, true); c.setAngvel({ x: u.x - a.x * g * 0.5, y: u.y - a.y * g * 0.5, z: u.z - a.z * g * 0.5 }, true); }
  const x = G.b[0].translation(), dx = G.f.rx - x.x, dz = G.f.rz - x.z, d = hyp(dx, dz); if (d > 0.2) for (let i = 0; i < 13; i++) { const v = G.b[i].linvel(), k = (d - 0.2) / d * Math.min(1, dt * (d > 0.6 ? 60 : 16)); /* tira de todo el cuerpo a la vez: si solo frena el tronco, da una voltereta */ G.b[i].setLinvel({ x: v.x + dx * k, y: v.y, z: v.z + dz * k }, true); }
}
// ¿quién choca con quién? Se mira en cada PC con lo que está dibujado: si venían acercándose y ya se tocan, cada cuerpo siente el golpe según su físico
const PAR2 = new Map(), DEPIE = (p) => LOCO.has(p.anim) || p.anim === 12 || p.anim === 13 || p.anim === 22;
function choca(m, figs, dt) {
  const P0 = m.P, bo = m.ball ? m.ball.owner : -1; for (const f of figs) if (f && f.fis) f.fis.fn = null;
  for (let i = 0; i < P0.length; i++) for (let j = i + 1; j < P0.length; j++) {
    const a1 = P0[i], a2 = P0[j], f1 = figs[i], f2 = figs[j], k = i * 64 + j; if (!f1 || !f2 || !f1.fis || !f2.fis || !f1.root.visible || !f2.root.visible) continue; const dx = f2.rx - f1.rx, dz = f2.rz - f1.rz, d = hyp(dx, dz); if (d > 1.9) { PAR2.delete(k); continue; }
    let z = PAR2.get(k); if (!z) PAR2.set(k, z = { c: 0, n: 9 }); z.n += dt; const nx = dx / (d || 1), nz = dz / (d || 1), ac = (a1.vx - a2.vx) * nx + (a1.vz - a2.vz) * nz; z.c = Math.max(ac, z.c - dt * 40); // lo rápido que venían hace un instante
    if ((a1.y || 0) > 0.05 || (a2.y || 0) > 0.05) continue; const u1 = DEPIE(a1), u2 = DEPIE(a2), mis = a1.t === a2.t;
    if (d < 1.13 && z.c > 1.6 && z.n > 0.45 && (u1 || u2) && a1.anim !== 3 && a2.anim !== 3) { z.n = 0; const h1 = a1.at ? a1.at.phys : 60, h2 = a2.at ? a2.at.phys : 60; if (u1) golpea(f1, fuerza(z.c, h1, h2, mis), -nx, -nz, a2.anim === 7); if (u2) golpea(f2, fuerza(z.c, h2, h1, mis), nx, nz, a1.anim === 7); z.c = 0; }
    if (!mis && u1 && u2 && (hyp(a1.vx, a1.vz) > 1 || bo === a1.i || bo === a2.i)) { const w = 1 - sm(1.05, 1.3, d); if (w > 0) for (const [f, x, y] of [[f1, nx, nz], [f2, -nx, -nz]]) if (!f.fis.fn || f.fis.fn.w < w) f.fis.fn = { w, x, z: y }; }
  }
  engana(P0, figs); saltos(P0, figs); BLN = m.ball ? { x: m.ball.x, z: m.ball.z } : null;
  for (const f of figs) { const F = f && f.fis; if (!F) continue; const n = F.fn, o = F.fo || (F.fo = { w: 0, x: 0, z: 0 }), q = 1 - Math.exp(-11 * dt); if (n) { if (o.w < 0.03) { o.x = n.x; o.z = n.z; } o.x += (n.x - o.x) * q; o.z += (n.z - o.z) * q; } o.w += ((n ? n.w : 0) - o.w) * q; }
}
// ¿quién se come el regate? Los rivales que están de pie, cerca y por delante. Cada PC lo calcula con lo que ve
const PICA = { doble: ['lado', 3, 0.8], falso: ['tapa', 3.4, 1], croq: ['lado', 2.5, 0.85], bici: ['lado', 3, 1], amague: ['lado', 3, 1], elas: ['lado', 2.5, 0.85], ruleta: ['giro', 2.1, 0.85], freno: ['freno', 3.2, 0.9], cano: ['cano', 2.3, 1], som: ['som', 2.6, 1] };
function engana(P0, figs) {
  for (let i = 0; i < P0.length; i++) { const f = figs[i], F = f && f.fis, m = F && F.mv; const dos = m && m.k === 'doble' && !m.s2 && m.t > 0.36; if (!m || !(m.sale || dos)) continue; m.sale = false; if (dos) m.s2 = true; const Z = PICA[m.k]; if (!Z || m.no) continue; const c = Math.cos(f.rf), s = Math.sin(f.rf), d = (m.L === 'D' ? 1 : -1) * (dos ? -1 : 1); let uno = null, ud = 9;
    for (let j = 0; j < P0.length; j++) { const p = P0[j], g = figs[j]; if (!g || !g.fis || p.t === P0[i].t || !g.root.visible || p.anim === 3 || p.anim === 7 || p.anim === 11 || (p.y || 0) > 0.05) continue; const dx = g.rx - f.rx, dz = g.rz - f.rz, l = hyp(dx, dz); if (l > Z[1] || (dx * c + dz * s) < -0.25 * l) continue; if (m.k === 'freno' && hyp(p.vx, p.vz) < 2.2) continue;
      const E = { t: m.k === 'elas' ? -0.03 : -0.08, k: Z[0], A: cuanto(p.at ? p.at.def : 60, P0[i].at ? P0[i].at.drib : 60, l) * (dos ? 1 : Z[2]), x: -s * d, z: c * d, f, g, rf: g.rf }; if (Z[0] === 'cano' || Z[0] === 'som') { if (l < ud) { ud = l; uno = E; } continue; } E.g.fis.en2 = E; pisa(E); }
    if (uno) { uno.A = Math.max(0.8, uno.A); uno.g.fis.en2 = uno; } }
}
function pisa(E) { if (E.k !== 'lado') return; const g = E.g, c = Math.cos(g.rf), s = Math.sin(g.rf), x = E.x * s - E.z * c; if (Math.abs(x) > 0.4) g.fis.plt = { L: x > 0 ? 'I' : 'D', t: 0, T: 0.42, w: 0.14, x: g.rx + E.x * (0.2 + 0.36 * E.A), z: g.rz + E.z * (0.2 + 0.36 * E.A) }; } // clava el pie en el lado equivocado
export const avisoRegate = (f, w, d, n) => { if (f && f.fis) f.fis.reg = { w, d, n, at: performance.now() }; };
// QUITES: el partido avisa quién le quitó el balón a quién; aquí cada uno elige su reacción
const cer2 = (b, f) => hyp(b.x - f.rx, b.z - f.rz) < 6, OCUPA = new Set([3, 7, 8, 9, 11, 14, 15, 16, 19]);
function pon(f, k, A, dx, dz, bl) { const F = f && f.fis; if (!F || !f.root.visible || OCUPA.has(f.animCode)) return; const l = hyp(dx, dz) || 1, c = Math.cos(f.rf), s = Math.sin(f.rf), X = bl ? bl.x - f.rx : dx, Z = bl ? bl.z - f.rz : dz, lx = X * s - Z * c; F.mv = null; F.plt = null; F.co = null; F.ch = null; F.qt = { k, t: 0, A, x: dx / l, z: dz / l, L: lx > 0 ? 'I' : 'D' }; }
export function avisoGolpe(figs, e) {
  const a1 = figs[e.i], v = figs[e.v]; if (!a1) return;
  if (e.k === 'bump') { if (e.h === 'pie') pon(a1, 'tropieza', 1, v ? a1.rx - v.rx : Math.cos(a1.rf), v ? a1.rz - v.rz : Math.sin(a1.rf), null); return; }
  if (!v) return; const dx = v.rx - a1.rx, dz = v.rz - a1.rz; // del que quita al que la pierde
  if (e.k === 'shoulder') { if (e.w) { pon(a1, 'firme', 1, dx, dz, null); pon(v, 'hombro', 1, dx, dz, null); } else { pon(a1, 'firme', 1, dx, dz, null); pon(v, 'rebota', 1, dx, dz, null); } }
  else if (e.k === 'whiff') pon(a1, 'pagando', 1, dx, dz, BLN);
  else { pon(a1, 'mete', 1, dx, dz, BLN); pon(v, 'robado', clamp(0.55 + hyp(v.gvx || 0, v.gvz || 0) / 9, 0.6, 1.1), dx, dz, BLN); }
}
let BLN = null; // dónde está el balón ahora
// una barrida que pasa por debajo: el que está de pie la salta
function saltos(P0, figs) {
  for (let i = 0; i < P0.length; i++) { const p = P0[i], f = figs[i]; if (p.anim !== 3 || !f) continue; const sv = hyp(p.vx, p.vz); if (sv < 3) continue; const ux = p.vx / sv, uz = p.vz / sv;
    for (let j = 0; j < P0.length; j++) { const q = P0[j], g = figs[j]; if (j === i || !g || !g.fis || !g.root.visible || q.role === 'POR' || !LOCO.has(q.anim) || q.anim === 10 || q.anim === 1 || q.anim === 2 || (q.y || 0) > 0.02 || g.fis.qt || g.fis.kt >= 0) continue;
      const dx = g.rx - f.rx, dz = g.rz - f.rz, rx = q.vx - p.vx, rz = q.vz - p.vz, r2 = rx * rx + rz * rz; if (hyp(dx, dz) > 2.6 || dx * ux + dz * uz < 0.1 || r2 < 4) continue; const t = -(dx * rx + dz * rz) / r2; if (t < 0.02 || t > 0.2) continue; if (hyp(dx + rx * t, dz + rz * t) < 0.8) pon(g, 'salta', 1, ux, uz, null); } }
}
function golpea(f, A, x, z, caido) {
  const F = f.fis; if (A < 0.06 || (F.ch && F.ch.t < 0.25 && F.ch.A > A)) return; F.ch = caido ? { t: 0, A: Math.max(A, 0.5), x: -x, z: -z, pie: true } : { t: 0, A, x, z, pie: false }; // con uno tirado, tropieza hacia adelante
  const G = F.rag; if (!G || !G.vivo || caido) return; for (const i of [1, 2, 3, 4, 5, 6]) { G.mus[i] = Math.min(G.mus[i], 1 - 0.75 * A); const u = G.b[i].linvel(), k = A * (i === 1 ? 2.4 : 1); G.b[i].setLinvel({ x: u.x + x * k, y: u.y, z: u.z + z * k }, true); } // el tronco recibe el golpe; la cabeza y los brazos llegan tarde
}
// un paso del mundo físico por cuadro; los que están de pie también estorban
export function pasoFisica(m, figs, dt, t) { lento = m && m.slowT > 0 ? 0.4 : 1;
  figs.forEach((f, i) => { const p = m.P[i]; if (!f || !p) return; const k = kin[i] || (kin[i] = {}); k.f = f; k.t = p.t; k.vx = p.vx; k.vz = p.vz; k.st = p.anim; }); kin.length = figs.length; choca(m, figs, dt); if (!R) return;
  EQ.drainCollisionEvents((h1, h2, on) => { if (!on) return; const A = DE.get(h1), B = DE.get(h2); if (!A || !B || A[0] === B[0]) return; roce(A, B); roce(B, A); });
  for (const G of [...rags]) if (G.f.fis?.rag !== G || !figs.includes(G.f)) quitar(G); if (!rags.size) { for (const k of kin) if (k && k.b) { W.removeRigidBody(k.b); k.b = null; } return; }
  for (const k of kin) { if (!k || !k.f) continue; const on = ![3, 7, 10, 11].includes(k.st) && k.f.root.visible && !k.f.fis?.rag; if (on && !k.b) { k.b = W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(k.f.rx, 0.8, k.f.rz)); W.createCollider(R.ColliderDesc.capsule(0.55, 0.2).setCollisionGroups((2 << 16) | 0xffff), k.b); } else if (!on && k.b) { W.removeRigidBody(k.b); k.b = null; } else if (on) k.b.setNextKinematicTranslation({ x: k.f.rx, y: 0.8, z: k.f.rz }); }
  const n = Math.max(1, Math.min(6, Math.ceil(dt * 118))), h = Math.min(dt, 0.05) / n; if (h <= 0) return; for (const G of rags) G.du = 1 / n; W.timestep = h; for (const G of rags) if (G.vivo) G.nq = G.tq.map((q) => q.clone()), G.np = G.tp.map((v) => v.clone()); for (let i = 0; i < n; i++) { for (const G of rags) if (G.vivo) musculos(G, h, (i + 1) / n); else { floja(G, h); G.b.forEach((b, j) => { const v = b.linvel(); G.v0[j].set(v.x, v.y, v.z); }); } W.step(EQ); }
  for (const G of rags) if (G.vivo) { G.pp.forEach((v, i) => v.copy(G.np[i])); G.pq.forEach((q, i) => q.copy(G.nq[i])); pinta(G); }
  for (const G of rags) { G.t += dt; if (!G.vivo && !G.todo && G.t > 0.3) { G.todo = true; for (const c of G.c) c.setCollisionGroups(grupo(G.i, true)); } }
}
const quitar = (G) => { rags.delete(G); for (const c of G.c) DE.delete(c.handle); for (const b of G.b) W.removeRigidBody(b); G.b = []; if (G.f.fis && G.f.fis.rag === G) G.f.fis.rag = null; };
function ragdoll(f, p, t, dt, nuevo) {
  const F = f.fis; F.kt = -1; F.mv = F.plt = F.co = F.en2 = F.qt = null; if (!R || !kin.some((k) => k && k.f === f)) return false; if (!F.rag) { if (!nuevo && f.animT > 0.1) return false; F.rag = nace(f, p); derriba(F.rag, p); F.sube = null; } else if (F.rag.vivo) { derriba(F.rag, p); F.sube = null; }
  const G = F.rag, J = JT(f), x = G.b[0].translation(); if (!Number.isFinite(x.x) || hyp(x.x - f.rx, x.z - f.rz) > 4) { quitar(G); return false; }
  G.b.forEach((b, i) => { const r = b.rotation(); jq[i].set(r.x, r.y, r.z, r.w); }); const par = f.tilt.parent; par.updateWorldMatrix(true, false); par.getWorldQuaternion(q1).invert(); f.tilt.quaternion.copy(q1).multiply(jq[0]);
  a.set(x.x, x.y, x.z); par.worldToLocal(a); b3.set(0, 1, 0).applyQuaternion(f.tilt.quaternion); f.tilt.position.copy(a).sub(b3); for (let i = 1; i < 13; i++) J[i].quaternion.copy(q2.copy(jq[PAR[i]]).invert()).multiply(jq[i]);
  return true;
}
function soltar(f) { // terminó la caída: recuerda cómo quedó (boca arriba o abajo) para levantarse desde ahí
  const F = f.fis, G = F.rag, x = G.b[0].translation(), r = G.b[1].rotation(); q1.set(r.x, r.y, r.z, r.w); a.set(1, 0, 0).applyQuaternion(q1); const prone = a.y < 0; b3.set(0, 1, 0).applyQuaternion(q1); const s = prone ? 1 : -1, yaw = Math.atan2(a.z + b3.z * s, a.x + b3.x * s) /* sirve acostado y también si quedó sentado */, k = prone ? 0 : 0.42;
  F.sube = { t: 0, prone, duele: !!G.duele, yaw, x: x.x + Math.cos(yaw) * k, z: x.z + Math.sin(yaw) * k }; if (vivoOn) { G.vivo = true; G.tone = 0; G.fresco = true; G.sube = 0; G.mus.fill(1); for (const c of G.c) c.setCollisionGroups(grupo(G.i, true)); } else quitar(G);
}
export const estadoFisica = () => ({ lista: !!R, roces, tropiezos, caidos: rags.size, G: [...rags] });
