// LOS ARCOS DE LA BETA: palos blancos, tubos de atrás y una red de tela (nudos unidos por hilos) que el balón estira de verdad. Solo dibujo.
import * as THREE from '../../vendor/three.module.js';
import { L, GW, GHT } from '../sim/const.js';
import { RT, RB } from '../sim/tiro.js';
export class Red {
  constructor(sg) {
    this.sg = sg; this.pin = []; this.nn = []; this.l = []; const r = [], add = (d, y, z, pin, nx, ny, nz) => { const i = r.length / 3; r.push(sg * (L + d), y, z); this.pin.push(pin ? 1 : 0); this.nn.push(nx * sg, ny, nz); return i; };
    const link = (a, b) => { if (a !== b) this.l.push([a, b, Math.hypot(r[a * 3] - r[b * 3], r[a * 3 + 1] - r[b * 3 + 1], r[a * 3 + 2] - r[b * 3 + 2]) * 1.03]); };
    const nb = 30, ns = 7, nr = 10, col = [], an = Math.atan2(RB - RT, GHT), by = Math.sin(an), bx = Math.cos(an); // paños: lado, fondo, lado
    for (let i = 0; i <= nb + 2 * ns; i++) { col[i] = []; for (let j = 0; j <= nr; j++) {
      const y = GHT * (1 - j / nr), dep = RT + (RB - RT) * j / nr; let z, d, N; if (i < ns) { z = -GW; d = dep * i / ns; N = [0, 0, -1]; } else if (i <= ns + nb) { z = -GW + 2 * GW * (i - ns) / nb; d = dep; N = [bx, by, 0]; } else { z = GW; d = dep * (nb + 2 * ns - i) / ns; N = [0, 0, 1]; }
      col[i][j] = add(d, y, z, i === 0 || i === nb + 2 * ns || j === nr || (j === 0 && (i <= ns || i >= ns + nb)), ...N); if (i) link(col[i - 1][j], col[i][j]); if (j) link(col[i][j - 1], col[i][j]); } }
    let prev = null; const nt = 4; for (let k = 0; k <= nt; k++) { const row = []; for (let i = 0; i <= nb; i++) { const e = i === 0 || i === nb; row[i] = k === nt ? col[ns + i][0] : add(RT * k / nt, GHT, -GW + 2 * GW * i / nb, k === 0 || e, 0, 1, 0); if (i) link(row[i - 1], row[i]); if (prev) link(prev[i], row[i]); } prev = row; } // techo
    this.r = Float32Array.from(r); this.p = Float32Array.from(r); this.o = Float32Array.from(r); this.quieta = 0; this.den = false; this.ac = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setIndex(this.l.flatMap((q) => [q[0], q[1]]));
    this.mat = new THREE.LineBasicMaterial({ color: '#fff', transparent: true, opacity: 0.6 }); this.malla = new THREE.LineSegments(g, this.mat); this.malla.frustumCulled = false; for (let i = 0; i < 120; i++) this.paso(null, 0); g.attributes.position.needsUpdate = true; this.quieta = 9;
  }
  // color de la red del club: lisa o a franjas
  pinta(col, dib) {
    const g = this.malla.geometry, n = this.p.length / 3, c = new Float32Array(n * 3), A = new THREE.Color(col || '#ffffff'), B = new THREE.Color('#ffffff'); if (dib && !col) A.set('#ffd62e');
    for (let i = 0; i < n; i++) (dib && Math.floor((this.r[i * 3 + 2] + 20) / 0.9) % 2 ? B : A).toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const vc = !!(col || dib); if (this.mat.vertexColors !== vc) { this.mat.vertexColors = vc; this.mat.needsUpdate = true; } this.mat.opacity = vc ? 0.85 : 0.6;
  }
  // b = balón que se ve, R = su radio, dt = segundos
  mueve(b, R, dt) {
    const d = this.sg * b.x - L, cerca = d > 0.02 && d < 3.4 && Math.abs(b.z) < GW + 1 && b.y < GHT + 0.9;
    if (!cerca) this.den = false; else if (!this.den) this.den = Math.abs(b.z) < GW && b.y < GHT && d < 2; // solo cuenta si entró por la boca
    this.quieta = this.den ? 0 : this.quieta + dt; if (this.quieta > 3) return;
    this.ac = Math.min(0.05, this.ac + dt); while (this.ac >= 1 / 120) { this.ac -= 1 / 120; this.paso(this.den ? b : null, R); } this.malla.geometry.attributes.position.needsUpdate = true;
  }
  paso(b, R) {
    const p = this.p, o = this.o, r = this.r, pin = this.pin, m = pin.length, h2 = 1 / 14400;
    for (let i = 0; i < m; i++) { if (pin[i]) continue; const k = i * 3; for (let a = 0; a < 3; a++) { const c = p[k + a], v = (c - o[k + a]) * 0.975; o[k + a] = c; p[k + a] = c + v + (r[k + a] - c) * 0.012 - (a === 1 ? 2.2 * h2 : 0); } }
    for (let q = 0; q < 5; q++) {
      for (const [i, j, D] of this.l) { const a = i * 3, c = j * 3, dx = p[c] - p[a], dy = p[c + 1] - p[a + 1], dz = p[c + 2] - p[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d <= D) continue; const wi = pin[i] ? 0 : 1, wj = pin[j] ? 0 : 1, w = wi + wj; if (!w) continue; const s = (d - D) / d / w * 0.8; p[a] += dx * s * wi; p[a + 1] += dy * s * wi; p[a + 2] += dz * s * wi; p[c] -= dx * s * wj; p[c + 1] -= dy * s * wj; p[c + 2] -= dz * s * wj; }
      if (b) for (let i = 0; i < m; i++) { if (pin[i]) continue; const k = i * 3, N = this.nn, nx = N[k], ny = N[k + 1], nz = N[k + 2], dx = p[k] - b.x, dy = p[k + 1] - b.y, dz = p[k + 2] - b.z, h = dx * nx + dy * ny + dz * nz, l2 = dx * dx + dy * dy + dz * dz - h * h; if (l2 > 0.18) continue; const f = R + 0.02 - l2 * 1.1; if (h < f && h > -1.3) { const s = f - h; p[k] += nx * s; p[k + 1] += ny * s; p[k + 2] += nz * s; } }
    }
  }
}
// palos y tubos
export function palos(sg, mat) {
  const g = new THREE.Group(), V = THREE.Vector3, bar = (a, b, r) => { const d = new V().subVectors(b, a), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 14), mat); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize()); o.castShadow = true; g.add(o); }, w = GW + 0.075, h = GHT + 0.075, X = (d) => sg * (L + d);
  bar(new V(X(0), h, -w - 0.075), new V(X(0), h, w + 0.075), 0.075); bar(new V(X(RB), 0.03, -w), new V(X(RB), 0.03, w), 0.03);
  for (const s of [-1, 1]) { bar(new V(X(0), 0, s * w), new V(X(0), h, s * w), 0.075); bar(new V(X(0), h, s * w), new V(X(RT), h, s * w), 0.03); bar(new V(X(RT), h, s * w), new V(X(RB), 0, s * w), 0.03); }
  return g;
}
