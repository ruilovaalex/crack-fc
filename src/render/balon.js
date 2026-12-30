// CON EL BALÓN CERCA: pasa al cuerpo de la 1.9 los gestos de moves.js (seis maneras de recibir, tocarla con cada paso, pisarla parado, jalarla con la suela).
// Ya existían, pero la pose nueva los tapaba. Solo dibujo.
import { mix, clamp } from './poses.js';
// la fase de los pasos en el idioma de moves.js: así el pie que toca es el que de verdad va en el aire
export const faseVieja = (F, v) => 2 * Math.PI * (F.ph + 0.5 - clamp(0.64 - 0.042 * v, 0.3, 0.6) / 2);
export function conBalon(F, f, o, k, v, dt) {
  const w = F.fwN, R = f.rc; F.bq = (F.bq || 0) + (k - (F.bq || 0)) * (1 - Math.exp(-(k ? 14 : 22) * dt)); const q = w ? F.bq : 0, c = Math.cos(f.rf), s = Math.sin(f.rf), H = F.bh || (F.bh = { I: { on: 0, x: 0, z: 0, dx: 0, dz: 0 }, D: { on: 0, x: 0, z: 0, dx: 0, dz: 0 } });
  for (const L of ['I', 'D']) { // el pie que pisa no se mueve con el gesto: se queda donde cayó (h) y alcanza al gesto cuando se levanta
    const a = w ? (L === 'I' ? w.L : w.R) : [0, 0, 0], h = H[L], A = F.an && F.an[L], up = Math.max(0, a[1]) * q, lz = a[0] * q, lx = -a[2] * q, wx = lz * c + lx * s, wz = lz * s - lx * c;
    if (A && A.on && !(A.s > 0) && up < 0.035) { if (!h.on) { h.on = 1; h.x = wx + h.dx; h.z = wz + h.dz; } h.dx = h.x - wx; h.dz = h.z - wz; const l = Math.hypot(h.dx, h.dz); if (l > 0.35) { h.dx *= 0.35 / l; h.dz *= 0.35 / l; h.x = wx + h.dx; h.z = wz + h.dz; } }
    else { h.on = 0; const e = Math.exp(-16 * dt); h.dx *= e; h.dz *= e; }
    const X = wx + h.dx, Z = wz + h.dz; o['fz' + L] += X * c + Z * s; o['fx' + L] += X * s - Z * c; o['fy' + L] += up;
  }
  if (q < 0.02) return;
  o.y -= w.hy * q; o.pi -= w.rz * q;
  if (!R) return; const z = R.w * q, b = z * (1 - 0.45 * clamp((v - 4) / 4, 0, 1));
  o.swI = mix(o.swI, R.aL, b); o.swD = mix(o.swD, R.aR, b); o.abI = mix(o.abI, R.oL, b); o.abD = mix(o.abD, R.oR, b); o.elI = mix(o.elI, R.e, b); o.elD = mix(o.elD, R.e, b);
  o.cy += R.tw * q; o.cr += R.bx * q; o.cp -= R.bz * q; o.fwI += R.yL * 0.7 * q; o.fwD += R.yR * 0.7 * q; if (R.pit) o[R.k < 0 ? 'fpI' : 'fpD'] -= R.pit * q;
}
