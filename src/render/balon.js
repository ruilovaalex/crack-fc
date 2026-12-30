// CON EL BALÓN CERCA: pasa al cuerpo de la 1.9 los gestos de moves.js (seis maneras de recibir, tocarla con cada paso, pisarla parado, jalarla con la suela).
// Ya existían, pero la pose nueva los tapaba. Solo dibujo.
import { mix, clamp } from './poses.js';
// la fase de los pasos en el idioma de moves.js: así el pie que toca es el que de verdad va en el aire
export const faseVieja = (F, v) => 2 * Math.PI * (F.ph + 0.5 - clamp(0.64 - 0.042 * v, 0.3, 0.6) / 2);
export function conBalon(F, f, o, k, v, dt) {
  const w = F.fwN, R = f.rc; F.bq = (F.bq || 0) + (k - (F.bq || 0)) * (1 - Math.exp(-(k ? 14 : 22) * dt)); const q = F.bq; if (!w || q < 0.02) return;
  for (const [L, a] of [['I', w.L], ['D', w.R]]) { o['fz' + L] += a[0] * q; o['fy' + L] += Math.max(0, a[1]) * q; o['fx' + L] -= a[2] * q; }
  o.y -= w.hy * q; o.pi -= w.rz * q;
  if (!R) return; const z = R.w * q, b = z * (1 - 0.45 * clamp((v - 4) / 4, 0, 1));
  o.swI = mix(o.swI, R.aL, b); o.swD = mix(o.swD, R.aR, b); o.abI = mix(o.abI, R.oL, b); o.abD = mix(o.abD, R.oR, b); o.elI = mix(o.elI, R.e, b); o.elD = mix(o.elD, R.e, b);
  o.cy += R.tw * q; o.cr += R.bx * q; o.cp -= R.bz * q; o.fwI += R.yL * 0.7 * q; o.fwD += R.yR * 0.7 * q; if (R.pit) o[R.k < 0 ? 'fpI' : 'fpD'] -= R.pit * q;
}
