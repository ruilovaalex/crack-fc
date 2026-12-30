// PERSONALIZAR TU ESTADIO: el estadio de verdad de fondo (se gira con el dedo o el ratón) y los cambios se ven al momento.
import { OPC, ICONOS, PALOS, TONOS, TONO_LBL, TXT, SEDE_DEF, sanitizeSede, faltan, soloPermitido, tieneSede, itemDe, climaDe, nocheDe, sirve, aforo, ESTILOS } from '../career/sede.js';
import { precio } from '../career/medidores.js';
const TABS = [['cancha', 'Cancha'], ['vallas', 'Vallas'], ['arcos', 'Arcos'], ['tribuna', 'Tribunas'], ['techo', 'Techo y luz'], ['hinchada', 'Hinchada'], ['extras', 'Extras'], ['ambiente', 'Ambiente']];
// al cambiar algo, la cámara va a verlo
const FOCO = { techo: 'techo', techoE: 'techo', techoC: 'techo', gradas: 'gradas', tam: 'gradas', muro: 'gradas', torre: 'torre', luz: 'torre', pant: 'pant', estat: 'estat', centro: 'centro', lin: 'centro', salida: 'salida', corte: 'cancha', tono: 'cancha', ent: 'ambiente', hora: 'ambiente', clima: 'ambiente' };
// H: lo que presta el juego (pantalla, avisos, dibujo). c = carrera; al salir llama a H.listo(cambios o null)
export function editorEstadio(H, c, bases, tipoDe, nombres) {
  const { $, ui, esc, chips, bindChips, setVenue, setVenueView, vista } = H, club = c.club, copia = (o) => JSON.parse(JSON.stringify(o));
  let K = { ...copia(SEDE_DEF), ...copia(H.borrador || c.sede || {}) }, tab = 'cancha', foco = 'cancha', tm = 0, normal = false; const inicio = JSON.stringify(sanitizeSede(c.sede)), pila = [];
  const cur = () => sanitizeSede(K), tipo = () => tipoDe(cur()), cambio = () => JSON.stringify(cur()) !== inicio;
  const pinta = () => { const s = cur(), t = tipo(), w = climaDe(s, 'clear'); setVenue({ type: t, home: club, away: { name: 'Visita', short: 'VIS', colors: ['#e8edf4', '#2b3a52'] }, seed: 20261, weather: w, night: nocheDe(s, t, false), look: s, lleno: H.lleno }); if (!normal) setVenueView(foco, marco()); if (H.salida && salir) { salir = 0; H.salida(s ? s.salida : 'no', [(s && s.p1) || c1, (s && s.p2) || c2]); } };
  let salir = 0;
  const luego = () => { clearTimeout(tm); tm = setTimeout(() => { if (H.pantalla() === 'estadio') pinta(); }, 350); pie(); };
  const guarda = () => { const s = JSON.stringify(K); if (pila[pila.length - 1] !== s) { pila.push(s); if (pila.length > 40) pila.shift(); } };
  const pon = (k, v) => { guarda(); K[k] = v; if (FOCO[k]) foco = FOCO[k]; if (k === 'salida') salir = 1; luego(); };
  const lista = (k, L = OPC[k].filter((x) => sirve(k, x[0], tipo()))) => chips(k, L.map(([v, l]) => { const x = itemDe(k, v); return [v, esc(l) + (x && !tieneSede(c, x.id) ? ` <small>🔒${precio(c, x.cost)}</small>` : '')]; }), L.some((x) => x[0] === K[k]) ? K[k] : L[0][0]);
  const sec = (t, h, nota) => `<h3>${t}</h3>${h}${nota ? `<div class="muted">${nota}</div>` : ''}`;
  const color = (k, n, def) => `<span class="ecolr"><label class="ecol">${n} <input type="color" data-c="${k}" value="${esc(K[k] || def)}"></label>${K[k] ? `<button class="alt equis" data-x="${k}" title="Volver al de siempre" aria-label="Volver al color de siempre">✕</button>` : ''}</span>`;
  const texto = (k, i, ph, max) => `<input data-t="${k}" data-i="${i}" maxlength="${max}" placeholder="${esc(ph)}" value="${esc(i < 0 ? K[k] : K[k][i] || '')}">`;
  const c1 = club.colors[0], c2 = club.colors[1];
  const CUERPO = {
    cancha: () => { const t = tipo(), g = { tierra: 'tierra', playa: 'arena', calle: 'cemento' }[t] || 'pasto', L = TONO_LBL[g] || OPC.tono.map((x) => x[1]);
      return sec('Estilos listos', `<div class="chips">${ESTILOS.map(([k, n]) => `<button class="chip" data-est="${k}">${n}</button>`).join('')}<button class="chip" data-est="azar">🎲 Sorpréndeme</button></div>`, 'Cambian varias cosas a la vez. Con Deshacer vuelves atrás.') + sec('Nombre del estadio', texto('nom', -1, 'Ej: El Templo de ' + club.name, TXT.nom)) + sec('Tipo de cancha', chips('base', [['auto', 'El que tienen'], ...bases.map((b) => [b, esc(nombres[b] || b)])], K.base), 'Las canchas más grandes se abren al subir de categoría o al ampliar el estadio.')
        + sec(g === 'pasto' ? 'Color del pasto' : 'Color del piso', chips('tono', L.map((n, i) => [i, (TONOS[g][i] ? `<span class="esw" style="background:${TONOS[g][i][0]}"></span> ` : '') + n]), K.tono)) + sec('Dibujo del corte', lista('corte')) + sec('Círculo central', lista('centro')) + sec('Líneas', color('lin', 'Color', '#ffffff')); },
    vallas: () => sec('Tus frases', [0, 1, 2, 3].map((i) => `<div class="erow"><select data-ic="${i}" aria-label="Dibujo de la frase ${i + 1}">${ICONOS.map((x, j) => `<option value="${j}"${(K.vi[i] | 0) === j ? ' selected' : ''}>${x}</option>`).join('')}</select>${texto('vt', i, ['Tu barrio', 'Tu negocio', 'Tu grito de guerra', 'Lo que quieras'][i], TXT.vt)}</div>`).join(''), 'Salen en las vallas de alrededor de la cancha.')
      + sec('Estilo', lista('vest')) + sec('Colores', color('vc', 'Fondo', c1) + color('marco', 'Marco', c2)),
    arcos: () => sec('Postes', chips('palo', OPC.palo.map(([v, n]) => [v, `<span class="esw" style="background:${PALOS[v]}"></span> ${n}`]), K.palo)) + sec('Red', lista('redD') + color('red', 'Color', '#ffffff')),
    tribuna: () => sec('Asientos', color('as1', 'Tribunas largas', c1) + color('as2', 'Detrás de los arcos', c2)) + (['grande', 'mundial'].includes(tipo()) ? '<div class="muted">Este estadio ya tiene tribunas completas en los cuatro lados.</div>' : sec('Cuántas tribunas', lista('gradas')) + sec('Tamaño', lista('tam'), tipo() === 'tierra' && K.gradas === 'auto' ? 'La cancha de tierra viene sin tribuna: elige cuántas quieres arriba.' : '')) + sec('Paredes', color('muro', 'Color', '#8d929a')) + `<div class="muted">Caben unos <b>${aforo(cur(), tipo()).toLocaleString('es')}</b> hinchas. Un estadio más completo deja más taquilla.</div>`,
    techo: () => sec('Techo', lista('techo'), K.techo === 'si' || K.techo === 'todo' ? 'El techo del lado de la cámara se quita mientras juegas, para que no tape la cancha.' : '') + sec('Forma', lista('techoE') + color('techoC', 'Color', '#dfe3e8'), K.techo === 'no' ? 'Ahora no hay techo: elige uno arriba para ver la forma.' : '') + sec('Luces', lista('luz'), 'Se notan más de noche.') + sec('Postes y torres', lista('torre')),
    extras: () => sec('Pantalla gigante', lista('pant'), 'Muestra el marcador del partido en vivo.') + sec('Estatuas', lista('estat'), 'Van en las dos esquinas del fondo.') + sec('Salida de los equipos', lista('salida'), 'Se ve al empezar tus partidos en casa. Toca una para verla.'),
    hinchada: () => sec('Camisetas de la gente', color('p1', 'Color 1', c1) + color('p2', 'Color 2', c2) + lista('pat')) + sec('Tifo gigante', lista('tifo') + (K.tifo === 'texto' ? texto('tifoT', -1, 'Frase del tifo', TXT.tifoT) : ''), tipo() === 'tierra' && K.gradas === 'auto' ? 'Con el tifo se arma también una tribuna para colgarlo.' : 'La tela enorme que cubre la tribuna.') + sec('Pancartas', [0, 1, 2].map((i) => texto('tr', i, ['Aguante ' + club.name, 'La banda del sur', 'Hasta el final'][i], TXT.tr)).join('')) + sec('Banderas', lista('band')),
    ambiente: () => sec('Hora de tus partidos en casa', lista('hora')) + sec('Clima', lista('clima')) + sec('Alrededores', lista('ent')),
  };
  H.screen('estadio', `<div class="editor est"><div class="panel"><div class="esth"><h2>Tu estadio</h2><button class="alt" id="esVer">Ver como en el partido</button></div>
    <div class="etabs">${TABS.map(([k, n]) => `<button data-tab="${k}">${n}</button>`).join('')}</div><div id="esBody" class="ebody"></div><div id="esPie" class="espie"></div>
    <div class="row"><button id="esOk" style="flex:1">GUARDAR</button><button class="alt" id="esUndo">Deshacer</button><button class="alt" id="esCero">Como al inicio</button><button class="alt" id="esBack">Volver</button></div></div></div><div class="ehint">Arrastra para girar${H.tactil ? ' · dos dedos para acercar' : ' · Rueda para acercar'}</div>`);
  const pie = () => { const e = $('esPie'); if (!e) return; const F = faltan(c, cur());
    e.innerHTML = `<span>Tienen 🪙 <b>${c.money | 0}</b></span>${F.map((x) => `<button class="upb" data-buy="${x.id}" ${c.money < precio(c, x.cost) ? 'disabled' : ''}>${H.solo() ? 'Comprar' : 'Proponer'} ${x.name} 🪙 ${precio(c, x.cost)}</button>`).join('')}${F.length ? '<div class="muted">Puedes probarlo gratis aquí; para guardarlo hay que comprarlo.</div>' : ''}`;
    e.querySelectorAll('[data-buy]').forEach((b) => { b.onclick = () => { b.disabled = true; if (H.solo()) { H.compra(b.dataset.buy); abre(tab, true); } else { H.propone(b.dataset.buy, sanitizeSede(K)); } }; });
    $('esUndo').disabled = !pila.length; $('esOk').disabled = !cambio(); };
  const mira = () => { document.body.classList.toggle('verpart', normal); $('esVer').textContent = normal ? 'Volver a editar' : 'Ver como en el partido'; setVenueView(normal ? 'normal' : foco, marco()); };
  const marco = () => { const p = ui.querySelector('.est .panel').getBoundingClientRect(), ancho = p.width < innerWidth * 0.8; return normal ? [0, 0] : ancho ? [innerWidth - p.left, 0] : [0, innerHeight - p.top]; };
  const abre = (k, quieto) => {
    tab = k; if (!quieto) foco = k; ui.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === k)); const B = $('esBody'), y = B.scrollTop; B.innerHTML = CUERPO[k](); B.scrollTop = quieto ? y : 0; if (!quieto) mira();
    bindChips(B, (n, v) => { const o = n === 'base' ? v : (OPC[n].find((x) => String(x[0]) === String(v)) || [])[0]; pon(n, o); if (['base', 'tifo', 'techo', 'gradas', 'tam'].includes(n)) abre(tab, true); });
    B.querySelectorAll('[data-est]').forEach((e) => { e.onclick = () => { guarda(); const x = ESTILOS.find((q) => q[0] === e.dataset.est), D = {}; if (!x) for (const k in OPC) if (k !== 'clima' && k !== 'palo') { const o = OPC[k].filter((q) => sirve(k, q[0], tipo())); D[k] = o[Math.floor(Math.random() * o.length)][0]; } Object.assign(K, x ? x[2] : D); foco = 'ambiente'; salir = 1; abre(tab, true); luego(); }; });
    B.querySelectorAll('[data-c]').forEach((e) => { e.oninput = () => { if (!e._g) { guarda(); e._g = 1; } K[e.dataset.c] = e.value; if (FOCO[e.dataset.c]) foco = FOCO[e.dataset.c]; luego(); }; e.onchange = () => { e._g = 0; abre(tab, true); }; });
    B.querySelectorAll('[data-x]').forEach((e) => { e.onclick = () => { pon(e.dataset.x, null); abre(tab, true); }; });
    B.querySelectorAll('[data-t]').forEach((e) => { e.onfocus = guarda; e.oninput = () => { const q = e.dataset.t, i = +e.dataset.i; if (i < 0) K[q] = e.value; else { const a = [...K[q]]; while (a.length <= i) a.push(''); a[i] = e.value; K[q] = a; } luego(); }; e.onkeydown = (ev) => ev.stopPropagation(); });
    B.querySelectorAll('[data-ic]').forEach((e) => { e.onchange = () => { const a = [...K.vi]; while (a.length <= +e.dataset.ic) a.push(0); a[+e.dataset.ic] = +e.value; pon('vi', a); }; });
    pie();
  };
  const sal = (r) => { clearTimeout(tm); document.body.classList.remove('verpart'); setVenueView(null); H.listo(r); };
  ui.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { normal = false; abre(b.dataset.tab); }; });
  $('esVer').onclick = () => { normal = !normal; mira(); };
  $('esUndo').onclick = () => { if (!pila.length) return; K = JSON.parse(pila.pop()); abre(tab, true); luego(); };
  $('esCero').onclick = () => { if (!confirm('¿Dejar el estadio como venía? Puedes deshacerlo antes de guardar.')) return; guarda(); K = copia(SEDE_DEF); abre(tab, true); luego(); };
  $('esBack').onclick = () => { if (cambio() && !confirm('¿Salir sin guardar los cambios?')) return; sal(null); };
  $('esOk').onclick = () => { const F = faltan(c, cur()); if (F.length && !confirm('Se guarda todo menos lo que no han comprado: ' + F.map((x) => x.name).join(', ') + '. ¿Seguir?')) return; sal({ sede: soloPermitido(c, K, bases) }); };
  { // girar con un dedo, acercar con dos o con la rueda
    const sc = ui.querySelector('.screen'), P = new Map(), fuera = (e) => !e.target.closest('.panel'); let d0 = 0; const dist = () => { const [a, b] = [...P.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    sc.addEventListener('pointerdown', (e) => { if (!fuera(e)) return; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) d0 = dist(); try { sc.setPointerCapture(e.pointerId); } catch { /* */ } });
    sc.addEventListener('pointermove', (e) => { const q = P.get(e.pointerId); if (!q) return; if (P.size === 1) { vista.yaw -= (e.clientX - q[0]) * 0.006; vista.pitch += (e.clientY - q[1]) * 0.004; } q[0] = e.clientX; q[1] = e.clientY; if (P.size === 2) { const d = dist(); if (d0 > 0) vista.zoom *= d0 / Math.max(20, d); d0 = d; } });
    for (const n of ['pointerup', 'pointercancel']) sc.addEventListener(n, (e) => { P.delete(e.pointerId); });
    sc.addEventListener('wheel', (e) => { if (fuera(e)) { e.preventDefault(); vista.zoom *= e.deltaY > 0 ? 1.1 : 0.9; } }, { passive: false });
  }
  const gira = () => { if (H.pantalla() !== 'estadio') { removeEventListener('resize', gira); return; } mira(); }; addEventListener('resize', gira);
  abre('cancha'); pinta(); return { atras: () => $('esBack').click() };
}
