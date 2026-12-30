// FLUIDEZ: lo que le quita lo robótico a correr y estar parado. Solo dibujo: no cambia la velocidad, el balón ni quién gana la jugada.
//  1 fija: el pie que apoya se queda clavado en el pasto aunque el cuerpo gire o frene; parado, se acomoda con un pasito y no resbalando
//  2 vivo: movimientos secundarios que SÍ se ven desde la cámara: brazos y pecho llegan tarde al arrancar y frenar, la cabeza sigue el balón, el peso cambia de pierna
//  3 gestos: sin balón mira alrededor, señala el espacio y espera con pasitos; en carrera se echa a la curva, clava los talones al frenar y arranca agachado
import { clamp, mix, sm, paso, stride } from './poses.js';
import { sgOf } from '../sim/const.js';
const { sin, min, max, abs, hypot, atan2, exp, PI } = Math, LADOS = [['I', 0], ['D', 0.5]], TOPE = 0.26;
const pie0 = () => ({ on: 0, x: 0, z: 0, cx: 0, cz: 0, s: 0, sx: 0, sz: 0 });
export function fija(F, f, o, v, lat, esc, dt) {
  const A = F.an || (F.an = { I: pie0(), D: pie0(), rx: f.rx, rz: f.rz }), c = Math.cos(f.rf), s = Math.sin(f.rf); if (hypot(f.rx - A.rx, f.rz - A.rz) > 0.6) { A.I = pie0(); A.D = pie0(); } A.rx = f.rx; A.rz = f.rz; // lo cambiaron de sitio: empieza de nuevo
  const z = esc * paso(lat), du = 2 * min(0.42, 0.2 + 0.1 * v) * z / (stride(v) * z), quieto = v < 0.25;
  for (const [L, m] of LADOS) {
    const q = A[L], u = ((F.ph + m) % 1) / du; const wx = f.rx + o['fz' + L] * c + o['fx' + L] * s, wz = f.rz + o['fz' + L] * s - o['fx' + L] * c;
    if (F.plt && F.plt.L === L) { q.on = q.cx = q.cz = q.s = 0; if (F.plt.c) { q.on = 1; q.x = F.plt.x; q.z = F.plt.z; q.cx = q.x - wx; q.cz = q.z - wz; } continue; } // quiebre: después sigue desde ahí
    if (q.s > 0 && quieto) { q.s = min(1, q.s + dt / 0.26); const e = 1 - sm(0, 1, q.s); q.cx = q.sx * e; q.cz = q.sz * e; o['fy' + L] += 0.09 * sin(PI * q.s); o['fp' + L] += 0.35 * sin(PI * q.s); if (q.s >= 1) q.s = q.on = 0; }
    else if (u < 0.97 || quieto) {
      q.s = 0; if (!q.on) { q.on = 1; q.x = wx + q.cx; q.z = wz + q.cz; } q.cx = q.x - wx; q.cz = q.z - wz; const l = hypot(q.cx, q.cz);
      if (l > TOPE) { q.cx *= TOPE / l; q.cz *= TOPE / l; q.x = wx + q.cx; q.z = wz + q.cz; }
      if (quieto && l > 0.045 && !(A[L === 'I' ? 'D' : 'I'].s > 0)) { q.s = 1e-4; q.sx = q.cx; q.sz = q.cz; }
    } else { q.on = q.s = 0; const e = exp(-14 * dt); q.cx *= e; q.cz *= e; }
    o['fz' + L] += q.cx * c + q.cz * s; o['fx' + L] += q.cx * s - q.cz * c;
  }
}
// resorte con un poquito de rebote: es lo que hace que algo "llegue tarde" y se pase apenas
const resorte = (q, a, dt, w = 13, z = 0.45) => { q.v += (w * w * (a - q.x) - 2 * z * w * q.v) * dt; q.x += q.v * dt; return q.x; };
export function vivo(F, f, o, p, v, ax, az, t, dt, bp, mio, G) {
  const M = F.sec || (F.sec = { a: { x: 0, v: 0 }, b: { x: 0, v: 0 }, y: 0 }), c = Math.cos(f.rf), s = Math.sin(f.rf), h = min(dt, 0.04);
  const a = resorte(M.a, clamp(-(ax * c + az * s) * 0.03, -0.5, 0.5), h), b = resorte(M.b, clamp((ax * s - az * c) * 0.03, -0.5, 0.5), h);
  o.swI += a * 0.8; o.swD += a * 0.8; o.elI += abs(a) * 0.3; o.elD += abs(a) * 0.3; o.abD += max(0, b) * 0.9 + abs(a) * 0.25; o.abI += max(0, -b) * 0.9 + abs(a) * 0.25; // los brazos se quedan atrás y equilibran
  o.cp += a * 0.28; o.hp -= a * 0.3; o.cr += b * 0.22; o.y -= 0.05 * min(1, max(0, a) / 0.4);
  let g = 0; if (bp && !mio) { const dx = bp.x - f.rx, dz = bp.z - f.rz, r = atan2(dx * s - dz * c, dx * c + dz * s); g = abs(r) > 2.5 ? 0 : clamp(r, -1.15, 1.15) * (1 - 0.35 * sm(4, 7, v)); } // sigue el balón con la mirada; si lo tiene detrás, no se tuerce
  if (G && G.mira > 0) g = mix(g, G.lado * 1.2, G.mira);
  M.y += (g - M.y) * (1 - exp(-(G && G.mira > 0 ? 10 : 6) * dt)); o.hy += M.y * 0.72; o.cy += M.y * 0.24;
  const k = 1 - sm(0.1, 0.8, v); if (k > 0) { const T = t + p.i * 2.3, w = sin(T * 0.9) * k, can = 1 + 2.2 * sm(0.5, 0.15, p.stam ?? 1), r = sin(T * (1.7 + 0.8 * can)) * k * can; o.x += 0.032 * w; o.ro += 0.03 * w; o.cr -= 0.035 * w; o.y -= 0.02 * k; o.cp += 0.018 * r + 0.03 * k; o.swI += 0.05 * w + 0.012 * r; o.swD -= 0.05 * w - 0.012 * r; o.abI += 0.015 * r; o.abD += 0.015 * r; } // parado: cambia el peso de pierna y respira (cansado, más)
}
// 3 GESTOS. Cada uno entra y sale de a poco; los de sin balón van a destiempo y nunca en quien la lleva
const azar = (i, n) => { const q = sin(i * 91.7 + n * 47.3) * 43758.5; return q - Math.floor(q); }, va = (G, k, a, dt, sube, baja) => (G[k] += (a - G[k]) * (1 - exp(-(a > G[k] ? sube : baja) * dt)));
const SEN = [-99, -99]; // último que señaló en cada equipo: uno por vez, para que no parezca teatro
export const gestos0 = (F) => F.ges || (F.ges = { fr: 0, ar: 0, cu: 0, de: 0, mira: 0, lado: 1, tm: -1, prox: 0, n: 0, ts: -1, sen: 0, br: 'D', espera: 0 });
// cuánto acorta el paso: al frenar y en los primeros metros
export const acorta = (F) => { const G = F.ges; return G ? 1 - 0.26 * G.fr - 0.14 * G.ar : 1; };
export function gestos(F, f, o, p, v, t, dt, bp, B, mio, libre) {
  const G = gestos0(F), q = libre ? 1 : 0, m = mio ? 0.55 : 1, d = bp ? hypot(bp.x - f.rx, bp.z - f.rz) : 99, eq = B && B.owner >= 0 ? (B.owner / 5 | 0) : -1, yo = p.i / 5 | 0;
  // CARRERA: F.lf y F.ls ya traen la aceleración suavizada (adelante y al costado)
  const fr = va(G, 'fr', q * m * sm(0.09, 0.26, -F.lf) * sm(0.8, 2.2, v), dt, 16, 7), ar = va(G, 'ar', q * m * sm(0.09, 0.26, F.lf) * (1 - sm(3.8, 6, v)), dt, 16, 5), cu = va(G, 'cu', q * m * clamp(F.ls, -0.3, 0.3) * sm(2, 4.5, v), dt, 12, 12);
  if (fr > 0.01) { o.y -= 0.1 * fr; o.z -= 0.13 * fr; o.cp += 0.24 * fr; o.hp -= 0.1 * fr; for (const L of 'ID') { o['fp' + L] = mix(o['fp' + L], min(o['fp' + L], -0.22), fr * (o['fz' + L] > 0 ? 1 : 0.2)); o['ab' + L] += 0.38 * fr; o['el' + L] = mix(o['el' + L], 0.75, 0.6 * fr); } } // frenazo: cadera atrás y abajo, talón clavado, brazos abiertos
  if (ar > 0.01) { o.y -= 0.06 * ar; o.z += 0.06 * ar; o.pi += 0.17 * ar; o.hp -= 0.16 * ar; for (const L of 'ID') { o['sw' + L] = 0.1 + (o['sw' + L] - 0.1) * (1 + 0.45 * ar); o['el' + L] = mix(o['el' + L], 1.5, 0.5 * ar); } } // arranque: agachado, empuja con los brazos y mira al frente
  if (abs(cu) > 0.005) { const a = abs(cu), A = cu > 0 ? 'D' : 'I', E = cu > 0 ? 'I' : 'D'; o.x += 0.5 * cu; o.ro -= 0.3 * cu; o.cr += 0.25 * cu; o.y -= 0.16 * a; o['ab' + A] += 1.5 * a; o['el' + A] = mix(o['el' + A], 0.7, min(1, 2 * a)); o['ab' + E] = max(0.05, o['ab' + E] - 0.3 * a); } // curva: todo el cuerpo hacia adentro, el brazo de afuera se abre
  // DEFENSA QUE ESPERA: rodillas dobladas, pies abiertos y pasitos
  const de = va(G, 'de', q * (eq >= 0 && eq !== yo && d < 13 ? 1 : 0) * (1 - sm(1, 2.2, v)), dt, 5, 6);
  if (de > 0.01) { const u = t * 2.3 + p.i * 0.37, z = 0.5 + 0.5 * sin(u * 0.7 + p.i), k = de * (0.35 + 0.65 * z) * (1 - sm(0.3, 0.9, v)), a = sin(2 * PI * u); o.y -= 0.085 * de - 0.012 * k * abs(a); o.pi += 0.12 * de; o.cp += 0.08 * de; o.hp -= 0.16 * de; o.fxI += 0.07 * de; o.fxD -= 0.07 * de; o.fyI += 0.055 * k * max(0, a); o.fyD += 0.055 * k * max(0, -a); o.fpI += 0.25 * k * max(0, a); o.fpD += 0.25 * k * max(0, -a); o.x -= 0.02 * k * a; for (const L of 'ID') { o['ab' + L] += 0.22 * de; o['el' + L] = mix(o['el' + L], 0.95, 0.7 * de); o['sw' + L] += 0.12 * de; } }
  // MIRAR ALREDEDOR: un vistazo a un lado (a veces a los dos) mientras la tiene un compañero; si el balón viene hacia él, lo mira
  const viene = B && bp && d < 14 && ((f.rx - bp.x) * B.vx + (f.rz - bp.z) * B.vz) / max(d, 0.1) > 5, puede = q && !mio && !viene && d > 5 && eq === yo;
  if (G.tm < 0 && puede && (t > G.prox || G.prox - t > 9)) { G.n++; G.tm = 0; G.lado = azar(p.i, G.n) > 0.5 ? 1 : -1; G.dos = azar(p.i, G.n + 0.5) > 0.55; }
  if (G.tm >= 0) { G.tm += dt; if (G.tm > 0.6 && G.dos && puede) { G.dos = false; G.lado *= -1; G.tm = 0.08; } if (G.tm > 0.6 || !puede) { G.tm = -1; G.prox = t + 2 + 3.5 * azar(p.i, G.n + 0.25); } }
  va(G, 'mira', G.tm >= 0 ? 1 : 0, dt, 14, 9); if (G.mira < 0.02) G.mira = 0;
  // SEÑALAR EL PASE: el que se desmarca hacia el arco rival estira el brazo hacia el espacio
  if (G.ts < 0 && puede && !f.rk && v > 3 && d > 6 && p.vx * sgOf(p.t) > 2.4 && abs(t - SEN[yo]) > 3.5 && (t > G.espera || G.espera - t > 12)) { G.ts = 0; SEN[yo] = t; G.br = (bp.x - f.rx) * Math.sin(f.rf) - (bp.z - f.rz) * Math.cos(f.rf) > 0 ? 'D' : 'I'; G.espera = t + 6 + 5 * azar(p.i, G.n + 0.75); }
  if (G.ts >= 0) { G.ts += dt; if (G.ts > 1 || !puede || f.rk) G.ts = -1; }
  const sn = va(G, 'sen', G.ts >= 0 ? 1 : 0, dt, 12, 8); if (sn > 0.01) { const L = G.br, y = L === 'I' ? 1 : -1; o['sw' + L] = mix(o['sw' + L], 1.5 + 0.09 * sin(t * 9), sn); o['el' + L] = mix(o['el' + L], 0.12, sn); o['ab' + L] = mix(o['ab' + L], 0.22, sn); o.cy -= 0.12 * y * sn; }
  return G;
}
