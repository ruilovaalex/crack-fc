// EL TIRO COMO EN LA VIDA REAL, por fases. Es solo dibujo: el balón sale en el mismo instante de siempre.
//  1 cargaTiro: mientras mantienes el botón retrocede dos pasos, se perfila y va juntando fuerza (brazos abiertos, tronco girado)
//  2 tiroPose:  último paso largo → planta el pie junto al balón → latigazo → la pierna sigue de largo → cae sobre ella y se acomoda
import { pose, blend, kf, sm, clamp, mix, otro, lado, HIT, MUS, PIE, YC } from './poses.js';
const { sin, cos, max, min, PI } = Math, ESC = 1.1; // las figuras miden 1,1 veces la pose
export const FIN = 1.25; // cuándo ya está otra vez parado
const paso = (q, a, b, h = 0.1) => { const k = sm(a, b, q); return [k, h * sin(PI * clamp((q - a) / (b - a), 0, 1))]; }; // un paso: cuánto avanzó y cuánto levanta el pie

// c: carga 0..1 · T: reloj (para que respire) · L: pierna con la que va a patear · k: tamaño de la carrera (1 = quieto, menos si viene corriendo)
export function cargaTiro(c, T, L, k = 1) {
  const O = otro(L), s = lado(L), r = pose({}), a = sm(0, 0.38, c), j = sm(0.3, 1, c), [p1, h1] = paso(c, 0.02, 0.2), [p2, h2] = paso(c, 0.15, 0.38), v = sin(T * 7) * 0.012 * j;
  r['fx' + O] = -s * mix(0.13, 0.27, p1 * k); r['fz' + O] = mix(-0.03, -0.24, p1) * k; r['fy' + O] = 0.09 + h1 + 0.05 * j; r['fp' + O] = 0.3 * j + 1.5 * h1; // el de apoyo queda adelante, en punta
  r['fx' + L] = s * mix(0.13, 0.05, p2 * k); r['fz' + L] = mix(0.02, -0.66, p2) * k; r['fy' + L] = 0.09 + h2; r['fp' + L] = 1.5 * h2;
  r.z = (-0.42 * a + 0.05 * j) * k; r.x = -s * 0.1 * a * k; r.y = 0.95 - 0.05 * a - 0.045 * j + v; r.pi = 0.06 + 0.2 * a + 0.08 * j; r.ya = s * (0.22 * a + 0.2 * j); r.ro = -s * 0.05 * a;
  r.cp = 0.1 + 0.1 * a; r.cy = s * (0.1 * a + 0.22 * j); r.hp = 0.12 * a; r.hy = -(r.ya + r.cy) * 0.9; // la vista siempre en el balón
  r['sw' + O] = mix(0.1, 0.45, a) - 0.25 * j; r['ab' + O] = 0.2 + 0.45 * a + 0.45 * j + v * 2; r['el' + O] = 0.5; r['sw' + L] = mix(0.1, -0.3, a) - 0.3 * j; r['ab' + L] = 0.2 + 0.25 * a + 0.1 * j; r['el' + L] = 0.7;
  return r;
}
// t: 0 → HIT (toca el balón) → FIN · b: balón visto desde el jugador · pw: fuerza · c0: con cuánta carga venía · q: 1 si viene corriendo
export function tiroPose(t, b, L, pw0, c0, q, T, alza = 0) {
  const O = otro(L), s = lado(L), H = HIT, pw = 0.5 + 0.5 * pw0, r = pose({}), bz = clamp(b.z, 0.35, 1.15), bx = clamp(b.x, -0.22, 0.22), z1 = bz - 0.3, zf = z1 + 0.13 + 0.1 * pw;
  // la cadera avanza hasta pasar el pie de apoyo y al final vuelve a su sitio
  const zi = -0.3 * c0 * (1 - 0.6 * q); r.z = kf(t, [[0, zi], [0.13, z1 - 0.13], [H, z1], [0.4, zf], [0.62, zf + 0.06], [0.85, zf], [1.2, 0]]); r.x = kf(t, [[0, -s * 0.08 * c0], [0.13, -s * 0.13], [H, -s * 0.12], [0.42, -s * 0.05], [0.65, 0]]);
  // pierna que patea: atrás con el talón arriba, baja el muslo primero y la rodilla se estira justo en el balón
  const dz = clamp((bz - z1) / ESC - 0.1, 0.1, 0.7), dy = YC - 0.05 - 0.16, D = clamp(Math.hypot(dy, dz), 0.6, MUS + PIE - 0.012), kc = PI - Math.acos(clamp((MUS * MUS + PIE * PIE - D * D) / (2 * MUS * PIE), -1, 1)), hc = Math.atan2(dz, dy) + Math.acos(clamp((MUS * MUS + D * D - PIE * PIE) / (2 * MUS * D), -1, 1));
  const bk = 0.22 + 0.3 * pw, up = 0.75 + 0.75 * pw;
  const hip = kf(t, [[0, -0.15], [0.125, -bk], [0.19, mix(-bk, hc, 0.66)], [H, hc], [0.33, mix(hc, up, 0.75)], [0.41, up], [0.54, up * 0.62], [0.68, 0.3]]), kn = max(0.05, kf(t, [[0, 0.5], [0.125, 1.15 + 0.6 * pw], [0.185, 1.2 + 0.5 * pw], [H, kc], [0.3, 0.1], [0.41, 0.2], [0.54, 0.55], [0.68, 0.45]]));
  const cae = sm(0.52, 0.66, t), xL = s * 0.04, zL = zf + 0.3; // dónde cae la pierna que pateó
  const fyA = 0.93 - cos(hip) * MUS - cos(hip - kn) * PIE, fzA = sin(hip) * MUS + sin(hip - kn) * PIE, bX = (bx - r.x) / ESC;
  const [e1, g1] = paso(t, 0.92, 1.1, 0.07), [e0, g0] = paso(t, 0.7, 0.86, 0.08), [e2, g2] = paso(t, 1.04, 1.2, 0.06);
  r['fx' + L] = mix(kf(t, [[0, s * 0.1], [0.125, s * 0.2], [H, bX], [0.41, bX - s * 0.2 * pw], [0.6, 0]]), mix(xL, s * 0.13, e1), cae); r['fy' + L] = mix(fyA, 0.09 + g1, cae); r['fz' + L] = mix(fzA, mix(zL, 0.02, e1), cae); r['lo' + L] = 1 - cae;
  r['fp' + L] = mix((kn - hip) + kf(t, [[0, 0.3], [0.125, 0.75], [H, 0.7], [0.41, 0.55], [0.6, 0]]), 0, cae); // empeine estirado
  // pie de apoyo: paso largo, talón primero, al lado del balón; tras el golpe sube a la punta y da un saltito si fue fuerte
  const [e, g] = paso(t, 0.02, 0.135, 0.13), xO = clamp(bx - s * 0.27, -0.36, 0.36), zO = bz - 0.06, hop = sm(0.35, 0.68, pw0) * sin(PI * clamp((t - 0.34) / 0.3, 0, 1));
  r['fx' + O] = mix(mix(-s * 0.22, xO, e), -s * 0.13, e0); r['fz' + O] = mix(mix(mix(mix(0.02, -0.24, min(1, c0 * 3) * (1 - 0.6 * q)), zO, e), zL - 0.1, e0), -0.03, e2); r['fy' + O] = 0.09 + g + 0.07 * sm(0.28, 0.42, t) * (1 - sm(0.8, 0.88, t)) + 0.09 * hop + g0 + g2; r['fp' + O] = -0.35 * sin(PI * clamp((t - 0.05) / 0.12, 0, 1)) + (0.55 + 0.25 * pw) * sm(0.27, 0.42, t) * (1 - sm(0.72, 0.86, t));
  r.y = kf(t, [[0, 0.9], [0.13, 0.845], [H, 0.875], [0.4, 0.935], [0.55, 0.9], [0.68, 0.84], [0.88, 0.92], [1.2, 0.955]]) + 0.055 * hop;
  // tronco: arqueado hacia atrás, se cierra sobre el balón y termina girado; los brazos hacen contrapeso
  r.pi = kf(t, [[0, 0.22], [0.13, 0.1], [H, 0.04], [0.4, -0.1 * pw], [0.66, 0.24], [0.9, 0.12], [1.2, 0.03]]) - 0.17 * alza * sm(0.08, 0.2, t) * (1 - sm(0.42, 0.62, t)); r.ya = s * kf(t, [[0, 0.35 * c0], [0.13, 0.62 * pw], [H, -0.06], [0.4, -0.62 * pw], [0.66, -0.3], [0.95, 0]]); r.ro = s * kf(t, [[0, 0], [0.13, 0.2 * pw], [H, 0.27 * pw], [0.42, 0.14], [0.66, 0]]);
  r.cp = kf(t, [[0, 0.16], [0.13, -0.2 * pw], [H, 0.24], [0.38, 0.5 * pw], [0.64, 0.3], [0.95, 0.08]]); r.cy = s * kf(t, [[0, 0.3 * c0], [0.13, 0.1], [H, 0.16], [0.4, 0.72 * pw], [0.66, 0.35], [0.95, 0]]); r.cr = -r.ro * 0.5; r.hp = kf(t, [[0, 0.12], [0.13, 0.38], [H, 0.3], [0.42, -0.1], [0.66, -0.25], [1, 0]]); r.hy = -(r.ya + r.cy) * 0.85;
  r['sw' + O] = kf(t, [[0, 0.2], [0.13, -0.7 * pw], [H, 0.25], [0.4, 1.15 * pw], [0.66, 0.4], [1, 0.08]]); r['ab' + O] = kf(t, [[0, 0.8], [0.13, 1.35 * pw], [H, 1.05 * pw], [0.4, 0.45], [0.66, 0.6], [1, 0.17]]); r['el' + O] = kf(t, [[0, 0.5], [0.13, 0.3], [0.4, 0.5], [1, 0.35]]);
  r['sw' + L] = kf(t, [[0, -0.2], [0.13, 0.6 * pw], [H, 0], [0.4, -1.05 * pw], [0.66, -0.3], [1, 0.08]]); r['ab' + L] = kf(t, [[0, 0.35], [0.13, 0.4], [0.4, 0.75 * pw], [0.66, 0.6], [1, 0.17]]); r['el' + L] = kf(t, [[0, 0.7], [0.4, 0.45], [1, 0.35]]);
  return c0 > 0 && t < 0.12 ? blend(cargaTiro(c0, T, L, 1 - 0.6 * q), r, sm(0.02, 0.12, t)) : r;
}

// EL PASE. Raso: con el interior del pie, la pierna va y viene como un péndulo. Largo: es un tiro más suave con el cuerpo echado atrás (tiroPose con alza).
export const FINP = 0.98;
export const cargaPase = (c, L) => { // un pasito atrás con la pierna que va a pasar, y levanta la vista para buscar al compañero
  const O = otro(L), s = lado(L), r = pose({}), a = sm(0, 1, c), [p, h] = paso(c, 0.05, 0.95, 0.09);
  r['fx' + O] = -s * 0.15; r['fz' + O] = mix(-0.03, 0.02, a); r['fx' + L] = s * mix(0.13, 0.19, p); r['fz' + L] = mix(0.02, -0.42, p); r['fy' + L] = 0.09 + h + 0.03 * a; r['fp' + L] = 0.35 * a; r['fw' + L] = s * 0.45 * a;
  r.z = -0.13 * a; r.x = -s * 0.05 * a; r.y = 0.95 - 0.05 * a; r.pi = 0.06 + 0.1 * a; r.ya = s * 0.26 * a; r.cp = 0.1 + 0.03 * a; r.cy = s * 0.08 * a; r.hp = -0.06 * a; r.hy = -(r.ya + r.cy) * 0.9;
  r['sw' + O] = mix(0.1, -0.2, a); r['ab' + O] = 0.2 + 0.4 * a; r['el' + O] = 0.45; r['sw' + L] = mix(0.1, 0.25, a); r['ab' + L] = 0.2 + 0.18 * a; r['el' + L] = 0.6;
  return r;
};
export function pasePose(t, b, L, pw0, c0, q) {
  const O = otro(L), s = lado(L), H = HIT, pw = 0.5 + 0.5 * pw0, r = pose({}), bz = clamp(b.z, 0.35, 1.1), bx = clamp(b.x, -0.22, 0.22), z1 = bz - 0.36, zf = z1 + 0.1 + 0.06 * pw;
  r.z = kf(t, [[0, -0.13 * c0], [0.13, z1 - 0.1], [H, z1], [0.4, zf], [0.6, zf + 0.03], [0.9, 0.02], [0.98, 0]]); r.x = kf(t, [[0, -s * 0.05 * c0], [0.13, -s * 0.12], [H, -s * 0.11], [0.42, -s * 0.05], [0.62, 0]]);
  const dz = clamp((bz - z1) / ESC - 0.13, 0.08, 0.6), dy = YC - 0.06 - 0.13, D = clamp(Math.hypot(dy, dz), 0.6, MUS + PIE - 0.012), kc = PI - Math.acos(clamp((MUS * MUS + PIE * PIE - D * D) / (2 * MUS * PIE), -1, 1)), hc = Math.atan2(dz, dy) + Math.acos(clamp((MUS * MUS + D * D - PIE * PIE) / (2 * MUS * D), -1, 1));
  const bk = 0.24 + 0.14 * pw, up = max(hc + 0.12, 0.56 + 0.24 * pw);
  const hip = kf(t, [[0, -0.1], [0.12, -bk], [0.19, mix(-bk, hc, 0.62)], [H, hc], [0.33, mix(hc, up, 0.75)], [0.4, up], [0.52, up * 0.7], [0.64, 0.28]]), kn = max(0.05, kf(t, [[0, 0.4], [0.12, 0.7 + 0.2 * pw], [0.185, 0.72 + 0.15 * pw], [H, kc], [0.32, 0.12], [0.4, 0.18], [0.52, 0.45], [0.64, 0.42]]));
  const cae = sm(0.48, 0.62, t), zL = zf + 0.26, bX = (bx - r.x) / ESC, [e1, g1] = paso(t, 0.8, 0.95, 0.05), [e0, g0] = paso(t, 0.63, 0.8, 0.07);
  r['fx' + L] = mix(kf(t, [[0, s * 0.14], [0.12, s * 0.2], [H, bX], [0.4, bX - s * 0.05], [0.58, s * 0.05]]), mix(s * 0.06, s * 0.13, e1), cae); r['fy' + L] = mix(0.93 - cos(hip) * MUS - cos(hip - kn) * PIE, 0.09 + g1, cae); r['fz' + L] = mix(sin(hip) * MUS + sin(hip - kn) * PIE, mix(zL, 0.02, e1), cae); r['lo' + L] = 1 - cae;
  r['fp' + L] = mix((kn - hip) + kf(t, [[0, 0.25], [0.12, 0.2], [H, -0.1], [0.4, -0.12], [0.58, 0]]), 0, cae); r['fw' + L] = s * kf(t, [[0, 0.45 * c0], [0.13, 1], [0.19, 1.3], [0.36, 1.25], [0.58, 0.1], [0.66, 0]]); // tobillo firme, el interior del pie mira al compañero
  const [e, g] = paso(t, 0.02, 0.135, 0.09), xO = clamp(bx - s * 0.27, -0.36, 0.36), zO = bz - 0.08;
  r['fx' + O] = mix(mix(-s * 0.15, xO, e), -s * 0.13, e0); r['fz' + O] = mix(mix(0.02, zO, e), -0.03, e0); r['fy' + O] = 0.09 + g + 0.035 * sm(0.3, 0.44, t) * (1 - sm(0.62, 0.7, t)) + g0; r['fp' + O] = -0.25 * sin(PI * clamp((t - 0.05) / 0.12, 0, 1)) + 0.35 * sm(0.3, 0.44, t) * (1 - sm(0.64, 0.78, t));
  r.y = kf(t, [[0, 0.92], [0.13, 0.86], [H, 0.88], [0.4, 0.925], [0.6, 0.89], [0.8, 0.935], [0.98, 0.955]]);
  r.pi = kf(t, [[0, 0.14], [0.13, 0.12], [H, 0.1], [0.4, 0.05], [0.6, 0.15], [0.95, 0.03]]); r.ya = s * kf(t, [[0, 0.26 * c0], [0.13, 0.42], [H, 0.12], [0.4, -0.2 * pw], [0.62, -0.1], [0.9, 0]]); r.ro = s * kf(t, [[0, 0], [0.13, 0.1], [H, 0.13], [0.42, 0.06], [0.62, 0]]);
  r.cp = kf(t, [[0, 0.13], [0.13, 0.12], [H, 0.2], [0.4, 0.16], [0.62, 0.14], [0.95, 0.06]]); r.cy = s * kf(t, [[0, 0.08 * c0], [0.13, -0.05], [H, 0.05], [0.4, 0.28 * pw], [0.66, 0.1], [0.95, 0]]); r.cr = -r.ro * 0.5; r.hp = kf(t, [[0, 0], [0.12, 0.34], [H, 0.3], [0.4, -0.12], [0.62, -0.2], [0.95, 0]]); r.hy = -(r.ya + r.cy) * 0.85;
  r['sw' + O] = kf(t, [[0, -0.1], [0.13, -0.5 * pw], [H, 0.15], [0.4, 0.75 * pw], [0.62, 0.3], [0.95, 0.08]]); r['ab' + O] = kf(t, [[0, 0.5], [0.13, 0.95 * pw], [H, 0.8 * pw], [0.4, 0.4], [0.66, 0.35], [0.95, 0.17]]); r['el' + O] = 0.45;
  r['sw' + L] = kf(t, [[0, 0.2], [0.13, 0.45 * pw], [H, 0], [0.4, -0.6 * pw], [0.62, -0.2], [0.95, 0.08]]); r['ab' + L] = kf(t, [[0, 0.35], [0.4, 0.5 * pw], [0.66, 0.35], [0.95, 0.17]]); r['el' + L] = 0.55;
  return c0 > 0 && t < 0.12 ? blend(cargaPase(c0, L), r, sm(0.02, 0.12, t)) : r;
}
// MÁS FUERZA: agranda el gesto (carga, giro del tronco, brazos y recorrido de la pierna) sin mover el pie en el instante en que toca el balón. a: cuánto · t: tiempo de la patada (-1 = cargando)
const QUIETO = pose({}), TRONCO = ['pi', 'ya', 'ro', 'cp', 'cy', 'cr', 'hp', 'hy', 'swI', 'swD', 'abI', 'abD', 'z'];
export function marca(o, L, a, t = -1) {
  const r = { ...o }, u = t < 0 ? 1 : 1 - Math.exp(-(((t - HIT) / 0.055) ** 2)); for (const k of TRONCO) r[k] = QUIETO[k] + (o[k] - QUIETO[k]) * (1 + a * (k[0] === 'h' || k === 'z' ? 0.5 : 1) * (0.5 + 0.5 * u));
  r['fz' + L] = o['fz' + L] * (1 + a * 0.9 * u); r['fy' + L] = 0.09 + (o['fy' + L] - 0.09) * (1 + a * 0.9 * u); r.y = QUIETO.y + (o.y - QUIETO.y) * (1 + a * 0.7 * u); return r;
}
