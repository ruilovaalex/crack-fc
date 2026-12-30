// Vida y publicidad de los estadios: vallas ilustradas por estadio, y detalles que se mueven (ropa tendida, banderas,
// aves, nubes, olas, cometas, humo, noria...). Solo visual: no toca la simulación. Cada función devuelve "updaters" (t, dt).
import * as THREE from '../../vendor/three.module.js';
import { L, WD } from '../sim/const.js';
import { bystander, leafCrown } from './look.js';
import { vallas, frases } from './sede3d.js';
import { ICONOS } from '../career/sede.js';

const mkTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...o });
const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };
const cyl = (rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 6) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); return m; };

/* ======================= PUBLICIDAD ======================= */
// Cada estadio tiene su propio estilo de vallas. Cada panel = un cartel ilustrado (icono + texto + marco).
const STYLES = {
  tierra:    { led: false, bg: ['#f1e6c8', '#f6d9a0', '#d9ecd0', '#f8cfcf'], ink: ['#b71c1c', '#0d47a1', '#1b5e20', '#4a148c'], font: '900 46px "Comic Sans MS", "Marker Felt", cursive', border: '#7b4a22', wood: true },
  barrio:    { led: false, bg: ['#0f172a', '#1e293b', '#14532d', '#7c2d12'], ink: ['#fde047', '#67e8f9', '#fff', '#fdba74'], font: '900 44px Arial Black, Arial', border: '#38bdf8', neon: true },
  calle:     { led: false, bg: ['#111111', '#1c1033', '#0b2530', '#2b0f1c'], ink: ['#ff4081', '#00e5ff', '#ffea00', '#76ff03'], font: '900 46px Impact, Arial Black', border: '#ffffff', graffiti: true },
  provincia: { led: false, bg: ['#c62828', '#f9a825', '#2e7d32', '#1565c0'], ink: ['#fff8e1', '#311b92', '#fff8e1', '#fff8e1'], font: '900 44px Georgia, serif', border: '#fff8e1', feria: true },
  grande:    { led: true,  bg: ['#06122a', '#0a1f3d'], ink: ['#ffd62e', '#ffffff'], font: '900 50px Arial Black', border: '#1c2c4a' },
  altura:    { led: false, bg: ['#7a1f1f', '#244a7a', '#1f5d3a', '#8a5a14'], ink: ['#ffe9a8', '#fff3d6', '#fde8e8', '#fff3d6'], font: '900 46px Impact, Arial Black', border: '#f2c14e', andean: true },
  mundial:   { led: true,  bg: ['#03060f', '#0b0f1e'], ink: ['#ffffff', '#7dd3fc'], font: '900 50px Arial Black', border: '#2a3350' },
  playa:     { led: false, bg: ['#fff7e6', '#e0f7fa', '#fff3e0', '#e8f5e9'], ink: ['#ef6c00', '#0277bd', '#d81b60', '#2e7d32'], font: '900 46px "Trebuchet MS", Arial Black', border: '#4fc3f7', surf: true },
};
const ICON = { 'TIENDA DOÑA ROSA': '🛒', 'SE VENDE CANGUIL': '🍿', 'CEVICHES EL GORDO': '🍤', 'BAILABLE SÁBADO': '💃', 'LAVADORA DE CARROS': '🚗', 'FERRETERÍA EL MARTILLO': '🔨', 'PAPAS CON CUERO': '🥔', 'INTERNET PANA': '📶', 'GIMNASIO TITÁN': '🏋️', 'BOTICA SAN JUAN': '💊', 'GRAFITI CREW': '🎨', 'SALCHIPAPAS 24H': '🌭', 'BARRIO FC': '⚽', 'RECARGAS AQUÍ': '📱', 'SALINAS FEST': '🎉', 'COCO HELADO': '🥥', 'CEVICHERÍA LA OLA': '🦐', 'BRONCEADOR SOL': '☀️', 'MUNDIAL DE CLUBES': '🏆', '★ LEYENDAS ★': '⭐', 'ENCEBOLLADO PRO': '🍲', 'GOLAZO': '🥅', 'CANGUIL TV': '📺', 'COPA BARRIO': '🏆', '★ LIGA CHULPI ★': '⭐', 'CRACK FC': '⚽' };
const EXTRA = { provincia: ['FIESTAS DEL PUEBLO', 'CHICHA Y HORNADO', 'TOROS Y BANDA', 'FERIA DE LA FRUTA', 'COOPERATIVA 8 DE MAYO', 'HOSTERÍA EL MIRADOR'], altura: ['LLAMA TOURS', 'PONCHOS ANDINOS', 'LOCRO CALIENTITO', 'CERRO NEVADO', 'QUINUA PRO', 'CAFÉ DE ALTURA'] };

function drawPanel(c, w, h, st, text, icon, k) {
  const bg = st.bg[k % st.bg.length], ink = st.ink[k % st.ink.length];
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  if (st.wood) { // tabla pintada a mano
    c.globalAlpha = 0.12; for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#000' : '#fff'; c.fillRect(0, i * h / 9, w, 2); } c.globalAlpha = 1;
    c.strokeStyle = st.border; c.lineWidth = 7; c.setLineDash([22, 9]); c.strokeRect(8, 8, w - 16, h - 16); c.setLineDash([]);
  } else if (st.neon) {
    c.strokeStyle = st.border; c.shadowColor = st.border; c.shadowBlur = 14; c.lineWidth = 5; c.strokeRect(10, 10, w - 20, h - 20); c.shadowBlur = 0;
  } else if (st.graffiti) {
    c.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 26; i++) c.fillRect((i * 97) % w, (i * 53) % h, 40, 3); // pared sucia
    c.strokeStyle = ink; c.lineWidth = 3; for (let i = 0; i < 7; i++) { const x = 40 + i * 70 + (k * 13) % 30; c.beginPath(); c.moveTo(x, h - 4); c.lineTo(x, h - 4 - 10 - (i * 7) % 22); c.stroke(); } // chorreados
  } else if (st.feria) {
    c.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(i * w / 14, 0); c.lineTo((i + 0.5) * w / 14, 20); c.lineTo((i + 1) * w / 14, 0); c.fill(); } // banderines
    c.strokeStyle = st.border; c.lineWidth = 4; c.strokeRect(6, 26, w - 12, h - 32);
  } else if (st.andean) {
    c.fillStyle = st.border; for (let i = 0; i < 24; i++) { c.fillRect(i * w / 24, 0, w / 48, 12); c.fillRect(i * w / 24 + w / 48, h - 12, w / 48, 12); } // guarda andina
    c.fillStyle = ink; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(i * w / 12, 14); c.lineTo(i * w / 12 + w / 24, 24); c.lineTo(i * w / 12 + w / 12, 14); c.fill(); }
  } else if (st.surf) {
    c.strokeStyle = st.border; c.lineWidth = 4; for (let r = 0; r < 3; r++) { c.beginPath(); for (let x = 0; x <= w; x += 8) { const y = h - 16 + r * 5 + Math.sin(x / 22 + r) * 5; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  } else { // LED
    c.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1);
    const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, ink); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.globalAlpha = 0.16; c.fillRect(0, 0, w, h); c.globalAlpha = 1;
    c.fillStyle = st.border; c.fillRect(0, 0, w, 5); c.fillRect(0, h - 5, w, 5);
  }
  // icono grande + texto
  c.textBaseline = 'middle';
  c.font = '64px "Segoe UI Emoji", "Apple Color Emoji", serif'; c.textAlign = 'center'; c.fillText(icon || '⚽', 70, h / 2 + 4);
  c.font = st.font; c.textAlign = 'left';
  let size = 46; const maxW = w - 150; while (c.measureText(text).width > maxW && size > 18) { size -= 2; c.font = st.font.replace(/\d+px/, size + 'px'); }
  if (st.graffiti) { c.strokeStyle = '#000'; c.lineWidth = 8; c.strokeText(text, 130, h / 2 + 2); }
  if (st.neon) { c.shadowColor = ink; c.shadowBlur = 16; }
  c.fillStyle = ink; c.fillText(text, 130, h / 2 + 2); c.shadowBlur = 0;
}
// Devuelve updaters. LED: cada panel rota entre 4 anuncios. El resto: carteles distintos, siempre iguales.
export function makeBoards(g, type, ads, frameCol, detail, K = null) { // K: estilo, colores y frases elegidos por el club
  const st = K ? vallas(STYLES[K.vest === 'auto' ? type : K.vest] || STYLES.grande, K) : STYLES[type] || STYLES.grande;
  const F = K ? frases([...ads, ...(EXTRA[type] || [])], K, ICONOS) : null, list = F ? F.list : [...ads, ...(EXTRA[type] || [])], ico = (t) => (F && F.ic[t]) || ICON[t] || '⭐'; if (K && K.marco) frameCol = K.marco; else if (K && K.vest !== 'auto') frameCol = null;
  const PW = 3.9, PHH = 1.2, N = Math.floor((2 * L + 6) / (PW + 0.1)), ups = [];
  const PX = detail ? 512 : 256, PY = detail ? 124 : 62;
  const frameM = std(frameCol || st.border);
  const tex = (k) => mkTex(PX, PY, (c, w, h) => { c.scale(w / 512, h / 124); drawPanel(c, 512, 124, st, list[k % list.length], ico(list[k % list.length]), k); });
  const leds = [];
  const sets = [-1, 1];
  const cache = [];
  const ledMats = [];
  if (st.led && detail) for (let a = 0; a < 4; a++) { // 4 atlas compartidos (cada uno con otro orden de anuncios) y fases distintas
    const atlas = mkTex(PX, PY * 4, (c, w, h) => { for (let f = 0; f < 4; f++) { c.save(); c.translate(0, f * h / 4); c.scale(w / 512, h / 4 / 124); const kk = (a * 2 + f) % list.length; drawPanel(c, 512, 124, st, list[kk], ico(list[kk]), a + f); c.restore(); } });
    atlas.wrapT = THREE.RepeatWrapping; atlas.repeat.set(1, 0.25); atlas.offset.y = 0.75;
    ledMats.push(new THREE.MeshStandardMaterial({ map: atlas, emissiveMap: atlas, emissive: '#ffffff', emissiveIntensity: 0.85, roughness: 0.4 }));
    leds.push({ atlas, phase: a * 1.0 + 0.4 * a, step: -1 });
  }
  for (const side of sets) {
    const grp = new THREE.Group(); grp.position.set(0, 0, side * (WD + 0.7)); if (side > 0) grp.rotation.y = Math.PI; g.add(grp);
    for (let i = 0; i < N; i++) {
      const x = -((N - 1) * (PW + 0.1)) / 2 + i * (PW + 0.1), k = i * 2 + (side > 0 ? 3 : 0);
      let map, mat;
      if (st.led && detail) { mat = ledMats[(i + (side > 0 ? 2 : 0)) % 4];
      } else {
        const kk = k % list.length; if (!cache[kk]) { const m0 = tex(kk); cache[kk] = new THREE.MeshStandardMaterial({ map: m0, emissiveMap: m0, emissive: '#ffffff', emissiveIntensity: st.neon || st.graffiti ? 0.7 : 0.38, roughness: 0.6 }); }
        mat = cache[kk];
      }
      // marco y anuncio por separado: así 'fuse' junta todos los iguales y no se dibuja cara por cara
      for (const [mm, a, b] of [[frameM, 0, 24], [mat, 24, 36]]) { const bg = new THREE.BoxGeometry(PW, PHH, 0.22); bg.setIndex(Array.from(bg.index.array).slice(a, b)); bg.clearGroups(); const m = new THREE.Mesh(bg, mm); m.position.set(x, PHH / 2 + 0.03, 0); grp.add(m); }
      // patitas
      for (const dx of [-PW / 2 + 0.2, PW / 2 - 0.2]) grp.add(box(0.08, 0.1, 0.35, frameM, x + dx, 0.05, 0.1));
    }
  }
  // costados (detrás de los arcos): marco liso con franja
  for (const s of [-1, 1]) for (const zs of [-1, 1]) { const m = box(0.3, 0.9, WD - 3.4, frameM, s * (L + 0.6), 0.45, zs * (3.4 + (WD - 3.4) / 2)); g.add(m); }
  if (leds.length) ups.push((t) => { for (const l of leds) { const s = Math.floor((t * 0.28 + l.phase) % 4); if (s !== l.step) { l.step = s; l.atlas.offset.y = 0.75 - s * 0.25; } } });
  return ups;
}

/* ======================= PIEZAS VIVAS ======================= */
let softTex = null;
const soft = () => softTex || (softTex = mkTex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); }));
// humo que sube de una parrilla / chimenea / volcán
function smoke(g, x, y, z, n, col = '#d0d0d0', size = 1.2, rise = 3.2, spread = 0.5) {
  const ps = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: col, transparent: true, depthWrite: false, opacity: 0.5, fog: true })); s.position.set(x, y, z); g.add(s); ps.push(s); }
  return (t) => { ps.forEach((s, i) => { const k = ((t * 0.35 + i / n) % 1); s.position.set(x + Math.sin(t * 0.6 + i) * spread * k * 3 + k * 1.2, y + k * rise, z); const sc = size * (0.5 + k * 1.8); s.scale.set(sc, sc, 1); s.material.opacity = 0.5 * Math.sin(k * Math.PI); }); };
}
function bunting(g, x0, z0, x1, z1, y, cols, sag = 0.7, n = 16) { // banderines de fiesta que se mueven con el viento
  const grp = new THREE.Group(); g.add(grp); const tris = [];
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.28, 0, 0, 0.28, 0, 0, 0, -0.55, 0], 3)); geo.computeVertexNormals();
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u, yy = y - Math.sin(u * Math.PI) * sag;
    const p = new THREE.Group(); p.position.set(x, yy, z); p.rotation.y = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2 * 0; const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide })); p.add(m); grp.add(p); tris.push(p);
  }
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, Math.hypot(x1 - x0, z1 - z0), 3), basic('#222')); line.position.set((x0 + x1) / 2, y - sag * 0.5, (z0 + z1) / 2); line.rotation.z = Math.PI / 2; line.rotation.y = -Math.atan2(z1 - z0, x1 - x0); g.add(line);
  return (t) => tris.forEach((p, i) => { p.rotation.x = Math.sin(t * 2.2 + i * 0.7) * 0.35; p.rotation.z = Math.sin(t * 1.7 + i) * 0.15; });
}
function flagPole(g, x, z, h, c1, c2, w = 2.4, ht = 1.4) { // bandera que ondea (vértices animados)
  g.add(cyl(0.06, 0.08, h, std('#cfcfcf'), x, h / 2, z, 5));
  const geo = new THREE.PlaneGeometry(w, ht, 10, 2); const tex = mkTex(64, 32, (c, ww, hh) => { c.fillStyle = c1; c.fillRect(0, 0, ww, hh); c.fillStyle = c2; c.fillRect(0, hh * 0.38, ww, hh * 0.24); });
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); m.position.set(x + w / 2, h - ht / 2 - 0.1, z); g.add(m);
  const p = geo.attributes.position, base = Float32Array.from(p.array);
  return (t) => { for (let i = 0; i < p.count; i++) { const bx = base[i * 3] + w / 2; p.setZ(i, Math.sin(bx * 2.6 - t * 5 + x) * 0.16 * (bx / w)); } p.needsUpdate = true; };
}
function birds(g, n, cx, cy, cz, r, col, size, speed, fly = 1) { // gaviotas / palomas / cóndores
  const bs = [];
  for (let i = 0; i < n; i++) {
    const b = new THREE.Group(); const body = box(0.5 * size, 0.18 * size, 0.2 * size, basic(col)); b.add(body);
    const wl = new THREE.Group(), wr = new THREE.Group(); const wm = basic(col, { side: THREE.DoubleSide });
    const w1 = new THREE.Mesh(new THREE.PlaneGeometry(0.9 * size, 0.28 * size), wm); w1.rotation.x = -Math.PI / 2; w1.position.z = 0.45 * size; wl.add(w1);
    const w2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9 * size, 0.28 * size), wm); w2.rotation.x = -Math.PI / 2; w2.position.z = -0.45 * size; wr.add(w2);
    b.add(wl, wr); g.add(b); bs.push({ b, wl, wr, ph: i * 1.7, rr: r * (0.6 + (i % 4) * 0.18), yy: cy + (i % 3) * 1.6 });
  }
  return (t) => bs.forEach((o, i) => { const a = t * speed * fly + o.ph; o.b.position.set(cx + Math.cos(a) * o.rr, o.yy + Math.sin(t * 0.8 + i) * 0.6, cz + Math.sin(a) * o.rr * 0.55); o.b.rotation.y = -a - Math.PI / 2; const f = Math.sin(t * (speed > 0.3 ? 9 : 2.6) + i) * 0.55; o.wl.rotation.x = f; o.wr.rotation.x = -f; });
}
function clouds(g, n, y0, spread, speed, col = '#ffffff', op = 0.85, sz = 1) {
  const cs = []; for (let i = 0; i < n; i++) { const c = new THREE.Group(); for (let j = 0; j < 4; j++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(5 * sz * (0.7 + (j % 2) * 0.35), 0), std(col, { transparent: true, opacity: op, fog: false, flatShading: true })); m.position.set(j * 5 * sz - 7 * sz, (j % 2) * 1.2 * sz, (j % 3) * 2 * sz); m.scale.y = 0.55; c.add(m); }
    c.position.set(-spread + (i * 2 * spread) / n, y0 + (i % 3) * 7, -70 - (i % 4) * 30 - 40); g.add(c); cs.push(c); }
  return (t) => cs.forEach((c, i) => { const w = 2 * spread; c.position.x = ((((-spread + (i * w) / n + t * speed * (1 + (i % 3) * 0.3)) + spread) % w) + w) % w - spread; });
}
function person(g, x, z, shirt, ry = 0, scale = 1, skin = '#c68642') {
  const p = new THREE.Group(); p.position.set(x, 0, z); p.rotation.y = ry; p.scale.setScalar(scale);
  p.add(bystander(shirt, '#2b3340', skin)); g.add(p); return p;
}
function dogLying(g, x, z, col, ry) { // perro dormido con cola que se mueve
  const d = new THREE.Group(); d.position.set(x, 0, z); d.rotation.y = ry; const fur = std(col);
  d.add(box(0.8, 0.28, 0.32, fur, 0, 0.17, 0)); d.add(box(0.3, 0.26, 0.28, fur, 0.5, 0.2, 0)); d.add(box(0.12, 0.1, 0.1, std('#222'), 0.68, 0.18, 0));
  const tail = box(0.34, 0.07, 0.07, fur, -0.55, 0.25, 0); tail.geometry.translate(0.17, 0, 0); d.add(tail); g.add(d);
  return (t) => { tail.rotation.y = Math.sin(t * 6 + x) * 0.5; d.scale.y = 1 + Math.sin(t * 1.4 + x) * 0.04; };
}
function clothesLine(g, x0, x1, y, z, cols) { // ropa tendida que se mueve con el viento
  { const ln = cyl(0.025, 0.025, Math.abs(x1 - x0), std('#333'), (x0 + x1) / 2, y, z, 4); ln.rotation.z = Math.PI / 2; g.add(ln); }
  for (const x of [x0, x1]) g.add(cyl(0.06, 0.08, y + 0.6, std('#6d5a45'), x, (y + 0.6) / 2, z, 5));
  const items = []; const n = Math.floor(Math.abs(x1 - x0) / 1.3);
  for (let i = 0; i < n; i++) { const geo = new THREE.BoxGeometry(i % 3 === 0 ? 0.55 : 0.8, i % 3 === 0 ? 0.9 : 1.0, 0.04); geo.translate(0, -0.5, 0); const m = new THREE.Mesh(geo, std(cols[i % cols.length], { side: THREE.DoubleSide })); m.position.set(Math.min(x0, x1) + 0.7 + i * 1.3, y, z); g.add(m); items.push(m); }
  return (t) => items.forEach((m, i) => { m.rotation.z = Math.sin(t * 1.6 + i * 0.9) * 0.18; m.rotation.x = Math.sin(t * 1.1 + i) * 0.1; });
}
function kites(g, n, cx, cz, h) { // cometas con cola en el cielo
  const ks = []; const cols = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ec4899'];
  for (let i = 0; i < n; i++) {
    const k = new THREE.Group(); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), basic(cols[i % cols.length], { side: THREE.DoubleSide })); m.rotation.z = Math.PI / 4; k.add(m);
    for (let j = 0; j < 6; j++) { const tb = box(0.18, 0.3, 0.02, basic(cols[(i + j + 1) % cols.length]), Math.sin(j) * 0.2, -1.2 - j * 0.45, 0); k.add(tb); }
    g.add(k); ks.push(k);
  }
  return (t) => ks.forEach((k, i) => { const a = t * 0.25 + i * 2.2; k.position.set(cx + Math.cos(a) * (20 + i * 6), h + Math.sin(t * 0.7 + i) * 2.4 + i * 1.2, cz + Math.sin(a * 0.8) * 8 - i * 4); k.rotation.z = Math.sin(t * 1.5 + i) * 0.22; k.rotation.y = Math.sin(t * 0.5 + i) * 0.4; });
}
function balloons(g, pts, cols) { // globos atados que flotan
  const bs = pts.map(([x, z, y0], i) => { const grp = new THREE.Group(); grp.position.set(x, y0, z); const s = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), std(cols[i % cols.length], { flatShading: false, roughness: 0.3 })); s.position.y = 1.5; grp.add(s); grp.add(cyl(0.01, 0.01, 1.5, basic('#ddd'), 0, 0.75, 0, 3)); g.add(grp); return grp; });
  return (t) => bs.forEach((b, i) => { b.rotation.z = Math.sin(t * 1.4 + i) * 0.14; b.rotation.x = Math.cos(t * 1.1 + i * 1.3) * 0.1; });
}
function kiosk(g, x, z, ry, col, awn, sign, neon) { // tiendita con toldo y letrero
  const k = new THREE.Group(); k.position.set(x, 0, z); k.rotation.y = ry; g.add(k);
  k.add(box(3.2, 2.6, 2.2, std(col), 0, 1.3, 0)); k.add(box(3.6, 0.12, 1.2, std(awn), 0, 2.35, 1.5)); // toldo
  for (let i = 0; i < 6; i++) k.add(box(0.6, 0.13, 1.22, std(i % 2 ? '#ffffff' : awn), -1.5 + i * 0.6, 2.36, 1.5));
  k.add(box(2.2, 0.9, 0.08, std('#111827'), 0, 1.2, 1.12)); // ventana
  const tx = mkTex(256, 64, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.font = '900 34px Arial Black'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = neon; c.shadowColor = neon; c.shadowBlur = 12; c.fillText(sign, w / 2, h / 2 + 2); });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshBasicMaterial({ map: tx })); sg.position.set(0, 2.95, 1.13); k.add(sg);
  return k;
}
function grill(g, x, z, ry = 0) { // parrilla con humo
  const gr = new THREE.Group(); gr.position.set(x, 0, z); gr.rotation.y = ry; g.add(gr);
  gr.add(box(1.4, 0.12, 0.7, std('#222'), 0, 0.9, 0)); for (const dx of [-0.6, 0.6]) gr.add(cyl(0.04, 0.04, 0.9, std('#333'), dx, 0.45, 0, 4));
  const coals = box(1.2, 0.05, 0.5, basic('#ff6a1a'), 0, 0.97, 0); gr.add(coals);
  for (let i = 0; i < 5; i++) gr.add(box(0.12, 0.04, 0.04, std('#7a3b1d'), -0.5 + i * 0.25, 1.02, 0));
  return smoke(g, x, 1.1, z, 7, '#c9c9c9', 1.0, 4.2, 0.4);
}
function ferris(g, x, y, z, R, cols) { // noria de feria
  const w = new THREE.Group(); w.position.set(x, y, z); g.add(w); const frame = std('#cfd6e0');
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.18, 6, 24), frame); w.add(ring); const ring2 = new THREE.Mesh(new THREE.TorusGeometry(R * 0.55, 0.12, 6, 20), frame); w.add(ring2);
  const wheel = new THREE.Group(); w.add(wheel);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const sp = box(0.1, R * 2, 0.1, frame, 0, 0, 0); sp.rotation.z = a; wheel.add(sp); }
  const gondolas = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, gd = new THREE.Group(); gd.add(box(1.1, 0.8, 1.1, std(cols[i % cols.length]), 0, -0.6, 0)); gd.add(box(1.3, 0.12, 1.3, std('#fff'), 0, -0.1, 0)); gd.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); wheel.add(gd); gondolas.push([gd, a]); }
  const leg = (dx) => { const l = box(0.4, y * 1.1, 0.4, frame, dx * R * 0.5, -y * 0.5, 0); l.rotation.z = -dx * 0.28; w.add(l); }; leg(-1); leg(1);
  const bulbs = []; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 5, 4), basic('#ffe08a')); b.position.set(Math.cos(a) * R, Math.sin(a) * R, 0.22); wheel.add(b); bulbs.push(b); }
  return (t) => { wheel.rotation.z = t * 0.12; gondolas.forEach(([gd]) => { gd.rotation.z = -wheel.rotation.z; }); bulbs.forEach((b, i) => { b.visible = ((i + Math.floor(t * 4)) % 3) !== 0; }); };
}
function llama(g, x, z, ry, col) {
  const l = new THREE.Group(); l.position.set(x, 0, z); l.rotation.y = ry; const fur = std(col);
  l.add(box(1.3, 0.8, 0.5, fur, 0, 1.2, 0)); for (const [dx, dz] of [[-0.5, -0.15], [-0.5, 0.15], [0.5, -0.15], [0.5, 0.15]]) l.add(box(0.12, 0.8, 0.12, fur, dx, 0.4, dz));
  const neck = box(0.22, 0.9, 0.22, fur, 0.65, 1.8, 0); neck.rotation.z = -0.15; l.add(neck); const head = box(0.4, 0.26, 0.24, fur, 0.85, 2.3, 0); l.add(head);
  l.add(box(0.07, 0.25, 0.07, fur, 0.8, 2.52, 0.08)); l.add(box(0.07, 0.25, 0.07, fur, 0.8, 2.52, -0.08)); g.add(l);
  return (t) => { head.position.y = 2.3 - (Math.sin(t * 0.4 + x) > 0.4 ? 0.9 : 0); head.position.x = 0.85 + (Math.sin(t * 0.4 + x) > 0.4 ? 0.25 : 0); };
}

/* ======================= POR ESTADIO ======================= */
export function addLife(g, type, ctx) {
  const { rng, hc, hc2, crowd } = ctx, ups = [];
  const cols = ['#e57373', '#64b5f6', '#ffd54f', '#81c784', '#ba68c8', '#ffb74d'];
  switch (type) {
    case 'tierra': {
      // ceibo gigante junto a la cancha, con vecinos a la sombra
      const tx = -L - 9, tz = WD + 9;
      g.add(cyl(0.7, 1.1, 6, std('#6b4a2b'), tx, 3, tz, 7));
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; g.add(leafCrown(tx + Math.cos(a) * 2.6, 7.4 + (i % 2) * 0.9, tz + Math.sin(a) * 2.6, 3.6, i % 3 === 0 ? '#c76a92' : '#3b8a3e')); }
      g.add(leafCrown(tx, 8.8, tz, 4.4, '#3b8a3e'));
      for (let i = 0; i < 6; i++) crowd.add([tx + 2 + i * 0.7, 0.45, tz - 2.2 + (i % 2) * 0.6]);
      ups.push(clothesLine(g, -16, -2, 3.4, -(WD + 9), cols));
      ups.push(clothesLine(g, 4, 17, 3.2, WD + 9, [...cols].reverse()));
      ups.push(dogLying(g, -6, WD + 4, '#c9a066', 0.4), dogLying(g, 9, -(WD + 4.2), '#4b3b2a', 2.6));
      // vendedor de canguil con carretilla recorriendo la orilla
      const v = new THREE.Group(); const cart = box(1.6, 0.9, 0.9, std('#f5c518'), 0, 0.9, 0); v.add(cart); for (const dz of [-0.5, 0.5]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 10), std('#222')); w.rotation.x = Math.PI / 2; w.position.set(0.2, 0.35, dz); v.add(w); }
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.6, 8), std('#ef4444')); umb.position.y = 2.6; v.add(umb); v.add(cyl(0.04, 0.04, 1.7, std('#ddd'), 0, 1.7, 0, 4));
      v.add(box(1.2, 0.4, 0.8, std('#fffbe6'), 0, 1.55, 0)); const vendor = person(v, -1.3, 0, '#2563eb', Math.PI / 2, 1);
      g.add(v);
      ups.push((t) => { const k = Math.sin(t * 0.07) , x = -22 + (k * 0.5 + 0.5) * 44; v.position.set(x, 0, -(WD + 6.2)); v.rotation.y = Math.cos(t * 0.07) > 0 ? 0 : Math.PI; vendor.position.y = Math.abs(Math.sin(t * 3)) * 0.05; });
      ups.push(grill(g, 14, -(WD + 7)), birds(g, 5, 0, 14, -30, 22, '#3a3a3a', 0.8, 0.5));
      break;
    }
    case 'barrio': {
      // puente peatonal sobre la calle de atrás + tienditas + cometas y globos
      const bz = -(WD + 25), dk = std('#9aa3ad');
      g.add(box(2 * L + 10, 0.4, 2.4, dk, 0, 7, bz)); for (const sx of [-1, 1]) { g.add(box(2.4, 7, 2.4, std('#7b8794'), sx * (L + 3), 3.5, bz)); for (let i = 0; i < 6; i++) g.add(box(2.4, 0.2, 1.4, dk, sx * (L + 3 + (i + 1) * 1.6), 7 - (i + 1) * 1.15, bz)); }
      for (const dz of [-1.2, 1.2]) g.add(box(2 * L + 10, 1.1, 0.08, std('#3ddc84'), 0, 7.8, bz + dz));
      for (let i = 0; i < 4; i++) person(g, -18 + i * 11, bz + (i % 2 ? 0.4 : -0.4), cols[i], 0, 0.9).position.y = 7.2;
      kiosk(g, -20, WD + 8.5, Math.PI, '#e0f2fe', '#ef4444', 'TIENDA 24H', '#67e8f9'); kiosk(g, 20, WD + 8.5, Math.PI, '#fef3c7', '#2563eb', 'EL PANA', '#fde047');
      kiosk(g, 0, WD + 9.5, Math.PI, '#dcfce7', '#16a34a', 'BOTICA', '#86efac');
      ups.push(kites(g, 4, 0, -WD - 10, 22));
      ups.push(balloons(g, [[-L - 3.6, -WD - 3.6, 0.5], [L + 3.6, WD + 3.6, 0.5], [-L - 3.6, WD + 3.6, 0.5], [L + 3.6, -WD - 3.6, 0.5]], ['#ef4444', '#facc15', '#3b82f6', '#22c55e']));
      ups.push(bunting(g, -L - 3.6, -WD - 3.6, L + 3.6, -WD - 3.6, 9.5, ['#ef4444', '#facc15', '#22c55e', '#3b82f6'], 0.9, 22));
      ups.push(birds(g, 4, 10, 12, -WD - 12, 14, '#555', 0.7, 0.5));
      break;
    }
    case 'calle': {
      // mural gigante, tienditas, globos, parrillas con humo
      const mw = 2 * L + 6, mt = mkTex(1024, 256, (c, w, h) => { c.fillStyle = '#242732'; c.fillRect(0, 0, w, h); const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#ff4081'); gr.addColorStop(0.5, '#7c4dff'); gr.addColorStop(1, '#00e5ff'); c.fillStyle = gr; c.globalAlpha = 0.6; c.fillRect(0, 0, w, h); c.globalAlpha = 1; c.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 0; i < 16; i++) { const bw = 30 + (i * 37) % 40, bh = 60 + (i * 53) % 120; c.fillRect(i * 66, h - bh, bw, bh); } c.font = '900 130px Impact, Arial Black'; c.textAlign = 'center'; c.strokeStyle = '#000'; c.lineWidth = 12; c.strokeText('CRACK FC', w / 2, 150); c.fillStyle = '#ffea00'; c.fillText('CRACK FC', w / 2, 150); c.font = '90px "Segoe UI Emoji", serif'; c.fillText('⚽', 90, 190); c.fillText('🔥', w - 90, 190); });
      const mural = new THREE.Mesh(new THREE.PlaneGeometry(mw, 9), new THREE.MeshBasicMaterial({ map: mt })); mural.position.set(0, 4.7, WD + 17); mural.rotation.y = Math.PI; g.add(mural); g.add(box(mw + 1, 10, 0.6, std('#30333b'), 0, 5, WD + 17.5));
      kiosk(g, -18, WD + 7.5, Math.PI, '#fde68a', '#ec4899', 'RECARGAS', '#f9a8d4'); kiosk(g, 17, WD + 7.5, Math.PI, '#bae6fd', '#f59e0b', 'SALCHIPAPAS', '#fde047');
      ups.push(grill(g, -4, WD + 6.5), grill(g, 6, WD + 6.5, 0.3));
      ups.push(balloons(g, [[-L - 3.6, -WD - 3.6, 0.5], [L + 3.6, -WD - 3.6, 0.5], [-L - 3.6, WD + 3.6, 0.5], [L + 3.6, WD + 3.6, 0.5], [0, -WD - 3.2, 0.5]], ['#ff4081', '#00e5ff', '#ffea00', '#76ff03']));
      ups.push(bunting(g, -L - 3.6, WD + 12, L + 3.6, WD + 12, 7.5, ['#ff4081', '#00e5ff', '#ffea00', '#76ff03'], 0.8, 24));
      ups.push(birds(g, 5, 0, 13, 20, 20, '#777', 0.7, 0.45), kites(g, 2, 0, WD + 5, 20));
      break;
    }
    case 'provincia': {
      // iglesia con campanario, noria de feria, banda de pueblo y banderines
      const cx = -26, cz = -(WD + 34), wall = std('#f1e4c8');
      g.add(box(14, 9, 12, wall, cx, 4.5, cz)); g.add(box(4.4, 17, 4.4, wall, cx - 5, 8.5, cz + 7)); g.add(box(5, 0.5, 5, std('#8d2f2f'), cx - 5, 17.2, cz + 7));
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 4.5, 4), std('#a53a3a')); roof.rotation.y = Math.PI / 4; roof.position.set(cx - 5, 19.8, cz + 7); g.add(roof);
      g.add(box(0.25, 2.2, 0.25, std('#ffd54f'), cx - 5, 22.9, cz + 7)); g.add(box(1.3, 0.25, 0.25, std('#ffd54f'), cx - 5, 23.3, cz + 7));
      g.add(box(2.4, 3.4, 0.1, std('#3b2f2f'), cx + 1, 1.7, cz + 6.05)); const roof2 = new THREE.Mesh(new THREE.BoxGeometry(15, 0.4, 13), std('#a53a3a')); roof2.position.set(cx, 9.3, cz); roof2.rotation.z = 0.0; g.add(roof2);
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.1, 8), std('#d4a017')); bell.position.set(cx - 5, 15.4, cz + 7); g.add(bell);
      ups.push((t) => { bell.rotation.z = Math.sin(t * 2.2) * 0.35; });
      ups.push(ferris(g, 24, 13, -(WD + 38), 9, ['#ef4444', '#facc15', '#3b82f6', '#22c55e']));
      ups.push(bunting(g, -L - 6, -(WD + 4.6), L + 6, -(WD + 4.6), 9, ['#ef4444', '#facc15', '#2563eb', '#22c55e', '#ffffff'], 1.2, 28));
      ups.push(bunting(g, -L - 6, WD + 15, L + 6, WD + 15, 9, ['#ffffff', '#facc15', '#ec4899', '#22c55e'], 1.2, 28));
      // banda de pueblo sobre la pista
      const bandCols = ['#b91c1c', '#b91c1c', '#b91c1c', '#b91c1c', '#b91c1c']; const mus = [];
      for (let i = 0; i < 5; i++) { const p = person(g, -8 + i * 1.5, WD + 5.4, bandCols[i], Math.PI, 1); p.add(cyl(0.12, 0.2, 0.6, std('#e6b422'), 0.35, 1.3, -0.2, 8)); mus.push(p); }
      ups.push((t) => mus.forEach((p, i) => { p.position.y = Math.abs(Math.sin(t * 5 + i * 0.7)) * 0.1; p.rotation.z = Math.sin(t * 2.5 + i) * 0.05; }));
      ups.push(grill(g, 17, WD + 5.2));
      ups.push(birds(g, 6, cx, 20, cz, 10, '#ffffff', 0.6, 0.6));
      break;
    }
    case 'grande': {
      // dirigible + banderas de colores del local + reflectores vivos
      const bl = new THREE.Group(); const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), std('#e5e7eb', { flatShading: false })); hull.scale.set(9, 3, 3); bl.add(hull);
      const strip = new THREE.Mesh(new THREE.SphereGeometry(1.02, 12, 8, 0, Math.PI * 2, 1.15, 0.5), std(hc, { flatShading: false })); strip.scale.set(9, 3, 3); bl.add(strip);
      for (const [dy, dz] of [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) bl.add(box(2, dz ? 0.1 : 2.2, dz ? 2.2 : 0.1, std(hc2), -8, dy, dz));
      bl.add(box(2.6, 0.8, 1.2, std('#374151'), 0, -3.2, 0)); g.add(bl);
      ups.push((t) => { const a = t * 0.07; bl.position.set(Math.cos(a) * 55, 42 + Math.sin(t * 0.3) * 1.5, Math.sin(a) * 40 - 20); bl.rotation.y = -a - Math.PI / 2 + Math.PI; });
      const poles = [[-L - 10, -WD - 12], [L + 10, -WD - 12], [-L - 10, WD + 12], [L + 10, WD + 12]];
      poles.forEach(([x, z], i) => ups.push(flagPole(g, x, z, 14, i % 2 ? hc : hc2 === '#ffffff' ? '#ffffff' : hc2, i % 2 ? hc2 : hc)));
      ups.push(birds(g, 5, 0, 22, 0, 30, '#cfd4dc', 0.8, 0.35));
      break;
    }
    case 'altura': {
      // volcán nevado con humo, nubes, cóndores y llamas
      const vx = -90, vz = -150, vol = new THREE.Mesh(new THREE.ConeGeometry(55, 80, 8), std('#6d6a5e')); vol.position.set(vx, 36, vz); g.add(vol);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(23, 30, 8), std('#f4f7fb')); cap.position.set(vx, 62, vz); g.add(cap);
      ups.push(smoke(g, vx, 78, vz, 10, '#e5e7eb', 12, 26, 1.2));
      ups.push(clouds(g, 6, 38, 220, 1.2, '#ffffff', 0.85, 1.2), clouds(g, 4, 26, 200, 2.2, '#f3f6fb', 0.7, 0.8));
      ups.push(birds(g, 3, 20, 34, -40, 60, '#1b1b1b', 2.6, 0.12, 1));
      ups.push(llama(g, -L - 8, 4, 0.3, '#e8dcc0'), llama(g, -L - 11, -5, 2.4, '#7a5a3a'), llama(g, -L - 7, 11, 0.9, '#f7f1e3'));
      ups.push(bunting(g, -L, WD + 12, L, WD + 12, 6.5, ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ec4899'], 0.9, 22));
      break;
    }
    case 'mundial': {
      // spidercam sobre la cancha, banderas, LED del anillo que late
      const sc = new THREE.Group(); sc.add(box(1.4, 0.6, 1.4, std('#222'), 0, 0, 0)); sc.add(box(0.3, 0.3, 0.5, basic('#ff2d2d'), 0, -0.45, 0)); g.add(sc);
      const cables = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => { const c = cyl(0.02, 0.02, 1, basic('#222'), 0, 0, 0, 3); g.add(c); return [c, sx * (L + 10), sz * (WD + 10)]; });
      ups.push((t) => { sc.position.set(Math.sin(t * 0.13) * 20, 14 + Math.sin(t * 0.3) * 0.8, Math.cos(t * 0.09) * 9); for (const [c, ax, az] of cables) { const dx = ax - sc.position.x, dy = 20 - sc.position.y, dz = az - sc.position.z, len = Math.hypot(dx, dy, dz); c.scale.y = len; c.position.set(sc.position.x + dx / 2, sc.position.y + dy / 2, sc.position.z + dz / 2); c.lookAt(ax, 20, az); c.rotateX(Math.PI / 2); } });
      const FL = [['#ffd62e', '#d52b1e'], ['#009b3a', '#ffdf00'], ['#ffffff', '#1d4ed8'], ['#ffffff', '#ef4444']];
      [[-L - 12, -WD - 2], [L + 12, -WD - 2], [-L - 12, WD + 2], [L + 12, WD + 2]].forEach(([x, z], i) => ups.push(flagPole(g, x, z, 13.5, FL[i][0], FL[i][1])));
      const led = ctx.ledMat; if (led) ups.push((t) => { led.color.set(hc).multiplyScalar(0.7 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2.2))); });
      ups.push(birds(g, 3, 0, 26, 0, 26, '#cfd4dc', 0.7, 0.3));
      break;
    }
    case 'playa': {
      // olas, gaviotas, faro y muelle, sombrillas con reposeras
      const z0 = -(WD + 14);
      const foam = []; for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(420, 1.2 + (i % 2) * 0.6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false })); f.rotation.x = -Math.PI / 2; g.add(f); foam.push(f); }
      ups.push((t) => foam.forEach((f, i) => { const k = ((t * 0.12 + i / 4) % 1); f.position.set(0, -0.005, z0 - k * 9); f.material.opacity = 0.65 * Math.sin(k * Math.PI); f.scale.y = 0.7 + k; }));
      ups.push(birds(g, 7, 0, 10, z0 - 10, 20, '#ffffff', 0.8, 0.5));
      const fx = 36, fz = -(WD + 28); g.add(cyl(1.2, 2, 14, std('#ffffff'), fx, 7, fz, 8)); for (let i = 0; i < 3; i++) g.add(cyl(1.5 - i * 0.1, 1.5 - i * 0.1, 1.5, std('#e53935'), fx, 2.2 + i * 4.4, fz, 8));
      g.add(cyl(1.6, 1.6, 0.4, std('#333'), fx, 14.1, fz, 8)); const lamp = box(1.6, 1.4, 1.6, basic('#fff4b0'), fx, 15.2, fz); g.add(lamp); const roofL = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.3, 8), std('#e53935')); roofL.position.set(fx, 16.6, fz); g.add(roofL);
      const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 22, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#fff7c2', transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); beam.geometry.translate(0, -11, 0); beam.rotation.z = Math.PI / 2; const bm = new THREE.Group(); bm.position.set(fx, 15.2, fz); bm.add(beam); g.add(bm);
      ups.push((t) => { bm.rotation.y = t * 0.9; });
      // muelle de madera
      const pier = new THREE.Group(); pier.position.set(-30, 0.4, -(WD + 20)); for (let i = 0; i < 12; i++) pier.add(box(3, 0.15, 0.7, std(i % 2 ? '#8a5a2b' : '#a06a33'), 0, 0, -i * 0.8)); for (let i = 0; i < 6; i++) for (const dx of [-1.4, 1.4]) pier.add(cyl(0.08, 0.08, 1.4, std('#5b3a1a'), dx, -0.4, -i * 1.7, 5)); g.add(pier);
      // reposeras y toallas bajo las sombrillas
      for (let i = 0; i < 6; i++) { const x = -L + i * 11, z = -(WD + 6); const lg = box(0.8, 0.12, 1.8, std(['#ff5252', '#ffd740', '#40c4ff'][i % 3]), x + 1.4, 0.35, z + 0.3); lg.rotation.x = -0.2; g.add(lg); }
      break;
    }
  }
  return ups;
}
