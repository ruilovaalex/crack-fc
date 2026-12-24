// NARRADOR: frases grabadas (carpeta sounds/voz). Una sola a la vez, sin repetir seguido; el gol corta cualquier otra.
import { audioCtx, voiceOut, duck } from './audio.js';
import { L, GW } from './sim/const.js';

export const PACK = {
  inicio: ['arranca', 'silbato', 'equipos'], previa: ['bienvenidos', 'equipos', 'hoy', 'agarrense', 'seviene'], segundo: ['segundo', 'vuelve'],
  gol: ['gol1', 'gol3', 'gol4', 'gol5', 'gol6', 'gol7', 'gol8', 'golazo1', 'golazo2', 'golazo3'], cabeza: ['cabeza'], chilena: ['chilena'], lejos: ['lejos'], angulo: ['angulo'], picada: ['picada'], contra: ['contra'],
  empata: ['empata'], remonta: ['remonta'], goleada: ['goleada'], hora: ['hora'],
  casi: ['casi1', 'casi2', 'casi3', 'casi4', 'casi6', 'casi7'], fallo: ['casi8', 'casi9', 'casi5'], palo: ['palo', 'travesano'],
  ataja: ['ataja1', 'ataja2', 'ataja3', 'ataja4', 'ataja5', 'ataja6', 'ataja7', 'ataja8'], dedos: ['dedos'], atrapa: ['atrapa'], punos: ['punos'], penalatajado: ['penalatajado'],
  cano: ['cano1', 'cano2'], sombrero: ['sombrero'], bici: ['bici'], ruleta: ['ruleta'], regate: ['regate1', 'regate2', 'regate3', 'regate4', 'regate5', 'regate6'], pase: ['pase1'], solo: ['solo'],
  barrida: ['barrida1', 'barrida2', 'barrida3'], robo: ['robo1', 'robo2', 'robo3'], corte: ['robo3', 'defensa1', 'defensa2'], choque: ['choque1', 'choque2'],
  var: ['var1', 'var2', 'var3'], valido: ['valido', 'confirmado'], rep: ['rep1', 'rep2'], medio: ['medio'], encebo: ['encebo1', 'encebo2'],
  falta: ['falta1', 'falta2'], amarilla: ['amarilla'], roja: ['roja'], penal: ['penal'], libre: ['libre'], bronca: ['bronca1', 'bronca2'], error: ['lentes1', 'lentes2', 'lentes3'],
  perro: ['perro'], dron: ['dron'], apagon: ['apagon'], luz: ['luz'], hincha: ['hincha', 'corre'], lluvia: ['lluvia'], novia: ['novia'],
  final: ['final1', 'final2'], gana: ['gana1', 'gana2', 'gana3'], pierde: ['pierde1', 'pierde2'], empate: ['empate'], prorroga: ['prorroga'], penales: ['penales'], campeones: ['campeones', 'masters'], sube: ['sube1', 'sube2'],
  amb: ['amb1', 'amb2', 'amb3', 'asi', 'cansados'], pocos: ['pocos'], ultimo: ['ultimo'], ataque: ['atacan', 'cuidado'], contragolpe: ['contragolpe'], remate: ['remate'], centro: ['centro'],
};
// lo que dice el partido en letras → frase [grupo, importancia]
const MSG = [[/CAÑO!/, 'cano', 3], [/SOMBRERITO/, 'sombrero', 3], [/BICICLETA/, 'bici', 2], [/RULETA/, 'ruleta', 2], [/PAGANDO|AMAGUE! 😈|ELÁSTICO/, 'regate', 2], [/CORTÓ EL PASE/, 'corte', 1], [/CHOQUE|HOMBRO|NI SE MOVIÓ/, 'choque', 1], [/^¡QUITE|ROBADA|PUNTEÓ/, 'robo', 1],
  [/AL HUECO/, 'pase', 1], [/^¡CENTRO/, 'centro', 2], [/ÁRBITRO SE EQUIVOCÓ/, 'error', 4], [/VAR: ¡GOL VÁLIDO/, 'valido', 5], [/Volvió la luz/, 'luz', 4], [/DE PUÑOS/, 'punos', 3]];

// si la frase propia de la jugada ya salió en este partido, se usa otra parecida (o nada) en vez de repetirla
const FB = { cano: 'regate', sombrero: 'regate', bici: 'regate', ruleta: 'regate', robo: 'corte', corte: 'robo', choque: 'corte', barrida: 'robo', remate: 'ataque', solo: 'ataque', centro: 'ataque', contragolpe: 'ataque', dedos: 'ataja', atrapa: 'ataja', punos: 'ataja', penalatajado: 'ataja', casi: 'fallo', fallo: 'casi', cabeza: 'gol', chilena: 'gol', lejos: 'gol', angulo: 'gol', picada: 'gol', pase: 'amb' };
// cuántas frases distintas tienen que pasar para volver a oír la misma (aunque sea en otro partido), según lo importante que sea
const REST = { 1: 40, 2: 28, 3: 12, 4: 0, 5: 0 };
const WRAP = { gol: 0, ataja: 45, casi: 60, palo: 60, penal: 20 }; // solo estas pueden volver en el mismo partido (cuando ya salieron todas)
// used: orden en que se han ido oyendo las frases, también en partidos anteriores
export function newVoice(rnd = Math.random, used = new Map()) {
  const heard = new Map(); let ord = Math.max(0, ...used.values()); // heard: frase → cuándo salió en ESTE partido
  const V = { used, cur: null, q: null, lastEnd: -9, last: null, ambAt: 12, kickAt: -9, kickPw: 0, kickX: 0, pen: -99, soloAt: -99, atkAt: -99, said: {}, prevX: 0 };
  // elige la frase del grupo que lleva más tiempo sin salir (null: todas salieron hace muy poco)
  V.one = (g, now) => { const A = (PACK[g] || []).filter((k) => k !== V.last); let L2 = A.filter((k) => !heard.has(k)); if (!L2.length && g in WRAP) L2 = A.filter((k) => now - heard.get(k) > WRAP[g]); if (!L2.length) return null; const old = Math.min(...L2.map((k) => used.get(k) ?? 0)), c = L2.filter((k) => (used.get(k) ?? 0) === old); return c[Math.floor(rnd() * c.length)]; };
  // si ya la oíste hace poco (aunque fuera en otro partido) la cambia por una parecida que esté descansada; si no hay, se queda con la más descansada
  const ago = (k) => (k == null ? -1 : used.has(k) ? ord - used.get(k) : 1e9);
  V.pick = (g, now) => { const a = V.one(g, now), b = FB[g] ? V.one(FB[g], now) : null; return ago(a) >= 80 || ago(a) >= ago(b) ? a : b; };
  // pide una frase; prio: 1 ambiente, 2 jugada, 3 jugadón, 4 suceso, 5 gol/VAR. Devuelve la frase que hay que tocar ya, o null
  V.ask = (g, prio, now, o = {}) => {
    const k = V.pick(g, now); if (!k) return null;
    if (ago(k) < (REST[prio] || 0)) return null; // ya la oíste hace poco: mejor callar que repetir
    if (V.cur && now < V.cur.end) { if (o.cut) return V.start(k, prio, now); if (prio >= 3 && (!V.q || prio >= V.q.prio)) V.q = { k, prio, die: now + (o.wait ?? 2) }; return null; }
    if (prio <= 2 && now - V.lastEnd < (prio === 1 ? 4 : 1.5)) return null;
    return V.start(k, prio, now);
  };
  V.start = (k, prio, now) => { used.set(k, ++ord); heard.set(k, now); V.last = k; V.cur = { k, prio, end: now + 4 }; if (V.q && V.q.prio <= prio) V.q = null; return k; };
  V.after = (g, prio, now, wait) => { const k = V.pick(g, now); if (k && ago(k) >= 25) V.q = { k, prio, die: now + wait }; };
  V.next = (now) => { if (V.cur && now < V.cur.end) return null; if (V.cur) { V.lastEnd = V.cur.end; V.cur = null; } if (!V.q) return null; const q = V.q; V.q = null; return now <= q.die ? V.start(q.k, q.prio, now) : null; };
  return V;
}

/* ---------- sonido ---------- */
const RAW = {}, DEC = new Map(); let loading = false, src = null, V = null, on = true, seq = 0;
const UK = 'crackfc.vozu'; function heardBefore() { const m = new Map(); try { const a = JSON.parse(localStorage.getItem(UK) || '[]'); if (Array.isArray(a)) a.slice(-200).forEach((k, i) => { if (typeof k === 'string') m.set(k, i + 1); }); } catch { /* */ } return m; } // lo oído en partidos anteriores
function remember() { try { localStorage.setItem(UK, JSON.stringify([...V.used].sort((a, b) => a[1] - b[1]).map((x) => x[0]))); } catch { /* */ } }
V = newVoice(Math.random, heardBefore());
try { on = localStorage.getItem('crackfc.voice') !== '0'; } catch { /* */ }
export const voiceOn = () => on;
export function setVoiceOn(v) { on = !!v; try { localStorage.setItem('crackfc.voice', on ? '1' : '0'); } catch { /* */ } if (!on) voiceStop(); else voiceLoad(); }
export function voiceStop() { seq++; if (src) { try { src.stop(); } catch { /* */ } src = null; } V.cur = null; V.q = null; }
export function voiceLoad() { // se bajan comprimidas y se abren al momento de usarlas (ocupan poca memoria)
  if (loading || !on) return; loading = true;
  const L2 = [...new Set(Object.values(PACK).flat())]; let i = 0;
  const go = () => { const k = L2[i++]; if (!k) return; fetch(new URL('../sounds/voz/' + k + '.mp3', import.meta.url)).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => { if (b) RAW[k] = b; }).catch(() => {}).finally(go); };
  for (let n = 0; n < 6; n++) go();
}
const clock = () => performance.now() / 1000;
async function play(k) {
  const a = audioCtx(); if (!k || !a) return; if (!RAW[k]) { V.cur = null; return; }
  const id = ++seq; if (src) { try { src.stop(); } catch { /* */ } src = null; }
  try {
    let b = DEC.get(k); if (!b) { b = await a.AC.decodeAudioData(RAW[k].slice(0)); DEC.set(k, b); if (DEC.size > 24) DEC.delete(DEC.keys().next().value); }
    if (id !== seq || !on) return; // mientras se abría salió otra más importante
    const s = a.AC.createBufferSource(); s.buffer = b; s.playbackRate.value = 0.975 + Math.random() * 0.055; s.connect(voiceOut()); s.start(); src = s; duck(b.duration); remember(); if (V.cur && V.cur.k === k) V.cur.end = clock() + b.duration + 0.12;
  } catch { if (id === seq) V.cur = null; }
}
export function say(g, prio = 3, o) { if (on) play(V.ask(g, prio, clock(), o)); }
export function voiceReset() { voiceStop(); remember(); V = newVoice(Math.random, V.used); voiceLoad(); }

/* ---------- qué decir en cada jugada ---------- */
export function voiceEvent(e, m, cfg, V0 = V, now = clock(), out = play) {
  if (!m || m.drill || (V0 === V && !on)) return;
  const A = (g, p, o) => { const k = V0.ask(g, p, now, o); if (k) out(k); }, sc = m.sc || [0, 0];
  switch (e.k) {
    case 'kick': V0.kickAt = now; V0.kickPw = +e.pw || 0; V0.kickX = m.ball ? m.ball.x : 0; if (V0.kickPw > 0.75 && Math.abs(V0.kickX) > 8) A('remate', 1); break;
    case 'header': V0.kickAt = now; V0.kickPw = 0.6; V0.kickX = m.ball ? m.ball.x : 0; break;
    case 'goal': {
      V0.q = null; const t = e.team, o = 1 - t, last = m.half === 2 && !m.golden && m.time < 12;
      const g = e.own ? 'contra' : e.kd === 'cabeza' || e.kd === 'palomita' ? 'cabeza' : e.kd === 'chilena' ? 'chilena' : e.kd === 'picadita' ? 'picada' : Math.abs(V0.kickX) < L - 17 && now - V0.kickAt < 3 ? 'lejos' : m.ball && m.ball.y > 1.45 ? 'angulo' : 'gol';
      A(g, 5, { cut: 1 }); if (!V0.cur || V0.cur.prio < 5) A('gol', 5, { cut: 1 });
      const x = last ? 'hora' : sc[t] === sc[o] ? 'empata' : sc[t] === sc[o] + 1 && sc[o] > 0 && V0.down === t ? 'remonta' : sc[t] - sc[o] >= 3 ? 'goleada' : g !== 'gol' && !e.own ? 'gol' : null;
      if (sc[t] < sc[o]) V0.down = t; else if (sc[o] < sc[t] && V0.down !== t) V0.down = o; if (x) V0.after(x, 5, now, 5); break; }
    case 'post': A('palo', 4, { cut: 1 }); break;
    case 'save': { const pen = now - V0.pen < 8; A(pen ? 'penalatajado' : e.w === 'dedos' ? 'dedos' : e.w === 'atrapa' && V0.kickPw < 0.5 ? 'atrapa' : 'ataja', 4, { wait: 1.2 }); if (!V0.cur) A('ataja', 4); break; }
    case 'slide': if (V0.barr = !V0.barr) A('barrida', 1); break;
    case 'foul': A('falta', 3); break;
    case 'penalty': V0.pen = now; if (!m.pens) A('penal', 5, { cut: 1 }); break;
    case 'freekick': A('libre', 3, { wait: 3 }); break;
    case 'red': A('roja', 5, { wait: 3 }); break;
    case 'fight': A('bronca', 5, { cut: 1 }); V0.after('bronca', 4, now, 5); break;
    case 'var': A('var', 5, { wait: 3 }); break;
    case 'gf': A('novia', 5, { wait: 3 }); break;
    case 'rep': A('rep', 4, { wait: 1 }); break;
    case 'dog': A({ dog: 'perro', drone: 'dron', blackout: 'apagon', fan: 'hincha' }[e.kind] || 'amb', 5, { cut: 1 }); break;
    case 'rainstart': A('lluvia', 4, { wait: 4 }); break;
    case 'half': A('medio', 5, { cut: 1 }); if (cfg && cfg.halfBreak > 9) V0.after('encebo', 5, now, 5); break;
    case 'extra': A('prorroga', 5, { cut: 1 }); break;
    case 'tanda': V0.said.pens = 1; A('penales', 5, { cut: 1 }); break;
    case 'pk': if (e.ok) A('gol', 5, { cut: 1 }); else if (!e.sv) A('fallo', 4, { wait: 1 }); break;
    case 'pens': if (!V0.said.pens) { V0.said.pens = 1; A('penales', 5, { wait: 3 }); } break;
    case 'end': { A('final', 5, { cut: 1 }); const w = Number.isInteger(e.winner) ? e.winner : -1; V0.after(w < 0 ? 'empate' : w === 0 ? 'gana' : 'pierde', 5, now, 6); break; }
    case 'msg': if (e.card === 'y') { A('amarilla', 4, { wait: 3 }); break; } if (/CAMBIO DE LADO/.test(e.s)) { A('segundo', 4, { cut: 1 }); break; } for (const [r, g, p] of MSG) if (r.test(e.s || '')) { A(g, p); break; } break;
  }
}
// cada cuadro: lo que no avisa un evento (casi gol, mano a mano, contragolpe, minutos finales y frases de ambiente)
export function voiceTick(m, V0 = V, now = clock(), out = play) {
  if (!m || (V0 === V && !on)) return;
  const nk = V0.next(now); if (nk) out(nk);
  if (m.drill || m.ph !== 'play') { V0.ambAt = Math.max(V0.ambAt, now + 5); V0.prevX = m.ball ? m.ball.x : 0; return; }
  const A = (g, p, o) => { const k = V0.ask(g, p, now, o); if (k) out(k); return k; }, b = m.ball, left = m.golden ? 99 : m.time;
  if (!V0.said.ini && m.half === 1) { V0.said.ini = 1; A('inicio', 4); }
  const ax = Math.abs(b.x); if (Math.abs(V0.prevX) < L && ax >= L && Math.abs(b.z) > GW && Math.abs(b.z) < GW + 3 && now - V0.kickAt < 2.2 && V0.kickPw > 0.35) A(Math.abs(V0.kickX) > L - 7 && rndHalf(now) ? 'fallo' : 'casi', 4); V0.prevX = b.x;
  if (m.half === 2) { if (left < 42 && left > 25 && !V0.said.poc) { if (A('pocos', 2)) V0.said.poc = 1; } if (left < 20 && !V0.said.ult) { if (A('ultimo', 2)) V0.said.ult = 1; } }
  const o = b.owner >= 0 ? m.P[b.owner] : null;
  if (o) { const s = o.t === 0 ? 1 : -1, d = L - o.x * s; if (d < 15 && now - V0.soloAt > 25 && !m.P.some((q) => q.t !== o.t && q.role !== 'POR' && !(q.outT > 0) && q.x * s > o.x * s - 0.5)) { V0.soloAt = now; A('solo', 3, { wait: 0.6 }); } else if (d < 17 && now - V0.atkAt > 22) { V0.atkAt = now; A(now - (V0.turn || -99) < 5 ? 'contragolpe' : 'ataque', 1); } if (V0.own !== o.t) { V0.own = o.t; V0.turn = now; } }
  if (now > V0.ambAt) { V0.ambAt = now + 15 + (now * 7) % 9; A('amb', 1); }
}
const rndHalf = (n) => Math.floor(n * 10) % 2 === 0;
// deja una frase esperando a que termine la que suena (o la dice ya si no hay ninguna)
export function sayAfter(g, wait = 6) { if (!on) return; const n = clock(); if (V.cur && n < V.cur.end) V.after(g, 5, n, wait); else play(V.ask(g, 5, n)); }
