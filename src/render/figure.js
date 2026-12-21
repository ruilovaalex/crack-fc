// Futbolista low-poly facetado (estilo "low poly people": proporción real, sombreado plano,
// cara sin ojos con nariz marcada, pelo en bloques, camiseta con patrón y número).
// Mira hacia +X. Devuelve los mismos pivotes que usa la animación: legL/legR/armL/armR/head.
import * as THREE from '../../vendor/three.module.js';
import { hairMesh } from './hairfit.js';
// Peinados: 0 rapado · 1-8 Quaternius (CC0) · 9 cresta · 10 afro · 11 rastas
export const HAIR_NAMES = ['Rapado', 'Corto', 'Raya', 'Volumen', 'Flequillo', 'Bob', 'Melena', 'Largo', 'Cola', 'Cresta', 'Afro', 'Rastas'];
const QHAIR = [null, 'Male_Hairstyle_1', 'Male_Hairstyle_2', 'Male_Hairstyle_3', 'Male_Hairstyle_4', 'Female_Hairstyle_3', 'Female_Hairstyle_1', 'Female_Hairstyle_2', 'Female_Hairstyle_4'];

const matCache = new Map();
export function flat(color) {
  const k = 'f' + color;
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, metalness: 0 }));
  return matCache.get(k);
}
const g = (geo) => { geo.computeVertexNormals(); return geo; };

// ---- textura de la camiseta (u=0.25 pecho, u=0.75 espalda) ----
export const PATTERNS = ['liso', 'aros', 'rayas', 'mitades', 'franja', 'hombros'];
function kitTexture(o) {
  const W = 256, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), a = o.jersey, b = o.jersey2 || o.shorts || '#ffffff';
  x.fillStyle = a; x.fillRect(0, 0, W, H);
  x.fillStyle = b;
  switch (o.pattern || 'liso') {
    case 'aros': for (let i = 0; i < 6; i++) if (i % 2) x.fillRect(0, i * H / 6, W, H / 6); break;
    case 'rayas': for (let i = 0; i < 16; i++) if (i % 2) x.fillRect(i * W / 16, 0, W / 16, H); break;
    case 'mitades': x.fillRect(W * 0.25, 0, W * 0.5, H); break; // un lado de cada color
    case 'franja': x.save(); x.translate(W * 0.25, H / 2); x.rotate(-0.6); x.fillRect(-90, -11, 180, 22); x.restore(); break;
    case 'hombros': x.fillRect(0, 0, W, H * 0.2); break;
  }
  // cuello
  x.fillStyle = b; x.fillRect(W * 0.21, 0, W * 0.08, H * 0.07);
  const num = String(o.num ?? '');
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const numCol = o.numCol || (o.pattern === 'liso' || o.pattern === 'hombros' ? b : '#ffffff');
  const stroke = (txt, cx, cy, size) => { x.font = `900 ${size}px "Arial Black", Arial`; x.lineWidth = size * 0.14; x.strokeStyle = 'rgba(0,0,0,.55)'; x.strokeText(txt, cx, cy); x.fillStyle = numCol; x.fillText(txt, cx, cy); };
  stroke(num, W * 0.75, H * 0.52, 62);          // espalda grande
  stroke(num, W * 0.25 + 22, H * 0.3, 20);      // pecho chico
  if (o.crest) { x.fillStyle = numCol; x.font = '900 13px Arial'; x.fillText(o.crest, W * 0.25 - 20, H * 0.3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---- rendimiento: juntar piezas ----
// Las piezas de un mismo pivote (pierna, brazo, cabeza...) con material liso se funden en UNA malla con colores por vértice.
// Se ve igual, pero cada muñeco pasa de ~35 dibujos a ~12 (y lo mismo en la pasada de sombras).
const vcMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, metalness: 0 });
const _m4 = new THREE.Matrix4();
function compact(root) {
  const groups = []; root.traverse((o) => { if (!o.isMesh) groups.push(o); });
  for (const gp of groups) {
    const parts = gp.children.filter((o) => o.isMesh && !o.children.length && !Array.isArray(o.material) && !o.material.map && !o.material.transparent && o.material.side === THREE.FrontSide && o.material.color && !o.userData.keep);
    if (parts.length < 2) continue;
    let n = 0; const geos = [];
    for (const p of parts) { p.updateMatrix(); _m4.copy(p.matrix); const ge = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone(); ge.applyMatrix4(_m4); geos.push([ge, p.material.color, p.castShadow]); n += ge.attributes.position.count; }
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0, sh = false;
    for (const [ge, c, cs] of geos) { const a = ge.attributes.position.array; pos.set(a, o * 3); const k = a.length / 3; for (let i = 0; i < k; i++) { col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b; } o += k; sh = sh || cs; ge.dispose(); }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); mg.setAttribute('color', new THREE.BufferAttribute(col, 3)); mg.computeVertexNormals();
    const mm = new THREE.Mesh(mg, vcMat); mm.castShadow = sh; gp.add(mm);
    for (const p of parts) { gp.remove(p); if (!p.geometry.userData.shared) p.geometry.dispose(); }
  }
}

// ---- piezas ----
function prism(rTop, rBot, h, sides, sx = 1, sz = 1) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, sides, 1);
  geo.scale(sx, 1, sz); return g(geo);
}
function head(skinM, hairM, look) {
  const h = new THREE.Group();
  const skull = new THREE.Mesh(g(new THREE.IcosahedronGeometry(0.14, 1)), skinM); skull.scale.set(1.0, 1.18, 0.9); h.add(skull);
  // mandíbula en cuña
  const jaw = new THREE.Mesh(prism(0.1, 0.06, 0.1, 6, 1.05, 0.95), skinM); jaw.position.set(0.02, -0.12, 0); h.add(jaw);
  // nariz (pirámide) y orejas
  const nose = new THREE.Mesh(g(new THREE.ConeGeometry(0.03, 0.07, 4)), skinM); nose.rotation.z = -Math.PI / 2; nose.position.set(0.145, -0.01, 0); h.add(nose);
  for (const z of [-0.125, 0.125]) { const e = new THREE.Mesh(g(new THREE.BoxGeometry(0.04, 0.06, 0.03)), skinM); e.position.set(-0.01, 0, z); h.add(e); }
  const hm = (geo, x, y, z, rz = 0, rx = 0) => { const m = new THREE.Mesh(g(geo), hairM); m.position.set(x, y, z); m.rotation.z = rz; m.rotation.x = rx; m.castShadow = true; h.add(m); return m; };
  const hk = Math.max(0, Math.round(look.hair ?? 1)) % 12;
  const qm = QHAIR[hk] && hairMesh(QHAIR[hk], hairM, flat(look.accC || '#e11d48'));
  if (qm) h.add(qm);
  else switch (hk) {
    case 0: break;
    case 9: { // cresta
      hm(new THREE.SphereGeometry(0.145, 7, 4, 0, Math.PI * 2, 0, Math.PI * 0.45), -0.01, 0.03, 0).scale.set(1, 1.1, 0.93);
      for (let i = 0; i < 4; i++) hm(new THREE.ConeGeometry(0.035, 0.1, 4), 0.08 - i * 0.06, 0.2 - Math.abs(i - 1.5) * 0.01, 0, 0.3 - i * 0.2); break; }
    case 10: hm(new THREE.IcosahedronGeometry(0.2, 1), -0.085, 0.1, 0).scale.set(0.82, 0.85, 0.98); break; // afro
    case 11: { // rastas
      hm(new THREE.SphereGeometry(0.155, 7, 4, 0, Math.PI * 2, 0, Math.PI * 0.55), -0.015, 0.03, 0).scale.set(1.02, 1.17, 0.97);
      for (let i = 0; i < 7; i++) { const a = -1.4 + i * 0.47; hm(new THREE.CylinderGeometry(0.018, 0.015, 0.24, 4), -0.07 - Math.cos(a) * 0.06, -0.06, Math.sin(a) * 0.13, 0, Math.sin(a) * 0.25); } break; }
  }
  if (look.beard === 2) { const b = hm(new THREE.CylinderGeometry(0.105, 0.075, 0.12, 6, 1, true), 0.035, -0.11, 0); b.scale.set(1, 1, 1.02); b.material = hairM; b.material.side = THREE.DoubleSide; }           // barba
  if (look.beard === 3 || look.beard === 1) hm(new THREE.BoxGeometry(0.03, 0.025, 0.11), 0.15, -0.065, 0);       // bigote
  if (look.beard === 1) hm(new THREE.BoxGeometry(0.04, 0.07, 0.07), 0.12, -0.17, 0);         // candado (chivo)
  if (BAND_C[look.band | 0]) { const b = new THREE.Mesh(g(new THREE.TorusGeometry(0.152, 0.022, 4, 9)), look.band === 5 ? shiny(BAND_C[5]) : flat(BAND_C[look.band | 0])); b.rotation.x = Math.PI / 2; b.position.y = 0.075; b.scale.set(1, 0.92, 1); h.add(b); }
  else if (look.acc === 1) { const b = new THREE.Mesh(g(new THREE.TorusGeometry(0.15, 0.018, 4, 9)), flat(look.accC || '#ffffff')); b.rotation.x = Math.PI / 2; b.position.y = 0.07; b.scale.set(1, 0.92, 1); h.add(b); }
  if (look.acc === 2) { const b = new THREE.Mesh(g(new THREE.BoxGeometry(0.03, 0.045, 0.24)), flat('#111111')); b.position.set(0.135, 0.02, 0); h.add(b); }
  return h;
}

// o = { jersey, jersey2, shorts, socks, pattern, num, numCol, crest, keeper, sleeveC, look }
const SHOE_C = [null, '#f5c542', '#d9dee5', '#39ff14', '#ff2fb0', '#ff5a1f', '#7dd3fc'], BAND_C = [null, '#e11d48', '#2563eb', '#facc15', '#111111', '#f5c542'];
const GLOVE_C = [null, '#111111', '#f8fafc', '#dc2626', '#f5c542'], WRIST_C = [null, '#f8fafc', '#111111', '#facc15'];
const shine = new Map();
function shiny(c, neon) { const k = c + (neon ? 'n' : 'm'); if (!shine.has(k)) shine.set(k, new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: neon ? 0.5 : 0.25, metalness: neon ? 0 : 0.75, emissive: c, emissiveIntensity: neon ? 0.55 : 0.12 })); return shine.get(k); }
export function buildFigure(o) {
  const look = o.look || {};
  const root = new THREE.Group(), body = new THREE.Group(), tilt = new THREE.Group(); root.add(body); body.add(tilt);
  const wS = [0.88, 1, 1.14][look.body ?? 1], hS = [0.94, 1, 1.06][look.height ?? 1];
  body.scale.set(wS, hS, wS);
  const add = (par, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; par.add(m); return m; };
  const skin = flat(look.skin || '#c68642'), hairM = flat(look.hairC || '#1a1a1a');
  const shorts = flat(o.shorts), socks = flat(o.socks || '#f2f2f2'), boots = SHOE_C[look.shoe | 0] ? shiny(SHOE_C[look.shoe | 0], look.shoe === 3 || look.shoe === 4) : flat(look.boots || '#111111');
  const sockBand = flat(o.jersey);
  const kitMat = new THREE.MeshStandardMaterial({ map: kitTexture(o), flatShading: true, roughness: 0.85 });
  const sleeveM = flat(o.sleeveC || o.jersey);
  const longSleeve = !!(o.keeper || look.sleeve === 0);

  // piernas: pivote en la cadera
  const mkLeg = (z) => {
    const p = new THREE.Group(); p.position.set(0, 0.92, z);
    add(p, prism(0.085, 0.07, 0.36, 6), shorts, 0, -0.1, 0);           // muslo (bajo el short)
    add(p, prism(0.066, 0.058, 0.14, 6), skin, 0, -0.33, 0);          // rodilla
    const sh = new THREE.Group(); sh.position.set(0, -0.4, 0); p.add(sh); p.shin = sh; // rodilla
    add(sh, prism(0.068, 0.05, 0.36, 6), socks, 0, -0.16, 0);          // media larga
    add(sh, prism(0.07, 0.07, 0.04, 6), sockBand, 0, 0.01, 0);         // franja de la media
    add(sh, g(new THREE.BoxGeometry(0.26, 0.08, 0.1)), boots, 0.05, -0.39, 0);
    add(sh, g(new THREE.BoxGeometry(0.06, 0.012, 0.09)), flat('#ffffff'), 0.13, -0.435, 0); // suela
    tilt.add(p); return p;
  };
  const legL = mkLeg(-0.1), legR = mkLeg(0.1);
  // short
  add(tilt, prism(0.2, 0.22, 0.24, 8, 0.75, 1), shorts, 0, 0.95, 0);
  // torso con camiseta (cono invertido: hombros anchos)
  const torso = add(tilt, prism(0.25, 0.18, 0.56, 8, 0.6, 1), kitMat, 0, 1.33, 0);
  for (const z of [-0.24, 0.24]) add(tilt, g(new THREE.IcosahedronGeometry(0.085, 0)), sleeveM, 0, 1.56, z); // hombros
  torso.rotation.y = 0;
  // cuello
  add(tilt, prism(0.055, 0.065, 0.1, 6), skin, 0, 1.64, 0);
  // brazos: pivote en el hombro
  const mkArm = (z) => {
    const p = new THREE.Group(); p.position.set(0, 1.56, z);
    add(p, prism(0.065, 0.055, 0.28, 6), sleeveM, 0, -0.13, 0);                 // manga
    const fo = new THREE.Group(); fo.position.set(0, -0.27, 0); p.add(fo); p.fore = fo; // codo
    add(fo, prism(0.05, 0.04, 0.26, 6), longSleeve ? sleeveM : skin, 0, -0.12, 0); // antebrazo
    const gl = GLOVE_C[look.glove | 0], gloves = o.keeper || look.acc === 4 || !!gl; const hand = gloves ? (o.gloveC ? flat(o.gloveC) : gl ? (look.glove === 4 ? shiny(gl) : flat(gl)) : flat('#ffffff')) : skin;
    if (WRIST_C[look.wrist | 0] && !longSleeve) add(fo, prism(0.056, 0.056, 0.06, 6), flat(WRIST_C[look.wrist | 0]), 0, -0.22, 0); // muñequera
    add(fo, g(new THREE.BoxGeometry(gloves ? 0.09 : 0.06, gloves ? 0.12 : 0.1, gloves ? 0.07 : 0.05)), hand, 0, -0.30, 0);
    if (o.keeper) add(fo, prism(0.052, 0.052, 0.03, 6), flat(o.jersey2 || '#222222'), 0, -0.23, 0);
    tilt.add(p); return p;
  };
  const armL = mkArm(-0.27), armR = mkArm(0.27);
  if (look.acc === 3) add(armL, prism(0.07, 0.07, 0.06, 6), flat('#ffd62e'), 0, -0.16, 0); // brazalete
  if (look.chain) { const ch = new THREE.Mesh(g(new THREE.TorusGeometry(0.085, 0.014, 4, 10)), shiny('#f5c542')); ch.rotation.x = Math.PI / 2; ch.rotation.z = 0.35; ch.position.set(0.02, 1.6, 0); tilt.add(ch); const md = new THREE.Mesh(g(new THREE.OctahedronGeometry(0.03)), shiny('#f5c542')); md.position.set(0.1, 1.53, 0); tilt.add(md); }
  const hd = head(skin, hairM, look); hd.position.set(0, 1.84, 0); tilt.add(hd);
  hd.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  compact(root);
  return { root, body, tilt, legL, legR, armL, armR, head: hd, rx: 0, rz: 0, rf: 0, animCode: -1, animT: 0 };
}
