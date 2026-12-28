// Periódico parodia que cae girando al terminar cada partido.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function wallHTML(w) {
  if (!w || !Array.isArray(w.items) || !w.items.length) return '';
  const K = { love: 'love', hate: 'hate', rival: 'rival', joke: 'joke', meh: 'meh' };
  return `<div class="fanwall" id="fanWall"><div class="fw-h"><span class="fw-live">● EN VIVO</span> <b>${esc(w.app || 'Muro de la hinchada')}</b> <span class="fw-v"><span id="fwView">${w.viewers | 0}</span> 👀</span></div>
    <div class="fw-tag">Tendencia: <b>${esc(w.tag)}</b></div><div class="fw-list" id="fwList">${w.items.map((it, i) => `<div class="fw-c ${K[it.kind] || ''}" data-i="${i}" style="display:none"><div class="fw-av">${esc(it.av)}</div><div class="fw-b"><div class="fw-u">${esc(it.u)}${it.kind === 'rival' ? ' <span class="fw-rb">RIVAL</span>' : ''}</div><div class="fw-t">${esc(it.txt)}</div><div class="fw-a"><button class="fw-like" tabindex="-1">❤️ <span>${Math.max(0, (it.likes | 0) - 30 - i * 3)}</span></button><span class="fw-tm">hace ${i < 3 ? 'unos segundos' : (i + 1) + ' min'}</span></div>${it.re ? `<div class="fw-re"><b>${esc(it.re.u)}</b> ${esc(it.re.txt)}</div>` : ''}</div></div>`).join('')}</div><div class="fw-typing" id="fwTyping">✍️ alguien está escribiendo<span>.</span><span>.</span><span>.</span></div></div>`;
}

// tabla de posiciones: la usan la sala y el periódico
export function tableHTML(t, cls = 'stt') {
  if (!Array.isArray(t) || !t.length) return '';
  const col = (x) => (/^#[0-9a-f]{6}$/i.test(x) ? x : '#64748b');
  return `<table class="${cls} liga"><tr><th>#</th><th>Equipo</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>DG</th><th>Pts</th><th>Racha</th></tr>${t.map((x) => `<tr class="${x.me ? 'me' : ''} ${x.in ? 'in' : ''} ${/^[abc]$/.test(x.z || '') ? 'z' + x.z : ''}"><td>${x.pos | 0}</td><td><span class="dot" style="background:${col((x.colors || [])[0])}"></span>${esc(x.name)}</td><td>${x.pj | 0}</td><td>${x.g | 0}</td><td>${x.e | 0}</td><td>${x.p | 0}</td><td>${x.dg > 0 ? '+' : ''}${x.dg | 0}</td><td><b>${x.pts | 0}</b></td><td><span class="forma">${(Array.isArray(x.form) ? x.form : []).slice(-5).map((f) => `<i class="${f === 'g' ? 'g' : f === 'e' ? 'e' : 'p'}"></i>`).join('')}</span></td></tr>`).join('')}</table>`;
}
// en el periódico, de una tabla larga solo van los puestos de alrededor
const cerca = (t) => { if (t.length <= 7) return t; const k = Math.max(0, Math.min(t.findIndex((x) => x.me) - 3, t.length - 6)); return t.slice(k, k + 6); };
export function newsHTML(n, opts = {}) {
  const d = new Date();
  const fecha = d.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const ed = n.edition === 'especial' ? '<span class="ed">EDICIÓN ESPECIAL</span>' : n.edition === 'ultima' ? '<span class="ed">ÚLTIMA HORA</span>' : '';
  const goles = (n.scorers || []).length ? (n.scorers || []).map(esc).join(', ') : 'nadie… 🥲';
  const tabla = n.table && n.table.results && n.table.results.length
    ? `<div class="box"><b>${esc(n.table.stage)} · intento ${n.table.attempt}</b><table class="mini">${n.table.results.slice(-4).map((r) => `<tr><td>${esc(r.round)}</td><td>${esc(r.rivalName)}</td><td style="white-space:nowrap"><b>${r.gf}-${r.ga}${r.pens ? ` (p ${r.pens[0]}-${r.pens[1]})` : ''}</b></td></tr>`).join('')}</table>${n.table.table ? (n.table.real && n.table.results[n.table.results.length - 1].ko ? '' : tableHTML(cerca(n.table.table), 'mini')) : n.table.group ? `<div style="margin-top:4px">Puntos: <b>${n.table.pts}</b> · necesitan ${n.table.need}</div>` : ''}</div>`
    : '';
  const next = n.next ? `<div class="next"><b>PRÓXIMO RIVAL · ${esc(n.next.stage)} · ${esc(n.next.round)}</b><div class="rv"><span style="display:inline-block;width:14px;height:14px;background:${esc(n.next.colors?.[0] || '#fff')};border:2px solid #fff;margin-right:6px"></span>${esc(n.next.name)}</div><div>"${esc(n.next.nick)}" · ojo con <b>${esc(n.next.star)}</b> · <span class="stars">${'★'.repeat(n.next.stars)}${'☆'.repeat(5 - n.next.stars)}</span></div></div>` : '';
  return `<div class="paper" id="paper">
    <div class="mast"><div class="nm">${esc(n.paper)}</div><div class="meta"><span>${esc(fecha)}</span><span>Nº ${n.no}</span><span>Precio: 1 chulpi</span></div></div>
    ${ed}
    <div class="hl">${esc(n.headline)}</div>
    <div class="sub">${esc(n.sub)}</div>
    <div class="cols">
      <div>
        <div class="big">${esc(n.home)} ${esc(n.score)} ${esc(n.away)}</div>
        <div class="box"><b>Goles</b><br>${goles}</div>
        ${n.mvp ? `<div class="box"><b>Figura del partido</b><br>⭐ ${esc(n.mvp)}</div>` : ''}
        <div class="box"><b>Curiosidades</b><br>${esc(n.curio)}</div>
        ${n.polemica ? `<div class="box rev"><b>🙈 POLÉMICA ARBITRAL</b><br>${esc(n.polemica)}</div>` : ''}
        ${(n.extra || []).map((t) => `<div class="box">${esc(t)}</div>`).join('')}
      </div>
      <div>
        ${next}
        ${tabla}
        ${n.meters ? `<div class="box"><b>Termómetro del club</b><br>📣 Popularidad ${n.meters.fame} · 💪 Moral ${n.meters.moral} · 🏢 Directiva ${n.meters.board}${n.streak >= 2 ? `<br>🔥 Racha: ${n.streak} victorias seguidas` : ''}</div>` : ''}
        ${n.money ? `<div class="box"><b>Taquilla</b><br>+${n.money} 🪙${n.revenge ? ' <i>(premio por la revancha)</i>' : ''}</div>` : ''}
        ${n.nextRivalry ? `<div class="box rev"><b>🔥 SE VIENE LA REVANCHA</b><br>Este rival les ganó y les debe ${n.nextRivalry}. ¡A cobrarse!</div>` : ''}
        ${n.season && n.season.awards && n.season.awards.length ? `<div class="box"><b>🏅 Premios · ${esc(n.season.title)}</b>${n.season.awards.map((a) => `<div>${esc(a.label)}: <b>${esc(a.name)}</b> (${a.val})</div>`).join('')}</div>` : ''}
      </div>
    </div>
    <div class="foot">${opts.button || ''}</div>
  </div>`;
}
