// LA OBRA DEL ESTADIO: techos de varias formas, estatuas, pantalla con marcador y el dibujo del círculo central.
import * as THREE from '../../vendor/three.module.js';
import { L, WD } from '../sim/const.js';
import { drawBadge } from '../career/crest.js';
import { tinta } from './sede3d.js';

const mkTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
// TECHO: una lámina sobre la tribuna. q = { alongX, sgn, edge, len, d0, fondo, base, suelo }. El de la tribuna sur se marca para no tapar el partido.
export function techar(g, q, forma, color, c2, luz, luces) {
  const { alongX, sgn, edge, len, d0, fondo, base } = q, A = len / 2 + 0.5, F = d0 - 1, D = fondo + 2, nx = forma === 'lona' ? Math.max(8, Math.round(len / 1.5)) : 1, ny = forma === 'curvo' ? 10 : forma === 'lona' ? 6 : 1;
  const alto = (k, a) => base + (forma === 'inclinado' ? 3 * (1 - k) : forma === 'vidrio' ? 1.8 * (1 - k) : forma === 'curvo' ? 2.9 * Math.sin(Math.PI * (0.12 + 0.88 * k)) : forma === 'lona' ? 0.5 + 1.5 * Math.abs(Math.cos(Math.PI * a / 6)) + 0.7 * (1 - k) : 0);
  const W = (a, k) => { const o = F + D * k, y = alto(k, a); return alongX ? [a, y, sgn * (edge + o)] : [sgn * (edge + o), y, a]; };
  const pos = [], uv = [], ix = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = -A + 2 * A * i / nx; pos.push(...W(a, j / ny)); uv.push(a / 6, j / ny); if (i < nx && j < ny) { const p = j * (nx + 1) + i; ix.push(p, p + 1, p + nx + 1, p + 1, p + nx + 2, p + nx + 1); } }
  const sheet = new THREE.BufferGeometry(); sheet.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sheet.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sheet.setIndex(ix); sheet.computeVertexNormals();
  let mat; if (forma === 'lona') { const t = mkTex(64, 8, (c) => { c.fillStyle = color; c.fillRect(0, 0, 32, 8); c.fillStyle = c2; c.fillRect(32, 0, 32, 8); }); t.wrapS = THREE.RepeatWrapping; mat = std('#ffffff', { map: t, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.22 }); }
  else if (forma === 'vidrio') mat = std(color, { transparent: true, opacity: 0.38, roughness: 0.12, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }); else mat = std(color, { side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.16 });
  const out = [new THREE.Mesh(sheet, mat)], metal = std('#6b717b', { metalness: 0.3 }), borde = forma === 'vidrio' ? metal : std(forma === 'lona' ? c2 : color);
  const caja = (m, a, k, wa, h, wo, dy = 0) => { const p = W(a, k), b = new THREE.Mesh(alongX ? new THREE.BoxGeometry(wa, h, wo) : new THREE.BoxGeometry(wo, h, wa), m); b.position.set(p[0], p[1] + dy, p[2]); out.push(b); return b; };
  if (forma !== 'lona') { caja(borde, 0, 0, 2 * A, 0.5, 0.3); caja(borde, 0, 1, 2 * A, 0.35, 0.3); }
  const nc = Math.max(2, Math.round(len / 12)); for (let i = 0; i <= nc; i++) { const a = -len / 2 + 0.6 + (len - 1.2) * i / nc, p = W(a, 1), y1 = p[1], z = q.suelo || 0, c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, y1 - z, 6), metal); c.position.set(p[0], z + (y1 - z) / 2, p[2]); out.push(c); // columnas atrás y vigas que siguen la forma
    let u = W(a, 1); for (let j = ny - 1; j >= 0; j--) { const v = W(a, j / ny), d = Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]), b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, d), metal); b.position.set((u[0] + v[0]) / 2, (u[1] + v[1]) / 2 - 0.16, (u[2] + v[2]) / 2); b.lookAt(v[0], v[1] - 0.16, v[2]); out.push(b); u = v; } }
  if (luces) { const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(luz || '#fff6de').multiplyScalar(1.7) }); for (let a = -len / 2 + 2; a < len / 2 - 1; a += 3.4) caja(lm, a, 0, 1.5, 0.18, 0.3, -0.42); }
  const sur = alongX && sgn > 0; for (const m of out) { if (sur) m.userData.sur = 1; g.add(m); } return out;
}
// ESTATUAS doradas sobre un pedestal con los colores del club
export function estatua(g, tipo, x, z, c1, c2) {
  const G = new THREE.Group(), oro = std('#e8b93c', { metalness: 0.85, roughness: 0.28, emissive: '#7a5200', emissiveIntensity: 0.35 }), pie = std('#d7d9dd'), M = (geo, m, a = 0, b = 0, c = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(a, b, c); G.add(q); return q; };
  M(new THREE.BoxGeometry(1.5, 0.25, 1.5), pie, 0, 0.125); M(new THREE.BoxGeometry(1.15, 0.9, 1.15), std(c1), 0, 0.7); M(new THREE.BoxGeometry(1.17, 0.14, 1.17), std(c2), 0, 0.85); M(new THREE.BoxGeometry(1.35, 0.14, 1.35), pie, 0, 1.2);
  const y = 1.27;
  if (tipo === 'copa') { const P = [[0.42, 0], [0.4, 0.14], [0.13, 0.26], [0.1, 0.62], [0.2, 0.74], [0.46, 1.05], [0.56, 1.5], [0.58, 1.72], [0.5, 1.72], [0.4, 1.2], [0, 0.95]].map((p) => new THREE.Vector2(...p)); M(new THREE.LatheGeometry(P, 18), oro, 0, y); for (const s of [-1, 1]) { const t = M(new THREE.TorusGeometry(0.27, 0.05, 6, 14, Math.PI), oro, s * 0.52, y + 1.34); t.rotation.z = -s * Math.PI / 2; } }
  else if (tipo === 'balon') { M(new THREE.CylinderGeometry(0.2, 0.4, 0.3, 10), oro, 0, y + 0.15); M(new THREE.IcosahedronGeometry(0.72, 1), std('#e8b93c', { metalness: 0.85, roughness: 0.28, flatShading: true, emissive: '#7a5200', emissiveIntensity: 0.35 }), 0, y + 0.95); }
  else if (tipo === 'estrella') { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.38 : 0.92; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const e = new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }); e.translate(0, 0, -0.13); M(e, oro, 0, y + 0.95); }
  else { // goleador rematando, con la pelota en el pie
    const hueso = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = M(new THREE.CylinderGeometry(r1, r0, d.length(), 8), oro); q.position.copy(A).addScaledVector(d, 0.5).add(new THREE.Vector3(0, y, 0)); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
    hueso([-0.12, 0, 0], [-0.05, 0.45, 0.04], 0.08, 0.1); hueso([-0.05, 0.45, 0.04], [0, 0.9, 0], 0.1, 0.14); hueso([0, 0.9, 0], [0.42, 0.66, 0.02], 0.14, 0.1); hueso([0.42, 0.66, 0.02], [0.82, 0.82, 0.02], 0.1, 0.07); hueso([0, 0.88, 0], [-0.1, 1.5, 0], 0.17, 0.23); hueso([-0.1, 1.45, 0.16], [0.18, 1.3, 0.55], 0.075, 0.055); hueso([-0.1, 1.45, -0.16], [-0.5, 1.28, -0.4], 0.075, 0.055); M(new THREE.SphereGeometry(0.17, 12, 10), oro, -0.11, y + 1.74); M(new THREE.SphereGeometry(0.15, 10, 8), oro, 1.02, y + 0.95); }
  G.position.set(x, 0, z); G.scale.setScalar(1.15); g.add(G); return G;
}
// PANTALLA GIGANTE con el marcador de verdad: devuelve cómo actualizarlo
export function pantalla(g, x, z, ry, y, k, home, away) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const c = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const pinta = (a, b) => { const w = 512, h = 256; c.fillStyle = '#05070c'; c.fillRect(0, 0, w, h); c.fillStyle = home.colors[0]; c.fillRect(0, 0, w / 2, 26); c.fillStyle = away.colors[0]; c.fillRect(w / 2, 0, w / 2, 26); c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '900 50px Arial Black, Arial'; c.fillText(home.short || 'LOC', w / 4, 96); c.fillText(away.short || 'VIS', 3 * w / 4, 96);
    c.fillStyle = '#ffd62e'; if (a == null) { c.font = '900 40px Arial Black, Arial'; c.fillText('VS', w / 2, 170); } else { c.font = '900 110px Arial Black, Arial'; c.fillText(a, w / 4, 218); c.fillText(b, 3 * w / 4, 218); c.fillText('-', w / 2, 210); } t.needsUpdate = true; };
  pinta(null); const n = std('#22252b'), m = new THREE.Mesh(new THREE.BoxGeometry(12 * k, 6 * k, 0.4), [n, n, n, n, new THREE.MeshBasicMaterial({ map: t }), n]); m.position.set(x, y, z); m.rotation.y = ry; g.add(m);
  const p = new THREE.Mesh(new THREE.BoxGeometry(1, y - 2 * k, 1), n); p.position.set(x, (y - 2 * k) / 2, z); g.add(p); return pinta;
}
// lo que se pinta en el círculo central (debajo de las líneas). R = radio en puntos del dibujo
export function centro(K, club, c1, c2) {
  return (c, x, y, R) => { c.save(); c.globalAlpha = 0.86;
    if (K.centro === 'escudo') { drawBadge(c, club.badge || { s: 'clasico', f: 'mitad', y: 'iniciales', a: c1, b: c2, c: tinta(c1) }, club.name, x, y, R * 1.62); }
    else { c.beginPath(); c.arc(x, y, R * 0.98, 0, 7); c.fillStyle = c1; c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 0.9; c.fillStyle = Math.abs(parseInt(c1.slice(1), 16) - parseInt(c2.slice(1), 16)) < 0x111111 ? tinta(c1) : c2;
      if (K.centro === 'estrella') { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = R * (i % 2 ? 0.36 : 0.86); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); }
      else { const s = String(club.short || club.name || 'FC').toUpperCase().slice(0, 3); let z = R * 0.95; c.textAlign = 'center'; c.textBaseline = 'middle'; do { c.font = `900 ${z}px "Arial Black", Arial`; z -= 2; } while (c.measureText(s).width > R * 1.7 && z > 10); c.fillText(s, x, y + R * 0.05); } }
    c.restore(); };
}
// deja libre el sitio de una tribuna nueva: esconde lo pequeño que estaba ahí y quita a los hinchas de pie
export function despeja(g, pts, lado, d0, d1, len) {
  const sg = lado === 'n' || lado === 'w' ? -1 : 1, X = lado === 'n' || lado === 's', e = X ? WD : L, dentro = (x, z, m) => { const a = Math.abs(X ? x : z), o = (X ? z : x) * sg - e; return a < len / 2 + 0.5 + m && o > d0 - 0.4 - m && o < d1 + 0.6 + m; };
  const b = new THREE.Box3(), v = new THREE.Vector3(), s = new THREE.Vector3(); g.updateMatrixWorld(true);
  for (const o of [...g.children]) { if (!o.visible) continue; b.setFromObject(o); if (b.isEmpty()) continue; b.getCenter(v); b.getSize(s); if ((X ? s.x : s.z) < 9 && (X ? s.z : s.x) < 7 && dentro(v.x, v.z, 0) && v.y < 9) o.visible = false; }
  let j = 0; for (const p of pts) if (!(p[1] < 1 && dentro(p[0], p[2], 0.3))) pts[j++] = p; pts.length = j;
}
