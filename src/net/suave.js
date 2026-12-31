// SUAVIZADO PARA INVITADOS: entre una foto y la siguiente, cada jugador y el balón siguen avanzando con la velocidad que traían,
// adelantados además lo que tarda la red (igual que la predicción con tu propio jugador). Al llegar la foto nueva no saltan:
// la diferencia se reparte en unos cuadros. Solo cambia lo que se dibuja, nunca el partido.
import { TUNE } from '../sim/tune.js';
import { L, WD, GW, GD, GHT, clamp } from '../sim/const.js';
export const ADE = { k: 1, max: 0.12, e: 9, eb: 14, calla: 0.15 }; // k: parte del viaje que se adelanta · e: rapidez con que se borra la diferencia · calla: sin noticias más que esto, se quedan quietos
// RELOJ: cada foto trae la hora del anfitrión. La que menos tardó en los últimos segundos marca lo normal; lo que otra tarde de más se descuenta (así el internet disparejo no hace temblar a nadie). Devuelve ms de atraso.
export const newReloj = () => ({ a: Infinity, b: Infinity, t: 0 });
export function tarde(R, now, ht) { if (!Number.isFinite(ht)) return 0; const d = now - ht; if (now - R.t > 3000) { R.a = now - R.t > 8000 ? Infinity : R.b; R.b = Infinity; R.t = now; } if (Math.abs(d - Math.min(R.a, R.b)) > 5000) R.a = Infinity; R.b = Math.min(R.b, d); return Math.min(150, d - Math.min(R.a, R.b)); }
// PING PAREJO: guarda las últimas respuestas. base = lo que tarda la red cuando va bien (para adelantar) · ms = lo habitual (para mostrar)
export function pingNuevo(L, ms) { L.push(ms); if (L.length > 16) L.shift(); const o = [...L].sort((a, b) => a - b); return { base: o[Math.floor(o.length * 0.15)], ms: Math.round(o[o.length >> 1]) }; }
const turn = (d) => Math.atan2(Math.sin(d), Math.cos(d));
export const newSuave = () => ({ P: [], b: { vx: 0, vz: 0, ex: 0, ey: 0, ez: 0, x: 0, y: 0, z: 0 }, at: 0, T: 0, ok: false });
const cuanto = (S, m, now, rtt) => (Math.min(ADE.calla, Math.max(0, (now - S.at) / 1000)) + Math.min(ADE.max, (rtt || 0) / 2000 * ADE.k)) * (m.ph === 'play' ? TUNE.pace : 1) * (m.slowT > 0 ? 0.4 : 1);
const va = (p) => !(p.anim === 14 || p.outT > 0);
function balon(m, a) { // con dueño, el balón viaja con él; suelto, sigue su vuelo
  const b = m.ball, o = b.owner >= 0 ? m.P[b.owner] : null, vx = o ? o.vx : b.vx, vz = o ? o.vz : b.vz;
  let x = b.x + vx * a, z = b.z + vz * a, y = o || b.y < 0.25 ? b.y : Math.max(0.2, b.y + b.vy * a - 9 * a * a); const ax = Math.abs(x), red = Math.abs(b.x) > L && Math.abs(b.z) < GW && b.y < GHT, az = Math.abs(z);
  if (!o) { // el adelanto también choca: no se sale por la valla ni rompe la red
    if (az > WD) z = Math.sign(z) * (WD - (az - WD) * 0.6);
    if (ax > L) { const zc = b.z + vz * a * clamp((L - Math.abs(b.x)) / Math.max(0.01, ax - Math.abs(b.x)), 0, 1); // ¿por dónde cruza la línea?
      if (red || (Math.abs(zc) < GW && y < GHT)) { y = Math.min(y, GHT - 0.1); x = Math.sign(x) * Math.min(ax, Math.max(Math.abs(b.x), L + GD * 0.6)); z = clamp(z, -GW + 0.2, GW - 0.2); } else x = Math.sign(x) * (L - (ax - L) * 0.62); }
  }
  return [x, y, z];
}
// justo después de aplicar la foto: anota la diferencia entre lo que se veía y lo que ahora toca ver
export function suaveFoto(S, m, now, rtt = 0, me = -1, late = 0) {
  S.at = now - late; const a = cuanto(S, m, now, rtt), d = Math.min(0.05, Math.max(0, (now - S.T) / 1000)); // d: lo que habría avanzado desde el último cuadro dibujado
  m.P.forEach((p, i) => {
    const q = S.P[i] || (S.P[i] = { x: p.x, z: p.z, f: p.f, ex: 0, ez: 0, ef: 0, vx: 0, vz: 0 }), g = va(p) ? a : 0; q.ex = q.x + q.vx * d - p.x - p.vx * g; q.ez = q.z + q.vz * d - p.z - p.vz * g; q.ef = turn(q.f - p.f);
    if (!S.ok || q.ex * q.ex + q.ez * q.ez > 6) q.ex = q.ez = q.ef = 0; // lo recolocaron: ahí sí salta
  });
  if (me >= 0 && m.ball.owner === me && S.mio) { S.ok = true; return; } // tu balón ya va parejo en tu PC: las fotos no lo mueven
  const B = S.b, [x, y, z] = balon(m, a); B.ex = B.x + B.vx * d - x; B.ey = B.y - y; B.ez = B.z + B.vz * d - z; if (!S.ok || B.ex * B.ex + B.ez * B.ez > (m.ph === 'play' ? 49 : 9)) B.ex = B.ey = B.ez = 0; S.ok = true; // jugando nunca aparece en otro lado: llega rápido, pero se ve llegar
}
// en cada cuadro: coloca todo donde toca dibujarlo y devuelve la función que lo deja como estaba. me: tu jugador (ya lo adelanta la predicción)
export function suaveCuadro(S, m, me, now, dt, rtt = 0) {
  if (!S.ok) return null;
  const a = cuanto(S, m, now, rtt), k = Math.exp(-ADE.e * dt), kb = Math.exp(-ADE.eb * dt), sv = [], b = m.ball, B = S.b, bx = b.x, by = b.y, bz = b.z, mio = b.owner >= 0 && b.owner === me, [nx, ny, nz] = mio ? [bx, by, bz] : balon(m, a);
  const rit = (m.ph === 'play' ? TUNE.pace : 1) * (m.slowT > 0 ? 0.4 : 1), ow = b.owner >= 0 ? m.P[b.owner] : null; S.T = now; B.vx = (ow ? ow.vx : b.vx) * rit; B.vz = (ow ? ow.vz : b.vz) * rit;
  m.P.forEach((p, i) => {
    sv.push(p.x, p.z, p.f); const q = S.P[i]; if (!q) return;
    if (i === me) { q.x = p.x; q.z = p.z; q.f = p.f; q.ex = q.ez = q.ef = q.vx = q.vz = 0; return; }
    const g = va(p) ? a : 0; q.ex *= k; q.ez *= k; q.ef *= kb; q.vx = g ? p.vx * rit : 0; q.vz = g ? p.vz * rit : 0; q.x = p.x += p.vx * g + q.ex; q.z = p.z += p.vz * g + q.ez; q.f = p.f += q.ef;
  });
  if (mio && !S.mio) { B.ex = B.x - nx; B.ey = B.y - ny; B.ez = B.z - nz; if (B.ex * B.ex + B.ez * B.ez > 9) B.ex = B.ey = B.ez = 0; }
  else if (mio && m.ph === 'play') { const jx = nx - S.nx - B.vx * dt, jz = nz - S.nz - B.vz * dt, j = Math.hypot(jx, jz); if (j > 0.3 && j < 5) { B.ex -= jx; B.ez -= jz; } } // pasó de moverlo tu PC a moverlo el anfitrión (o al revés): también sin salto
  S.nx = nx; S.nz = nz; S.mio = mio; // recién lo recibes: del que se veía al tuyo, sin salto
  B.ex *= kb; B.ey *= kb; B.ez *= kb; B.x = b.x = nx + B.ex; B.y = b.y = Math.max(Math.min(by, 0.2), ny + B.ey); B.z = b.z = nz + B.ez;
  return () => { m.P.forEach((p, i) => { p.x = sv[i * 3]; p.z = sv[i * 3 + 1]; p.f = sv[i * 3 + 2]; }); b.x = bx; b.y = by; b.z = bz; };
}
