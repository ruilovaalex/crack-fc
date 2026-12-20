// Periódico parodia que cae girando al terminar cada partido.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function newsHTML(n, opts = {}) {
  const d = new Date();
  const fecha = d.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const ed = n.edition === 'especial' ? '<span class="ed">EDICIÓN ESPECIAL</span>' : n.edition === 'ultima' ? '<span class="ed">ÚLTIMA HORA</span>' : '';
  const goles = (n.scorers || []).length ? (n.scorers || []).map(esc).join(', ') : 'nadie… 🥲';
  const tabla = n.table && n.table.results && n.table.results.length
    ? `<div class="box"><b>${esc(n.table.stage)} · intento ${n.table.attempt}</b><table class="mini">${n.table.results.map((r) => `<tr><td>${esc(r.round)}</td><td>${esc(r.rivalName)}</td><td><b>${r.gf}-${r.ga}${r.pens ? ` (p ${r.pens[0]}-${r.pens[1]})` : ''}</b></td></tr>`).join('')}</table>${n.table.group ? `<div style="margin-top:4px">Puntos: <b>${n.table.pts}</b> · necesitan ${n.table.need}</div>` : ''}</div>`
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
