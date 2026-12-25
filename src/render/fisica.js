// FÍSICAS DEL CUERPO (1.9.0): lleva a las figuras del juego los movimientos de la beta fisicas-futbol y las caídas con un cuerpo físico de verdad.
// Es solo dibujo: el partido (y el modo en línea) no depende de esto; cada PC calcula la caída por su cuenta. Si el motor no carga, quedan las caídas de antes.
import * as THREE from '../../vendor/three.module.js';
import * as P from './poses.js';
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
    a.sub(T); const D = clamp(a.length(), 0.27, TH + SH - 0.004); a.normalize(); Z.set(0, 0, 1).applyQuaternion(q0); X.crossVectors(Z, a); if (X.lengthSq() < 1e-4) X.set(1, 0, 0).applyQuaternion(q0); X.normalize();
    const al = Math.acos(clamp((TH * TH + D * D - SH * SH) / (2 * TH * D), -1, 1)), kn = Math.PI - Math.acos(clamp((TH * TH + SH * SH - D * D) / (2 * TH * SH), -1, 1));
    Y.copy(a).applyAxisAngle(X, -al).negate(); Z.crossVectors(X, Y); qh.setFromRotationMatrix(m4.makeBasis(X, Y, Z)); rot(Q[j + 1], Math.max(0.03, kn), 0, 0); qk.copy(qh).multiply(Q[j + 1]);
    Q[j].copy(q0).invert().multiply(qh); Q[j + 2].copy(qy).slerp(q0, lo).multiply(rot(q1, p['fp' + L], p['fw' + L], 0)).premultiply(qk.invert());
  }
  const J = JT(f); for (let i = 0; i < 13; i++) { cv(Q[i]); if (w >= 0.999) J[i].quaternion.copy(Q[i]); else J[i].quaternion.slerp(Q[i], w); }
  a.set(0, 1, 0).applyQuaternion(Q[0]); b3.set(H.z - a.x, H.y - a.y, -H.x - a.z); f.tilt.position.lerp(b3, w);
}

/* ---------- MOVIMIENTOS: correr, patear, regatear, barrerse y levantarse ---------- */
const NOKICK = new Set([3, 7]), LOCO = new Set([0, 1, 2, 5, 6, 23, 24]), GRUPO = (s) => (s === 0 || s === 24 ? 0 : s);
const pin = (F, f, q, dt, p) => { q.t += dt; const dx = q.x - f.rx, dz = q.z - f.rz, c = Math.cos(f.rf), s = Math.sin(f.rf), z = dx * c + dz * s, x = dx * s - dz * c, w = sm(0, q.w, q.t) * (1 - sm(q.T - 0.1, q.T, q.t)); if (q.t > q.T || hyp(x, z) > 0.75) { F.plt = null; return; } const L = q.L; p['fx' + L] = mix(p['fx' + L], x, w); p['fz' + L] = mix(p['fz' + L], z, w); p['fy' + L] = mix(p['fy' + L], 0.09 + 0.1 * Math.sin(Math.PI * Math.min(1, q.t / q.w)), w); p['fp' + L] *= 1 - w; p['lo' + L] *= 1 - w; };
const clavar = (F, f, L, T1, w, v) => { const k = L === 'I' ? 1 : -1, c = Math.cos(f.rf), s = Math.sin(f.rf), d = 0.08 + Math.min(v, 5) * 0.07; F.plt = { L, t: 0, T: T1, w, x: f.rx + c * d + s * 0.16 * k, z: f.rz + s * d - c * 0.16 * k }; }; // pie de apoyo clavado en el pasto
// se llama desde animFig cuando ya está lista la pose de siempre. Devuelve true si esta pose manda
export function cuerpo(f, p, t, dt, v, bp, B) {
  const F = f.fis || (f.fis = { ph: 0, lf: 0, ls: 0, mi: 0, gr: -1, kt: -1, mv: null, plt: null, co: null, lado: 1 }), st = p.anim, at = f.animT, g = GRUPO(st), nuevo = at === 0 && F.gr !== g, prev = F.gr; if (nuevo) F.gr = g;
  const c = Math.cos(f.rf), s = Math.sin(f.rf), vf = p.vx * c + p.vz * s, vl = -p.vx * s + p.vz * c, id = Math.max(dt, 1e-3), ez = 1 - Math.exp(-9 * dt);
  const ax = clamp((p.vx - (F.vx ?? p.vx)) / id, -40, 40), az = clamp((p.vz - (F.vz ?? p.vz)) / id, -40, 40); F.vx = p.vx; F.vz = p.vz; // el peso del cuerpo: se inclina al arrancar, frenar y girar
  F.lf += (clamp((ax * c + az * s) / 9.81 * 0.28, -0.3, 0.35) - F.lf) * ez; F.ls += (clamp((ax * s - az * c) / 9.81 * 0.3, -0.35, 0.35) - F.ls) * ez; const tu = -(f.turnS || 0); F.mi += (clamp(tu * 0.16, -1.2, 1.2) - F.mi) * (1 - Math.exp(-12 * dt));
  const sty = f.run | 0, zan = P.stride(v) * (sty === 2 ? 0.76 : 1) * P.paso(v > 0.1 ? Math.abs(vl) / v : 0); F.ph = (F.ph + v * dt / zan) % 1;
  if (st === 7) return ragdoll(f, p, t, dt, nuevo); if (F.rag && !F.rag.vivo) soltar(f);
  if (st === 10 && prev === 7 || (st === 10 && F.sube)) { // LEVANTARSE: sentado o de rodillas, en cuclillas y de pie
    const u = F.sube; if (!u) return false; u.t += dt; const k = clamp(u.t / 1.0, 0, 1), r = 1 - sm(0.25, 1, k), yr = -adif(f.rf, u.yaw) * r, o = P.getup(0.12 + 0.88 * k, u.prone), dx = u.x - f.rx, dz = u.z - f.rz; poner(f, o, 1, yr, (dx * s - dz * c) * r, (dx * c + dz * s) * r); return true; }
  if (st !== 10) F.sube = null;
  if (st === 3) { poner(f, P.blend(corre(F, v, vf, vl, t, sty, p), P.SLIDE, sm(0, 0.16, at)), 1); return true; }
  if (st === 10 && f.prevAnim === 3) { poner(f, P.blend(P.SLIDE, P.pose({}), sm(0, 0.5, at)), 1); return true; }
  if (!LOCO.has(st) || (p.y || 0) > 0.05) { F.kt = -1; F.mv = null; F.plt = null; return false; }
  const cer = B && bp && hyp(bp.x - f.rx, bp.z - f.rz) < 1.7, lx = cer ? (bp.x - f.rx) * c + (bp.z - f.rz) * s : 0.4, lz = cer ? -(bp.x - f.rx) * s + (bp.z - f.rz) * c : 0;
  // PATADA: anim 1 sin cargar = echa la pierna atrás; anim 2 = el pie ya tocó el balón y sigue de largo
  if (st === 1 && p.chg) { F.kt = -1; F.pas = p.chg === 2; }
  else if (st === 1 && B) { if (F.kt < 0 || F.kt > P.HIT) { F.kt = 0.03; F.L = Math.abs(lz) > 0.14 ? (lz < 0 ? 'I' : 'D') : 'D'; F.pw = F.pas ? 0.35 : 0.8; F.hi = 0; if (F.pas == null) F.pas = true; clavar(F, f, P.otro(F.L), 0.44, 0.08, v); } F.kt = Math.min(P.HIT, F.kt + dt * P.HIT / 0.15); }
  else if (st === 2 && nuevo) { F.no = NOKICK.has(f.kick); if (F.kt < 0) { F.kt = 0.15; F.L = f.mir ? 'I' : 'D'; if (!F.no) clavar(F, f, P.otro(F.L), 0.36, 0.03, v); } else F.kt = P.HIT; f.mir = F.L === 'I'; const sp = B ? hyp(B.vx, B.vz) : 12; F.pas = sp < 17 && !(B && B.vy > 4.5); F.pw = clamp(sp / 28, 0.25, 1); F.hi = B ? clamp(B.vy / 9, 0, 1) : 0; }
  else if (F.kt >= 0) { F.kt += dt; if (F.kt > 0.66 || st === 5 || st === 6 || st === 23) F.kt = -1; }
  if (st !== 1 && F.kt < 0 && st !== 2) F.pas = null;
  if (st === 2 && F.no) { F.kt = -1; return false; } // taco y estirón: se quedan como estaban
  // REGATES
  if (nuevo && (st === 23 || st === 5 || st === 6)) { const lat = Math.abs(vl) > 0.35 * v; F.kt = -1; F.mv = st === 23 ? { k: 'bici', L: (F.lado *= -1) > 0 ? 'I' : 'D', r: 1.15 } : st === 6 ? { k: 'pisada', L: 'D', s: tu >= 0 ? 1 : -1, r: 1.05 } : lat ? { k: 'corte', L: vl > 0 ? 'I' : 'D', s: vl > 0 ? -1 : 1, r: 1.25 } : null; if (F.mv) { F.mv.t = 0; if (F.mv.k !== 'pisada') clavar(F, f, P.otro(F.mv.L), 0.3, 0.07, Math.min(v, 3)); } }
  const w = F.kt >= 0 || F.mv || st === 1 || (B && !(p.y > 0)) ? 1 : sm(0.45, 1.5, v); if (w <= 0) { F.plt = null; return false; } // quieto: la pose de siempre (respira, pisa el balón, espera en puntas de pie)
  let o = corre(F, v, vf, vl, t, sty, p); o.hy += F.mi * 0.5; o.cy += F.mi * 0.3; // la cabeza y los hombros giran antes que las piernas
  if (!F.co && v > 2 && Math.abs(tu) > 3.6) F.co = { t: 0, s: Math.sign(tu), a: clamp(Math.abs(tu) / 7, 0.4, 1) };
  if (F.co) { const C = F.co; C.t += dt; const k = Math.sin(Math.PI * Math.min(1, C.t / 0.36)) * C.a; o.y -= 0.1 * k; o.ro -= C.s * 0.17 * k; o.cy += C.s * 0.2 * k; o.abI += 0.4 * k; o.abD += 0.4 * k; o.cp += 0.08 * k; if (C.t > 0.36) F.co = null; }
  const ck = f.contact || 0; if (Math.abs(ck) > 0.02) { o.ro -= ck * 0.22; o[ck > 0 ? 'abD' : 'abI'] += 0.5 * Math.abs(ck); }
  if (F.kt >= 0) { if (F.kt < P.HIT || !F.b) F.b = { x: clamp(-lz, -0.3, 0.3), y: cer ? bp.y / S : 0.15, z: clamp(lx, 0.3, 0.85) / S }; const k = F.kt; o = P.blend(o, P.kickPose(k, F.b, F.L, F.pw, F.hi, F.pas ? 'pase' : 'tiro'), sm(0, 0.06, k) * (1 - sm(0.5, 0.66, k))); }
  if (F.mv) { const m = F.mv; m.t += dt * m.r; if (m.t >= P.DUR[m.k]) F.mv = null; else o = P.regatePose(m, { x: clamp(-lz, -0.35, 0.35), y: 0.11, z: clamp(lx, 0.12, 0.7) }, o); }
  if (F.plt) pin(F, f, F.plt, dt, o);
  poner(f, o, w); return w > 0.5;
}
function corre(F, v, vf, vl, t, sty, p) {
  const o = P.locomotion(F.ph, vf, -vl, t + p.i, 0, sty === 2 ? 0.76 : 1), k = Math.min(1, v / 5); o.pi += F.lf; o.ro -= F.ls; o.hp -= F.lf * 0.6; const br = (sw, el, ab = 0) => { for (const L of 'ID') { o['sw' + L] *= mix(1, sw, k); o['el' + L] = mix(o['el' + L], el, k); o['ab' + L] += ab * k; } };
  if (sty === 1) { o.pi -= 0.07 * k; br(0.7, 1.1); } else if (sty === 2) br(0.9, 1.55); else if (sty === 3) { o.pi += 0.1 * k; br(1.3, 1.6); } else if (sty === 4) br(0.6, 0.45, 0.3); // la forma de correr elegida en el editor
  if (p.stam < 0.3) { const q = (0.3 - p.stam) / 0.3 * k; o.pi += 0.12 * q; o.hp += 0.15 * q; } return o; // cansado: va más caído
}
// ¿hay que mezclar con la pose anterior? (cambios entre correr, patear, regatear, barrerse y caer)
export const mezcla = (a0, b0) => (GRUPO(a0) === GRUPO(b0) || a0 < 0 || b0 === 7 || (a0 === 1 && b0 === 2) ? 0 : a0 === 7 ? 0.24 : [1, 2, 9, 11, 15, 16, 19].includes(b0) ? 0.08 : 0.15);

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
  const F = clamp(h ? h.v : 6, 4, 12), hit = (i, k, y) => { const u = G.b[i].linvel(); G.b[i].setLinvel({ x: u.x + dx * F * k, y: u.y + y, z: u.z + dz * F * k }, true); };
  if (h && h.h === 'cho') { hit(1, 0.42, 0.5); hit(2, 0.42, 0.5); hit(0, 0.24, 0.3); } else { for (const i of [8, 9, 11, 12]) hit(i, 0.75, 0.6); hit(0, 0.36, 1.1); hit(1, 0.24, 0.9); }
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
function floja(G, dt) { // topes de articulaciones y un poco de roce, para que no sea de goma; y no se aleja de donde el partido dice que está
  for (let i = 1; i < 13; i++) { const o = HU[i], k = PAR[i], b = G.b[i], c = G.b[k], w = b.angvel(), u = c.angvel(), r = b.rotation(), s = c.rotation(), fr = Math.min(0.25, dt * 8.4); a.set(w.x - u.x, w.y - u.y, w.z - u.z).multiplyScalar(-fr);
    if (o.max) { q1.set(s.x, s.y, s.z, s.w); q2.copy(q1).invert(); q0.set(r.x, r.y, r.z, r.w).premultiply(q2); rv(q0, b3); const l = b3.length(); if (l > o.max) { b3.applyQuaternion(q1).multiplyScalar(-(l - o.max) / l * 7); a.add(b3); } if (a.lengthSq() > 36) a.setLength(6); }
    const g = o.kg / (o.kg + HU[k].kg); b.setAngvel({ x: w.x + a.x * (1 - g), y: w.y + a.y * (1 - g), z: w.z + a.z * (1 - g) }, true); c.setAngvel({ x: u.x - a.x * g * 0.5, y: u.y - a.y * g * 0.5, z: u.z - a.z * g * 0.5 }, true); }
  const x = G.b[0].translation(), dx = G.f.rx - x.x, dz = G.f.rz - x.z, d = hyp(dx, dz); if (d > 0.2) for (let i = 0; i < (d > 0.6 ? 13 : 2); i++) { const v = G.b[i].linvel(), k = (d - 0.2) / d * Math.min(1, dt * (d > 0.6 ? 60 : 26)); /* si se aleja mucho, tira de todo el cuerpo */ G.b[i].setLinvel({ x: v.x + dx * k, y: v.y, z: v.z + dz * k }, true); }
}
// un paso del mundo físico por cuadro; los que están de pie también estorban
export function pasoFisica(m, figs, dt, t) {
  figs.forEach((f, i) => { const p = m.P[i]; if (!f || !p) return; const k = kin[i] || (kin[i] = {}); k.f = f; k.t = p.t; k.vx = p.vx; k.vz = p.vz; k.st = p.anim; }); kin.length = figs.length; if (!R) return;
  EQ.drainCollisionEvents((h1, h2, on) => { if (!on) return; const A = DE.get(h1), B = DE.get(h2); if (!A || !B || A[0] === B[0]) return; roce(A, B); roce(B, A); });
  for (const G of [...rags]) if (G.f.fis?.rag !== G || !figs.includes(G.f)) quitar(G); if (!rags.size) { for (const k of kin) if (k && k.b) { W.removeRigidBody(k.b); k.b = null; } return; }
  for (const k of kin) { if (!k || !k.f) continue; const on = ![3, 7, 10, 11].includes(k.st) && k.f.root.visible && !k.f.fis?.rag; if (on && !k.b) { k.b = W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(k.f.rx, 0.8, k.f.rz)); W.createCollider(R.ColliderDesc.capsule(0.55, 0.2).setCollisionGroups((2 << 16) | 0xffff), k.b); } else if (!on && k.b) { W.removeRigidBody(k.b); k.b = null; } else if (on) k.b.setNextKinematicTranslation({ x: k.f.rx, y: 0.8, z: k.f.rz }); }
  const n = Math.max(1, Math.min(6, Math.ceil(dt * 118))), h = Math.min(dt, 0.05) / n; if (h <= 0) return; for (const G of rags) G.du = 1 / n; W.timestep = h; for (const G of rags) if (G.vivo) G.nq = G.tq.map((q) => q.clone()), G.np = G.tp.map((v) => v.clone()); for (let i = 0; i < n; i++) { for (const G of rags) if (G.vivo) musculos(G, h, (i + 1) / n); else { floja(G, h); G.b.forEach((b, j) => { const v = b.linvel(); G.v0[j].set(v.x, v.y, v.z); }); } W.step(EQ); }
  for (const G of rags) if (G.vivo) { G.pp.forEach((v, i) => v.copy(G.np[i])); G.pq.forEach((q, i) => q.copy(G.nq[i])); pinta(G); }
  for (const G of rags) { G.t += dt; if (!G.vivo && !G.todo && G.t > 0.3) { G.todo = true; for (const c of G.c) c.setCollisionGroups(grupo(G.i, true)); } }
}
const quitar = (G) => { rags.delete(G); for (const c of G.c) DE.delete(c.handle); for (const b of G.b) W.removeRigidBody(b); G.b = []; if (G.f.fis && G.f.fis.rag === G) G.f.fis.rag = null; };
function ragdoll(f, p, t, dt, nuevo) {
  const F = f.fis; F.kt = -1; F.mv = F.plt = F.co = null; if (!R || !kin.some((k) => k && k.f === f)) return false; if (!F.rag) { if (!nuevo && f.animT > 0.1) return false; F.rag = nace(f, p); derriba(F.rag, p); F.sube = null; } else if (F.rag.vivo) { derriba(F.rag, p); F.sube = null; }
  const G = F.rag, J = JT(f), x = G.b[0].translation(); if (!Number.isFinite(x.x) || hyp(x.x - f.rx, x.z - f.rz) > 4) { quitar(G); return false; }
  G.b.forEach((b, i) => { const r = b.rotation(); jq[i].set(r.x, r.y, r.z, r.w); }); const par = f.tilt.parent; par.updateWorldMatrix(true, false); par.getWorldQuaternion(q1).invert(); f.tilt.quaternion.copy(q1).multiply(jq[0]);
  a.set(x.x, x.y, x.z); par.worldToLocal(a); b3.set(0, 1, 0).applyQuaternion(f.tilt.quaternion); f.tilt.position.copy(a).sub(b3); for (let i = 1; i < 13; i++) J[i].quaternion.copy(q2.copy(jq[PAR[i]]).invert()).multiply(jq[i]);
  return true;
}
function soltar(f) { // terminó la caída: recuerda cómo quedó (boca arriba o abajo) para levantarse desde ahí
  const F = f.fis, G = F.rag, x = G.b[0].translation(), r = G.b[1].rotation(); q1.set(r.x, r.y, r.z, r.w); a.set(1, 0, 0).applyQuaternion(q1); const prone = a.y < 0; b3.set(0, 1, 0).applyQuaternion(q1); const s = prone ? 1 : -1, yaw = Math.atan2(a.z + b3.z * s, a.x + b3.x * s) /* sirve acostado y también si quedó sentado */, k = prone ? 0 : 0.42;
  F.sube = { t: 0, prone, yaw, x: x.x + Math.cos(yaw) * k, z: x.z + Math.sin(yaw) * k }; if (vivoOn) { G.vivo = true; G.tone = 0; G.fresco = true; G.sube = 0; G.mus.fill(1); for (const c of G.c) c.setCollisionGroups(grupo(G.i, true)); } else quitar(G);
}
export const estadoFisica = () => ({ lista: !!R, roces, tropiezos, caidos: rags.size, G: [...rags] });
