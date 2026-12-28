// PELO, piezas base. Tres piezas: capa (lo que cubre el cráneo), mechón (cinta con lomo) y cortina (melena que cuelga).
// Todo va en la misma malla y textura del jugador: no hay dibujos extra. LÍMITE: 650 triángulos por peinado.
// Ejes de la cabeza: x = adelante, y = arriba, z = costado (oreja en z = ±0.108). Ojos en y = 0.022, cejas 0.05, frente 0.1, coronilla 0.165, mentón -0.156, nuca -0.07.
import * as THREE from '../../vendor/three.module.js';
export const TAU = Math.PI * 2, RAD = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
export const azar = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }; // 0..1, siempre igual para el mismo i
const E = [0.124, 0.13, 0.108], C = [-0.004, 0.035, 0];
// punto del cráneo: th = grados desde la frente hacia atrás por arriba (0 frente, 90 coronilla, 180 nuca) · s = -1..1 de oreja a oreja · off = altura sobre el cuero
export const P = (th, s, off = 0) => { const r = Math.sqrt(Math.max(0, 1 - s * s)), d = [Math.cos(th * RAD) * r, Math.sin(th * RAD) * r, s], n = V(d[0] / E[0], d[1] / E[1], d[2] / E[2]).normalize(); return V(C[0] + d[0] * E[0], C[1] + d[1] * E[1], d[2] * E[2]).addScaledVector(n, off); };
const fuera = (p) => V((p.x - C[0]) / E[0] ** 2, Math.max(0, p.y - C[1]) / E[1] ** 2, p.z / E[2] ** 2).normalize();
export const lin = (x, K) => { const n = K.length - 1; if (x <= K[0][0]) return K[0][1]; for (let i = 0; i < n; i++) if (x <= K[i + 1][0]) return mix(K[i][1], K[i + 1][1], sm(K[i][0], K[i + 1][0], x)); return K[n][1]; };
// nacimiento natural del pelo. a = ángulo de la figura (90° = frente, 270° = nuca). Entradas en la frente, patilla, arco sobre la oreja y nuca
export const NACE = [[0, 0.1], [22, 0.103], [40, 0.092], [54, 0.062], [66, 0.03], [76, 0.0], [84, 0.03], [98, 0.044], [110, 0.01], [124, -0.04], [150, -0.066], [180, -0.072]];
export const grados = (a) => { let d = Math.abs(a / RAD - 90) % 360; return d > 180 ? 360 - d : d; }, nace = (a, K = NACE) => lin(grados(a), K);
export function malla(T, U) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g; }
// une una rejilla de puntos fila×columna; cada triángulo mira hacia afuera de `centro(r, c)`
export function rejilla(G, uv, centro) { const T = [], U = []; for (let r = 0; r < G.length - 1; r++) for (let c = 0; c < G[0].length - 1; c++) { const q = [[r, c], [r + 1, c], [r, c + 1], [r + 1, c + 1]], m = V(0, 0, 0); q.forEach(([a, b]) => m.addScaledVector(G[a][b], 0.25)); const n = G[r + 1][c + 1].clone().sub(G[r][c]).cross(G[r][c + 1].clone().sub(G[r + 1][c])), ok = n.dot(m.sub(centro(r, c))) >= 0; for (const [i, j, k] of [[0, 1, 2], [2, 1, 3]]) for (const w of ok ? [i, j, k] : [i, k, j]) { const [a, b] = q[w]; T.push(...G[a][b].toArray()); U.push(...uv(a, b)); } } return malla(T, U); }
// CAPA: borde(a) = altura donde termina · vol(a, t) = grosor (t: 0 coronilla, 1 borde). 2*seg*filas triángulos
export function capa(hAt, borde, vol, seg = 22, filas = 5) {
  const top = 0.158, rep = [4, 6, 2].find((n) => seg % n === 0) || 2, G = []; for (let r = 0; r <= filas; r++) { const t = r / filas; G.push([]); for (let i = 0; i <= seg; i++) { const a = (i % seg) / seg * TAU, y0 = borde(a), y = top - (top - y0) * (r ? 1 - Math.cos((0.12 + 0.88 * t) * Math.PI / 2) : 0), p = V(...hAt(a, y, 0)); if (!r) p.lerp(V(-0.01, 0.165, 0), 1); G[r].push(p.addScaledVector(fuera(p), vol(a, t))); } }
  return rejilla(G, (r, i) => [Math.abs((i / seg * rep) % 2 - 1), 0.04 + r / filas * 0.9], () => V(-0.004, 0.02, 0));
}
// MECHÓN: cinta con lomo que sigue los puntos pts (de la raíz a la punta). w = medio ancho, g = grosor · n = tramos (4*n triángulos; con `ced` = cerrado por debajo, 6*n)
export function mechon(pts, w, g, { n = 4, ced = false, punta = 0.1, raiz = 0.7, k = 0, afuera = null, rec = false } = {}) {
  const cu = new THREE.CatmullRomCurve3(pts), G = [], M = [], u0 = azar(k, 9) * 0.6; for (let r = 0; r <= n; r++) { const t = r / n, c = cu.getPoint(t), T = cu.getTangent(t), N = (afuera ? afuera(c, t) : fuera(c)).clone(); N.addScaledVector(T, -N.dot(T)).normalize(); const B = T.clone().cross(N).normalize(), f = mix(raiz, 1, sm(0, 0.3, t)) * mix(1, punta, rec ? sm(0.85, 1, t) : sm(0.4, 1, t)), W = w * f, H = g * mix(raiz, 1, sm(0, 0.3, t)) * mix(1, 0.3, sm(0.5, 1, t));
    const L = c.clone().addScaledVector(B, -W), R = c.clone().addScaledVector(B, W), top = c.clone().addScaledVector(N, H); M.push(c.clone().addScaledVector(N, ced ? H * 0.25 : -0.05)); G.push(ced ? [L, top, R, c.clone().addScaledVector(N, -H * 0.5), L.clone()] : [L, top, R]); }
  return rejilla(G, (r, c) => [u0 + (c > 2 ? 4 - c : c) * 0.2, 0.05 + r / n * 0.88], (r) => M[r].clone().lerp(M[r + 1], 0.5));
}
// CORTINA: melena que cae por atrás y los costados. b = -B..B (grados desde la nuca) · punto(b, t) = V(...) de afuera · gr = grosor. Cerrada por dentro
export function cortina(B, punto, gr = 0.02, seg = 14, filas = 4) {
  const G = [], filasT = filas * 2 + 1; for (let r = 0; r <= filasT; r++) { const den = r > filas, t = den ? (filasT - r) / filas : r / filas; G.push([]); for (let i = 0; i <= seg; i++) { const b = mix(-B, B, i / seg), p = punto(b, t); if (den) { const h = V(-p.x, 0, -p.z).normalize(); p.addScaledVector(h, gr * (1 - Math.abs(b / B) ** 4) + 0.001); } G[r].push(p); } }
  const T = [], U = []; for (let r = 0; r < filasT; r++) for (let c = 0; c < seg; c++) for (const w of [[0, 1, 2], [2, 1, 3]]) for (const q of w) { const a = r + (q & 1), d = c + (q >> 1); T.push(...G[a][d].toArray()); U.push(Math.abs((d / seg * 3) % 2 - 1), clamp((a > filas ? filasT - a : a) / filas * 0.6 + 0.35, 0, 0.98)); }
  const p0 = V(T[0], T[1], T[2]), nn = V(T[3], T[4], T[5]).sub(p0).cross(V(T[6], T[7], T[8]).sub(p0)); if (nn.dot(V(p0.x, 0, p0.z)) < 0) for (let i = 0; i < T.length; i += 9) for (let j = 0; j < 3; j++) { [T[i + 3 + j], T[i + 6 + j]] = [T[i + 6 + j], T[i + 3 + j]]; if (j < 2) { const x = i / 3 * 2 + 2 + j; [U[x], U[x + 2]] = [U[x + 2], U[x]]; } } return malla(T, U);
}
