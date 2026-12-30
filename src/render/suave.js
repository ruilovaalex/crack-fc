// SUAVE: une un movimiento con el siguiente sin congelar el cuerpo. Solo dibujo.
// Antes, al cambiar de jugada se guardaba una foto de la postura y se borraba poco a poco: el cuerpo se frenaba un instante.
// Aquí cada parte sigue con la velocidad que traía y la diferencia con la postura nueva se apaga en unas décimas ("inercia"). También salta sola cuando algo da un tirón.
// Las piernas se unen por la posición del pie, no por los ángulos: el que está plantado no patina, y la rodilla se recalcula.
import * as THREE from '../../vendor/three.module.js';
import { rodillas } from './pose.js';
const Q = THREE.Quaternion, V = THREE.Vector3, qa = new Q(), qb = new Q(), qc = new Q(), qd = new Q(), va = new V(), vb = new V(), vc = new V(), vd = new V(), L1 = 0.46, L2 = 0.47, EZ = new V(0, 0, 1), EY = new V(0, 1, 0), GIRA = [[0, 0], [0, 7], [1, 0], [1, 1], [2, 0], [2, 1]], min = Math.min, max = Math.max, hyp = Math.hypot;
// giro entre dos posturas, como flecha (eje × ángulo): b = giro · a
function dif(o, b, a) { qa.copy(a).invert().premultiply(b); const s = qa.w < 0 ? -1 : 1, l = hyp(qa.x, qa.y, qa.z); if (l < 1e-7) return o.set(0, 0, 0); const k = s * 2 * Math.atan2(l, s * qa.w) / l; return o.set(qa.x * k, qa.y * k, qa.z * k); }
function suma(q, v) { const l = v.length(); if (l < 1e-6) return q; const s = Math.sin(l / 2) / l; return q.premultiply(qb.set(v.x * s, v.y * s, v.z * s, Math.cos(l / 2))); }
// canal: algo que se une solo (un giro o un punto). tope: salto permitido en 1/60 s · vm: velocidad máxima que se arrastra
const canal = (giro, tope, vm) => ({ giro, tope, vm, q: giro ? new Q() : new V(), b: giro ? new Q() : new V(), w: new V(), o: new V(), v: new V() });
const resta = (c, o, x, y) => (c.giro ? dif(o, x, y) : o.copy(x).sub(y)), pone = (c, x, v) => (c.giro ? suma(x, v) : x.add(v));
const grupo = (...C) => ({ C, t: 9, T: 0.12, f: 0 });
const nuevo = () => ({ n: 0, rx: 0, rz: 0, G: [grupo(canal(1, 0.1, 8), canal(1, 0.12, 9), canal(1, 0.14, 9), canal(1, 0.22, 12), canal(1, 0.22, 12), canal(1, 0.24, 12), canal(1, 0.24, 12), canal(0, 0.05, 2)), grupo(canal(0, 0.15, 5), canal(1, 0.7, 12)), grupo(canal(0, 0.15, 5), canal(1, 0.7, 12))] });
const X = Array.from({ length: 12 }, (_, i) => (i === 7 || i === 8 || i === 10 ? new V() : new Q())), IX = [[0, 1, 2, 3, 4, 5, 6, 7], [8, 9], [10, 11]], tq = new Q(), tv = new V();
// tobillo y orientación del pie medidos desde el cuerpo entero (no desde la cadera)
function lee(f, l, p, q) { qc.copy(f.tilt.quaternion).multiply(l.quaternion); p.copy(l.position).applyQuaternion(f.tilt.quaternion).add(f.tilt.position).add(va.set(0, -L1, 0).applyQuaternion(qc)); qc.multiply(l.shin.quaternion); p.add(va.set(0, -L2, 0).applyQuaternion(qc)); q.copy(qc).multiply(l.shin.foot.quaternion); }
// lleva el tobillo a ese punto conservando hacia dónde mira la rodilla
function pone2(f, l, p, q) {
  qd.copy(f.tilt.quaternion).invert(); vc.copy(p).sub(f.tilt.position).applyQuaternion(qd).sub(l.position); const D = max(0.24, min(L1 + L2 - 0.003, vc.length())); vc.normalize();
  const kn = Math.PI - Math.acos(max(-1, min(1, (L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2)))); l.shin.quaternion.setFromAxisAngle(EZ, -kn); vd.set(0, -L2, 0).applyQuaternion(l.shin.quaternion); vd.y -= L1; vd.normalize().applyQuaternion(l.quaternion);
  l.quaternion.premultiply(qb.setFromUnitVectors(vd, vc)); qc.copy(f.tilt.quaternion).multiply(l.quaternion).multiply(l.shin.quaternion).invert(); l.shin.foot.quaternion.copy(qc.multiply(q));
}
// pide: segundos de unión (cambio de jugada) · solo: puede saltar sola · suelto: caída con física, solo se toma nota
export function suave(f, dt, pide, solo, suelto, pier = pide, mundo = false) { // pier: lo mismo para las piernas
  if (dt <= 0 || !f.legL.shin || !f.legL.shin.foot || !f.armL.fore) return; const S = f.su || (f.su = nuevo()), e = min(dt, 0.05), z = max(1, min(2.6, e * 60)), A = [f.tilt, f.chest, f.head, f.armL, f.armR, f.armL.fore, f.armR.fore];
  for (let i = 0; i < 7; i++) X[i].copy(A[i].quaternion); X[7].set(0, 1, 0).applyQuaternion(f.tilt.quaternion).add(f.tilt.position); lee(f, f.legL, X[8], X[9]); lee(f, f.legR, X[10], X[11]);
  if (!S.n || hyp(f.rx - S.rx, f.rz - S.rz) > 1.2) { S.n = 1; S.rx = f.rx; S.rz = f.rz; S.G.forEach((g, k) => { g.t = 9; g.C.forEach((c, i) => { c.q.copy(X[IX[k][i]]); c.b.copy(c.q); c.w.set(0, 0, 0); }); }); return; } const corr = 1 + min(9, hyp(f.rx - S.rx, f.rz - S.rz) / e) * 0.16; /* corriendo, los pies van rápido de verdad: no es un tirón */ S.rx = f.rx; S.rz = f.rz; let toca = false;
  const gi = S.rf == null ? 0 : f.rf - S.rf; S.rf = f.rf; if (mundo && Math.abs(Math.sin(gi)) > 0.002) { qd.setFromAxisAngle(EY, gi); for (const [k, i] of GIRA) { const c = S.G[k].C[i]; for (const x of [c.q, c.b]) c.giro ? x.premultiply(qd) : x.applyQuaternion(qd); for (const x of [c.w, c.o, c.v]) x.applyQuaternion(qd); } } // al levantarse, el jugador se reorienta de golpe pero el cuerpo no: se mide respecto del suelo
  for (let k = 0; k < 3; k++) {
    const g = S.G[k], C = g.C, n = C.length;
    if (suelto) g.t = 9; else {
      if (g.f === 1) { for (let i = 0; i < n; i++) { const c = C[i]; c.v.copy(c.w).addScaledVector(resta(c, vb, X[IX[k][i]], c.b), -1 / e).clampLength(0, c.vm); } g.f = 2; } // segundo cuadro: ya se sabe hacia dónde va la postura nueva
      if (g.t < g.T) g.t += dt; const u = min(1, g.t / g.T); let pd = k ? pier : pide; let a = u < 1 ? (2 * u - 3) * u * u + 1 : 0, b = u < 1 && g.f === 2 ? ((u - 2) * u + 1) * u * g.T : 0, salta = pd > 0;
      if (!salta && solo) for (let i = 0; i < n && !salta; i++) { const c = C[i], x = c.giro ? tq : tv; x.copy(X[IX[k][i]]); pone(c, x, vb.copy(c.o).multiplyScalar(a).addScaledVector(c.v, b)); if (resta(c, vb, x, c.q).addScaledVector(c.w, -e).length() > c.tope * z * (k ? corr : 1)) salta = true; }
      if (salta) { g.T = pd > 0 ? pd : 0.12; g.t = 0; g.f = 1; a = 1; b = 0; for (let i = 0; i < n; i++) { const c = C[i], x = c.giro ? tq : tv; x.copy(c.q); pone(c, x, vb.copy(c.w).multiplyScalar(e * 0.7)); resta(c, c.o, x, X[IX[k][i]]); c.v.set(0, 0, 0); } } // lo que se ve sigue de largo un cuadro y la diferencia se guarda para borrarla
      for (let i = 0; i < n; i++) C[i].b.copy(X[IX[k][i]]);
      if (g.t < g.T) { toca = true; for (let i = 0; i < n; i++) pone(C[i], X[IX[k][i]], vb.copy(C[i].o).multiplyScalar(a).addScaledVector(C[i].v, b)); }
    }
    for (let i = 0; i < n; i++) { const c = C[i], x = X[IX[k][i]]; if (suelto) c.b.copy(x); resta(c, c.w, x, c.q).divideScalar(e).clampLength(0, c.giro ? 22 : 12); c.q.copy(x); }
  }
  if (!toca) return; for (let i = 0; i < 7; i++) A[i].quaternion.copy(X[i]); f.tilt.position.copy(X[7]).sub(vb.set(0, 1, 0).applyQuaternion(f.tilt.quaternion));
  X[8].y = max(0.06, X[8].y); X[10].y = max(0.06, X[10].y); pone2(f, f.legL, X[8], X[9]); pone2(f, f.legR, X[10], X[11]); rodillas(f);
}
