// Simulación de un partido 5 vs 5. Pura: no usa DOM, three.js ni Math.random (usa m.rng con semilla).
import {
  L, WD, GW, GHT, GD, BR, PRD, AREA_X, AREA_Z, GRAV, ROLES, HOME,
  clamp, hyp, adiff, fin, makeRng, statMul, steer, sgOf, setFlip, sideFlip } from './const.js';
import { botThink } from './ai.js';
import { choqueFifa, recobra } from './cuerpo.js';
import { rodar, tardaRueda, fuerzaRueda, rebota, penAlto, PEN_RUN, volar, apuntar, frenaRed, cruce, vuelco, alza, alcance, ATRAS } from './tiro.js';
import { TUNE, gkSkill } from './tune.js';
import { cierra, estorba, salida, frenaBorde } from './saque.js';
import { drillInit, drillSet, drillGo, drillGoal, drillStep } from './drill.js';
import { tandaInit, tandaGo, tandaStep, tandaGoal, tandaOn } from './tanda.js';

export const PH = { KICK: 'kick', PLAY: 'play', GOAL: 'goal', HALF: 'half', END: 'end', DOG: 'dog' };
const hsh = (n) => { n = (n ^ 0x5bd1e995) >>> 0; n = Math.imul(n ^ (n >>> 15), 2246822519) >>> 0; n = Math.imul(n ^ (n >>> 13), 3266489917) >>> 0; return (n ^ (n >>> 16)) >>> 0; };
const EV_DEF = { inv: 45, dog: 22, light: 30, drone: 22, fan: 26, vr: 22, dt: 40, vuvu: 15, fight: 14, err: 4, gp: 30, gf: 30 };
// SUCESOS POR CATEGORÍA (cfg.lvl = 0 a 6): en el barrio pasa de todo; arriba ya hay VAR, seguridad y mejor árbitro. Sin cfg.lvl (partido rápido) sale de todo.
// inv: % de partidos con intruso; dog/light/drone/fan: cuánto pesa cada uno; lo demás en %
export const EV_LVL = [
  { inv: 65, dog: 50, light: 40, drone: 0, fan: 25, vr: 0, dt: 45, vuvu: 30, fight: 16, err: 5, gp: 45, gf: 35 },
  { inv: 50, dog: 18, light: 18, drone: 35, fan: 30, vr: 0, dt: 40, vuvu: 20, fight: 14, err: 4, gp: 35, gf: 30 },
  { inv: 28, dog: 0, light: 0, drone: 40, fan: 40, vr: 28, dt: 32, vuvu: 8, fight: 12, err: 3, gp: 18, gf: 20 },
  { inv: 14, dog: 0, light: 0, drone: 30, fan: 50, vr: 35, dt: 25, vuvu: 0, fight: 10, err: 2, gp: 10, gf: 12 },
  { inv: 8, dog: 0, light: 0, drone: 0, fan: 1, vr: 40, dt: 20, vuvu: 0, fight: 8, err: 1, gp: 5, gf: 8 },
  { inv: 0, dog: 0, light: 0, drone: 0, fan: 0, vr: 45, dt: 12, vuvu: 0, fight: 5, err: 0, gp: 0, gf: 0 },
];
export const evOf = (cfg) => (Number.isInteger(cfg && cfg.lvl) ? EV_LVL[clamp(cfg.lvl, 0, EV_LVL.length - 1)] : EV_DEF);
const TIMERS = ['biciT', 'flkT', 'goT', 'stun', 'slow', 'dodge', 'shield', 'kcd', 'steal', 'fakeT', 'dashT', 'spinT', 'slideT', 'recT', 'kickT', 'chilT', 'diveT', 'press', 'call', 'tackleT', 'hdT', 'dhT', 'ctrlT', 'scT', 'stbT', 'thrT', 'runT', 'downT', 'slipT', 'armT'];
// CANCHAS: cómo pica y rueda el balón en cada una (tierra y arena frenan y pican raro; la sintética y el cemento corren)
const SURFS = {
  tierra: { rest: 0.5, fric: 1.22, air: 0.06, bump: 0.45 }, barrio: { rest: 0.68, fric: 0.95, air: 0.06, bump: 0 },
  playa: { rest: 0.36, fric: 1.45, air: 0.06, bump: 0.25 }, calle: { rest: 0.74, fric: 0.9, air: 0.06, bump: 0 },
  altura: { rest: 0.62, fric: 1.0, air: 0.045, bump: 0, alt: 1 },
};
const SURF0 = { rest: 0.6, fric: 1.05, air: 0.06, bump: 0 };
export const surfOf = (m) => SURFS[m.cfg && m.cfg.venue && m.cfg.venue.type] || SURF0;
export const PGRAV = 20, HEAD = 1.95;           // gravedad de los jugadores al saltar, altura de la frente
export const jumpV = (p) => 4.6 + clamp(p.at.phys, 0, 99) / 100 * 1.4;
const histAt = (p) => { const n = Math.round((p.lag || 0) * 60); return n > 0 && p.hist && p.hist.length ? p.hist[Math.max(0, p.hist.length - 1 - n)] : null; };

export function botStats(lv) {
  const s = clamp(Math.round(34 + 6.2 * lv), 30, 99);
  const v = clamp(Math.round(45 + 3 * lv), 40, 76); // la velocidad sube menos: el rival bueno juega mejor, no corre como moto
  return { pace: v, shot: s, pass: Math.max(s, 52), drib: Math.max(s, 48), def: s, phys: s, gk: s };
}

const emptyIn = () => ({ x: 0, z: 0, sp: 0, sh: 0, pa: 0, dr: 0, shN: 0, paN: 0, drN: 0, ruN: 0 });

function mkPlayer(i, t, s, info, teamLv) {
  const lv = info.lv ?? teamLv;
  return {
    i, t, s, role: ROLES[s], human: !!info.human, ctl: info.ctl ?? null, star: !!info.star, celeb: info.look && Number.isInteger(info.look.celeb) ? clamp(info.look.celeb, 0, 30) : 0,
    name: [...String(info.name || 'BOT')].slice(0, 20).join(''), num: info.num ?? [1, 4, 8, 10, 9][s], look: info.look || null,
    at: info.stats ? { ...botStats(lv), ...info.stats } : botStats(lv), lv, iq: clamp(info.iq ?? 3.4 + 0.62 * lv, 3, 9.8),
    x: 0, z: 0, vx: 0, vz: 0, f: t === 0 ? 0 : Math.PI,
    stam: 1, cd: { fake: 0, elas: 0, spin: 0, slide: 0, tackle: 0, shoulder: 0, cano: 0, som: 0, stop: 0 }, biciT: 0, flkT: 0, goT: 0, shAuto: false,
    stun: 0, slow: 0, dodge: 0, shield: 0, kcd: 0, steal: 0, fakeT: 0, dashT: 0, dx: 0, dz: 0, spinT: 0,
    slideT: 0, recT: 0, kickT: 0, chilT: 0, diveT: 0, press: 0, call: 0, tackleT: 0, tkDone: false,
    y: 0, vy: 0, hdT: 0, dhT: 0, ctrlT: 0, ctrlK: 0, scT: 0, stbT: 0, thrT: 0, runT: 0, runTo: null, aer: null, buf: null, lag: 0, fw: 0, hist: [], jockey: false,
    chg: 0, chgT: 0, armT: 0, arm: null, armF: null, prs: 0, lastLat: 1, sprinting: false, runPh: 0, anim: 0,
    in: emptyIn(), prev: emptyIn(), intent: null, ai: { t: 0, ch: null },
    rec: { g: 0, a: 0, sv: 0, sh: 0, ps: 0, pc: 0, tk: 0 }, outT: 0,
  };
}

// cfg = { teams:[{name, short, lv, colors, players:[info x5]} x2], half:segundos, knockout:bool, seed }
export function createMatch(cfg) {
  const seed = (cfg.seed ?? 12345) >>> 0;
  const m = {
    cfg: { half: 150, knockout: false, ...cfg, seed }, seed, rng: makeRng(seed),
    P: [], ball: { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, top: 0, cross: null, owner: -1, hold: false, holdT: 0, noPick: 0, lastTouch: -1, passTo: -1, passT: 0, shot: null },
    ph: PH.KICK, time: 0, half: 1, sc: [0, 0], kc: 0, gT: 0, hT: 0, celeb: -1, conceder: 0,
    golden: false, goldenT: 0, pens: null, result: null, ev: [], tick: 0, elapsed: 0,
    lastPass: null, wd: { x: 0, z: 0, t: 0 },
    dog: null, dogDone: false, refErr: 0,
    slowT: 0, lastChil: -99, kinds: {},
  };
  m.surf = surfOf(m);
  // perrito: 40% de los partidos, en un momento al azar (sin gastar el rng del partido)
  const EV = evOf(m.cfg);
  { const h = hsh(seed + 77); m.dogAt = h % 100 < EV.inv ? m.cfg.half * (0.35 + (hsh(seed + 91) % 100) / 100 * 1.2) : -1;
    const lt = m.cfg.night ? EV.light : 0; let h2 = (hsh(seed + 333) % 100) / 100 * (lt + EV.dog + EV.drone + EV.fan); m.invKind = (h2 -= lt) < 0 ? 'blackout' : (h2 -= EV.dog) < 0 ? 'dog' : (h2 -= EV.drone) < 0 ? 'drone' : 'fan'; }
  // VAR de broma (tras un gol) y tarjeta al DT: independientes del perro/dron
  { const h3 = hsh(seed + 555) % 100, h4 = hsh(seed + 777) % 100; m.dtAt = h3 < EV.dt ? m.cfg.half * (0.3 + (hsh(seed + 801) % 100) / 100 * 1.3) : -1; m.dtDone = false; m.dtTeam = h4 & 1; m.varN = 0; m.varT = 0; }
  m.vuvu = hsh(seed + 5) % 100 < EV.vuvu; // vuvuzela loca
  m.wet = m.cfg.weather === 'rain'; m.rainAt2 = m.cfg.weather !== 'rain' && m.cfg.weather !== 'fog' && hsh(seed + 9) % 100 < 18; // aguacero en el 2º tiempo
  m.gf = null; m.gfDone = false; m.fight = null; m.fights = 0; m.gpDone = 0;
  for (let t = 0; t < 2; t++) {
    const tm = cfg.teams[t];
    for (let s = 0; s < 5; s++) m.P.push(mkPlayer(t * 5 + s, t, s, (tm.players && tm.players[s]) || {}, tm.lv ?? 5));
  }
  return m;
}

const emit = (m, e) => { m.ev.push(e); if (m.ev.length > 300) m.ev.splice(0, m.ev.length - 300); };
const opp = (m, p) => m.P.filter((q) => q.t !== p.t);
const goalX = (t) => sgOf(t) * L;   // portería que ataca el equipo t (cambia en el 2º tiempo)
const ownX = (t) => -sgOf(t) * L;
export const keeperOf = (m, t) => m.P[t * 5];
// quién está pateando un penal ahora (-1 si nadie); sirve en anfitrión e invitados
export const penaltyTaker = (m) => (m.fk && m.fk.pen ? m.fk.i : m.pkView ?? -1);

export function homePos(t, s) {
  const sg = sgOf(t);
  return [HOME[s][0] * sg, HOME[s][1] * sg];
}

function resetPlayer(p) {
  for (const k of TIMERS) p[k] = 0;
  for (const k in p.cd) p.cd[k] = 0;
  p.vx = p.vz = 0; p.chg = 0; p.chgT = 0; p.intent = null; p.ai.ch = null; p.sprinting = false;
  p.y = 0; p.vy = 0; p.aer = null; p.buf = null; p.ctrlK = 0; p.jockey = false; p.arm = null; p.armF = null; p.slQ = 0;
  p.f = sgOf(p.t) > 0 ? 0 : Math.PI;
}

const koPos = (p, team) => { const [hx, hz] = homePos(p.t, p.s); return p.s === 4 ? [-sgOf(p.t) * (p.t === team ? 0.9 : 5.5), 0] : [sgOf(p.t) > 0 ? Math.min(hx, -1.2) : Math.max(hx, 1.2), hz]; };
export function kickoff(m, team) {
  setFlip(sideFlip(m));
  m.ph = PH.KICK; m.kc = 1.8; m.celeb = -1; m.fk = null; m.wall = null; m.koTeam = team; m.out = null; m.fight = null; m.gs = null; m.quiet = m.elapsed + 5; // recién sacado no entra ningún intruso
  for (const p of m.P) {
    resetPlayer(p);
    [p.x, p.z] = koPos(p, team);
  }
  const k = m.P[team * 5 + 4];
  const b = m.ball;
  Object.assign(b, { x: k.x + Math.cos(k.f) * 0.8, y: BR, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, top: 0, cross: null, owner: k.i, hold: false, holdT: 0, noPick: 0, lastTouch: k.i, passTo: -1, passT: 0, shot: null });
  m.slowT = 0;
  m.wd = { x: b.x, z: b.z, t: 0 };
}

export function startMatch(m) {
  m.sc = Array.isArray(m.cfg.sc0) ? [m.cfg.sc0[0] | 0, m.cfg.sc0[1] | 0] : [0, 0]; m.time = m.cfg.half; m.half = 1; m.golden = false; m.pens = null; m.tanda = null; m.swp = null; m.result = null; m.elapsed = 0;
  kickoff(m, 0);
  if (m.cfg.drill) { drillInit(m); if (m.drill) drillSet(m); }
  emit(m, { k: 'whistle' });
}

// ventaja en la llave: suma lo de la ida si este partido es la vuelta
const globalDif = (m) => m.sc[0] - m.sc[1] + (m.cfg.ida ? (m.cfg.ida[0] | 0) - (m.cfg.ida[1] | 0) : 0);
function finish(m) {
  if (m.ph === PH.END) return;
  m.ph = PH.END;
  const gd = globalDif(m); let winner = gd > 0 ? 0 : gd < 0 ? 1 : -1; // en la vuelta de una llave gana el que pasa
  if (winner < 0 && m.pens) winner = m.pens.sc[0] > m.pens.sc[1] ? 0 : 1;
  m.celeb = winner;
  let mvp = null, best = -1;
  for (const p of m.P) {
    const r = p.rec;
    const sc = r.g * 3 + r.a * 2 + r.sv * 1.5 + r.tk * 0.6 + r.pc * 0.12 + (p.t === winner ? 1 : 0) + (p.human ? 0.01 : 0);
    if (sc > best) { best = sc; mvp = p.i; }
  }
  m.result = { dog: !!m.dogDone && (m.invKind || 'dog') === 'dog', fan: !!m.dogDone && m.invKind === 'fan', varN: m.varN | 0, dtCard: m.dtDone ? m.dtTeam : -1, fightN: m.fights | 0, vuvu: !!m.vuvu, grandpa: m.gpDone > 0, gf_name: m.gfName || null, refErr: m.refErr | 0, sc: [...m.sc], pens: m.pens, winner, mvp, recs: m.P.map((p) => ({ name: p.name, t: p.t, human: p.human, ctl: p.ctl, ...p.rec })) };
  emit(m, { k: 'whistle' }); emit(m, { k: 'end', winner });
}

function penalties(m) {
  const r = m.rng, sc = [0, 0], seq = [];
  const shooters = (t) => m.P.filter((p) => p.t === t && p.role !== 'POR').sort((a, b) => b.at.shot - a.at.shot);
  const S = [shooters(0), shooters(1)];
  for (let round = 0; round < 30; round++) {
    for (let t = 0; t < 2; t++) {
      const sh = S[t][round % S[t].length], gk = keeperOf(m, 1 - t);
      const pGoal = clamp(0.74 + (sh.at.shot - gk.at.gk) / 300, 0.45, 0.92);
      const ok = r() < pGoal; if (ok) sc[t]++;
      seq.push({ t, name: sh.name, ok });
    }
    if (round >= 4 && sc[0] !== sc[1]) break;
    if (round < 4) { // definido antes de las 5 series
      const left = 4 - round;
      if (sc[0] > sc[1] + left || sc[1] > sc[0] + left) break;
    }
  }
  if (sc[0] === sc[1]) sc[r() < 0.5 ? 0 : 1]++; // nunca bucle infinito
  m.pens = { sc, seq };
  emit(m, { k: 'pens', sc, seq });
}

function goal(m, team) {
  if (m.ph !== PH.PLAY) return;
  if (m.tanda) { tandaGoal(m, team); return; }
  const b = m.ball;
  m.sc[team]++; m.ph = PH.GOAL; m.gs = 'fest'; m.gst = GO_T.fest; m.gq = []; m.celeb = team; m.conceder = 1 - team; if (!m.drill) m.slowT = 1; // el gol se ve un segundo en cámara lenta, como en la beta
  let sc = b.lastTouch >= 0 ? m.P[b.lastTouch] : null;
  const LS = m.lastSh; if (sc && sc.t !== team && LS && m.P[LS.i] && m.P[LS.i].t === team && m.elapsed - LS.t < 3) sc = m.P[LS.i]; // rozó en un rival o en el arquero: el gol es del que remató
  let scorer = null, assist = null, own = false;
  m.festI = -1;
  if (sc && sc.t === team) {
    scorer = sc; m.festI = sc.i; m.festT = [clamp(sc.x, -(L - 5), L - 5), (sc.z >= 0 ? 1 : -1) * (WD - 4.2)]; if (hyp(m.festT[0] - sc.x, m.festT[1] - sc.z) < 4) m.festT = [clamp(sc.x - Math.sign(sc.x) * 6, -(L - 5), L - 5), m.festT[1]]; sc.rec.g++;
    const lp = m.lastPass;
    if (lp && (lp.to === sc.i || (lp.cross && m.elapsed - lp.t < 5)) && lp.by !== sc.i && m.elapsed - lp.t < 10 && m.P[lp.by].t === team) { assist = m.P[lp.by]; assist.rec.a++; }
  } else own = true;
  const kd = b.shot && b.shot.kd ? b.shot.kd : 'pie'; m.kinds[kd] = (m.kinds[kd] || 0) + 1;
  emit(m, { k: 'goal', team, kd, scorer: scorer ? scorer.i : -1, name: scorer ? scorer.name : 'AUTOGOL', assist: assist ? assist.i : -1, own, sc: m.sc.slice() });
  // lo que sigue al gol va en fila, una cosa a la vez: festejo → VAR → novia o abuelito → repetición → todos a su sitio → saque
  const EV = evOf(m.cfg);
  if (!own && m.varN < 2 && !m.golden && hsh(m.seed + m.tick * 13 + 7) % 100 < EV.vr) { m.varN++; m.gq.push('var'); }
  if (scorer && scorer.human && !m.gfDone && !m.golden && hsh(m.seed + m.tick * 3 + scorer.i) % 100 < EV.gf) { m.gfDone = true; m.gfName = scorer.name; m.gfI = scorer.i; m.gq.push('gf'); }
  else if (team === 0 && m.gpDone < 2 && hsh(m.seed + m.tick * 5) % 100 < EV.gp) { m.gpDone++; m.gq.push('gp'); }
  m.gq.push('rep', 'back'); m.gT = m.gst + m.gq.reduce((a, k) => a + GO_T[k], 0);
  if (m.drill) drillGoal(m, team);
}
export const GO_T = { fest: 6, var: 3.4, gf: 5, gp: 3.4, rep: 0.12, back: 3 };
// siguiente cosa después del gol
function goalNext(m) {
  m.varT = 0; m.gf = null;
  const s = m.gs = (m.gq && m.gq.shift()) || 'fin'; m.gst = GO_T[s] || 0; m.gT = m.gst + (m.gq || []).reduce((a, k) => a + GO_T[k], 0);
  if (s === 'fin') kickoff(m, m.conceder);
  else if (s === 'var') { m.varT = 2.9; emit(m, { k: 'var' }); emit(m, { k: 'msg', s: '📺 VAR: revisando el gol…', t: -1 }); }
  else if (s === 'gf') { m.gf = { i: m.gfI, t: 0 }; emit(m, { k: 'gf', i: m.gfI }); }
  else if (s === 'gp') emit(m, { k: 'grandpa' });
  else if (s === 'rep') emit(m, { k: 'rep' });
  else if (s === 'back') { // se acabó el festejo: cada uno trota a su sitio y el balón va al medio
    m.celeb = -1; const b = m.ball; b.x = b.z = b.vx = b.vy = b.vz = b.spin = b.top = 0; b.y = BR; b.owner = -1; b.shot = null;
  }
}

/* ---------------- acciones ---------------- */
function inputDir(p) {
  const m = hyp(p.in.x, p.in.z);
  return m > 0.15 ? Math.atan2(p.in.z, p.in.x) : p.f;
}

export const SHOT_C = 0.9; // tiros de los bots
const TOQUE = 0.3, PRIMERA = 0.62; // fuerza del toque corto y del tiro de primera de los humanos
// NADIE PATEA A SU PROPIO ARCO SIN QUERER: si el tiro o el pase iría a nuestra portería, sale hacia adelante
function noOwn(m, p, a) {
  const gx = ownX(p.t), dx = gx - p.x, sg = -Math.sign(gx), kp = p.role === 'POR' && (m.ball.hold || inOwnArea(p));
  if (kp) return Math.cos(a) * sg > 0.3 ? a : Math.atan2((Math.sin(a) >= 0 ? 1 : -1) * 0.95, sg * 0.31);
  if (Math.cos(a) * sg >= 0 || Math.abs(dx) > 18) return a;
  return Math.abs(p.z + Math.tan(a) * dx) < GW + 1.6 ? Math.atan2(Math.sin(a) >= 0 ? 0.8 : -0.8, sg * 0.6) : a;
}
export function doShot(m, p, c, opts = {}) {
  const b = m.ball, r = m.rng;
  const holdKick = b.hold && b.owner === p.i;
  const d = hyp(b.x - p.x, b.z - p.z);
  // BALÓN EN EL AIRE: según la altura y hacia dónde miras sale cabezazo, chilena, tijera o volea
  let aerial = null;
  if (opts.volley && b.owner < 0) {
    const gx0 = goalX(p.t), ang0 = Math.atan2(-p.z, gx0 - p.x), back = Math.abs(adiff(p.f, ang0));
    const att = Math.sign(gx0) * p.x > 0;
    const chilOk = p.human || (p.lv >= 6 && m.elapsed - m.lastChil > 25);
    if ((back > 1.9 || opts.forceChil) && b.y >= 1.2 && b.y < 2.3 + (p.y || 0) && att && chilOk && d < 2.0) aerial = 'chil';
    else if (b.y > 1.45) {
      const mode = att ? 'shot' : 'clear';
      if (doHeader(m, p, mode)) return true;
      p.aer = { mode, exp: m.elapsed + 1.2, err: 0 }; // no llega todavía: va a buscarla
      return false;
    }
    else if (back > 0.9 && b.y >= 0.6 && att && d < 1.9) aerial = 'tij';
  }
  p.kickT = 0.3; p.kcd = 0.35;
  if (!holdKick && !opts.volley && (d > 1.8 || b.y > 1.6)) { emit(m, { k: 'whiff' }); return false; }
  if (opts.volley && (d > 2.5 || b.y - (p.y || 0) > 2.6)) { emit(m, { k: 'whiff' }); return false; }
  let a0 = noOwn(m, p, opts.dir ?? inputDir(p));
  const gx = goalX(p.t);
  const dg = hyp(gx - p.x, p.z);
  let sp, vy, spin = 0, kind = 1, ty = 1;
  const rl = !opts.clear && !(m.fk && !m.fk.pen); if (p.human && !opts.clear && (!rl || holdKick || p.role === 'POR')) c = opts.low ? SHOT_C : clamp(0.6 + (c - TOQUE) / (1 - TOQUE) * 0.4, 0.6, 1); // tiro libre y saque del arquero: misma fuerza de siempre
  const pw = p.human ? c : c * 0.75; // rl = vuelo real, el de la beta (los tiros libres siguen pasando la barrera como antes)
  const kk = keeperOf(m, 1 - p.t);
  if (holdKick || (p.role === 'POR' && dg > 32)) {
    sp = 15 + 13 * c; vy = 7 + 4 * c; kind = 4;
  } else {
    // AUTOAPUNTADO (humanos): en campo rival y a menos de ~5 cuadros (20 m) del arco, si pateas
    // mirando de costado el tiro igual va al arco (no se aplica si pateas hacia atrás).
    {
      const ang0 = Math.atan2(-p.z, gx - p.x), df0 = adiff(ang0, a0);
      if (p.human && !opts.dir && Math.sign(gx) * p.x > 0 && Math.abs(gx - p.x) < 20 && Math.abs(df0) >= 1.05 && Math.abs(df0) < 2.4) a0 = ang0;
    }
    // Puntería con flechas: recto = donde apuntas; diagonal = a la esquina de ese lado.
    const ang = Math.atan2(-p.z, gx - p.x), df = adiff(ang, a0);
    if (Math.abs(df) < 1.05) {
      const dxg = gx - p.x;
      const cs = Math.cos(a0);
      const zAt = Math.abs(cs) > 0.05 && Math.sign(cs) === Math.sign(dxg) ? p.z + Math.tan(a0) * dxg : (Math.sin(a0) >= 0 ? 99 : -99);
      if (Math.abs(zAt) > GW - 0.55) {
        const tzc = Math.sign(zAt) * (GW - 0.6);
        a0 = Math.atan2(tzc - p.z, dxg);
      }
    }
    const kOff = Math.abs(kk.x - ownX(kk.t));
    const nearK = hyp(kk.x - p.x, kk.z - p.z) < 7.5 && dg < 16; // arquero cerca: la elevada es picadita
    if (opts.volley) {
      sp = 26; kind = aerial === 'chil' ? 5 : aerial === 'tij' ? 9 : 6;
      if (aerial) { const tz = (kk.z > 0 ? -1 : 1) * (GW - 0.8) * (0.45 + r() * 0.55); a0 = Math.atan2(tz - p.z, gx - p.x); }
      const T = Math.max(0.15, dg / sp); vy = clamp((1.0 - b.y) / T + 0.5 * GRAV * T, -4, 5); if (rl) { sp = kind === 5 ? 31 : 35; ty = 0.5 + 1.2 * r(); }
    }
    else if (opts.lift && !rl) { kind = 2; }
    else if (!p.human && kOff > 3.8 && dg > 11 && c > 0.35 && !kk.human) { kind = 2; }
    else if (!p.human && kOff > 3.8 && dg > 11 && c > 0.35 && kk.human && kOff > 6) { kind = 2; }
    else if (rl && opts.lift && kOff > 7 && dg > 11 && !(kk.outT > 0)) { kind = 2; } // arquero muy salido: vaselina
    else if (Math.abs(p.z) > GW + 4.5 && dg < 24) { kind = 3; }
    const sm = 0.9 + p.at.shot / 600;
    if (kind === 1) {
      sp = (11 + 23 * c) * sm; vy = 0.8 + 3.2 * c; const far = opts.clear ? 0 : clamp((dg - 18) / 9, 0, 1); if (rl) { sp = (17 + 15 * pw) * 1.15 / TUNE.pace * sm; ty = p.human ? 0.25 + 1.75 * pw ** 1.7 : 0.3 + 1.5 * r(); } if (rl && m.fk && m.fk.pen) { sp = (17 + 6 * m.fk.c) * (0.95 + p.at.shot / 1500); ty = penAlto(m.fk.c); } sp *= 1 - 0.25 * far; // de muy lejos llega sin fuerza y sin ayuda: hay que acercarse
      // AYUDA AL TIRO: si apuntas hacia el arco, el tiro busca el palo lejos del arquero
      const dxg = gx - p.x, ang = Math.atan2(-p.z, dxg);
      if (Math.abs(adiff(ang, a0)) < 1.05 && Math.abs(dxg) > 2 && Math.sign(Math.cos(a0)) === Math.sign(dxg)) {
        let tz = p.z + Math.tan(a0) * dxg;
        tz = clamp(tz, -(GW - 0.6), GW - 0.6);
        const help = m.fk && m.fk.pen ? 0 : (p.human ? 0.85 : 0.45 + 0.4 * Math.min(1, p.lv / 10)) * (1 - far); // en el penal va adonde apuntas
        if (Math.abs(tz - kk.z) < 1.6 && r() < help) tz = (kk.z > 0 ? -1 : 1) * (GW - 0.6) * (0.75 + r() * 0.25);
        a0 = Math.atan2(tz - p.z, dxg);
        // CURVA (rosca): de media distancia, a veces el balón sale por fuera y se cierra al palo
        const curveP = p.human ? 0.6 : 0.3 + p.at.shot / 400;
        if (dg > 8 && Math.abs(p.z) < Math.abs(dxg) * 1.3 && Math.abs(tz) > 1.2 && r() < curveP) {
          const side = Math.sign(tz), D = 1.1 + Math.min(1, dg / 20) * 0.9;
          const T = dg / sp, k = 0.5 * sp * 0.65 * T * T; // desplazamiento lateral por unidad de efecto
          const sAbs = clamp(D / Math.max(0.2, k), 0, 1.8);
          if (!rl) a0 = Math.atan2(tz + side * D - p.z, dxg);
          spin = -side * Math.sign(dxg) * sAbs;
          kind = 7;
        }
      }
    }
    else if (kind === 2) { sp = (8 + 13 * c) * sm; vy = 6 + 5.5 * c;
      if (p.human && !opts.clear && dg < 22 && !(m.fk && !m.fk.pen)) { const T = dg / sp * 1.04, gE = GRAV - 0.9 * 0.16 * sp; vy = Math.min(vy, (1.75 - b.y + 0.5 * gE * T * T) / T); } } // fuerte y elevado, pero que baje al ángulo y no a la tribuna
    else if (kind === 3) {
      sp = (13 + 17 * c) * sm; vy = 1 + 2.2 * c;
      const sgn = p.z >= 0 ? 1 : -1, off = sgn * (p.t === 1 ? -1 : 1);
      a0 = Math.atan2(-sgn * (GW - 0.9) - p.z, gx - p.x); // rosca al segundo palo
      if (rl) { sp = (17 + 15 * pw) * 0.97 / TUNE.pace * sm; ty = p.human ? 0.25 + 1.75 * pw ** 1.7 : 0.3 + 1.5 * r(); const T = dg / sp; spin = -off * clamp(1.6 / Math.max(0.2, 0.325 * sp * T * T), 0, 1.2); } else { a0 += off * 0.34; spin = -off * 1.0; }
    }
    // PICADITA: el arquero salió encima y vienes tranquilo → se la picas por arriba
    const kdist = hyp(kk.x - p.x, kk.z - p.z);
    if ((kind === 1 || kind === 7) && !(m.fk && m.fk.pen) && !opts.volley && !opts.clear && !opts.low && (opts.lift ? (nearK && kdist > 1.2 && kdist < 6.5 && kOff > 2.2) :
        (kOff > 2.2 && kdist < 6.5 && kdist > 1.4 && dg < 15 && (p.human ? !p.in.sp : r() < 0.25 + 0.35 * Math.min(1, p.lv / 10))))) {
      kind = 8; spin = 0; sp = clamp(dg / 1.05, 7, 13); const T = dg / sp, gE = GRAV - 1.1 * 0.16 * sp;
      vy = (1.0 - b.y + 0.5 * gE * T * T) / T; a0 = Math.atan2(clamp(p.z * 0.3, -1, 1) - p.z, gx - p.x);
    }
    // CARRERA PREVIA: venir corriendo hacia donde pateas suma fuerza; de espaldas o girando resta precisión
    const hs = histAt(p) || [p.vx, p.vz, p.fw];
    const along = hs[0] * Math.cos(a0) + hs[1] * Math.sin(a0);
    if (kind !== 8 && !(rl && kind !== 2)) sp *= 1 + 0.08 * clamp(along / 8, -0.6, 1);
    if (m.surf && m.surf.alt) sp *= 1.02; // en la altura el balón vuela
    let err = ((99 - p.at.shot) / 99) * 0.11 + (p.sprinting ? 0.03 : 0) + Math.min(0.05, Math.abs(hs[2] || 0) * 0.007) + (along < -1.5 ? 0.035 : 0);
    if (kind === 5) err += 0.06; else if (kind === 9) err += 0.04;
    if (opts.err) err += opts.err;
    const er = rl && p.human && kind !== 2 && kind !== 8 ? err * (0.45 + 0.75 * clamp((dg - 17) / 9, 0, 1)) : err; a0 += (r() - 0.5) * 2 * er; ty += (r() - 0.5) * 2 * (er * dg * 0.7 + 0.3 * pw ** 4); // a tope de fuerza a veces se va arriba
    if (!rl && c > 0.95 && (kind === 1 || kind === 7) && (TUNE.overChance >= 1 || r() < TUNE.overChance)) vy += TUNE.overBoost; // pasarse de fuerza la manda arriba
  }
  // efecto según el golpe: empeine cae (topspin), vaselina y picadita flotan (backspin)
  const real = rl && !holdKick && kind !== 4 && kind !== 2 && kind !== 8;
  const top = real ? (pw > 0.6 ? 0.8 : 0.15) : kind === 1 ? 0.3 + 0.6 * c : kind === 7 ? 0.15 : kind === 3 ? 0.25 : kind === 2 ? -0.9 : kind === 8 ? -1.1 : kind === 6 || kind === 9 ? 0.6 : kind === 5 ? 0.4 : 0;
  b.vx = Math.cos(a0) * sp; b.vz = Math.sin(a0) * sp; b.vy = vy; b.spin = spin; b.top = top; b.cross = null;
  if (real) { // apuntado como en la beta: sale para pasar justo por ese punto del arco
    let tx = gx, tz = p.z + Math.tan(a0) * (gx - p.x); if (Math.sign(Math.cos(a0)) !== Math.sign(gx - p.x) || Math.abs(tz) > WD) { tx = b.x + Math.cos(a0) * 25; tz = b.z + Math.sin(a0) * 25; ty = 0.3 + 3 * pw; }
    const q = apuntar(b, tx, Math.max(BR, ty), tz, sp, spin, top, (m.surf || SURF0).air); b.vx = q.vx; b.vy = q.vy; b.vz = q.vz;
  }
  b.owner = -1; b.hold = false; b.noPick = 0.28; b.lastTouch = p.i; b.passTo = -1;
  b.shot = kind === 4 ? null : { by: p.i, t: m.elapsed, vr: real ? 1 : 0, kd: kind === 5 ? 'chilena' : kind === 9 ? 'tijera' : kind === 6 ? 'volea' : kind === 8 ? 'picadita' : 'pie' };
  if (m.fk && m.fk.pen) m.penU = m.elapsed + 2.5;
  if (m.fk && m.fk.pen && kk && kk.human) { const zAt = p.z + Math.tan(a0) * (gx - p.x); if (m.fk.gs != null) penLanza(m, kk, m.fk.gs, zAt); else kk.penW = { t: m.elapsed + 0.18, z: zAt, sg: Math.sign(gx) }; }
  if (m.fk && m.fk.pen && kk && !kk.human) { // PENAL: el arquero elige un lado; cuanto mejor es, más veces lee el tiro
    const zAt = p.z + Math.tan(a0) * (gx - p.x), q = gkSkill(kk.lv).k, mid = Math.abs(zAt) < 1, lejos = clamp((Math.abs(zAt) - 1.6) / 1.2, 0, 1) * 0.1 + clamp((penAlto(m.fk.c) - 0.9) / 1, 0, 1) * 0.12, hitS = r() < (mid ? 0.14 + 0.16 * q : 0.24 + 0.24 * q - lejos), side = mid ? (r() < 0.5 ? -1 : 1) : -Math.sign(zAt);
    kk.ai.sh = b.shot; kk.intent = hitS && mid ? null : { k: 'dive', dz: hitS ? zAt - kk.z : side * 2.1, dur: 0.42 }; if (hitS && mid) kk.ai.sh = null;
  }
  if (kind !== 4) m.lastSh = { i: p.i, t: m.elapsed };
  p.aer = null; p.buf = null;
  if (kind === 5) { if (p.y <= 0.02) { p.vy = 4.2; p.y = 0.01; } else p.vy = Math.max(p.vy, 2); m.lastChil = m.elapsed; if (dg < 22) { m.slowT = 0.8; emit(m, { k: 'bala' }); } } // TIEMPO BALA: solo la chilena
  if (kind === 9) { p.scT = 0.45; if (p.y <= 0.02) { p.vy = 2.4; p.y = 0.01; } }
  p.f = a0;
  if (kind === 5) p.chilT = 0.55;
  if (kind !== 4) p.rec.sh++;
  emit(m, { k: 'kick', pw: clamp(real ? 0.6 + 0.4 * pw : c, 0, 1), kind });
  if (kind === 3 && c > 0.4) emit(m, { k: 'msg', s: '¡ROSCA!', t: p.t });
  else if (kind === 2) emit(m, { k: 'msg', s: '¡VASELINA!', t: p.t });
  else if (kind === 5) emit(m, { k: 'msg', s: '¡CHILENA! 🚲', t: p.t });
  else if (kind === 6) emit(m, { k: 'msg', s: '¡DE PRIMERA!', t: p.t });
  else if (kind === 7) emit(m, { k: 'msg', s: '¡CON CURVA!', t: p.t });
  else if (kind === 8) emit(m, { k: 'msg', s: '¡PICADITA!', t: p.t });
  else if (kind === 9) emit(m, { k: 'msg', s: '¡TIJERA! ✂️', t: p.t });
  else if (kind === 1 && c > 0.85) emit(m, { k: 'msg', s: '¡CAÑONAZO!', t: p.t });
  return true;
}

export function selectPassTarget(m, p, ang, long) {
  let best = null, bestS = 1e9;
  for (const q of m.P) {
    if (q.t !== p.t || q === p || q.stun > 0) continue;
    const lx = q.x + q.vx * 0.3, lz = q.z + q.vz * 0.3;
    const dx = lx - p.x, dz = lz - p.z, dd = hyp(dx, dz);
    if (dd < 2) continue;
    const ad = Math.abs(adiff(ang, Math.atan2(dz, dx)));
    if (ad > 1.15) continue;
    if (!long && dd > 26) continue;
    let blocked = 0;
    if (!long) {
      for (const o of m.P) {
        if (o.t === p.t) continue;
        const ox = o.x - p.x, oz = o.z - p.z, pr = (ox * dx + oz * dz) / (dd * dd);
        if (pr < 0.05 || pr > 1) continue;
        const px = p.x + dx * pr - o.x, pz = p.z + dz * pr - o.z;
        if (hyp(px, pz) < 1.3) blocked++;
      }
    }
    const s = ad * 2.2 + dd * 0.035 + blocked * 1.2 + (long && dd < 9 ? 1.5 : 0) - (q.human ? 0.5 : 0) - (q.call > 0 ? 1.5 : 0);
    if (s < bestS) { bestS = s; best = q; }
  }
  return best;
}

export function doPass(m, p, long, c, target, thru = false, lead = false, cross = false) {
  const b = m.ball, r = m.rng;
  const holdKick = b.hold && b.owner === p.i;
  const d = hyp(b.x - p.x, b.z - p.z);
  p.kickT = 0.25; p.kcd = 0.3;
  if (!holdKick && (d > 1.8 || b.y > 1.6)) { emit(m, { k: 'whiff' }); return false; }
  const ang = noOwn(m, p, inputDir(p));
  // CENTRO: pase largo desde la banda en campo rival → al área, a la altura de la cabeza
  { const gx = goalX(p.t), sg = Math.sign(gx);
    if (long && !thru && !holdKick && (cross || (Math.abs(p.z) > WD - 6.5 && sg * p.x > L * 0.25 && Math.abs(gx - p.x) > 6))) return doCross(m, p, c); }
  const q = target ?? selectPassTarget(m, p, ang, long);
  let tx, tz, T = 0;
  if (q) {
    const dd0 = hyp(q.x - b.x, q.z - b.z);
    const tEst = long ? clamp(0.55 + dd0 / 28, 0.6, 1.6) : dd0 / 18;
    tx = q.x + q.vx * tEst * 0.85; tz = q.z + q.vz * tEst * 0.85;
    if (lead && !thru) { // pared: al espacio por donde va corriendo
      const sp = hyp(q.vx, q.vz);
      if (sp > 2) { const ahead = 2.5 + sp * 0.35; tx = q.x + q.vx * tEst * 1.1 + q.vx / sp * ahead; tz = q.z + q.vz * tEst * 1.1 + q.vz / sp * ahead; }
    }
    if (thru) { // pase al hueco: al espacio delante del compañero, hacia el arco rival
      const gx = goalX(p.t), lead = 4 + 3.5 * c;
      const ax = gx - q.x, az = -q.z * 0.35, al = hyp(ax, az) || 1;
      tx = q.x + ax / al * lead + q.vx * 0.3; tz = q.z + az / al * lead + q.vz * 0.3;
    }
  } else {
    const dist = long ? 12 + 18 * c : 9;
    tx = b.x + Math.cos(ang) * dist; tz = b.z + Math.sin(ang) * dist;
  }
  if (q && !long && !thru && !lead && !holdKick) { const { o } = hueco(m, p, tx, tz), ex = tx - b.x, ez = tz - b.z, el = hyp(ex, ez) || 1; tx += ez / el * o; tz -= ex / el * o; }
  tx = clamp(tx, -(L - 0.5), L - 0.5); tz = clamp(tz, -(WD - 0.5), WD - 0.5);
  const dx = tx - b.x, dz = tz - b.z, dd = Math.max(0.5, hyp(dx, dz));
  let a = Math.atan2(dz, dx);
  const pressured = opp(m, p).some((o) => hyp(o.x - p.x, o.z - p.z) < 2);
  a += (r() - 0.5) * 2 * ((99 - p.at.pass) / 99) * 0.07 * (long ? 1.6 : 1) * (pressured ? 1.5 : 1);
  if (!q || p.role === 'POR') a = noOwn(m, p, a);
  let v, vy = 0;
  if (thru && !long) { v = clamp(dd * 0.95 + 4, 8, 22); }
  else if (!long) { v = p.human ? clamp(dd * 1.25 + 6.8, 11, 29) : clamp(dd * 1.05 + 5, 8, 26); v *= Math.sqrt((m.surf || SURF0).fric / 1.05) * TUNE.passSpeed; } // humanos: raso tenso, llega rápido al pie (en arena, más fuerte)
  else { T = clamp(0.55 + dd / 28, 0.6, 1.6); v = clamp((dd / T) * 1.04, 6, 30); vy = (GRAV * T) / 2; }
  if (!long) { const S = m.surf || SURF0, q1 = 1 - S.fric * dd / v; v = fuerzaRueda(dd, (q1 > 0.12 ? -Math.log(q1) : 2.1) / S.fric * 1.04, S.fric / 1.05 * (m.wet ? 0.78 : 1)); } // el tiempo de llegada de siempre, pero saliendo más suave: el balón rueda, no se frena de golpe
  if (holdKick && !long) { v *= 0.85; vy = 0.6; p.thrT = 0.35; } // saque con la mano: rodado
  b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.vy = vy; b.spin = 0; b.top = 0; b.cross = null;
  b.owner = -1; b.hold = false; b.noPick = 0.22; b.lastTouch = p.i; b.shot = null;
  b.passTo = q ? q.i : -1; b.passT = long ? T + 0.9 : dd / v * 2 + 0.6;
  m.lastPass = { by: p.i, to: q ? q.i : -1, t: m.elapsed };
  if (p.human && q && !q.human) m.wall = { by: p.i, to: q.i, t: 3.2 }; // si sales corriendo, te la devuelven
  else if (lead) m.wall = null;
  p.f = a; p.rec.ps++;
  if (thru) { b.passT += 0.8; emit(m, { k: 'msg', s: '¡AL HUECO!', t: p.t }); }
  if (lead) { b.passT += 0.6; emit(m, { k: 'msg', s: '¡PARED!', t: p.t }); }
  emit(m, { k: 'pass', long: !!long, thru });
  return true;
}

function doCross(m, p, c) {
  const b = m.ball, r = m.rng, gx = goalX(p.t), sg = Math.sign(gx), side = Math.sign(p.z) || 1, far = c > 0.7;
  const mates = m.P.filter((o) => o.t === p.t && o !== p && o.role !== 'POR' && Math.abs(o.x - gx) < AREA_X + 5 && Math.abs(o.z) < AREA_Z + 1);
  let cx = gx - sg * 4.5, cz = far ? -side * 2.4 : side * 0.4, q = null;
  if (mates.length) {
    mates.sort((a1, a2) => (far ? side * a1.z - side * a2.z : Math.abs(a1.x - gx) - Math.abs(a2.x - gx)));
    q = mates[0]; cx = q.x + q.vx * 0.6 - sg * 0.6; cz = q.z + q.vz * 0.6;
  }
  cx += (r() - 0.5) * 2 * (99 - p.at.pass) / 99 * 1.6; cz += (r() - 0.5) * 2 * (99 - p.at.pass) / 99 * 1.6;
  const dx = cx - b.x, dz = cz - b.z, dd = Math.max(2, hyp(dx, dz));
  const T = clamp(0.7 + dd / 32, 0.75, 1.3), vh = dd / T * 1.03, a = Math.atan2(dz, dx);
  b.vx = Math.cos(a) * vh; b.vz = Math.sin(a) * vh; b.vy = (1.8 - b.y + 0.5 * GRAV * T * T) / T; b.spin = 0; b.top = -0.2;
  b.owner = -1; b.hold = false; b.noPick = 0.25; b.lastTouch = p.i; b.shot = null; b.passTo = -1; b.passT = 0;
  b.cross = { t: p.t, at: m.elapsed };
  m.lastPass = { by: p.i, to: q ? q.i : -1, t: m.elapsed, cross: true };
  p.f = a; p.rec.ps++; p.kickT = 0.3; p.kcd = 0.3; m.wall = null;
  emit(m, { k: 'msg', s: '¡CENTRO!', t: p.t }); emit(m, { k: 'pass', long: true });
  return true;
}

// CABEZAZO: al arco (apuntas con las flechas), de pase a un compañero o despeje largo
export function doHeader(m, p, mode, opts = {}) {
  const b = m.ball, r = m.rng;
  const d = hyp(b.x - p.x, b.z - p.z), hy = b.y - (p.y || 0);
  if (b.owner >= 0 || d > (opts.dive ? 1.15 : 1.0) || hy < (opts.dive ? 0.1 : 1.0) || hy > 2.3) return false;
  const gx = goalX(p.t), kk = keeperOf(m, 1 - p.t), hv = hyp(b.vx, b.vz);
  const pw = 0.85 + p.at.phys / 400 + (opts.dive ? 0.2 : 0) + (p.y > 0.2 ? 0.08 : 0);
  let a, sp, vy;
  if (mode === 'shot') {
    const ang = Math.atan2(-p.z, gx - p.x), a0 = inputDir(p), dxg = gx - p.x;
    let tz;
    if (p.human && Math.abs(adiff(ang, a0)) < 1.05 && Math.abs(dxg) > 1 && Math.sign(Math.cos(a0)) === Math.sign(dxg)) tz = clamp(p.z + Math.tan(a0) * dxg, -(GW - 0.5), GW - 0.5);
    else tz = (kk.z > 0 ? -1 : 1) * (GW - 0.7) * (0.5 + r() * 0.5);
    sp = clamp((13 + hv * 0.4) * pw, 12, 22);
    const dist = hyp(dxg, tz - p.z), T = dist / sp;
    vy = clamp((0.5 - b.y) / T + 0.5 * GRAV * T, -6, 4); // de cabeza: hacia abajo, con pique
    a = Math.atan2(tz - p.z, dxg) + (r() - 0.5) * 2 * (0.05 + (99 - p.at.shot) / 99 * 0.1 + (opts.duel ? 0.05 : 0) + (p.aer && p.aer.err ? Math.abs(p.aer.err) * 0.4 : 0));
    b.shot = { by: p.i, t: m.elapsed, kd: opts.dive ? 'palomita' : 'cabeza' }; m.lastSh = { i: p.i, t: m.elapsed }; p.rec.sh++;
    emit(m, { k: 'msg', s: opts.dive ? '¡PALOMITA!' : '¡CABEZAZO!', t: p.t });
  } else if (mode === 'pass') {
    const q = selectPassTarget(m, p, inputDir(p), false);
    if (q) { const dd = hyp(q.x - b.x, q.z - b.z); a = Math.atan2(q.z + q.vz * 0.4 - b.z, q.x + q.vx * 0.4 - b.x); sp = clamp(dd * 0.9 + 4, 7, 15); vy = 2.2 + dd * 0.08; b.passTo = q.i; b.passT = dd / sp * 2 + 0.8; m.lastPass = { by: p.i, to: q.i, t: m.elapsed }; }
    else { a = inputDir(p); sp = 9; vy = 3; b.passTo = -1; }
    b.shot = null;
  } else { // despeje: lejos de tu arco, alto
    const ax = -Math.sign(ownX(p.t)), iz = hyp(p.in.x, p.in.z) > 0.3 ? clamp(p.in.z, -0.8, 0.8) : (p.z >= 0 ? 0.5 : -0.5);
    a = Math.atan2(iz, ax); sp = 14 * pw; vy = 6; b.shot = null; b.passTo = -1;
  }
  b.vx = Math.cos(a) * sp; b.vz = Math.sin(a) * sp; b.vy = vy; b.spin = 0; b.top = mode === 'shot' ? 0.2 : 0;
  b.owner = -1; b.hold = false; b.noPick = 0.25; b.lastTouch = p.i; b.cross = null;
  p.f = a; p.hdT = 0.35; p.kcd = 0.3; p.aer = null; p.buf = null;
  emit(m, { k: 'kick', pw: 0.5, kind: 10 });
  return true;
}

// ¿dónde y cuándo puedo cabecear este balón? (simula la pelota hacia adelante)
export function aerialPlan(m, p, maxT = 1.25, reachTop = HEAD) {
  const b = m.ball, S = m.surf || SURF0;
  let x = b.x, y = b.y, z = b.z, vx = b.vx, vy = b.vy, vz = b.vz;
  const top = b.top || 0, h = 1 / 30, jv = jumpV(p), jmp = jv * jv / (2 * PGRAV), run = 6.8 * statMul(p.at.pace), k = Math.exp(-S.air * h);
  for (let i = 1; i <= maxT * 30; i++) {
    const hs = hyp(vx, vz); vy -= (GRAV + top * 0.16 * hs) * h; x += vx * h; z += vz * h; y += vy * h; vx *= k; vz *= k;
    if (y < BR + 0.05) return null;
    const t = i * h;
    if (y > 1.25 && y < reachTop + 0.1 + jmp && Math.abs(x) < L + 0.5) {
      const d = hyp(x - p.x, z - p.z);
      if (d - 0.7 <= run * t + 0.1) return { t, x, z, y };
    }
  }
  return null;
}

// PALOMITA: te tiras de cabeza a un balón a media altura
function doDiveHeader(m, p) {
  const b = m.ball, d = hyp(b.x - p.x, b.z - p.z);
  if (b.owner >= 0 || b.y < 0.3 || b.y > 1.35 || d > 3.8 || p.dhT > 0) return false;
  const tx = b.x + b.vx * 0.2 - p.x, tz = b.z + b.vz * 0.2 - p.z, tl = hyp(tx, tz) || 1;
  p.dx = tx / tl; p.dz = tz / tl; p.dhT = 0.5; p.f = Math.atan2(p.dz, p.dx); p.vy = 1.6; p.y = 0.01;
  emit(m, { k: 'dive' });
  return true;
}

// ¿un rival corta la línea de pase raso?
function laneBlocked(m, p, q) {
  const dx = q.x - p.x, dz = q.z - p.z, dd = hyp(dx, dz) || 1;
  return opp(m, p).some((o) => {
    const pr = ((o.x - p.x) * dx + (o.z - p.z) * dz) / (dd * dd);
    if (pr < 0.08 || pr > 0.95) return false;
    return hyp(p.x + dx * pr - o.x, p.z + dz * pr - o.z) < 1.1;
  });
}
// HUECO: prueba al pie y hasta 2,6 m a cada lado. o = corrimiento, li = qué tan lejos pasa del rival más cercano
function hueco(m, p, x, z) {
  const b = m.ball, dx = x - b.x, dz = z - b.z, dd = hyp(dx, dz) || 1; let best = -9, o = 0, li = 9;
  for (const k of [0, -1.3, 1.3, -2.6, 2.6]) {
    const tx = clamp(x + dz / dd * k, -(L - 1), L - 1) - b.x, tz = clamp(z - dx / dd * k, -(WD - 1), WD - 1) - b.z, l2 = tx * tx + tz * tz || 1; let h = 3;
    for (const q of opp(m, p)) { if (q.stun > 0 || q.outT > 0) continue; const qx = q.x + q.vx * 0.2 - b.x, qz = q.z + q.vz * 0.2 - b.z, u = clamp((qx * tx + qz * tz) / l2, 0, 1); if (u < 0.03) continue; h = Math.min(h, hyp(tx * u - qx, tz * u - qz) - u * 0.4); }
    const v = Math.min(h, 1.5) * 2 - Math.abs(k) * 0.35; if (v > best) { best = v; o = k; li = h; }
  }
  return { o, li };
}
// ¿va por el aire? solo si está muy lejos o si de verdad hay un rival tapando el camino; lo demás, por el piso
export const porAlto = (m, p, q, dd) => dd > 26 || (dd > 12 && hueco(m, p, q.x + q.vx * 0.5, q.z + q.vz * 0.5).li < 0.4);
// AYUDA AL PASE (humanos): eliges hacia dónde con las flechas; el juego pone la fuerza y el tipo
export function passPlan(m, p, ang) {
  // el compañero que mejor encaja con hacia dónde apuntas (la distancia casi no importa: si está lejos se bombea)
  let q = null, best = 1e9;
  for (const o of m.P) {
    if (o.t !== p.t || o === p || o.stun > 0) continue;
    const dx = o.x + o.vx * 0.3 - p.x, dz = o.z + o.vz * 0.3 - p.z, dd = hyp(dx, dz);
    if (dd < 2) continue;
    const ad = Math.abs(adiff(ang, Math.atan2(dz, dx)));
    const lim = o.role === 'POR' ? 0.5 : 1.2;
    if (ad > lim) continue;
    const sc = ad * 3 + dd * 0.025 - (o.human ? 0.3 : 0) - (o.call > 0 ? 1.5 : 0) + (o.role === 'POR' ? 1 : 0);
    if (sc < best) { best = sc; q = o; }
  }
  if (!q) return { q: null, long: false };
  const dd = hyp(q.x - p.x, q.z - p.z);
  return { q, long: porAlto(m, p, q, dd) };
}
export function passAssist(m, p) {
  const { q, long } = passPlan(m, p, inputDir(p));
  return doPass(m, p, long, 0.5, q);
}

// velocidad del toque para que el balón se adelante 'want' metros antes de que el jugador lo alcance
const TOUCH_FR = 1.05;
function touchSpeed(sp, want, a) {
  let lo = sp, hi = sp + 14;
  for (let i = 0; i < 18; i++) { const v = (lo + hi) / 2, g = (v - sp) / a - sp * Math.log(v / sp) / a; if (g < want) lo = v; else hi = v; }
  return (lo + hi) / 2;
}
export function doDribble(m, p, type) {
  if (!type) {
    const ix = p.in.x, iz = p.in.z, mm = hyp(ix, iz);
    const dot = mm > 0.2 ? (ix * Math.cos(p.f) + iz * Math.sin(p.f)) / mm : 1;
    type = mm < 0.2 ? 'bici' : dot > 0.55 ? 'front' : dot < -0.45 ? 'spin' : 'elas';
  }
  if (type === 'front') { // ¿hay un rival justo delante?
    let o = null, od = 2.0;
    for (const q of opp(m, p)) {
      if (q.stun > 0) continue;
      const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz), fx = dx * Math.cos(p.f) + dz * Math.sin(p.f), lat = Math.abs(-dx * Math.sin(p.f) + dz * Math.cos(p.f));
      if (fx > 0.3 && lat < 0.95 && d < od) { od = d; o = q; }
    }
    const ov = o ? hyp(o.vx, o.vz) : 0;
    type = !o ? 'stop' : (ov < 1.2 || o.slideT > 0) ? 'cano' : ov > 2.6 ? 'som' : 'stop'; // parado: caño · viene encima: sombrerito
    p.dribO = o;
  }
  if (p.cd[type === 'bici' ? 'fake' : type] > 0 || p.stam < 0.05) return false;
  p.stam = Math.max(0, p.stam - 0.06);
  const os = opp(m, p);
  if (type === 'fake' || type === 'bici') {
    p.fakeT = 0.4; p.cd.fake = 0.9; if (type === 'bici') p.biciT = 0.45;
    let hit = false; const fd = m.rng() < 0.5 ? -1 : 1; emit(m, { k: 'reg', i: p.i, w: type, d: fd, n: 1 }); // hacia dónde amaga el cuerpo
    for (const o of os) {
      const d = hyp(o.x - p.x, o.z - p.z);
      if (d > 3.2 || o.stun > 0) continue;
      if (o.slideT > 0) { o.stun = 1.8; o.slideT = 0; emit(m, { k: 'fall', i: o.i }); emit(m, { k: 'msg', s: '¡AMAGUE! 😈', t: p.t }); hit = true; }
      else if (d < 2.6) { o.slow = 0.8; hit = true; const lean = (1.6 + (60 - Math.min(90, o.at.def)) / 40) * (o.human ? 0.5 : 1); o.vx += -Math.sin(p.f) * fd * lean; o.vz += Math.cos(p.f) * fd * lean; } // el defensa se va para el lado del amague
    }
    if (hit || (type === 'bici' && p.human)) emit(m, { k: 'msg', s: type === 'bici' ? '🌀 ¡BICICLETA!' : '¡AMAGUE!', t: p.t });
  } else if (type === 'cano' || type === 'som') {
    const o = p.dribO, b = m.ball; p.dribO = null; p.cd[type] = type === 'cano' ? 2.2 : 2.6; p.flkT = 0.3;
    if (!o || b.owner !== p.i) return true;
    const c = Math.cos(p.f), s = Math.sin(p.f);
    const ch = clamp(0.42 + (p.at.drib - o.at.def) / 110 + (type === 'cano' && hyp(o.vx, o.vz) < 1 ? 0.12 : 0.04) - (o.human ? 0.05 : 0), 0.18, 0.85);
    if (m.rng() < ch) {
      const sd = m.rng() < 0.5 ? -1 : 1; emit(m, { k: 'reg', i: p.i, w: type, d: sd, n: 1 });
      b.owner = -1; b.hold = false; b.lastTouch = p.i; b.passTo = p.i; b.passT = 0.8; b.shot = null; b.noPick = 0; b.spin = 0; b.top = 0;
      if (type === 'cano') { b.vx = c * 7.5; b.vz = s * 7.5; b.vy = 0; o.stun = 0.5; emit(m, { k: 'msg', s: '🥜 ¡CAÑO!', t: p.t }); }
      else { b.vx = c * 5.2; b.vz = s * 5.2; b.vy = 5.0; o.slow = 0.8; o.kcd = Math.max(o.kcd, 0.55); /* le pasó por encima: no la corta ni la toma hasta que baja */ emit(m, { k: 'msg', s: '🎩 ¡SOMBRERITO!', t: p.t }); }
      let dx = c * 0.8 - s * sd * 0.6, dz = s * 0.8 + c * sd * 0.6; const n = hyp(dx, dz); p.dx = dx / n; p.dz = dz / n;
      p.dashT = 0.26; p.dodge = 0.35; emit(m, { k: 'dash' });
    } else { // el defensa la tapa
      emit(m, { k: 'reg', i: p.i, w: type, d: 1, n: 0 });
      b.owner = -1; b.hold = false; b.vx = -c * 2.2 + o.vx * 0.3; b.vz = -s * 2.2 + o.vz * 0.3; b.vy = type === 'som' ? 1.6 : 0.3;
      b.lastTouch = o.i; b.passTo = o.i; b.passT = 0.5; b.noPick = 0.1; b.shot = null; p.recT = 0.3;
      emit(m, { k: 'msg', s: type === 'cano' ? '¡LE CERRÓ LAS PIERNAS!' : '¡SE LA TAPÓ!', t: o.t });
    }
  } else if (type === 'stop') { // frena en seco y arranca: el que venía corriendo se pasa de largo
    p.cd.stop = 1.4; p.vx *= 0.15; p.vz *= 0.15; p.goT = 0.2; emit(m, { k: 'reg', i: p.i, w: 'stop', d: 1, n: 1 });
    let hit = false;
    for (const o of os) { const d = hyp(o.x - p.x, o.z - p.z); if (d < 3.2 && o.stun <= 0 && hyp(o.vx, o.vz) > 2.5) { o.slow = 0.7; hit = true; } }
    if (hit) emit(m, { k: 'msg', s: '¡FRENO Y ARRANQUE!', t: p.t });
  } else if (type === 'elas') {
    const ix = p.in.x, iz = p.in.z;
    const lat = -ix * Math.sin(p.f) + iz * Math.cos(p.f);
    const s = Math.abs(lat) > 0.25 ? Math.sign(lat) : -p.lastLat; p.lastLat = s;
    p.dx = -Math.sin(p.f) * s; p.dz = Math.cos(p.f) * s; p.dashT = 0.28; p.dodge = 0.32; p.cd.elas = 1.1;
    emit(m, { k: 'msg', s: '¡ELÁSTICO!', t: p.t }); emit(m, { k: 'dash' });
  } else {
    p.spinT = 0.55; p.shield = 0.6; p.cd.spin = 1.6; { const l = -p.in.x * Math.sin(p.f) + p.in.z * Math.cos(p.f); emit(m, { k: 'reg', i: p.i, w: 'spin', d: l < 0 ? -1 : 1, n: 1 }); }
    emit(m, { k: 'msg', s: '¡RULETA!', t: p.t }); emit(m, { k: 'dash' });
  }
  return true;
}

// Barrida: se puede usar cuando quieras. 2 s de recarga desde que te tiras (ya incluye levantarse); cansa un poco, pero nunca se bloquea por cansancio
// y si derribas al rival sin tocar antes el balón es FALTA (amarilla a la 2ª, roja a la 4ª: 20 segundos fuera).
export const SLIDE_COST = 0.12, SLIDE_CD = 2 * TUNE.pace; // 2 s de reloj (el juego corre a TUNE.pace)
export function rivalPlan(m) { // el DT rival también mueve la pizarra en el entretiempo, según el marcador
  const T = m.cfg.teams && m.cfg.teams[1]; if (!T || !m.cfg.career) return; const d = m.sc[1] - m.sc[0], was = T.style, k = d < 0 ? 'presión alta' : d > 1 ? 'defensivo' : was; if (k === was) return;
  T.style = k; emit(m, { k: 'plan', t: 1 }); emit(m, { k: 'msg', s: k === 'defensivo' ? '📋 El DT rival manda a todos atrás' : '📋 El DT rival grita: ¡a presionar arriba!', t: 1 });
}
export function doSlide(m, p, ang) {
  if (p.cd.slide > 0 || p.noSlide) return false;
  if (ang != null) p.f = ang;
  p.stam = Math.max(0, p.stam - SLIDE_COST); p.slQ = 0;
  p.slideT = 0.5; p.cd.slide = p.human ? SLIDE_CD : 3; p.slideBall = false; p.slideHit = false; // los bots se cuidan más
  const run = Math.max(0, p.vx * Math.cos(p.f) + p.vz * Math.sin(p.f)), sv = 9 + run * 0.42; // con carrera llega más lejos; parado, corta
  p.vx = Math.cos(p.f) * sv; p.vz = Math.sin(p.f) * sv; p.slideV = sv;
  emit(m, { k: 'slide' });
  return true;
}

// Quite de pie (S defendiendo): un estirón corto hacia el balón. Mejor de frente o de lado;
// por detrás es arriesgado. Si fallas quedas trastabillado y el rival se escapa.
export const TACKLE_CD = 0.9;
export function doTackle(m, p) {
  if (p.cd.tackle > 0 || p.stam < 0.04) return false;
  const b = m.ball;
  p.f = Math.atan2(b.z - p.z, b.x - p.x);
  p.tackleT = 0.24; p.cd.tackle = p.human ? TACKLE_CD : 1.7; p.tkDone = false; p.kickT = 0.24;
  p.stam = Math.max(0, p.stam - 0.03);
  emit(m, { k: 'tackle', i: p.i });
  return true;
}
function resolveTackle(m, p, c) {
  const b = m.ball, r = m.rng;
  p.tkDone = true;
  // ¿desde dónde llega? +1 de frente, 0 de lado, -1 por detrás
  const ax = p.x - c.x, az = p.z - c.z, ad = hyp(ax, az) || 1;
  const front = (ax * Math.cos(c.f) + az * Math.sin(c.f)) / ad;
  if (c.fakeT > 0 || c.dodge > 0 || c.shield > 0) { // lo engañaron
    p.recT = 0.55; p.tackleT = 0; c.steal = 0.5;
    emit(m, { k: 'msg', s: '¡LO DEJÓ PAGANDO!', t: c.t }); emit(m, { k: 'whiff', i: p.i, v: c.i });
    return;
  }
  let ch = 0.52 + (p.at.def - c.at.drib) / 140 + front * 0.15 + (c.sprinting ? 0.08 : 0) - (c.human && !p.human ? 0.24 : 0) - (c.shAuto && !p.human ? 0.12 : 0);
  if (c.armT > 0 || c.chg) ch -= 0.3; // ya está armando el pase o el tiro
  ch = clamp(ch, 0.12, 0.88);
  if (r() < ch) {
    // el balón queda suelto, casi siempre hacia el que quitó
    const a = p.f + (r() - 0.5) * 1.4 * (1.15 - p.at.def / 110);
    const v = 2.5 + r() * 3;
    b.owner = -1; b.vx = Math.cos(a) * v + p.vx * 0.3; b.vz = Math.sin(a) * v + p.vz * 0.3; b.vy = 0.6;
    b.noPick = 0.1; b.lastTouch = p.i; b.passTo = p.i; b.passT = 0.5; b.shot = null;
    c.steal = 0.35; p.rec.tk++;
    emit(m, { k: 'poke', i: p.i, v: c.i }); emit(m, { k: 'msg', s: '¡QUITE!', t: p.t });
  } else {
    p.recT = 0.4; p.tackleT = 0; c.steal = 0.45;
    if (front < -0.7 && ad < 0.95 && r() < 0.15) { emit(m, { k: 'fall', i: c.i }); foul(m, p, c); return; } // por detrás: falta
    emit(m, { k: 'whiff', i: p.i, v: c.i });
  }
}

// Penal: balón en el punto, el que recibió la falta patea, el arquero en la línea y todos fuera del área.
export function setupPenalty(m, taker, defT) {
  const b = m.ball, gx = ownX(defT), sg = Math.sign(gx), spotX = gx - sg * 4.5;
  for (const q of m.P) {
    q.vx = q.vz = 0; q.slideT = 0; q.tackleT = 0; q.dashT = 0; q.diveT = 0; q.recT = 0; q.stun = 0; q.chg = 0;
    if (q === taker) continue;
    if (q.t === defT && q.role === 'POR') { q.x = gx - sg * 0.4; q.z = 0; q.f = sg > 0 ? Math.PI : 0; continue; }
    if (Math.abs(q.x - gx) < AREA_X + 1.5) q.x = gx - sg * (AREA_X + 1.5 + m.rng() * 3);
    if (Math.abs(q.x - gx) < AREA_X + 8 && Math.abs(q.z) < AREA_Z + 1) q.z = (q.z >= 0 ? 1 : -1) * (AREA_Z + 1.5 + m.rng() * 2); // a los costados: no tapan la cámara
  }
  taker.x = spotX - sg * 3; taker.z = -sg * 0.85; taker.f = sg > 0 ? 0 : Math.PI; // toma carrera, en diagonal
  Object.assign(b, { x: spotX, z: 0, y: BR, vx: 0, vy: 0, vz: 0, spin: 0, owner: taker.i, hold: false, lastTouch: taker.i, passTo: -1, shot: null });
  const ver = m.tanda || m.drill ? 0 : 1.9; m.fk = { t: (taker.human ? 7 : 2.2) + ver, i: taker.i, pen: true, gx, sx: spotX, bt: 1.3 + ver + m.rng() * 0.6 }; // bt: cuándo arranca el bot · ver: el duelo de miradas antes del penal
  taker.steal = m.fk.t; taker.ai.t = 1.3 + ver + m.rng() * 0.6;
  emit(m, { k: 'penalty', i: taker.i, t: taker.t });
  if (!m.tanda) emit(m, { k: 'msg', s: '🎯 ¡PENAL!', t: taker.t });
}

// el que patea arranca la carrera: ya no hay vuelta atrás
function penCorre(m, p, c) {
  const K = m.fk; if (!K || !K.pen || K.run != null) return; K.run = PEN_RUN; K.c = clamp(c, 0, 1); K.t = Math.max(K.t, 3); K.x0 = p.x; K.z0 = p.z; p.chg = 0; p.chgT = 0; p.intent = null;
  if (!p.human) { const r = m.rng, s = Math.sign(K.gx) * (r() < 0.5 ? -1 : 1), q = p.at.shot / 100; K.tz = r() < 0.1 ? 0 : s * (GW - 0.6) * (0.62 + 0.38 * r() * (0.6 + 0.4 * q)); K.finta = r() < 0.3; } // el bot elige esquina; 3 de cada 10 veces no la delata con el cuerpo
}
// carrera, pateo y tiempo del penal (lo mueve el dueño del partido, 60 veces por segundo)
function penPaso(m, p, dt) {
  const K = m.fk, sg = Math.sign(K.gx), b = m.ball; b.x = K.sx; b.z = 0; b.y = BR; b.vx = b.vy = b.vz = 0;
  if (p.human) { const x = p.in.x; if (Math.abs(x) > 0.25) K.sd = clamp(x, -1, 1); else if (K.run == null) K.sd = 0; }
  if (K.run == null) { p.vx = p.vz = 0; if (!p.human && (K.bt -= dt) <= 0) penCorre(m, p, 0.35 + m.rng() * 0.5); else if (K.t <= dt * 2) penCorre(m, p, p.human && p.chg === 1 ? p.chgT : 0.5); return; } // se acabó el tiempo: patea igual
  K.run = Math.max(0, K.run - dt); const u = 1 - K.run / PEN_RUN, s = u ** 1.35, tx = K.x0 + (K.sx - sg * 0.42 - K.x0) * s, tz = K.z0 + (-sg * 0.13 - K.z0) * s; p.vx = (tx - p.x) / dt; p.vz = (tz - p.z) / dt;
  if (!K.arm && K.run <= TUNE.armT) { K.arm = 1; p.arm = { k: 'shot', c: K.c, armed: 1 }; p.armT = Math.max(dt, K.run); p.armF = null; }
}
// el arquero humano se lanza al lado que eligió (ganas: si acierta el lado, llega; si no, queda vencido)
function penLanza(m, kk, side, zAt) {
  if (!side) return; const d = zAt - kk.z, ok = Math.sign(d) === side && Math.abs(d) > 0.5; kk.intent = { k: 'dive', dz: ok ? d : side * 2.1, dur: 0.42, v: ok ? clamp((Math.abs(d) - 1.35) / 0.17, 1.5, 3.4 + kk.at.gk / 60) : 5 };
}

function foul(m, p, victim, hard = false) { // hard: golpe fuerte de verdad (solo esos pueden terminar en bronca)
  const b = m.ball;
  { // ÁRBITRO BIZCO: a veces ve la falta al revés (nunca en el área ni con el balón en manos del arquero)
    const gx0 = ownX(p.t), inA = Math.abs(victim.x - gx0) < AREA_X && Math.abs(victim.z) < AREA_Z;
    if (!inA && !b.hold && hsh(m.seed + m.tick * 31 + p.i) % 100 < evOf(m.cfg).err) {
      m.refErr++;
      p.stun = 0; p.slideT = 0; p.vx = p.vz = 0; victim.stun = hard ? 1.6 : 0.6; p.steal = 0.6; // si lo barrieron fuerte cae igual, aunque el árbitro no lo vea
      b.owner = p.i; b.vx = b.vy = b.vz = 0; b.lastTouch = p.i; b.passTo = -1; b.shot = null;
      m.fk = { t: p.human ? 5 : 1.6, i: p.i }; p.steal = m.fk.t; p.ai.t = 0.9 + m.rng() * 0.4;
      emit(m, { k: 'foul', i: victim.i, v: p.i }); emit(m, { k: 'freekick', i: p.i });
      emit(m, { k: 'msg', s: '🙈 ¡EL ÁRBITRO SE EQUIVOCÓ! Tiro libre al revés', t: p.t });
      return;
    }
  }
  p.fouls = (p.fouls || 0) + 1;
  if (p.slideT > 0) p.slipT = 1.0; // el que se barrió no "se cae": queda sentado y se levanta
  p.stun = p.slipT > 0 ? 1 : 1.7; p.slideT = 0;
  // el balón es para el que recibió la falta, sin caerse
  victim.stun = 0; victim.steal = 0.6;
  if (!b.hold) {
    b.owner = victim.i; b.vx = b.vy = b.vz = 0; b.lastTouch = victim.i; b.passTo = -1; b.shot = null;
    // tiro libre: balón quieto, rivales a 5 m, el que recibió la falta cobra
    victim.vx = victim.vz = 0; victim.stun = 0; victim.slideT = 0; victim.recT = 0; victim.downT = 2.1; // rueda en el piso y recién se levanta a cobrar
    const gx = ownX(p.t), inArea = Math.abs(victim.x - gx) < AREA_X && Math.abs(victim.z) < AREA_Z;
    if (inArea) setupPenalty(m, victim, p.t);
    else {
      const ft = fkTargets(m, victim);
      m.fk = { t: victim.human ? 5 : 1.6, i: victim.i, setup: 2.4, tg: ft.tg };
      victim.steal = m.fk.t + 2.4; victim.ai.t = 3.3 + m.rng() * 0.4;
      if (ft.wallN) emit(m, { k: 'msg', s: '🧱 ¡ARMAN LA BARRERA!', t: 1 - victim.t });
      emit(m, { k: 'freekick', i: victim.i });
      emit(m, { k: 'msg', s: '⚽ TIRO LIBRE', t: victim.t });
    }
  }
  emit(m, { k: 'foul', i: p.i, v: victim.i });
  if (hard && m.fk && !m.fk.pen && m.fights < 1 && hsh(m.seed + m.tick * 11 + p.i) % 100 < evOf(m.cfg).fight) {
    m.fights++; m.fight = { a: p.i, b: victim.i, t: 0 }; m.fk.setup = Math.max(m.fk.setup || 0, FIGHT_T + 2.2); victim.steal = m.fk.t + FIGHT_T + 2.2;
    emit(m, { k: 'fight', a: p.i, b: victim.i }); emit(m, { k: 'msg', s: '🥊 ¡SE ARMÓ LA BRONCA! ' + p.name + ' y ' + victim.name, t: -1 });
    p.fouls++;
  }
  if (p.fouls === 2) emit(m, { k: 'msg', s: '🟨 AMARILLA', t: p.t, card: 'y', i: p.i });
  else if (p.fouls >= 4 && !(p.outT > 0)) { p.outT = RED_OUT; p.fouls = 2; p.exit = { x: p.x, z: p.z, t: 0 }; if (m.fk && !m.fk.pen) { m.fk.setup = Math.max(m.fk.setup || 0, 5.6); victim.steal = m.fk.t + m.fk.setup; } if (b.owner === p.i) { b.owner = -1; b.hold = false; } emit(m, { k: 'msg', s: '🟥 ¡ROJA! ' + p.name + ' sale 20 segundos', t: p.t, card: 'r', i: p.i }); emit(m, { k: 'red', i: p.i }); }
  else emit(m, { k: 'msg', s: '¡FALTA!', t: victim.t });
}

// BRONCA: cara a cara, empujón, respuesta, se agarran, los compañeros los separan y el árbitro saca las amarillas
export const FIGHT_T = 6.4;
const fightGap = (t) => (t < 0.95 ? 0.95 : t < 1.6 ? 1.9 : t < 2.1 ? 1.05 : t < 2.5 ? 1.75 : t < 4 ? 0.85 : 2.8);
// a dónde va cada compañero mientras dura: el más cercano agarra al suyo por la espalda y los demás rodean
function fightSpot(m, p) {
  const F = m.fight, a = m.P[F.a], b = m.P[F.b], mine = p.t === a.t ? a : b, o = mine === a ? b : a, dx = mine.x - o.x, dz = mine.z - o.z, d = hyp(dx, dz) || 1, ux = dx / d, uz = dz / d;
  const mates = m.P.filter((q) => q.t === p.t && q !== mine && q.role !== 'POR' && !(q.outT > 0)), j = mates.indexOf(p);
  if (j === 0) return F.t > 2.3 ? [mine.x + ux * 0.62, mine.z + uz * 0.62] : [mine.x + ux * 1.7 - uz * 0.8, mine.z + uz * 1.7 + ux * 0.8];
  const s = j % 2 ? 1 : -1, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2; return [mx + ux * 2 - uz * 1.9 * s, mz + uz * 2 + ux * 1.9 * s];
}
// saltar la escena (lo decide quien manda el partido)
export function skipScene(m) {
  if (m.fight && m.fight.t < FIGHT_T - 0.05) { m.fight.t = FIGHT_T - 0.02; if (m.fk) m.fk.setup = Math.min(m.fk.setup, 1.8); return true; }
  if (m.dog && m.dog.t < m.dog.dur) { m.dog.t = m.dog.dur; return true; }
  if (m.ph === PH.GOAL && (m.gf || m.varT > 0)) { goalNext(m); return true; }
  return false;
}

// ROJA: 20 s parado al costado de la cancha (fuera del juego), después vuelve a entrar por su mitad
export const RED_OUT = 20;
function benchOut(m, dt) {
  let k = 0;
  for (const p of m.P) {
    if (!(p.outT > 0)) continue;
    if (m.ph === PH.PLAY) p.outT = Math.max(0, p.outT - dt);
    const own = -sgOf(p.t);
    if (p.outT <= 0) { // vuelve: entra por la banda, en su mitad
      p.exit = null; p.x = own * 6; p.z = -(WD - 0.8); p.stun = 0; p.vx = p.vz = 0; p.f = Math.PI / 2;
      emit(m, { k: 'msg', s: '✅ ' + p.name + ' vuelve a la cancha', t: p.t });
      continue;
    }
    const bx = own * (4 + k++ * 1.4), bz = -(WD + 1.6), E = p.exit; p.y = 0; p.vy = 0;
    if (E) { // EXPULSADO: reclama un momento, agacha la cabeza y se va caminando por la banda
      E.t += dt; const dx = bx - E.x, dz = bz - E.z, d = hyp(dx, dz);
      if (E.v == null) E.v = clamp(d / 6.5, 1.5, 4.6);
      if (E.t < 1.3) { p.vx = p.vz = 0; }
      else if (d > 0.12) { const v = E.v * Math.min(1, (E.t - 1.3) * 2), s = Math.min(d, v * dt); E.x += dx / d * s; E.z += dz / d * s; p.vx = dx / d * v; p.vz = dz / d * v; p.f += adiff(p.f, Math.atan2(dz, dx)) * Math.min(1, dt * 6); }
      else p.exit = null;
      p.x = E.x; p.z = E.z;
    } else { p.x = bx; p.z = bz; p.vx = p.vz = 0; p.f += adiff(p.f, Math.PI / 2) * Math.min(1, dt * 6); }
    p.stun = Math.max(p.stun, 0.05); p.slideT = 0; p.dashT = 0; p.downT = 0; p.recT = 0; p.slipT = 0; p.chg = 0; p.chgT = 0; p.intent = null; p.anim = 0; // con stun nadie lo busca para pases ni balones
    if (m.ball.owner === p.i) { m.ball.owner = -1; m.ball.hold = false; }
  }
}

// ARQUERO MANEJADO POR UNA PERSONA -------------------------------------------------
// dónde pararse: en el medio del ángulo que forman los palos con el balón. sale: 0 = normal, 1 = achicando (adelantado para tapar más arco)
export function gkSpot(m, p, sale) {
  const b = m.ball, sg = sgOf(p.t), ox = ownX(p.t), gx = Math.max(0.4, sg * (b.x + b.vx * 0.08 - ox)), bz = b.z + b.vz * 0.08, u1 = hyp(gx, GW - bz) || 1, u2 = hyp(gx, -GW - bz) || 1, dx = -gx / u1 - gx / u2, dz = (GW - bz) / u1 + (-GW - bz) / u2, dist = hyp(gx, bz);
  let out = dist > 24 ? 1.6 : clamp(1.2 + (24 - dist) * 0.05, 1.2, 2); if (sale) out = dist > 24 ? 3 : clamp(dist * 0.32, 1.4, 4.2); out = Math.max(0.7, Math.min(out, gx - 0.9));
  let tz = clamp(bz + dz * clamp((gx - out) / Math.max(0.2, -dx), 0, 60), -(GW - 0.3), GW - 0.3); if (gx < 3 && Math.abs(bz) > GW) tz = Math.sign(bz) * (GW - 0.65);
  return [ox + sg * out, tz];
}
// ESTIRADA A TIEMPO: aprietas y el arquero espera el momento justo para volar. Con flecha va al lado que digas (aunque te equivoques); sin flecha lee el balón
function estirarse(m, p, dt) {
  const E = p.est, b = m.ball, q = cruce(b, p.x), arr = Math.abs(p.in.z) > 0.3 ? Math.sign(p.in.z) : 0; E.t += dt; if (arr) E.s = arr;
  if (b.owner === p.i || b.owner >= 0 || !inOwnArea(p) || E.t > 0.75) { p.est = null; if (b.owner !== p.i && b.owner >= 0 && m.P[b.owner].t !== p.t) lanza(m, p, E.s || Math.sign(b.z - p.z) || 1); return; }
  const d0 = q.z - p.z + (E.s ? 0 : E.ez), s = E.s || Math.sign(d0) || 1, dz = d0 * s, D = Math.max(0, dz - alcance(clamp(q.y, BR, 2.4))), mx = gkVel(p) * (E.s ? 0.8 : 0.6), tarde = E.s ? 0.035 : 0.04 + E.et; // eligiendo el lado sale mejor que dejándolo leer solo
  if (q.t > 1.1) { if (E.t > 0.35) { p.est = null; lanza(m, p, s); } return; }
  if (E.t > 0.1 && Math.abs(q.z) < GW + 0.8) p.estZ = d0 * 0.3; // mientras espera, da el paso hacia donde viene
  if (dz < 0.55 && !E.s) { if (q.t < 0.12) { p.est = null; p.bono = m.elapsed + 0.3; if (q.y > 1.7 && p.y <= 0.02) p.vy = 3.2; } return; } // le viene al cuerpo: se planta y la agarra
  if (q.t < 0.15 - tarde + D / mx) { p.est = null; if (E.t < 0.14 && E.s && dz > 0) { p.bono = m.elapsed + 0.5; emit(m, { k: 'reflejo', i: p.i }); } doDive(m, p, s); p.dvV = Math.min(p.dvV, mx); p.torpe = 0.14; p.torpeU = m.elapsed + 0.8; }
}
function lanza(m, p, s) { if (p.stun <= 0 && p.slideT <= 0 && p.recT <= 0 && p.chilT <= 0 && p.tackleT <= 0) doDive(m, p, s); }
// A LOS PIES: se tira delante del que la lleva para quitársela con las manos
function aLosPies(m, p, c) {
  const b = m.ball, tx = b.x + c.vx * 0.16 - p.x, tz = b.z + c.vz * 0.16 - p.z, d = hyp(tx, tz) || 1, lat = -tx * Math.sin(p.f) + tz * Math.cos(p.f), s = Math.abs(p.in.z) > 0.3 ? Math.sign(p.in.z) : Math.abs(lat) > 0.1 ? Math.sign(lat) * (Math.cos(p.f) >= 0 ? 1 : -1) : Math.sign(c.vz) || 1;
  p.dvS = s * Math.cos(p.f) >= 0 ? 1 : -1; p.dvY = 0.35; p.dvV = clamp((d - 0.7) / 0.22, 2, 7); p.dx = tx / d; p.dz = tz / d; p.diveT = p.dvD = 0.42; p.dashT = 0; p.pies = 1; emit(m, { k: 'dive' });
}
function manosAlPie(m, p) { // cada paso mientras vuela a los pies: ¿llegan las manos o el cuerpo al balón?
  const b = m.ball, c = b.owner >= 0 ? m.P[b.owner] : null; if (!c || c.t === p.t || b.hold || b.y > 1 || !inOwnArea(p)) { if (!c) p.pies = 0; return; }
  const [A, B] = gkBody(p), q = segDist([b.x, b.y, b.z], [b.x, b.y, b.z], A, B); if (q[0] > 0.62) return; p.pies = 0;
  const lejos = hyp(b.x - c.x, b.z - c.z); if (c.dodge > 0 || c.shield > 0 || m.rng() > clamp(0.42 + (p.at.gk - c.at.drib) / 160 + (lejos - 0.6) * 0.5, 0.15, 0.9)) { emit(m, { k: 'msg', s: '¡LO GAMBETEÓ!', t: c.t }); return; }
  c.stbT = Math.max(c.stbT, 0.5); emit(m, { k: 'bump', i: c.i, h: 'pie', v: p.i }); takeBall(m, p); b.hold = true; b.holdT = 0; b.vx = b.vz = b.vy = 0; p.rec.tk++; emit(m, { k: 'msg', s: '🧤 ¡A LOS PIES!', t: p.t }); emit(m, { k: 'save', i: p.i, w: 'atrapa' });
}
function doDive(m, p, dirZ, dur, vel) {
  p.pies = 0;
  if (p.diveT > 0 || p.recT > 0) return false;
  const s = dirZ >= 0 ? 1 : -1, q = cruce(m.ball, p.x), dz = (q.z - p.z) * s, mx = gkVel(p);
  p.dvS = s * Math.cos(p.f) >= 0 ? 1 : -1; p.dvY = clamp(q.y, BR, 2.4);
  if (vel == null) { const ok = q.t < 0.6 && dz > 0; vel = ok ? clamp((dz - alcance(p.dvY)) / Math.max(0.08, q.t - 0.05), 1.2, mx) : mx * 0.7; if (ok) dur = q.t + 0.12; } // sale lo justo para que lleguen las manos, sin pasarse de largo
  p.dvV = vel; p.dx = 0; p.dz = s; p.diveT = clamp(dur ?? 0.45, 0.2, 0.45); p.dashT = 0;
  p.dvD = p.diveT; emit(m, { k: 'dive' });
  return true;
}
export const gkVel = (p) => (4.4 + p.at.gk / 50) * (p.human ? 1.1 : 0.78 + 0.32 * gkSkill(p.lv).k); // velocidad de la estirada

// CUERPO DEL ARQUERO: una cápsula (de los pies a la cabeza; volando, hasta las manos) que sigue a la figura que se ve
export function gkBody(p) {
  const y0 = p.y || 0, S = Math.sin(p.f), C = Math.cos(p.f);
  let roll = 0, lift = 0, off = 0, h1 = 1.62;
  if (p.diveT > 0) { const at = (p.dvD || 0.45) - p.diveT, k = Math.min(1, at / 0.12), q = Math.min(1, at / 0.42); roll = k * vuelco(p.dvY || 0.5); lift = Math.sin(q * Math.PI) * alza(p.dvY || 0.5) + 0.15 * (1 - q); off = -ATRAS * k; h1 = 1.62 + 0.55 * k; }
  else if (p.recT > 0 && p.dvD > 0) { const q = clamp(1 - p.recT / (p.human ? 0.45 : gkSkill(p.lv).rec), 0, 1); roll = 1.45 * (1 - q * q); lift = 0.05; off = -ATRAS * (1 - q); h1 = 1.62 + 0.4 * (1 - q); }
  const s = p.dvS || 1, at = (h) => { const l = s * (off + Math.sin(roll) * h); return [p.x - S * l, y0 + lift + Math.cos(roll) * h, p.z + C * l]; };
  return [at(0.3), at(h1)];
}
// distancia más corta entre dos tramos (p→q y a→b): [distancia, avance en p→q, punto en a→b]
function segDist(p, q, a, b) {
  const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2], A = dot(u, u), B = dot(u, v), Cc = dot(v, v), D = dot(u, w), E = dot(v, w), den = A * Cc - B * B;
  let s = den > 1e-9 ? clamp((B * E - Cc * D) / den, 0, 1) : 0, t = Cc > 1e-9 ? (B * s + E) / Cc : 0;
  if (t < 0) { t = 0; s = A > 1e-9 ? clamp(-D / A, 0, 1) : 0; } else if (t > 1) { t = 1; s = A > 1e-9 ? clamp((B - D) / A, 0, 1) : 0; }
  const c = [a[0] + v[0] * t, a[1] + v[1] * t, a[2] + v[2] * t];
  return [Math.hypot(p[0] + u[0] * s - c[0], p[1] + u[1] * s - c[1], p[2] + u[2] * s - c[2]), s, c];
}
const GK_R = 0.56; // cuerpo + balón
// El balón nunca atraviesa al arquero: si le pega al cuerpo, lo atrapa o rebota. Si pasa cerca, estira la mano: llega o no según qué tan lejos y qué tan fuerte va.
function gkBlock(m, x0, y0, z0, dt) {
  const b = m.ball, r = m.rng;
  for (const t of [0, 1]) {
    const k = keeperOf(m, t); if (!k || k.outT > 0 || Math.abs(k.x - b.x) > 5 || Math.abs(k.z - b.z) > 5) continue;
    if (b.lastTouch === k.i && b.noPick > 0) continue;
    const spd = hyp(b.vx, b.vz, b.vy), shot = b.shot && m.P[b.shot.by] && m.P[b.shot.by].t !== t ? b.shot : null;
    if (!shot && spd < 14) continue; // los balones tranquilos se recogen como siempre
    const [A, B] = gkBody(k), P0 = [x0 + k.vx * dt, y0, z0 + k.vz * dt], P1 = [b.x, b.y, b.z], [d, u, c] = segDist(P0, P1, A, B);
    const hands = inOwnArea(k) && k.stun <= 0 && k.downT <= 0, body = d < GK_R, G = k.human ? 0.75 : gkSkill(k.lv).k;
    const manos = body && shot && k.diveT > 0 && hyp(c[0] - A[0], c[1] - A[1], c[2] - A[2]) > 0.68 * hyp(B[0] - A[0], B[1] - A[1], B[2] - A[2]); // llega estirado, solo con las manos: un cañonazo se las puede doblar
    if (!body || manos) {
      if (!shot || !hands || shot.gkTry === k.i) continue;
      const ext = (k.diveT > 0 ? 0.12 : k.recT > 0 ? 0.05 : 0.6) + GKT.ext + k.at.gk / 500 + (k.human ? 0 : gkSkill(k.lv).ext) + (k.human ? Math.min(0.3, (k.lag || 0) * 2.5) + (k.bono > m.elapsed ? 0.06 : 0) : 0) + (shot.kd === 'cabeza' ? 0.15 : 0);
      if (!manos && d > GK_R + ext || (u >= 1 && (b.x - x0) * (k.x - b.x) > 0)) continue; // todavía se acerca
      shot.gkTry = k.i;
      const far = Math.max(0, (d - GK_R) / ext), corner = clamp((Math.abs(b.z) - 1.2) / (GW - 1.2), 0, 1);
      const miss = clamp(GKT.base + far * GKT.far + corner * GKT.corner + (Math.abs(b.spin) > 0.3 ? 0.08 : 0) + (shot.kd === 'cabeza' || shot.kd === 'palomita' ? 0.05 : 0) + Math.max(0, spd - 20) * (manos ? 0.022 : GKT.spd) + (1 - G) * 0.15 - (k.at.gk - 60) / 250 - (k.bono > m.elapsed ? 0.06 : 0) + (k.human && k.torpeU > m.elapsed ? k.torpe : 0), 0.04, 0.95);
      if (r() < miss) { if (manos) { b.vx *= 0.75; b.vz += (Math.sign(b.z - c[2]) || 1) * (0.8 + 1.6 * r()); b.vy += (Math.sign(b.y - c[1]) || 1) * 1.2 * r(); b.spin = 0; emit(m, { k: 'bounce', v: 0.7 }); emit(m, { k: 'msg', s: '¡SE LE DOBLÓ LA MANO!', t: -1 }); } else if (far < 0.35) { b.vz += (b.z - c[2]) * 0.5; emit(m, { k: 'msg', s: '¡LA ROZÓ!', t: -1 }); } continue; }
    }
    // contacto: el balón queda donde tocó, no del otro lado
    b.x = P0[0] + (P1[0] - P0[0]) * u; b.y = Math.max(BR, P0[1] + (P1[1] - P0[1]) * u); b.z = P0[2] + (P1[2] - P0[2]) * u;
    if (Math.abs(b.x) > L - 0.05) b.x = Math.sign(b.x) * (L - 0.05);
    const dirx = sgOf(t); b.spin = 0; b.top = 0; b.cross = null; b.passTo = -1; b.shot = null; b.lastTouch = k.i;
    // ¿la atrapa? depende de la velocidad, de qué tan centrada le llega, de si vuela y de sus manos
    const segura = 14 + k.at.gk / 7 + (G - 0.7) * 10 - (k.diveT > 0 ? 4 : 0), agarra = spd < segura || r() < clamp(1 - (spd - segura) / 15, 0, 0.92) * (body ? 1 : 0.45) * (k.diveT > 0 ? 0.8 : 1);
    if (hands && agarra) {
      takeBall(m, k); b.hold = true; b.holdT = 0; b.vx = b.vz = b.vy = 0; if (shot) k.rec.sv++;
      emit(m, { k: 'msg', s: '¡ATAJADA!', t: -1 }); emit(m, { k: 'save', i: k.i, w: 'atrapa' }); return true;
    }
    // la manda al córner: volando o con el balón arrinconado, los dedos la desvían por el costado del palo o por encima
    if (hands && shot && Math.abs(k.x) > L - 6 && (k.diveT > 0 || !body) && (Math.abs(b.z) > 1.1 || b.y > 1.5) && r() < 0.25 + 0.55 * G) {
      const sx = -dirx, vx = Math.max(7, Math.abs(b.vx) * 0.45), T = Math.max(0.06, (L - sx * b.x) / vx), arriba = b.y > 1.5 && (Math.abs(b.z) < 1.6 || r() < 0.4), sz = Math.sign(b.z || 1);
      b.vx = sx * vx; if (arriba) { b.vy = clamp((GHT + 0.75 - b.y) / T + 0.5 * GRAV * T, 3, 13); b.vz *= 0.25; } else { b.vz = sz * clamp((GW + 0.9 - Math.abs(b.z)) / T, 3, 17); b.vy = Math.max(0.5, b.vy * 0.2 + 1); }
      b.noPick = 0.3; k.rec.sv++; emit(m, { k: 'msg', s: '🧤 ¡LA MANDÓ AL CÓRNER!', t: -1 }); emit(m, { k: 'save', i: k.i, w: 'corner' }); return true;
    }
    // rebote: siempre hacia afuera del arco, más hacia el costado si le pegó de lado
    const side = Math.abs(b.z) > 0.8 ? Math.sign(b.z) : b.z - c[2] >= 0 ? 1 : -1, lat = clamp(Math.abs(b.z - c[2]) / 0.5, 0, 1);
    b.vx = dirx * Math.max(4.5, Math.abs(b.vx) * (0.28 + r() * 0.24)); b.vz = b.vz * 0.2 + side * (!k.human && r() < gkSkill(k.lv).spill ? 0.6 + r() : 3 + lat * (2 + r() * 5) + 7 * G); // el bueno la manda al costado, el malo la deja al medio
    b.vy = Math.abs(b.vy) * 0.25 + 1.5 + r() * 2.2; b.noPick = 0.15;
    if (hands) { if (shot) k.rec.sv++; emit(m, { k: 'msg', s: body ? '¡PARADÓN!' : '🧤 ¡LA SACÓ CON LOS DEDOS!', t: -1 }); emit(m, { k: 'save', i: k.i, w: body ? 'cuerpo' : 'dedos' }); }
    else { emit(m, { k: 'bounce', v: 0.9 }); emit(m, { k: 'deflect' }); }
    return true;
  }
  return false;
}
export const GKT = { ext: 0.1, base: 0.02, far: 0.35, corner: 0.12, spd: 0.01 }; // qué tanto falla con las manos

/* ---------------- entrada humana → intención ---------------- */
// quién pica: el bot más adelantado que esté libre; a dónde: hacia el arco, por el lado con menos rivales
export function askRun(m, p, carrier) {
  const sg = sgOf(p.t), c = m.P.filter((q) => q.t === p.t && !q.human && q !== carrier && q.role !== 'POR' && !(q.outT > 0) && q.stun <= 0 && !(q.runT > 0.8)); if (!c.length) return false;
  const sc = (q) => sg * q.x - hyp(q.x - carrier.x, q.z - carrier.z) * 0.25 + (q.role === 'DEF' ? -6 : 0), q = c.sort((a, b2) => sc(b2) - sc(a))[0];
  const x = sg * Math.min(L - 4.5, Math.max(sg * q.x, sg * carrier.x) + 9); let bz = q.z, bs = -1e9;
  for (const dz of [-7, -4, 0, 4, 7]) { const z = clamp(q.z + dz, -(WD - 2), WD - 2); let near = 9; for (const o of m.P) if (o.t !== p.t && o.role !== 'POR' && !(o.outT > 0)) near = Math.min(near, hyp(o.x - x, o.z - z)); const s = near - Math.abs(dz) * 0.15 - (Math.abs(z - carrier.z) < 2 ? 1.5 : 0); if (s > bs) { bs = s; bz = z; } }
  q.runT = 2.6; q.runTo = [x, bz]; q.ai.t = 0; emit(m, { k: 'ask', i: p.i, q: q.i }); return true;
}
function processHuman(m, p, dt) {
  const b = m.ball, I = p.in, P0 = p.prev;
  const press = (k) => I[k + 'N'] !== P0[k + 'N'];
  if (p.role === 'POR') { // PENAL: el arquero elige su lado antes de que pateen (la flecha queda elegida; Espacio o ↓ = al centro)
    const K = m.fk && m.fk.pen && m.fk.i !== p.i ? m.fk : null, a = Math.abs(I.x) > 0.3 ? Math.sign(I.x) : 0;
    if (K) { if (a) K.gs = a * Math.sign(K.gx); else if (press('sh') || I.z > 0.6) K.gs = 0; } else if (p.penW) { if (m.elapsed > p.penW.t) p.penW = null; else if (a) { penLanza(m, p, a * p.penW.sg, p.penW.z); p.penW = null; } }
  }
  const owns = b.owner === p.i;
  const carrier = b.owner >= 0 ? m.P[b.owner] : null;
  // disparo (Shift)
  if (p.chg === 1) {
    p.chgT = Math.min(1, p.chgT + dt / (0.85 * TUNE.pace)); // se llena en 0,85 s reales, como en la beta
    // carga completa (0,9 s): sale el superelevado a tope sin tener que soltar
    if (TUNE.shotHold && owns && I.sh && p.chgT >= 1) { p.intent = { k: 'shot', c: 1, lift: true }; p.chg = 0; p.chgT = 0; }
    else if (!I.sh) {
      if (TUNE.shotHold && owns) { p.intent = { k: 'shot', c: Math.max(TOQUE, p.chgT), low: p.chgT < TOQUE, lift: p.chgT >= TOQUE }; }
      else p.intent = { k: 'shot', c: p.chgT };
      p.chg = 0;
    }
  } else if (press('sh')) {
    const d = hyp(b.x - p.x, b.z - p.z);
    if (owns) { if (TUNE.shotHold && I.sh) { p.chg = 1; p.chgT = 0; } else p.intent = { k: 'shot', c: TUNE.shotHold ? TOQUE : SHOT_C, low: !!TUNE.shotHold }; } // tiro al instante, siempre fuerte (con shotHold: se decide al soltar)
    else if (!carrier && d < 2.4 && b.y > 0.8) p.intent = { k: 'volley' };
    else if (!carrier && d < 1.7) {
      // en tu mitad = DESPEJE hacia adelante; en la mitad rival = tiro
      const sgF = Math.sign(goalX(p.t));
      if (sgF * p.x < 0) p.intent = { k: 'shot', c: SHOT_C, dir: Math.atan2(clamp(p.in.z, -0.6, 0.6), sgF), clear: true };
      else p.intent = { k: 'shot', c: PRIMERA };
    }
    else if (p.role === 'POR' && !carrier && inOwnArea(p)) { if (m.fk && !m.fk.pen) p.intent = { k: 'dive' }; else if (m.fk || m.tanda || p.penU > m.elapsed) { /* en el penal ya eligió */ } else if (!p.est) p.est = { t: 0, s: 0, ez: (m.rng() + m.rng() - 1) * 1.7, et: (m.rng() - 0.3) * 0.16 }; }
    else if (p.role === 'POR' && carrier && carrier.t !== p.t && !m.fk && !b.hold && inOwnArea(p) && hyp(b.x - p.x, b.z - p.z) < 3.4) p.intent = { k: 'pies' };
    else if (!carrier && p.role !== 'POR' && b.y > 0.3 && b.y < 1.35 && d < 3.8 && d > 1.2 && Math.sign(goalX(p.t)) * p.x > L - 13 && hyp(b.vx, b.vz) > 3) p.intent = { k: 'dhead' }; // palomita
    else if (!carrier && p.role !== 'POR' && (b.y > 1.0 || b.vy > 2.5) && aerialPlan(m, p, 1.3)) p.aer = { mode: Math.sign(goalX(p.t)) * p.x > L * 0.2 ? 'shot' : 'clear', exp: m.elapsed + 1.5, err: 0 };
    else if (!carrier && p.role !== 'POR' && d < 9) p.buf = { k: 'shot', t: 0.45 + (p.lag || 0) }; // de primera: le pegas apenas llegue
    else if (carrier && carrier.t !== p.t && hyp(carrier.x - p.x, carrier.z - p.z) < 2.3) p.intent = { k: 'tackle' }; // despeje: le quitas el balón del pie
    else if (p.role === 'POR' && inOwnArea(p) && !(m.fk && m.fk.pen)) p.intent = { k: 'dive' };
  }
  if (m.fk && m.fk.pen) p.penU = m.elapsed + 1.5; if (p.est) estirarse(m, p, dt); // penal: ahí sí hay que adivinar
  // pase (S): toque = corto, mantener = largo
  if (p.chg === 2) {
    p.chgT = Math.min(1.2, p.chgT + dt * (p.chgT > 0.22 ? 2 : 1.2)); // se llena rápido, como en la beta
    if (!I.pa || p.chgT >= 0.82) { const long = p.chgT > 0.22; p.intent = { k: 'pass', long, c: clamp((p.chgT - 0.22) / 0.6, 0, 1), auto: !long }; p.chg = 0; }
  } else if (press('pa')) {
    const rival = carrier ? carrier.t !== p.t : b.owner < 0 && b.lastTouch >= 0 && m.P[b.lastTouch].t !== p.t && b.passTo !== p.i && b.y < 0.9 && hyp(b.x - p.x, b.z - p.z) > 1.2; // la tiene el rival o la acaba de soltar
    if (owns) { if (I.pa) { p.chg = 2; p.chgT = 0; } else p.intent = { k: 'pass', long: false, c: 0, auto: true }; }
    else if (rival && !m.fk && !b.hold && !(p.role === 'POR' && inOwnArea(p))) p.slQ = 0.45; // barrida: a cualquier distancia; si aún te estás levantando, sale apenas puedas
    else if (!carrier && p.role !== 'POR' && (b.y > 1.0 || b.vy > 2.5) && aerialPlan(m, p, 1.3)) p.aer = { mode: 'pass', exp: m.elapsed + 1.5, err: 0 };
    else if (!carrier && hyp(b.x - p.x, b.z - p.z) < 9) p.buf = { k: 'pass', t: 0.45 + (p.lag || 0) };
    else if (carrier && carrier.t === p.t) { p.call = 1.5; if (!carrier.human) carrier.ai.t = Math.min(carrier.ai.t, 0.04); emit(m, { k: 'call', i: p.i, by: carrier.i }); }
  }
  if (p.slQ > 0) { p.slQ -= dt; if (owns || (carrier && carrier.t === p.t)) p.slQ = 0; else if (p.cd.slide <= 0) { const d = hyp(b.x - p.x, b.z - p.z); p.intent = { k: 'slide', ang: hyp(I.x, I.z) > 0.15 || d > 5 ? undefined : Math.atan2(b.z + b.vz * 0.15 - p.z, b.x + b.vx * 0.15 - p.x) }; } } // sin flecha y cerca: va directo a la pelota
  // Shift defendiendo = PRESIÓN: vas solo encima del que lleva el balón
  if (I.sp && !owns && carrier && carrier.t !== p.t && p.role !== 'POR' && hyp(carrier.x - p.x, carrier.z - p.z) < 20) p.press = 0.12;
  // PEDIR DESMARQUE (Q): un compañero pica al espacio mientras el equipo tiene el balón
  if ((I.ruN | 0) !== (P0.ruN | 0) && carrier && carrier.t === p.t && !m.fk) askRun(m, p, carrier);
  P0.ruN = I.ruN;
  // regate (D)
  if (press('dr') && owns && !b.hold) p.intent = { k: 'drib' };
  P0.sh = I.sh; P0.pa = I.pa; P0.dr = I.dr; P0.shN = I.shN; P0.paN = I.paN; P0.drN = I.drN;
}

export function inOwnArea(p) {
  const gx = ownX(p.t);
  return Math.abs(p.x - gx) < AREA_X && Math.abs(p.z) < AREA_Z;
}

const apurado = (m, p) => m.P.some((q) => q.t !== p.t && q.stun <= 0 && hyp(q.x - p.x, q.z - p.z) < 1.9); // con un rival encima el bot no espera a acomodarse
function applyIntent(m, p) {
  let it = p.intent; p.intent = null;
  if (p.arm) { if (m.ball.owner !== p.i || m.ball.hold || p.stun > 0 || (m.fk && m.fk.i !== p.i)) { p.arm = null; p.armT = 0; return; } if (p.armT > 0) return; it = p.arm; if (!p.human && !m.fk && hyp(m.ball.x - p.x, m.ball.z - p.z) > 1 && (it.wait = (it.wait || 0) + 1 / 60) < (apurado(m, p) ? 0.15 : 0.45)) return; p.arm = null; if (m.fk && it.in0 && hyp(p.in.x, p.in.z) < 0.2) { p.in.x = it.in0[0]; p.in.z = it.in0[1]; } } // ya está armando el golpe (penal o tiro libre: vale la flecha que tenías al soltar)
  if (!it || m.out) return;
  if (m.fk && m.fk.pen && m.fk.i === p.i && !it.armed) { if (p.human && it.k === 'shot') penCorre(m, p, it.low ? 0.12 : it.c); else if (p.human && it.k === 'pass') penCorre(m, p, 0.12); return; } // primero corre
  const free = p.stun <= 0 && p.slideT <= 0 && p.recT <= 0 && p.spinT <= 0 && p.dashT <= 0 && p.chilT <= 0 && p.diveT <= 0 && p.tackleT <= 0 && p.dhT <= 0 && p.scT <= 0;
  if (!free) return;
  if (m.fk && m.fk.setup > 0) return; // reposición del tiro libre
  const b = m.ball;
  if ((it.k === 'shot' || it.k === 'pass') && b.owner === p.i && !b.hold && !m.fk && hyp(b.x - p.x, b.z - p.z) > (p.human ? 1.15 : 0.95) && (it.wait = (it.wait || 0) + 1 / 60) < (p.human ? 0.8 : apurado(m, p) ? 0.12 : 0.35)) { p.intent = it; return; } // llegar al balón para pegarle
  if ((it.k === 'shot' || it.k === 'pass') && TUNE.armT > 0 && !it.armed && b.owner === p.i && !b.hold && (!m.fk || (m.fk.i === p.i && it.k === 'shot'))) {
    it.armed = 1; if (m.fk) it.in0 = [p.in.x, p.in.z]; p.arm = it; p.armT = TUNE.armT; const q = it.k !== 'pass' ? null : it.target != null ? m.P[it.target] : p.human && it.auto ? passPlan(m, p, inputDir(p)).q : null; p.armF = q ? Math.atan2(q.z - p.z, q.x - p.x) : null; return;
  }
  if (it.k === 'shot' && m.fk && m.fk.pen && m.fk.i === p.i) {
    // penal visto desde la espalda: ← / → apuntan a las esquinas tal como se ven en pantalla
    const gx = goalX(p.t), sg = Math.sign(gx), tz = p.human ? sg * (m.fk.sd || 0) * (GW - 0.6) : m.fk.tz || 0;
    doShot(m, p, it.c, { ...it, dir: Math.atan2(tz - p.z, gx - p.x) });
  }
  else if (it.k === 'shot') { if (b.owner === p.i || b.owner < 0) doShot(m, p, it.c, it); }
  else if (it.k === 'volley') { if (b.owner < 0) doShot(m, p, 1, { ...it, volley: true }); }
  else if (it.k === 'pass') { if (b.owner === p.i) { if (it.auto && p.human) passAssist(m, p); else doPass(m, p, it.long, it.c, it.target != null ? m.P[it.target] : null, !!it.thru, !!it.lead, !!it.cross); } }
  else if (it.k === 'dhead') { if (b.owner < 0 && p.y <= 0.02) doDiveHeader(m, p); }
  else if (it.k === 'drib') { if (b.owner === p.i && !b.hold && !m.fk) doDribble(m, p, it.type); }
  else if ((it.k === 'tackle' || it.k === 'slide') && m.fk) { /* tiro libre: no se puede */ }
  else if (it.k === 'tackle') { const c = b.owner >= 0 ? m.P[b.owner] : null; if (c && c.t !== p.t && !b.hold) doTackle(m, p); }
  else if (it.k === 'slide') { if (b.owner !== p.i) doSlide(m, p, it.ang ?? (hyp(p.in.x, p.in.z) > 0.15 ? inputDir(p) : null)); }
  else if (it.k === 'pies') { const c = b.owner >= 0 ? m.P[b.owner] : null; if (c && c.t !== p.t) aLosPies(m, p, c); }
  else if (it.k === 'dive') { if (p.role === 'POR') doDive(m, p, it.dz ?? (hyp(p.in.x, p.in.z) > 0.15 ? p.in.z : b.z - p.z), it.dur, it.v); }
}

/* ---------------- movimiento ---------------- */
function updPlayer(m, p, dt) {
  const b = m.ball, play = m.ph === PH.PLAY;
  for (const k in p.cd) p.cd[k] = Math.max(0, p.cd[k] - dt);
  const prevSlide = p.slideT, prevDive = p.diveT, prevTk = p.tackleT, prevDh = p.dhT, prevGo = p.goT;
  for (const k of TIMERS) p[k] = Math.max(0, p[k] - dt);
  if (prevDh > 0 && p.dhT <= 0) p.recT = Math.max(p.recT, 0.5); // tras la palomita queda en el suelo
  if (prevGo > 0 && p.goT <= 0 && b.owner === p.i) { p.dx = Math.cos(p.f); p.dz = Math.sin(p.f); p.dashT = 0.22; emit(m, { k: 'dash' }); }
  if (b.owner !== p.i) p.shAuto = false;
  if (p.armT > 0 && p.armF != null && play) p.faceTo = p.armF; // el cuerpo se acomoda hacia donde va a pasar
  if (p.buf) { p.buf.t -= dt; if (p.buf.t <= 0 || b.owner === p.i) p.buf = null; }
  // salto: sube y baja con gravedad
  if (p.y > 0 || p.vy > 0) { p.vy -= PGRAV * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; } }
  if (!fin(p.y) || p.y > 4) { p.y = 0; p.vy = 0; }
  if (prevSlide > 0 && p.slideT <= 0 && p.stun <= 0) p.recT = p.slideBall || p.slideHit ? 0.3 : 0.65; // fallar cuesta, pero se levanta rápido
  if (prevDive > 0 && p.diveT <= 0) p.recT = p.human || p.role !== 'POR' ? 0.45 : gkSkill(p.lv).rec;
  if (prevTk > 0 && p.tackleT <= 0 && !p.tkDone && p.stun <= 0) p.recT = Math.max(p.recT, 0.25); // estirón al aire
  let ix = p.in.x, iz = p.in.z; let mm = hyp(ix, iz);
  if (false && b.owner === p.i && !p.human && !b.hold && play) { const dbx = b.x + b.vx * 0.12 - p.x, dbz = b.z + b.vz * 0.12 - p.z, dbm = hyp(dbx, dbz); if (dbm > 0.85) { ix = dbx / dbm; iz = dbz / dbm; mm = 1; } } // el bot va detrás de su balón
  if (!fin(mm)) { ix = iz = 0; mm = 0; }
  if (mm > 1) { ix /= mm; iz /= mm; mm = 1; }
  if (!play) { ix = iz = 0; mm = 0; }
  const fkTaker = m.fk && m.fk.i === p.i && b.owner === p.i;
  let aimX = ix, aimZ = iz;
  if (fkTaker || (m.fk && m.fk.pen && p.role === 'POR')) { ix = iz = 0; mm = 0; }
  let walkTo = false; const dogBack = m.ph === PH.DOG && m.dog && m.dog.dur - m.dog.t < 3.1, back = (m.ph === PH.GOAL && m.gs === 'back') || dogBack; // tras un suceso también vuelven caminando a su sitio
  const fest = m.ph === PH.GOAL && m.gs === 'fest' && !m.drill && m.festI >= 0 && p.role !== 'POR' && p.t === m.P[m.festI].t && !(p.outT > 0) ? GO_T.fest - m.gst : -1;
  const fighting = m.fight && (m.fight.a === p.i || m.fight.b === p.i);
  if (fighting) { // se empujan cara a cara
    const o = m.P[m.fight.a === p.i ? m.fight.b : m.fight.a], dx = o.x - p.x, dz = o.z - p.z, d = hyp(dx, dz) || 1;
    const w = d - fightGap(m.fight.t); ix = iz = 0; mm = 0; if (Math.abs(w) > 0.12) { const q = Math.sign(w) * Math.min(0.55, 0.2 + Math.abs(w) * 0.4); ix = dx / d * q; iz = dz / d * q; mm = Math.abs(q); } p.faceTo = Math.atan2(dz, dx);
  }
  else if (m.fight && play && p.role !== 'POR' && !(p.outT > 0) && m.fight.t > 0.7 && m.fight.t < FIGHT_T - 0.9) { // los compañeros corren a separar
    const [tx, tz] = fightSpot(m, p), dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz); ix = iz = 0; mm = 0;
    if (d > 0.2) { const k = Math.min(1, d / 1.4) * 0.95; ix = dx / d * k; iz = dz / d * k; mm = k; } if (d < 1.2) p.faceTo = Math.atan2((m.P[m.fight.a].z + m.P[m.fight.b].z) / 2 - p.z, (m.P[m.fight.a].x + m.P[m.fight.b].x) / 2 - p.x); walkTo = d > 0.2;
  }
  else if (fest >= 0) { // FESTEJO: el goleador corre a la banda, se da la vuelta y celebra; los demás llegan a rodearlo
    const g = m.P[m.festI]; ix = iz = 0; mm = 0; p.backV = 0;
    let tx = m.festT[0], tz = m.festT[1], v = 7.2, go = fest > 0.25 && fest < 2;
    if (p !== g) { const j = [1, 2, 3, 4].filter((s) => s !== g.s).indexOf(p.s), a = Math.atan2(m.festT[1], m.festT[0] * 0.4) + (j - 1) * 0.95; tx = clamp(m.festT[0] + Math.cos(a) * 1.9, -(L - 1), L - 1); tz = clamp(m.festT[1] + Math.sin(a) * 1.9, -(WD - 1), WD - 1); v = 6.4 - j * 0.5; go = fest > 0.5 + j * 0.25; }
    const dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz);
    if (go && d > 0.3) { ix = dx / d; iz = dz / d; mm = 1; p.backV = Math.min(v, d * 4 + 0.6); walkTo = true; }
    else p.faceTo = p === g ? Math.atan2(-g.z, -g.x * 0.5) : Math.atan2(g.z - p.z, g.x - p.x);
  }
  else if (m.out && play && !(p.human && p.i !== m.out.i) && m.out.t > 0.3) { // saque de arquero: él va por la pelota y los demás se acomodan
    const g = m.out.tg[p.i]; ix = iz = 0; mm = 0; walkTo = true;
    if (g) { const dx = g[0] - p.x, dz = g[1] - p.z, d = hyp(dx, dz); if (d > 0.3) { const k = Math.min(1, d / 1.1); ix = dx / d * k; iz = dz / d * k; mm = k; } else p.faceTo = Math.atan2(b.z - p.z, b.x - p.x); }
  }
  else if (back) {
    const [tx, tz] = koPos(p, dogBack ? m.dog.team : m.conceder), left = dogBack ? m.dog.dur - m.dog.t : m.gst, dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz); ix = iz = 0; mm = 0; p.backV = 0;
    if (d > 0.12) { ix = dx / d; iz = dz / d; mm = 1; p.backV = Math.min(10, Math.max(1.6, d / Math.max(0.3, left - 0.45)), d * 5); walkTo = true; } else p.faceTo = sgOf(p.t) > 0 ? 0 : Math.PI;
  }
  else if (m.fk && m.fk.setup > 0 && play && !fkTaker) { // caminar a su sitio
    const tg = m.fk.tg && m.fk.tg[p.i]; ix = iz = 0; mm = 0;
    if (tg) { const dx = tg[0] - p.x, dz = tg[1] - p.z, d = hyp(dx, dz); if (d > 0.25) { const k = Math.min(1, d / 1.2) * 0.8; ix = dx / d * k; iz = dz / d * k; mm = k; walkTo = true; } else p.faceTo = Math.atan2(b.z - p.z, b.x - p.x); }
  }
  // ARQUERO HUMANO: sin tocar flechas se acomoda solo con pasos cortos; con Correr sale a achicar. Con flechas mandas tú
  const pasoZ = p.estZ; p.estZ = null;
  if (p.human && p.role === 'POR' && play && !m.fk && !m.out && !back && !(fest >= 0) && mm < 0.15 && b.owner !== p.i && !b.hold && b.passTo !== p.i && inOwnArea(p) && !(b.owner >= 0 && m.P[b.owner].t === p.t)) {
    if (pasoZ != null) { iz = clamp(pasoZ * 2, -1, 1) * 0.85; mm = Math.abs(iz); }
    else if (b.shot) { p.verT = (p.verT || 0) + dt; const q = p.verT > 0.16 ? cruce(b, p.x) : null; if (q && q.t < 1.1 && Math.abs(q.z) < GW + 0.6) { iz = clamp((q.z - p.z) * 2, -1, 1) * 0.8; mm = Math.abs(iz); } } // sin tocar nada, al menos da el paso hacia el balón
    else { p.verT = 0; const [tx, tz] = gkSpot(m, p, p.in.sp), dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz), v = p.in.sp ? 1 : 0.55; if (d > 0.12) { mm = Math.min(1, d / 0.7) * v; ix = dx / d * mm; iz = dz / d * mm; } }
  }
  if (p.downT > 0) { ix = iz = 0; mm = 0; p.faceTo = null; }
  const free = play && p.downT <= 0 && p.stun <= 0 && p.slideT <= 0 && p.recT <= 0 && p.spinT <= 0 && p.dashT <= 0 && p.chilT <= 0 && p.diveT <= 0;
  if (p.chg && (!free || (p.chg === 1 && b.owner !== p.i) || (p.chg === 2 && b.owner !== p.i))) { p.chg = 0; p.chgT = 0; }
  // presionar: corre solo hacia el que lleva el balón
  if (p.press > 0 && play && p.human && b.owner >= 0 && m.P[b.owner].t !== p.t && !(m.fk && m.fk.setup > 0)) {
    const c = m.P[b.owner];
    // presionar: ir encima del rival, un poco del lado de nuestro arco, para robarla o taparle el camino
    const gx = ownX(p.t), lead = Math.min(0.45, hyp(c.x - p.x, c.z - p.z) / 14), cx = c.x + c.vx * lead, cz = c.z + c.vz * lead;
    const gdx = gx - cx, gdz = -cz, gl = hyp(gdx, gdz) || 1;
    const tx = cx + gdx / gl * 0.7, tz = cz + gdz / gl * 0.7;
    const dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz);
    if (d > 0.2) { const k = Math.min(1, d / 0.8); ix = dx / d * k; iz = dz / d * k; mm = k; } else { ix = iz = 0; mm = 0; }
    p.faceTo = Math.atan2(cz - p.z, cx - p.x);
  }
  else if (play && p.human && !m.fk && b.owner >= 0 && m.P[b.owner].t !== p.t && p.role !== 'POR' && !p.in.sp) { // CONTENER: cerca del rival y retrocediendo o quieto, no le das la espalda
    const c = m.P[b.owner], dx = c.x - p.x, dz = c.z - p.z, d = hyp(dx, dz); if (d < 4.5 && (mm < 0.1 || (ix * dx + iz * dz) / d < 0.1)) p.faceTo = Math.atan2(dz, dx);
  }
  if (play && estorba(m, p)) { [ix, iz] = salida(m, p); mm = 1; walkTo = true; p.chg = 0; p.chgT = 0; p.intent = null; p.slQ = 0; } // muy cerca del arquero que va a sacar: sale solo
  if (walkTo || fighting || (m.fk && m.fk.setup > 0)) { /* reposición: sin ayudas */ }
  else if (play && b.owner < 0 && b.passTo === p.i && (!p.human || mm < 0.2) && p.stun <= 0) {
    const [tx, tz] = meetPoint(b, p);
    const dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz);
    const reach = p.human ? 99 : 1 + 1.2 * clamp(p.lv / 10, 0.1, 1); // los bots solo dan unos pasos
    if (d > 0.3 && d < reach) { ix = dx / d; iz = dz / d; mm = 1; }
  }
  // ayuda tipo eFootball: si soy el más cercano a un balón suelto, voy a por él
  else if (play && p.human && b.owner < 0 && p.stun <= 0 && p.role !== 'POR') {
    const [tx, tz] = meetPoint(b, p);
    const dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz);
    if (d > 0.3 && d < 14 && !m.P.some((q) => q.t === p.t && q !== p && q.role !== 'POR' && hyp(tx - q.x, tz - q.z) < d - 0.8)) {
      if (mm < 0.2) { ix = dx / d; iz = dz / d; mm = 1; }
      else if (d < 7 && (ix * dx + iz * dz) / d > 0.45) { // corres más o menos hacia el balón: te corrijo un poco
        const nx = ix * 0.5 + dx / d * 0.5, nz = iz * 0.5 + dz / d * 0.5, nl = hyp(nx, nz) || 1; ix = nx / nl * mm; iz = nz / nl * mm;
      }
    }
  }
  // IR A LA PELOTA: la llevas pero se adelantó: tus pasos van primero hacia ella y ahí la tocas para donde apuntas
  else if (play && p.human && !m.fk && b.owner === p.i && !b.hold && mm > 0.2) {
    const dx = b.x + b.vx * 0.12 - p.x, dz = b.z + b.vz * 0.12 - p.z, d = hyp(dx, dz), bs = hyp(b.vx, b.vz), k = (bs > 0.6 ? (b.vx * ix + b.vz * iz) / bs / mm : 1) < 0.82 ? clamp((d - 0.7) * 1.6, 0, 0.8) : clamp((d - 0.85) * 0.9, 0, 0.6); // va a donde apuntas; solo se acomoda si el balón quedó lejos
    if (k > 0) { const nx = ix * (1 - k) + dx / d * mm * k, nz = iz * (1 - k) + dz / d * mm * k, nl = hyp(nx, nz) || 1; ix = nx / nl * mm; iz = nz / nl * mm; }
  }
  // JUEGO AÉREO: ir al punto donde se cabecea y saltar a tiempo
  let aerRun = false;
  if (p.aer && (!play || b.owner >= 0 || m.elapsed > p.aer.exp || p.stun > 0 || p.slideT > 0)) p.aer = null;
  if (p.aer && p.dhT <= 0) {
    const gk = p.aer.mode === 'gk', reachTop = gk ? 2.45 : HEAD;
    const pl = aerialPlan(m, p, 1.3, reachTop);
    if (!pl) { if (p.y <= 0.02) p.aer = null; }
    else {
      const dx = pl.x - p.x, dz = pl.z - p.z, d = hyp(dx, dz);
      if (d > 0.25) { const k = Math.min(1, d / 0.6); ix = dx / d * k; iz = dz / d * k; mm = k; aerRun = d > 2; }
      else { ix = iz = 0; mm = 0; }
      if (p.y <= 0.02 && p.recT <= 0 && p.stun <= 0) {
        const jv = jumpV(p), hReq = pl.y - reachTop;
        if (hReq > 0.02) {
          const hh = Math.min(hReq, jv * jv / (2 * PGRAV) - 0.001), tUp = (jv - Math.sqrt(Math.max(0, jv * jv - 2 * PGRAV * hh))) / PGRAV;
          if (pl.t <= tUp + (p.aer.err || 0) && d < 1.6) { p.vy = jv; p.y = 0.01; emit(m, { k: 'jump', i: p.i }); }
        } else if (pl.t < 0.14 && d < 1.2 && !p.aer.hop && !gk) { p.aer.hop = true; p.vy = 2.6; p.y = 0.01; }
      }
      p.faceTo = Math.atan2(b.z - p.z, b.x - p.x);
    }
  }
  // JOCKEY: presionando de cerca, el defensor retrocede de frente al rival (gira y frena mejor)
  p.jockey = false;
  if (p.press > 0 && b.owner >= 0 && m.P[b.owner].t !== p.t && hyp(m.P[b.owner].x - p.x, m.P[b.owner].z - p.z) < 2.8) p.jockey = true;
  const pace = statMul(p.at.pace);
  p.sprinting = play && mm > 0.1 && (!!p.in.sp || aerRun) && p.stam > 0.03 && !p.chg && free && !(m.fk && m.fk.setup > 0);
  const drain = 0.17 * (1.4 - p.at.phys / 200) * (p.food ? 0.95 : 1); // ~6-7 s de sprint seguido (encebollado: 5% menos)
  p.stam = p.sprinting ? Math.max(0, p.stam - dt * drain) : Math.min(1, p.stam + dt * (mm > 0.1 ? 0.16 : 0.34));
  if (p.press > 0 && play) p.stam = Math.max(0, p.stam - dt * 0.06); // presionar también cansa
  let speed = (p.sprinting ? TUNE.sprint : TUNE.jog) * pace * (0.9 + 0.1 * p.stam);
  if (p.jockey) speed *= 0.88;
  if (p.stbT > 0) speed *= 0.4;
  if (p.goT > 0) speed *= 0.1;
  if (p.shAuto) speed *= 0.8; // protegiendo de espaldas: más lento
  if (p.press > 0 && !p.sprinting) speed *= 1.12;
  if (p.chg) speed *= p.chg === 2 ? 0.9 : 0.75;
  if (b.owner === p.i) speed *= b.hold ? 0.75 : 0.95;
  if (p.slow > 0) speed *= 0.45;
  if (back || fest >= 0) speed = p.backV || 0; // si estaba peleando al caer el gol, aún no tiene valor
  let tvx = ix * speed, tvz = iz * speed, acc = 60;
  if (p.y > 0.02 && p.diveT <= 0 && p.dhT <= 0) { acc = 0; } // en el aire no se cambia de rumbo
  else if (p.stun > 0) { tvx = tvz = 0; acc = 13 * (m.wet ? 0.6 : clamp((m.surf || SURF0).fric / 1.05, 0.85, 1.35)); }
  else if (p.dhT > 0) { tvx = p.dx * 9; tvz = p.dz * 9; acc = 160; }
  else if (p.slideT > 0) { acc = 0; const fr = (m.surf || SURF0).fric / 1.05, k = Math.exp(-1.9 * (m.wet ? 0.55 : clamp(fr, 0.75, 1.7)) * dt); p.vx *= k; p.vz *= k; } // mojado resbala, en arena se clava
  else if (p.diveT > 0) { const dv = p.dvV ?? gkVel(p); tvx = p.dx * dv; tvz = p.dz * dv; acc = 140; }
  else if (p.recT > 0 || p.chilT > 0) { tvx = tvz = 0; acc = p.role === 'POR' && p.dvD > 0 && p.chilT <= 0 ? (m.wet ? 34 : 52) : m.wet ? 12 : 18; }
  else if (p.tackleT > 0) { const tx = b.x - p.x, tz = b.z - p.z, tl = hyp(tx, tz) || 1; tvx = tx / tl * 9.5; tvz = tz / tl * 9.5; acc = 150; }
  else if (p.dashT > 0) { tvx = p.dx * 10; tvz = p.dz * 10; acc = 120; }
  else if (p.spinT > 0) { const dx = mm > 0.1 ? ix : Math.cos(p.f), dz = mm > 0.1 ? iz : Math.sin(p.f); const n = hyp(dx, dz) || 1; tvx = (dx / n) * 7.6; tvz = (dz / n) * 7.6; acc = 70; }
  if (acc === 60) steer(p, tvx, tvz, dt, { pace: p.at.pace, drib: p.at.drib, carrier: b.owner === p.i, human: p.human, stam: p.stam, jockey: p.jockey, phys: p.at.phys, eq: p.eq }); // carrera normal: con inercia
  else if (acc > 0) { const ex = tvx - p.vx, ez = tvz - p.vz, el = hyp(ex, ez); if (el > 0) { const s = Math.min(el, acc * dt) / el; p.vx += ex * s; p.vz += ez * s; } }
  const penK = fkTaker && m.fk.pen; if (penK) penPaso(m, p, dt);
  const x0 = p.x, z0 = p.z;
  p.x = clamp(p.x + p.vx * dt, -(L + 0.3), L + 0.3);
  p.z = clamp(p.z + p.vz * dt, -(WD - 0.2), WD - 0.2);
  if (play) frenaBorde(m, p.t, p, x0, z0);
  rodeaArco(p);
  if (b.hold && b.owner === p.i) { // el portero no sale del área con el balón en las manos
    const gx = ownX(p.t);
    const lx = gx < 0 ? clamp(p.x, -L, -L + AREA_X - 0.2) : clamp(p.x, L - AREA_X + 0.2, L), lz = clamp(p.z, -AREA_Z + 0.2, AREA_Z - 0.2), mx = 0.16; // si la agarró en el borde, da un paso adentro; no salta
    p.x += clamp(lx - p.x, -mx, mx); p.z += clamp(lz - p.z, -mx, mx);
  }
  const f0 = p.f;
  if (p.role === 'POR' && play && b.owner !== p.i && p.diveT <= 0 && p.faceTo == null && inOwnArea(p) && p.y <= 0.02) p.faceTo = Math.atan2(b.z - p.z, b.x - p.x); // arquero: de frente al balón, se mueve de lado
  if (!p.human && p.ai.look && play && !m.fk && p.role !== 'POR' && b.owner !== p.i && p.faceTo == null) p.faceTo = Math.atan2(b.z - p.z, b.x - p.x);
  if (p.stun <= 0 && p.downT <= 0 && p.slideT <= 0 && p.recT <= 0 && p.dashT <= 0 && p.chilT <= 0 && p.diveT <= 0 && p.tackleT <= 0 && p.dhT <= 0 && (play || back || fest >= 0)) {
    if (p.faceTo != null) p.f += adiff(p.f, p.faceTo) * Math.min(1, dt * (p.ai.look && !p.human ? 9 : 15)); // contener mirando al rival
    else if (mm > 0.1) p.f += adiff(p.f, Math.atan2(iz, ix)) * Math.min(1, dt * (p.chg ? 8 : 15));
    else if (fkTaker && m.fk && m.fk.pen) { const K = m.fk, g = K.gx, fin2 = K.run != null && K.run < 0.26 && !K.finta, z = K.run == null || K.run > 0.3 ? 0 : fin2 ? (p.human ? Math.sign(g) * (K.sd || 0) * GW * 0.8 : K.tz || 0) : 0; p.f += adiff(p.f, Math.atan2(z - p.z, g - p.x)) * Math.min(1, dt * 8); } // en el penal siempre mira al arco
    else if (fkTaker && hyp(aimX, aimZ) > 0.1) p.f += adiff(p.f, Math.atan2(aimZ, aimX)) * Math.min(1, dt * 8);
    p.faceTo = null;
  }
  p.fw = p.fw * 0.8 + (adiff(f0, p.f) / Math.max(dt, 1e-3)) * 0.2; if (!fin(p.fw)) p.fw = 0;
  if (p.human && p.lag > 0) { p.hist.push([p.vx, p.vz, p.fw]); if (p.hist.length > 12) p.hist.shift(); } // para mirar atrás con ping
  p.runPh += hyp(p.vx, p.vz) * dt * 0.95;
  if (p.stun <= 0) p.piso = false; else if (p.stun > 0.7) p.piso = true; // golpe fuerte = va al piso; leve = solo trastabilla
  const celebrate = m.celeb === p.t && (m.ph === PH.GOAL || m.ph === PH.END);
  const car = b.owner >= 0 ? m.P[b.owner] : null;
  const gkSet = p.role === 'POR' && !(b.hold && b.owner === p.i) && ((car && car.t !== p.t && hyp(car.x - ownX(p.t), car.z) < 22) || (b.shot && m.P[b.shot.by] && m.P[b.shot.by].t !== p.t));
  p.anim = p.downT > 0 ? (p.downT < 0.85 ? 10 : 7) : fighting ? 14 : celebrate ? 8 : p.stun > 0 ? (p.slipT > 0 ? 10 : !p.piso ? 21 : p.stun < 0.85 ? 10 : 7) : p.diveT > 0 ? 11 : p.dhT > 0 ? 16 : p.slideT > 0 ? 3 : p.recT > 0 ? 10 : p.chilT > 0 ? 9 : p.scT > 0 ? 19 : (p.hdT > 0 || p.y > 0.05) ? (p.role === 'POR' && p.hdT <= 0 ? 20 : 15) : p.stbT > 0 ? 21 : p.thrT > 0 ? 20 : p.spinT > 0 ? 6 : p.dashT > 0 ? 5 : p.fakeT > 0 ? (p.biciT > 0 ? 23 : 4) : p.armT > 0 ? 1 : p.flkT > 0 ? 24 : p.kickT > 0 ? 2 : (p.ctrlT > 0 && p.ctrlK) ? 16 + p.ctrlK : (b.hold && b.owner === p.i) ? 12 : p.chg ? 1 : gkSet ? 13 : p.shAuto ? 22 : p.buf && b.owner < 0 && hyp(b.x - p.x, b.z - p.z) < 5 ? 25 : 0; // 25: espera el balón para pegarle de primera
  if (penK && !(p.armT > 0) && !p.arm && m.fk) p.anim = 0; // esperando o tomando carrera: no amaga la patada en el aire
  if (p.pies && p.diveT > 0 && play) manosAlPie(m, p);
  // quite de pie: se resuelve al alcanzar el balón
  if (p.tackleT > 0 && play && !p.tkDone && b.owner >= 0 && !b.hold) {
    const c = m.P[b.owner];
    if (c.t !== p.t && hyp(b.x - p.x, b.z - p.z) < 1.15) resolveTackle(m, p, c);
  }
  // barrida: golpea balón y rivales
  if (p.slideT > 0 && play) {
    const dx = Math.cos(p.f), dz = Math.sin(p.f);
    const carrier = b.owner >= 0 ? m.P[b.owner] : null;
    const inPath = (q, side) => { const ex = q.x - p.x, ez = q.z - p.z; return ex * dx + ez * dz > -0.4 && Math.abs(ez * dx - ex * dz) < side; };
    if (hyp(b.x - p.x, b.z - p.z) < (p.human ? 1.5 : 1.15) && b.y < 1 && !b.hold && inPath(b, p.human ? 0.95 : 0.6)) {
      const prot = carrier && carrier.t !== p.t && (carrier.shield > 0 || carrier.dodge > 0);
      const burlado = !carrier && p.kcd > 0 && b.passTo >= 0 && m.P[b.passTo].t !== p.t; // le acaban de hacer un sombrerito
      if (!prot && !burlado && b.owner !== p.i) {
        const hitC = carrier && carrier.t !== p.t;
        if (hitC) { p.rec.tk++; emit(m, { k: 'msg', s: '💥 ¡CHOQUE! QUITE LIMPIO', t: p.t }); if (hyp(carrier.x - p.x, carrier.z - p.z) < 1.6) tripBy(m, p, carrier); }
        // sale según por dónde le pega el pie y con cuánta fuerza llega
        const off = clamp(-(b.x - p.x) * dz + (b.z - p.z) * dx, -1, 1), vs = hyp(p.vx, p.vz);
        const sa = Math.atan2(dz, dx) + off * 0.75 + (m.rng() - 0.5) * 0.25, sv = (hitC ? 5 : 3) + vs * (hitC ? 1.05 : 0.85);
        b.vx = Math.cos(sa) * sv; b.vz = Math.sin(sa) * sv; b.vy = hitC ? 2.2 : 0.5; b.owner = -1; b.noPick = 0.3; b.lastTouch = p.i; b.passTo = -1;
        p.slideBall = true;
        emit(m, { k: 'kick', pw: 0.5, kind: 1 });
      }
    }
    for (const o of m.P) {
      if (o.t === p.t || o.stun > 0 || p.slideT <= 0 || hyp(o.x - p.x, o.z - p.z) > PRD * 2 + 0.02 || !inPath(o, 0.55)) continue;
      if (o.fakeT > 0) { p.stun = 1.8; p.slideT = 0; emit(m, { k: 'msg', s: '¡AMAGUE! 😈', t: o.t }); emit(m, { k: 'fall', i: p.i }); break; }
      if (o.dodge > 0 || o.shield > 0) continue;
      p.slideHit = true;
      const rel = hyp(p.vx - o.vx, p.vz - o.vz);
      if (!p.slideBall && rel < 5.5) { if (o.stbT <= 0) emit(m, { k: 'bump', i: o.i, h: 'pie', v: p.i }); o.stbT = Math.max(o.stbT, 0.25); continue; } // apenas lo rozó: se sigue jugando
      if (!p.slideBall) { emit(m, { k: 'fall', i: o.i, h: 'pie', v: r2(rel) }); foul(m, p, o, rel > 8); break; }
      tripBy(m, p, o);
    }
  }
}

// el que se barre engancha a otro: el derribado sigue con SU impulso más el del golpe, y el que se barrió pierde velocidad
function tripBy(m, p, o) {
  const dx = Math.cos(p.f), dz = Math.sin(p.f), rel = hyp(p.vx - o.vx, p.vz - o.vz), w = clamp(1.25 - o.at.phys / 250, 0.8, 1.2);
  if (rel < 6.5 && o.at.phys > 55) { o.stbT = Math.max(o.stbT, 0.4); o.vx = o.vx * 0.6 + dx * 1.2; o.vz = o.vz * 0.6 + dz * 1.2; if (m.ball.owner === o.i) { m.ball.owner = -1; m.ball.noPick = 0.15; } emit(m, { k: 'bump', i: o.i, h: 'pie', v: p.i }); } // roce: salta el pie y se tambalea
  else { o.stun = clamp(1.6 + rel * 0.03 * w, 1.7, 2); o.vx = o.vx * 0.55 + dx * rel * 0.24 * w; o.vz = o.vz * 0.55 + dz * rel * 0.24 * w; emit(m, { k: 'fall', i: o.i, h: 'pie', v: r2(rel) }); }
  p.vx *= 0.72; p.vz *= 0.72;
}
function collide(m) {
  const P = m.P, min = PRD * 2; if (TUNE.fifa) for (const p of P) recobra(p, TUNE.pace / 60);
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const a = P[i], c = P[j];
    if (a.outT > 0 || c.outT > 0) continue;
    const dx = c.x - a.x, dz = c.z - a.z, d = hyp(dx, dz);
    if (d >= min) continue;
    const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0, ov = (min - d) / 2;
    if (TUNE.fifa && (a.stun > 0.15) === (c.stun > 0.15) && a.y <= 0.02 && c.y <= 0.02 && a.slideT <= 0 && c.slideT <= 0 && m.ph === PH.PLAY) { choqueFifa(m, a, c, nx, nz, ov * 2, { toca: (p) => emit(m, { k: 'bump', i: p.i }), cae: (p, v) => emit(m, { k: 'fall', i: p.i, h: 'cho', v: r2(v) }) }); continue; }
    a.x -= nx * ov; a.z -= nz * ov; c.x += nx * ov; c.z += nz * ov;
    const rv = (c.vx - a.vx) * nx + (c.vz - a.vz) * nz;
    if (rv < 0) {
      // con masa: el más pesado (físico) y el que va lanzado empuja más
      const ma = 72 + a.at.phys * 0.25 + (a.sprinting ? 8 : 0), mc = 72 + c.at.phys * 0.25 + (c.sprinting ? 8 : 0), j2 = -rv * (a.t === c.t ? 0.6 : 1);
      const ka = mc / (ma + mc), kc = ma / (ma + mc);
      a.vx -= j2 * ka * nx; a.vz -= j2 * ka * nz; c.vx += j2 * kc * nx; c.vz += j2 * kc * nz;
      const da = a.stun > 0.15, dc = c.stun > 0.15; // uno está tirado: el que viene corriendo tropieza con él
      if (da !== dc && m.ph === PH.PLAY && !m.fk) {
        const q = da ? c : a, s = da ? 1 : -1;
        if (-rv > 6.5 && a.t !== c.t && q.role !== 'POR' && q.y <= 0.02 && q.slideT <= 0 && q.dodge <= 0 && q.dashT <= 0 && q.stbT <= 0) {
          q.vx = q.vx * 0.6 - s * nz * 0.9; q.vz = q.vz * 0.6 + s * nx * 0.9; q.stbT = 0.32; emit(m, { k: 'bump', i: q.i });
          if (-rv > 8.5 && m.rng() < 0.25) { q.stbT = 0; q.stun = 1.7; emit(m, { k: 'fall', i: q.i, h: 'pie', v: r2(-rv) }); }
        }
      }
      else if (-rv > 4.5 && a.t !== c.t && m.ph === PH.PLAY) { bodyHit(m, a, c, -rv * ka, nx, nz); bodyHit(m, c, a, -rv * kc, -nx, -nz); }
      if (-rv > 6.5 && m.ph === PH.PLAY && a.y <= 0.02 && c.y <= 0.02) { // choque fuerte: el más liviano trastabilla
        const lo = ma < mc ? a : c;
        if (-rv > 12.5 && a.t !== c.t && lo.role !== 'POR' && lo.stun <= 0 && lo.slideT <= 0 && !m.fk && m.rng() < clamp(0.12 + (-rv - 11) * 0.035 + Math.abs(ma - mc) * 0.012 + (lo.stbT > 0 ? 0.15 : 0) - (lo.shAuto ? 0.12 : 0), 0.08, 0.7)) { // encontronazo a toda velocidad: el liviano se va al piso
          const s = lo === a ? -1 : 1; lo.stun = 1.65 + Math.min(0.35, (-rv - 11) * 0.05); lo.vx += s * nx * 2.2; lo.vz += s * nz * 2.2; (lo === a ? c : a).stbT = Math.max((lo === a ? c : a).stbT, 0.22); emit(m, { k: 'bump', i: lo.i }); emit(m, { k: 'fall', i: lo.i, h: 'cho', v: r2(-rv) });
        }
      }
    }
  }
  for (const p of P) if (!(p.outT > 0)) confine(p);
}

// lo que le hace un choque a p: q la golpea con un tirón J (m/s). (nx,nz) apunta de p hacia q.
function bodyHit(m, p, q, J, nx, nz) {
  if (p.role === 'POR' || p.stun > 0 || p.slideT > 0 || p.y > 0.02 || m.fk) return;
  const fx = nx * Math.cos(p.f) + nz * Math.sin(p.f), side = -nx * Math.sin(p.f) + nz * Math.cos(p.f);
  p.f -= clamp(side * J * 0.035, -0.3, 0.3); // golpe de costado: lo gira
  const F = J * (fx < -0.3 ? 1.3 : fx > 0.5 ? 0.85 : 1.05) * (p.shAuto || p.shield > 0 ? 0.7 : 1) * clamp(1.3 - p.at.phys / 200, 0.8, 1.2); // de atrás desequilibra más; protegiendo, menos
  if (F > 6 && p.stbT <= 0) {
    p.stbT = clamp(0.14 + (F - 6) * 0.1, 0.14, 0.36); emit(m, { k: 'bump', i: p.i });
    const b = m.ball; if (b.owner === p.i && !b.hold && p.human && F > 7.5) { b.vx += -nx * J * 0.5; b.vz += -nz * J * 0.5; p.touchT = Math.max(p.touchT || 0, 0.2); } // el balón se le corre con el golpe
  }
}
// el arco y sus palos: por dentro no se pasa de la línea; al rodearlo, el límite se abre de a poco (antes lo movía 60 cm de golpe)
export function rodeaArco(p) { const x = L - 0.3 + clamp(Math.abs(p.z) - (GW + 0.5), 0, 0.6); if (Math.abs(p.x) > x) p.x = Math.sign(p.x) * x; }
function confine(p) {
  p.x = clamp(p.x, -(L + 0.3), L + 0.3);
  p.z = clamp(p.z, -(WD - 0.2), WD - 0.2);
  rodeaArco(p);
}

/* ---------------- balón ---------------- */
export function landPoint(b) {
  let x = b.x, y = b.y, z = b.z, vx = b.vx, vy = b.vy, vz = b.vz;
  const h = 1 / 30, k = Math.exp(-0.06 * h);
  if (b.shot && b.shot.vr) { const o = { x, y, z, vx, vy, vz, spin: b.spin, top: b.top }; for (let i = 0; i < 120; i++) { volar(o, h); if (o.y <= BR) return [o.x, o.z]; } return null; }
  for (let i = 0; i < 120; i++) { vy -= GRAV * h; x += vx * h; z += vz * h; y += vy * h; vx *= k; vz *= k; if (y <= BR) return [x, z]; }
  return null;
}
// Punto de la trayectoria del balón más cercano al jugador (para salir a recibir).
export function meetPoint(b, p) {
  if (b.y > 0.9) { const lp = landPoint(b); if (lp) return lp; } // por el aire: ir a donde cae
  const v2 = b.vx * b.vx + b.vz * b.vz;
  if (v2 < 1) return [b.x, b.z];
  const t = clamp(((p.x - b.x) * b.vx + (p.z - b.z) * b.vz) / v2, 0, 1.4);
  return [b.x + b.vx * t * 0.8, b.z + b.vz * t * 0.8];
}
// PRIMER TOQUE (como el control de primer toque de FIFA 13): cuánto se le separa el balón depende de lo fuerte y alto que venga, de si corre, de si lo aprietan y de su técnica
function recibe(m, p) {
  const b = m.ball, v = hyp(b.vx - p.vx, b.vz - p.vz); if (v < 1.5) return; const ap = m.P.some((o) => o.t !== p.t && o.stun <= 0 && hyp(o.x - p.x, o.z - p.z) < 1.6);
  const e = clamp(0.1 + Math.max(0, v - 8) * 0.011 + (70 - p.at.drib) / 420 + (ap ? 0.06 : 0) + hyp(p.vx, p.vz) * 0.007 + Math.max(0, b.y - 0.5) * 0.08, 0.05, 0.42); rebota(b, p, e, 0.72); if (v > 4) emit(m, { k: 'bounce', v: Math.min(0.5, v / 45) });
}
function takeBall(m, p) {
  const b = m.ball;
  const prevTeam = b.lastTouch >= 0 ? m.P[b.lastTouch].t : -1;
  if (b.passTo === p.i && prevTeam === p.t && b.lastTouch !== p.i) m.P[b.lastTouch].rec.pc++;
  if (prevTeam >= 0 && prevTeam !== p.t && b.lastTouch >= 0) emit(m, { k: 'intercept', t: p.t });
  if (!b.hold && b.y < 1.1 && p.role !== 'POR') recibe(m, p); b.owner = p.i; b.spin = 0; b.top = 0; b.cross = null; b.passTo = -1; b.lastTouch = p.i; p.aer = null;
  if (m.wall && m.wall.to === p.i && !p.human) p.ai.t = Math.min(p.ai.t, 0.06);
  if (b.shot && m.P[b.shot.by].t !== p.t && p.role === 'POR') { p.rec.sv++; }
  b.shot = null;
}

// SAQUE DE ARQUERO: el rival la mandó afuera por el fondo. El arquero la coge y saca; el reloj espera.
// (Sin banda ni córner: en los demás casos la pelota rebota en la valla y se sigue jugando.)
function goalKick(m, side) {
  const b = m.ball, d = Math.sign(ownX(0)) === side ? 0 : 1, k = keeperOf(m, d); // d: el que defiende ese arco
  if (m.drill || m.fk || m.golden && m.goldenT <= 0 || b.lastTouch < 0 || m.P[b.lastTouch].t === d || !k || k.outT > 0) return false;
  const O = m.out = { team: d, i: k.i, x: side * (L - 1.6), z: clamp(b.z * 0.25, -2, 2), t: 0, tg: {} };
  b.shot = null; b.passTo = -1; b.cross = null; m.wall = null;
  for (const q of m.P) { q.intent = null; q.aer = null; q.chg = 0; q.chgT = 0; if (q.ai) q.ai.ch = null; q.runT = 0; q.runTo = null; const [hx, hz] = homePos(q.t, q.s); O.tg[q.i] = [hx * 0.8 + q.x * 0.2, hz * 0.85 + q.z * 0.15]; }
  O.tg[k.i] = [O.x, O.z];
  emit(m, { k: 'out', w: 'meta', t: d, i: k.i }); emit(m, { k: 'msg', s: '🧤 SAQUE DE ARQUERO', t: d }); return true;
}
function outStep(m, dt) {
  const O = m.out, b = m.ball, p = m.P[O.i]; O.t += dt; if (!p || p.outT > 0) { m.out = null; return; }
  // el recogebolas se la lanza: vuela a sus manos (antes aparecía ahí de golpe)
  if (O.t > 0.35 && (O.b0 || O.t >= 7 || hyp(p.x - O.x, p.z - O.z) < 4)) { if (!O.b0) { O.b0 = [b.x, b.y, b.z]; O.d = clamp(hyp(b.x - p.x, b.z - p.z) / 14, 0.45, 1.1); O.t0 = O.t; } const u = clamp((O.t - O.t0) / O.d, 0, 1), f = sgOf(p.t) * 0.42, x1 = p.x + f, X = b.x, Y = b.y, Z = b.z; b.x = O.b0[0] + (x1 - O.b0[0]) * u; b.z = O.b0[2] + (p.z - O.b0[2]) * u; b.y = Math.max(BR, O.b0[1] + (1 - O.b0[1]) * u + O.d * 1.6 * 4 * u * (1 - u)); if (dt > 0) { b.vx = clamp((b.x - X) / dt, -20, 20); b.vy = clamp((b.y - Y) / dt, -12, 12); b.vz = clamp((b.z - Z) / dt, -20, 20); } b.spin = 0; }
  if (!O.b0 || O.t < O.t0 + O.d || O.t < 0.9 || (hyp(p.x - O.x, p.z - O.z) > 0.55 && O.t < 7)) return; // si había subido a atacar, se le espera
  m.out = null; Object.assign(b, { vx: 0, vy: 0, vz: 0, spin: 0, top: 0, cross: null, shot: null, passTo: -1, lastTouch: p.i, owner: p.i, noPick: 0, holdT: 0, hold: true });
  p.stun = p.recT = p.slideT = p.diveT = 0; p.f = sgOf(p.t) > 0 ? 0 : Math.PI; p.ai.t = 0.8 + m.rng() * 0.5; if (!p.human) p.in.x = p.in.z = 0; // ya la tiene: se queda en su sitio (seguía caminando hacia donde iba)
}
// PALOS Y TRAVESAÑO: tubos de verdad. La pelota rebota según dónde les pega: puede salir, volver o meterse.
const POST_R = 0.26; // medio tubo + media pelota (la pelota se dibuja más chica que BR)
function posts(m, x0, y0, z0) {
  const b = m.ball, side = (Math.abs(b.x) > Math.abs(x0) ? b.x : x0) > 0 ? 1 : -1, X = side * L;
  if (Math.min(Math.abs(b.x - X), Math.abs(x0 - X)) > 0.9 || Math.abs(b.z) > GW + 1.2 || b.y > GHT + 1.2) return;
  const n = Math.max(1, Math.ceil(hyp(b.x - x0, b.y - y0, b.z - z0) / 0.08));
  for (let i = 1; i <= n; i++) {
    const q = i / n, x = x0 + (b.x - x0) * q, y = y0 + (b.y - y0) * q, z = z0 + (b.z - z0) * q;
    let nx = x - X, ny = 0, nz = 0;
    if (y < GHT + 0.05 && hyp(nx, Math.abs(z) - GW) < POST_R) nz = z - Math.sign(z) * GW;
    else if (Math.abs(z) < GW + 0.05 && hyp(nx, y - GHT) < POST_R) ny = y - GHT;
    else continue;
    const l = hyp(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const vn = b.vx * nx + b.vy * ny + b.vz * nz; if (vn >= 0) continue;
    const hit = -vn; b.vx -= 1.75 * vn * nx; b.vy -= 1.75 * vn * ny; b.vz -= 1.75 * vn * nz; b.spin *= 0.4; b.top = 0;
    b.x = X + nx * (POST_R + 0.01); if (ny) { b.y = GHT + ny * (POST_R + 0.01); b.z = z; } else { b.z = Math.sign(z) * GW + nz * (POST_R + 0.01); b.y = y; }
    b.y = Math.max(BR, b.y); if (hit > 4) emit(m, { k: 'post' }); return;
  }
}
// CONDUCCIÓN (la de la beta): cada toque deja el balón donde vas a estar un momento después; al girar lo recorta y al soltar las teclas lo para a tus pies
const CUERPO = 0.33, PIE = 0.6; // radio de las piernas más el del balón · desde dónde lo toca el pie
function conduce(m, p, b, dt, d0) {
  const z = TUNE.pace, ix = p.in.x, iz = p.in.z, l = hyp(ix, iz), run = p.sprinting, bs = hyp(b.vx, b.vz);
  if (l < 0.15) { const k = 1 - Math.exp(-8 * dt / z), tx = p.x + Math.cos(p.f) * 0.45 - b.x, tz = p.z + Math.sin(p.f) * 0.45 - b.z; b.vx += (tx * 5 + p.vx - b.vx) * k; b.vz += (tz * 5 + p.vz - b.vz) * k; return; }
  const fr = Math.exp(-0.25 * (m.surf ? m.surf.fric / 1.05 : 1) * dt); b.vx *= fr; b.vz *= fr;
  const dx = ix / l, dz = iz / l, rx = b.x - p.x, rz = b.z - p.z, ah = rx * dx + rz * dz, la = hyp(rx - dx * ah, rz - dz * ah), al = bs > 0.6 ? (b.vx * dx + b.vz * dz) / bs : 0;
  const lejos = (run ? 0.93 : 0.54) * clamp(1.2 - p.at.drib / 300, 0.88, 1.12), T = (run ? 0.34 : 0.27) * z, gira = al < 0.82 && p.touchT < 0.08; if (d0 > 1.3 || p.touchT > (gira ? 0.08 : 0) || !(ah < lejos * 0.62 || gira || la > 0.3)) return;
  const top = (run ? TUNE.sprint : TUNE.jog) * statMul(p.at.pace) * 0.93, ex = dx * top - p.vx, ez = dz * top - p.vz, e = hyp(ex, ez) || 1, f = Math.min(1, 21 * T / e), L0 = lejos * (gira ? 0.8 : 1);
  let kx = (p.x + (p.vx + ex * f * 0.5) * T + dx * L0 - b.x) / T, kz = (p.z + (p.vz + ez * f * 0.5) * T + dz * L0 - b.z) / T; const q = hyp(kx, kz), mx = Math.max(4.2, hyp(p.vx, p.vz) + 4.8); if (q > mx) { kx *= mx / q; kz *= mx / q; }
  b.vx = kx; b.vz = kz; p.touchT = (run ? 0.24 : 0.18) * z; p.touchK = (p.touchK || 0) + 1; p.flkT = Math.max(p.flkT, 0.16);
}
// EL BALÓN EN LOS PIES: lo mueve quien lo lleva. Lo usa el partido y también el invitado en su PC, para que su balón responda sin esperar a la red.
export function llevaBalon(m, p, b, dt, play) {
    const sp = hyp(p.vx, p.vz), d0 = hyp(b.x - p.x, b.z - p.z);
    const nearB = !p.human || !play || m.fk || d0 < 1.35; // si el balón está lejos del pie nadie lo jala: hay que llegar a él
    const glued = nearB && (!p.human || !play || m.fk || p.chg || p.armT > 0 || p.spinT > 0 || p.fakeT > 0 || p.shAuto || p.goT > 0 || p.dashT > 0 || p.ctrlT > 0 || (!p.human && sp < 1.3 && d0 < 1.3));
    p.touchT = Math.max(0, (p.touchT || 0) - dt);
    if (glued) { // pegado al pie: parado, protegiendo, amagando o en jugada a balón parado
      let ahead = p.spinT > 0 ? 0.5 : p.fakeT > 0 ? 0.75 : p.shAuto ? 0.55 : p.human ? 0.5 : p.sprinting ? 1.2 : 0.8;
      if (!p.human && sp > 3.5 && play && !m.fk) { const q = (p.runPh * 0.42) % 1; ahead += (p.sprinting ? 0.42 : 0.2) * (q < 0.3 ? q / 0.3 : 1 - (q - 0.3) / 0.7) - 0.1; } // los bots también la empujan y corren detrás
      const tx = p.x + Math.cos(p.f) * ahead, tz = p.z + Math.sin(p.f) * ahead;
      let gx = (tx - b.x) * (p.human ? 14 : 16), gz = (tz - b.z) * (p.human ? 14 : 16); const gm = hyp(gx, gz), gc = play ? 5.5 : 14; if (gm > gc) { gx *= gc / gm; gz *= gc / gm; } // la acomoda con el pie: nunca de un salto
      const ux = p.vx + gx - b.vx, uz = p.vz + gz - b.vz, um = hyp(ux, uz), ua = (p.ctrlT > 0 ? 42 : 120) * dt, uk = um > ua ? ua / um : 1; b.vx += ux * uk; b.vz += uz * uk; // el pie lo amortigua y lo acomoda: nunca cambia de velocidad de golpe
    } else if (p.human) conduce(m, p, b, dt, d0);
    else { // rueda libre y se frena con el roce de la cancha
      const fr = Math.exp(-TOUCH_FR * (m.surf ? m.surf.fric / 1.05 : 1) * dt); b.vx *= fr; b.vz *= fr;
      // a dónde quiere ir: la flecha (humanos y bots), si no, hacia donde corre
      let wx = p.in.x, wz = p.in.z, wm = hyp(wx, wz);
      if (wm < 0.3) { wx = p.vx; wz = p.vz; wm = sp; }
      wx /= wm || 1; wz /= wm || 1;
      const bvm = hyp(b.vx, b.vz), turn = bvm > 0.5 ? Math.acos(clamp((b.vx * wx + b.vz * wz) / bvm, -1, 1)) : 0;
      // SOLO EL PIE MUEVE LA PELOTA: entre toque y toque rueda libre; el que se acomoda es el jugador (ver «ir a la pelota» en updPlayer)
      const rx = b.x - p.x, rz = b.z - p.z, along = rx * Math.cos(p.f) + rz * Math.sin(p.f);
      const reach = turn > 1.2 ? 1.32 : turn > 0.5 ? 0.95 : 0.74; // si cambia de dirección estira la pierna para acomodarla
      if (p.touchT <= 0 && d0 < reach && along > -0.4) {
        // largo del toque: caminando corto, corriendo medio, esprintando largo; mejor regate = toques más cortos
        const nearG = hyp(goalX(p.t) - p.x, p.z) < 14; // cerca del arco: toques cortos
        const want = (p.sprinting && !nearG ? TUNE.touchSprint : sp > 4 && !nearG ? TUNE.touchRun : TUNE.touchWalk) * clamp(1.25 - p.at.drib / 200, 0.75, 1.15);
        const v = touchSpeed(Math.max(1.5, sp * (0.55 + 0.45 * Math.max(0, wx * p.vx + wz * p.vz) / Math.max(0.1, sp))), want, TOUCH_FR);
        const al = rx * wx + rz * wz, lat = -rx * wz + rz * wx; // si quedó atrás o al costado, el mismo toque la endereza
        const fwd = clamp((0.45 - al) * 3.5, 0, 3), sd = clamp(-lat * 3.2, -3, 3);
        const vw = p.vx * wx + p.vz * wz;
        if (turn > 1.2 && vw < 1) { b.vx = p.vx * 0.86 + wx * 1.1 - rx * 1.6; b.vz = p.vz * 0.86 + wz * 1.1 - rz * 1.6; p.touchT = 0.1; } // media vuelta: la pisa y la trae consigo mientras frena
        else { b.vx = wx * (v + fwd) - wz * sd; b.vz = wz * (v + fwd) + wx * sd; p.touchT = 0.16; }
        p.touchK = (p.touchK || 0) + 1; p.flkT = Math.max(p.flkT, 0.16); // toquecito con el pie
      }
    }
    b.x += b.vx * dt; b.z += b.vz * dt;
    if (!(p.spinT > 0 || p.fakeT > 0 || p.dashT > 0 || p.y > 0.05)) { // tampoco atraviesa a quien lo lleva: al girar, el balón le da la vuelta por fuera
      const ex = b.x - p.x, ez = b.z - p.z, e = hyp(ex, ez); if (e < CUERPO) {
        let nx = e > 0.02 ? ex / e : Math.cos(p.f), nz = e > 0.02 ? ez / e : Math.sin(p.f); const rx = b.vx - p.vx, rz = b.vz - p.vz, vn = rx * nx + rz * nz, vt = -rx * nz + rz * nx, lado = Math.sign(vt) || 1;
        if (vn < 0) { b.vx -= vn * nx; b.vz -= vn * nz; const gira = Math.max(3, hyp(vn, vt)); if (Math.abs(vt) < gira) { const g = lado * gira - vt; b.vx += -nz * g; b.vz += nx * g; } } const s2 = Math.min(CUERPO - e, 5 * dt); b.x += nx * s2; b.z += nz * s2;
      }
    }
}
function updBall(m, dt) {
  const b = m.ball, P = m.P, r = m.rng, play = m.ph === PH.PLAY;
  b.noPick = Math.max(0, b.noPick - dt);
  b.passT = Math.max(0, b.passT - dt); if (b.passT <= 0) b.passTo = -1;
  if (b.owner >= 0) {
    const p = P[b.owner];
    if (b.hold) {
      b.x = p.x + Math.cos(p.f) * 0.45; b.z = p.z + Math.sin(p.f) * 0.45; b.y = 1.0 + (p.y || 0); b.vx = p.vx; b.vz = p.vz; b.vy = 0; b.top = 0; b.cross = null;
      b.holdT += dt;
      if (p.stun > 0) { b.hold = false; b.owner = -1; b.y = 0.6; }
      return;
    }
    if (m.fk && m.fk.pen && m.fk.i === p.i) { b.x = m.fk.sx; b.z = 0; b.y = BR; b.vx = b.vy = b.vz = 0; return; } // penal: el balón no se mueve del punto
    llevaBalon(m, p, b, dt, play);
    const sp = hyp(p.vx, p.vz);
    b.y = BR; b.vy = 0; b.spin = 0; b.top = 0; b.cross = null;
    if (play && !m.fk) for (const d of P) {
      if (d === p || d.outT > 0 || d.y > 0.3) continue; const ex = b.x - d.x, ez = b.z - d.z, e = hyp(ex, ez); if (e >= 0.5 || e < 1e-3) continue;
      const ux = ex / e, uz = ez / e, vn = (b.vx - d.vx) * ux + (b.vz - d.vz) * uz; b.x = d.x + ux * 0.5; b.z = d.z + uz * 0.5; if (vn < 0) { b.vx -= 1.25 * vn * ux; b.vz -= 1.25 * vn * uz; }
    }
    const dist = hyp(b.x - p.x, b.z - p.z);
    { // PROTEGER DE ESPALDAS (automático): un rival pegado por detrás y no voy esprintando
      let sh = false;
      if (play && !p.sprinting && p.role !== 'POR' && !b.hold) for (const d of P) {
        if (d.t === p.t || d.stun > 0) continue; const dd = hyp(d.x - p.x, d.z - p.z);
        if (dd < 1.35 && (d.x - p.x) * Math.cos(p.f) + (d.z - p.z) * Math.sin(p.f) < -0.25 * dd) { sh = true; break; }
      }
      p.shAuto = sh;
    }
    if (dist > (!p.human ? 2.2 : p.sprinting ? 2.3 : 1.8) || p.stun > 0 || ((b.x - p.x) * Math.cos(p.f) + (b.z - p.z) * Math.sin(p.f) < -1.4)) { b.owner = -1; b.noPick = 0.2; }
    else if (play && p.shield <= 0 && p.dodge <= 0 && p.steal <= 0 && p.stun <= 0 && !p.chg && !(p.armT > 0)) { // armando el golpe solo se la quita una barrida
      for (const d of P) {
        if (d.t === p.t || d.stun > 0 || d.slideT > 0 || d.steal > 0) continue;
        const db = hyp(d.x - b.x, d.z - b.z); let prs = 0;
        const fx = (d.x - p.x) * Math.cos(p.f) + (d.z - p.z) * Math.sin(p.f); // >0: el defensor está delante
        let take = db < (p.human ? 0.7 : 0.85) && dist > (p.human ? 1.85 : 0.95) && fx > -0.2; // toque largo: el balón quedó lejos del pie
        if (!take && d.human && d.press > 0 && db < 1.05 && hyp(d.x - p.x, d.z - p.z) < 1.3) { // PRESIÓN con Shift: encima del rival
          const rate = 0.45 * clamp(d.at.def / Math.max(20, p.at.drib), 0.6, 1.6) * (fx > 0 ? 1 : p.shAuto ? 0.3 : 0.45) * (p.shAuto ? clamp(1.15 - (p.at.phys - d.at.phys) / 100, 0.7, 1.4) : 1); // protegiendo: cuesta más, pero se puede
          prs += rate * 2.4;
        }
        if (!take && d.human && d.press > 0 && d.cd.shoulder <= 0 && hyp(d.x - p.x, d.z - p.z) < 1.05 && hyp(d.vx, d.vz) > 3) {
          d.cd.shoulder = 1.3;
          if (fx < -0.45) { d.cd.shoulder = 0.5; continue; } // por detrás solo lo sigue de cerca: ni falta ni carga
          const pw = d.at.phys * 0.6 + d.at.pace * 0.4 + (d.sprinting ? 12 : 0), pp = p.at.phys * 0.6 + p.at.pace * 0.4 + (p.sprinting ? 12 : 0);
          if (r() < clamp(0.5 + (pw - pp) / 80, 0.2, 0.8)) {
            p.recT = 0.45; p.vx *= 0.3; p.vz *= 0.3; b.owner = -1; b.noPick = 0.12; b.passTo = d.i; b.passT = 0.6; b.lastTouch = p.i;
            b.vx = p.vx + Math.cos(p.f) * 3; b.vz = p.vz + Math.sin(p.f) * 3; d.rec.tk++;
            emit(m, { k: 'msg', s: '💪 ¡LE GANÓ EL HOMBRO!', t: d.t }); emit(m, { k: 'steal' }); emit(m, { k: 'shoulder', i: d.i, v: p.i, w: 1 });
            break;
          } else { d.recT = 0.4; d.vx *= 0.2; d.vz *= 0.2; emit(m, { k: 'msg', s: '🧱 ¡NI SE MOVIÓ!', t: p.t }); emit(m, { k: 'shoulder', i: p.i, v: d.i }); }
        }
        if (!take && db < (d.press > 0 ? 0.8 : 0.65) && fx > 0) {
          const rate = 0.28 * (d.at.def / Math.max(20, p.at.drib)) * (d.press > 0 ? 1.6 : 1) * (p.sprinting ? 1.4 : 1) * (p.human && !d.human ? 0.4 : 1); // un bot no se la lleva solo por estar pegado
          prs += rate * 3.6;
        }
        d.prs = prs > 0 ? (d.prs || 0) + prs * dt : Math.max(0, (d.prs || 0) - dt * 2);
        if (!take && d.prs > TUNE.press) { // se la puntea: queda suelta para el que llegue primero
          const sd = r() < 0.5 ? -1 : 1, c = Math.cos(d.f), s = Math.sin(d.f); d.prs = 0; d.steal = 0.3; p.steal = 0.5; p.stbT = Math.max(p.stbT, 0.18); d.rec.tk++; b.owner = -1; b.noPick = 0.14; b.lastTouch = d.i; b.passTo = -1; b.shot = null;
          b.vx = p.vx * 0.5 + c * 1.4 - s * sd * 3; b.vz = p.vz * 0.5 + s * 1.4 + c * sd * 3; b.vy = 0.5; emit(m, { k: 'poke', i: d.i, v: p.i }); emit(m, { k: 'steal' }); emit(m, { k: 'msg', s: '¡LA PUNTEÓ!', t: d.t }); break;
        }
        if (take) {
          b.owner = d.i; d.steal = 0.45; p.steal = 0.5; d.rec.tk++; b.lastTouch = d.i; b.passTo = -1;
          emit(m, { k: 'msg', s: '¡ROBADA!', t: d.t }); emit(m, { k: 'steal', i: d.i, v: p.i });
          break;
        }
      }
    }
    const gSide = b.x > 0 ? 1 : -1, mouth = Math.abs(b.z) < GW - BR && (p.human || gSide === sgOf(p.t)); // entrar al arco con la pelota también es gol
    if (!mouth) { if (Math.abs(b.x) > L - 0.2) b.x = gSide * (L - 0.2); } else if (Math.abs(b.x) > L) b.x = gSide * Math.min(L + GD - 0.5, Math.abs(b.x));
    b.z = clamp(b.z, -(WD - 0.3), WD - 0.3);
    if (play && mouth && Math.abs(b.x) > L + BR) { b.owner = -1; b.noPick = 0.3; goal(m, gSide === sgOf(0) ? 0 : 1); }
    return;
  }
  // balón libre
  const S = m.surf || SURF0, hsp0 = hyp(b.vx, b.vz);
  if (!fin(b.top)) b.top = 0;
  const vr = b.shot && b.shot.vr && (b.y > BR + 0.01 || b.vy > 0); // tiro en el aire: vuelo real
  if (!vr && b.y > BR + 0.01 && Math.abs(b.top) > 0.01) b.vy -= b.top * 0.16 * hsp0 * dt; // efecto: el topspin cae, el backspin flota
  const bx0 = b.x, by0 = b.y, bz0 = b.z;
  if (vr) volar(b, dt, S.air); else { b.vy -= GRAV * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; }
  if (b.y < BR) { b.y = BR; if (b.vy < -1.6) {
    b.vy *= -S.rest * (m.wet ? 0.9 : 1);
    const h0 = hyp(b.vx, b.vz), agarre = Math.min(0.32 * (1 + S.rest) * Math.abs(b.vy) / Math.max(S.rest, 0.2) * (m.wet ? 0.5 : 1), 0.286 * h0 * clamp(0.75 - b.top * 0.6, 0, 1.4)); if (h0 > 0.1) { const kk = Math.max(0.55, 1 - agarre / h0) * (1 + Math.max(0, b.top) * 0.06); b.vx *= kk; b.vz *= kk; } b.top *= 0.5; // al picar, el pasto lo agarra: pierde carrera (menos si está mojado o ya venía girando hacia adelante)
    if (S.bump && hsp0 > 3) { const a = (m.rng() - 0.5) * 0.35 * S.bump, cs = Math.cos(a), sn = Math.sin(a), vx0 = b.vx; b.vx = vx0 * cs - b.vz * sn; b.vz = vx0 * sn + b.vz * cs; } // pique raro
    emit(m, { k: 'bounce', v: Math.min(1, -b.vy / 10) }); } else b.vy = 0; }
  if (b.y > 30) { b.y = 30; b.vy = Math.min(0, b.vy); }
  const grounded = b.y <= BR + 0.01;
  if (!vr) { if (grounded) rodar(b, dt, S.fric / 1.05 * (m.wet ? 0.78 : 1)); else { const k = Math.exp(-S.air * dt); b.vx *= k; b.vz *= k; } b.top *= Math.exp(-(grounded ? 2 : 0.4) * dt); }
  if (b.cross && (grounded || m.elapsed - b.cross.at > 2.5)) b.cross = null;
  if (!vr && Math.abs(b.spin) > 0.01) { const vx0 = b.vx; b.vx += -b.vz * b.spin * 0.65 * dt; b.vz += vx0 * b.spin * 0.65 * dt; b.spin *= Math.exp(-0.45 * dt); }
  const sp = hyp(b.vx, b.vz); const tope = b.shot && b.shot.vr ? 46 : 35; if (sp > tope) { b.vx *= tope / sp; b.vz *= tope / sp; }
  if (play && !m.out && gkBlock(m, bx0, by0, bz0, dt)) return;
  posts(m, bx0, by0, bz0);
  // fondos / porterías
  if (Math.abs(b.x) <= L) b.red = 0;
  else {
    const side = b.x > 0 ? 1 : -1;
    // ¿por dónde cruzó la línea? (a toda velocidad avanza más de medio metro por paso)
    const fr0 = Math.abs(bx0) < L && b.x !== bx0 ? clamp((side * L - bx0) / (b.x - bx0), 0, 1) : 1, zc = bz0 + (b.z - bz0) * fr0, yc = by0 + (b.y - by0) * fr0;
    if (b.red === side || (Math.abs(bx0) >= L ? !m.out && Math.abs(b.z) < GW && b.y < GHT : Math.abs(zc) < GW && yc < GHT)) {
      b.red = side;
      if (play && !m.out && side * b.x > L + BR) goal(m, side === sgOf(0) ? 0 : 1);
      const hit = frenaRed(b, side, dt); b.y = Math.max(BR, b.y); if (hit > 4 && m.elapsed - (m.redT ?? -9) > 0.6) { m.redT = m.elapsed; emit(m, { k: 'malla', v: r2(Math.min(1, hit / 30)) }); }
    } else if (side * b.x > L) {
      // si viene de dentro de la red, que no atraviese la pared trasera
      if (Math.abs(b.z) < GW && side * b.x > L + 0.5) { b.x = side * (L + GD - 0.1); b.vx = -side * Math.abs(b.vx) * 0.2; }
      else {
        b.x = side * L;
        const gk = play && (m.out || goalKick(m, side)); if (gk) b.x = side * (L + 0.4);
        b.vx = -side * Math.abs(b.vx) * (gk ? 0.3 : 0.62); // la valla de atrás
      }
    }
  }
  if (Math.abs(b.z) > WD) { b.z = Math.sign(b.z) * WD; b.vz = -Math.sign(b.z) * Math.abs(b.vz) * 0.6; b.spin *= 0.5; }
  if (!play || m.out) return;
  // porteros: atajar con las manos dentro del área
  for (const t of [0, 1]) {
    const k2 = keeperOf(m, t);
    if (k2.stun > 0 || !inOwnArea(k2)) continue;
    if (b.lastTouch === k2.i && b.noPick > 0) continue;
    if (b.shot && P[b.shot.by].t !== t) continue; // los tiros se resuelven con el cuerpo y las manos (gkBlock)
    const reach = (k2.diveT > 0 ? 1.85 + k2.at.gk / 350 : k2.recT > 0 ? 0.9 : 1.15) + (k2.human ? Math.min(0.3, (k2.lag || 0) * 2.5) : 0);
    const d = hyp(b.x - k2.x, b.z - k2.z);
    if (d > reach || b.y > (k2.diveT > 0 ? 2.35 : 2.5) + (k2.y || 0)) continue;
    const spd = hyp(b.vx, b.vz, b.vy);
    const ownTeamTouch = b.lastTouch >= 0 && P[b.lastTouch].t === t;
    if (ownTeamTouch && spd < 14) continue; // un pase de un compañero no se agarra con la mano
    const wasShot = false;
    if (b.cross && !wasShot && P.filter((o) => o !== k2 && hyp(o.x - k2.x, o.z - k2.z) < 1.7).length >= 2 && r() < 0.65) { // DE PUÑOS: mucha gente
      const dirx = sgOf(t);
      b.vx = dirx * (11 + r() * 4); b.vz = (b.z - k2.z) * 2 + (r() - 0.5) * 6; b.vy = 5 + r() * 2;
      b.noPick = 0.2; b.spin = 0; b.top = 0; b.lastTouch = k2.i; b.passTo = -1; b.cross = null; b.shot = null; k2.thrT = 0.35;
      emit(m, { k: 'msg', s: '👊 ¡DE PUÑOS!', t: -1 }); emit(m, { k: 'save' });
      return;
    }
    const catchMax = 14 + k2.at.gk / 7;
    if (spd < catchMax - (k2.diveT > 0 ? 4 : 0)) {
      takeBall(m, k2); b.hold = true; b.holdT = 0; b.vx = b.vz = b.vy = 0;
      if (wasShot) emit(m, { k: 'msg', s: '¡ATAJADA!', t: -1 });
      emit(m, { k: 'save' });
    } else {
      const dirx = sgOf(t);
      const side = b.z - k2.z >= 0 ? 1 : -1;
      b.vx = dirx * Math.max(5, Math.abs(b.vx) * (0.3 + r() * 0.3)); b.vz = side * (4 + r() * 6) + b.vz * 0.2; b.vy = Math.abs(b.vy) * 0.3 + 2 + r() * 2;
      b.noPick = 0.15; b.spin = 0; b.lastTouch = k2.i; b.passTo = -1;
      if (wasShot) { k2.rec.sv++; emit(m, { k: 'msg', s: '¡PARADÓN!', t: -1 }); }
      b.shot = null; emit(m, { k: 'save' });
    }
    return;
  }
  if (aerialContacts(m)) return;
  // el balón no atraviesa a nadie: si hay uno en el piso (o barriéndose) le pega y sale para otro lado
  if (b.y < 0.75 && b.noPick <= 0) for (const p of P) {
    if (p.outT > 0 || !(p.stun > 0.12 || p.recT > 0.2) || p.y > 0.3) continue; const dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz), sp1 = hyp(b.vx, b.vz); if (d > 0.62 || sp1 < 3) continue;
    const nx = d > 0.01 ? dx / d : 1, nz = d > 0.01 ? dz / d : 0, vn = b.vx * nx + b.vz * nz; if (vn >= 0) continue;
    b.vx = (b.vx - 1.7 * vn * nx) * 0.55; b.vz = (b.vz - 1.7 * vn * nz) * 0.55; b.vy = Math.max(b.vy, 0.6 + sp1 * 0.05); b.noPick = 0.08; b.passTo = -1; if (!b.shot) b.lastTouch = p.i; emit(m, { k: 'bounce', v: 0.5 }); emit(m, { k: 'deflect' }); break;
  }
  // CORTAR EL PASE: tú, de frente a la pelota, estiras la pierna si el pase rival te pasa cerca
  if (b.passTo >= 0 && !b.shot && b.y < 0.9 && b.noPick <= 0) for (const p of P) {
    if (!p.human || p.t === P[b.passTo].t || p.role === 'POR' || p.stun > 0 || p.recT > 0 || p.slideT > 0 || p.kcd > 0 || b.cutBy === p.i) continue; const dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz); if (d < 1 || d > 1.55 || (dx * Math.cos(p.f) + dz * Math.sin(p.f)) / d < 0.1) continue;
    b.cutBy = p.i; if (r() < clamp(0.3 + (p.at.def - 50) / 160 + (p.press > 0 ? 0.15 : 0), 0.15, 0.75)) { const v = Math.max(2.5, hyp(b.vx, b.vz) * 0.3); b.vx = -dx / d * v * 0.6 + p.vx * 0.5; b.vz = -dz / d * v * 0.6 + p.vz * 0.5; b.vy = 0.5; b.passTo = p.i; b.passT = 0.7; b.lastTouch = p.i; b.noPick = 0.06; p.kickT = 0.2; p.rec.tk++; emit(m, { k: 'poke', i: p.i }); emit(m, { k: 'msg', s: '✂️ ¡CORTÓ EL PASE!', t: p.t }); break; }
  }
  if (b.passTo < 0) b.cutBy = -1;
  // LAS PIERNAS PARAN EL BALÓN: si le pega a alguien que en ese momento no puede dominarlo, rebota de verdad (antes lo cruzaba)
  if (b.y < 1.05) for (const p of P) {
    if (p.outT > 0 || p.y > 0.3 || p.stun > 0 || p.recT > 0 || p.slideT > 0 || p.diveT > 0 || p.dhT > 0 || (p.i === b.lastTouch && (b.noPick > 0 || p.kcd > 0)) || !(p.kcd > 0 || b.noPick > 0) || b.passTo === p.i) continue;
    if (p.role === 'POR' && b.shot && P[b.shot.by] && P[b.shot.by].t !== p.t && inOwnArea(p)) continue;
    const sx = b.x - bx0, sz = b.z - bz0, sl = sx * sx + sz * sz, u = sl > 1e-9 ? clamp(((p.x - bx0) * sx + (p.z - bz0) * sz) / sl, 0, 1) : 1, qx = bx0 + sx * u, qz = bz0 + sz * u; if (hyp(qx - p.x, qz - p.z) > CUERPO) continue;
    const ox = b.x, oz = b.z; b.x = qx; b.z = qz; const g = rebota(b, p, 0.38, 0.25); if (!g) { b.x = ox; b.z = oz; continue; }
    const dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz) || 1; b.x = p.x + dx / d * (CUERPO + 0.02); b.z = p.z + dz / d * (CUERPO + 0.02); b.vy = Math.max(b.vy, g > 7 ? 0.4 + g * 0.06 * r() : 0); b.spin *= 0.3; b.lastTouch = p.i; b.passTo = -1; b.shot = null; if (g > 3) { emit(m, { k: 'bounce', v: Math.min(1, g / 18) }); emit(m, { k: 'deflect' }); } break;
  }
  // recoger / rebotar en cuerpos
  // imán suave: el pase busca los pies del receptor
  if (b.passTo >= 0 && b.y < 1.4) {
    const q = P[b.passTo], dx = q.x - b.x, dz = q.z - b.z, d = hyp(dx, dz), sp0 = hyp(b.vx, b.vz);
    if (d < 3.2 && d > 0.3 && sp0 > 1 && (dx * b.vx + dz * b.vz) > 0) {
      const k = Math.min(1, dt * 0.9); // apenas: que no se note que el pase dobla solo
      b.vx += (dx / d * sp0 - b.vx) * k; b.vz += (dz / d * sp0 - b.vz) * k;
    }
  }
  if (b.y < 1.1 || (b.passTo >= 0 && b.y < 1.75)) {
    let best = null, bd = 1e9;
    for (const p of P) {
      if (p.stun > 0 || p.slideT > 0 || p.diveT > 0 || p.dhT > 0 || p.y > 0.3) continue;
      if (p.role === 'POR' && b.shot && P[b.shot.by] && P[b.shot.by].t !== p.t && inOwnArea(p)) continue; // al arquero el tiro no le rebota como a uno de campo: lo resuelven sus manos (gkBlock)
      const isRecv = b.passTo === p.i;
      if (b.y >= 1.1 && !isRecv) continue; // control de pecho solo para el receptor
      if (p.kcd > 0 || (b.noPick > 0 && !(isRecv && b.noPick < 0.12))) continue;
      const d = hyp(p.x - b.x, p.z - b.z);
      const lim = isRecv ? 1.15 : 0.9;
      if (d > PIE && d < lim && ((p.x - b.x) * (b.vx - p.vx) + (p.z - b.z) * (b.vz - p.vz)) / d > 0.8) continue; // todavía viene: el toque es cuando llega al pie, no a un metro
      if (d < lim && d - (isRecv ? 0.3 : 0) < bd) { bd = d - (isRecv ? 0.3 : 0); best = p; }
    }
    if (best) {
      const spd = hyp(b.vx, b.vz);
      const ctrl = 14 + (best.at.drib - 50) / 8 + (best.role === 'DEF' ? 2 : 0);
      const exc = spd - (18 + (best.at.drib - 50) / 5);
      if (b.passTo === best.i && best.role !== 'POR' && exc > 0 && r() < Math.min(0.5, exc / 16)) { // primer toque largo: se le escapa un poco
        const a = Math.atan2(b.vz, b.vx) * 0.6 + best.f * 0.4, v = Math.min(5, 2.2 + exc * 0.18);
        b.lastTouch = best.i; b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.vy = 0.4; b.noPick = 0.2; b.passTo = best.i; b.passT = 0.6; b.shot = null;
        emit(m, { k: 'bounce', v: 0.4 });
      }
      else if (spd < ctrl || b.passTo === best.i) { const hgt = b.y; if (hgt > 1.1) emit(m, { k: 'msg', s: '¡DE PECHO!', t: best.t }); takeBall(m, best); controlTouch(m, best, hgt); }
      else if (b.shot && P[b.shot.by].t !== best.t) { // rebote vivo: el tiro pega en el cuerpo y cambia de dirección
        const hv = hyp(b.vx, b.vz) || 1, lat = clamp(((b.z - best.z) * b.vx - (b.x - best.x) * b.vz) / hv, -1, 1), gl = Math.abs(lat);
        const a = Math.atan2(b.vz, b.vx) + (lat < 0 ? -1 : 1) * (0.3 + 2.1 * Math.pow(1 - gl, 1.2) + r() * 0.3), v = spd * (0.28 + 0.35 * gl + r() * 0.1);
        b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.vy = 1 + r() * 3; b.spin = (r() - 0.5) * 2;
        b.noPick = 0.2; b.lastTouch = best.i; b.passTo = -1; b.shot = null; emit(m, { k: 'bounce', v: 0.9 }); emit(m, { k: 'deflect' }); emit(m, { k: 'msg', s: '¡DESVIADO!', t: -1 });
      }
      else { // balón muy fuerte: lo desvía, pero hacia adelante (no rebota como pared)
        if (!rebota(b, best, 0.34, 0.35)) { b.vx *= 0.8; b.vz *= 0.8; } b.vy = Math.abs(b.vy) * 0.3 + 0.8;
        b.noPick = 0.18; b.lastTouch = best.i; b.passTo = -1; b.shot = null; emit(m, { k: 'bounce', v: 0.8 }); emit(m, { k: 'deflect' });
      }
    }
  }
}

// CONTROL: pecho / muslo según la altura, orientado hacia donde apuntas, o de primera si ya apretaste
function controlTouch(m, p, hgt) {
  p.ctrlT = 0.32; p.ctrlK = hgt > 1.1 ? 1 : hgt > 0.55 ? 2 : 0;
  if (p.human && hyp(p.in.x, p.in.z) > 0.4) p.f = Math.atan2(p.in.z, p.in.x);
  const bf = p.buf; p.buf = null;
  if (bf && bf.t > 0 && p.kcd <= 0) {
    p.ctrlK = 0; p.ctrlT = 0;
    if (bf.k === 'pass') { if (p.human) passAssist(m, p); else doPass(m, p, false, 0, null); }
    else doShot(m, p, p.human ? PRIMERA : SHOT_C, {});
    emit(m, { k: 'msg', s: '¡DE PRIMERA!', t: p.t });
  }
}

// cabezazos, palomitas y duelos aéreos (y el balón que pega en la cabeza de alguien)
function aerialContacts(m) {
  const b = m.ball, P = m.P, r = m.rng;
  if (b.owner >= 0 || b.y < 0.35) return false;
  const cand = [];
  for (const p of P) {
    if (p.stun > 0 || p.slideT > 0 || p.diveT > 0 || (b.lastTouch === p.i && b.noPick > 0)) continue;
    const d = hyp(b.x - p.x, b.z - p.z), hy = b.y - (p.y || 0);
    if (p.dhT > 0) { if (d < 1.05 && hy > 0.1 && hy < 1.5) cand.push({ p, d, dive: true }); continue; }
    if (p.aer && p.aer.mode !== 'gk' && d < 0.85 && hy > 1.2 && hy < 2.25) { cand.push({ p, d }); continue; }
    // sin buscarla: el balón rápido le pega en la cabeza y se desvía
    if (!p.aer && p.role !== 'POR' && d < 0.42 && hy > 1.45 && hy < 2.0 && hyp(b.vx, b.vz) > 9 && b.noPick <= 0) {
      const a = Math.atan2(b.vz, b.vx) + Math.PI + (r() - 0.5) * 2.2, v = hyp(b.vx, b.vz) * 0.35;
      b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.vy = Math.abs(b.vy) * 0.3 + 2; b.top = 0; b.spin = 0;
      b.noPick = 0.2; b.lastTouch = p.i; b.passTo = -1; b.shot = null; b.cross = null; p.hdT = 0.25;
      emit(m, { k: 'bounce', v: 0.6 }); return true;
    }
  }
  if (!cand.length) return false;
  for (const c of cand) c.sc = -c.d + (c.p.y || 0) * 1.5 + c.p.at.phys / 150 + r() * 0.35 + (c.dive ? 0.2 : 0);
  cand.sort((a1, a2) => a2.sc - a1.sc);
  const w = cand[0].p;
  const rivals = P.filter((q) => q.t !== w.t && q.role !== 'POR' && q.stun <= 0 && hyp(q.x - w.x, q.z - w.z) < 1.5 && (q.aer || (q.y || 0) > 0.04 || cand.some((c) => c.p === q)));
  const duel = rivals.length > 0;
  if (duel) {
    w.y = Math.max(w.y || 0, 0.05); w.vy = Math.max(w.vy || 0, 1.5);
    for (const o of rivals) {
      o.aer = null;
      if (hyp(o.x - w.x, o.z - w.z) < 1.2 && (o.y > 0.05 || w.y > 0.05)) {
        if (r() < 0.04 && Math.abs(w.x) < L - AREA_X - 1) { emit(m, { k: 'fall', i: w.i }); foul(m, o, w); return true; }
        o.stbT = 0.35; emit(m, { k: 'bump', i: o.i });
        const dx = o.x - w.x, dz = o.z - w.z, dd = hyp(dx, dz) || 1, pw = 2.2 + (w.at.phys - o.at.phys) / 40; o.vx += dx / dd * pw; o.vz += dz / dd * pw; // el que pierde sale empujado
      }
    }
    emit(m, { k: 'msg', s: '¡LA GANÓ ARRIBA!', t: w.t });
  }
  const mode = cand[0].dive ? 'shot' : w.aer ? w.aer.mode : 'shot';
  if (mode === 'shot' && !cand[0].dive) { // de espaldas al arco y a buena altura: ¡CHILENA!
    const gx = goalX(w.t), back = Math.abs(adiff(w.f, Math.atan2(-w.z, gx - w.x))), hy = b.y - (w.y || 0);
    const toGoal = w.human && hyp(w.in.x, w.in.z) > 0.3 && Math.abs(adiff(Math.atan2(w.in.z, w.in.x), Math.atan2(-w.z, gx - w.x))) < 1.2; // con la flecha hacia el arco: cabezazo
    if (back > 2.1 && hy > 1.2 && hy < 2.3 && !toGoal && (w.human || (w.lv >= 6 && m.elapsed - m.lastChil > 25 && r() < 0.5))) { w.aer = null; return doShot(m, w, 1, { volley: true, forceChil: true }); }
  }
  const ok = doHeader(m, w, mode, { dive: !!cand[0].dive, duel });
  if (ok) emit(m, { k: 'header', i: w.i });
  return ok;
}

/* ---------------- defensas (vigilante) ---------------- */
// EL PERRITO: cruza la cancha, el árbitro para el juego y luego se sigue
// SAQUE VARIADO: el bot que saca elige entre 4 maneras (corto atrás, a un lado, al otro, pelotazo)
function variedKickoff(m) {
  const t = m.koTeam | 0, k = m.P[t * 5 + 4];
  if (!k || k.human || m.ball.owner !== k.i) return;
  const plan = hsh(m.seed + m.tick * 7 + m.sc[0] * 13 + m.sc[1] * 17) % 4;
  const tgt = plan === 0 ? m.P[t * 5 + 1] : plan === 1 ? m.P[t * 5 + 2] : plan === 2 ? m.P[t * 5 + 3] : m.P[t * 5 + 2 + (hsh(m.seed + m.tick) & 1)];
  if (!tgt) return;
  k.intent = { k: 'pass', target: tgt.i, long: plan === 3, c: plan === 3 ? 0.85 : 0.45 }; k.ai.t = 0.35;
}
// TIRO LIBRE CON REPOSICIÓN: 2.4 s en que todos caminan a su sitio y se arma la barrera
function fkTargets(m, tk) {
  const b = m.ball, defT = 1 - tk.t, gx = ownX(defT), sg = Math.sign(gx);
  const tg = {}, dgx = gx - b.x, dgz = -b.z, dl = hyp(dgx, dgz) || 1, ux = dgx / dl, uz = dgz / dl;
  const wallN = dl < 24 ? (dl < 15 ? 3 : 2) : 0;
  const defs = m.P.filter((q) => q.t === defT && q.role !== 'POR').sort((a, c) => hyp(a.x - b.x, a.z - b.z) - hyp(c.x - b.x, c.z - b.z));
  defs.forEach((q, j) => {
    if (j < wallN) { const off = (j - (wallN - 1) / 2) * 0.95; tg[q.i] = [b.x + ux * 5.2 - uz * off, b.z + uz * 5.2 + ux * off]; }
    else { let x = q.x, z = q.z; const d = hyp(x - b.x, z - b.z); if (d < 6) { x = b.x + (x - b.x) / (d || 1) * 6; z = b.z + (z - b.z) / (d || 1) * 6; } tg[q.i] = [x, z]; }
  });
  const gk = m.P[defT * 5]; tg[gk.i] = [gx - sg * 0.8, clamp(b.z * 0.25, -(GW - 0.6), GW - 0.6)];
  for (const q of m.P) if (q.t === tk.t && q !== tk && q.role !== 'POR') tg[q.i] = [clamp(q.x - sg * -1 * 0 + (gx - q.x) * 0.25, -(L - 2), L - 2), clamp(q.z * 0.85, -(WD - 2), WD - 2)];
  for (const k in tg) { tg[k][0] = clamp(tg[k][0], -(L - 0.6), L - 0.6); tg[k][1] = clamp(tg[k][1], -(WD - 0.6), WD - 0.6); }
  return { tg, wallN };
}
export const INV_DUR = { dog: 9, drone: 9, fan: 10, blackout: 7, dt: 5.5 };
const INV_K = ['dog', 'drone', 'blackout', 'fan', 'dt'], s01 = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
// por dónde anda el intruso en cada momento (k: 0 a 1)
function invPath(d, k) {
  const E = WD + 3, D = d.dir, X = d.x0;
  if (d.kind === 'dt') return [X, -(WD + 0.9)];
  if (d.kind === 'blackout') return [0, 0];
  if (d.kind === 'drone') { const a = s01(0, 0.2, k), z = s01(0.74, 0.86, k); return [X + Math.sin(k * 11) * 7 * a * (1 - z), -D * E * (1 - a) + Math.sin(k * 7.3) * 5 * a * (1 - z)]; }
  if (d.kind === 'fan') { const a = s01(0, 0.2, k), b2 = s01(0.2, 0.48, k), c = s01(0.62, 0.86, k); return [X + Math.sin(b2 * Math.PI) * 4 + b2 * 6 - c * 13, -D * E * (1 - a) - D * 6 * a * (1 - b2) + Math.sin(c * Math.PI * 2) * 4 + D * 4 * c]; }
  if (k < 0.22) return [X, -D * (E + (3 - E) * (k / 0.22))];
  if (k < 0.62) { const a = (k - 0.22) / 0.4 * Math.PI * 2.5; return [X + Math.sin(a) * 5, -D * Math.cos(a) * 3]; }
  const e = Math.max(0, (k - 0.77) / 0.23); return [X + 5 + e * 2, D * e * (0.35 + 0.65 * e) * E];
}
function startDog(m, force) {
  if (!force) m.dogDone = true; m.ph = PH.DOG;
  const h = hsh(m.seed + m.tick), dir = h & 1 ? 1 : -1, x0 = ((h >>> 3) % 30) - 15;
  const kind = force || m.invKind || 'dog', X0 = kind === 'dt' ? (m.dtTeam ? 7 : -7) : x0;
  m.dog = { x: X0, z: -dir * (WD + 3), x0: X0, dir, t: 0, dur: INV_DUR[kind], kind, team: m.ball.owner >= 0 ? m.P[m.ball.owner].t : m.ball.lastTouch >= 0 ? m.P[m.ball.lastTouch].t : 0 };
  const b = m.ball; b.vx = b.vy = b.vz = 0; b.shot = null; b.passTo = -1; b.spin = 0;
  for (const p of m.P) { p.vx = p.vz = 0; p.slideT = 0; p.dashT = 0; p.chg = 0; }
  emit(m, { k: 'whistle' }); emit(m, { k: 'dog', kind }); if (kind !== 'dt') emit(m, { k: 'msg', s: kind === 'drone' ? '🎈 ¡UN DRON EN LA CANCHA! El utilero lo persigue' : kind === 'blackout' ? '💡 ¡APAGÓN! Se fueron las luces del estadio' : kind === 'fan' ? '🏃 ¡INVASIÓN DE HINCHA! Un fanático saltó a la cancha' : '🐕 ¡UN PERRO INVADIÓ LA CANCHA!', t: -1 });
}
export function forceEvent(m, kind) { startDog(m, kind); } // para pruebas
function dogStep(m, dt) {
  const d = m.dog; if (!d) { m.ph = PH.PLAY; return; }
  d.t += dt; const k = Math.min(1, d.t / d.dur); { const q = invPath(d, k); d.x = clamp(q[0], -(L - 1), L - 1); d.z = q[1]; }
  // el balón se queda quieto mientras tanto
  const b = m.ball; if (b.owner < 0) { b.vx = b.vy = b.vz = 0; }
  if (d.dur - d.t < 3.1) { b.owner = -1; b.hold = false; b.x = b.z = 0; b.y = BR; } // el árbitro lleva el balón al medio
  if (k >= 1) { const kd = d.kind; m.dog = null; kickoff(m, d.team | 0); emit(m, { k: 'msg', s: '⚽ Se reanuda en la media cancha', t: d.team | 0 }); if (kd !== 'dt') emit(m, { k: 'msg', s: kd === 'drone' ? '🎈 ¡Lo atrapó el utilero! Sigue el juego' : kd === 'blackout' ? '💡 ¡Volvió la luz! Sigue el juego' : kd === 'fan' ? '🚔 Seguridad se llevó al hincha. ¡Sigue el juego!' : '🐕 Ya se fue el perrito. ¡Sigue el juego!', t: -1 }); }
}
function watchdog(m, dt) {
  const b = m.ball;
  if (![b.x, b.y, b.z, b.vx, b.vy, b.vz, b.spin].every(fin)) {
    Object.assign(b, { x: 0, y: BR, z: 0, vx: 0, vy: 6, vz: 0, spin: 0, owner: -1, hold: false, noPick: 0.5, passTo: -1, shot: null });
    emit(m, { k: 'fix', what: 'ball' });
  }
  for (const p of m.P) {
    if (![p.x, p.z, p.vx, p.vz, p.f, p.stam, p.chgT].every(fin)) {
      const [hx, hz] = homePos(p.t, p.s); resetPlayer(p); p.x = hx; p.z = hz; p.stam = 1;
      if (b.owner === p.i) { b.owner = -1; b.hold = false; }
      emit(m, { k: 'fix', what: 'player', i: p.i });
    }
  }
  if (b.owner >= 0 && !m.P[b.owner]) { b.owner = -1; b.hold = false; }
  // portero que retiene demasiado
  if (b.hold && b.owner >= 0 && b.holdT > 5) {
    const p = m.P[b.owner]; doPass(m, p, true, 0.5, null);
  }
  // balón atascado: casi no se mueve en 9 s
  const w = m.wd; if (m.fight || m.fk || m.out) { w.t = 0; return; }
  if (hyp(b.x - w.x, b.z - w.z) > 2) { w.x = b.x; w.z = b.z; w.t = 0; }
  else {
    const human = b.owner >= 0 && m.P[b.owner].human && !b.hold;
    w.t += human ? dt * 0.4 : dt;
    if (w.t > 9) {
      Object.assign(b, { x: clamp(b.x, -(L - 7), L - 7), z: clamp(b.z, -(WD - 4), WD - 4), y: 1.5, vx: 0, vz: 0, vy: 7, spin: 0, owner: -1, hold: false, noPick: 0.5, passTo: -1, shot: null });
      emit(m, { k: 'msg', s: '¡BOTE NEUTRAL!', t: -1 }); emit(m, { k: 'fix', what: 'stuck' });
      w.x = b.x; w.z = b.z; w.t = 0;
    }
  }
}

/* ---------------- paso principal ---------------- */
// CAMBIO DE PUESTO en pleno partido: el humano cambia de lugar con un compañero bot (cada uno se lleva su nombre, cara y números)
const SWP = ['human', 'ctl', 'star', 'celeb', 'name', 'num', 'look', 'at', 'lv', 'iq', 'rec', 'stam', 'fouls', 'in', 'prev', 'lag', 'sig'];
export function applySwap(m, i, j) {
  const a = m.P[i], b = m.P[j]; if (!a || !b || a === b || a.t !== b.t) return false;
  for (const k of SWP) { const v = a[k]; a[k] = b[k]; b[k] = v; }
  for (const p of [a, b]) { p.chg = p.chgT = p.press = 0; p.intent = null; p.aer = null; p.buf = null; p.slQ = 0; if (p.ai) p.ai.ch = null; }
  const T = m.cfg.teams && m.cfg.teams[a.t]; if (T && T.players) { const x = T.players[a.s]; T.players[a.s] = T.players[b.s]; T.players[b.s] = x; }
  return true;
}
export function askSwap(m, i, s) {
  const p = m.P[i], q = p && m.P[p.t * 5 + s]; if (!q || q === p || m.drill || m.tanda || m.ph === PH.END) return 'no';
  if (q.ctl) return 'ocupado'; if (p.outT > 0 || q.outT > 0) return 'roja'; if (m.elapsed < (p.swAt || 0)) return 'espera';
  m.swp = [i, q.i]; return 'ok';
}
function swapStep(m) {
  const [i, j] = m.swp, a = m.P[i], b = m.P[j], o = m.ball.owner; if (b.ctl || !a.ctl || a.outT > 0 || b.outT > 0 || m.tanda) { m.swp = null; return; }
  if (m.fk || m.out || m.fight || o === i || o === j || a.stun > 0 || b.stun > 0 || (m.ph === PH.PLAY && m.ball.shot)) return; // espera un momento tranquilo
  m.swp = null; applySwap(m, i, j); b.swAt = m.elapsed + 8; emit(m, { k: 'swap', a: i, b: j });
}
// DIFICULTAD en pleno partido: cambia el nivel de los bots rivales (0 = la que traía el partido). Se anota también en
// los equipos, para que la conserven quien vuelve a entrar y el anfitrión de relevo.
export const NIVELES = [0, 2.5, 4.6, 6.6, 8.6];
export function setNivel(m, k) {
  const T = m.cfg.teams && m.cfg.teams[1]; if (!T || !(k >= 0 && k < NIVELES.length)) return false;
  if (T.lv0 == null) T.lv0 = T.lv ?? 5;
  // Tranqui siempre es más fácil que el partido original y Locura siempre más difícil
  const lv = k === 1 ? Math.min(NIVELES[1], Math.max(0.8, T.lv0 - 1)) : k === 4 ? Math.max(NIVELES[4], Math.min(10, T.lv0 + 1)) : k ? NIVELES[k] : T.lv0; T.lv = lv; T.dif = k;
  for (const p of m.P) { if (p.t !== 1 || p.ctl) continue;
    const st = botStats(lv); if (p.star) { st.pace = Math.min(99, st.pace + 4); st.shot = Math.min(99, st.shot + 7); st.drib = Math.min(99, st.drib + 6); }
    p.at = st; p.lv = lv; p.iq = clamp(3.4 + 0.62 * lv, 3, 9.8); const q = T.players && T.players[p.s]; if (q) { q.stats = { ...st }; q.lv = lv; } }
  return true;
}
export function step(m, dt) {
  if (m.difQ != null) { const k = m.difQ; m.difQ = null; if (setNivel(m, k)) emit(m, { k: 'dif', d: k }); }
  if (m.swp) swapStep(m);
  if (m.ph === PH.END) return;
  setFlip(sideFlip(m));
  if (m.slowT > 0) { m.slowT = Math.max(0, m.slowT - dt); dt *= 0.4; } // TIEMPO BALA (chilena): el partido va lento un instante
  const rt = dt; if (m.ph === PH.PLAY) dt *= TUNE.pace; // RITMO: jugadores y balón van más pausados; el reloj (rt) sigue igual
  m.tick++;
  if (m.ph === PH.KICK) { m.kc -= dt; if (m.kc <= 0) { m.ph = PH.PLAY; emit(m, { k: 'whistle' }); if (m.drill) drillGo(m); else if (m.tanda) tandaGo(m); else variedKickoff(m); } }
  else if (m.ph === PH.GOAL) { m.gT -= dt; m.gst -= dt; if (m.varT > 0) { m.varT -= dt; if (m.varT <= 0) emit(m, { k: 'msg', s: '✅ VAR: ¡GOL VÁLIDO! Sigue el festejo', t: -1 }); } if (m.gf) m.gf.t += dt; if (m.gst <= 0 && !m.drill) goalNext(m); }
  else if (m.ph === PH.HALF) { m.hT -= dt; if (m.hT <= 0) { m.half = 2; m.time = m.cfg.half; rivalPlan(m); kickoff(m, 1); emit(m, { k: 'whistle' }); emit(m, { k: 'msg', s: '🔄 ¡CAMBIO DE LADO! Ahora atacan la otra portería', t: -1 }); if (m.rainAt2 && !m.wet) { m.wet = true; emit(m, { k: 'rainstart' }); emit(m, { k: 'msg', s: '🌧️ ¡CAYÓ UN AGUACERO! El balón corre más', t: -1 }); } } }
  else if (m.ph === PH.DOG) dogStep(m, dt);
  if (m.ph === PH.END) return;
  if (m.drill && drillStep(m, dt)) { finish(m); return; }
  if (m.tanda && tandaStep(m, rt)) { finish(m); return; }
  const play = m.ph === PH.PLAY;
  if (play) m.elapsed += rt;
  // 1) todos deciden viendo el MISMO estado; 2) se aplican en orden alterno (justo para ambos lados)
  for (const p of m.P) {
    if (p.outT > 0 || (m.tanda && play && !tandaOn(m, p))) { p.in.x = p.in.z = 0; p.intent = null; if (m.tanda) p.vx = p.vz = 0; }
    else if (play) { if (p.human) processHuman(m, p, dt); else botThink(m, p, dt); }
    else if (!p.human) { p.in.x = p.in.z = 0; }
  }
  if (play) {
    const n = m.P.length, rev = m.tick & 1;
    for (let k = 0; k < n; k++) { const i = rev ? n - 1 - ((k + 5) % n) : k; applyIntent(m, m.P[i]); }
  }
  const c0 = m.cerr; cierra(m, dt, play); if (m.cerr >= 0 && c0 !== m.cerr && !m.out && m.P.some((p) => p.human && estorba(m, p))) emit(m, { k: 'msg', s: '🧤 ¡DALE ESPACIO AL ARQUERO!', t: m.cerr });
  for (const p of m.P) updPlayer(m, p, dt);
  collide(m);
  benchOut(m, dt);
  if (m.wall) { m.wall.t -= dt; if (m.wall.t <= 0) m.wall = null; }
  if (m.fight) { m.fight.t += dt; if (m.fight.t > 4.3 && !m.fight.c) { m.fight.c = 1; const fa = m.P[m.fight.a], fb = m.P[m.fight.b]; if (fa && fb) emit(m, { k: 'msg', s: '🟨 El árbitro separó la bronca: amarilla para ' + fa.name + ' y ' + fb.name, t: -1, card: 'y', i: fa.i }); } if (m.fight.t >= FIGHT_T || m.ph !== PH.PLAY) m.fight = null; }
  if (m.fk) {
    const tk = m.P[m.fk.i];
    if (m.fk.setup > 0) { m.fk.setup -= dt; if (m.fk.setup <= 0) { m.fk.tg = null; tk.steal = m.fk.t; if (!tk.human) tk.ai.t = 0.5 + m.rng() * 0.4; } }
    else m.fk.t -= dt;
    if (m.fk.setup > 0 && m.ball.owner === tk.i && play) { /* reposición */ }
    else if (m.fk.t <= 0 || m.ball.owner !== tk.i || !play) { tk.steal = Math.min(tk.steal, 0.3); m.fk = null; }
    else if (m.fk.pen) {
      const gx = m.fk.gx, sg = Math.sign(gx);
      for (const o of m.P) {
        if (o === tk) continue;
        if (o.role === 'POR' && o.t !== tk.t) { o.x = gx - sg * 0.4; o.z = 0; continue; } // en la línea y al centro: elige el lado, no se corre antes
        if (Math.abs(o.x - gx) < AREA_X + 1) { o.x = gx - sg * (AREA_X + 1); confine(o); }
        if (Math.abs(o.x - gx) < AREA_X + 8 && Math.abs(o.z) < AREA_Z + 1) { o.z = (o.z >= 0 ? 1 : -1) * (AREA_Z + 1); confine(o); } // fuera de la cámara
      }
    }
    else if (!(m.fk.setup > 0)) for (const o of m.P) {
      if (o.t === tk.t) continue;
      const dx = o.x - m.ball.x, dz = o.z - m.ball.z, d = hyp(dx, dz);
      if (d < 5) { const nx = d > 0.01 ? dx / d : -sgOf(o.t), nz = d > 0.01 ? dz / d : 0; o.x = m.ball.x + nx * 5; o.z = m.ball.z + nz * 5; confine(o); }
    }
  }
  updBall(m, m.ph === PH.GOAL ? dt * TUNE.pace : dt); // al entrar el gol el balón no cambia de velocidad
  if (play && m.out) outStep(m, rt);
  if (play && m.drill) { if (![m.ball.x, m.ball.y, m.ball.z].every(fin)) drillSet(m); }
  else if (play) {
    watchdog(m, dt); const pen = (m.fk && m.fk.pen) || (m.penU > m.elapsed && m.ball.shot); // un penal siempre se patea: el reloj espera, también mientras viaja el tiro
    if (m.tanda) { /* tanda de penales: ya no corre el reloj */ }
    else if (m.golden) {
      if (!pen) m.goldenT -= rt;
      if (m.goldenT <= 0 && !pen) { if (m.sc[0] === m.sc[1]) { tandaInit(m); return; } finish(m); }
    } else {
      if (!m.fight && !m.out && !pen) m.time -= rt; // el reloj espera a que se acabe la bronca
      if (m.time <= 0 && !pen) {
        m.time = 0;
        if (m.half === 1) { m.ph = PH.HALF; m.hT = m.cfg.halfBreak || 3; emit(m, { k: 'whistle' }); emit(m, { k: 'msg', s: 'MEDIO TIEMPO', t: -1 }); emit(m, { k: 'half' }); }
        else if (globalDif(m) !== 0 || !m.cfg.knockout) finish(m);
        else if (m.cfg.ida) { tandaInit(m); return; } // llave de ida y vuelta igualada: directo a penales, sin prórroga
        else { m.golden = true; m.goldenT = 120; emit(m, { k: 'extra' }); emit(m, { k: 'msg', s: '⏱️ PRÓRROGA: 2 MINUTOS · SI SIGUE EMPATADO, PENALES', t: -1 }); }
      }
    }
    if (m.dtAt > 0 && !m.tanda && !m.out && !m.dtDone && m.elapsed >= m.dtAt && !(m.elapsed < m.quiet) && m.ph === PH.PLAY && !m.fk && !m.dog) { m.dtDone = true; const tn = (m.cfg.teams && m.cfg.teams[m.dtTeam] && m.cfg.teams[m.dtTeam].name) || ''; emit(m, { k: 'whistle' }); emit(m, { k: 'msg', s: '🟨 ¡Tarjeta amarilla al DT de ' + tn + ' por protestar!', t: -1, card: 'y', i: -2 }); startDog(m, 'dt'); }
    if (m.dogAt > 0 && !m.out && !m.dogDone && m.elapsed >= m.dogAt && !(m.elapsed < m.quiet) && m.ph === PH.PLAY && !m.fk && !m.ball.shot && !m.golden && !m.fight) startDog(m);
    // red de seguridad: ningún partido dura para siempre
    if (m.elapsed > m.cfg.half * 2 + (m.tanda ? 800 : 300) && m.ph === PH.PLAY) { if (globalDif(m) === 0 && m.cfg.knockout) penalties(m); finish(m); }
  }
}

/* ---------------- red: estado compacto ---------------- */
const r2 = (v) => Math.round(v * 100) / 100;
export function snapshot(m) {
  const b = m.ball;
  const s = {
    t: 's', ph: m.ph, tm: r2(m.time), hf: m.half, gd: m.golden ? 1 : 0, gdt: r2(m.goldenT), sc: m.sc, kc: r2(m.kc), cel: m.celeb,
    b: [r2(b.x), r2(b.y), r2(b.z), r2(b.vx), r2(b.vy), r2(b.vz), b.owner, b.hold ? 1 : 0],
    p: m.P.map((p) => [r2(p.x), r2(p.z), r2(p.vx), r2(p.vz), r2(p.f), p.anim, r2(p.stam), r2(p.chgT), p.chg, r2(p.cd.fake), r2(p.cd.elas), r2(p.cd.spin), r2(p.cd.slide), r2(p.spinT), r2(p.diveT), p.call > 0 ? 1 : 0, p.human ? 1 : 0, p.ctl, r2(p.y || 0), p.celeb | 0, Math.ceil(p.outT || 0)]),
    gs: m.ph === PH.GOAL ? m.gs : 0, ev: m.ev, res: m.result, pens: m.pens, pk: m.fk && m.fk.pen ? m.fk.i : -1,
    dg: m.dog ? [r2(m.dog.x), r2(m.dog.z), r2(m.dog.t), m.dog.dir, INV_K.indexOf(m.dog.kind), r2(m.dog.x0)] : 0, vr: m.varT > 0 ? r2(m.varT) : 0, fs: m.fk ? (m.fk.setup > 0 ? 1 : !m.fk.pen && m.ball.owner === m.fk.i ? 2 + m.fk.i : 0) : 0, ou: m.out ? m.out.i : -1, ce: m.cerr ?? -1,
    bs: [r2(b.spin || 0), r2(b.top || 0)], ti: b.shot ? 1 : 0, sl: r2(m.slowT || 0),
    rs: m.ph === PH.HALF ? m.P.map((p) => [p.rec.g, p.rec.a, p.rec.sh, p.rec.pc, p.rec.ps, p.rec.tk, p.rec.sv]) : 0, // números en el medio tiempo
    gfx: m.gf ? [m.gf.i, r2(m.gf.t)] : 0, fg: m.fight ? [m.fight.a, m.fight.b, r2(m.fight.t)] : 0, wt: m.wet ? 1 : 0,
  };
  m.ev = [];
  return s;
}
export function applySnapshot(m, s) {
  m.ph = s.ph; m.time = s.tm; m.half = s.hf; setFlip(sideFlip(m)); m.golden = !!s.gd; m.goldenT = s.gdt; m.sc = s.sc; m.kc = s.kc; m.celeb = s.cel;
  const b = m.ball, d = s.b;
  b.x = d[0]; b.y = d[1]; b.z = d[2]; b.vx = d[3]; b.vy = d[4]; b.vz = d[5]; b.owner = d[6]; b.hold = !!d[7];
  s.p.forEach((a, i) => {
    const p = m.P[i]; if (!p) return;
    p.x = a[0]; p.z = a[1]; p.vx = a[2]; p.vz = a[3]; p.f = a[4]; p.anim = a[5]; p.stam = a[6]; p.chgT = a[7]; p.chg = a[8];
    p.cd.fake = a[9]; p.cd.elas = a[10]; p.cd.spin = a[11]; p.cd.slide = a[12]; p.spinT = a[13]; p.diveT = a[14]; p.call = a[15] ? 1 : 0; p.human = !!a[16]; p.ctl = a[17]; p.y = Number.isFinite(a[18]) ? clamp(a[18], 0, 4) : 0; if (Number.isInteger(a[19])) p.celeb = clamp(a[19], 0, 30); p.outT = Number.isFinite(a[20]) ? clamp(a[20], 0, 30) : 0;
  });
  m.gs = typeof s.gs === 'string' ? s.gs : null; m.pkView = s.pk ?? -1; m.fkSetup = s.fs === 1; m.fkI = s.fs >= 2 ? s.fs - 2 : -1; m.outI = s.ou ?? -1; m.cerr = s.ce === 0 || s.ce === 1 ? s.ce : -1;
  if (Array.isArray(s.bs)) { b.spin = +s.bs[0] || 0; b.top = +s.bs[1] || 0; } b.tiro = !!s.ti; // tiro: para que el invitado vea la patada correcta
  m.slowT = Number.isFinite(s.sl) ? clamp(s.sl, 0, 2) : 0;
  m.dog = Array.isArray(s.dg) ? { x: +s.dg[0] || 0, z: +s.dg[1] || 0, t: +s.dg[2] || 0, dir: s.dg[3] === -1 ? -1 : 1, x0: +s.dg[5] || 0, kind: INV_K[s.dg[4] | 0] || 'dog', dur: INV_DUR[INV_K[s.dg[4] | 0] || 'dog'] } : null; m.varT = Number.isFinite(s.vr) ? clamp(s.vr, 0, 5) : 0;
  m.gf = Array.isArray(s.gfx) && m.P[s.gfx[0] | 0] ? { i: s.gfx[0] | 0, t: +s.gfx[1] || 0 } : null;
  m.fight = Array.isArray(s.fg) && m.P[s.fg[0] | 0] && m.P[s.fg[1] | 0] ? { a: s.fg[0] | 0, b: s.fg[1] | 0, t: +s.fg[2] || 0 } : null;
  m.wet = !!s.wt;
  if (Array.isArray(s.rs)) s.rs.forEach((a, i) => { const p = m.P[i]; if (p && Array.isArray(a)) p.rec = { g: a[0] | 0, a: a[1] | 0, sh: a[2] | 0, pc: a[3] | 0, ps: a[4] | 0, tk: a[5] | 0, sv: a[6] | 0 }; });
  if (s.res) m.result = s.res;
  if (s.pens) m.pens = s.pens;
  return s.ev || [];
}
