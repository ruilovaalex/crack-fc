// POSES CALCULADAS (no hay animaciones grabadas). Una pose es una lista de números que se puede mezclar con otra.
// pelvis: x y z, inclinación (pi) giro (ya) ladeo (ro) · c*: pecho · h*: cabeza · brazos: sw adelante, ab hacia afuera, el codo
// pies: fx fy fz (tobillo) y fp (punta) · loc: 0 = pies apoyados en el mundo, 1 = pies atados al cuerpo (tumbado, volando)
const { sin, cos, PI, min, max } = Math;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k;
export const sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const STAND = { x: 0, y: 0.955, z: 0, pi: 0.03, ya: 0, ro: 0, cp: 0.03, cy: 0, cr: 0, hp: 0, hy: 0, swI: 0.08, abI: 0.17, elI: 0.35, swD: 0.08, abD: 0.17, elD: 0.35,
  fxI: 0.13, fyI: 0.09, fzI: 0.03, fpI: 0, fxD: -0.13, fyD: 0.09, fzD: -0.03, fpD: 0, loc: 0, loI: 0, loD: 0, fwI: 0, fwD: 0 };
export const KEYS = Object.keys(STAND);
export const pose = (o) => ({ ...STAND, ...o });
export const blend = (a, b, k) => { const r = {}; for (const q of KEYS) r[q] = a[q] + (b[q] - a[q]) * k; return r; };
const both = (o) => { const r = {}; for (const [k, v] of Object.entries(o)) if (/^(sw|ab|el|fy|fz|fp)$/.test(k)) { r[k + 'I'] = v; r[k + 'D'] = v; } else r[k] = v; return pose(r); };

export function locomotion(ph, vf, vs, T, face = 0, esc = 1) { // correr / caminar: vf hacia adelante, vs hacia el costado
  const v = Math.hypot(vf, vs), k = sm(0.15, 1.2, v), idle = pose({ y: 0.955 + sin(T * 1.9) * 0.004, cp: 0.04 + sin(T * 1.9) * 0.015, hy: face });
  if (k <= 0) return idle;
  const ux = vs / v, uz = vf / v, lat = Math.abs(ux), z = esc * paso(lat), a = min(0.42, 0.2 + 0.1 * v) * z, S = stride(v) * z, duty = 2 * a / S, run = sm(2.2, 5, v), r = pose({});
  for (const [L, s, o] of [['I', 1, 0], ['D', -1, 0.5]]) {
    const p = (ph + o) % 1; let d, y, tilt;
    if (p < duty) { const q = p / duty, off = sm(0.55, 1, q); d = mix(0.8 * a, -1.2 * a, q); y = 0.09 + 0.1 * off; tilt = mix(-0.18 * (1 - sm(0, 0.25, q)), 0.75, off); }
    else { const q = (p - duty) / (1 - duty), e = q * q * (3 - 2 * q); d = mix(-1.2 * a, 0.8 * a, e) + 0.05 * run * uz * sin(PI * q) * q; y = 0.09 + 0.1 * (1 - q) * (1 - q) + sin(PI * Math.pow(q, 0.8)) * mix(0.09, 0.2 + 0.035 * v, run); tilt = mix(0.75 + 0.5 * run * sin(PI * q), -0.18, sm(0.2, 0.95, q)); }
    r['fx' + L] = s * (mix(0.11, 0.08, run) + 0.1 * lat) + d * ux; r['fz' + L] = d * uz; r['fy' + L] = y; r['fp' + L] = tilt * (uz >= -0.2 ? 1 : 0.4);
    const w = cos(2 * PI * (p - duty * 0.5)) ; // el brazo va contrario a su pierna
    r['sw' + L] = mix(0.05, 0.12, run) - w * -mix(0.35, 0.85, run) * (uz < 0 ? -0.5 : 1) * -1; r['ab' + L] = mix(0.14, 0.2, run); r['el' + L] = mix(0.4, 1.45, run) - w * 0.2 * run;
  }
  const c2 = cos(4 * PI * (ph - duty * 0.5)), tw = sin(2 * PI * ph + 1.2);
  r.y = mix(0.955, 0.915, run) + mix(0.02, -0.03, run) * c2 - 0.03 * lat; r.x = 0.018 * cos(2 * PI * (ph - duty * 0.5)) * (1 - 0.5 * run); /* caminando sube sobre la pierna estirada; corriendo amortigua */ r.pi = 0.04 + 0.018 * vf; r.cp = 0.05 + 0.012 * max(0, vf); r.hp = -0.02 * vf; r.ya = 0.13 * tw * run; r.cy = -0.3 * tw * mix(0.4, 1, run); r.hy = 0.15 * tw * run + face;
  return blend(idle, r, k);
}
export const paso = (lat) => 1 - 0.45 * lat; // de costado: pasos cortos, sin cruzar las piernas
export const stride = (v) => 0.75 + 0.38 * v; // metros por ciclo completo (dos pasos)

export const WALL = both({ sw: 0.55, ab: -0.12, el: 0.55, cp: 0.1 }), READY = both({ y: 0.8, pi: 0.25, cp: 0.25, hp: -0.4, sw: 0.45, ab: 0.45, el: 1.0, fxI: 0.24, fxD: -0.24 });
export const JUMP = both({ y: 0.96, sw: 1.2, ab: 0.45, el: 0.9, fy: 0.24, fp: 0.6, cp: -0.05, loc: 1 }), CROUCH = both({ y: 0.68, pi: 0.45, cp: 0.35, hp: -0.6, sw: -0.5, ab: 0.25, el: 0.6 });
export const SLIDE = pose({ y: 0.24, pi: -0.95, cp: 0.35, hp: 0.45, swI: -0.5, abI: 0.9, elI: 0.4, swD: -0.7, abD: 0.6, elD: 0.6, fzD: 0.86, fyD: 0.13, fxD: -0.06, fpD: -0.5, fzI: 0.42, fyI: 0.12, fxI: 0.2, fpI: 0.6 });
export const dive = (side, k, hi) => { const u = side > 0 ? 'I' : 'D', d = side > 0 ? 'D' : 'I', r = pose({ y: mix(0.82, 0.95, k), ro: -side * 1.35 * k, loc: k, hp: -0.2 }); // brazos estirados hacia el balón
  for (const L of [u, d]) { r['ab' + L] = mix(0.5, 2.75, k); r['sw' + L] = mix(0.5, 0.1, k); r['el' + L] = 0.15; } r['fz' + d] = 0.2 * k; r['fy' + d] = 0.09 + 0.3 * k; r['fp' + u] = 0.6 * k; r['fp' + d] = 0.5 * k; return r; };

const LIE = both({ y: 0.12, z: -0.42, pi: -PI / 2, cp: 0.1, hp: 0.2, sw: 0.2, ab: 0.6, el: 0.4, fz: 0.02, loc: 1 }), LIEP = both({ y: 0.13, pi: PI / 2, cp: -0.1, hp: -0.4, sw: 1.7, ab: 0.5, el: 1.7, fp: 0.9, loc: 1 });
const SIT = both({ y: 0.15, z: -0.42, pi: -0.35, cp: 0.55, hp: 0.1, sw: -0.55, ab: 0.35, el: 0.25, fz: 0.08, fxI: 0.17, fxD: -0.17 }), SQUAT = both({ y: 0.46, z: -0.1, pi: 0.75, cp: 0.5, hp: -0.6, sw: 0.7, ab: 0.3, el: 0.6, fzI: 0.08, fzD: -0.06, fxI: 0.17, fxD: -0.17 });
const KNEEL = both({ y: 0.5, pi: 1.15, cp: 0.1, hp: -0.7, sw: 1.35, ab: 0.2, el: 0.15, fzI: -0.1, fzD: -0.5, fyD: 0.16, fpD: 0.9 });
export function getup(u, prone) { // u: 0 tumbado → 1 de pie
  const K = prone ? [LIEP, KNEEL, SQUAT, STAND] : [LIE, SIT, SQUAT, STAND], t = [0.12, 0.45, 0.72, 1]; if (u <= t[0]) return K[0];
  for (let i = 0; i < 3; i++) if (u <= t[i + 1]) return blend(K[i], K[i + 1], sm(t[i], t[i + 1], u)); return K[3];
}
// curva suave que pasa por puntos clave: kf(t, [[t0, v0], [t1, v1], ...])
export function kf(t, K) { const n = K.length - 1; if (t <= K[0][0]) return K[0][1]; if (t >= K[n][0]) return K[n][1]; let i = 0; while (t > K[i + 1][0]) i++; const m = (j) => (j <= 0 || j >= n ? 0 : (K[j + 1][1] - K[j - 1][1]) / (K[j + 1][0] - K[j - 1][0])), h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, a = u * u, b = a * u; return (2 * b - 3 * a + 1) * K[i][1] + (b - 2 * a + u) * h * m(i) + (3 * a - 2 * b) * K[i + 1][1] + (b - a) * h * m(i + 1); }
export const otro = (L) => (L === 'I' ? 'D' : 'I'), lado = (L) => (L === 'I' ? 1 : -1), HIT = 0.24, MUS = 0.43, PIE = 0.41, YC = 0.88;
// a qué distancia por delante debe quedar el balón para pegarle con la pierna casi estirada, según su altura
export const alcance = (h) => { const L = 0.75 + 0.05 * min(1, h / 0.5), dy = YC - 0.05 - (h + 0.05); return Math.sqrt(max(0.09, L * L - dy * dy)) + 0.13; };
// PATADA: la cadera arrastra al muslo, la rodilla va doblada atrás y se estira de golpe justo en el balón (látigo)
export function kickPose(t, b, L, pow, high, tipo) {
  const O = otro(L), s = lado(L), r = pose({}), pw = 0.45 + 0.55 * pow, bh = clamp(b.y || 0.11, 0.11, 0.95), pase = tipo === 'pase', H = HIT;
  // ángulo de cadera y rodilla en el momento de tocar el balón
  const dy = -(YC - 0.05 - (bh + 0.05)), dz = clamp(b.z - 0.12, 0.12, 0.78), D = clamp(Math.hypot(dy, dz), 0.6, MUS + PIE - 0.015), dirA = Math.atan2(dz, -dy), kc = PI - Math.acos(clamp((MUS * MUS + PIE * PIE - D * D) / (2 * MUS * PIE), -1, 1)), hc = dirA + Math.acos(clamp((MUS * MUS + D * D - PIE * PIE) / (2 * MUS * D), -1, 1));
  const alto = sm(0.35, 0.9, bh), back = (pase ? 0.32 : 0.34 + 0.24 * pw) * (1 - 0.5 * alto), kb = pase ? 0.75 : (0.95 + 0.6 * pw), up = Math.min(1.75, max(hc + 0.1, (pase ? 0.5 : 0.55 + 0.75 * pw + 0.2 * high)));
  const hip = kf(t, [[0, 0], [0.11, -back], [0.185, mix(-back, hc, 0.72)], [H, hc], [0.37, up], [0.5, up * 0.45], [0.66, 0.05]]), kn = max(0.05, kf(t, [[0, 0.3], [0.11, kb], [0.175, kb * 0.98], [H, kc], [0.3, 0.14], [0.38, 0.28], [0.5, 0.75], [0.66, 0.3]]));
  const y = -cos(hip) * MUS - cos(hip - kn) * PIE, z = sin(hip) * MUS + sin(hip - kn) * PIE, bx = clamp(b.x, s * 0.12 - 0.24, s * 0.12 + 0.24);
  r['fx' + L] = kf(t, [[0, s * 0.12], [0.11, s * 0.2], [H, bx], [0.37, bx - s * 0.12 * pw], [0.66, s * 0.12]]); r['fy' + L] = 0.93 + y; r['fz' + L] = z; r['lo' + L] = 1 - sm(0.5, 0.66, t); r['fp' + L] = (kn - hip) + (pase ? 0.05 : kf(t, [[0, 0.2], [0.11, 0.6], [H, 0.65], [0.4, 0.5], [0.66, 0]])); if (pase) r['fw' + L] = s * 1.15 * sm(0.03, 0.16, t) * (1 - sm(0.36, 0.52, t));
  r['fx' + O] = -s * 0.15; r['fz' + O] = 0.1; const g = sm(0, 0.12, t) * (1 - sm(0.46, 0.66, t)); r.y = mix(0.945, YC + 0.03 * sm(H, 0.36, t), g);
  r.pi = kf(t, [[0, 0.06], [0.11, 0.14], [H, -0.1 - 0.12 * alto], [0.37, -0.2 * pw], [0.66, 0.04]]); r.ro = s * (0.1 + 0.12 * pw + 0.25 * alto) * g; r.ya = kf(t, [[0, 0], [0.11, s * 0.5 * pw], [H, -s * 0.12], [0.36, -s * 0.5 * pw], [0.66, 0]]) * (pase ? 0.5 : 1);
  r.cy = -r.ya * 1.35; r.cp = kf(t, [[0, 0.05], [0.11, -0.12 * pw], [H, 0.24], [0.37, 0.42 * pw], [0.66, 0.06]]); r.cr = -r.ro * 0.6; r.hp = 0.22 * g; r.hy = -(r.ya + r.cy) * 0.8;
  r['sw' + O] = kf(t, [[0, 0.1], [0.11, -0.75 * pw], [H, 0.35], [0.37, 1.15 * pw], [0.66, 0.1]]); r['ab' + O] = kf(t, [[0, 0.2], [0.11, 1.15 * pw], [H, 0.85 * pw], [0.4, 0.4], [0.66, 0.2]]); r['el' + O] = 0.35; r['sw' + L] = kf(t, [[0, 0.1], [0.11, 0.55 * pw], [0.37, -0.95 * pw], [0.66, 0.1]]); r['ab' + L] = 0.2 + 0.35 * g; r['el' + L] = 0.55;
  return r;
}
// REGATES. m = { k, t, L: pierna que trabaja, s: lado }, b = balón visto desde el jugador, p = pose de correr por debajo
export const DUR = { bici: 0.62, corte: 0.46, pisada: 0.62 };
export function regatePose(m, b, p) {
  const { t, L } = m, s = lado(L), O = otro(L), T = DUR[m.k], q = pose({}), w = sm(0, 0.07, t) * (1 - sm(T - 0.16, T, t)), bx = clamp(b.x, -0.35, 0.35), bz = clamp(b.z, 0.12, 0.7);
  const pie = (X, Y, Z) => { q['fx' + L] = kf(t, X); q['fy' + L] = max(0.09, kf(t, Y)); q['fz' + L] = kf(t, Z); }; q['fx' + O] = -s * 0.16; q['fz' + O] = 0.05; q.abI = q.abD = 0.75; q.elI = q.elD = 0.6;
  if (m.k === 'bici') { // el pie rodea el balón por delante, el hombro engaña hacia ese lado y se sale por el otro
    pie([[0, s * 0.12], [0.09, bx - s * 0.12], [0.18, bx + s * 0.05], [0.26, bx + s * 0.27], [0.34, s * 0.44], [0.62, s * 0.2]], [[0, 0.1], [0.09, 0.27], [0.18, 0.33], [0.26, 0.23], [0.34, 0.09], [0.62, 0.09]], [[0, -0.1], [0.09, bz - 0.06], [0.18, bz + 0.2], [0.26, bz + 0.06], [0.34, 0.14], [0.62, -0.1]]);
    const f = sm(0.08, 0.3, t) * (1 - sm(0.36, 0.5, t)), e = sm(0.38, 0.5, t); q.x = s * 0.13 * f; q.y = 0.9 - 0.09 * f - 0.04 * e; q.ro = -s * 0.2 * f + s * 0.24 * e; q.cr = -s * 0.24 * f; q.cy = s * 0.35 * f - s * 0.45 * e; q.ya = s * 0.15 * f; q.pi = 0.12; q.cp = 0.16; q['fp' + L] = 0.35 * (1 - f); q['sw' + O] = 0.5 * f; q['sw' + L] = -0.4 * f; }
  else if (m.k === 'corte') { // amaga abriendo la pierna y mete el balón con el interior del pie hacia el otro lado
    const d = -s; pie([[0, s * 0.14], [0.09, bx + s * 0.34], [0.17, bx + s * 0.13], [0.25, bx + d * 0.22], [0.36, d * 0.12]], [[0, 0.1], [0.09, 0.19], [0.17, 0.11], [0.25, 0.14], [0.36, 0.09]], [[0, -0.12], [0.09, bz - 0.12], [0.17, bz - 0.04], [0.25, bz + 0.05], [0.36, 0.3]]);
    const f = sm(0, 0.09, t) * (1 - sm(0.12, 0.2, t)), e = sm(0.13, 0.26, t); q.x = s * 0.07 * f; q.y = 0.9 - 0.1 * max(f, e * (1 - sm(0.3, 0.46, t))); q.ro = -s * 0.12 * f - d * 0.34 * e; q.cr = -s * 0.25 * f + d * 0.1 * e; q.cy = s * 0.25 * f + d * 0.5 * e; q.hy = d * 0.45 * e; q.pi = 0.1; q.cp = 0.15; q['fw' + L] = s * 0.9 * (1 - sm(0.26, 0.4, t)); q['fx' + O] = d * 0.2; q['ab' + O] = 1.1; }
  else { // pisada: la suela frena el balón y lo arrastra hacia atrás mientras el cuerpo se da vuelta
    const h = 1 - sm(0.32, 0.42, t); pie([[0, s * 0.12], [0.1, bx], [0.32, bx], [0.5, s * 0.13]], [[0, 0.1], [0.06, 0.38], [0.11, 0.325], [0.32, 0.325], [0.42, 0.2], [0.5, 0.09]], [[0, 0], [0.1, bz - 0.05], [0.32, bz - 0.05], [0.5, 0.1]]);
    q.y = 0.955 - 0.07 * sm(0.04, 0.14, t); q.pi = 0.2 * h; q.cp = 0.24 * h; q.hp = 0.2 * h; q.cy = m.s * 0.55 * sm(0.12, 0.3, t); q.hy = m.s * 0.5 * sm(0.12, 0.28, t); q.abI = q.abD = 0.95; q['fp' + L] = -0.15 * h; }
  return blend(p, q, w);
}
