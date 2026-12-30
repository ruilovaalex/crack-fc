// TU ESTADIO EN 3D: las piezas que solo aparecen si el club personalizó su cancha (tifo gigante, alrededores, colores de la hinchada).
import * as THREE from '../../vendor/three.module.js';
import { L, WD } from '../sim/const.js';
import { drawBadge } from '../career/crest.js';

export const HORAS = {
  dia: { sky: '#7cc0f5', fog: [130, 300], hemi: ['#ffffff', '#3a5a2e', 1.7], sun: ['#fff6e0', 2.9], sunPos: [-15, 55, 28] },
  tarde: { sky: '#f3b27a', fog: [110, 240], hemi: ['#ffe9cc', '#4a5a34', 2.1], sun: ['#ffcf94', 3.2], sunPos: [-36, 30, 26] },
};
export const LUCES = { blanca: '#eef6ff', calida: '#ffcb7d' };
const lum = (h) => { const n = parseInt(h.slice(1), 16); return (0.3 * (n >> 16 & 255) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255)) / 255; };
export const tinta = (h) => (lum(h) > 0.55 ? '#14161c' : '#ffffff');
// estilo de vallas con los colores y frases del club; las frases propias se alternan con las de siempre sin alargar la lista
export function vallas(st, K) { const r = { ...st }; if (K.vc) { r.bg = [K.vc]; r.ink = [tinta(K.vc)]; } if (K.marco) r.border = K.marco; return r; }
export function frases(list, K, iconos) { const ic = {}; if (!K.vt.length) return { list, ic }; const r = list.map((x, i) => (i % 2 ? x : K.vt[(i / 2) % K.vt.length])); K.vt.forEach((t, i) => { ic[t] = iconos[K.vi[i] | 0]; }); return { list: r, ic }; }
// a qué color le toca cada hincha según dónde está sentado
export function mosaico(K, c1, c2) {
  if (K.pat === 'mezcla') return null;
  return (x, y, z) => { const a = Math.abs(z) > WD + 1 ? x : z; if (K.pat === 'liso') return c1; if (K.pat === 'mitades') return a < 0 ? c1 : c2; if (K.pat === 'franjas') return Math.floor((a + 200) / 4) % 2 ? c1 : c2; return (Math.floor((a + 200) / 5) + Math.floor(y / 1.9)) % 2 ? c1 : c2; };
}
// TIFO: una tela sobre la tribuna. S = medidas de la grada; devuelve la malla y quita a los hinchas que quedarían atravesados
export function tifo(K, S, club, c1, c2, pts) {
  const sg = S.side === 'n' ? -1 : 1, W = Math.min(S.len * 0.55, 24), n = S.rows, r0 = Math.max(1, Math.floor(n * 0.12)), r1 = Math.max(r0 + 3, Math.ceil(n * 0.86)), y0 = S.h0 + r0 * S.rise, y1 = S.h0 + r1 * S.rise, d0 = S.d0 + r0 * S.depth, d1 = S.d0 + r1 * S.depth, H = Math.hypot(y1 - y0, d1 - d0);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.max(96, Math.min(256, Math.round(512 * H / W))); const c = cv.getContext('2d'), w = cv.width, h = cv.height;
  if (K.tifo === 'colores') { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? c2 : c1; c.fillRect(i * w / 8, 0, w / 8 + 1, h); } }
  else { c.fillStyle = c1; c.fillRect(0, 0, w, h); c.fillStyle = c2; c.fillRect(0, 0, w, h * 0.09); c.fillRect(0, h * 0.91, w, h * 0.09); }
  if (K.tifo === 'escudo') { for (const s of [0, 1]) { c.fillStyle = c2; c.globalAlpha = 0.9; c.beginPath(); c.moveTo(s ? w : 0, h * 0.09); c.lineTo(s ? w * 0.72 : w * 0.28, h / 2); c.lineTo(s ? w : 0, h * 0.91); c.fill(); } c.globalAlpha = 1; const z = h * 0.74; drawBadge(c, club.badge || { s: 'clasico', f: 'mitad', y: 'iniciales', a: c1, b: c2, c: tinta(c1) }, club.name, w / 2, h / 2, z); }
  if (K.tifo === 'texto') { const t = K.tifoT || (club.short || club.name || 'CRACK').toUpperCase(); let z = h * 0.62; c.textAlign = 'center'; c.textBaseline = 'middle'; do { c.font = `900 ${z}px "Arial Black", Arial`; z -= 4; } while (c.measureText(t).width > w * 0.92 && z > 16); c.fillStyle = Math.abs(lum(c1) - lum(c2)) > 0.18 ? c2 : tinta(c1); c.fillText(t, w / 2, h * 0.52); }
  c.globalAlpha = 0.1; c.strokeStyle = '#000'; for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(i * w / 12, 0); c.lineTo(i * w / 12 + 6, h); c.stroke(); } c.globalAlpha = 1;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const g = new THREE.PlaneGeometry(W, H, 24, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.09 * Math.sin(p.getX(i) * 1.1) + 0.06 * Math.sin(p.getY(i) * 1.7 + p.getX(i))); // pliegues de tela
  const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(-sg, 0, 0), new THREE.Vector3(0, y1 - y0, sg * (d1 - d0)).normalize(), new THREE.Vector3(0, d1 - d0, -sg * (y1 - y0)).normalize()); g.applyMatrix4(M); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.16 })); m.position.set(0, (y0 + y1) / 2 + 1.05, sg * (WD + (d0 + d1) / 2));
  let j = 0; for (const q of pts) { const d = q[2] * sg - WD; if (!(Math.abs(q[0]) < W / 2 + 0.3 && d > d0 - 0.5 && d < d1 + 0.4 && q[1] < y1 + 1.2)) pts[j++] = q; } pts.length = j; return m;
}
// ALREDEDORES: todo en una sola pieza pintada por vértice (y otra con las ventanas encendidas si es de noche)
export function entorno(kind, seed, noche) {
  let s = (seed >>> 0) || 7; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296), P = [], N = [], C = [], W = [], col = new THREE.Color();
  const mete = (g, c) => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); col.set(c); const a = q.attributes.position; for (let i = 0; i < a.count; i++) { P.push(a.getX(i), a.getY(i), a.getZ(i)); N.push(q.attributes.normal.getX(i), q.attributes.normal.getY(i), q.attributes.normal.getZ(i)); C.push(col.r, col.g, col.b); } };
  const cerca = (a, r) => [Math.cos(a) * (L + r), Math.sin(a) * (WD + r)];
  if (kind === 'ciudad') for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2 + R() * 0.06, [x, z] = cerca(a, 40 + R() * 22), w = 6 + R() * 6, h = 12 + R() * 30, d = 6 + R() * 5; const b = new THREE.BoxGeometry(w, h, d); b.translate(0, h / 2, 0); const ry = Math.atan2(-x, -z); b.rotateY(ry); b.translate(x, 0, z); mete(b, ['#8d97a8', '#a3adba', '#b8a898', '#7f8ba0', '#c3ccd6'][Math.floor(R() * 5)]);
    for (let y = 2.5; y < h - 2; y += 3) for (let u = -w / 2 + 1; u < w / 2 - 0.6; u += 1.9) if (R() < (noche ? 0.5 : 0.28)) { const q = new THREE.PlaneGeometry(1.1, 1.5).toNonIndexed(); q.translate(u + 0.4, y, d / 2 + 0.06); q.rotateY(ry); q.translate(x, 0, z); W.push(...q.attributes.position.array); } }
  else if (kind === 'montanas') for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2 + R() * 0.1, [x, z] = cerca(a, 72 + R() * 26), h = 24 + R() * 30, r = 18 + R() * 14; const g = new THREE.ConeGeometry(r, h, 7, 3).toNonIndexed(); g.rotateY(R() * 6); g.translate(x, h / 2 - 1, z); mete(g, ['#5f7a58', '#6d8464', '#7c7a68'][i % 3]); if (h > 36) { const k = h * 0.28, t = new THREE.ConeGeometry(r * 0.285, k, 7).toNonIndexed(); t.translate(x, h - k / 2 - 0.7, z); mete(t, '#f2f6fa'); } }
  else for (let i = 0; i < 120; i++) { const a = R() * Math.PI * 2, [x, z] = cerca(a, 34 + R() * 34), k = 1.2 + R() * 1.3; const t = new THREE.CylinderGeometry(0.25 * k, 0.35 * k, 2 * k, 5); t.translate(x, k, z); mete(t, '#5a4230'); for (const [y, r, h] of [[3 * k, 1.9 * k, 3 * k], [4.6 * k, 1.4 * k, 2.6 * k]]) { const g = new THREE.ConeGeometry(r, h, 7); g.translate(x, y, z); mete(g, ['#2f5a36', '#3a6b3c', '#456f35'][i % 3]); } }
  const out = [], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); out.push(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
  if (W.length) { const v = new THREE.BufferGeometry(); v.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); out.push(new THREE.Mesh(v, new THREE.MeshBasicMaterial({ color: noche ? '#ffd88a' : '#b9d6ea', side: THREE.DoubleSide }))); } return out;
}
