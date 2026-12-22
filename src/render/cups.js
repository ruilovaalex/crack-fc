// COPAS: cada torneo tiene su propio trofeo (diseños originales del juego).
// cupModel(d) devuelve un grupo 3D de ~1.9 de alto (base en y≈-0.3); cupSVG(d) es el dibujito para la vitrina.
import * as THREE from '../../vendor/three.module.js';

export const CUP_NAMES = ['Copa del Barrio', 'Copa de Bronce', 'Copa Nacional', 'Copa de Plata', 'Copa del Continente', 'Globo Mundial', 'Diamante Leyenda'];
const BY_STAGE = { 'Segunda Categoría': 0, 'Serie B': 1, 'Serie A': 2, 'Copa Sudamericana': 3, 'Copa Libertadores': 4, 'Mundial de Clubes': 5, 'Modo Leyenda': 6, '⚡ Torneo Relámpago': 1 };
export function cupDesign(stage) { const d = BY_STAGE[String(stage || '')]; return Number.isInteger(d) ? d : 2; }

const metal = (c, em) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.7, roughness: 0.3, envMapIntensity: 1.7, emissive: new THREE.Color(em || '#000000').lerp(new THREE.Color(c), 0.45), emissiveIntensity: 0.34 });
const matte = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
const lathe = (pts, m, seg = 28) => { const o = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), m); o.castShadow = true; return o; };
const handles = (g, m, y, r, off, tube = 0.05) => { for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 18, Math.PI * 1.25), m); h.position.set(s * off, y, 0); h.rotation.z = s > 0 ? -Math.PI * 0.62 : Math.PI * 1.62; g.add(h); } };
const add = (g, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); g.add(o); return o; };

export function cupModel(d) {
  const g = new THREE.Group();
  if (d === 0) { // COPA DEL BARRIO: de lata, sencilla, con base de madera
    const tin = metal('#c9ccd1', '#222'), wood = matte('#7a4a22');
    add(g, new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.9), wood), 0, -0.1);
    g.add(lathe([[0, 0.1], [0.18, 0.1], [0.1, 0.25], [0.09, 0.7], [0.45, 0.85], [0.5, 1.45], [0.44, 1.45], [0.4, 0.95], [0, 0.9]], tin));
    handles(g, tin, 1.15, 0.2, 0.5, 0.04);
  } else if (d === 1) { // COPA DE BRONCE: ancha, asas grandes y redondas
    const br = metal('#cd7f32', '#3a1d00'), dark = matte('#2b1a0e');
    add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 0.36, 8), dark), 0, -0.12);
    g.add(lathe([[0, 0.06], [0.4, 0.06], [0.2, 0.2], [0.12, 0.6], [0.55, 0.8], [0.68, 1.3], [0.6, 1.32], [0.5, 0.95], [0, 0.9]], br));
    handles(g, br, 1.0, 0.34, 0.72, 0.07);
  } else if (d === 2) { // COPA NACIONAL: dorada clásica con estrella
    const gold = metal('#f5c542', '#5a3c00'), dark = matte('#2b1a0e');
    g.add(lathe([[0, 0], [0.55, 0], [0.55, 0.12], [0.4, 0.2], [0.14, 0.32], [0.11, 0.75], [0.2, 0.86], [0.5, 1.05], [0.62, 1.4], [0.64, 1.62], [0.58, 1.64], [0.5, 1.45], [0.38, 1.18], [0, 1.1]], gold));
    handles(g, gold, 1.32, 0.26, 0.62);
    add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.32, 24), dark), 0, -0.16);
    const st = add(g, new THREE.Mesh(new THREE.OctahedronGeometry(0.16), gold), 0, 1.85); st.name = 'star';
  } else if (d === 3) { // COPA DE PLATA: alta, cónica, base verde
    const sil = metal('#dfe6ee', '#223'), green = matte('#14532d');
    add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.5, 6), green), 0, -0.05);
    g.add(lathe([[0, 0.2], [0.32, 0.2], [0.1, 0.4], [0.08, 0.65], [0.32, 0.85], [0.44, 1.2], [0.3, 1.5], [0.48, 1.8], [0.42, 1.82], [0, 1.62]], sil));
    for (const sd of [-1, 1]) { const w = add(g, new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 6, 20, Math.PI * 0.9), sil), sd * 0.3, 1.3); w.rotation.z = sd > 0 ? -Math.PI * 0.45 : Math.PI * 1.45; }
  } else if (d === 4) { // COPA DEL CONTINENTE: dorada con un jugador pateando arriba
    const gold = metal('#f2b705', '#4a3000'), dark = matte('#111'), band = metal('#b91c1c');
    add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.5, 24), dark), 0, -0.05);
    add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.505, 0.505, 0.08, 24), band), 0, 0.05);
    g.add(lathe([[0, 0.2], [0.3, 0.2], [0.12, 0.35], [0.1, 0.8], [0.42, 1.1], [0.46, 1.35], [0, 1.35]], gold));
    const fig = new THREE.Group(); add(g, fig, 0, 1.35);
    add(fig, new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.1), gold), 0, 0.3); add(fig, new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), gold), 0, 0.5);
    const l1 = add(fig, new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), gold), -0.04, 0.1); l1.rotation.z = 0.2;
    const l2 = add(fig, new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), gold), 0.08, 0.12); l2.rotation.z = -0.9;
    const ball = add(fig, new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), gold), 0.22, 0.05); ball.name = 'star';
  } else if (d === 5) { // GLOBO MUNDIAL: esfera dorada sostenida por espirales
    const gold = metal('#ffcf3a', '#5a3c00'), black = matte('#0b0b0b'), green = metal('#15803d');
    add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.45, 24), black), 0, -0.08);
    add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.425, 0.06, 24), green), 0, 0.05);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2, s = add(g, new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 20, Math.PI * 1.1), gold), Math.cos(a) * 0.12, 0.75, Math.sin(a) * 0.12); s.rotation.y = a; s.rotation.z = Math.PI * 0.45; }
    const globe = add(g, new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), gold), 0, 1.45); globe.name = 'star';
    const eq = add(g, new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.02, 6, 32), green), 0, 1.45); eq.rotation.x = Math.PI / 2;
  } else { // DIAMANTE LEYENDA: cristal brillante sobre columna dorada
    const gold = metal('#f5c542', '#5a3c00'), dark = matte('#1e1b4b');
    add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.4, 6), dark), 0, -0.1);
    add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.9, 6), gold), 0, 0.55);
    const gem = add(g, new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: '#7dd3fc', metalness: 0.2, roughness: 0.05, emissive: '#0ea5e9', emissiveIntensity: 0.6, transparent: true, opacity: 0.85, flatShading: true })), 0, 1.45);
    gem.scale.y = 1.3; gem.name = 'star';
  }
  const lt = new THREE.PointLight(d === 6 ? '#7dd3fc' : '#ffd45a', 30, 14, 1.6); lt.position.set(0, 3, 0); g.add(lt);
  return g;
}

// dibujito para la vitrina y los menús (SVG en línea, sin imágenes)
const SV = [
  '<rect x="9" y="27" width="14" height="4" fill="#7a4a22"/><path d="M11 9h10l-1 9q-4 4-8 0z" fill="#c9ccd1"/><rect x="15" y="19" width="2" height="8" fill="#c9ccd1"/>',
  '<rect x="8" y="27" width="16" height="4" fill="#2b1a0e"/><path d="M9 9h14l-2 9q-5 4-10 0z" fill="#cd7f32"/><rect x="15" y="19" width="2" height="8" fill="#cd7f32"/><circle cx="6.5" cy="12" r="3" fill="none" stroke="#cd7f32" stroke-width="1.6"/><circle cx="25.5" cy="12" r="3" fill="none" stroke="#cd7f32" stroke-width="1.6"/>',
  '<rect x="9" y="27" width="14" height="4" fill="#2b1a0e"/><path d="M10 6h12l-1 10q-5 5-10 0z" fill="#f5c542"/><rect x="15" y="17" width="2" height="10" fill="#f5c542"/><path d="M10 8q-5 0-3 5l3 2M22 8q5 0 3 5l-3 2" fill="none" stroke="#f5c542" stroke-width="1.5"/><path d="M16 1l1 2h2l-2 1 1 2-2-1-2 1 1-2-2-1h2z" fill="#f5c542"/>',
  '<rect x="11" y="25" width="10" height="6" fill="#14532d"/><path d="M7 4h18l-8 14h-2z" fill="#dfe6ee"/><rect x="15" y="17" width="2" height="8" fill="#dfe6ee"/>',
  '<rect x="10" y="25" width="12" height="6" fill="#111"/><rect x="10" y="25" width="12" height="1.5" fill="#b91c1c"/><path d="M12 14h8l-2 6h-4z" fill="#f2b705"/><rect x="15" y="20" width="2" height="5" fill="#f2b705"/><circle cx="16" cy="5" r="2" fill="#f2b705"/><rect x="14.5" y="7" width="3" height="5" fill="#f2b705"/><circle cx="21" cy="12" r="1.5" fill="#f2b705"/>',
  '<rect x="10" y="25" width="12" height="6" fill="#0b0b0b"/><rect x="10" y="24" width="12" height="1.5" fill="#15803d"/><path d="M12 24q-2-7 4-10q6 3 4 10" fill="none" stroke="#ffcf3a" stroke-width="2"/><circle cx="16" cy="10" r="7" fill="#ffcf3a"/><path d="M9 10h14" stroke="#15803d" stroke-width="1"/>',
  '<rect x="10" y="26" width="12" height="5" fill="#1e1b4b"/><rect x="14.5" y="17" width="3" height="9" fill="#f5c542"/><path d="M16 1l7 8-7 9-7-9z" fill="#7dd3fc" stroke="#0ea5e9" stroke-width="0.8"/>',
];
export function cupSVG(d, size = 28) { const i = Number.isInteger(d) && SV[d] ? d : 2; return `<svg class="cupsvg" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">${SV[i]}</svg>`; }
