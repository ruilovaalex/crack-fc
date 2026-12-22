// MOMENTOS DEL PARTIDO: lista de goles bajo el marcador, velocidad del gol, dobletes, empates, remontadas y los segundos finales.
const $ = (i) => document.getElementById(i), esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let over = 0, goals = [], kick = null, last = 0, beat = 0, worst = [0, 0], shown = '', tms = [];
export function momReset() { goals = []; kick = null; last = 0; beat = 0; worst = [0, 0]; shown = ''; tms.forEach(clearTimeout); tms = []; for (const i of ['hGoals', 'hMom']) { const e = $(i); if (e) e.remove(); } document.body.classList.remove('ultimos'); }
export function momKick(m) { if (m && m.ball) kick = { x: m.ball.x, z: m.ball.z, v: 0, t: 0 }; }
function line(s) { let e = $('hMom'); if (!e) { e = document.createElement('div'); e.id = 'hMom'; $('hud').appendChild(e); } e.textContent = s; e.className = 'hmom'; void e.offsetWidth; e.className = 'hmom on'; }
// devuelve qué se celebró, para que el juego ponga sonido, flashes o gorras
export function momGoal(e, m) {
  const t = Math.max(0, Math.ceil(m.golden ? m.goldenT : m.time)), name = e.own ? 'Autogol' : String(e.name || ''), sc = (Array.isArray(e.sc) ? e.sc : m.sc).slice(), me = e.team, ot = 1 - me;
  goals.push({ t: me, name, own: !!e.own, clk: m.golden ? 'pr.' : `${m.half}T ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` });
  const n = e.own ? 0 : goals.filter((g) => g.t === me && g.name === name && !g.own).length, L = [];
  if (kick && !e.own && kick.v > 8) { const gx = me === 0 ? 28 : -28, d = Math.min(Math.hypot(kick.x - gx, kick.z), Math.hypot(kick.x + gx, kick.z)); L.push(`⚡ ${Math.round(Math.min(kick.v, 42) * 3.6)} km/h · desde ${Math.max(1, Math.round(d))} m`); }
  if (n === 2) L.push(`✌️ ¡DOBLETE DE ${name.toUpperCase()}!`); else if (n === 3) L.push(`🎩 ¡HAT-TRICK DE ${name.toUpperCase()}!`); else if (n > 3) L.push(`🔥 ¡${n} GOLES DE ${name.toUpperCase()}!`);
  if (sc[me] === sc[ot]) L.push(worst[me] >= 2 ? '🤝 ¡LO EMPATARON DE ATRÁS!' : '🤝 ¡EMPATE!'); else if (sc[me] === sc[ot] + 1 && worst[me] >= 1) L.push('🔄 ¡REMONTADA!');
  worst[0] = Math.max(worst[0], sc[1] - sc[0]); worst[1] = Math.max(worst[1], sc[0] - sc[1]);
  L.forEach((s, i) => tms.push(setTimeout(() => line(s), 2100 + i * 1700)));
  return { hat: n === 3, tie: sc[me] === sc[ot] };
}
// una vez por cuadro. onBeat: latido de los últimos segundos
export function momFrame(m, dt, onLast, onBeat) {
  if (kick && kick.t < 0.5) { const b = m.ball; kick.t += dt; kick.v = Math.max(kick.v, Math.hypot(b.vx, b.vy, b.vz)); }
  // gol anulado: se quita de la lista (con un segundo de margen, porque al invitado el marcador le llega un poquito después)
  over = [0, 1].some((t) => goals.filter((g) => g.t === t).length > (m.sc[t] | 0)) ? over + dt : 0;
  if (over > 1) for (const t of [0, 1]) while (goals.filter((g) => g.t === t).length > (m.sc[t] | 0)) goals.splice(goals.map((g) => g.t).lastIndexOf(t), 1);
  const key = goals.map((g) => g.t + g.name + g.clk).join('|');
  if (key !== shown) { shown = key; let e = $('hGoals'); if (!e) { e = document.createElement('div'); e.id = 'hGoals'; e.className = 'hgoals'; $('hud').appendChild(e); } const col = (t) => { const by = new Map(); for (const g of goals) if (g.t === t) by.set(g.name, [...(by.get(g.name) || []), g.clk]); return [...by].slice(-4).map(([n, c]) => `<div>⚽ ${esc(n)} <i>${c.map(esc).join(', ')}</i></div>`).join(''); }; e.innerHTML = `<div class="l">${col(0)}</div><div class="r">${col(1)}</div>`; }
  const hot = !m.drill && m.half === 2 && !m.golden && m.ph === 'play' && m.time > 0 && m.time <= 20 && Math.abs(m.sc[0] - m.sc[1]) <= 1; document.body.classList.toggle('ultimos', hot);
  if (hot) { if (!last) { last = 1; line(m.sc[0] === m.sc[1] ? '⏱️ ¡ÚLTIMOS SEGUNDOS Y ESTÁN EMPATADOS!' : '⏱️ ¡ÚLTIMOS SEGUNDOS!'); onLast(); } beat -= dt; if (beat <= 0) { beat = m.time < 8 ? 0.55 : 0.9; onBeat(); } }
}
