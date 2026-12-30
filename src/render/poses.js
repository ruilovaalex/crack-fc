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

export function locomotion(ph, vf, vs, T, face = 0, esc = 1, vk = Math.hypot(vf, vs)) { // correr / caminar: vf hacia adelante, vs hacia el costado
  const v = Math.hypot(vf, vs), k = sm(0.1, 0.7, vk), idle = pose({ y: 0.966 + sin(T * 1.9) * 0.004, cp: 0.04 + sin(T * 1.9) * 0.015, hy: face });
  if (k <= 0) return idle;
  const ux = vs / v, uz = vf / v, lat = Math.abs(ux), z = esc * paso(lat), a = min(0.42, 0.2 + 0.1 * v) * z, S = stride(v) * z, duty = 2 * a / S, run = sm(2.2, 5, v), r = pose({}), p0 = mix(0.5, duty + 0.05, run); // p0: cuando esa pierna está más atrás, su brazo está más adelante
  for (const [L, s, o] of [['I', 1, 0], ['D', -1, 0.5]]) {
    const p = (ph + o) % 1; let d, y, tilt;
    if (p < duty) { const q = p / duty, off = sm(0.55, 1, q); d = mix(0.8 * a, -1.2 * a, q); y = 0.09 + 0.1 * off; tilt = mix(-0.18 * (1 - sm(0, 0.25, q)), 0.75, off); }
    else { const q = (p - duty) / (1 - duty), e = q * q * (3 - 2 * q), g = 2 * a * (1 - duty) / duty; d = mix(-1.2 * a, 0.8 * a, e) - g * (0.4 * q * (1 - q) * (1 - q) - 0.3 * q * q * (1 - q)) * mix(0.5, 1, run) + /* despega siguiendo el envión y baja ya yendo hacia atrás: la rodilla no pega el tirón */ 0.05 * run * uz * sin(PI * q) * q; y = 0.09 + 0.1 * (1 - q) * (1 - q) + sin(PI * Math.pow(q, 0.8)) * mix(0.09, 0.2 + 0.035 * v, run); tilt = mix(0.75 + 0.5 * run * sin(PI * q), -0.18, sm(0.2, 0.95, q)); }
    r['fx' + L] = s * (mix(0.11, 0.08, run) + 0.1 * lat) + d * ux; r['fz' + L] = d * uz; r['fy' + L] = y; r['fp' + L] = tilt * (uz >= -0.2 ? 1 : 0.4);
    const br = cos(2 * PI * (p - p0)) * (uz < 0 ? -0.5 : 1), am = mix(mix(0.36, 0.5, sm(1, 2.2, v)), mix(0.78, 1.08, sm(4.5, 7.5, v)), run); /* br: +1 mano adelante, -1 codo atrás */
    r['sw' + L] = mix(0.04, 0.02, run) + br * am; r['ab' + L] = mix(0.13, 0.2, run) + (br > 0 ? -0.2 * br : -0.1 * br) * run; r['el' + L] = mix(0.32 + 0.22 * max(0, br), 1.5 + 0.38 * br, run); // adelante la mano sube y cruza un poco hacia el pecho; atrás el codo se abre
  }
  const c2 = cos(4 * PI * (ph - duty * 0.5)), tw = cos(2 * PI * (ph - p0));
  r.y = mix(0.968, 0.92, run) + mix(0.016, -0.036, run) * c2 - 0.03 * lat; r.x = 0.018 * cos(2 * PI * (ph - duty * 0.5)) * (1 - 0.5 * run); /* caminando sube sobre la pierna estirada; corriendo amortigua */ const ca = cos(2 * PI * (ph - duty * 0.5)); r.pi = 0.04 + 0.026 * vf + 0.02 * run * c2; r.cp = 0.05 + 0.017 * max(0, vf) - 0.03 * run * c2; r.hp = -0.75 * (r.pi + r.cp - 0.09); /* la mirada queda al frente aunque el cuerpo se incline */ r.ro = 0.055 * ca * mix(0.8, 1, run) * uz; r.cr = -0.085 * ca * mix(0.7, 1, run) * uz; /* la cadera cae hacia la pierna que está en el aire y los hombros compensan */ r.ya = 0.16 * tw * mix(0.5, 1, run); r.cy = -0.42 * tw * mix(0.45, 1, run); r.hy = 0.24 * tw * mix(0.45, 1, run) + face;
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
  for (let i = 0; i < 3; i++) if (u <= t[i + 1]) { const x = (u - t[i]) / (t[i + 1] - t[i]); return blend(K[i], K[i + 1], mix(x, sm(0, 1, x), i ? 0.3 : 0.6)); } return K[3]; // sigue de largo de una postura a la otra, sin pararse en cada una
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
