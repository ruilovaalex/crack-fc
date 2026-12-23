// EL DT Y EL ÁRBITRO EN VIVO: teclas 1, 2 y 3 durante el partido. Corre solo en el anfitrión; todos se enteran por eventos.
//  jugando  → pedirle algo al DT (con amigos hacen falta dos de acuerdo) · tras una falta → el capitán habla con el árbitro · gol nuestro → festejo en combo
export const GRITOS = [
  { k: 'ganas', name: '¡Más ganas!', sty: 'presión alta', say: '¡VAMOS, A PRESIONAR ARRIBA!' },
  { k: 'calma', name: '¡Calma!', sty: 'toque corto', say: '¡TRANQUILOS, TÓQUENLA!' },
  { k: 'atras', name: '¡Atrás!', sty: 'defensivo', say: '¡TODOS ATRÁS, A CUIDARLA!' },
];
export const CAPI = ['Reclamar', 'Aceptar', 'Dar la mano'];
export const COMBO = [1, 2, 3];
const HOLD = 20, WAIT = 30, VOTE = 7, CAPT = 4;
const st = (m) => m.dtl || (m.dtl = { v: new Map(), next: 0, end: 0, was: null, cap: null, nCap: 0, set: new Set(), c0: new Map(), done: false });
const humans = (m) => m.P.filter((p) => p.t === 0 && p.human);
const say = (m, s, t = 0, x) => m.ev.push({ k: 'msg', s, t, ...x });
// hubo una falta: le toca hablar al capitán (rota entre los amigos)
export function openCap(m, foul) {
  const H = humans(m), S = st(m); if (!H.length || m.fight || m.drill || !m.P[foul]) return null;
  const p = H[S.nCap++ % H.length]; S.cap = { i: p.i, f: foul, t: m.elapsed + CAPT }; m.ev.push({ k: 'cap', i: p.i }); return p.i;
}
export function dtPress(m, i, n, r = Math.random) {
  const p = m.P[i]; if (!p || p.t !== 0 || !(p.human || p.ctl) || !(n >= 0 && n < 3) || m.drill) return ''; const S = st(m);
  if (m.ph === 'goal' && m.celeb === 0) {
    if (!S.c0.has(i)) S.c0.set(i, p.celeb); p.celeb = COMBO[n]; S.set.add(i);
    if (!S.done && humans(m).every((q) => S.set.has(q.i))) { S.done = true; m.ev.push({ k: 'combo', n }); } return 'festejo';
  }
  if (m.ph !== 'play') return '';
  if (S.cap && S.cap.i === i && m.elapsed < S.cap.t) {
    const f = m.P[S.cap.f], ours = f.t === 0, x = r(); S.cap = null; m.ev.push({ k: 'capr', i, n });
    if (n === 0) {
      if (x < 0.25) { p.fouls = Math.min((p.fouls | 0) + 1, 3); say(m, '🟨 ' + p.name + ' se pasó reclamando', 0, { card: 'y', i }); } // nunca termina en roja
      else if (!ours && x > 0.6) { f.fouls = Math.min((f.fouls | 0) + 1, 3); say(m, '☝️ El árbitro: "a la próxima, tarjeta para ' + f.name + '"'); }
      else say(m, '✋ El árbitro no quiere escuchar nada');
    } else if (n === 2) { if (ours) f.fouls = Math.max(0, (f.fouls | 0) - 1); say(m, ours ? '🤝 Juego limpio: el árbitro perdona un poco' : '🤝 Todo bien, siga el partido'); }
    return 'capitan';
  }
  if (m.elapsed < S.next) return 'espera';
  const o = S.v.get(i); if (o && m.elapsed - o.t < (o.n === n ? 3 : 0.4)) return 'espera'; // apretar mil veces no llena la pantalla
  S.v.set(i, { n, t: m.elapsed }); const ag = [...S.v.values()].filter((v) => v.n === n && m.elapsed - v.t < VOTE).length, team = m.P.filter((q) => q.t === 0 && (q.human || q.i === i)).length; // el que se cayó no cuenta
  if (ag < Math.min(2, team)) { say(m, '🗣️ ' + p.name + ' pide: ' + GRITOS[n].name + ' (falta otro)'); return 'voto'; }
  const T = m.cfg.teams[0]; if (S.was === null) S.was = T.style || ''; T.style = GRITOS[n].sty; S.set1 = T.style; S.end = m.elapsed + HOLD; S.next = m.elapsed + WAIT; S.v.clear();
  m.ev.push({ k: 'dtg', n }); return 'grito';
}
// cada cuadro en el anfitrión: devuelve la táctica cuando se acaba el grito y los festejos de siempre
export function dtTick(m) {
  const S = m.dtl; if (!S) return;
  if (S.was !== null && m.elapsed > S.end) { const T = m.cfg.teams[0]; if (T.style === S.set1) T.style = S.was; S.was = null; } // si en el medio votaron otra táctica, manda la votación
  if (S.set.size && m.ph === 'play') { for (const [i, c] of S.c0) if (m.P[i]) m.P[i].celeb = c; S.c0.clear(); S.set.clear(); S.done = false; }
  if (S.cap && m.elapsed > S.cap.t) S.cap = null;
}
