// Predicción local para invitados: tu jugador responde al instante en tu pantalla
// y se va corrigiendo suave hacia lo que dice el anfitrión (que sigue mandando).
import { L, WD, clamp, hyp, statMul, steer } from '../sim/const.js';
import { llevaBalon, rodeaArco } from '../sim/match.js';
import { TUNE } from '../sim/tune.js';
import { estorba, frenaBorde } from '../sim/saque.js';

// animaciones en las que manda el anfitrión (barrida, caída, estirada, regate con impulso...)
const SERVER_ANIMS = new Set([3, 4, 5, 6, 7, 9, 10, 11, 14, 15, 16, 19, 20, 21, 23]);

export function newPred() { return { on: false, x: 0, z: 0, vx: 0, vz: 0, sx: 0, sz: 0, svx: 0, svz: 0, dx: 0, dz: 0, bo: null, yo: {}, vb: null }; }

// guarda lo que dijo el anfitrión (llamar justo después de aplicar cada foto del partido)
export function predServer(pr, p, b, late = 0) { pr.ed = late / 1000; pr.bx = b.x; pr.bz = b.z; pr.bvx = b.vx; pr.bvz = b.vz; pr.mal = 0; pr.sx = p.x; pr.sz = p.z; pr.svx = p.vx; pr.svz = p.vz; if (!pr.on) { pr.x = p.x; pr.z = p.z; pr.vx = p.vx; pr.vz = p.vz; pr.on = true; } }

// un paso de 1/60 s. m: partido del invitado, me: índice, inp: teclas, rtt: ping en ms
export function predStep(pr, m, me, inp, rtt, dt) {
  const p = m.P[me];
  if (!p || !pr.on) return;
  { // LA PATADA EMPIEZA YA: al soltar tiro o pase, la pierna sale en tu pantalla mientras la orden viaja al anfitrión
    const s = inp.sh ? 1 : inp.pa ? 2 : 0; pr.pat = m.ball.owner === me ? Math.max(0, (pr.pat || 0) - dt) : 0; if (pr.tec && !s && m.ball.owner === me && !m.ball.hold && m.ph === 'play' && m.pkView < 0 && !m.fkSetup) pr.pat = Math.min(0.45, 0.16 + (rtt || 0) / 1000); pr.tec = s;
  }
  if (m.slowT > 0) dt *= 0.4; // tiempo bala
  const pc = m.ph === 'play' ? TUNE.pace : 1, rdt = dt; dt *= pc; // mismo ritmo que el anfitrión
  pr.ed = Math.min(0.15, (pr.ed || 0) + rdt); const lead = Math.min(0.3, (rtt || 0) / 2000 + pr.ed) * pc; // medio ping: dónde está ya en el anfitrión
  const sx = clamp(pr.sx + pr.svx * lead, -(L + 0.3), L + 0.3), sz = clamp(pr.sz + pr.svz * lead, -(WD - 0.2), WD - 0.2);
  let ix = inp.x || 0, iz = inp.z || 0; const mm = hyp(ix, iz);
  if (mm > 1) { ix /= mm; iz /= mm; }
  const b = m.ball, rivalBall = b.owner >= 0 && m.P[b.owner] && m.P[b.owner].t !== p.t;
  // cuando el juego te mueve solo (ayudas, presión con Shift) o estás en una acción especial, manda el anfitrión
  const conBalon = b.owner === me && m.ph === 'play'; // llevando el balón nadie te mueve solo: el frenazo también se ve al instante
  const auto = (mm < 0.15 && !conBalon) || (inp.sp && rivalBall) || m.ph !== 'play' || m.pkView >= 0 || m.fkSetup || m.fkI === me || m.outI === me || estorba(m, p) || SERVER_ANIMS.has(p.anim) || (p.y || 0) > 0.02;
  if (auto) {
    const k = Math.min(1, dt * 12);
    pr.x += (sx - pr.x) * k; pr.z += (sz - pr.z) * k; pr.vx = pr.svx; pr.vz = pr.svz;
  } else {
    const cg = b.owner === me && !b.hold ? (inp.sh ? 1 : inp.pa ? 2 : 0) : 0; // cargando tiro o pase se corre más lento, igual que en el anfitrión
    let speed = (inp.sp && p.stam > 0.03 && !cg ? TUNE.sprint : TUNE.jog) * statMul(p.at.pace) * (0.9 + 0.1 * p.stam);
    if (cg) speed *= cg === 2 ? 0.9 : 0.75;
    if (b.owner === me) speed *= 0.95;
    steer(pr, ix * speed, iz * speed, dt, { pace: p.at.pace, drib: p.at.drib, carrier: b.owner === me, human: true, stam: p.stam, phys: p.at.phys });
    const x0 = pr.x, z0 = pr.z; pr.x = clamp(pr.x + pr.vx * dt, -(L + 0.3), L + 0.3); pr.z = clamp(pr.z + pr.vz * dt, -(WD - 0.2), WD - 0.2); frenaBorde(m, p.t, pr, x0, z0); rodeaArco(pr);
    // corrección suave hacia el anfitrión; si se fue muy lejos, salto directo
    const ex = sx - pr.x, ez = sz - pr.z, e = hyp(ex, ez);
    if (e > 3) { pr.x = sx; pr.z = sz; }
    else { const k = Math.min(1, rdt * (e > 1.2 ? 6 : 2.5)); pr.x += ex * k; pr.z += ez * k; }
  }
  pr.dx = pr.x - pr.sx; pr.dz = pr.z - pr.sz;
  miBalon(pr, m, me, inp, dt);
}

// TU BALÓN, EN TU PC: mientras lo llevas se mueve con las mismas reglas del partido y con tu jugador de ahora, no con el de hace un rato.
// Lo que diga el anfitrión lo va corrigiendo de a poco (comparando dónde está el balón respecto a cada jugador). En regates y saques manda el anfitrión.
function miBalon(pr, m, me, inp, dt) {
  const p = m.P[me], b = m.ball; if (b.owner !== me || b.hold || m.ph !== 'play' || m.pkView >= 0 || m.fkSetup || SERVER_ANIMS.has(p.anim)) { pr.bo = null; return; }
  const y = pr.yo; let o = pr.bo; if (!o) { const v = pr.vb; o = pr.bo = v && hyp(v.x - pr.x, v.z - pr.z) < 2 ? { x: v.x, z: v.z, vx: b.vx, vz: b.vz } : { x: pr.bx + pr.dx, z: pr.bz + pr.dz, vx: b.vx, vz: b.vz }; Object.assign(y, { touchT: 0, ctrlT: 0.2, touchK: 0, flkT: 0 }); }
  const v = hyp(pr.vx, pr.vz); Object.assign(y, { x: pr.x, z: pr.z, vx: pr.vx, vz: pr.vz, y: 0, f: v > 0.5 ? Math.atan2(pr.vz, pr.vx) : p.f, in: inp, at: p.at, i: me, t: p.t, human: true, role: p.role, chg: p.chg, armT: 0, spinT: 0, fakeT: 0, dashT: 0, goT: 0, shAuto: p.anim === 22, sprinting: !!(inp.sp && p.stam > 0.03 && !p.chg && hyp(inp.x || 0, inp.z || 0) > 0.1) });
  y.ctrlT = Math.max(0, y.ctrlT - dt); llevaBalon(m, y, o, dt, true);
  const rx = (pr.bx - pr.sx) - (o.x - pr.x), rz = (pr.bz - pr.sz) - (o.z - pr.z), e = hyp(rx, rz), k = Math.min(1, dt * (e > 1.5 ? 7 : 1.2)); o.x = clamp(o.x + rx * k, -L, L); o.z = clamp(o.z + rz * k, -WD, WD);
}

// pone la posición predicha en el jugador (para dibujar). El balón pegado a tus pies se mueve contigo.
export function predApply(pr, m, me) {
  const p = m.P[me];
  if (!p || !pr.on) return;
  if (pr.pat > 0 && m.ball.owner === me && (p.anim === 0 || (p.anim === 1 && p.chg))) { p.anim = 1; p.chg = 0; }
  p.x = pr.x; p.z = pr.z; if (!SERVER_ANIMS.has(p.anim)) { p.vx = pr.vx; p.vz = pr.vz; } // las piernas van al paso de lo que ves
  if (hyp(pr.vx, pr.vz) > 0.5 && !SERVER_ANIMS.has(p.anim)) p.f = Math.atan2(pr.vz, pr.vx);
  if (m.ball.owner === me) { const o = pr.bo; if (o) { m.ball.x = o.x; m.ball.z = o.z; m.ball.vx = o.vx; m.ball.vz = o.vz; } else { m.ball.x = pr.bx + pr.dx; m.ball.z = pr.bz + pr.dz; } }
}
