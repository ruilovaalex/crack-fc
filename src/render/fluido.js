// FLUIDEZ: lo que le quita lo robótico a correr y estar parado. Solo dibujo: no cambia la velocidad, el balón ni quién gana la jugada.
//  1 fija: el pie que apoya se queda clavado en el pasto aunque el cuerpo gire o frene; parado, se acomoda con un pasito y no resbalando
//  2 vivo: movimientos secundarios que SÍ se ven desde la cámara: brazos y pecho llegan tarde al arrancar y frenar, la cabeza sigue el balón, el peso cambia de pierna
import { clamp, sm, paso, stride } from './poses.js';
const { sin, min, max, abs, hypot, atan2, exp, PI } = Math, LADOS = [['I', 0], ['D', 0.5]], TOPE = 0.26;
const pie0 = () => ({ on: 0, x: 0, z: 0, cx: 0, cz: 0, s: 0, sx: 0, sz: 0 });
export function fija(F, f, o, v, lat, esc, dt) {
  const A = F.an || (F.an = { I: pie0(), D: pie0(), rx: f.rx, rz: f.rz }), c = Math.cos(f.rf), s = Math.sin(f.rf); if (hypot(f.rx - A.rx, f.rz - A.rz) > 0.6) { A.I = pie0(); A.D = pie0(); } A.rx = f.rx; A.rz = f.rz; // lo cambiaron de sitio: empieza de nuevo
  const z = esc * paso(lat), du = 2 * min(0.42, 0.2 + 0.1 * v) * z / (stride(v) * z), quieto = v < 0.25;
  for (const [L, m] of LADOS) {
    const q = A[L], u = ((F.ph + m) % 1) / du; if (F.plt && F.plt.L === L) { q.on = q.cx = q.cz = q.s = 0; continue; }
    const wx = f.rx + o['fz' + L] * c + o['fx' + L] * s, wz = f.rz + o['fz' + L] * s - o['fx' + L] * c;
    if (q.s > 0 && quieto) { q.s = min(1, q.s + dt / 0.26); const e = 1 - sm(0, 1, q.s); q.cx = q.sx * e; q.cz = q.sz * e; o['fy' + L] += 0.09 * sin(PI * q.s); o['fp' + L] += 0.35 * sin(PI * q.s); if (q.s >= 1) q.s = q.on = 0; }
    else if (u < 0.97 || quieto) {
      q.s = 0; if (!q.on) { q.on = 1; q.x = wx + q.cx; q.z = wz + q.cz; } q.cx = q.x - wx; q.cz = q.z - wz; const l = hypot(q.cx, q.cz);
      if (l > TOPE) { q.cx *= TOPE / l; q.cz *= TOPE / l; q.x = wx + q.cx; q.z = wz + q.cz; }
      if (quieto && l > 0.12 && !(A[L === 'I' ? 'D' : 'I'].s > 0)) { q.s = 1e-4; q.sx = q.cx; q.sz = q.cz; }
    } else { q.on = q.s = 0; const e = exp(-14 * dt); q.cx *= e; q.cz *= e; }
    o['fz' + L] += q.cx * c + q.cz * s; o['fx' + L] += q.cx * s - q.cz * c;
  }
}
// resorte con un poquito de rebote: es lo que hace que algo "llegue tarde" y se pase apenas
const resorte = (q, a, dt, w = 13, z = 0.45) => { q.v += (w * w * (a - q.x) - 2 * z * w * q.v) * dt; q.x += q.v * dt; return q.x; };
export function vivo(F, f, o, p, v, ax, az, t, dt, bp, mio) {
  const M = F.sec || (F.sec = { a: { x: 0, v: 0 }, b: { x: 0, v: 0 }, y: 0 }), c = Math.cos(f.rf), s = Math.sin(f.rf), h = min(dt, 0.04);
  const a = resorte(M.a, clamp(-(ax * c + az * s) * 0.03, -0.5, 0.5), h), b = resorte(M.b, clamp((ax * s - az * c) * 0.03, -0.5, 0.5), h);
  o.swI += a * 0.8; o.swD += a * 0.8; o.elI += abs(a) * 0.3; o.elD += abs(a) * 0.3; o.abD += max(0, b) * 0.9 + abs(a) * 0.25; o.abI += max(0, -b) * 0.9 + abs(a) * 0.25; // los brazos se quedan atrás y equilibran
  o.cp += a * 0.28; o.hp -= a * 0.3; o.cr += b * 0.22; o.y -= 0.05 * min(1, max(0, a) / 0.4);
  let g = 0; if (bp && !mio) { const dx = bp.x - f.rx, dz = bp.z - f.rz, r = atan2(dx * s - dz * c, dx * c + dz * s); g = abs(r) > 2.5 ? 0 : clamp(r, -1.15, 1.15) * (1 - 0.35 * sm(4, 7, v)); } // sigue el balón con la mirada; si lo tiene detrás, no se tuerce
  M.y += (g - M.y) * (1 - exp(-6 * dt)); o.hy += M.y * 0.72; o.cy += M.y * 0.24;
  const k = 1 - sm(0.1, 0.8, v); if (k > 0) { const T = t + p.i * 2.3, w = sin(T * 0.9) * k, can = 1 + 2.2 * sm(0.5, 0.15, p.stam ?? 1), r = sin(T * (1.7 + 0.8 * can)) * k * can; o.x += 0.032 * w; o.ro += 0.03 * w; o.cr -= 0.035 * w; o.y -= 0.02 * k; o.cp += 0.018 * r + 0.03 * k; o.swI += 0.05 * w + 0.012 * r; o.swD -= 0.05 * w - 0.012 * r; o.abI += 0.015 * r; o.abD += 0.015 * r; } // parado: cambia el peso de pierna y respira (cansado, más)
}
