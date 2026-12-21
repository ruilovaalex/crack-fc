// CINEMÁTICAS 3D con los muñecos del juego, cada una en su propia escena:
// entrevista (sala de prensa), noche de gala (alfombra roja), llegada del bus y salida del túnel en finales.
// Nada de esto toca el partido: si algo falla, la cinemática se apaga y el juego sigue.
import * as THREE from '../../vendor/three.module.js';
import { cupModel } from './cups.js';

let D = null, scene = null, cam = null, cur = null;
export function initCine(deps) { D = deps; }
export const cineActive = () => !!cur;
export const cineKind = () => (cur ? cur.kind : null);

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
const tex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); scene.add(o); return o; };
const glowTex = (col) => tex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
const sprite = (t, s, x, y, z, add = true) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); sp.scale.set(s, s, 1); sp.position.set(x, y, z); scene.add(sp); return sp; };
const fake = (i, anim = 0, vx = 0, vz = 0, celeb = 0) => ({ i, vx, vz, anim, chgT: 0, runPh: 0, celeb });
const ease = (k) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);

function base(bg, fogFar) {
  scene = new THREE.Scene(); scene.background = new THREE.Color(bg); if (fogFar) scene.fog = new THREE.Fog(bg, fogFar * 0.4, fogFar);
  cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 400);
  scene.add(new THREE.HemisphereLight('#ffffff', '#333344', 1.3));
  const d = new THREE.DirectionalLight('#fff4e0', 1.6); d.position.set(4, 10, 8); scene.add(d);
}
// muñeco con la camiseta del club
function kitFig(kit, look, num, keeper) {
  const k = kit || {}, c0 = (k.colors && k.colors[0]) || '#e11d48', c1 = (k.colors && k.colors[1]) || '#ffffff';
  const kc = typeof keeper === 'string' ? keeper : '#f2c200';
  const f = D.buildFigure({ jersey: keeper ? kc : c0, jersey2: keeper ? '#222222' : c1, shorts: keeper ? '#222222' : c1, socks: keeper ? kc : c1, pattern: keeper ? 'hombros' : (k.pattern || 'liso'), num: num || 10, numCol: keeper ? '#111' : undefined, crest: (k.name || '').slice(0, 2).toUpperCase(), look, keeper: !!keeper });
  scene.add(f.root); return f;
}
const lookFor = (look, name) => look || D.botLook([...String(name || 'x')].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % 9973);

export function cineStop() {
  if (!scene) { cur = null; return; }
  scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) { if (m.map) m.map.dispose(); m.dispose(); } });
  scene = null; cur = null;
}
export function cineStart(spec) {
  try {
    cineStop(); if (!D || !spec) return false;
    const b = BUILD[spec.kind]; if (!b) return false;
    cur = { kind: spec.kind, t: 0, dur: spec.dur || 0, onEnd: spec.onEnd || null, ...b(spec) };
    return true;
  } catch (e) { console.warn('cine', e); cineStop(); return false; }
}
export function cineReact(v) { try { if (cur && cur.react) cur.react(v); } catch { /* */ } }
export function cineGalaNext(a) { try { if (cur && cur.next) cur.next(a); } catch (e) { console.warn('gala', e); } }
export function cineFrame(dt, t) {
  if (!cur || !scene) return false;
  try {
    cur.t += dt; cur.update(dt, t);
    cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
    D.renderer.render(scene, cam);
  } catch (e) { console.warn('cine', e); const f = cur && cur.onEnd; cineStop(); if (f) f(); return false; }
  if (cur.dur && cur.t >= cur.dur) { const f = cur.onEnd; cineStop(); if (f) f(); }
  return true;
}

// destellos de cámaras de fotos
function flashes(n, area) {
  const gt = glowTex('#ffffff'), list = [];
  for (let i = 0; i < n; i++) { const s = sprite(gt, 0.9, area.x0 + Math.random() * (area.x1 - area.x0), area.y0 + Math.random() * (area.y1 - area.y0), area.z0 + Math.random() * (area.z1 - area.z0)); s.material.opacity = 0; list.push({ s, t: Math.random() * 2 }); }
  return (dt, rate = 1) => { for (const f of list) { f.t -= dt * rate; if (f.t <= 0) { f.t = 0.4 + Math.random() * 1.8; f.s.material.opacity = 1; f.s.position.x = area.x0 + Math.random() * (area.x1 - area.x0); } else f.s.material.opacity *= Math.pow(0.0005, dt); } };
}
// humo de colores que sube
function smoke(n, cols, area) {
  const ts = cols.map((c) => tex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }));
  const list = [];
  for (let i = 0; i < n; i++) { const s = sprite(ts[i % ts.length], 2, 0, 0, 0, false); s.material.opacity = 0.55; list.push({ s, a: Math.random() }); }
  return (dt) => { for (const p of list) { p.a += dt * 0.35; if (p.a > 1) p.a -= 1; const side = list.indexOf(p) % 2 ? 1 : -1; p.s.position.set(side * (area.x + p.a * 1.2) + Math.sin(p.a * 9) * 0.3, 0.3 + p.a * area.h, area.z + (p.a * 3) % 2); p.s.scale.setScalar(1.2 + p.a * 3.5); p.s.material.opacity = 0.6 * (1 - p.a); } };
}
// bengalas: puntos rojos que titilan con su luz
function flares(pos) {
  const gt = glowTex('#ff4400'), list = pos.map(([x, y, z]) => { const s = sprite(gt, 1.2, x, y, z); const l = new THREE.PointLight('#ff3300', 3, 7); l.position.set(x, y + 0.3, z); scene.add(l); return { s, l }; });
  return (t) => { for (const [i, f] of list.entries()) { const k = 0.75 + Math.sin(t * 40 + i * 3) * 0.15 + Math.random() * 0.15; f.s.scale.setScalar(1.2 * k); f.l.intensity = 3 * k; } };
}
// público sencillo (cuerpo + cabeza) que salta
function fans(pts, cols) {
  const N = pts.length, bodyM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.7, 0.3), std('#ffffff'), N), headM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), std('#ffffff'), N);
  const c = new THREE.Color(), SK = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524'];
  pts.forEach((p, i) => { bodyM.setColorAt(i, c.set(cols[i % cols.length])); headM.setColorAt(i, c.set(SK[i % 4])); });
  scene.add(bodyM); scene.add(headM); const m = new THREE.Matrix4(), ph = pts.map(() => Math.random() * 6.28);
  return (t, amp = 0.35) => { pts.forEach((p, i) => { const j = Math.abs(Math.sin(t * 7 + ph[i])) * amp; m.makeTranslation(p[0], p[1] + 0.35 + j, p[2]); bodyM.setMatrixAt(i, m); m.makeTranslation(p[0], p[1] + 0.85 + j, p[2]); headM.setMatrixAt(i, m); }); bodyM.instanceMatrix.needsUpdate = true; headM.instanceMatrix.needsUpdate = true; };
}
// bandera que flamea
function flag(cols, x, y, z, s = 1) {
  const t = tex(64, 40, (c, w, h) => { cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, i * h / cols.length, w, h / cols.length + 1); }); });
  const g = new THREE.PlaneGeometry(1.2 * s, 0.75 * s, 8, 1); g.translate(0.6 * s, 0, 0);
  const pole = box(0.04, 1.6 * s, 0.04, std('#dddddd'), x, y + 0.8 * s, z);
  const fl = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide })); fl.position.set(x, y + 1.25 * s, z); scene.add(fl);
  const p0 = g.attributes.position.array.slice();
  return (tt) => { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const u = p0[i] / (1.2 * s); a[i + 2] = Math.sin(tt * 6 + u * 5 + x) * 0.18 * u * s; } g.attributes.position.needsUpdate = true; pole.rotation.z = Math.sin(tt * 2 + x) * 0.05; };
}

const BUILD = {
  // ===== SALA DE PRENSA: el jugador elegido frente a los micrófonos =====
  interview(sp) {
    base('#0d1424');
    const club = sp.kit || {}, c0 = (club.colors && club.colors[0]) || '#e11d48', c1 = (club.colors && club.colors[1]) || '#ffffff';
    const logos = [String(club.short || club.name || 'CRACK').slice(0, 8).toUpperCase(), 'CRACK FC', 'CHULPI COLA', 'ENCEBOLLADO TV', 'BANCO DEL BARRIO'];
    const wall = tex(1024, 512, (c, w, h) => { c.fillStyle = '#f4f4f4'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; let k = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) { const s = logos[(k++ + y) % logos.length]; c.fillStyle = s === logos[0] ? c0 : ['#0b3d91', '#d32f2f', '#f59e0b', '#16a34a'][(x + y) % 4]; c.font = `900 ${s.length > 10 ? 22 : 30}px Arial`; c.fillText(s, (x + 0.5 + (y % 2) * 0.5) * w / 5 - 50, (y + 0.5) * h / 4); } });
    const bw = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshStandardMaterial({ map: wall, roughness: 0.9 })); bw.position.set(0, 2.25, -1.4); scene.add(bw);
    box(30, 0.1, 30, std('#1c2333'), 0, -0.05, 0);
    box(2.6, 0.06, 0.9, std('#20262f'), 0, 0.78, 0.75); box(2.6, 0.78, 0.06, std(c0), 0, 0.39, 1.18); // mesa con faldón del club
    const mcols = ['#e11d48', '#2563eb', '#16a34a', '#f59e0b', '#111111'];
    mcols.forEach((col, i) => { const x = -0.6 + i * 0.3; box(0.03, 0.4, 0.03, std('#222'), x, 1.0, 0.5); const h = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), std('#333')); h.position.set(x, 1.24, 0.46); scene.add(h); box(0.13, 0.09, 0.13, std(col), x, 1.12, 0.49); });
    const pl = kitFig(club, lookFor(sp.look, sp.name), sp.num, false); pl.rx = 0; pl.rz = 0.05; pl.rf = Math.PI / 2;
    const reps = [];
    for (let i = 0; i < 6; i++) { const f = D.buildFigure({ jersey: ['#2b2f3a', '#3a3f4b', '#4a3b2b'][i % 3], jersey2: '#111', shorts: '#1d1f26', socks: '#111', pattern: 'liso', num: 0, crest: '', look: D.botLook(500 + i * 13) }); scene.add(f.root); const sd = i % 2 ? 1 : -1; f.rx = sd * (1.7 + Math.floor(i / 2) * 0.55); f.rz = 1.7 + Math.floor(i / 2) * 0.45; f.rf = Math.atan2(-f.rz, -f.rx); reps.push(f); }
    const fl = flashes(10, { x0: -2.6, x1: 2.6, y0: 1.6, y1: 2.3, z0: 2.2, z1: 3.2 });
    const flashL = new THREE.PointLight('#ffffff', 0, 12); flashL.position.set(0, 2, 2.5); scene.add(flashL);
    let mood = 0, moodT = 0, rate = 1;
    return {
      react(good) { mood = good ? 1 : -1; moodT = 0; rate = 3.5; },
      update(dt, t) {
        moodT += dt; rate = Math.max(1, rate - dt * 0.8);
        D.animFig(pl, fake(1, mood > 0 && moodT < 3 ? 8 : 0, 0, 0, 4), t, dt);
        if (mood < 0) { pl.tilt.rotation.x = 0; pl.head.rotation.z = -0.35; pl.armL.rotation.z = -0.25; pl.armR.rotation.z = 0.25; }
        else if (mood === 0) { pl.head.rotation.y = Math.sin(t * 0.9) * 0.25; pl.armR.rotation.z = 0.5 + Math.sin(t * 3) * 0.25; pl.armR.rotation.x = 0.4; }
        reps.forEach((f, i) => { D.animFig(f, fake(20 + i), t, dt); if (i % 2 === 0) { f.armR.rotation.z = 2.4 + Math.sin(t * 2 + i) * 0.3; } });
        fl(dt, rate); flashL.intensity = Math.random() < dt * 3 * rate ? 6 : flashL.intensity * Math.pow(0.001, dt);
        const k = ease(this.t / 5);
        cam.position.set(Math.sin(t * 0.25) * 0.35, 2.05 - k * 0.15, 5.2 - k * 1.4); cam.lookAt(0, 1.05, 0);
      },
    };
  },

  // ===== NOCHE DE GALA: alfombra roja, escenario y el ganador sube por su premio =====
  gala(sp) {
    base('#12061c', 90);
    box(60, 0.1, 60, std('#0a0a0f', { roughness: 0.3, metalness: 0.4 }), 0, -0.05, 0);
    const carpet = box(2.4, 0.04, 22, std('#b3122a'), 0, 0.02, 7); carpet.receiveShadow = true;
    for (const s of [-1, 1]) for (let z = -1; z < 18; z += 2.5) { box(0.08, 0.9, 0.08, std('#f5c542', { metalness: 0.8, roughness: 0.3 }), s * 1.5, 0.45, z); const r = box(0.04, 0.04, 2.5, std('#7f1020'), s * 1.5, 0.75, z + 1.25); r.rotation.x = 0.05; }
    box(9, 0.8, 4, std('#1e1b2e'), 0, 0.4, -4); box(9.2, 0.06, 4.2, std('#f5c542', { metalness: 0.8, roughness: 0.3 }), 0, 0.81, -4);
    for (let i = 0; i < 3; i++) box(2.4, 0.27, 0.5, std('#2a2540'), 0, 0.135 + i * 0.27, -1.6 - i * 0.4); // escalones
    const bd = tex(1024, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b0a3d'); g.addColorStop(1, '#0d0414'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = '#f5c542'; c.lineWidth = 14; c.strokeRect(20, 20, w - 40, h - 40); c.fillStyle = '#f5c542'; c.textAlign = 'center'; c.font = '900 110px Arial'; c.fillText('NOCHE DE GALA', w / 2, h / 2 - 10); c.font = '700 44px Arial'; c.fillStyle = '#ffffff'; c.fillText(String(sp.title || 'PREMIOS DE LA TEMPORADA').toUpperCase().slice(0, 34), w / 2, h / 2 + 70); });
    const bw = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), new THREE.MeshBasicMaterial({ map: bd })); bw.position.set(0, 3.3, -6); scene.add(bw);
    const beamT = tex(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,248,210,0.55)'); g.addColorStop(1, 'rgba(255,248,210,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    const beams = [-3, 3].map((x) => { const m = new THREE.Mesh(new THREE.ConeGeometry(1.6, 9, 20, 1, true), new THREE.MeshBasicMaterial({ map: beamT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.position.set(x, 4.5, -1); scene.add(m); return m; });
    const spot = new THREE.SpotLight('#fff3c4', 40, 30, 0.45, 0.5); spot.position.set(0, 9, 4); scene.add(spot); scene.add(spot.target);
    const cupG = new THREE.Group(), gold = std('#f5c542', { metalness: 0.9, roughness: 0.25 });
    const cp = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.08, 0.32, 14), gold); cp.position.y = 0.3; cupG.add(cp);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8), gold); st.position.y = 0.08; cupG.add(st);
    const bs = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.18), gold); cupG.add(bs); scene.add(cupG);
    const pap = []; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) pap.push([s * (2.4 + (i % 2) * 0.5), 0, i * 2.6 + 1]);
    const crowdF = fans(pap, ['#222630', '#30343f', '#3b2f2f']);
    // presentador de terno en el escenario, con micrófono
    const mc = D.buildFigure({ jersey: '#111111', jersey2: '#f5f5f5', shorts: '#111111', socks: '#111111', pattern: 'liso', num: 0, crest: '', look: D.botLook(321) }); scene.add(mc.root); mc.rx = -3.2; mc.rz = -4.3; mc.rf = Math.PI / 2;
    const mic = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), std('#333')); scene.add(mic);
    const fl = flashes(14, { x0: -3.2, x1: 3.2, y0: 1.2, y1: 1.9, z0: 0, z1: 15 });
    const conf = (() => { const n = 300, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), cc = new THREE.Color(); for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 9; pos[i * 3 + 1] = 2 + Math.random() * 6; pos[i * 3 + 2] = -5 + Math.random() * 4; cc.set(['#f5c542', '#ffffff', '#e11d48'][i % 3]); col.set([cc.r, cc.g, cc.b], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.09, vertexColors: true })); p.visible = false; scene.add(p); return p; })();
    let w = null, wT = 0, holder = null;
    const club = sp.kit || {};
    return {
      next(a) {
        if (w) { holder.remove(w.root); w.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); scene.remove(holder); }
        holder = new THREE.Group(); scene.add(holder);
        w = kitFig(club, lookFor(a && a.look, a && a.name), 10, false); scene.remove(w.root); holder.add(w.root);
        w.rx = 0; w.rz = 14; w.rf = -Math.PI / 2; wT = 0; conf.visible = false; w.celeb = (a && Number.isInteger(a.celeb)) ? a.celeb : Math.floor(Math.random() * 6);
      },
      update(dt, t) {
        beams.forEach((b, i) => { b.rotation.z = Math.sin(t * 0.8 + i * 2) * 0.35; });
        D.animFig(mc, fake(99, 0, 0, 0), t, dt); mc.root.position.y = 0.82; mc.armR.rotation.x = -1.3; mc.armL.rotation.z = -0.4 - Math.abs(Math.sin(t * 2.2)) * 0.5; mc.head.rotation.y = Math.sin(t * 1.1) * 0.35; mic.position.set(mc.rx + 0.15, 2.25, mc.rz + 0.35);
        crowdF(t, 0.12); fl(dt, w ? 2 : 1);
        if (!w) { cam.position.set(0, 3, 18); cam.lookAt(0, 1.5, 0); return; }
        wT += dt;
        const walk = wT < 2.6, k = Math.min(1, wT / 2.6), z = 14 - k * 17.5; // de la alfombra hasta el centro del escenario
        w.rz = z; holder.position.y = z < -1.3 ? Math.min(0.8, (-1.3 - z) * 1.1) : 0;
        w.rf = walk ? -Math.PI / 2 : Math.PI / 2; // camina hacia el escenario y luego mira al público
        D.animFig(w, fake(3, walk ? 0 : 8, 0, walk ? -3.2 : 0, w.celeb), t, dt);
        spot.target.position.set(0, holder.position.y, z); spot.position.set(0, 9, z + 4);
        const onStage = !walk;
        cupG.visible = onStage; if (onStage) { cupG.position.set(0, holder.position.y + 2.25 + Math.abs(Math.sin(t * 5)) * 0.15, z + 0.15); cupG.rotation.y = t * 2; conf.visible = true; const a = conf.geometry.attributes.position.array; for (let i = 1; i < a.length; i += 3) { a[i] -= dt * 1.6; if (a[i] < 0.9) a[i] = 7; } conf.geometry.attributes.position.needsUpdate = true; }
        if (walk) { cam.position.set(3.2, 1.9, z + 4.2); cam.lookAt(0, 1.3, z); }
        else { const e = ease((wT - 2.6) / 1.2); cam.position.set(3.2 * (1 - e), 1.9 + e * 0.6, z + 4.2 + e * 1.6); cam.lookAt(0, holder.position.y + 1.4, z); }
      },
    };
  },

  // ===== LLEGADA DEL BUS: la hinchada recibe al equipo en la calle =====
  bus(sp) {
    base('#9fd4ff', 140);
    const club = sp.kit || {}, c0 = (club.colors && club.colors[0]) || '#e11d48', c1 = (club.colors && club.colors[1]) || '#ffffff';
    box(200, 0.1, 200, std('#7a8a5a'), 0, -0.06, 0);
    box(200, 0.05, 7, std('#3b3f45'), 0, 0, 0); for (let x = -90; x < 90; x += 6) box(3, 0.06, 0.18, std('#f5f5f5'), x, 0.01, 0);
    for (const s of [-1, 1]) box(200, 0.25, 2.2, std('#b8b2a6'), 0, 0.1, s * 4.6);
    const HC = ['#f4a261', '#e76f51', '#2a9d8f', '#e9c46a', '#8ab17d', '#c77dff', '#4cc9f0'];
    for (let i = 0; i < 16; i++) { const h = 3 + (i * 7) % 4; box(5, h, 4, std(HC[i % HC.length]), -40 + i * 5.4, h / 2, -9.5); }
    const pts = []; for (let i = 0; i < 90; i++) pts.push([-22 + Math.random() * 40, 0.22, (i % 2 ? 1 : -1) * (4.2 + Math.random() * 1.6)]);
    const fansF = fans(pts, [c0, c0, c1, '#ffffff', c0]);
    const flags = [[-14, 4.6], [-6, -4.9], [2, 4.8], [9, -4.7], [15, 4.5]].map(([x, z]) => flag([c0, c1, c0], x, 0.2, z, 1.2));
    const fla = flares([[-10, 1.6, 5], [6, 1.6, -5.2], [12, 1.6, 5.4]]);
    const sm = smoke(18, [c0, '#ffffff', c1], { x: 6, z: 4.5, h: 5 });
    // el bus
    const bus = new THREE.Group(); scene.add(bus);
    const side = tex(512, 128, (c, w, h) => { c.fillStyle = c0; c.fillRect(0, 0, w, h); c.fillStyle = c1; c.fillRect(0, h * 0.72, w, h * 0.1); c.fillStyle = '#9fd3ff'; for (let i = 0; i < 6; i++) c.fillRect(30 + i * 78, 12, 64, 44); c.fillStyle = c1; c.font = '900 34px Arial'; c.textAlign = 'center'; c.fillText(String(club.name || 'CRACK FC').toUpperCase().slice(0, 22), w / 2, 98); });
    const mats = [std(c0), std(c0), std(c0), std(c0), new THREE.MeshStandardMaterial({ map: side }), new THREE.MeshStandardMaterial({ map: side })];
    const body = new THREE.Mesh(new THREE.BoxGeometry(10, 3, 2.6), mats); body.position.y = 1.9; bus.add(body);
    const front = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 2.3), std('#9fd3ff', { metalness: 0.3, roughness: 0.1 })); front.position.set(5.02, 2.5, 0); bus.add(front);
    const wheels = []; for (const x of [-3.3, 3.3]) for (const z of [-1.3, 1.3]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 14), std('#111')); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.5, z); bus.add(wh); wheels.push(wh); }
    for (const z of [-0.9, 0.9]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.25, 0.4), new THREE.MeshBasicMaterial({ color: '#fff7c2' })); l.position.set(5.05, 0.9, z); bus.add(l); }
    return {
      update(dt, t) {
        const k = ease(this.t / 3.2), x = -45 + k * 45;
        bus.position.set(x, Math.abs(Math.sin(t * 12)) * 0.03 * (1 - k), 0.8);
        wheels.forEach((wh) => { wh.rotation.y -= dt * 8 * (1 - k); });
        fansF(t, 0.4); flags.forEach((f) => f(t)); fla(t); sm(dt);
        cam.position.set(x * 0.45 + 9, 4.2 - k * 1.2, 22 - k * 5); cam.lookAt(x * 0.8, 1.6, 0);
      },
    };
  },

  // ===== TÚNEL EN LA FINAL: los dos equipos salen entre humo y bengalas =====
  tunnel(sp) {
    base('#05070d', 60);
    const teams = sp.teams || [{}, {}];
    box(40, 0.1, 40, std('#1f6b2a'), 0, -0.05, 6);
    const conc = std('#3a3f48');
    box(0.6, 4, 12, conc, -2.6, 2, -9); box(0.6, 4, 12, conc, 2.6, 2, -9); box(5.8, 0.6, 12, conc, 0, 4.3, -9); box(6, 4.6, 0.4, std('#0b0d12'), 0, 2.3, -15);
    const sign = tex(512, 96, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.fillStyle = '#f5c542'; c.font = '900 52px Arial'; c.textAlign = 'center'; c.fillText(String(sp.round || 'GRAN FINAL').toUpperCase().slice(0, 18), w / 2, 66); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.9), new THREE.MeshBasicMaterial({ map: sign })); sg.position.set(0, 4.2, -2.95); scene.add(sg);
    for (let z = -14; z < -3; z += 2.5) { const l = new THREE.PointLight('#ffe9b0', 1.2, 5); l.position.set(0, 3.6, z); scene.add(l); }
    const rows = [];
    teams.slice(0, 2).forEach((tm, ti) => { for (let i = 0; i < 5; i++) { const f = kitFig(tm, lookFor(tm.looks && tm.looks[i], (tm.name || '') + i), i + 1, i === 0 ? (ti ? '#19c47a' : '#f2c200') : false); f.rx = ti ? 0.9 : -0.9; f.rz = -14 - i * 1.4; f.rf = Math.PI / 2; rows.push({ f, d: i * 0.25, ti }); } });
    const fla = flares([[-5, 0.6, 0], [5, 0.6, 0], [-5.5, 0.6, 4], [5.5, 0.6, 4]]);
    const sm = smoke(26, ['#d32f2f', '#ffffff', (teams[0].colors && teams[0].colors[0]) || '#e11d48'], { x: 3.5, z: -1, h: 6 });
    const pts = []; for (let i = 0; i < 60; i++) pts.push([(i % 2 ? 1 : -1) * (6 + Math.random() * 4), 0.3 + Math.random() * 2, -2 + Math.random() * 12]);
    const fansF = fans(pts, [(teams[0].colors && teams[0].colors[0]) || '#e11d48', '#ffffff', (teams[1].colors && teams[1].colors[0]) || '#2563eb']);
    return {
      update(dt, t) {
        rows.forEach((r, ri) => { const i = ri % 5, k = Math.max(0, this.t - r.d), cap = 2 - i * 1.4, z = -14 - i * 1.4 + k * 3.4, stop = z >= cap; r.f.rz = Math.min(cap, z); D.animFig(r.f, fake(40 + ri, 0, 0, stop ? 0 : 3.4), t, dt); });
        fla(t); sm(dt); fansF(t, 0.3);
        const k = ease(this.t / 4.5);
        cam.position.set(Math.sin(t * 0.3) * 0.6, 1.5 + k * 1.2, 6 - k * 1.5); cam.lookAt(0, 1.4, -6 + k * 6);
      },
    };
  },

  // ===== FIESTA EN EL VESTUARIO: luces de colores, bola disco, todos bailando =====
  party(sp) {
    base('#07040d');
    const club = sp.kit || {}, c0 = (club.colors && club.colors[0]) || '#e11d48', c1 = (club.colors && club.colors[1]) || '#ffffff';
    box(30, 0.1, 30, std('#2a2f3a', { roughness: 0.4, metalness: 0.2 }), 0, -0.05, 0);
    box(14, 5, 0.3, std('#1b2230'), 0, 2.5, -4); box(0.3, 5, 10, std('#1b2230'), -7, 2.5, 1); box(0.3, 5, 10, std('#1b2230'), 7, 2.5, 1);
    for (let i = 0; i < 10; i++) { const x = -6.2 + i * 1.38; box(1.25, 2.6, 0.5, std(i % 2 ? c0 : '#3b4556'), x, 1.3, -3.6); box(0.5, 0.06, 0.04, std('#ccc', { metalness: 0.8 }), x, 1.6, -3.33); }
    box(10, 0.45, 0.8, std('#6b4a2b'), 0, 0.45, -2.6); // banca
    const banner = tex(512, 96, (c, w, h) => { c.fillStyle = c0; c.fillRect(0, 0, w, h); c.fillStyle = c1; c.font = '900 50px Arial'; c.textAlign = 'center'; c.fillText('¡' + String(club.name || 'CAMPEONES').toUpperCase().slice(0, 18) + '!', w / 2, 66); });
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.1), new THREE.MeshBasicMaterial({ map: banner })); bn.position.set(0, 4.1, -3.8); scene.add(bn);
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), std('#dfe7f2', { metalness: 1, roughness: 0.15, flatShading: true })); ball.position.set(0, 4.3, 0.5); scene.add(ball);
    const cols = ['#ff2d55', '#2dd4ff', '#a3ff2d', '#ffd62e', '#b54dff'];
    const lights = cols.map((c, i) => { const l = new THREE.SpotLight(c, 30, 20, 0.5, 0.6); l.position.set(0, 4.3, 0.5); scene.add(l); scene.add(l.target); return l; });
    const figs = []; const looks = sp.looks || [];
    for (let i = 0; i < 5; i++) { const f = kitFig(club, lookFor(looks[i], (club.name || '') + i), [1, 4, 8, 6, 9][i], false); const a = (i / 5) * Math.PI * 2; f.rx = Math.cos(a) * 1.8; f.rz = 0.6 + Math.sin(a) * 1.4; f.rf = Math.atan2(0.6 - f.rz, -f.rx); f.cel = i % 6; figs.push(f); }
    const conf = (() => { const n = 400, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), cc = new THREE.Color(); for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 12; pos[i * 3 + 1] = Math.random() * 5; pos[i * 3 + 2] = -3 + Math.random() * 8; cc.set(cols[i % cols.length]); col.set([cc.r, cc.g, cc.b], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.08, vertexColors: true })); scene.add(p); return p; })();
    // botella de cola que se sacude y salpica
    const bottle = new THREE.Group(); const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.4, 10), std('#2b1a10', { roughness: 0.2 })); bottle.add(bm); scene.add(bottle);
    const spray = sprite(glowTex('#c98a4b'), 0.1, 0, 0, 0, false); const drops = []; for (let i = 0; i < 40; i++) drops.push({ s: sprite(glowTex('#e0b070'), 0.12, 0, -9, 0, false), v: [0, 0, 0], t: 0 });
    return {
      update(dt, t) {
        ball.rotation.y = t * 1.5;
        lights.forEach((l, i) => { const a = t * (0.9 + i * 0.25) + i * 1.3; l.target.position.set(Math.cos(a) * 4, 0, 0.5 + Math.sin(a * 1.3) * 3); l.intensity = 22 + Math.sin(t * 9 + i) * 10; });
        figs.forEach((f, i) => { D.animFig(f, fake(60 + i, 8, 0, 0, f.cel), t, dt); f.root.position.y = Math.abs(Math.sin(t * 6 + i)) * 0.18; });
        const a = conf.geometry.attributes.position.array; for (let i = 1; i < a.length; i += 3) { a[i] -= dt * 1.2; if (a[i] < 0) a[i] = 5; } conf.geometry.attributes.position.needsUpdate = true;
        const h = figs[0]; bottle.position.set(h.rx + 0.3, 1.7 + Math.sin(t * 18) * 0.12 * (this.t < 2.5 ? 1 : 0), h.rz + 0.2); bottle.rotation.z = this.t < 2.5 ? Math.sin(t * 18) * 0.5 : -0.6;
        spray.visible = false;
        if (this.t > 2.5) for (const d of drops) { d.t -= dt; if (d.t <= 0) { d.t = 0.7 + Math.random() * 0.5; d.s.position.copy(bottle.position); d.s.position.y += 0.2; d.v = [0.8 + Math.random() * 1.5, 2 + Math.random() * 2, (Math.random() - 0.5) * 1.5]; } d.v[1] -= 6 * dt; d.s.position.x += d.v[0] * dt; d.s.position.y += d.v[1] * dt; d.s.position.z += d.v[2] * dt; }
        cam.position.set(Math.sin(t * 0.35) * 3.2, 2.2 + Math.sin(t * 0.7) * 0.3, 5.6 + Math.cos(t * 0.35) * 0.8); cam.lookAt(0, 1.2, 0.4);
      },
    };
  },

  // ===== FOTO OFICIAL: 2 filas (atrás de pie, adelante agachados), cuenta 3-2-1 y flash =====
  photo(sp) {
    base('#7fc4ff', 120);
    const club = sp.kit || {}, c0 = (club.colors && club.colors[0]) || '#e11d48', c1 = (club.colors && club.colors[1]) || '#ffffff';
    const grass = tex(256, 256, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#2f8f3a' : '#37a043'; c.fillRect(0, i * h / 8, w, h / 8); } });
    grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(6, 6);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: grass })); g.rotation.x = -Math.PI / 2; scene.add(g);
    const pts = []; for (let i = 0; i < 160; i++) pts.push([-24 + Math.random() * 48, 1 + (i % 6) * 0.9, -14 - (i % 6) * 1.1]);
    for (let r = 0; r < 6; r++) box(52, 0.9, 1.1, std('#59606b'), 0, 0.45 + r * 0.9, -14 - r * 1.1);
    const fansF = fans(pts, [c0, c1, c0, '#ffffff']);
    const figs = [], looks = sp.looks || [], order = [0, 1, 2, 3, 4];
    const pos = [[-1.1, -1.2], [0, -1.2], [1.1, -1.2], [-0.6, 0], [0.6, 0]]; // atrás 3 de pie, adelante 2 agachados
    order.forEach((i, k) => { const f = kitFig(club, lookFor(looks[i], (club.name || '') + i), [1, 4, 8, 6, 9][i], i === 0 ? '#f2c200' : false); f.rx = pos[k][0]; f.rz = pos[k][1]; f.rf = Math.PI / 2; f.front = k >= 3; figs.push(f); });
    let cup = null;
    if (sp.cup) { cup = cupModel(sp.design); cup.scale.setScalar(0.42); cup.position.set(0, 0.13, 0.75); scene.add(cup); }
    const ph = D.buildFigure({ jersey: '#333', jersey2: '#111', shorts: '#222', socks: '#111', pattern: 'liso', num: 0, crest: '', look: D.botLook(77) }); scene.add(ph.root); ph.rx = 2.3; ph.rz = 3.2; ph.rf = Math.atan2(-3.4, -2.3);
    const camBox = box(0.3, 0.22, 0.2, std('#111'), 2.05, 1.45, 2.85);
    const flashL = new THREE.PointLight('#ffffff', 0, 18); flashL.position.set(2, 1.8, 3); scene.add(flashL);
    let shot = false;
    return {
      update(dt, t) {
        fansF(t, 0.25);
        figs.forEach((f, i) => {
          D.animFig(f, fake(80 + i, 0, 0, 0), t, dt);
          if (f.front) { f.root.position.y = -0.36; f.legL.rotation.set(0, 0, -1.45); f.legR.rotation.set(0, 0, 1.2); f.tilt.rotation.z = -0.15; f.armL.rotation.z = -0.3; f.armR.rotation.z = 0.3; }
          else { f.armL.rotation.x = 0.6; f.armR.rotation.x = 0.6; f.armL.rotation.z = -0.9; f.armR.rotation.z = 0.9; } // brazos cruzados
          if (this.t > 3.3) { f.armR.rotation.z = 2.6; f.head.rotation.z = Math.sin(t * 6 + i) * 0.1; } // tras el flash: ¡saludan!
        });
        D.animFig(ph, fake(90, 0, 0, 0), t, dt); ph.armL.rotation.x = -1.4; ph.armR.rotation.x = -1.4;
        if (cup) cup.rotation.y = Math.sin(t) * 0.2;
        if (!shot && this.t >= 3.1) { shot = true; flashL.intensity = 30; try { if (sp.onSnap) { cam.position.set(0, 1.5, 5.6); cam.lookAt(0, 0.95, -0.5); D.renderer.render(scene, cam); sp.onSnap(D.renderer.domElement.toDataURL('image/jpeg', 0.88)); } } catch { /* */ } }
        flashL.intensity *= Math.pow(0.002, dt);
        const k = ease(this.t / 3);
        cam.position.set(-(1 - k) * 2.4, 1.5 + (1 - k) * 0.8, 5.6 + (1 - k) * 2); cam.lookAt(0, 0.95, -0.5);
      },
    };
  },

  // ===== DESFILE DE CAMPEONES: bus descubierto con la copa entre la hinchada =====
  parade(sp) {
    const b = BUILD.bus({ ...sp });
    const club = sp.kit || {}, looks = sp.looks || [];
    const figs = []; for (let i = 0; i < 5; i++) { const f = kitFig(club, lookFor(looks[i], (club.name || '') + i), [1, 4, 8, 6, 9][i], false); f.cel = i % 6; figs.push(f); }
    const cup = cupModel(sp.design); cup.scale.setScalar(0.55); scene.add(cup);
    const conf = (() => { const n = 500, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), cc = new THREE.Color(); for (let i = 0; i < n; i++) { pos[i * 3] = -30 + Math.random() * 40; pos[i * 3 + 1] = Math.random() * 12; pos[i * 3 + 2] = -6 + Math.random() * 12; cc.set(['#f5c542', '#ffffff', (club.colors && club.colors[0]) || '#e11d48'][i % 3]); col.set([cc.r, cc.g, cc.b], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.12, vertexColors: true })); scene.add(p); return p; })();
    let busRef = null; scene.traverse((o) => { if (!busRef && o.isGroup && o.children.length > 5) busRef = o; });
    return {
      update(dt, t) {
        b.update.call(this, dt, t);
        const bx = busRef ? busRef.position.x : 0;
        figs.forEach((f, i) => { f.rx = bx - 3 + i * 1.5; f.rz = 0.8; f.rf = Math.PI / 2; D.animFig(f, fake(70 + i, 8, 0, 0, f.cel), t, dt); f.root.position.y = 3.4 + Math.abs(Math.sin(t * 5 + i)) * 0.15; });
        cup.position.set(bx, 4.9 + Math.abs(Math.sin(t * 4)) * 0.3, 0.8); cup.rotation.y = t * 2;
        const a = conf.geometry.attributes.position.array; for (let i = 1; i < a.length; i += 3) { a[i] -= dt * 1.5; if (a[i] < 0) a[i] = 12; } conf.geometry.attributes.position.needsUpdate = true;
      },
    };
  },
};
