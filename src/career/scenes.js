// Escenas de antes y después del partido y avisos al subir: de la cancha del barrio a la Copa del Mundo de Clubes.
// Siempre salen en el primer partido de cada categoría y en las finales; en los demás, solo a veces.
const PRE = [
  { kind: 'camioneta', dur: 5.4, txt: '🛻 ¡LLEGÓ % EN LA CAMIONETA DEL VECINO!' },
  { kind: 'bus', dur: 4.6, txt: '🚌 ¡LLEGÓ EL BUS DEL %!' },
  { kind: 'busprensa', dur: 5, txt: '📸 LA PRENSA ESPERA EL BUS DEL %' },
  { kind: 'ceremonia', dur: 6.4, txt: '🔥 NOCHE DE COPA SUDAMERICANA' },
  { kind: 'ceremonia', dur: 6.4, txt: '🔥 NOCHE DE COPA LIBERTADORES' },
  { kind: 'ceremonia', dur: 7, txt: '🌎 MUNDIAL DE CLUBES: TODO EL PLANETA MIRA' },
  { kind: 'ceremonia', dur: 7, txt: '👑 NOCHE DE LEYENDAS' },
];
const POST = ['barrio', 'autografos', 'mixta', 'mvp', 'mvp', 'mvp', 'mvp'];
export const PROMO = [null,
  'Ya llegan en bus. El perro entra menos… pero cuidado con los drones.',
  'Ahora hay VAR y prensa. El perro y los apagones se quedaron en el barrio.',
  'Estadio lleno, ceremonia con fuego y seguridad en la cancha. El árbitro falla mucho menos.',
  'La copa que todos sueñan: ceremonia grande y premio al mejor del partido.',
  'Lo más alto: VAR, árbitros de élite y nadie se mete a la cancha.',
  'Ya son leyenda. Cada partido es una noche de gala.'];
const isFinal = (r) => /final/i.test(r || '') && !/semi/i.test(r || '');
export function preScene(c, fx, seed) {
  const k = fx.stage.id, s = (c && c.scn) || {}, P = PRE[k]; if (!P) return {};
  const first = !(s.pre || []).includes(k), fin = fx.knockout && isFinal(fx.round), tunnel = fx.knockout && /final/i.test(fx.round || '');
  const go = tunnel ? k >= 3 : first || fin || (!fx.knockout && ((seed >>> 4) % 100) < 30); // en las finales de abajo se queda la salida del túnel
  return { pre: go ? { ...P } : null, promo: k > 0 && !(s.promo || []).includes(k) ? k : 0 };
}
export function postScene(c, cfg, m) {
  const k = cfg && cfg.lvl; if (!Number.isInteger(k) || !m || !m.result || !POST[k]) return null;
  const first = !(((c && c.scn) || {}).post || []).includes(k); if (!first && !(cfg.knockout && isFinal(cfg.round)) && ((cfg.seed >>> 9) % 100) >= 30) return null;
  const R = m.result, kind = POST[k], lost = R.winner === 1, data = { lvl: k, lost };
  if (kind === 'mvp' || kind === 'mixta') { // el mejor del partido; a la prensa va siempre uno de los nuestros
    let i = Number.isInteger(R.mvp) ? R.mvp : -1; if (kind === 'mixta' && !(m.P[i] && m.P[i].t === 0)) i = m.P.findIndex((p) => p.t === 0 && p.human); if (!m.P[i]) i = 4;
    const p = m.P[i], T = cfg.teams[p.t] || cfg.teams[0], q = (T.players || []).find((x) => x && x.name === p.name) || {};
    data.name = p.name; data.num = q.num | 0; data.looks = [q.look || p.look || null]; data.kit = { name: T.name, colors: T.colors, pattern: T.pattern, badge: T.badge };
    data.caption = kind === 'mvp' ? '⭐ JUGADOR DEL PARTIDO: ' + String(p.name).toUpperCase() : '🎤 ' + String(p.name).toUpperCase() + ' EN ZONA DE PRENSA';
  } else if (lost && kind === 'barrio') data.caption = '🥤 PERDIERON, PERO EL BARRIO INVITA LA COLA';
  return { kind, data };
}
