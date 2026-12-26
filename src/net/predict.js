// Predicción local para invitados: tu jugador responde al instante en tu pantalla
// y se va corrigiendo suave hacia lo que dice el anfitrión (que sigue mandando).
import { hyp, statMul, steer } from '../sim/const.js';
import { TUNE } from '../sim/tune.js';
import { estorba, frenaBorde } from '../sim/saque.js';

// animaciones en las que manda el anfitrión (barrida, caída, estirada, regate con impulso...)
const SERVER_ANIMS = new Set([3, 4, 5, 6, 7, 9, 10, 11, 14, 15, 16, 19, 20, 21, 23]);

export function newPred() { return { on: false, x: 0, z: 0, vx: 0, vz: 0, sx: 0, sz: 0, svx: 0, svz: 0, dx: 0, dz: 0 }; }

// guarda lo que dijo el anfitrión (llamar justo después de aplicar cada foto del partido)
export function predServer(pr, p, b) { pr.bx = b.x; pr.bz = b.z; pr.sx = p.x; pr.sz = p.z; pr.svx = p.vx; pr.svz = p.vz; if (!pr.on) { pr.x = p.x; pr.z = p.z; pr.vx = p.vx; pr.vz = p.vz; pr.on = true; } }

// un paso de 1/60 s. m: partido del invitado, me: índice, inp: teclas, rtt: ping en ms
export function predStep(pr, m, me, inp, rtt, dt) {
  const p = m.P[me];
  if (!p || !pr.on) return;
  if (m.slowT > 0) dt *= 0.4; // tiempo bala
  const pc = m.ph === 'play' ? TUNE.pace : 1, rdt = dt; dt *= pc; // mismo ritmo que el anfitrión
  const lead = Math.min(0.25, (rtt || 0) / 2000) * pc; // medio ping: dónde está ya en el anfitrión
  const sx = pr.sx + pr.svx * lead, sz = pr.sz + pr.svz * lead;
  let ix = inp.x || 0, iz = inp.z || 0; const mm = hyp(ix, iz);
  if (mm > 1) { ix /= mm; iz /= mm; }
  const b = m.ball, rivalBall = b.owner >= 0 && m.P[b.owner] && m.P[b.owner].t !== p.t;
  // cuando el juego te mueve solo (ayudas, presión con Shift) o estás en una acción especial, manda el anfitrión
  const conBalon = b.owner === me && m.ph === 'play'; // llevando el balón nadie te mueve solo: el frenazo también se ve al instante
  const auto = (mm < 0.15 && !conBalon) || (inp.sp && rivalBall) || m.ph !== 'play' || m.outI === me || estorba(m, p) || SERVER_ANIMS.has(p.anim) || (p.y || 0) > 0.02;
  if (auto) {
    const k = Math.min(1, dt * 12);
    pr.x += (sx - pr.x) * k; pr.z += (sz - pr.z) * k; pr.vx = pr.svx; pr.vz = pr.svz;
  } else {
    let speed = (inp.sp && p.stam > 0.03 ? TUNE.sprint : TUNE.jog) * statMul(p.at.pace) * (0.9 + 0.1 * p.stam);
    if (b.owner === me) speed *= 0.95;
    steer(pr, ix * speed, iz * speed, dt, { pace: p.at.pace, drib: p.at.drib, carrier: b.owner === me, human: true, stam: p.stam });
    const x0 = pr.x, z0 = pr.z; pr.x += pr.vx * dt; pr.z += pr.vz * dt; frenaBorde(m, p.t, pr, x0, z0);
    // corrección suave hacia el anfitrión; si se fue muy lejos, salto directo
    const ex = sx - pr.x, ez = sz - pr.z, e = hyp(ex, ez);
    if (e > 3) { pr.x = sx; pr.z = sz; }
    else { const k = Math.min(1, rdt * (e > 1.2 ? 6 : 2.5)); pr.x += ex * k; pr.z += ez * k; }
  }
  pr.dx = pr.x - pr.sx; pr.dz = pr.z - pr.sz;
}

// pone la posición predicha en el jugador (para dibujar). El balón pegado a tus pies se mueve contigo.
export function predApply(pr, m, me) {
  const p = m.P[me];
  if (!p || !pr.on) return;
  p.x = pr.x; p.z = pr.z; if (!SERVER_ANIMS.has(p.anim)) { p.vx = pr.vx; p.vz = pr.vz; } // las piernas van al paso de lo que ves
  if (hyp(pr.vx, pr.vz) > 0.5 && !SERVER_ANIMS.has(p.anim)) p.f = Math.atan2(pr.vz, pr.vx);
  if (m.ball.owner === me) { m.ball.x = pr.bx + pr.dx; m.ball.z = pr.bz + pr.dz; }
}
