// SALIDA DE FIESTA: papelitos, humo de colores o fuegos artificiales cuando salen los equipos. Solo dibujo; se crea al empezar y se borra al terminar.
import * as THREE from '../../vendor/three.module.js';
import { WD } from '../sim/const.js';
const R = Math.random, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), U = new THREE.Vector3(1, 1, 1), C = new THREE.Color(); let X = null;
export function salidaFin() { if (!X) return; if (X.o.parent) X.o.parent.remove(X.o); X.o.geometry.dispose(); X.o.material.dispose(); if (X.o.dispose) X.o.dispose(); X = null; }
// kind: papel · humo · fuegos — cols: colores del equipo — x, z: por dónde salen — ancho: cañones a cada lado
export function salidaIni(scene, kind, cols, { lite = false, x = 0, z = -(WD - 5), ancho = 4 } = {}) {
  salidaFin(); if (!scene || !['papel', 'humo', 'fuegos'].includes(kind)) return; const P = [], pal = [cols[0], cols[1], '#ffffff', cols[0]];
  if (kind === 'papel') {
    const n = lite ? 120 : 280, o = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.17), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n); o.frustumCulled = false;
    for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; o.setColorAt(i, C.set(pal[i % 4])); P.push({ d: R() * 1.6, x: x + s * ancho, y: 0.3, z, vx: -s * (0.4 + R() * 3.4), vy: 6 + R() * 5.5, vz: (R() - 0.35) * 4, r: R() * 6, s: 3 + R() * 7 }); o.setMatrixAt(i, M.makeTranslation(0, -9, 0)); }
    scene.add(o); X = { kind, o, P, t: 0, fin: 9 }; return;
  }
  const humo = kind === 'humo', n = humo ? (lite ? 40 : 90) : (lite ? 200 : 460), g = new THREE.BufferGeometry(), A = (k, w) => { const a = new THREE.BufferAttribute(new Float32Array(n * w), w); g.setAttribute(k, a); return a; };
  const a = { p: A('position', 3), c: A('color', 3), q: A('q', 2) }; // q: tamaño y opacidad
  const mt = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: humo ? THREE.NormalBlending : THREE.AdditiveBlending, vertexColors: true,
    vertexShader: 'attribute vec2 q; varying vec3 vC; varying float vA; void main(){ vC=color; vA=q.y; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(' + (humo ? '420.' : '64.') + ', q.x*600./max(.5,-m.z)); }',
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float s=' + (humo ? 'smoothstep(1.,.1,d)*.36' : 'smoothstep(1.,0.,d)') + '; if(s*vA<.01) discard; gl_FragColor=vec4(vC,s*vA); }' });
  const o = new THREE.Points(g, mt); o.frustumCulled = false; o.renderOrder = 5; const B = humo ? 0 : 2 * Math.round(n / (lite ? 80 : 90)) + 1;
  for (let i = 0; i < n; i++) {
    if (humo) { const s = i % 2 ? 1 : -1; C.set(s > 0 ? cols[1] : cols[0]); P.push({ d: (i / n) * 3.4, x: x + s * (ancho + 0.2), y: 0.2, z: z - 0.6, vx: -s * (0.1 + R() * 0.5), vy: 1 + R() * 0.9, vz: (R() - 0.4) * 0.7, L: 2.6 + R() * 1.4 }); }
    else if (i % 2) { const s = i % 4 > 1 ? 1 : -1, l = i % 8 > 3 ? 3.4 : 0, w = R() * 6.283, v = R() * 0.75; C.set('#ffd27a').lerp(new THREE.Color(cols[s > 0 ? 1 : 0]), R() * 0.45); P.push({ d: R() * 1.1, ch: 1, x: x + s * (ancho + l), y: 0.15, z: z - 1.2, vx: Math.cos(w) * v, vy: 8 + R() * 3.5, vz: Math.sin(w) * v, L: 0.7 + R() * 0.45 }); } // chorros de chispas desde el pasto
    else { const k = i % B; if (!P['b' + k]) P['b' + k] = [x - 11 + 22 * ((k * 0.618) % 1), 6.4 + 2.6 * ((k * 0.37) % 1), -(WD + 1), 0.2 + k * 0.3]; const b = P['b' + k], u = R() * 2 - 1, w = R() * 6.283, v = (4.6 + R() * 1.6) * (i % 3 ? 1 : 0.55), h = Math.sqrt(1 - u * u); C.set(k % 3 === 2 ? '#ffe08a' : cols[k % 2]).lerp(new THREE.Color('#ffffff'), 0.25); P.push({ d: b[3], x: b[0], y: b[1], z: b[2], vx: Math.cos(w) * h * v, vy: u * v, vz: Math.sin(w) * h * v, L: 1.1 + R() * 0.6 }); }
    a.c.setXYZ(i, C.r, C.g, C.b); a.p.setXYZ(i, 0, -50, 0);
  }
  scene.add(o); X = { kind, o, P, a, t: 0, fin: humo ? 7.5 : 4.5 + B * 0.3 };
}
export function salidaFrame(dt) {
  if (!X) return; dt = Math.min(dt, 0.05); X.t += dt; if (X.t > X.fin) { salidaFin(); return; } const T = X.t;
  X.P.forEach((p, i) => {
    if (T < p.d) return; const e = T - p.d;
    if (X.kind === 'papel') { if (p.y > 0.03 || p.vy > 0) { const f = Math.exp(-2.1 * dt); p.vx = p.vx * f + Math.sin(T * 3 + p.r) * 0.9 * dt; p.vz *= f; p.vy = p.vy * Math.exp(-1.5 * dt) - 3.1 * dt; p.x += p.vx * dt; p.y = Math.max(0.02, p.y + p.vy * dt); p.z += p.vz * dt; p.r += p.s * dt; } const s = p.y > 0.03; E.set(s ? p.r : -Math.PI / 2, s ? p.r * 0.7 : 0, s ? p.r * 0.4 : p.s); X.o.setMatrixAt(i, M.compose(V.set(p.x, p.y, p.z), Q.setFromEuler(E), U)); return; }
    const u = e / p.L; if (u >= 1 && p.ch && T < 3) { const o = p.o; Object.assign(p, o); p.d = T; return; } if (p.ch && !p.o) p.o = { x: p.x, y: p.y, z: p.z, vx: p.vx, vy: p.vy, vz: p.vz }; if (u >= 1) { X.a.q.setXY(i, 0, 0); return; }
    if (X.kind === 'humo') { p.vy *= Math.exp(-0.35 * dt); p.x += (p.vx + Math.sin(e * 1.3 + i) * 0.25) * dt; p.y += p.vy * dt; p.z += p.vz * dt; X.a.q.setXY(i, 0.55 + 2 * Math.sqrt(u), Math.min(1, u * 9) * (1 - u) * 0.95); }
    else { const f = Math.exp(-1.7 * dt); p.vx *= f; p.vz *= f; p.vy = p.vy * f - 2.4 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; X.a.q.setXY(i, 0.42 * (1 - 0.5 * u), (1 - u) * (u > 0.6 ? 0.55 + 0.45 * Math.sin(e * 60 + i) : 1)); }
    X.a.p.setXYZ(i, p.x, p.y, p.z);
  });
  if (X.kind === 'papel') X.o.instanceMatrix.needsUpdate = true; else { X.a.p.needsUpdate = true; X.a.q.needsUpdate = true; }
}
