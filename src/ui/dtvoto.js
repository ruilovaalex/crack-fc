// VOTACIÓN DEL DT: tarjeta con su cara, opciones, votos en vivo y cuenta regresiva (la usan anfitrión e invitados).
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let tick = 0, keyFn = null;
export function closeDV() { clearInterval(tick); if (keyFn) removeEventListener('keydown', keyFn, true); keyFn = null; const e = document.getElementById('dvx'); if (e) e.remove(); }
export function showDV(d, img, onPick) {
  closeDV(); const el = document.createElement('div'); el.id = 'dvx'; el.className = 'dvx' + (d.mini ? ' mini' : ''); const n = Math.max(1, d.n | 0), many = n > 1, ch = (Array.isArray(d.choices) ? d.choices : []).slice(0, 4);
  el.innerHTML = `<div class="dvc"><div class="dvh">${img ? `<img src="${img}" alt="">` : ''}<div><div class="dvt">${esc(d.title)}</div><div class="dvn">${esc(d.dt)}</div></div><div class="dvs" id="dvs"></div></div>
    <div class="dvq">${esc(d.text)}</div><div class="dvo">${ch.map((c, i) => `<button data-i="${i}"><kbd>${i + 1}</kbd><span>${esc(c)}</span><i class="dvv" id="dvv${i}"></i></button>`).join('')}</div><div class="dvr" id="dvr">${many ? '🗳️ Votan todos. Si hay empate, decide el DT.' : 'Tú decides.'}</div></div>`;
  document.body.appendChild(el); let done = false; const bs = [...el.querySelectorAll('.dvo button')];
  const pick = (i) => { if (done || !bs[i]) return; done = true; bs[i].classList.add('mine'); for (const b of bs) b.disabled = true; onPick(i); };
  for (const b of bs) b.onclick = () => pick(+b.dataset.i);
  keyFn = (e) => { const i = '1234'.indexOf(e.key); if (i >= 0 && e.key && bs[i] && !done) { e.preventDefault(); e.stopPropagation(); pick(i); } }; addEventListener('keydown', keyFn, true);
  const t1 = performance.now() + (d.secs || 15) * 1000, s = el.querySelector('#dvs'), up = () => { s.textContent = Math.max(0, Math.ceil((t1 - performance.now()) / 1000)); }; up(); tick = setInterval(up, 250);
}
export function votesDV(n) { (Array.isArray(n) ? n : []).slice(0, 4).forEach((k, i) => { const e = document.getElementById('dvv' + i); if (e) e.textContent = k > 0 ? '●'.repeat(Math.min(5, k | 0)) : ''; }); }
export function resultDV(d) {
  const el = document.getElementById('dvx'); if (!el) return; clearInterval(tick); if (keyFn) removeEventListener('keydown', keyFn, true); keyFn = null; votesDV(d.v);
  [...el.querySelectorAll('.dvo button')].forEach((b, i) => { b.disabled = true; b.classList.toggle('win', i === (d.i | 0)); b.classList.toggle('lose', i !== (d.i | 0)); });
  const r = el.querySelector('#dvr'); if (r) { r.className = 'dvr ok'; r.textContent = (d.how ? d.how + ' ' : '') + (d.txt || ''); } const s = el.querySelector('#dvs'); if (s) s.textContent = '✓';
}
