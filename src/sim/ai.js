// Inteligencia de los bots. Nivel 1..10 (p.lv): reacción, puntería, decisiones y agresividad.
import { estorba } from './saque.js';
import { L, WD, GW, AREA_X, AREA_Z, clamp, hyp, adiff, sgOf } from './const.js';
import { keeperOf, homePos, inOwnArea, meetPoint, aerialPlan, landPoint, gkVel, porAlto } from './match.js';
import { TUNE, gkSkill } from './tune.js';
import { volar, alcance, rodar, tardaRueda } from './tiro.js';
const smartOn = (t) => TUNE.aiSmart === 1 || (TUNE.aiSmart === 2 && t === 0) || (TUNE.aiSmart === 3 && t === 1);

const goalX = (t) => sgOf(t) * L;
// estilo de juego del equipo (cada rival juega distinto)
const styleOf = (m, t) => (m.cfg && m.cfg.teams && m.cfg.teams[t] && m.cfg.teams[t].style) || '';
const ownX = (t) => -sgOf(t) * L;
// PERSONALIDAD de cada estilo (metros, mirando al arco rival)
//   zona: hasta dónde salen a marcar · dos: a qué distancia va también un segundo a presionar · espera: no salen a buscar al que la lleva hasta que pase esa línea
//   suelta: a esa distancia van dos al balón suelto
//   linea: cuánto suben (+) o bajan (-) los demás · contra: al robarla salen todos disparados unos segundos
const PERS = {
  'presión alta': { zona: 14, dos: 9, suelta: 9, linea: 4 },
  defensivo: { zona: -3, dos: 0, espera: -1, linea: -7 },
  contraataque: { zona: 0, dos: 0, espera: 7, linea: -4, contra: 6 },
}, NADA = { zona: 6, dos: 0, linea: 0 };
const pers = (m, t) => PERS[styleOf(m, t)] || NADA;
// el que se encierra espera atrás solo si no va perdiendo: si pierde, tiene que salir (así nadie le esconde el balón todo el partido)
const espera = (m, t, x) => { const q = pers(m, t); return q.espera != null && m.sc[t] >= m.sc[1 - t] && sgOf(t) * x > q.espera; };
// contragolpe: segundos desde que el equipo la recuperó
function saleContra(m, t) {
  const q = pers(m, t); if (!q.contra) return false; const o = m.ball.owner, T = o >= 0 ? m.P[o].t : -1, R = m._ctr || (m._ctr = { t: -1, at: -99 });
  if (T >= 0 && T !== R.t) { R.t = T; R.at = m.elapsed; } return R.t === t && m.elapsed - R.at < q.contra;
}

function setMove(p, tx, tz, sprint, stopDist = 0.6) {
  const dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz);
  if (d < stopDist || !Number.isFinite(d)) { p.in.x = 0; p.in.z = 0; p.in.sp = 0; return d; }
  p.in.x = dx / d; p.in.z = dz / d; p.in.sp = sprint && p.stam > 0.15 ? 1 : 0;
  p.ai.mt = [tx, tz, sprint, stopDist];
  return d;
}

// Orden de cercanía al balón por equipo (se calcula una vez por tick).
function ranking(m, t) {
  m._rk = m._rk || [{ tick: -1, list: [] }, { tick: -1, list: [] }];
  const R = m._rk[t];
  if (R.tick === m.tick) return R.list;
  const b = m.ball;
  const tx = b.x + b.vx * 0.3, tz = b.z + b.vz * 0.3;
  R.list = m.P.filter((q) => q.t === t && q.role !== 'POR' && q.stun <= 0)
    .map((q) => { let d = hyp(q.x - tx, q.z - tz); if (q.human && b.owner < 0) { const va = (q.vx * (tx - q.x) + q.vz * (tz - q.z)) / (d || 1); if (va > 1 || d < 1.5 || !(q.nova >= 0)) q.nova = m.elapsed; if (m.elapsed - q.nova > 0.6) d += 9; } else q.nova = m.elapsed; return { q, d: d - (R.first === q.i ? 0.8 : 0) }; }) // si el humano no va por el balón suelto, a los 0,75 s va un compañero // el que ya iba sigue yendo
    .sort((a, b2) => a.d - b2.d);
  R.tick = m.tick; R.first = R.list.length ? R.list[0].q.i : -1;
  return R.list;
}

function isChaser(m, p) {
  const list = ranking(m, p.t);
  if (!list.length) return false;
  const pt = m.ball.owner < 0 && m.ball.passTo >= 0 ? m.P[m.ball.passTo] : null; // pase a un compañero: va él, no dos
  if (pt && pt.t === p.t && pt !== p && pt.stun <= 0) { const e = list.find((k) => k.q === pt); if (e && !(list[0].q === p && list[0].d < 1.6 && e.d > 5)) return false; }
  if (list[0].q === p) return true;
  // segundo en llegar ayuda si el primero es humano (y está cerca del balón) o si defendemos en nuestro campo
  if (list[1] && list[1].q === p) {
    const b = m.ball, sg = sgOf(p.t);
    const c = b.owner >= 0 ? m.P[b.owner] : null, riv = !!c && c.t !== p.t; // con la pelota suelta o nuestra, uno solo va por ella: los demás a su puesto
    if (riv && list[0].q.human && list[0].d > 3.5 && list[1].d < 5) return true;
    if (riv && p.iq >= 7.5 && list[1].d < 4 && Math.abs(b.z) > WD - 7) return true; // los listos encierran entre dos contra la banda
    if (list[1].d < ((riv ? pers(m, p.t).dos : pers(m, p.t).suelta) || 0)) return true;
    if (sg * b.x < -L * 0.45 && list[1].d < 5) return true;
  }
  return false;
}

export function botThink(m, p, dt) {
  const b = m.ball, ai = p.ai, r = m.rng;
  const s = clamp((p.role === 'POR' ? p.lv : p.iq) / 10, 0.1, 1.1); // la cabeza (iq) va aparte del físico (lv): se puede ser modesto y no ser torpe
  // tiro en carga (se ve la carga en pantalla)
  if (ai.ch) {
    ai.ch.t -= dt;
    p.chg = 1; p.chgT = Math.min(1, p.chgT + dt / 0.9);
    if (b.owner !== p.i) { ai.ch = null; p.chg = 0; p.chgT = 0; return; }
    if (ai.ch.t <= 0) { p.intent = { k: 'shot', c: ai.ch.c, dir: ai.ch.dir, err: ai.ch.err }; p.chg = 0; p.chgT = 0; ai.ch = null; }
    return;
  }
  ai.t -= dt;
  if (ai.t > 0) return;
  ai.t = 0.08 + (1 - Math.min(1, s)) * 0.22 + r() * 0.05;
  p.press = 0; p.ai.look = 0;
  if (p.role === 'POR') { keeperThink(m, p, s); return; }
  const carrier = b.owner >= 0 ? m.P[b.owner] : null;
  if (carrier === p) { withBall(m, p, s); return; }
  if (!carrier && airPlay(m, p, s)) return;
  if (p.runT > 0 && p.runTo && (!carrier || carrier.t === p.t)) { setMove(p, p.runTo[0], p.runTo[1], true, 0.8); return; } // le pidieron que pique
  if (carrier && carrier.t === p.t) { shape(m, p, s, true); calm(p); p.ai.mtAt = m.elapsed; return; }
  if (isChaser(m, p) || (!carrier && b.passTo === p.i)) { chase(m, p, s, carrier); return; }
  // pase en el aire o rodando: el que no va a buscarlo sigue con lo que hacía (antes cambiaba de rumbo en cada pase y giraba como trompo)
  if (!carrier && p.ai.mt && m.elapsed - (p.ai.mtAt || 0) < 1.8) { const q = p.ai.mt; setMove(p, q[0], q[1], q[2], q[3]); calm(p); return; }
  const lt = !carrier && b.lastTouch >= 0 && m.P[b.lastTouch].t === p.t; // suelta pero la jugamos nosotros: no salir corriendo para atrás
  shape(m, p, s, lt); calm(p); if (carrier) p.ai.mtAt = m.elapsed;
}
// cerca de su sitio: pasos cortos y mirando el balón, como un jugador de verdad (no gira el cuerpo para cada pasito)
function calm(p) {
  if (p.in.sp || !p.ai.mt) return;
  const d = hyp(p.ai.mt[0] - p.x, p.ai.mt[1] - p.z); if (d > 4.5) return;
  p.ai.look = 1; const k = clamp(d / 3, 0.4, 0.8); p.in.x *= k; p.in.z *= k;
}

// BALÓN AÉREO: los 1-2 más cercanos de cada equipo van a disputarlo; el resto ataca/marca el área en los centros
function airPlay(m, p, s) {
  const b = m.ball, r = m.rng, sg = sgOf(p.t);
  if (p.aer) return true;
  if (!(b.y > 1.2 || b.vy > 3)) return false;
  const pl = aerialPlan(m, p, 1.2);
  if (pl) {
    const closer = m.P.filter((q) => q.t === p.t && q !== p && q.role !== 'POR' && hyp(q.x - pl.x, q.z - pl.z) < hyp(p.x - pl.x, p.z - pl.z) - 0.5).length;
    const rival = m.P.some((q) => q.t !== p.t && q.role !== 'POR' && hyp(q.x - pl.x, q.z - pl.z) < 3); // hay un rival bajo la pelota: a pelearla arriba
    if (closer < 1 && !(b.passTo === p.i && !rival) && (rival || r() < 0.35 + 0.6 * Math.min(1, s))) {
      const att = sg * pl.x > L * 0.3, def = sg * pl.x < -L * 0.2;
      p.aer = { mode: att ? 'shot' : def ? 'clear' : 'pass', exp: m.elapsed + 1.5, err: (r() - 0.5) * 2 * (1.1 - Math.min(1, s)) * 0.12 };
      return true;
    }
  }
  if (b.cross && m.elapsed - b.cross.at < 1.6) { // centro: a ocupar el área
    const lp = landPoint(b); if (!lp) return false;
    const gx = goalX(b.cross.t), mine = b.cross.t === p.t;
    if (Math.abs(lp[0] - p.x) + Math.abs(lp[1] - p.z) > 16 || (mine && p.role === 'DEF')) return false;
    const off = (p.s % 2 ? 1 : -1) * 1.6;
    setMove(p, mine ? lp[0] : lp[0] - Math.sign(gx) * 0.6, lp[1] + off, true, 0.3);
    return true;
  }
  return false;
}

/* ---------- portero ---------- */
function keeperThink(m, p, s) {
  const b = m.ball, r = m.rng, sg = sgOf(p.t), ox = ownX(p.t), A = p.ai, Q = gkSkill(p.lv);
  A.t = 0.05 + r() * 0.03; // mira la jugada seguido; lo que cambia con el nivel es cuánto tarda en reaccionar y cuánto se equivoca
  if (b.owner === p.i) {
    if (b.hold && (b.holdT < 0.7 + (1.1 - s) * 0.6 || (b.holdT < 3 && m.P.some((q) => estorba(m, q))))) { // espera a que los rivales salgan del área
      p.in.x = p.in.z = 0; return; }
    const q = bestPass(m, p, s, true);
    if (q && q.score > -1 && !(b.hold && b.holdT < 2.2 && q.d > 18 && Q.k > 0.4)) p.intent = { k: 'pass', target: q.q.i, long: porAlto(m, p, q.q, q.d), c: 0.5 };
    else if (b.hold && b.holdT < 2.4) { p.in.x = p.in.z = 0; } // nadie libre: aguanta el balón y espera
    else p.intent = { k: 'shot', c: 0.7, dir: despeja(m, p, sg) };
    return;
  }
  const carrier = b.owner >= 0 ? m.P[b.owner] : null, riv = carrier && carrier.t !== p.t;
  const opps = m.P.filter((q) => q.t !== p.t && q.stun <= 0 && !(q.outT > 0)), dOppTo = (x, z) => Math.min(99, ...opps.map((q) => hyp(q.x - x, q.z - z)));
  // error de ubicación y de cálculo: se queda fijo un rato (una idea equivocada, no un temblor)
  if (!(A.gkE > m.elapsed)) { A.gkE = m.elapsed + 1.4 + r(); A.ez = (r() + r() - 1) * Q.pos; A.eo = (r() + r() - 1) * Q.pos; A.et = (r() - 0.35) * Q.time; }
  const spd = hyp(b.vx, b.vz), shotOn = b.shot && b.lastTouch >= 0 && m.P[b.lastTouch].t !== p.t;

  // 1) CENTRO AL ÁREA: sale a cortarlo solo si cree que llega antes que el rival
  if (!carrier && b.cross && b.cross.t !== p.t && (b.y > 1.4 || b.vy > 2)) {
    const pl = aerialPlan(m, p, 1.2, 2.45);
    if (pl && Math.abs(pl.x - ox) < AREA_X && Math.abs(pl.z) < AREA_Z && hyp(pl.x - p.x, pl.z - p.z) < dOppTo(pl.x, pl.z) * (0.75 + 0.45 * Q.aggr) + 0.8 + A.et) { p.aer = { mode: 'gk', exp: m.elapsed + 1.3, err: 0 }; setMove(p, pl.x, pl.z, true, 0.15); return; }
  }
  // 2) BALÓN SUELTO (rebote o pase a la espalda): sale si gana la carrera; el bueno sale más lejos y calcula mejor
  if (!carrier && !(shotOn && spd > 12)) {
    const [mx, mz] = meetPoint(b, p), dMe = hyp(mx - p.x, mz - p.z), far = sg * (mx - ox);
    const box = far < AREA_X && Math.abs(mz) < 8;
    { // viene rodando solo hacia el área y no hay nadie cerca: la espera y la toma con las manos, en vez de salir a reventarla
      const lejos = sg * (b.x - ox), v = -sg * b.vx, e = AREA_X - 1.1, vt = hyp(b.vx, b.vz), te = b.y < 1 && lejos > e && lejos < e + 14 && v > 1 ? tardaRueda(vt, (lejos - e + 0.4) * vt / v, 1) : Infinity;
      if (te < 6) { const ze = b.z + b.vz * (lejos - e) / v; if (Math.abs(ze) < AREA_Z - 0.8 && dOppTo(ox + sg * e, ze) / 7.6 > te + 0.15 && dOppTo(mx, mz) > 3) { setMove(p, ox + sg * (e - 0.3), ze, hyp(ox + sg * e - p.x, ze - p.z) > 6.5 * te, 0.15); return; } }
    }
    if (far < AREA_X + 1 + 7 * Q.aggr && Math.abs(mz) < AREA_Z + 3 && !(b.passTo >= 0 && m.P[b.passTo].t === p.t && !box)) {
      const tMe = dMe / 7.2 + 0.06 + A.et, tOpp = dOppTo(mx, mz) / 7.6, dMate = Math.min(99, ...m.P.filter((q) => q.t === p.t && q !== p).map((q) => hyp(q.x - mx, q.z - mz)));
      const go = A.rush > m.elapsed && A.rushK === 1;
      if ((tMe < tOpp + (box ? 0.08 : -0.1) || go) && dMe < dMate + (box ? 2.5 : 0.5)) {
        if (!go) { A.rush = m.elapsed + 0.35; A.rushK = 1; } // decidido: no se arrepiente a medio camino
        setMove(p, mx, mz, true, 0.12);
        if (dMe < 2 && dMe > 0.8 && dOppTo(b.x, b.z) < 1.6 && b.y < 0.8 && r() < Q.k * 0.5) p.intent = { k: 'dive', dz: b.z - p.z, dur: 0.22 }; // se tira a los pies
        return;
      }
    }
  }
  // 3) TIRO AL ARCO
  if (b.shot && A.sh !== b.shot) { // lee cada tiro una sola vez
    A.sh = b.shot; let hid = 0;
    for (const q of m.P) if (q !== p && q.i !== b.shot.by && segDist(b.x, b.z, p.x, p.z, q.x, q.z) < 0.7) hid = 0.05; // le tapan la vista
    A.rt = Q.react * (0.5 + 0.85 * r()) + hid; // a veces la adivina, a veces llega tarde
    A.se = (r() + r() - 1) * Q.read; A.frozen = r() < Q.freeze;
  }
  const fresh = b.shot && m.elapsed - b.shot.t < (A.rt || 0.12);
  if (fresh && shotOn) { p.in.x = p.in.z = 0; return; } // plantado mientras lee
  if (b.vx * -sg > 4 && spd > 9 && !carrier) {
    const readK = b.shot ? clamp((m.elapsed - b.shot.t - 0.12) / 0.45, 0, 1) : 1; // la curva se lee tarde
    let px = b.x, pz = b.z, py = b.y, vy = b.vy, vx = b.vx, vz = b.vz, sp = b.spin * readK, tt = 0;
    if (b.shot && b.shot.vr) { const o = { x: px, y: py, z: pz, vx, vy, vz, spin: sp, top: b.top }; for (let i = 0; i < 60 && sg * (o.x - p.x) > 0; i++) { volar(o, 0.03); if (o.y < 0.3) { o.y = 0.3; o.vy = o.vy < -1.6 ? -o.vy * 0.6 : 0; } tt += 0.03; } px = o.x; py = o.y; pz = o.z; }
    else for (let i = 0; i < 60 && sg * (px - p.x) > 0; i++) {
      const h = 0.03;
      vy -= 22 * h; py += vy * h; if (py < 0.3) { py = 0.3; vy = vy < -1.6 ? -vy * 0.6 : 0; }
      if (py <= 0.31) { const o = { vx, vz }; rodar(o, h, 1); vx = o.vx; vz = o.vz; } else { const fr = Math.exp(-0.06 * h); vx *= fr; vz *= fr; }
      px += vx * h; pz += vz * h; tt += h;
      const nvx = vx + -vz * sp * 0.65 * h, nvz = vz + vx * sp * 0.65 * h; vx = nvx; vz = nvz; sp *= Math.exp(-0.45 * h);
    }
    const real = pz; pz += (A.se || 0) * clamp(tt / 0.35, 0.25, 1); // el error de cálculo se achica cuando el balón ya está encima
    const tz = clamp(pz, -(GW + 0.4), GW + 0.4);
    if (A.frozen && b.shot) { p.in.x = p.in.z = 0; return; }
    if (Math.abs(real) > GW + 1.1 || (b.shot && py > 3.4)) { setMove(p, p.x, clamp(tz, -GW, GW), false, 0.3); p.in.x *= 0.4; p.in.z *= 0.4; return; } // se va afuera: la acompaña con la vista
    // se tira en el momento justo y solo lo necesario: a la pelota llegan las manos, no pasa de largo
    const dz = Math.abs(tz - p.z), D = Math.max(0, dz - alcance(Math.min(2.4, py))), dv = gkVel(p);
    if (dz > 0.6 && Math.abs(pz) < GW + 0.6 && tt < 0.15 + D / dv) p.intent = { k: 'dive', dz: tz - p.z, dur: tt + 0.12, v: clamp(D / Math.max(0.08, tt - 0.05), 1.2, dv) };
    setMove(p, p.x, tz, false, 0.1);
    p.in.x *= 0.55 + 0.25 * Q.k; p.in.z *= 0.55 + 0.25 * Q.k; // paso lateral de arquero, no carrera
    return;
  }
  // 4) UBICARSE: en la bisectriz del ángulo que forman los dos palos con el balón
  const gx = sg * (b.x - ox), u1 = hyp(gx, GW - b.z) || 1, u2 = hyp(gx, -GW - b.z) || 1, dx = -gx / u1 - gx / u2, dzz = (GW - b.z) / u1 + (-GW - b.z) / u2;
  const dist = hyp(gx, b.z);
  let out = dist > 34 && !riv ? 1.5 + 3.5 * Q.aggr : dist > 20 ? 1.3 + 0.6 * Q.aggr : clamp(1.1 + (20 - dist) * 0.09, 1.1, 2.4);
  // el que lleva el balón puede tirar: plantado, sin regalar el globo
  const arma = riv && dist < 21 && (carrier.chg === 1 || (carrier.ai && carrier.ai.ch));
  // 5) MANO A MANO
  if (riv && gx > 0) {
    const cover = m.P.some((q) => q.t === p.t && q !== p && q.stun <= 0 && sg * (q.x - ox) < gx + 0.5 && segDist(b.x, b.z, ox, 0, q.x, q.z) < 2.6), dCar = hyp(b.x - p.x, b.z - p.z), loose = hyp(b.x - carrier.x, b.z - carrier.z);
    if (!cover && dist < 9 + 6 * Q.aggr) {
      if (arma && dCar > 2.4) { p.in.x = p.in.z = 0; return; } // va a patear: se planta y achica con el cuerpo
      const push = (loose > 1.0 || A.rush > m.elapsed) && Q.k + 0.25 > r() ? 1 : 0; // el buen momento para salir: cuando se le va larga
      if (push && !(A.rush > m.elapsed)) { A.rush = m.elapsed + 0.35; A.rushK = 2; }
      out = dist > 8 ? clamp(1.3 + (15 - dist) * (0.08 + 0.2 * Q.aggr), 1.3, 3) : clamp(dist * (0.22 + 0.2 * Q.aggr), 1.2, 3.4); // lejos no se regala: le harían la vaselina
      if (push && dist < 10) out = Math.max(out, Math.min(dist - 1, out + 2.4));
      if (dCar < 2 && (loose > 0.85 || dCar < 1.3) && r() < 0.06 + 0.22 * Q.k) { p.intent = { k: 'dive', dz: b.z - p.z, dur: 0.24 }; return; } // tapa abajo
    } else if (cover) out = Math.min(out, 1.9);
  }
  out = Math.max(0.7, Math.min(out + (A.eo || 0), Math.max(0.8, gx - 0.8)));
  const tx = ox + sg * out, k = clamp((gx - out) / Math.max(0.2, -dx), 0, 60);
  let tz = clamp(b.z + dzz * k + (A.ez || 0), -(GW - 0.35), GW - 0.35);
  if (gx < 3 && Math.abs(b.z) > GW) tz = Math.sign(b.z) * (GW - 0.6 - Q.pos * 0.4); // sin ángulo: pegado al primer palo
  const d = hyp(tx - p.x, tz - p.z);
  if (arma && d < 1) { p.in.x = p.in.z = 0; return; }
  setMove(p, tx, tz, d > 3.5, 0.18);
  if (d < 1.6) { p.in.x *= 0.6; p.in.z *= 0.6; } // pasos cortos para acomodarse
}

/* ---------- sin balón ---------- */
function chase(m, p, s, carrier) {
  const b = m.ball, r = m.rng, sg = sgOf(p.t);
  if (carrier && carrier.t !== p.t) {
    const ogx = ownX(p.t) - carrier.x, ogz = -carrier.z * 0.8, ogl = hyp(ogx, ogz) || 1, dc = hyp(carrier.x - p.x, carrier.z - p.z), goalSide = (p.x - carrier.x) * ogx + (p.z - carrier.z) * ogz > 0;
    if (dc > 3.2 && espera(m, p.t, carrier.x)) { // se queda parado delante, cerrando el camino, sin ir a buscarlo
      const lx = Math.min(sg * carrier.x - 4, pers(m, p.t).espera - 1); setMove(p, sg * lx, clamp(carrier.z * 0.6, -9, 9), Math.abs(sg * p.x - lx) > 6, 0.7); p.ai.look = 1; return;
    }
    const gap = goalSide && dc < 3 ? 0.75 : clamp(dc * 0.35, 0.9, 2.4), ld = clamp(dc / 9, 0.12, 0.55);
    const tx = carrier.x + carrier.vx * ld + ogx / ogl * gap, tz = carrier.z + carrier.vz * ld + ogz / ogl * gap;
    const d = Math.min(dc, setMove(p, tx, tz, true, 0.2)); if (goalSide && dc < 3.2) { p.ai.look = 1; }
    if (d < 4) p.press = 0.15 + 0.1 * s;
    // quite de pie: los buenos esperan el momento (de frente, o cuando el rival se pasa de velocidad)
    const db = hyp(b.x - p.x, b.z - p.z);
    if (db < 1.9 && p.cd.tackle <= 0 && !b.hold) {
      const ax = p.x - carrier.x, az = p.z - carrier.z, ad = hyp(ax, az) || 1;
      const front = (ax * Math.cos(carrier.f) + az * Math.sin(carrier.f)) / ad;
      const good = front > -0.2 || carrier.sprinting;
      const tricked = carrier.fakeT > 0 || carrier.dodge > 0 || carrier.shield > 0;
      const want = (good && !(tricked && r() < Math.min(1, s)) ? 0.18 + 0.32 * Math.min(1, s) : 0.06 * (1.1 - Math.min(1, s))) * 0.8;
      if (r() < want * (carrier.human ? 0.6 : 1)) { p.intent = { k: 'tackle' }; return; }
    }
    const des = ((p.x - carrier.x) * Math.cos(carrier.f) + (p.z - carrier.z) * Math.sin(carrier.f)) / (dc || 1), eng = carrier.fakeT > 0 || carrier.dodge > 0 || carrier.shield > 0; // nunca se barre por detrás ni durante un regate
    if (d < 2.6 && p.cd.slide <= 0 && !b.hold && des > -0.25 && !eng && r() < (carrier.human ? 0.45 : 1) * (0.06 + 0.1 * Math.min(1, s))) {
      p.intent = { k: 'slide', ang: Math.atan2(b.z - p.z, b.x - p.x) };
    }
    return;
  }
  // balón suelto
  const d0 = hyp(b.x - p.x, b.z - p.z);
  const lead = clamp(d0 / 8, 0, 0.9);
  const tx = b.x + b.vx * lead, tz = b.z + b.vz * lead;
  setMove(p, tx, tz, d0 > 2.5, 0.1);
  const dg = hyp(goalX(p.t) - p.x, p.z);
  if (d0 < 2.2 && b.y > 0.9 && b.y < 2.4 && dg < 18 && r() < 0.35 * s) p.intent = { k: 'volley' };
  else if (d0 > 1.4 && d0 < 3.4 && b.y > 0.4 && b.y < 1.25 && dg < 12 && hyp(b.vx, b.vz) > 4 && r() < 0.15 * s) p.intent = { k: 'dhead' };
}

function shape(m, p, s, ours) {
  const b = m.ball, sg = sgOf(p.t);
  const [hx, hz] = homePos(p.t, p.s);
  let tx = hx + b.x * 0.5 + (ours ? sg * 6 : -sg * 2);
  let tz = hz * (ours ? 1.1 : 0.8) + b.z * 0.35;
  const lim = { DEF: [-(L - 4), L * 0.15], MED: [-(L - 8), L * 0.55], DEL: [-(L * 0.3), L - 4] }[p.role] || [-(L - 4), L - 4];
  const sty = styleOf(m, p.t);
  if (!ours) tx += sg * pers(m, p.t).linea;
  if (ours && sty === 'por bandas' && p.role === 'MED') tz = Math.sign(hz || 1) * Math.max(Math.abs(tz), 11);
  if (!ours && sty === 'contraataque' && p.role === 'DEL') tx = sg * 4; // queda arriba, listo para salir
  tx = sg * clamp(sg * tx, lim[0], lim[1]);
  if (ours && p.role === 'DEL' && sg * b.x > -5) { tx = sg * (L - 7); tz = clamp(b.z * 0.4 + (p.z > 0 ? 2 : -2), -8, 8); }
  // ATACAR EL ÁREA: compañero abierto por la banda en campo rival → uno al primer palo y otro al segundo
  if (ours && b.owner >= 0 && p.role !== 'DEF') {
    const c = m.P[b.owner];
    if (c !== p && Math.abs(c.z) > WD - 9 && sg * c.x > L * 0.2) {
      const side = Math.sign(c.z) || 1, near = p.role === 'DEL' || (p.s === 2 && !m.P.some((q) => q.t === p.t && q.role === 'DEL' && q !== c));
      tx = sg * (L - (near ? 4.5 : 6.5)); tz = near ? side * 1.6 : -side * 2.2;
      tz = clamp(tz, -(WD - 1.5), WD - 1.5); setMove(p, tx, tz, true, 0.6); return;
    }
  }
  if (ours && smartOn(p.t) && !TUNE.noSup && b.owner >= 0 && m.P[b.owner].t === p.t && m.P[b.owner] !== p && !(p.role !== 'DEF' && Math.abs(m.P[b.owner].z) > WD - 9 && sg * m.P[b.owner].x > L * 0.2)) { smartSupport(m, p); return; }
  if (!ours && smartOn(p.t) && !TUNE.noDef && b.owner >= 0 && m.P[b.owner].t !== p.t && smartDefend(m, p, s)) return;
  if (!ours && p.role === 'DEF') {
    // marcar al atacante más adelantado del rival que no lleva el balón
    let tgt = null, best = 1e9;
    for (const o of m.P) {
      if (o.t === p.t || o.role === 'POR' || o.i === b.owner || o.outT > 0) continue;
      const adv = -sg * o.x; // cuanto más cerca de nuestra portería, más peligro
      if (sg * o.x < 2 && -adv < best) { best = -adv; tgt = o; }
    }
    if (tgt) { tx = tgt.x - sg * 1.8; tz = tgt.z * 0.85; }
  }
  if (ours) {
    // desmarque: alejarse del rival más cercano
    let near = null, nd = 1e9;
    for (const o of m.P) { if (o.t === p.t) continue; const d = hyp(o.x - tx, o.z - tz); if (d < nd) { nd = d; near = o; } }
    if (near && nd < 3) tz += (tz >= near.z ? 1 : -1) * (3 - nd);
  }
  tz = clamp(tz, -(WD - 1.5), WD - 1.5);
  const d = hyp(tx - p.x, tz - p.z);
  setMove(p, tx, tz, d > 8, 0.8);
}

/* ---------- con balón ---------- */
function bestPass(m, p, s, keeper) {
  const sg = sgOf(p.t), ctr = saleContra(m, p.t);
  let best = null;
  for (const q of m.P) {
    if (q.t !== p.t || q === p || q.stun > 0) continue;
    if (keeper && q.role === 'POR') continue;
    const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz);
    if (d < 4 || d > 34) continue;
    let open = 9, blocked = 0, tapa = false;
    for (const o of m.P) {
      if (o.t === p.t) continue;
      open = Math.min(open, hyp(o.x - q.x, o.z - q.z));
      const ox = o.x - p.x, oz = o.z - p.z, pr = (ox * dx + oz * dz) / (d * d);
      if (pr > 0.05 && pr < 1) { const px = p.x + dx * pr - o.x, pz = p.z + dz * pr - o.z; const h = hyp(px, pz); if (h < 1.4) blocked++; if (keeper && h < 3 && pr * d < 14) { blocked += 2; tapa = true; } } // el arquero no saca por donde un rival puede cortarla
    }
    const progress = sg * (q.x - p.x);
    const sty = styleOf(m, p.t), styB = sty === 'toque corto' ? (d > 16 ? -1.5 : 0.6) : sty === 'pelotazo' ? (d > 18 ? 1.6 : -0.3) : ctr ? progress * 0.16 : sty === 'contraataque' ? progress * 0.06 : 0;
    const score = styB + progress * 0.15 + Math.min(open, 6) * 0.4 - blocked * (d > 18 && !keeper ? 0.6 : 2) - d * 0.03 + (q.human ? 1.2 : 0) + (q.call > 0 ? 3 : 0) + (m.rng() - 0.5) * (1.2 - Math.min(1, s));
    if (tapa && m.ball.hold) continue; // con el balón en las manos, nunca se lo tira al rival que espera en el borde
    if (!best || score > best.score) best = { q, score, d };
  }
  return best;
}
// despeje del arquero: hacia el frente, por el lado más lejos de los rivales que esperan cerca
function despeja(m, p, sg) {
  let mejor = 0, pt = -1e9;
  for (let a = -1; a <= 1.01; a += 0.2) { const dx = Math.cos(a) * sg, dz = Math.sin(a); let lib = 6; for (const o of m.P) { if (o.t === p.t || o.outT > 0) continue; const ox = o.x - p.x, oz = o.z - p.z, al = ox * dx + oz * dz; if (al > 0 && al < 13) lib = Math.min(lib, Math.abs(ox * dz - oz * dx)); } const s = lib - Math.abs(a) * 1.2; if (s > pt) { pt = s; mejor = a; } }
  return Math.atan2(Math.sin(mejor), Math.cos(mejor) * sg);
}

function withBall(m, p, s) {
  const b = m.ball, r = m.rng, sg = sgOf(p.t);
  const gx = goalX(p.t), dg = hyp(gx - p.x, p.z);
  let od = 1e9, front = 0;
  for (const o of m.P) {
    if (o.t === p.t) continue;
    const d = hyp(o.x - p.x, o.z - p.z);
    od = Math.min(od, d);
    if (d < 4 && sg * (o.x - p.x) > 0) front++;
  }
  // 0) un humano pide el balón (S sin balón): se lo damos ya, salvo que estemos solos frente al arco
  // pared: el humano me la pasó y salió corriendo hacia adelante → devolvérsela al primer toque
  const w = m.wall;
  if (w && w.to === p.i) {
    const q = m.P[w.by], sp = hyp(q.vx, q.vz), fwd = sg * q.vx > 1.5;
    if (q.stun <= 0 && (q.call > 0 || (sp > 4.5 && fwd))) {
      m.wall = null; q.call = 0;
      p.intent = { k: 'pass', target: q.i, long: porAlto(m, p, q, hyp(q.x - p.x, q.z - p.z)), c: 0.5, lead: true };
      return;
    }
  }
  const caller = m.P.find((q) => q.t === p.t && q !== p && q.human && q.call > 0 && q.stun <= 0);
  if (caller && !(dg < 9 && front === 0)) {
    const d = hyp(caller.x - p.x, caller.z - p.z);
    caller.call = 0;
    p.intent = { k: 'pass', target: caller.i, long: porAlto(m, p, caller, d), c: 0.5, lead: hyp(caller.vx, caller.vz) > 4 };
    return;
  }
  // 1b) centrar desde la banda si hay compañeros en el área
  if (Math.abs(p.z) > WD - 9 && sg * p.x > L * 0.25 && dg > 7) {
    const inBox = m.P.filter((q) => q.t === p.t && q !== p && q.role !== 'POR' && Math.abs(q.x - gx) < AREA_X + 6 && Math.abs(q.z) < AREA_Z + 2).length;
    if (inBox && r() < 0.55 + 0.4 * Math.min(1, s)) { p.intent = { k: 'pass', long: true, c: r() < 0.4 ? 0.8 : 0.4, cross: true }; return; }
  }
  // 1) tirar
  const shootRange = 12 + 9 * Math.min(1, s) + (smartOn(p.t) ? 4 : 0);
  const lane = front === 0 || dg < 12 || (od < 2.2 && dg < shootRange);
  let shotBlocked = false;
  if (smartOn(p.t) && dg < shootRange) for (const o of m.P) if (o.t !== p.t && alive(o) && o.role !== 'POR' && hyp(o.x - p.x, o.z - p.z) < dg && segDist(p.x, p.z, gx, 0, o.x, o.z) < 1.2) { shotBlocked = true; break; }
  if (shotBlocked && dg > 5) { // tiro tapado: si hay un compañero mejor ubicado, asistirlo
    const q2 = m.P.filter((q) => q.t === p.t && q !== p && q.role !== 'POR' && q.stun <= 0 && alive(q) && hyp(gx - q.x, q.z) < dg - 1 && !m.P.some((o) => o.t !== p.t && alive(o) && (hyp(o.x - q.x, o.z - q.z) < 2.2 || segDist(p.x, p.z, q.x, q.z, o.x, o.z) < 1.3))).sort((a, z) => hyp(gx - a.x, a.z) - hyp(gx - z.x, z.z))[0];
    if (q2 && r() < 0.8) { p.intent = { k: 'pass', target: q2.i, long: false, c: 0.5, thru: false }; return; }
  }
  if (dg < shootRange && Math.abs(p.z) < 14 && lane && r() < 0.75) {
    const kk = keeperOf(m, 1 - p.t);
    const aimZ = (kk.z > 0 ? -1 : 1) * GW * (0.5 + 0.3 * Math.min(1, s));
    const dir = Math.atan2(aimZ - p.z, gx - p.x);
    const c = 0.86 + r() * 0.07; // los tiros siempre fuertes (como los del humano)
    p.ai.ch = { t: 0.18 + r() * 0.12, c, dir, err: (1 - Math.min(1, p.lv / 10)) * 0.08 };
    p.in.x = Math.cos(dir) * 0.4; p.in.z = Math.sin(dir) * 0.4; p.in.sp = 0;
    return;
  }
  // 2) pasar
  const bp = bestPass(m, p, s, false);
  if (bp) {
    const pressured = od < 2.4;
    const callWant = bp.q.call > 0 && r() < 0.8;
    const sale = sg * (bp.q.x - p.x) > 5 && saleContra(m, p.t), thr = pressured ? 0.2 : sale ? 1.4 : 2.4 + (dg < 16 ? 1.5 : 0); // de contra, el pase hacia adelante sale enseguida
    if (callWant || (bp.score > thr && r() < (sale ? 0.9 : 0.35 + 0.4 * Math.min(1, s)))) {
      const fwd = sg * (bp.q.x - p.x) > 4 && sg * bp.q.x < L - 8 && bp.q.role !== 'DEF';
      p.intent = { k: 'pass', target: bp.q.i, long: porAlto(m, p, bp.q, bp.d), c: 0.5, thru: fwd && r() < (sale ? 0.6 : TUNE.xThru && smartOn(p.t) ? 0.3 + 0.2 * Math.min(1, s) : 0.1 + 0.15 * Math.min(1, s)) };
      return;
    }
  }
  // 2b) (IA con noción) rodeado por 2 o más: soltarla al mejor compañero libre antes de perderla
  if (smartOn(p.t) && !TUNE.noPas && front >= 2 && od < 3.2) {
    const bp2 = bestPass(m, p, s, false);
    if (bp2 && bp2.score > -0.8) { p.intent = { k: 'pass', target: bp2.q.i, long: porAlto(m, p, bp2.q, bp2.d), c: 0.5 }; return; }
  }
  // 3) regatear hacia la portería
  let dx = gx - p.x, dz = clamp(p.z * 0.5, -6, 6) - p.z;
  if (p.role === 'MED' && Math.abs(p.z) > 6 && sg * p.x > -2 && sg * p.x < L - 6) dz = Math.sign(p.z) * (WD - 3) - p.z; // el volante va por la banda a centrar
  const dn = hyp(dx, dz) || 1; dx /= dn; dz /= dn;
  if (smartOn(p.t) && !TUNE.noDrb && !(p.role === 'MED' && Math.abs(p.z) > 6 && sg * p.x > -2 && sg * p.x < L - 6)) { const sa = smartDribbleDir(m, p); if (sa != null) { dx = Math.cos(sa); dz = Math.sin(sa); } }
  else for (const o of m.P) {
    if (o.t === p.t) continue;
    const ox = o.x - p.x, oz = o.z - p.z, d = hyp(ox, oz);
    if (d > 5 || d < 0.01) continue;
    const ahead = (ox * dx + oz * dz) / d;
    if (ahead < 0) continue;
    const side = -ox * dz + oz * dx >= 0 ? -1 : 1; // esquivar hacia el lado contrario
    const w = (5 - d) / 5 * 1.2;
    dx += -dz * side * w; dz += dx * side * w;
  }
  if (Math.abs(p.z) > WD - 2) dz -= Math.sign(p.z) * 0.8;
  const n = hyp(dx, dz) || 1;
  p.in.x = dx / n; p.in.z = dz / n;
  p.in.sp = (front === 0 || (front < 2 && saleContra(m, p.t))) && p.stam > 0.3 ? 1 : 0;
  if (od < 2.6 && front > 0 && m.elapsed > (p.ai.drAt || 0) && r() < 0.1 + 0.2 * Math.min(1, s)) {
    p.ai.drAt = m.elapsed + 5.5 - 2 * Math.min(1, s) + r() * 2; // un regate de vez en cuando, no uno tras otro
    const k = r();
    p.intent = { k: 'drib', type: k < 0.3 ? 'fake' : k < 0.4 ? 'bici' : k < 0.66 ? 'elas' : k < 0.8 ? 'front' : 'spin' };
  }
  // despejar si está presionado cerca de su portería
  if (sg * p.x < -(L - 9) && od < 2 && !p.intent) {
    p.intent = { k: 'shot', c: 0.8, dir: Math.atan2(-p.z * 0.2, sg) };
  }
}

/* ---------- IA con noción de fútbol (se enciende con TUNE.aiSmart) ---------- */
const segDist = (ax, az, bx, bz, px, pz) => { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1); return hyp(ax + dx * t - px, az + dz * t - pz); };
const alive = (q) => !(q.outT > 0);

// ZONA DE CADA PUESTO cuando la pelota es nuestra (metros, mirando al arco rival). Se mueve con la pelota, pero nadie deja su puesto.
//   defensa: atrás y al otro lado, para que siempre haya un pase seguro · volantes: abiertos, uno por banda · delantero: arriba, entre los defensas
function zone(p, bx, bz, hz) {
  if (p.role === 'DEF') return [clamp(bx - 10, -(L - 7), 5), clamp(-bz * 0.3, -5, 5)];
  if (p.role === 'DEL') return [clamp(bx + 12, 1, L - 6.5), clamp(-bz * 0.45, -6, 6)];
  const sd = Math.sign(hz) || 1, same = bz * sd > 3; return [clamp(bx + (same ? 6 : 2), -(L - 11), L - 8), sd * (same ? 12.5 : 10.5)];
}
// APOYO: dentro de su zona busca el hueco con la línea de pase limpia. Cuanto más listo (iq), más seguido lo busca y mejor lo elige.
function smartSupport(m, p) {
  const b = m.ball, sg = sgOf(p.t), c = m.P[b.owner], iq = p.iq, A = p.ai;
  const opp = m.P.filter((q) => q.t !== p.t && q.role !== 'POR' && alive(q));
  const lane = (x, z) => { let k = 9; for (const o of opp) k = Math.min(k, segDist(c.x, c.z, x, z, o.x, o.z)); return k; };
  const ctr = p.role !== 'DEF' && saleContra(m, p.t);
  // DESMARQUE a la espalda (desde listo medio): el de arriba pica cuando el que la lleva levanta la cabeza
  if (iq >= 5.5 && p.role !== 'DEF' && m.elapsed > (A.runAt || 0)) {
    A.runAt = m.elapsed + 2.2 - 0.12 * iq + m.rng();
    const last = Math.max(...opp.map((o) => sg * o.x), -L), free = !opp.some((o) => hyp(o.x - c.x, o.z - c.z) < 1.8), x = Math.min(L - 5, sg * p.x + 9);
    if (free && sg * p.x > last - 5 && sg * p.x < L - 10 && sg * c.x > -L * 0.5 && !m.P.some((q) => q.t === p.t && q !== p && q.runT > 0) && m.rng() < 0.12 + 0.07 * (iq - 5) + (ctr ? 0.45 : 0)) { let bz2 = p.z, bs = -9; for (const d of [-5, 0, 5]) { const z = clamp(p.z + d, -(WD - 2), WD - 2), v = Math.min(5, lane(sg * x, z)); if (v > bs) { bs = v; bz2 = z; } } p.runT = 1.7; p.runTo = [sg * x, bz2]; A.sup = null; return; }
  }
  if (A.sup && m.elapsed < (A.supT || 0) && !(ctr && !A.ctr)) { const q = A.sup, d = hyp(q[0] - p.x, q[1] - p.z); setMove(p, q[0], q[1], d > (ctr ? 2 : 5), 0.7); return; } // ya eligió: va
  const [, hz] = homePos(p.t, p.s), Z = zone(p, sg * c.x, c.z, hz * 1), sty = styleOf(m, p.t), ax = sg * (Z[0] + (ctr ? 8 : { 'presión alta': 2, defensivo: -3, contraataque: 2 }[sty] || 0)), az = Z[1] * (sty === 'por bandas' ? 1.3 : sty === 'toque corto' ? 0.85 : 1), fine = 0.5 + 0.06 * iq; // homePos ya viene del lado que toca
  let best = null;
  for (const dx of [-5, -2.5, 0, 2.5, 5]) for (const dz of [-5, -2.5, 0, 2.5, 5]) {
    const x = clamp(ax + dx, -(L - 3), L - 3), z = clamp(az + dz, -(WD - 1.8), WD - 1.8), dc = hyp(x - c.x, z - c.z);
    let open = 7; for (const o of opp) open = Math.min(open, hyp(o.x - x, o.z - z));
    let sc = Math.min(2.6, lane(x, z)) * 1.7 * fine + open * 0.32 * fine - hyp(dx, dz) * 0.13 - hyp(x - p.x, z - p.z) * 0.05;
    if (dc < 8) sc -= (8 - dc) * 1.1; else if (dc > (sty === 'toque corto' ? 13 : 20)) sc -= (dc - (sty === 'toque corto' ? 13 : 20)) * 0.25; // ni encima del que la lleva ni perdido
    for (const q of m.P) { if (q.t !== p.t || q === p || q === c || q.role === 'POR' || !alive(q)) continue; const T = !q.human && q.ai.sup ? q.ai.sup : [q.x, q.z], d = hyp(T[0] - x, T[1] - z); if (d < 8) sc -= (8 - d) * 0.4;
      const an = Math.abs(adiff(Math.atan2(T[1] - c.z, T[0] - c.x), Math.atan2(z - c.z, x - c.x))); if (an < 0.5) sc -= (0.5 - an) * 2.4; } // cada uno ofrece un pase distinto
    if (A.sup && hyp(x - A.sup[0], z - A.sup[1]) < 2.6) sc += 1.6; // no cambiar de idea cada rato
    if (!best || sc > best.sc) best = { sc, x, z };
  }
  A.sup = [best.x, best.z]; A.ctr = ctr; A.supT = m.elapsed + (ctr ? 0.6 : 1.5 - 0.07 * iq);
  const d = hyp(best.x - p.x, best.z - p.z); setMove(p, best.x, best.z, d > 5, 0.7);
}

// DEFENSA: marcar al hombre por el lado del arco (tapando el pase) y cubrir al que presiona
function smartDefend(m, p, s) {
  const b = m.ball, sg = sgOf(p.t), c = m.P[b.owner], ox = ownX(p.t);
  if (p.role === 'POR') return false;
  m._df = m._df || [{ tick: -1 }, { tick: -1 }];
  let D = m._df[p.t];
  if (D.tick !== m.tick) {
    D = m._df[p.t] = { tick: m.tick, mark: new Map(), cover: null };
    const chaser = ranking(m, p.t)[0] && ranking(m, p.t)[0].q;
    const ct = styleOf(m, p.t) === 'contraataque' && sg * c.x > -L * 0.35, mates = m.P.filter((q) => q.t === p.t && q.role !== 'POR' && q !== chaser && alive(q) && !(ct && q.role === 'DEL')); // el delantero del contragolpe no baja a marcar salvo que el arco peligre
    const atk = m.P.filter((q) => q.t !== p.t && q !== c && q.role !== 'POR' && alive(q) && sg * q.x < pers(m, p.t).zona) // los que están en zona de peligro
      .sort((a, z) => (sg * a.x + hyp(a.x - c.x, a.z - c.z) * 0.15) - (sg * z.x + hyp(z.x - c.x, z.z - c.z) * 0.15));
    const free = new Set(mates);
    for (const o of atk) {
      let bm = null, bd = 1e9; for (const q of free) { const d = hyp(q.x - o.x, q.z - o.z); if (d < bd) { bd = d; bm = q; } }
      if (bm && bd < 22) { D.mark.set(bm, o); free.delete(bm); }
    }
    let bm = null, bd = 1e9; for (const q of free) { const d = hyp(q.x - c.x, q.z - c.z); if (d < bd) { bd = d; bm = q; } }
    D.cover = bm;
  }
  if (D.cover === p && espera(m, p.t, c.x)) return false; // esperando atrás, el que cubre guarda su sitio en vez de salir
  const o = D.mark.get(p);
  if (o) { // al hombre, del lado del arco y un poco hacia el balón
    const gx = ox - o.x, gz = -o.z, gl = hyp(gx, gz) || 1, cx = c.x - o.x, cz = c.z - o.z, cl = hyp(cx, cz) || 1;
    // con poca cabeza marca de lejos y tapando el arco; con mucha, encima y tapando el pase
    const k = clamp((p.iq - 3) / 6.5, 0, 1), gap = (sg * o.x < -L * 0.25 ? 2.4 : 3.6) - 1.4 * k, cut = 0.1 + 0.7 * k;
    const tx = o.x + gx / gl * gap + cx / cl * cut, tz = o.z + gz / gl * gap * 0.5 + cz / cl * cut;
    setMove(p, tx, clamp(tz, -(WD - 1.5), WD - 1.5), hyp(tx - p.x, tz - p.z) > 5, 0.6); return true;
  }
  if (D.cover === p) { // cobertura: detrás del que presiona, en diagonal, para cerrar el pase y recoger el rebote
    const gx = ox - c.x, gz = -c.z, gl = hyp(gx, gz) || 1;
    const cv = sg * c.x < -L * 0.3 ? 3.2 : 5, tx = c.x + gx / gl * cv, tz = c.z + gz / gl * cv + (p.z >= c.z ? 1 : -1) * (cv > 4 ? 1.8 : 0.7); // cerca del arco se cierra y tapa el tiro
    setMove(p, tx, clamp(tz, -(WD - 1.5), WD - 1.5), hyp(tx - p.x, tz - p.z) > 5, 0.7); return true;
  }
  return false;
}

// con balón: elegir el rumbo menos poblado hacia adelante (en vez de solo esquivar de a uno)
function smartDribbleDir(m, p) {
  const sg = sgOf(p.t), gx = goalX(p.t), opp = m.P.filter((q) => q.t !== p.t && alive(q));
  let best = null;
  for (let k = -4; k <= 4; k++) {
    const a = Math.atan2(clamp(p.z * 0.5, -6, 6) - p.z, gx - p.x) + k * 0.38, ex = p.x + Math.cos(a) * 6, ez = p.z + Math.sin(a) * 6;
    if (Math.abs(ez) > WD - 1.5 || Math.abs(ex) > L - 1) continue;
    let sc = sg * Math.cos(a) * 3.2 - Math.abs(k) * 0.12;
    for (const o of opp) { const d = segDist(p.x, p.z, ex, ez, o.x, o.z); if (d < 3) sc -= (3 - d) * 1.4; }
    if (!best || sc > best.sc) best = { sc, a };
  }
  return best ? best.a : null;
}
