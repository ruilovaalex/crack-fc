// Ajuste de cada peinado descargado a nuestra cabeza (escala, posición, giro).
import * as THREE from '../../vendor/three.module.js';
import { HAIRS } from './hairs.js';
const geoCache = new Map();
const AUTO_W = 0.33; // ancho final del pelo MakeHuman
export const FIT = { // key -> { s, x, y, z, ry }
  Male_Hairstyle_2: { s: 0.58, y: 0.045 }, Male_Hairstyle_4: { s: 0.58, y: 0.085 },
};
const DEF = { s: 0.56, x: -0.018, y: 0.025, z: 0, ry: Math.PI / 2 };
export function hairGeo(key) {
  if (geoCache.has(key)) return geoCache.get(key);
  const h = HAIRS[key]; if (!h) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(h.p, 3));
  // grupos de material (0 pelo, 1 liga/vincha)
  let start = 0; for (let i = 1; i <= h.g.length; i++) if (i === h.g.length || h.g[i] !== h.g[start]) { geo.addGroup(start * 3, (i - start) * 3, h.g[start]); start = i; }
  if (key.startsWith('MH_')) { // MakeHuman: cada malla viene en su propio marco; se normaliza por tamaño
    geo.computeBoundingBox(); const b = geo.boundingBox, w = b.max.x - b.min.x, sc = AUTO_W / w;
    geo.translate(-(b.min.x + b.max.x) / 2, -b.max.y, -(b.min.z + b.max.z) / 2); geo.scale(sc, sc, sc);
  }
  geo.computeVertexNormals();
  geo.userData.shared = true; geoCache.set(key, geo); return geo;
}
export function hairMesh(key, hairM, tieM) {
  const geo = hairGeo(key); if (!geo) return null;
  const f = key.startsWith('MH_') ? { ...MHDEF, ...(FIT[key] || {}) } : { ...DEF, ...(FIT[key] || {}) };
  const m = new THREE.Mesh(geo, [hairM, tieM || hairM]);
  m.scale.setScalar(f.s); m.rotation.y = f.ry; m.position.set(f.x, f.y, f.z); m.castShadow = true;
  return m;
}
const MHDEF = { s: 1, x: -0.01, y: 0.205, z: 0, ry: Math.PI / 2 };
export const HAIR_KEYS = Object.keys(HAIRS);
