// Movimiento del cuerpo por apoyos: los pies se plantan en el suelo, las manos van a un punto y la columna acompaña.
// Lo usan los festejos y las cinemáticas. Solo visual.
import * as THREE from '../../vendor/three.module.js';

const L1 = 0.46, L2 = 0.47, ANK = 0.071, A1 = 0.3, A2 = 0.3, HIP = 1.0, PI = Math.PI;
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e0 = new THREE.Euler(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4();
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
const cl = (x, a, b) => (x < a ? a : x > b ? b : x), sm = (a, b, x) => { const k = cl((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, fr = (x) => x - Math.floor(x);
const back = (k) => { k = cl(k, 0, 1) - 1; return 1 + 2.4 * k * k * k + 1.4 * k * k; }; // llega, se pasa un poquito y vuelve

// la rodilla no llega de golpe al tope: en los últimos centímetros la pierna se estira cada vez más despacio
export const blando = (d, m, s = 0.05) => (d > m - s ? m - s * Math.exp(-(d - m + s) / s) : d);

// cadera: desplazamiento desde la postura de pie y giro
function hips(f, x, y, z, rx = 0, ry = 0, rz = 0) {
  q0.setFromEuler(e0.set(rx, ry, rz, 'YXZ')); f.tilt.quaternion.copy(q0);
  f.tilt.position.set(x, HIP + y, z).sub(v0.set(0, HIP, 0).applyQuaternion(q0));
}
// pierna: la planta va a (x, y, z) del suelo; el tobillo mantiene el pie plano (o con la inclinación pedida)
function foot(f, s, x, y, z, pitch = 0, yaw = 0) {
  const leg = s < 0 ? f.legL : f.legR; q0.copy(f.tilt.quaternion).invert();
  v0.set(x, y + ANK, z).sub(f.tilt.position).applyQuaternion(q0); v0.x -= leg.position.x; v0.y -= leg.position.y; v0.z -= leg.position.z;
  const D = cl(blando(v0.length(), L1 + L2 - 0.002), 0.22, L1 + L2 - 0.002), b = Math.hypot(v0.y, v0.z);
  const kn = PI - Math.acos(cl((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1)), of = Math.acos(cl((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
  leg.rotation.set(Math.atan2(-v0.z, -v0.y), 0, Math.atan2(v0.x, b) + of); leg.shin.rotation.set(0, 0, -kn);
  if (leg.shin.foot) { q1.copy(f.tilt.quaternion).multiply(leg.quaternion).multiply(leg.shin.quaternion).invert(); leg.shin.foot.quaternion.copy(q1).multiply(q2.setFromEuler(e0.set(0, yaw, pitch, 'YXZ'))); }
}
const spine = (f, rx, ry, rz) => f.chest.rotation.set(rx, ry, rz);
const look = (f, rx, ry, rz) => f.head.rotation.set(rx, ry, rz);
// brazo: la mano va a (x adelante, y arriba, o hacia afuera) medido desde el hombro; el codo apunta hacia (px, py, po)
function hand(f, s, x, y, o, px = -0.5, py = -0.35, po = 0.8) {
  const arm = s < 0 ? f.armL : f.armR; v0.set(x, y, s * o); const D = cl(v0.length(), 0.14, A1 + A2 - 0.004);
  const e = PI - Math.acos(cl((A1 * A1 + A2 * A2 - D * D) / (2 * A1 * A2), -1, 1)); arm.fore.rotation.set(0, 0, e);
  const hx = A2 * Math.sin(e), hy = -(A1 + A2 * Math.cos(e));
  X.set(hx, hy, 0).normalize(); Y.set(0, -A1, 0).addScaledVector(X, A1 * X.y); if (Y.lengthSq() < 1e-6) Y.set(X.y, -X.x, 0); Y.normalize(); Z.crossVectors(X, Y); m0.makeBasis(X, Y, Z).transpose();
  X.copy(v0).normalize(); v1.set(px, py, s * po); Y.copy(v1).addScaledVector(X, -v1.dot(X)); if (Y.lengthSq() < 1e-6) Y.set(0, 0, s); Y.normalize(); Z.crossVectors(X, Y); m1.makeBasis(X, Y, Z).multiply(m0);
  arm.quaternion.setFromRotationMatrix(m1);
}
// brazo que gira en arco desde abajo (0) hasta arriba (PI), pasando por delante
const swing = (f, s, a, r = 0.56, o = 0.12) => hand(f, s, Math.sin(a) * r, -Math.cos(a) * r, o, -0.7, -0.2, 0.7);
const sway = (f, dx, dy, dz, yaw) => { f.body.position.set(dx, dy, dz); f.body.rotation.y = yaw; };

// carrera con apoyo real: d = metros recorridos
function run(f, d, v, bank = 0) {
  const st = cl(0.55 + v * 0.1, 0.6, 1.25), cyc = d / (st * 2.35), c2 = Math.cos(cyc * 4 * PI);
  hips(f, 0.02, -0.075 + 0.035 * c2, 0, bank, Math.sin(cyc * 2 * PI) * 0.16, -0.09 - v * 0.012);
  for (const s of [-1, 1]) {
    const p = fr(cyc + (s < 0 ? 0 : 0.5));
    if (p < 0.42) { const k = p / 0.42; foot(f, s, mix(st / 2, -st / 2, k), 0.07 * sm(0.75, 1, k), s * 0.075, mix(0.12, -0.55, sm(0.55, 1, k))); }
    else { const k = (p - 0.42) / 0.58, e = k * k * (3 - 2 * k); foot(f, s, mix(-st / 2, st / 2, e), 0.07 * (1 - k) + Math.sin(k * PI) * (0.2 + v * 0.035), s * 0.075, mix(-0.75, 0.12, sm(0.1, 0.9, k))); }
  }
  spine(f, -bank * 0.4, -Math.sin(cyc * 2 * PI) * 0.3, -0.02); return cyc;
}

// salto con impulso, vuelo y aterrizaje. u: 0..1.1
function hop(f, u, h, x = 0, tw = 0) {
  let y, lift = 0, tuck = 0; const T1 = 0.32, air = 0.5, T2 = T1 + air;
  if (u < T1) y = -0.24 * Math.sin(PI * Math.pow(u / T1, 0.8)); else if (u < T2) { const k = (u - T1) / air; lift = 4 * h * k * (1 - k); y = lift; tuck = Math.sin(k * PI); } else { const k = cl((u - T2) / 0.3, 0, 1); y = -0.19 * Math.sin(PI * Math.pow(k, 0.7)) * (1 - 0.25 * k); }
  const cr = Math.max(0, -y) / 0.24; hips(f, x - 0.05 * cr, y - 0.015, 0, 0, tw * 0.3 * tuck, -0.32 * cr + 0.06 * tuck);
  for (const s of [-1, 1]) foot(f, s, x + 0.02 - (s > 0 ? 0.24 : 0.05) * tuck, lift + (s > 0 ? 0.2 : 0.06) * tuck, s * (0.13 + 0.03 * tuck), -0.6 * tuck, -s * 0.2);
  spine(f, 0, tw * 0.35 * tuck, -0.22 * cr + 0.2 * tuck); look(f, 0, 0, 0.18 * cr + 0.12 * tuck); return { cr, tuck, up: sm(0.2, 0.42, u) * (1 - sm(0.86, 1.08, u)) };
}
function stand(f, T, w = 0) { // de pie, respirando y pasando el peso de una pierna a la otra
  const b = Math.sin(T * 1.9), z = Math.sin(T * 0.55) * 0.045 + w; hips(f, 0, -0.018 - Math.abs(z) * 0.12, z, -z * 0.9, z * 1.2, 0);
  foot(f, -1, 0.02, 0, -0.12, 0, 0.22); foot(f, 1, -0.02, 0, 0.12, 0, -0.22); spine(f, z * 1.2, -z, -0.015 + b * 0.018); look(f, -z * 0.5, Math.sin(T * 0.43 + 1) * 0.22, 0.02 - b * 0.012); return b;
}

const MOVES = {
  // 0 SALTO: se agacha, salta con el puño y cae amortiguando
  0(f, T, n) {
    const P = 1.12, i = Math.floor(T / P), u = T - i * P, h = [0.4, 0.26, 0.33][i % 3], sd = (i + n) % 2 ? 1 : -1, j = hop(f, u, h, 0, sd), a = mix(-0.55 * sm(0, 0.2, u), 2.85, j.up), pu = Math.sin(cl((u - 0.36) / 0.5, 0, 1) * PI * 3) * 0.14;
    swing(f, sd, a, 0.5 + 0.08 * j.up + pu * 0.5, 0.1); swing(f, -sd, i % 3 === 1 ? a * 0.96 : mix(-0.5 * sm(0, 0.2, u), 0.85, j.up), i % 3 === 1 ? 0.56 : 0.4, 0.16);
  },
  // 1 BAILE: paso de lado, caderas, hombros al revés y manos con ritmo
  1(f, T, n) {
    const b = T * 1.95 + n * 0.13, w = Math.sin(b * PI), aw = sm(-0.8, 0.8, w) * 2 - 1, bo = Math.abs(Math.cos(b * PI)), part = Math.floor(b / 8) % 2, tn = Math.sin(T * 0.8) * 0.55;
    sway(f, 0, 0, 0, tn); hips(f, -0.02, -0.07 - 0.05 * (1 - bo), aw * 0.115, -aw * 0.17, aw * 0.28, -0.05);
    for (const s of [-1, 1]) { const li = Math.max(0, -w * s); foot(f, s, 0.05 * s + 0.07 * li, li * 0.13, s * 0.17 - s * 0.05 * li, -0.35 * li, -s * 0.25); }
    spine(f, aw * 0.26, -aw * 0.42, -0.05 + 0.07 * Math.cos(b * PI * 2)); look(f, -aw * 0.12, aw * 0.12 + 0.1, 0.02 - 0.12 * Math.cos(b * PI * 2 + 0.6));
    if (part) for (const s of [-1, 1]) hand(f, s, 0.14 + 0.05 * w * s, 0.36 + 0.13 * Math.sin(b * PI * 2 + s), 0.12 + 0.14 * aw * s, -0.2, -0.3, 1);
    else for (const s of [-1, 1]) hand(f, s, 0.3 + 0.12 * w * s, -0.2 + 0.13 * w * s, -0.02 + 0.06 * bo, -0.5, -0.6, 0.8);
  },
  // 2 AVIONCITO: corre en círculo inclinándose hacia adentro
  2(f, T, n, o) {
    if (o.still) { const w = Math.sin(T * 1.7 + n); stand(f, T); hips(f, 0, -0.1, w * 0.07, w * 0.22, 0, -0.12); foot(f, -1, 0.03, 0, -0.2, 0, 0.3); foot(f, 1, -0.03, 0, 0.2, 0, -0.3); spine(f, w * 0.25, 0, -0.1); look(f, -w * 0.25, 0, 0.2); for (const s of [-1, 1]) hand(f, s, 0.04, 0.05 + 0.04 * Math.sin(T * 5 + s), 0.57, 0, -1, 0); return; }
    const v = 3.1 * sm(0, 0.5, T), d = Math.max(0, T - 0.25) * 3.1, R = 1.15, a = d / R; sway(f, R * Math.sin(a), 0, R * (1 - Math.cos(a)), -a);
    run(f, d, v, 0.3 * sm(0, 0.6, T)); look(f, -0.2, 0.1, 0.16); for (const s of [-1, 1]) hand(f, s, -0.03, 0.07 + 0.05 * Math.sin(T * 4.4 + s * 0.6), 0.57, 0, -1, 0);
  },
  // 3 DE RODILLAS: se desliza, abre los brazos y aprieta los puños
  3(f, T, n, o) {
    const k = sm(0, 0.32, T), sl = o.still ? 0 : 1.25 * (1 - Math.pow(1 - cl(T / 1.15, 0, 1), 3)), pu = T > 1.35 ? Math.max(0, Math.sin((T - 1.35) * 5.2)) : 0, w = Math.sin(T * 1.6 + n) * 0.05;
    sway(f, sl, 0, 0, 0); hips(f, -0.06 * k, mix(0, -0.475, k) - 0.02 * pu, w * 0.6, w, 0, mix(-0.2, 0.2, k) - 0.16 * pu);
    foot(f, -1, -0.5 * k, 0.12 * Math.sin(k * PI), -0.17); foot(f, 1, -0.47 * k, 0.12 * Math.sin(k * PI), 0.17); if (k > 0.5) for (const l of [f.legL, f.legR]) if (l.shin.foot) l.shin.foot.rotation.set(0, 0, -1.2 * (k - 0.5) * 2);
    spine(f, -w, w * 2, 0.24 * k - 0.4 * pu); look(f, 0, w * 2, 0.24 * k - 0.1 * pu);
    const op = back((T - 0.15) / 0.5); for (const s of [-1, 1]) hand(f, s, mix(mix(-0.1, 0.12, op), 0.24, pu), mix(mix(-0.5, 0.3, op), -0.12, pu) + 0.03 * Math.sin(T * 7 + s), mix(mix(0.1, 0.44, op), 0.12, pu), -0.4, -0.8, 0.6);
  },
  // 4 AL CIELO: beso a la mano y las dos arriba mirando al cielo
  4(f, T, n) {
    const P = 3.4, u = T % P, ki = sm(0, 0.3, u) * (1 - sm(0.62, 0.95, u)), up = back((u - 0.62) / 0.55) * (1 - sm(3, 3.4, u)), w = Math.sin(T * 1.3 + n) * 0.05;
    hips(f, 0.03 * up, -0.03 - 0.05 * ki, w, -w * 1.2, 0, -0.06 * ki + 0.05 * up); foot(f, -1, 0.11, 0, -0.12, 0, 0.2); foot(f, 1, -0.13, 0.035 * up, 0.13, -0.3 * up, -0.35);
    spine(f, w, 0.12 * ki, -0.12 * ki + 0.17 * up); look(f, 0, 0, -0.18 * ki + 0.42 * up);
    hand(f, 1, mix(mix(0.05, 0.16, ki), 0.12, up), mix(mix(-0.56, 0.16, ki), 0.55, up), mix(mix(0.1, -0.19, ki), 0.06, up), -0.3, -0.7, 0.7); hand(f, -1, mix(0.06, 0.1, up), mix(-0.55, 0.53, up), mix(0.1, 0.13, up), -0.3, -0.4, 0.9);
  },
  // 5 ROBOT: golpes secos que se clavan, con el torso trabado
  5(f, T, n) {
    const b = T * 2.6, i = Math.floor(b), k = back(sm(0, 0.38, b - i)), A = [[1, 0.3, 0.9, -0.9], [-1, 0.9, 0.9, 0], [1, -0.9, 0.3, 0.8], [-1, 0.9, -0.9, -0.5], [0, 0.2, 0.2, 0], [1, 1, 1, 0.6]], g = (j) => { const p = A[((i - 1 + n + 60) % 6)][j], c = A[(i + n + 60) % 6][j]; return p + (c - p) * k; }, w = g(0), sh = Math.sin(cl((b - i) * 2.6, 0, 1) * PI * 4) * 0.012 * (1 - k);
    hips(f, 0, -0.09, w * 0.06, 0, g(3) * 0.3, -0.03); foot(f, -1, 0.04 * w, Math.max(0, w) * 0.05, -0.16, 0, 0.1); foot(f, 1, -0.04 * w, Math.max(0, -w) * 0.05, 0.16, 0, -0.1);
    spine(f, sh, -g(3) * 0.75, 0.02); look(f, 0, g(3) * 0.9, 0); for (const [s, j] of [[-1, 1], [1, 2]]) { const a = g(j); hand(f, s, 0.3, -0.25 + 0.25 * a + sh * 2, 0.12, -0.3, -0.5 * a, 1); }
  },
  // 6 PALMAS arriba, 7 ABRAZADOS saltando, 8 BRAZOS CRUZADOS, 9 AGACHADO de foto, 10 LEVANTA LA COPA, 11 SALUDA, 12 DE PIE, 13 TRISTE, 14 PUÑO
  6(f, T, n) { const b = T * 1.9 + n * 0.07, c = Math.pow(0.5 + 0.5 * Math.cos(b * 2 * PI), 2), w = Math.sin(b * PI); stand(f, T, 0.05 * w); f.tilt.position.y -= 0.05 * c; foot(f, -1, 0.04, 0, -0.14, 0, 0.2); foot(f, 1, -0.04, 0, 0.14, 0, -0.2); spine(f, w * 0.1, 0, 0.08 - 0.07 * c); look(f, 0, w * 0.15, 0.12); for (const s of [-1, 1]) hand(f, s, 0.17, 0.42 - 0.03 * c, mix(0.2, -0.17, c), -0.2, -0.5, 1); },
  7(f, T, n, o) { const u = (T * 1.75) % 1, j = Math.max(0, Math.sin(u * 2 * PI)), c = Math.max(0, -Math.sin(u * 2 * PI)), w = Math.sin(T * 1.75 * PI) * 0.05; hips(f, 0, 0.13 * j - 0.09 * c - 0.02, w, -w, 0, -0.1 * c); for (const s of [-1, 1]) foot(f, s, 0.02 * s - 0.08 * j, 0.13 * j + 0.03 * j, s * 0.13, -0.5 * j, -s * 0.15); spine(f, w * 1.6, 0, -0.08 * c + 0.05); look(f, 0, Math.sin(T * 1.1 + n) * 0.35, 0.1 * j); const fr1 = (o.free || 0); for (const s of [-1, 1]) if (fr1 === s) swing(f, s, 2.5 + 0.35 * Math.sin(T * 11), 0.55, 0.16); else hand(f, s, 0.02, 0.05 - 0.04 * j, 0.5, -0.3, -1, 0.2); },
  8(f, T) { const b = stand(f, T); spine(f, 0, 0, 0.05 + b * 0.012); look(f, 0, Math.sin(T * 0.4) * 0.12, 0.05); hand(f, -1, 0.2, -0.24 + b * 0.006, -0.23, -0.25, -0.8, 0.75); hand(f, 1, 0.255, -0.27 + b * 0.006, -0.23, -0.25, -0.8, 0.75); },
  9(f, T, n) { const b = Math.sin(T * 1.9 + n), s = n % 2 ? 1 : -1; hips(f, -0.02, -0.46, 0, 0, s * 0.12, 0.02); foot(f, s, 0.36, 0, s * 0.15); foot(f, -s, -0.4, 0.02, -s * 0.12); const l = -s < 0 ? f.legL : f.legR; if (l.shin.foot) l.shin.foot.rotation.set(0, 0, 0.25); spine(f, 0, -s * 0.12, -0.1 + b * 0.015); look(f, 0, 0, 0.1); hand(f, s, 0.35, -0.42, 0.0, -0.2, -0.3, 1); hand(f, -s, 0.2, -0.47, 0.06, -0.5, -0.1, 1); },
  10(f, T, n) { const P = 1.25, i = Math.floor(T / P), u = T - i * P, j = hop(f, u * 1.12 / P * 1.0, 0.16, 0, 0), pu = i === 0 ? sm(0.25, 0.5, u) : 1 - 0.35 * Math.sin(cl(u / 0.35, 0, 1) * PI); for (const s of [-1, 1]) hand(f, s, mix(0.34, 0.14, pu), mix(-0.12, 0.53, pu), -0.05, -0.1, -0.5, 1); look(f, 0, 0, 0.3 * pu); spine(f, Math.sin(T * 2) * 0.06, Math.sin(T * 1.3 + n) * 0.2, 0.12 * pu - 0.15 * j.cr); },
  11(f, T, n) { stand(f, T); const w = Math.sin(T * 7 + n); spine(f, -0.07, 0.1, 0.03); hand(f, 1, 0.1, 0.42, 0.22 + 0.15 * w, -0.2, -0.6, 0.8); hand(f, -1, 0.05, -0.54, 0.11); look(f, 0.06, -0.1, 0.08); },
  12(f, T, n) { const b = stand(f, T); for (const s of [-1, 1]) hand(f, s, 0.06 + 0.015 * b, -0.555, 0.09 + 0.008 * b, -0.6, 0, 0.5); },
  13(f, T, n) { const b = stand(f, T); hips(f, -0.02, -0.05, 0, 0, 0, -0.1); foot(f, -1, 0.05, 0, -0.14, 0, 0.2); foot(f, 1, -0.05, 0, 0.14, 0, -0.2); spine(f, 0, 0, -0.26 + b * 0.02); look(f, 0, Math.sin(T * 0.8) * 0.22, -0.42); if (n % 2) for (const s of [-1, 1]) hand(f, s, 0.1, -0.42, 0.03, -0.5, 0, 1); else for (const s of [-1, 1]) hand(f, s, 0.03, 0.3, -0.11, 0.5, -0.1, 1); },
  14(f, T, n) { const P = 0.95, u = T % P, c = sm(0, 0.22, u) * (1 - sm(0.22, 0.42, u)), k = back((u - 0.2) / 0.25) * (1 - sm(0.65, 0.95, u)), s = n % 2 ? 1 : -1; hips(f, 0.03 * k, -0.06 - 0.1 * k, s * 0.04, 0, -s * 0.2 * k, -0.08); foot(f, -1, s < 0 ? -0.16 : 0.16, 0, -0.16, 0, 0.2); foot(f, 1, s < 0 ? 0.16 : -0.16, 0, 0.16, 0, -0.2); spine(f, 0, s * (0.3 * c - 0.3 * k), 0.08 * c - 0.16 * k); look(f, 0, 0, 0.1 * k); hand(f, s, mix(0.12, 0.27, k), mix(0.3, -0.06, k) + 0.1 * c, 0.06, -0.6, -0.6, 0.6); hand(f, -s, 0.12, -0.35, 0.12); },
  // 16 FOTÓGRAFO, 17 ABRAZADOS para la foto (side: lado con el brazo libre)
  16(f, T, n) { const b = stand(f, T); hips(f, 0, -0.07, 0, 0, 0, -0.06); foot(f, -1, 0.12, 0, -0.13, 0, 0.2); foot(f, 1, -0.12, 0, 0.13, 0, -0.2); spine(f, 0, 0, -0.05 + b * 0.006); look(f, 0, 0, -0.02); for (const s of [-1, 1]) hand(f, s, 0.29, 0.2, -0.1, -0.1, -1, 0.6); },
  17(f, T, n, o) { const b = stand(f, T); look(f, 0, 0, 0.05); for (const s of [-1, 1]) if (s === o.side) { if (s < 0) hand(f, s, 0.13, -0.42, -0.02, -0.7, 0, 0.9); else hand(f, s, 0.05, -0.55, 0.1); } else hand(f, s, -0.12, 0.03 + b * 0.004, 0.42, -0.4, -1, 0.3); },
  // 18 GIRO: corre el aire, gira en el salto y cae plantado con los brazos abajo
  18(f, T, n) {
    const u = T * 1.05, j = hop(f, Math.min(1.1, u), 0.5, 0, 0), e = sm(0.3, 0.84, u), k = sm(0.8, 0.95, u), b = Math.sin(T * 2.2) * 0.012; sway(f, 0, 0, 0, e * 2 * PI);
    if (k > 0) { hips(f, 0, -0.1 * k + b, 0, 0, 0, 0.05 * k); for (const s of [-1, 1]) foot(f, s, 0, 0, s * mix(0.14, 0.3, k), 0, -s * 0.35 * k); spine(f, 0, 0, 0.16 * k + b); look(f, 0, 0, 0.2 * k); }
    for (const s of [-1, 1]) hand(f, s, mix(mix(0.1, -0.02, j.up), -0.16, k), mix(mix(-0.5, 0.5, j.up), -0.5, k), mix(0.14, 0.26, k), -0.5, -0.2, 0.8);
  },
  // 19 ARQUERO: tensa el arco y suelta la flecha
  19(f, T, n) {
    const P = 2.1, u = T % P, dr = sm(0.15, 0.95, u) * (1 - sm(1.12, 1.18, u)), re = sm(1.12, 1.2, u) * (1 - sm(1.7, 2.1, u)); stand(f, T); hips(f, -0.04 * dr, -0.1, 0, 0, 0.75, 0.04 * dr); foot(f, -1, 0.24, 0, -0.1, 0, 0.15); foot(f, 1, -0.24, 0, 0.12, 0, -0.7);
    spine(f, 0, 0.35, 0.06 * dr); look(f, 0, -0.95, 0.12); hand(f, -1, 0.3, 0.2, 0.44, -0.2, -1, 0.3); hand(f, 1, mix(0.28, -0.02, dr) - 0.1 * re, 0.16, mix(-0.4, 0.06, dr) + 0.16 * re, -0.5, 0.2, 1);
  },
  // 20 BEBÉ: mece los brazos de lado a lado
  20(f, T, n) { const w = Math.sin(T * 3.1); stand(f, T); hips(f, 0, -0.05 - 0.02 * Math.abs(w), w * 0.07, -w * 0.1, w * 0.12, -0.02); foot(f, -1, 0.02, 0, -0.16, 0, 0.2); foot(f, 1, -0.02, 0, 0.16, 0, -0.2); spine(f, w * 0.16, w * 0.3, -0.06); look(f, -w * 0.08, w * 0.1, -0.28); hand(f, -1, 0.3, -0.2 + 0.05 * w, -0.14, -0.2, -0.8, 0.8); hand(f, 1, 0.24, -0.25 - 0.05 * w, -0.16, -0.2, -0.8, 0.8); },
  // 21 CORAZÓN con las manos sobre el pecho y luego arriba
  21(f, T, n) { const P = 3, u = T % P, k = back((u - 0.5) / 0.5) * (1 - sm(2.6, 3, u)), pu = Math.max(0, Math.sin(T * 7)) * 0.02; stand(f, T); spine(f, 0, 0, 0.02 + 0.1 * k); look(f, 0, 0, 0.18 * k); for (const s of [-1, 1]) hand(f, s, 0.28 + pu, mix(-0.12, 0.36, k), -0.15 + pu, -0.1, mix(-1, -0.4, k), 1); },
  // 22 REVERENCIA: un brazo a la barriga, saluda al público agachándose
  22(f, T, n) { const P = 2.6, u = T % P, k = sm(0.25, 0.85, u) * (1 - sm(1.4, 2.1, u)), s = Math.floor(T / P) % 2 ? -1 : 1; stand(f, T); hips(f, -0.12 * k, -0.06 * k, 0, 0, 0, -0.62 * k); foot(f, -s, 0.12, 0, -s * 0.12); foot(f, s, -0.16, 0, s * 0.14, 0, -s * 0.4); spine(f, 0, 0, -0.3 * k); look(f, 0, 0, -0.2 * k + 0.08); hand(f, s, mix(0.08, 0.2, k), mix(-0.5, -0.24, k), mix(0.12, -0.2, k), -0.3, -0.7, 0.8); hand(f, -s, mix(0.05, -0.12, k), mix(-0.5, 0.02, k), mix(0.14, 0.5, k), -0.4, -0.6, 0.6); },
  // ===== BRONCA (T = segundos de pelea) =====
  // 23 el que empieza, 24 el que responde
  23(f, T, n, o) {
    const me = o.b ? 1 : 0, bump = (a, b, c) => sm(a, b, T) * (1 - sm(b, c, T)), sh = me ? bump(1.62, 1.84, 2.15) : bump(0.92, 1.12, 1.45), hit = me ? bump(1.08, 1.24, 1.7) : bump(1.8, 1.96, 2.4), gr = sm(2.35, 2.65, T) * (1 - sm(3.75, 4.1, T)), he = sm(3.9, 4.3, T);
    const w = Math.sin(T * 13 + me * 2), tg = Math.sin(T * 7.5 + me * PI) * gr, yell = Math.max(0, Math.sin(T * 9 + me * 1.7)) * (1 - gr * 0.5), card = sm(me ? 5.35 : 4.7, me ? 5.6 : 4.95, T);
    hips(f, 0.05 + 0.12 * sh - 0.14 * hit + 0.05 * tg - 0.06 * he, -0.05 - 0.07 * sh - 0.05 * gr - 0.03 * hit, 0.03 * tg, 0.08 * tg, 0.12 * tg, -0.05 - 0.26 * sh + 0.36 * hit - 0.12 * gr + 0.05 * he);
    foot(f, -1, 0.14 + 0.1 * sh - 0.16 * hit, 0.05 * hit, -0.13, 0, 0.2); foot(f, 1, -0.16 - 0.05 * sh - 0.1 * hit + 0.12 * gr, 0, 0.14, -0.25 * sh, -0.3);
    spine(f, 0.1 * tg, 0.25 * tg, 0.08 - 0.12 * sh + 0.12 * hit + 0.05 * yell); look(f, 0, -0.1 * tg, -0.12 - 0.12 * yell + 0.25 * hit);
    for (const s of [-1, 1]) {
      let x = 0.02, y = -0.5 + 0.02 * w, z = 0.24; // brazos abiertos y pecho afuera
      x = mix(x, 0.52, sh); y = mix(y, -0.03, sh); z = mix(z, 0.12, sh); x = mix(x, 0.2, hit); y = mix(y, 0.1, hit); z = mix(z, 0.42, hit);
      x = mix(x, 0.4 + 0.05 * tg * s, gr); y = mix(y, -0.12 + 0.04 * w, gr); z = mix(z, 0.08, gr);
      const jab = Math.max(0, Math.sin(T * 8)) * 0.1; if (s > 0) { x = mix(x, 0.46 + jab, he * (1 - card)); y = mix(y, 0.08 + jab * 0.3, he * (1 - card)); z = mix(z, 0.05, he * (1 - card)); } else { x = mix(x, 0.22, he * (1 - card)); y = mix(y, -0.3, he * (1 - card)); }
      x = mix(x, me ? 0.12 : 0.05, card); y = mix(y, me ? -0.12 : 0.3, card); z = mix(z, me ? 0.42 : -0.1, card); // «¿y yo qué hice?» / manos a la cabeza
      hand(f, s, x, y, z, -0.4, -0.7, 0.7);
    }
  },
  24(f, T, n, o) { MOVES[23](f, T, n, { b: 1 }); },
  // 25 lo agarra por la espalda, 26 pide calma, 27 manos a la cabeza, 28 manos en la cintura mirando, 29 se ríe y señala
  25(f, T, n) { const w = Math.sin(T * 6 + n); hips(f, -0.08, -0.1, 0.02 * w, 0, 0.05 * w, 0.12); foot(f, -1, 0.16, 0, -0.17, 0, 0.2); foot(f, 1, -0.22, 0, 0.17, 0, -0.3); spine(f, 0, 0.08 * w, 0.02); look(f, 0.15, 0.25, 0); hand(f, -1, 0.44, -0.1, -0.08, -0.2, -0.6, 1); hand(f, 1, 0.42, -0.2, -0.06, -0.2, -0.6, 1); },
  26(f, T, n) { stand(f, T); hips(f, 0.03, -0.08, 0, 0, 0, -0.08); foot(f, -1, 0.12, 0, -0.14, 0, 0.2); foot(f, 1, -0.14, 0, 0.14, 0, -0.2); const w = Math.sin(T * 5 + n) * 0.07; spine(f, 0, 0, -0.03); look(f, 0, Math.sin(T * 1.7 + n) * 0.3, 0); for (const s of [-1, 1]) hand(f, s, 0.44, -0.1 + w, 0.12, -0.4, -0.5, 0.9); },
  27(f, T, n) { const b = stand(f, T); spine(f, 0, 0, 0.06); look(f, 0, Math.sin(T * 0.9 + n) * 0.2, 0.05); for (const s of [-1, 1]) hand(f, s, 0.03, 0.31 + b * 0.005, -0.1, -0.1, 0.1, 1); },
  28(f, T, n) { const b = stand(f, T); look(f, 0, Math.sin(T * 0.5 + n) * 0.15, 0); for (const s of [-1, 1]) hand(f, s, 0.03, -0.42 + b * 0.005, 0.0, -0.5, 0, 1); },
  29(f, T, n) { const h = Math.abs(Math.sin(T * 8 + n)) * 0.05, k = 0.5 + 0.5 * Math.sin(T * 0.9 + n); stand(f, T); hips(f, -0.05, -0.08 - h, 0, 0, 0, -0.18 * k); foot(f, -1, 0.06, 0, -0.14, 0, 0.2); foot(f, 1, -0.06, 0, 0.14, 0, -0.2); spine(f, 0, 0, -0.1 * k + h); look(f, 0, 0, 0.12 * k); hand(f, 1, 0.5, 0.06 + h, 0.06, -0.4, -0.6, 0.6); hand(f, -1, 0.17, -0.3 + h, -0.12, -0.3, -0.7, 0.8); },
  // 30 ABRAZO apretado, 31 ÁRBITRO: pita, separa y muestra, 32 mano al oído y dibuja la pantalla del VAR, 33 reclama a los gritos
  30(f, T, n) { const w = Math.sin(T * 2.2 + n) * 0.05; stand(f, T); hips(f, 0.05, -0.03, w, -w, 0, -0.07); foot(f, -1, 0.03, 0, -0.11); foot(f, 1, -0.05, n % 2 ? 0.05 : 0, 0.11, n % 2 ? -0.4 : 0); spine(f, w, 0, -0.05); look(f, 0.2 * (n % 2 ? 1 : -1), 0.2, 0.05); hand(f, -1, 0.4, 0.05, -0.12, -0.1, -0.5, 1); hand(f, 1, 0.38, -0.1, -0.1, -0.1, -0.5, 1); },
  31(f, T, n) { const wh = 1 - sm(1.7, 2.1, T), sp = sm(2.1, 2.5, T) * (1 - sm(4.1, 4.4, T)), c = sm(4.4, 4.7, T); stand(f, T); foot(f, -1, 0.1, 0, -0.15, 0, 0.2); foot(f, 1, -0.1, 0, 0.15, 0, -0.2); spine(f, 0, 0, 0.05 * wh); look(f, 0, 0, 0.02); hand(f, 1, mix(mix(0.05, 0.2, wh), 0.12, c), mix(mix(mix(-0.5, 0.17, wh), 0.02, sp), 0.57, c), mix(mix(mix(0.1, -0.2, wh), 0.54, sp), 0.06, c), -0.4, -0.7, 0.7); hand(f, -1, mix(0.06, 0.14, c), mix(mix(-0.5, 0.02, sp), -0.3, c), mix(0.12, 0.54, sp), -0.4, -0.7, 0.7); },
  32(f, T, n) { const k = sm(1.5, 1.8, T), a = (T - 1.8) * 4.2, q = k * (T > 1.8 && a < 2 * PI ? 1 : 0); stand(f, T); look(f, 0.1 * (1 - k), 0.15 * (1 - k), 0); hand(f, 1, mix(0.06, 0.44, k), mix(0.24, 0.05 + 0.18 * Math.sin(a) * q, k), mix(-0.02, 0.05 + 0.2 * Math.cos(a) * q, k), -0.4, -0.5, 0.9); hand(f, -1, mix(0.05, 0.44, k), mix(-0.5, 0.05 + 0.18 * Math.sin(a) * q, k), mix(0.12, 0.05 + 0.2 * Math.cos(a) * q, k), -0.4, -0.6, 0.9); },
  33(f, T, n) { const w = Math.sin(T * 6), j = Math.max(0, Math.sin(T * 9)) * 0.1, c = sm(3.1, 3.4, T); stand(f, T); hips(f, 0.05 * (1 - c), -0.05, 0.03 * w * (1 - c), 0, 0.1 * w * (1 - c), -0.1 * (1 - c)); foot(f, -1, 0.12, 0, -0.14, 0, 0.2); foot(f, 1, -0.12, 0, 0.14, 0, -0.3); spine(f, 0, 0.1 * w * (1 - c), -0.02); look(f, 0, 0, -0.08 - j + 0.2 * c); hand(f, 1, mix(0.42 + j, 0.03, c), mix(0.12 + j, 0.3, c), mix(0.08, -0.1, c), -0.4, -0.6, 0.8); hand(f, -1, mix(0.2, 0.03, c), mix(-0.15 + 0.1 * w, 0.3, c), mix(0.4, -0.1, c), -0.4, -0.6, 0.8); },
  // 34 CAÍDO de espaldas sobándose, 35 sentado en el pasto (derrota), 36 mano en el pecho (himno), 37 sentado en la banca, 38 da la mano
  34(f, T, n) { const w = Math.sin(T * 3); hips(f, -0.1, -0.86, 0, 0, 0, 1.42); foot(f, -1, 0.75, 0.02, -0.16); foot(f, 1, 0.55 + 0.05 * w, 0.02, 0.15); f.legR.shin.foot && f.legR.shin.foot.rotation.set(0, 0, 0.4); spine(f, 0, 0, -0.15); look(f, 0, 0.3 * w, -0.3); hand(f, -1, 0.05, 0.35, 0.1); hand(f, 1, 0.3, 0.2, -0.1); },
  35(f, T, n) { const b = Math.sin(T * 1.5 + n) * 0.012; hips(f, -0.12, -0.87, 0, 0, 0, 0.1); foot(f, -1, 0.42, 0, -0.2, 0, 0.1); foot(f, 1, 0.5, 0, 0.18, 0, -0.1); spine(f, 0, 0, -0.42 + b); look(f, 0, Math.sin(T * 0.5 + n) * 0.15, -0.45); if (n % 2) for (const s of [-1, 1]) hand(f, s, 0.18, 0.18, -0.1, -0.1, -0.5, 1); else for (const s of [-1, 1]) hand(f, s, 0.45, -0.2, 0.0, -0.3, -0.6, 0.8); },
  36(f, T, n) { const b = stand(f, T); look(f, 0, Math.sin(T * 0.3 + n) * 0.06, 0.1); spine(f, 0, 0, 0.05 + b * 0.01); hand(f, 1, 0.2, -0.13 + b * 0.004, -0.27, -0.3, -0.8, 0.7); hand(f, -1, 0.05, -0.555, 0.09, -0.6, 0, 0.5); },
  37(f, T, n) { const b = Math.sin(T * 1.7 + n) * 0.012, k = n % 3; hips(f, -0.02, -0.5, 0, 0, 0, k === 1 ? 0.12 : -0.15); foot(f, -1, 0.42, 0, -0.17, 0, 0.1); foot(f, 1, 0.38 + (k === 2 ? 0.02 * Math.sin(T * 9) : 0), 0, 0.17, 0, -0.1); spine(f, 0, 0, (k === 1 ? 0.05 : -0.22) + b); look(f, 0, Math.sin(T * 0.6 + n) * 0.25, k === 1 ? 0.05 : 0.15); if (k === 0) for (const s of [-1, 1]) hand(f, s, 0.36, -0.36, -0.08, -0.2, -0.5, 1); else if (k === 1) for (const s of [-1, 1]) hand(f, s, 0.3, -0.45, 0.03, -0.4, -0.4, 0.9); else for (const s of [-1, 1]) hand(f, s, 0.44, -0.62, 0.02, -0.4, -0.2, 0.9); },
  38(f, T, n) { const k = sm(0.6, 1.1, T) * (1 - sm(2.6, 3, T)), sh = Math.sin(T * 9) * 0.03 * k; stand(f, T); hips(f, 0.05 * k, -0.03, 0, 0, 0, -0.06 * k); foot(f, -1, 0.1 * k, 0, -0.12); foot(f, 1, -0.1 * k, 0, 0.12); look(f, 0, 0, -0.02); hand(f, 1, mix(0.05, 0.47, k), mix(-0.55, -0.22 + sh, k), mix(0.1, -0.02, k), -0.5, -0.6, 0.6); hand(f, -1, 0.05, -0.55, 0.1); },
  // 39 CORRO: abrazados en ronda, inclinados al centro
  39(f, T, n) { const w = Math.sin(T * 5 + n) * 0.012; stand(f, T); hips(f, -0.1, -0.06, 0, 0, 0, -0.3 + w); foot(f, -1, -0.12, 0, -0.17, 0, 0.2); foot(f, 1, -0.16, 0, 0.17, 0, -0.2); spine(f, 0, 0, -0.16); look(f, 0, Math.sin(T * 1.3 + n * 2) * 0.35, 0.12); for (const s of [-1, 1]) hand(f, s, 0.2, 0.0 + w, 0.36, -0.2, -0.9, 0.5); },
  // 15 HABLA: gestos suaves con las manos (entrevista, presentador)
  15(f, T, n, o) { const b = stand(f, T), g = (k) => 0.5 + 0.5 * Math.sin(T * k + n); look(f, Math.sin(T * 1.7) * 0.05, Math.sin(T * 0.8 + n) * 0.28, 0.03 + Math.sin(T * 2.9) * 0.05); spine(f, 0, Math.sin(T * 0.8 + n) * 0.1, -0.03 + b * 0.015); hand(f, 1, 0.24 + 0.1 * g(2.1), -0.3 + 0.18 * g(2.7), 0.02 + 0.14 * g(1.7), -0.6, -0.6, 0.6); if (o.mic) hand(f, -1, 0.2, 0.1, -0.12, -0.3, -0.9, 0.6); else hand(f, -1, 0.2 + 0.07 * g(1.9), -0.36 + 0.1 * g(2.3), 0.04, -0.6, -0.6, 0.6); },
};
export const MOVE_N = Object.keys(MOVES).length;
export function resetJoints(f) { f.body.position.set(0, 0, 0); f.body.rotation.y = 0; f.chest.rotation.set(0, 0, 0); for (const l of [f.legL, f.legR]) { l.rotation.set(0, 0, 0); if (l.shin.foot) l.shin.foot.rotation.set(0, 0, 0); } for (const a of [f.armL, f.armR]) a.rotation.set(0, 0, 0); f.head.rotation.x = 0; f.head.rotation.y = 0; }

// en un gol, cada festejo tiene un remate propio: primero la seña elegida y después otra que le queda bien (así no se queda congelado)
export const FINALE = { 0: 14, 1: 6, 2: 0, 3: 4, 4: 21, 5: 1, 6: 0, 8: 14, 11: 6, 14: 0, 18: 14, 19: 11, 20: 21, 21: 4, 22: 11 };
export function festKind(kind, T) { const b = FINALE[kind]; return b == null || T < 2.4 ? kind : b; }
// festejo: T = segundos desde que empezó. Si se está moviendo, corre festejando.
export function celebrate(f, kind, T, n, v, dt, o = {}) {
  resetJoints(f); n = n | 0; const S = T * (0.94 + (n * 37 % 10) * 0.012) + (o.off || 0);
  if (v > 1.1) {
    f.cd = (f.cd || 0) + v * dt; const cyc = run(f, f.cd, v), w = Math.sin(cyc * 2 * PI); look(f, 0, 0, 0.16);
    if (kind === 2) for (const s of [-1, 1]) hand(f, s, -0.04, 0.06 + 0.06 * Math.sin(S * 4 + s), 0.56, 0, -1, 0);
    else if (n % 2) { swing(f, 1, 2.75 + 0.18 * w, 0.56, 0.12); hand(f, -1, 0.2 + 0.16 * w, -0.3, 0.06, -0.8, -0.4, 0.3); }
    else for (const s of [-1, 1]) hand(f, s, 0.1, 0.36 + 0.06 * w * s, 0.36, -0.3, -0.7, 0.5);
    f.celT0 = T;
  } else (MOVES[kind] || MOVES[0])(f, Math.max(0, S - (f.celT0 || 0)), n, o);
  // inercia: el pecho y la cabeza se quedan atrás cuando el cuerpo sube, baja o frena
  const y = f.tilt.position.y, d = Math.max(dt, 1e-3), r = f.spr || (f.spr = { y, x: 0, v: 0 }), vy = cl((y - r.y) / d, -4, 4); r.y = y;
  const h = Math.min(dt, 0.033); r.v += ((-vy * 0.055 - r.x) * 190 - r.v * 15) * h; r.x = cl(r.x + r.v * h, -0.3, 0.3);
  if (kind !== 5) { f.chest.rotation.z += r.x * 0.6; f.head.rotation.z += r.x * 0.8; }
}

// gesto con tiempo propio (escenas del partido)
export function act(f, kind, T, n, o = {}) { resetJoints(f); (MOVES[kind] || MOVES[12])(f, Math.max(0, T), n | 0, o); }

// mezcla entre animaciones distintas: guarda la postura y la lleva a la nueva sin saltos
const list = (f) => f.jl || (f.jl = [f.tilt, f.chest, f.head, f.legL, f.legR, f.legL.shin, f.legR.shin, f.legL.shin.foot, f.legR.shin.foot, f.armL, f.armR, f.armL.fore, f.armR.fore].filter(Boolean));
export function grab(f) { const J = list(f), s = f.jsn || (f.jsn = { q: J.map(() => new THREE.Quaternion()), p: new THREE.Vector3(), b: new THREE.Vector3(), y: 0 }); J.forEach((j, i) => s.q[i].copy(j.quaternion)); s.p.copy(f.tilt.position); s.b.copy(f.body.position); s.y = f.body.rotation.y; }
const fa = new THREE.Vector3(), fb = new THREE.Vector3();
export function fade(f, k) { const s = f.jfr; if (!s) return; const e = k * k * (3 - 2 * k); fa.set(0, 1, 0).applyQuaternion(s.q[0]).add(s.p); fb.set(0, 1, 0).applyQuaternion(f.tilt.quaternion).add(f.tilt.position); list(f).forEach((j, i) => { q0.copy(s.q[i]).slerp(j.quaternion, e); j.quaternion.copy(q0); }); f.tilt.position.copy(fa.lerp(fb, e)).sub(fb.set(0, 1, 0).applyQuaternion(f.tilt.quaternion)); /* gira alrededor de la cadera: así no atraviesa el pasto */ f.body.position.lerpVectors(s.b, f.body.position, e); let d = f.body.rotation.y - s.y; d = Math.atan2(Math.sin(d), Math.cos(d)); f.body.rotation.y = s.y + d * e; }
const tope = (q, s) => { if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); if (q.z * s < 0.012) { q.z = 0.012 * s; q.normalize(); } };
export function rodillas(f) { if (f.legL.shin) { tope(f.legL.shin.quaternion, -1); tope(f.legR.shin.quaternion, -1); } if (f.armL.fore) { tope(f.armL.fore.quaternion, 1); tope(f.armR.fore.quaternion, 1); } }
export function startFade(f) { if (!f.jsn) return; f.jfr = { q: f.jsn.q.map((q) => q.clone()), p: f.jsn.p.clone(), b: f.jsn.b.clone(), y: f.jsn.y }; f.fadeT = 0; }
