// PEINADOS LARGOS Y TRENZADOS. Cada uno recibe H = { hAt, look, pon(geometría, región = 'hair', x, y, z, rz, ry, rx) }.
import { mechon, malla, P, V, nace, azar, sm, mix, clamp, RAD, TAU } from './pelo-base.js';
export const LARGOS = {};
const { sin, cos, abs, max, min, PI } = Math, CEN = V(-0.004, 0.03, 0);
// rejilla propia: salta los triángulos aplastados. centro(r, c) = desde dónde se mira hacia afuera
function red(G, uv, centro, dentro = false) {
  const T = [], U = [], a = V(), b = V(), m = V(); for (let r = 0; r < G.length - 1; r++) for (let c = 0; c < G[0].length - 1; c++) for (const w of [[[r, c], [r + 1, c], [r, c + 1]], [[r, c + 1], [r + 1, c], [r + 1, c + 1]]]) {
    const [p, q, s] = w.map(([i, j]) => G[i][j]); a.copy(q).sub(p); b.copy(s).sub(p); const n = a.clone().cross(b); if (n.lengthSq() < 1e-11) continue; m.copy(p).add(q).add(s).multiplyScalar(1 / 3).sub(centro(r, c)); const ok = (n.dot(m) >= 0) !== dentro;
    for (const k of ok ? [0, 1, 2] : [0, 2, 1]) { const [i, j] = w[k]; T.push(...G[i][j].toArray()); U.push(...uv(i, j)); } } return malla(T, U);
}
// punto de la cabeza por grados desde la frente (0) hasta la nuca (180); el signo dice el lado. Debajo de la oreja cae recto en vez de seguir la mandíbula
const pt = (hAt, d, y, off) => V(...hAt((90 + d) * RAD, max(y, -0.02), off)).setY(y);
// cuero en la dirección d: el mayor entre el cráneo y la cabeza real (niños y mujeres la tienen distinta), así la piel no asoma
const cuero = (hAt, d, o) => { const y = CEN.y + d.y * 0.133, a = Math.atan2(d.x / 0.123, d.z / 0.107), h = V(...hAt(a, min(y, 0.15), 0)), l = Math.hypot(d.x * 0.123, d.z * 0.107) || 1e-6, c = y > 0.15 ? 0 : Math.hypot(h.x - CEN.x, h.z) / l, k = mix(max(c, y > 0.03 ? 1 : 0), max(1, c), sm(0.02, 0.05, y)); return V(CEN.x + d.x * 0.123 * k, y, d.z * 0.107 * k).addScaledVector(d, o); };
// bulto sobre la oreja para taparla entera
const oreja = (look, g, y) => (look.fem ? 0.02 : 0.007) * sm(58, 80, g) * sm(126, 102, g) * sm(-0.1, -0.03, y) * sm(0.1, 0.04, y);
// MANTO: una sola pieza de la coronilla a las puntas, así no hay escalón. cols = grados · fin(d) = dónde termina · off(d, y) = cuánto se separa · corre(p, d, y) = mueve lo que cuelga
function manto({ hAt, pon }, cols, fin, off, { arr = 5, cae = 3, corre = (p) => p, dentro = 14, corte = 0.045 } = {}) {
  const top = 0.158, n = arr + cae, G = []; const punto = (d, y, k = 0) => { const o = off(d, y); const p = pt(hAt, d, y, o - k); if (y > 0.05) p.y += o * sm(0.05, 0.15, y) * 0.9; return corre(p, d, y); };
  for (let r = 0; r <= n; r++) G.push(cols.map((d) => { const ye = fin(d), ym = max(ye, corte); if (!r) return V(-0.012, 0.166 + off(180, 0.15) * 0.95, 0); return punto(d, r <= arr ? top - (top - ym) * (1 - cos((0.06 + 0.94 * r / arr) * PI / 2)) : mix(ym, ye, (r - arr) / cae)); }));
  pon(red(G, (r, c) => [abs((c * 0.31) % 2 - 1), 0.04 + r / n * 0.9], (r) => V(-0.004, r >= arr ? G[r][(cols.length - 1) >> 1].y : 0.03, 0)));
  if (dentro) { const I = cols.filter((d) => fin(d) < 0 && abs(d) > 55), J = [0, 1, 2].map((r) => I.map((d) => punto(d, mix(0.0, fin(d), r / 2), r === 2 ? 0.0005 : 0.012))); // la cara de adentro, para que de frente se vea pelo detrás del cuello
    // se parte en dos (derecha e izquierda) para no tapar la cara
    for (const s of [1, -1]) { const L = [...I.keys()].filter((i) => I[i] * s > 0); pon(red(J.map((f) => L.map((i) => f[i])), (r, c) => [abs((c * 0.31) % 2 - 1), 0.02 + 0.1 * r], (r, c) => V(0, J[r][c].y, 0), true)); } }
  return punto;
}
// columnas de nuca a nuca pasando por la frente: 180 ... 0 ... -180
const vuelta = (L) => { const q = L.filter((d) => d > 0 && d < 180); return [180, ...q.slice().reverse(), ...(L.includes(0) ? [0] : []), ...q.map((d) => -d), -180]; };
// TUBO de pocos lados (rastas, colas, puntas de trenza)
function tubo(pts, w, n = 4, lados = 4, perf = (t) => 1, k = 0, ap = 1) {
  const G = [], M = [], u0 = azar(k, 4) * 0.4, q = curva(pts); for (let r = 0; r <= n; r++) { const [c, T] = q(r / n), N = V(c.x + 0.004, 0.02, c.z); N.addScaledVector(T, -N.dot(T)).normalize(); const B = T.clone().cross(N), f = w * perf(r / n), F = []; for (let i = 0; i <= lados; i++) { const a = (i % lados) / lados * TAU + PI / 4; F.push(c.clone().addScaledVector(B, cos(a) * f).addScaledVector(N, sin(a) * f * ap)); } G.push(F); M.push(c); }
  return red(G, (r, c) => [u0 + c / lados * 0.5, 0.05 + r / n * 0.88], (r) => M[r].clone().lerp(M[r + 1], 0.5));
}
function curva(p) { const n = p.length - 1, g = (i) => p[clamp(i, 0, n)]; return (t) => { const x = min(n - 1e-6, max(0, t * n)), i = Math.floor(x), u = x - i, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), f = (k) => { const m0 = (c[k] - a[k]) / 2, m1 = (d[k] - b[k]) / 2, A = 2 * b[k] - 2 * c[k] + m0 + m1, B = -3 * b[k] + 3 * c[k] - 2 * m0 - m1; return [((A * u + B) * u + m0) * u + b[k], (3 * A * u + 2 * B) * u + m0]; }, X = f('x'), Y = f('y'), Z = f('z'); return [V(X[0], Y[0], Z[0]), V(X[1], Y[1], Z[1]).normalize()]; }; }
// GOMA: aro alrededor de un punto
function goma(c, eje, R, g) { const N = eje.clone().normalize(), A = V(0, 0, 1), B = N.clone().cross(A).normalize(), G = [], M = []; for (let i = 0; i <= 7; i++) { const a = i / 7 * TAU, d = A.clone().multiplyScalar(cos(a)).addScaledVector(B, sin(a)), m = c.clone().addScaledVector(d, R); M.push(m); G.push([0, 1, 2, 3].map((j) => m.clone().addScaledVector(d, cos(j / 3 * TAU) * g).addScaledVector(N, sin(j / 3 * TAU) * g))); } return red(G, () => [0.5, 0.5], (r) => M[r].clone().lerp(M[r + 1], 0.5)); }
// TIRANTE: todo el pelo va del nacimiento hacia la goma, con surcos de peine
function tirante({ hAt, pon }, meta, alto, seg = 22, filas = 5) {
  const mD = meta.clone().sub(CEN).normalize(), G = []; for (let r = 0; r <= filas; r++) { const t = r / filas; G.push([]); for (let i = 0; i <= seg; i++) { const a = (i % seg) / seg * TAU, b = V(...hAt(a, nace(a), 0)), d0 = b.clone().sub(CEN).normalize(), an = d0.angleTo(mD), d = d0.clone().multiplyScalar(sin(an * (1 - t * 0.93))).addScaledVector(mD, sin(an * t * 0.93)).normalize(), o = (0.002 + alto * sm(0, 0.45, t)) + (i % 2 ? 0.0045 : 0) * sm(0, 0.2, t);
      let p; if (!r) p = b.clone().addScaledVector(d0, 0.002); else { p = cuero(hAt, d, o); } G[r].push(p); } }
  pon(red(G, (r, i) => [abs((i / seg * 6) % 2 - 1), 0.04 + r / filas * 0.7], () => CEN));
}

const COL = [0, 17, 34, 47, 58, 74, 92, 114, 136, 158, 180];
// BOB: a la mandíbula, con raya al costado y las puntas hacia adentro
// mechón suelto encima del manto: nace hundido (no se ve el corte) y su punta pasa el borde
const suelto = (H, p, d, y0, y1, w, k, { g = 0.007, n = 3, d1 = d, mete = 1, gira = 0.35 } = {}) => { const hun = (q, o) => { const l = Math.hypot(q.x, q.z) || 1; q.x += q.x / l * o; q.z += q.z / l * o; return q; }; H.pon(mechon([hun(p(d, y0), -0.005), hun(p(mix(d, d1, gira), mix(y0, y1, 0.35)), 0.001), hun(p(mix(d, d1, max(0.7, gira)), mix(y0, y1, 0.72)), 0.002), hun(p(d1, y1), -0.004 * mete)], w, g, { n, k, raiz: 0.12, punta: 0.12 })); };
LARGOS.bob = (H) => {
  const fin = (d) => { const g = abs(d); return g < 50 ? nace((90 + d) * RAD) : -0.112 + 0.022 * sm(80, 180, g) + (azar(g + (d > 0 ? 7 : 0)) - 0.5) * 0.01; };
  const p = manto(H, vuelta(COL), fin, (d, y) => { const g = abs(d), ray = 1 - 0.55 * (1 - sm(0, 16, abs(d + 17))) * sm(0.1, 0.13, y); return mix(0.006, 0.032, sm(44, 84, g) * sm(0.13, 0.04, y) + 0.45 * sm(0.09, 0.14, y)) * ray + oreja(H.look, g, y) + 0.01 * sm(60, 110, g) * (1 - abs(y + 0.03) / 0.09) - 0.012 * sm(-0.07, -0.11, y); });
  let k = 0; for (const [d, d1, y0] of [[-10, 48, 0.15], [-14, 57, 0.142], [-24, -58, 0.146]]) suelto(H, p, d, y0, 0.03, 0.02, ++k, { d1, n: 4, g: 0.011, gira: 0.85 });
  for (const d of [62, -62, 80, -80, 100, -100, 122, -122, 146, -146, 170, -170]) { k++; const e = d + (azar(k) - 0.5) * 8; suelto(H, p, e, 0.07 - azar(k, 3) * 0.05, -0.118 - azar(k, 2) * 0.016, 0.02, k, { mete: 3 }); }
};
// MELENA: hasta el hombro, ondulada, abierta al medio
LARGOS.melena = (H) => {
  const fem = H.look.fem, fin = (d) => { const g = abs(d); return g < 50 ? nace((90 + d) * RAD) : mix(-0.13, -0.215, sm(60, 140, g)) + (azar(g + (d > 0 ? 7 : 0)) - 0.5) * 0.016; };
  const onda = (d, y) => 0.012 * sin(y * 46 + d * 0.035) * sm(0.03, -0.04, y);
  const p = manto(H, vuelta(COL), fin, (d, y) => { const g = abs(d), ray = 1 - 0.5 * (1 - sm(0, 15, g)) * sm(0.1, 0.13, y); return mix(0.006, 0.03, sm(44, 86, g) * sm(0.13, 0.04, y) + 0.4 * sm(0.09, 0.14, y)) * ray + oreja(H.look, g, y) + onda(d, y) - (g < 150 ? 0.004 : 0) + 0.012 * sm(110, 180, g) * sm(-0.06, -0.2, y); }, { cae: 4 });
  let k = 20; for (const [d, d1, y0] of [[4, 56, 0.15], [-4, -56, 0.15]]) suelto(H, p, d, y0, fem ? -0.14 : 0.0, 0.02, ++k, { d1, n: 5, g: 0.012, gira: fem ? 0.95 : 0.5 });
  for (const d of [64, -64, 84, -84, 106, -106, 130, -130, 155, -155, 178]) { k++; const e = d + (azar(k) - 0.5) * 10, y = fin(e); suelto(H, p, e, 0.06 - azar(k, 3) * 0.07, y - 0.012 - azar(k, 2) * 0.03, 0.022, k, { n: 4, g: 0.009, d1: e + (azar(k, 5) - 0.5) * 12 }); }
};
// LARGO: hasta media espalda; por atrás se separa de la camiseta y los costados quedan delante del hombro solo hasta la clavícula
LARGOS.largo = (H) => {
  const fem = H.look.fem, fin = (d) => { const g = abs(d); return g < 50 ? nace((90 + d) * RAD) : mix(-0.165, -0.43, sm(66, 166, g)) + (azar(g + (d > 0 ? 7 : 0)) - 0.5) * 0.02; };
  const p = manto(H, vuelta(COL), fin, (d, y) => { const g = abs(d), ray = 1 - 0.5 * (1 - sm(0, 15, g)) * sm(0.1, 0.13, y); return mix(0.005, 0.028, sm(44, 86, g) * sm(0.13, 0.04, y) + 0.4 * sm(0.09, 0.14, y)) * ray + oreja(H.look, g, y) + 0.003 * sin(y * 30 + d * 0.08) * sm(0, -0.1, y); }, { cae: 4, corre: (q, d, y) => { const t = sm(-0.08, -0.32, y); q.x -= 0.052 * t * sm(70, 150, abs(d)); q.z *= 1 - 0.1 * t; return q; } });
  let k = 40; for (const [d, d1, y0] of [[4, 55, 0.15], [-4, -55, 0.15]]) suelto(H, p, d, y0, fem ? -0.19 : -0.12, 0.019, ++k, { d1, n: 5, g: 0.012, gira: 0.95 });
  for (const d of [66, -66, 90, -90, 114, -114, 138, -138, 160, -160, 180]) { k++; const e = d + (azar(k) - 0.5) * 8, y = fin(e); suelto(H, p, e, 0.03 - azar(k, 3) * 0.1, y - 0.01 - azar(k, 2) * 0.035, 0.021, k, { n: 4, g: 0.008 }); }
};
// COLA: tirante hacia atrás, goma y cola con curva
LARGOS.cola = (H) => {
  const M = P(142, 0, 0.012); tirante(H, M, 0.011, 22, 5); const dir = V(-0.9, 0.35, 0), c = M.clone().addScaledVector(dir, 0.012); H.pon(goma(c, dir, 0.02, 0.0085), 'tie');
  let k = 60; const punta = (z, y, x, w, i) => H.pon(tubo([M.clone().addScaledVector(dir, 0.004), M.clone().add(V(-0.04, 0.012, z * 0.5)), M.clone().add(V(-0.066, -0.05, z)), M.clone().add(V(-0.056 + x, y * 0.62, z * 0.9)), M.clone().add(V(-0.03 + x, y, z * 0.35))], w, 5, 4, (t) => mix(0.5, 1, sm(0, 0.35, t)) * mix(1, 0.08, sm(0.5, 1, t)), ++k, 0.8));
  punta(0, -0.3, 0, 0.042, 0); punta(0.026, -0.255, -0.012, 0.028, 1); punta(-0.026, -0.24, -0.006, 0.028, 2); punta(0.004, -0.215, -0.034, 0.026, 3);
  if (H.look.fem) for (const s of [-1, 1]) H.pon(mechon([V(...H.hAt((90 + s * 34) * RAD, 0.104, 0.002)), V(...H.hAt((90 + s * 47) * RAD, 0.06, 0.007)), V(...H.hAt((90 + s * 54) * RAD, -0.01, 0.006)), V(...H.hAt((90 + s * 52) * RAD, -0.08, 0.004))], 0.011, 0.007, { n: 4, k: ++k, raiz: 0.3 }));
};
// MOÑO: tirante, goma y rodete de mechones enrollados
LARGOS.mono = (H) => {
  const M = P(130, 0, 0.01); tirante(H, M, 0.01, 22, 5); const N = V(-0.78, 0.62, 0).normalize(), c = M.clone().addScaledVector(N, 0.036), A = V(0, 0, 1), B = N.clone().cross(A); H.pon(goma(M.clone().addScaledVector(N, 0.006), N, 0.026, 0.008), 'tie');
  const G = [], F = 14, L = 7; for (let r = 0; r <= L; r++) { const f = r / L * PI; G.push([]); for (let i = 0; i <= F; i++) { const a = i / F * TAU + f * 0.9, su = i % 2 ? 1 : 0.86, R = 0.047 * mix(1, su, sin(f)) * (1 + 0.05 * sin(a * 2 + 1)); G[r].push(c.clone().addScaledVector(N, cos(f) * 0.04 * (r ? 1 : 0.8)).addScaledVector(A, cos(a) * sin(f) * R).addScaledVector(B, sin(a) * sin(f) * R)); } } H.pon(red(G, (r, i) => [abs(i % 2) * 0.45 + 0.1, 0.08 + r * 0.12], () => c));
  H.pon(mechon([0, 1, 2, 3, 4].map((j) => { const a = j * 1.05 + 0.6, h = 0.02 - j * 0.01, R = 0.045 * Math.sqrt(1 - (h / 0.043) ** 2); return c.clone().addScaledVector(N, h).addScaledVector(A, cos(a) * R).addScaledVector(B, sin(a) * R); }), 0.014, 0.012, { n: 6, k: 81, raiz: 0.1, punta: 0.1, afuera: (z) => z.clone().sub(c).normalize() }));
};
// RASTAS: tubitos que salen del cuero, se arquean y caen; adelante la cara queda libre
LARGOS.rastas = (H) => {
  manto(H, vuelta([0, 28, 47, 62, 76, 98, 125, 180]), (d) => nace((90 + d) * RAD), (d, y) => { const n = nace((90 + d) * RAD); return mix(0.002, 0.014, sm(n, n + 0.06, y)); }, { arr: 4, cae: 0, dentro: 0, corte: -1 });
  let k = 100; const una = (d, y0, y1, o, w, alto) => { k++; const e = d + (azar(k) - 0.5) * 7, l = y1 - azar(k, 2) * 0.05, q = (dd, y, s) => pt(H.hAt, dd, y, s); const a = q(d * 0.95, y0, 0.002); a.y += alto; H.pon(tubo([a, q(d, y0 - 0.035, o), q(e, mix(y0, l, 0.62), o + 0.002), q(e + (azar(k, 3) - 0.5) * 10, l, o - 0.012 + azar(k, 4) * 0.02)], w, 4, 3, (t) => mix(1, 0.6, sm(0.75, 1, t)) * (1 + 0.12 * sin(t * 26 + k)), k)); };
  for (const d of [53, 71, 92, 116, 140, 165]) for (const s of [-1, 1]) una(d * s, 0.125, d < 60 ? -0.06 : -0.13, 0.032, 0.0155, 0.014);
  for (const d of [105, 130, 154]) for (const s of [-1, 1]) una(d * s, 0.045, -0.15, 0.018, 0.0155, 0);
  una(180, 0.1, -0.16, 0.03, 0.0155, 0.008);
};
// TRENZAS PEGADAS: hileras de la frente a la nuca con el cuero visible entre ellas
LARGOS.trenzas = (H) => {
  let k = 130; for (const [s, t0] of [[0, 30], [0.3, 31], [0.57, 34], [0.8, 32], [0.95, 38]]) for (const z of s ? [-1, 1] : [1]) {
    k++; const n = s > 0.9 ? 6 : 8, G = [], M = [], ju = s * z; const c = (t) => { const th = mix(t0, 196 - s * 14, t), q = mix(ju, ju * 0.62, sm(0.45, 1, t)); return cuero(H.hAt, P(th, q, 0).sub(CEN).normalize(), 0.002); };
    for (let r = 0; r <= n; r++) { const t = r / n, m = c(t), T = c(min(1, t + 0.02)).sub(c(max(0, t - 0.02))).normalize(), N = m.clone().sub(CEN).normalize(), B = T.clone().cross(N).normalize(), f = r % 2 ? 1 : 0.62, w = 0.0125 * f * (r ? 1 : 0.4); M.push(m); G.push([m.clone().addScaledVector(B, -w), m.clone().addScaledVector(N, 0.013 * f * (r ? 1 : 0.4)), m.clone().addScaledVector(B, w)]); }
    H.pon(red(G, (r, i) => [0.2 + i * 0.25, (r % 2) * 0.5 + 0.2], (r) => M[r].clone().lerp(M[r + 1], 0.5).multiplyScalar(0.9)));
    const e = c(1), l = 0.075 + azar(k) * 0.035; H.pon(tubo([e.clone().add(V(0.006, 0.008, 0)), e.clone().add(V(-0.006, -0.02, 0)), e.clone().add(V(-0.008, -l * 0.6, 0)), e.clone().add(V(-0.004, -l, 0))], 0.0105, 4, 3, (t) => (Math.round(t * 4) % 2 ? 1 : 0.68) * (t > 0.95 ? 0.4 : 1), k));
  }
};
