// REACCIONES: lo que hace el cuerpo después de la jugada. Solo dibujo: se deduce mirando el balón y a los jugadores, así cada PC lo ve sin mandar nada.
//  jugadores: manos en las rodillas si está agotado, lamento del que falló un pase, cojera al levantarse de una caída, un compañero que felicita
//  arquero: saltitos con el peligro cerca, palmada de guantes y brazo que ordena a la defensa
import { clamp, mix, sm } from './poses.js';
const { sin, cos, min, max, abs, hypot, exp, PI } = Math, azar = (i, n) => { const q = sin(i * 53.1 + n * 31.7) * 24634.6; return q - Math.floor(q); };
const hacia = (R, k, a, dt, sube, baja) => (R[k] += (a - R[k]) * (1 - exp(-(a > R[k] ? sube : baja) * dt)));
export const rea0 = (F) => F.rea || (F.rea = { can: 0, q: 0, fa: 0, tf: -1, vf: 0, ap: 0, ta: -1, va: 0, cj: 0, lc: 1, cayo: false, n: 0, sal: 0, pa: 0, tp: -1, or: 0, to: -1, lo: 1, pk: 0, ps: 0.1, calma: 0, prox: 3 });
// el árbitro de las reacciones: quién la tenía, quién la tiene ahora y cómo llegó
const N = { ow: -1, ult: -1, x: 0, z: 0, t: 0, tiro: false, v: 0, reloj: -1, n: 0 }, POS = [], AV = []; // AV[i]: aviso pendiente para el jugador i
function sigue(B, bp, t) {
  if (t === N.reloj) return; if (t < N.reloj) { N.ow = N.ult = -1; AV.length = 0; } N.reloj = t; const o = B.owner;
  if (o < 0) { N.v = max(N.v, hypot(B.vx, B.vz)); if (B.tiro ?? !!B.shot) N.tiro = true; if (N.ow >= 0) { N.t = t; N.tiro = !!(B.tiro ?? B.shot); N.v = 0; } }
  else if (o !== N.ult) {
    const u = N.ult, suelto = N.ow < 0, d = hypot(bp.x - N.x, bp.z - N.z), dt = t - N.t; N.n++;
    if (u >= 0) { const mismo = (u / 5 | 0) === (o / 5 | 0);
      if (!mismo && suelto && !N.tiro && N.v > 6 && dt < 3.5) AV[u] = 'fallo';
      if (o % 5 && ((!mismo && !suelto) || (mismo && suelto && d > 13 && dt < 4)) && azar(o, N.n) < 0.6) aplaude(o, bp); // la robó o llegó un pase largo
      if (o % 5 === 0 && !mismo && N.tiro) aplaude(o, bp); } // atajó
  }
  if (o >= 0) { N.ult = o; N.x = bp.x; N.z = bp.z; N.v = 0; N.tiro = false; } N.ow = o;
}
function aplaude(o, bp) { let m = -1, md = 26; for (let i = (o / 5 | 0) * 5 + 1; i < (o / 5 | 0) * 5 + 5; i++) { const q = POS[i]; if (i === o || !q || q.v > 4) continue; const d = hypot(q.x - bp.x, q.z - bp.z); if (d > 5 && d < md) { md = d; m = i; } } if (m >= 0) AV[m] = 'bien'; }
export function reacciona(F, f, o, p, v, t, dt, bp, B, libre, de) {
  const R = rea0(F); R.pk = 0; if (!B || !bp) return; sigue(B, bp, t); POS[p.i] = { x: f.rx, z: f.rz, v };
  const d = hypot(bp.x - f.rx, bp.z - f.rz), mio = B.owner === p.i, av = AV[p.i]; AV[p.i] = null; if (p.role === 'POR') return;
  if (av && libre && !f.rk && d > 3.5) { R.n++; if (av === 'fallo') { R.tf = 0; R.vf = azar(p.i, R.n) < 0.5 ? 0 : 1; } else { R.ta = 0; R.va = azar(p.i, R.n) < 0.6 ? 0 : 1; } }
  const corta = !libre || mio || f.rk || d < 2.8 || v > 6.2;
  // FALLÓ EL PASE: 0 = agacha la cabeza y deja caer los brazos · 1 = abre los brazos
  if (R.tf >= 0) { R.tf += dt; if (R.tf > 1.35 || corta) R.tf = -1; }
  const fa = hacia(R, 'fa', R.tf >= 0 ? 1 : 0, dt, 9, 6); if (fa > 0.01) { o.hp += (R.vf ? -0.12 : 0.62) * fa; o.hy *= 1 - 0.7 * fa; o.cp += (R.vf ? -0.05 : 0.2) * fa; for (const L of 'ID') { o['sw' + L] = mix(o['sw' + L], R.vf ? 0.55 : 0.02, 0.85 * fa); o['ab' + L] = mix(o['ab' + L], R.vf ? 0.75 : 0.1, 0.85 * fa); o['el' + L] = mix(o['el' + L], R.vf ? 0.75 : 0.12, 0.85 * fa); } }
  // BUENA JUGADA: 0 = aplaude · 1 = levanta el brazo
  if (R.ta >= 0) { R.ta += dt; if (R.ta > (R.va ? 0.9 : 1.3) || corta || de > 0.4) R.ta = -1; }
  const ap = hacia(R, 'ap', R.ta >= 0 ? 1 : 0, dt, 10, 7); if (ap > 0.01) { if (R.va) { o.swD = mix(o.swD, 2.55, ap); o.abD = mix(o.abD, 0.25, ap); o.elD = mix(o.elD, 0.3, ap); } else palmas(R, o, t, ap, 13); }
  // AGOTADO: se para lejos del balón y apoya las manos en las rodillas
  R.q = v < 0.9 && libre && !mio && d > 5 && (p.stam ?? 1) < 0.4 && !(de > 0.3 && d < 9) ? R.q + dt : 0;
  const ca = hacia(R, 'can', R.q > 0.2 && !(R.tf >= 0) && !(R.ta >= 0) ? 1 : 0, dt, 4.5, 7); if (ca > 0.01) { const r = sin(t * 5 + p.i); o.y -= 0.1 * ca; o.z -= 0.12 * ca; o.pi += (0.62 + 0.03 * r) * ca; o.cp += (0.34 + 0.04 * r) * ca; o.hp -= (0.35 + 0.04 * r) * ca; o.fxI += 0.07 * ca; o.fxD -= 0.07 * ca; for (const L of 'ID') { o['sw' + L] = mix(o['sw' + L], 0.86, ca); o['ab' + L] = mix(o['ab' + L], 0.13, ca); o['el' + L] = mix(o['el' + L], 0.22, ca); } }
  // COJEA unos pasos al levantarse: carga poco una pierna y el cuerpo se va hacia la otra
  if (R.cayo) { R.cayo = false; R.n++; if (azar(p.i, R.n) < 0.7) { R.cj = 1; R.lc = azar(p.i, R.n + 0.5) < 0.5 ? 1 : -1; } }
  if (R.cj > 0) { R.cj = max(0, R.cj - dt / 2.4); const k = sm(0, 0.35, R.cj) * sm(0.25, 1, v) * (1 - sm(4.6, 6.4, v)), a = max(0, cos(2 * PI * (F.ph + (R.lc > 0 ? 0 : 0.5) - 0.2))), L = R.lc > 0 ? 'I' : 'D'; o.y -= 0.055 * a * k; o.ro += 0.12 * R.lc * a * k; o.cr += 0.06 * R.lc * a * k; o.cp += 0.08 * k; o['ab' + L] += 0.25 * k * a; o['fy' + L] -= max(0, o['fy' + L] - 0.12) * 0.45 * k; }
}
// las manos se juntan de verdad: aquí solo se avisa (pk: cuánto manda, ps: separación) y fisica.js las lleva con el mismo cálculo del arquero
function palmas(R, o, t, k, w) { R.pk = k; R.ps = 0.03 + 0.13 * abs(sin(t * w)); for (const L of 'ID') { o['sw' + L] = mix(o['sw' + L], 0.9, k); o['el' + L] = mix(o['el' + L], 1.1, k); } }
// ARQUERO. Todo se corta en cuanto sale un tiro o el balón está cerca: primero está listo para atajar
export function guantes(F, f, p, dt, bp, B, st, hold) {
  const R = rea0(F); if (!B || !bp) return R; const d = hypot(bp.x - f.rx, bp.z - f.rz), bv = B.owner < 0 ? hypot(B.vx, B.vz) : 0, riv = B.owner >= 0 && (B.owner / 5 | 0) !== (p.i / 5 | 0), ok = (st === 0 || st === 13) && !hold && !f.rk && !(bv > 11 && d < 30);
  hacia(R, 'sal', ok && riv && d < 21 && d > 4 ? 1 : 0, dt, 5, 14); R.calma += dt; R.prox -= dt; const lejos = ok && d > 13;
  if (lejos && riv && R.tp < 0 && R.to < 0 && R.prox < 0) { R.n++; if (R.calma > 9 && d < 34) { R.tp = 0; R.calma = 0; } else { R.to = 0; R.lo = azar(p.i, R.n) < 0.5 ? 1 : -1; } R.prox = 4 + 4 * azar(p.i, R.n + 0.5); }
  if (R.tp >= 0) { R.tp += dt; if (R.tp > 0.75 || !lejos) R.tp = -1; } if (R.to >= 0) { R.to += dt; if (R.to > 1.15 || !lejos) R.to = -1; }
  hacia(R, 'pa', R.tp >= 0 ? 1 : 0, dt, 14, lejos ? 10 : 25); hacia(R, 'or', R.to >= 0 ? 1 : 0, dt, 10, lejos ? 8 : 25); return R;
}
export function conGuantes(F, o, p, v, t) {
  const R = rea0(F); R.pk = 0; const s = R.sal * (1 - sm(0.8, 2.5, v));
  if (s > 0.01) { const u = t * 2.1 + p.i * 0.3, a = abs(sin(PI * u)), l = sin(PI * u) * cos(PI * u); o.y += 0.045 * a * s; o.fyI += (0.035 * a + 0.03 * max(0, l)) * s; o.fyD += (0.035 * a + 0.03 * max(0, -l)) * s; o.fpI += 0.22 * a * s; o.fpD += 0.22 * a * s; o.abI += 0.06 * a * s; o.abD += 0.06 * a * s; } // saltitos en puntas de pie
  if (R.pa > 0.01) palmas(R, o, t, R.pa, 9);
  if (R.or > 0.01) { const L = R.lo > 0 ? 'I' : 'D', k = R.or, b = 0.12 * sin(t * 10); o['ab' + L] = mix(o['ab' + L], 1.35 + b, k); o['sw' + L] = mix(o['sw' + L], 0.45, k); o['el' + L] = mix(o['el' + L], 0.12, k); o.cy += 0.18 * R.lo * k; o.hy += 0.4 * R.lo * k; o.y += 0.05 * k; } // "¡cierra ese lado!"
  return o;
}
