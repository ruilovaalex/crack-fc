// PEINADOS CORTOS. Cada uno recibe H = { hAt, look, pon(geometría, región = 'hair', x, y, z, rz, ry, rx) }.
import { capa, mechon, rejilla, P, V, nace, azar, sm, mix, grados, RAD, TAU } from './pelo-base.js';
export const CORTOS = {};
// degradado: arriba pelo con cuerpo y a los lados rapado al ras. alto = grosor arriba, al = grosor en el borde
const arriba = (a, t, alto, al = 0.003) => mix(alto, al, sm(0.35, 1, t)), fino = (a) => Math.max(nace(a), mix(0.092, 0.03, sm(120, 180, grados(a)))); // fino: el casquete termina alto y abajo queda el degradado pintado
// CORTO: texturizado hacia adelante, con flequillo corto y desordenado
CORTOS.corto = CORTOS.fade = ({ hAt, pon }) => {
  pon(capa(hAt, nace, (a, t) => arriba(a, t, 0.018, 0.005), 20, 6)); let k = 0;
  for (const [th, n, an] of [[126, 5, 0.72], [100, 5, 0.76], [74, 6, 0.78], [62, 5, 0.56]]) for (let i = 0; i < n; i++) { const s = ((i + 0.5) / n * 2 - 1) * an + (azar(++k) - 0.5) * 0.1, d = th === 62 ? 31 : 36 + azar(k, 2) * 10, z = (azar(k, 3) - 0.5) * 0.2; pon(mechon([P(th, s, 0.014), P(th - d * 0.5, s + z * 0.5, th === 62 ? 0.023 : 0.028), P(th - d, s + z, th === 62 ? 0.001 : 0.009)], 0.021, 0.012, { n: 3, k })); }
};
// RAYA: raya marcada a un costado; de ahí el pelo cruza hacia el otro lado y adelante levanta un poco
CORTOS.raya = ({ hAt, pon }) => {
  pon(capa(hAt, nace, (a, t) => arriba(a, t, Math.cos(a) > 0.45 ? 0.008 : 0.016, 0.004), 20, 5)); let k = 20;
  for (let i = 0; i < 9; i++) { const th = 38 + i * 13, up = mix(0.04, 0.027, sm(40, 80, th)), r = (azar(++k) - 0.5) * 3; pon(mechon([P(th + 4, 0.47, 0.004), P(th + 6 + r, 0.2, up), P(th + 13 + r, -0.3, up * 0.9), P(th + 24 + r, -0.72, 0.016), P(th + 34, -0.93, 0.002)], 0.031, 0.013, { n: 6, k, punta: 0.35 })); }
  for (let i = 0; i < 6; i++) { const th = 44 + i * 19; pon(mechon([P(th, 0.5, 0.004), P(th + 10, 0.76, 0.015), P(th + 22, 0.95, 0.002)], 0.024, 0.009, { n: 3, k: ++k, punta: 0.3 })); }
};
// VOLUMEN: copete peinado hacia arriba y atrás, con los lados en degradado
CORTOS.puntas = ({ hAt, pon }) => {
  pon(capa(hAt, fino, (a, t) => arriba(a, t, 0.024, 0.0015), 20, 4)); let k = 40;
  for (let i = 0; i < 7; i++) { const s = (i / 6 * 2 - 1) * 0.66, h = 1 - 0.45 * s * s, r = (azar(++k) - 0.5) * 0.14; pon(mechon([P(30, s, 0), P(36, s * 0.98, 0.042 * h), P(56, s * 0.9 + r, 0.07 * h), P(86, s * 0.85 + r, 0.044 * h), P(112, s * 0.8, 0.016)], 0.024, 0.018, { n: 5, k, punta: 0.35, raiz: 0.85, ced: true })); }
  for (const [th, n] of [[78, 6], [108, 5]]) for (let i = 0; i < n; i++) { const s = ((i + 0.5) / n * 2 - 1) * 0.74, h = 1 - 0.4 * s * s; pon(mechon([P(th, s, 0.02), P(th + 18, s, 0.05 * h * (th > 90 ? 0.7 : 1)), P(th + 44, s * 0.9, 0.012)], 0.025, 0.014, { n: 3, k: ++k })); }
};
// FLEQUILLO: cae desde la coronilla; adelante hasta las cejas y a los lados tapa la punta de la oreja
CORTOS.flequillo = ({ hAt, pon }) => {
  pon(capa(hAt, nace, (a, t) => mix(0.024, 0.014, sm(0.5, 1, t)), 20, 5)); let k = 60;
  for (let i = 0; i < 19; i++) { const a = (i + 0.5) / 19 * 360, g = grados(a * RAD), q = azar(++k), y = g < 60 ? 0.056 + 0.012 * q : g < 120 ? mix(0.03, 0.004, sm(60, 95, g)) - 0.012 * q : -0.052 - 0.022 * q, j = (a + (azar(k, 4) - 0.5) * 9 + (g < 60 ? 11 : 0)) * RAD, m = g < 60 ? 0.005 : 0; pon(mechon([V(-0.012 + 0.02 * Math.sin(j), 0.186, 0.02 * Math.cos(j)), V(...hAt(a * RAD, 0.128, 0.026 + m)), V(...hAt((a + j / RAD) / 2 * RAD, mix(0.1, y, 0.35), 0.021 + m)), V(...hAt(j, y, 0.007))], 0.029, 0.013, { n: 5, k, punta: 0.22 })); }
};
// CRESTA: franja en el centro que crece hacia la frente, lados rapados (hojas cerradas: se ven bien por los dos lados)
CORTOS.cresta = ({ pon }) => {
  let k = 80; for (let i = 0; i < 14; i++) { const th = 33 + i * 10, z = i % 2 ? 1 : -1, h = mix(0.055, 0.08, sm(30, 62, th)) * mix(1, 0.4, sm(90, 165, th)) * (0.88 + 0.24 * azar(++k)); pon(mechon([P(th, -z * 0.05, -0.008), P(th + 3, -z * 0.04, h * 0.55), P(th + 13, z * 0.02, h)], 0.027, 0.034, { n: 3, k, punta: 0.25, raiz: 0.95, ced: true, afuera: () => V(0, 0, z) })); }
};
// AFRO: bola pareja de rizos que se mete justo en el nacimiento
CORTOS.rizos = ({ hAt, pon }) => {
  const seg = 24, filas = 8, G = []; for (let r = 0; r <= filas; r++) { G.push([]); for (let i = 0; i <= seg; i++) { const a = (i % seg) / seg * TAU, g = grados(a), el = mix(90, mix(mix(24, -8, sm(30, 85, g)), -40, sm(95, 150, g)), r / (filas - 1)) * RAD, q = r && r < filas ? 1 + 0.07 * (azar(i % seg, r) - 0.5) : 1;
    G[r].push(r === filas ? V(...hAt(a, mix(mix(0.098, 0.04, sm(38, 72, g)), -0.055, sm(105, 150, g)), 0.002)) : V(-0.022 + Math.cos(el) * Math.sin(a) * 0.158 * q, 0.082 + Math.sin(el) * 0.146 * q, Math.cos(el) * Math.cos(a) * 0.16 * q)); } }
  pon(rejilla(G, (r, i) => [Math.abs(i / seg * 4 % 2 - 1), 0.03 + r / filas * 0.94], () => V(-0.01, 0.06, 0)));
};
