// LA PREVIA: salen los equipos en fila, himno, saludo de capitanes, tu jugador en primer plano y el corro antes del pitazo.
// Solo dibujo: los jugadores ya están en su sitio en el partido; aquí se los muestra en otra parte mientras dura la presentación.
import { L, WD } from '../sim/const.js';
const PI = Math.PI, V = 1.5; // paso al que salen
// momentos según lo que dure: partido rápido (menos de 7 s), normal, y grande (himno completo y saludo)
export function fases(d) { const A = d < 7 ? 1.5 : 2.2; return d < 7 ? { sal: [A, 3.7], him: [0, 0], sal2: [0, 0], yo: [0, 0], cor: [3.7, d] } : d < 11 ? { sal: [A, 5], him: [5, d - 2.7], sal2: [0, 0], yo: [d - 2.7, d - 1.6], cor: [d - 1.6, d] } : { sal: [A, 5.1], him: [5.1, d - 5.2], sal2: [d - 5.2, d - 3], yo: [d - 3, d - 1.8], cor: [d - 1.8, d] }; }
const en = (a, T) => T >= a[0] && T < a[1], z0 = -(WD - 0.9) + 4 * 1.15;
// dónde va cada uno mientras sale caminando (lo usa el dibujo para que los pies den pasos de verdad). j: lugar en la fila; j = -1: el árbitro, adelante
export function sale(T, d, t, j) { const F = fases(d); if (!en(F.sal, T)) return null; return { x: j < 0 ? 0 : t ? 1.15 : -1.15, z: z0 - (j < 0 ? -1.5 : j * 1.15) + (T - F.sal[0]) * V, vx: 0, vz: V, f: PI / 2 }; }
export function entrada(C, H) {
  const T = C.introK * C.introDur, F = fases(C.introDur), P = C.m.P, cap = [0, 1].map((t) => { const i = P.findIndex((p) => p.t === t && p.human); return i < 0 ? (t ? 9 : 4) : i; }), yo = C.me >= 0 ? C.me : cap[0]; if (C.refCard) C.refCard.visible = false;
  if (en(F.sal, T)) { // la cámara retrocede delante de ellos, a la altura del pecho
    const e = T - F.sal[0], z = z0 + e * V, k = e / (F.sal[1] - F.sal[0]); for (const r of C.rings) if (r) r.visible = false;
    H.shot('e1', 3.1 - 1.2 * k, 1.2 + 0.3 * k, z + 4.4, -0.35, 1.75, z - 1.4, 50, 20); return '🏟️ SALEN LOS EQUIPOS';
  }
  if (en(F.him, T) || en(F.sal2, T) || en(F.yo, T)) { // formados mirando a la cámara principal: nuestro equipo a la izquierda, el rival a la derecha, el árbitro al medio
    const n = [0, 0], g = en(F.sal2, T), y = en(F.yo, T);
    P.forEach((p, i) => { const s = p.t ? 1 : -1, j = n[p.t]++; if (g && i === cap[p.t]) { H.put(i, s * 0.52, 1.7, s < 0 ? 0 : PI); H.play(C.figs[i], 38, T - F.sal2[0], i); } else { H.put(i, s * (1.15 + j * 0.95), 0, PI / 2); H.play(C.figs[i], y && i === yo ? 14 : g || y ? 12 : 36, T, i); } });
    if (C.ref) { H.putRef(0, g ? 0.9 : 0, PI / 2); H.play(C.ref, 12, T, 7); }
    if (g) { H.shot('e3', 1.3, 1.65, 5.4, 0, 1.25, 1.5, 36); return '🤝 SALUDO DE CAPITANES'; }
    if (y) { const f = C.figs[yo], u = (T - F.yo[0]) / (F.yo[1] - F.yo[0]), p = P[yo]; H.shot('e4', f.rx + 0.5 - 0.25 * u, 1.62, 2.2 - 0.45 * u, f.rx, 1.66, 0, 34, 14); return '⭐ ' + String(p.name || '').toUpperCase() + (p.role === 'POR' ? ' · DEFIENDE EL ARCO' : ' · LISTO PARA LA BATALLA'); }
    const q = (T - F.him[0]) / (F.him[1] - F.him[0]), x = -5.2 + q * 10.4; H.shot('e2', x - 0.5, 1.62, 2.9, x, 1.5, 0, 38, 14); return '🎶 SUENAN LOS HIMNOS';
  }
  if (en(F.cor, T)) { // EL CORRO: abrazados en ronda; la cámara los mira desde arriba y baja girando
    const e = T - F.cor[0], t = P[yo] ? P[yo].t : 0, n = [0, 0]; if (C.ref) H.putRef(0, 0.6, PI / 2);
    P.forEach((p, i) => { const s = p.t ? 1 : -1, j = n[p.t]++, a = j / 5 * 2 * PI + 0.3, x = s * 5.2, r = 0.84; H.put(i, x + Math.cos(a) * r, 1 + Math.sin(a) * r, a + PI); H.play(C.figs[i], 39, T, i); });
    const x = (t ? 1 : -1) * 5.2, w = 0.9 + e * 0.6, u = e / (F.cor[1] - F.cor[0]); H.shot('e5', x + Math.cos(w) * (1.5 + u), 4.7 - 1.7 * u, 1 + Math.sin(w) * (1.5 + u), x, 1.35, 1, 44, 30); return '🔥 ¡TODOS JUNTOS!';
  }
  return ''; // el recorrido por el estadio
}
// DUELO DEL PENAL: la mirada del que patea y la del arquero, antes de la cámara de siempre
export const DUELO = 1.9;
export function duelo(C, T, H, pk) {
  const p = C.m.P[pk], a = C.figs[pk], k = C.m.P.findIndex((q) => q.t !== p.t && q.role === 'POR'), b = C.figs[k]; if (!a || !b || T > DUELO) return ''; const s = Math.sign(b.rx - a.rx) || 1;
  if (T < DUELO / 2) { H.play(a, 28, T, 1); H.shot('p1', a.rx + s * (1.75 - T * 0.25), 1.66, a.rz + 0.55, a.rx, 1.7, a.rz, 32, 16); } else { H.play(b, 14, T, 1); H.shot('p2', b.rx - s * (2.1 - (T - DUELO / 2) * 0.3), 1.55, b.rz - 0.7, b.rx, 1.6, b.rz, 34, 16); }
  return '🎯 ' + String(p.name).toUpperCase() + '  VS  🧤 ' + String(C.m.P[k].name).toUpperCase();
}
// EL OTRO LADO DEL GOL: a veces, en vez de seguir al goleador, se ve al arquero vencido o al DT loco de contento
export function reaccionGol(C, q, H, i, dt) {
  const m = C.m, p = m.P[i], modo = (m.sc[0] * 3 + m.sc[1] * 5 + i) % 3; if (!modo) return false; const e = q - 2.1; if (e < 0 || e > 2.3) return false;
  if (modo === 1) { const k = m.P.findIndex((o) => o.t !== p.t && o.role === 'POR'), f = C.figs[k]; if (!f || Math.hypot(m.P[k].vx || 0, m.P[k].vz || 0) > 0.6) return false; const s = f.rx > 0 ? -1 : 1; H.play(f, 35, e, k); H.shot('o4', f.rx + s * (3.6 - e * 0.3), 0.8, f.rz + 1.5, f.rx, 0.75, f.rz, 36, 8); return true; }
  const f = C.dts && C.dts[p.t]; if (!f || !f.root.visible) return false; H.shot('o5', f.rx + 1.4 - e * 0.3, 1.25, f.rz + 4.4 - e * 0.35, f.rx, 1.25, f.rz, 38, 8); return true;
}
