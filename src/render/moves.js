// Animaciones por contexto (etapa 7): qué golpe es, pie al balón, pies en el piso, caídas, cansancio y reacciones.
// Todo sale de lo que se ve (jugador y balón), así que el anfitrión y los invitados ven lo mismo sin mandar nada extra.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (q) => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
const L1 = 0.46, L2 = 0.47, HIP = 1.0;
export const KICK = { corto: 1, largo: 2, taco: 3, colocado: 4, fuerte: 5, punta: 6, estiron: 7, exterior: 8, raso: 9 };
// al empezar un golpe: mira cómo salió el balón y elige el gesto
export function pickKick(f, p, b) {
  f.kick = 0; f.mir = false; if (!b) return;
  const sp = Math.hypot(b.vx, b.vz), c = Math.cos(f.rf), s = Math.sin(f.rf), fw = sp > 0.5 ? (b.vx * c + b.vz * s) / sp : 1, lat = -(b.x - f.rx) * s + (b.z - f.rz) * c;
  f.mir = lat < -0.12; // el balón está del lado izquierdo: le pega con la zurda
  f.kick = sp < 5 ? KICK.estiron : fw < -0.35 ? KICK.taco : b.vy > 4.5 && sp < 24 ? KICK.largo : sp > 23 ? KICK.fuerte : sp > 16.5 ? (Math.abs(b.spin || 0) > 0.25 ? KICK.colocado : (p.i * 7 + Math.floor(sp * 10)) % 4 ? KICK.fuerte : KICK.punta) : fw < 0.72 && sp < 15 && ((-b.vx * s + b.vz * c) < 0) === f.mir ? KICK.exterior : sp > 10.5 ? KICK.raso : KICK.corto;
}
// devuelve la pose del golpe (pierna derecha; si es zurda se espeja después)
export function kickPose(k, at) {
  const q = clamp(at / 0.3, 0, 1), h = Math.min(1, 0.28 + q * 2.4), e = 1 - ss((q - 0.55) / 0.45) * 0.45;
  switch (k) {
    case 1: return { lR: (-0.55 + 1.15 * h) * e, kR: -0.75 * (1 - h) - 0.12, lL: 0.12, kL: -0.32, tz: -0.1, tx: 0.05, y: -0.05, aL: 0.5, aR: -0.35, el: 0.55, ry: -0.95, sp: 0.35, tw: 0.12 }; // con el interior, corto
    case 2: return { lR: -0.85 + 1.9 * h * e, kR: -1.35 * (1 - h) - 0.05, lL: 0.2, kL: -0.3, tz: 0.26, tx: 0.16, y: -0.05, aL: 0.95, aR: -0.75, el: 0.3, ry: -0.25, sp: 0.9, tw: 0.3 }; // largo: se echa atrás
    case 3: return { lR: 0.35 - 0.85 * h * e, kR: -0.25 - 1.15 * h, lL: 0.15, kL: -0.3, tz: -0.2, tx: 0, y: -0.05, aL: -0.4, aR: 0.55, el: 0.6, ry: 0, sp: 0.5, tw: -0.2 }; // taco
    case 4: return { lR: -0.8 + 1.85 * h * e, kR: -1.2 * (1 - h) - 0.1, lL: 0.2, kL: -0.34, tz: 0.1, tx: 0.2, y: -0.06, aL: 0.85, aR: -0.9, el: 0.35, ry: -0.75, sp: 1.0, tw: 0.4 }; // colocado
    case 5: return { lR: -1.0 + 2.25 * h * e, kR: -1.55 * (1 - h) - 0.04, lL: 0.05, kL: -0.25, tz: -0.12 + 0.34 * h, tx: 0.12, y: -0.03 + 0.07 * ss(q * 2) * (1 - ss(q * 2 - 1)), aL: 1.25, aR: -1.0, el: 0.3, ry: 0, sp: 0.85, tw: 0.5 }; // empeine, con todo
    case 6: return { lR: -0.5 + 1.5 * h * e, kR: -1.0 * (1 - h), lL: 0.05, kL: -0.3, tz: 0.06, tx: 0, y: -0.04, aL: 0.6, aR: -0.5, el: 0.7, ry: 0, sp: 0.35, tw: 0.15 }; // de punta, seco
    case 7: return { lR: 0.2 + 0.95 * Math.sin(q * Math.PI), kR: -0.25, lL: -0.3, kL: -0.75, tz: 0.05, tx: 0, y: -0.17, aL: -0.7, aR: 0.6, el: 0.5, ry: -0.3, sp: 0.8, tw: 0 }; // estira la pierna a quitarla
    case 8: return { lR: (-0.4 + 0.95 * h) * e, kR: -1.05 * (1 - h) - 0.2, lL: 0.1, kL: -0.36, tz: -0.06, tx: -0.1, y: -0.06, aL: 0.75, aR: -0.3, el: 0.6, ry: 0.75, sp: 0.7, tw: -0.22 }; // con el exterior, hacia afuera
    case 9: return { lR: (-0.8 + 1.6 * h) * e, kR: -1.15 * (1 - h) - 0.1, lL: 0.14, kL: -0.36, tz: -0.04, tx: 0.12, y: -0.06, aL: 0.8, aR: -0.6, el: 0.45, ry: -0.8, sp: 0.6, tw: 0.26 }; // pase raso y firme, con más recorrido
  }
  return null;
}
// EL OTRO PIE en pases y tiros: llega estirado, aguanta el peso con la rodilla y el cuerpo le pasa por encima; al final levanta el talón
export function plantLeg(o, at, v) { const q = clamp(at / 0.3, 0, 1), w = clamp(v / 5, 0.25, 1); o.lL += (0.42 - 0.95 * q) * w; o.kL += -0.34 * Math.sin(Math.PI * clamp(q * 1.25, 0, 1)) * (1 - 0.3 * w) - 0.3 * ss((q - 0.6) / 0.4) * w; o.kR -= 0.38 * ss((q - 0.62) / 0.38); return o; }
// espeja una pose completa (zurdo)
export function mirror(o) { [o.lL, o.lR] = [o.lR, o.lL]; [o.kL, o.kR] = [o.kR, o.kL]; [o.aL, o.aR] = [o.aR, o.aL]; [o.eL, o.eR] = [o.eR, o.eL]; return o; }
// PIE AL BALÓN: la pierna (cadera, rodilla) apunta de verdad al punto; w = cuánto manda
export function footTo(f, right, P, w, V) {
  const leg = right ? f.legR : f.legL, sh = leg.shin; if (!sh || w <= 0.01) return false;
  f.tilt.updateWorldMatrix(true, false); V.copy(P); f.tilt.worldToLocal(V);
  const x = V.x - 0.06, y = Math.min(-0.35, V.y - HIP + 0.05), z = V.z - leg.position.z; if (x < -0.75 || x > 1.0 || Math.abs(z) > 0.7) return false;
  const yy = Math.hypot(y, z), d = clamp(Math.hypot(x, yy), 0.45, 0.92), fi = Math.atan2(x, yy);
  const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), k = -(Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)));
  leg.rotation.z += (fi + a - leg.rotation.z) * w; sh.rotation.z += (k - sh.rotation.z) * w; leg.rotation.x += (-Math.atan2(z, -y) - leg.rotation.x) * w;
  return true;
}
// PIES EN EL PISO: cuánto bajar o subir el cuerpo para que el pie de apoyo toque el pasto
export function groundShift(lL, kL, lR, kR) {
  const h = (a, k) => HIP - L1 * Math.cos(a) - L2 * Math.cos(a + k), m = Math.min(h(lL, kL), h(lR, kR)) - 0.07;
  return clamp(-m, -0.2, 0.1);
}
// caída: hacia dónde y con qué forma (se decide al caer)
export function pickFall(f, p) { const v = Math.hypot(p.vx, p.vz), fw = v > 0.5 ? (p.vx * Math.cos(f.rf) + p.vz * Math.sin(f.rf)) / v : 0; f.fall = fw > 0.45 ? 0 : fw < -0.45 ? 1 : 2; f.fallS = p.i % 2 ? 1 : -1; f.fallV = v;
  const h = f.hint; f.hint = null; f.fallA = 0;
  if (h && performance.now() - h.at < 1200) { f.fallV = Math.max(v, h.v * 0.6); if (h.h === 'pie') { f.fall = h.v > 6 ? 3 : 4; f.fallA = f.fall === 3 ? clamp(0.12 + h.v * 0.022, 0.2, 0.5) : 0; } else if (h.h === 'cho') { f.fall = f.fall === 0 ? 0 : 1; f.fallA = 0.12; } } }
// arco del cuerpo en el aire cuando le barren las piernas (se suma aparte: la altura en el piso la corrige floorFix)
export const fallAir = (f, at) => { const T = 0.34, q = at / T; return f.fallA > 0 && q < 1 ? f.fallA * 4 * q * (1 - q) : 0; };
export function fallPose(f, at, t) {
  const q = ss(at / 0.26), m = Math.sin(t * 7) * 0.12 * clamp((at - 0.3) * 4, 0, 1), ro = f.fall === 0 && f.fallV > 5 ? 0.75 * f.fallS * ss((at - 0.16) / 0.22) * (1 - ss((at - 0.45) / 0.35)) : 0; // se ladea al deslizarse y se acomoda (nada de trompos)
  if (f.fall === 3) { // le barren las piernas corriendo: vuela de frente, cae de hombro, queda de costado y se agarra la canilla
    const fly = ss(at / 0.3), r3 = ss((at - 0.26) / 0.3), g = ss((at - 0.6) / 0.25), s = f.fallS;
    return { tz: -1.5 * fly + 0.1 * g, px: 0.4 * fly, py: -0.5 * fly, tx: 0.25 * s * fly * (1 - r3), ty: 0, ro: 1.25 * s * r3 * (1 - 0.45 * g), lL: 0.75 * fly - 0.3 * r3 + 0.6 * g + m, lR: -0.65 * fly + 0.6 * r3 + 0.9 * g - m, kL: -0.7 * fly - 0.7 * g, kR: -1.0 * fly - 0.6 * g, aL: 2.5 * fly - 1.1 * g, aR: 2.2 * fly - 1.0 * g, eL: 0.4 + 0.8 * g, eR: 0.6 + 0.7 * g };
  }
  if (f.fall === 4) { // lo enganchan casi parado: cae sentado y apoya las manos atrás
    const k = ss((at - 0.3) / 0.3); return { tz: 0.95 * q + 0.35 * k, px: -0.25 * q, py: -0.6 * q, tx: 0.12 * f.fallS * q, lL: 1.25 * q - 0.25 * k + m, lR: 0.95 * q - 0.2 * k, kL: -0.75 * q, kR: -1.15 * q, aL: -1.05 * q, aR: -0.95 * q, eL: 0.2, eR: 0.3 };
  }
  if (f.fall === 1) return { tz: 1.45 * q, px: -0.3 * q, py: -0.52 * q, tx: 0, lL: 0.7 * q + m, lR: 0.35 * q - m, kL: -1.0 * q, kR: -0.4 * q, aL: -1.0 * q, aR: -0.8 * q, eL: 0.6, eR: 0.4 }; // de espaldas
  if (f.fall === 2) return { tz: -0.25 * q, px: 0, py: -0.62 * q, tx: 1.4 * q * f.fallS, lL: 0.6 * q + m, lR: 0.95 * q - m, kL: -1.1 * q, kR: -1.5 * q, aL: 1.3 * q, aR: 0.9 * q, eL: 1.2, eR: 1.3 }; // de costado, se agarra la pierna
  return { tz: -1.45 * q, px: 0.35 * q, py: -0.5 * q, tx: 0, ty: 0, ro, lL: 0.3 * q + m, lR: -0.2 * q - m, kL: -0.5 * q, kR: -0.3 * q, aL: 2.4 * q, aR: 2.6 * q, eL: 0.7, eR: 0.5 }; // de frente; si iba rápido, se desliza
}
// después de barrerse: sentado de lado, apoya la mano, mete la pierna y sube; si fue falta, abre los brazos
export function slideUp(at) {
  const q = ss(at / 0.6), h = Math.sin(Math.min(1, at / 0.6) * Math.PI), i = ss((at - 0.62) / 0.2);
  return { tz: 1.05 * (1 - q) - 0.22 * h, tx: -0.22 * h, px: -0.1 * (1 - q), py: -0.42 * (1 - q), lL: 0.55 * (1 - q) + 0.7 * h, kL: -1.7 * (1 - q) - 0.35 * h, lR: 0.35 * (1 - q) - 0.2 * h, kR: -0.15 - 0.7 * h, aL: -1.3 * (1 - q) + 0.5 * i, aR: -0.8 * (1 - q) + 0.5 * i, eL: 0.2 + 0.6 * i, eR: 0.5 + 0.3 * i, ax: 0.75 * i };
}
// levantarse: apoya una rodilla y sube (at = tiempo desde que dejó el suelo)
export function risePose(at) { const q = ss(at / 0.42); return { w: 1 - ss((at - 0.16) / 0.3), lL: 1.35 * (1 - q * 0.5), kL: -1.5 * (1 - q * 0.4), lR: -0.15, kR: -1.35 * (1 - q), y: -0.42 * (1 - q), tz: -0.5 * (1 - q), aL: 0.8, aR: 0.35 }; }
// reacciones de brazos y cabeza (solo parado o trotando)
export const REACT = { lamento: 1.7, reclamo: 1.8, pide: 1.1, senala: 1.0, aplauso: 1.6, rodillas: 1.9 };
export function react(f, k) { if (!f || !REACT[k]) return; f.rk = k; f.rt = 0; }
export function reactPose(f, t, dt, v) {
  if (!f.rk) return; f.rt += dt; const T = REACT[f.rk], q = f.rt / T; if (q >= 1) { f.rk = null; return; }
  const w = Math.min(1, q * 7, (1 - q) * 5) * clamp(1.4 - v / 7, f.rk === 'pide' || f.rk === 'senala' ? 1 : 0.15, 1), mix = (o, a, x) => { o.rotation[a] += (x - o.rotation[a]) * w; }, L = f.armL, R = f.armR;
  if (f.rk === 'lamento') { mix(L, 'z', 2.55); mix(R, 'z', 2.55); mix(L, 'x', 0.35); mix(R, 'x', -0.35); if (L.fore) { mix(L.fore, 'z', 2.0); mix(R.fore, 'z', 2.0); } if (f.head) mix(f.head, 'z', -0.4 + Math.sin(t * 3) * 0.05); mix(f.chest, 'z', -0.12); }
  else if (f.rk === 'reclamo') { const s = Math.sin(t * 9) * 0.18; mix(L, 'z', 0.75 + s); mix(R, 'z', 0.75 + s); mix(L, 'x', 0.75); mix(R, 'x', -0.75); if (L.fore) { mix(L.fore, 'z', 0.75); mix(R.fore, 'z', 0.75); } if (f.head) mix(f.head, 'z', 0.12 + s * 0.4); }
  else if (f.rk === 'pide') { mix(R, 'z', 2.85 + Math.sin(t * 13) * 0.12); mix(R, 'x', -0.25 + Math.sin(t * 13) * 0.25); if (R.fore) mix(R.fore, 'z', 0.15); }
  else if (f.rk === 'senala') { mix(R, 'z', 1.55); mix(R, 'x', -0.1); if (R.fore) mix(R.fore, 'z', 0.05); }
  else if (f.rk === 'aplauso') { const s = Math.abs(Math.sin(t * 11)) * 0.35; mix(L, 'z', 1.9); mix(R, 'z', 1.9); mix(L, 'x', -0.05 + s); mix(R, 'x', 0.05 - s); if (L.fore) { mix(L.fore, 'z', 0.7); mix(R.fore, 'z', 0.7); } }
  else if (f.rk === 'rodillas') { mix(L, 'z', 0.75); mix(R, 'z', 0.75); if (L.fore) { mix(L.fore, 'z', 0.35); mix(R.fore, 'z', 0.35); } mix(f.tilt, 'z', -0.62); mix(f.legL, 'z', 0.78); mix(f.legR, 'z', 0.78); if (f.head) mix(f.head, 'z', 0.05); }
}
// nadie queda enterrado en el pasto: cuánto subir (o bajar, si está tendido) el cuerpo según su inclinación real
export function floorFix(rx, ry, rz, ty, lL, kL, lR, kR, lying) {
  const uy = Math.cos(rx) * Math.cos(rz) - Math.sin(rx) * Math.sin(ry) * Math.sin(rz), ux = Math.cos(rx) * Math.sin(rz) + Math.sin(rx) * Math.sin(ry) * Math.cos(rz), g = Math.sqrt(Math.max(0, 1 - uy * uy));
  let m = Math.min(0.95 * uy - 0.13 * g, 1.45 * uy - 0.15 * g, 1.9 * uy - 0.1 * g);
  for (const [a, k] of [[lL, kL], [lR, kR]]) m = Math.min(m, uy * (HIP - L1 * Math.cos(a)) + ux * L1 * Math.sin(a) - 0.06, uy * (HIP - L1 * Math.cos(a) - L2 * Math.cos(a + k)) + ux * (L1 * Math.sin(a) + L2 * Math.sin(a + k)) - 0.06);
  return lying ? -m : Math.max(ty, -m);
}

// PASOS CON APOYO REAL: cada pie se planta en el pasto, el cuerpo pasa por encima y luego el pie se recoge.
// Sirve en cualquier dirección (adelante, de espaldas, de lado) y también parado (pies quietos, el peso cambia de pierna).
const mixN = (a, b, k) => a + (b - a) * k;
export function gaitLen(v, side, back, run) { return clamp(0.75 + 0.27 * v, 0.9, 3) * (1 - 0.42 * side) * (1 - 0.3 * back) * (run === 2 ? 0.74 : run === 1 || run === 3 ? 1.07 : 1); } // metros por cada dos pasos
const GO = { lL: 0, kL: 0, lR: 0, kR: 0, xL: 0, xR: 0, pL: 0, pR: 0, y: 0 };
export function gait(th, vx, vz, C, T, legL, legR, down, turn, K, A) { // K: regate en curso (mueve los pies y la cadera) // T: inclinación y posición del cuerpo
  const V = Math.hypot(vx, vz), g = clamp(V / 0.8, 0, 1), cx = V > 0.01 ? vx / V : 1, cz = V > 0.01 ? vz / V : 0, D = clamp(0.64 - 0.042 * V, 0.3, 0.6), len = D * C, o = GO;
  const cX = Math.cos(T.rx), sX = Math.sin(T.rx), cZ = Math.cos(T.rz), sZ = Math.sin(T.rz), H = 0.972 - 0.02 * g - 0.0065 * V - down, bob = -Math.cos(2 * th) * (-0.02 + 0.007 * V) * g;
  o.y = H + bob - HIP * cZ * cX; const ry = T.ry || 0, cY = Math.cos(ry), sY = Math.sin(ry), mg = clamp(V / 1.5, 0, 1), hx = T.x - HIP * sZ, hz = T.z + sX * HIP * cZ;
  for (const s of [-1, 1]) {
    const leg = s < 0 ? legL : legR, z0 = leg.position.z; let p = th / (2 * Math.PI) - (s < 0 ? 0.5 : 0) + D / 2; p -= Math.floor(p); let d, y = 0.07, pit;
    if (p < D) { const k = p / D; d = len * (0.44 - k); const u = ss((k - 0.55) / 0.45); y += 0.085 * u * g; pit = (0.16 * (1 - ss(k / 0.25)) - 0.6 * u) * g; }
    else { const k = (p - D) / (1 - D), e = k * k * (3 - 2 * k), m = -0.5 * C * (1 - D); d = -0.56 * len + len * e + m * k * (2 * k * k - 3 * k + 1); y += 0.085 * (1 - k) * g + Math.sin(Math.PI * Math.pow(k, 0.8)) * ((0.05 + 0.042 * V) * g + 0.05 * turn * (1 - g)); pit = mixN(-0.6 - 0.05 * V, 0.16, ss((k - 0.15) / 0.8)) * g; }
    d *= g; const sp = s * mixN(0.13, 0.085, clamp(V / 5, 0, 1)); let px = hx * mg * 0.9 + d * cx + 0.03 * (1 - g) * s + sp * sY, pz = hz * mg * 0.6 + d * cz + sp * cY;
    if (K) { const F = s < 0 ? K.L : K.R; px += F[0] * cY + F[2] * sY; pz += -F[0] * sY + F[2] * cY; y += F[1]; pit -= F[1] * 0.9; }
    if (A) { // pie apoyado = clavado en el pasto aunque el cuerpo gire o frene (máximo 28 cm); en el aire vuelve a su sitio
      const q = s < 0 ? A.L : A.R, F = K ? (s < 0 ? K.L : K.R) : null, st = p < D * 0.92 && (!F || Math.hypot(F[0], F[1], F[2]) < 0.06), wx = A.x + px * A.c - pz * A.s, wz = A.z + px * A.s + pz * A.c;
      if (st) { if (!q.on) { q.on = 1; q.x = wx + q.cx; q.z = wz + q.cz; } q.cx = q.x - wx; q.cz = q.z - wz; const l = Math.hypot(q.cx, q.cz); if (l > 0.28) { q.cx *= 0.28 / l; q.cz *= 0.28 / l; q.x = wx + q.cx; q.z = wz + q.cz; } }
      else { q.on = 0; const e = Math.max(0, 1 - A.dt * 13); q.cx *= e; q.cz *= e; }
      px += q.cx * A.c + q.cz * A.s; pz += -q.cx * A.s + q.cz * A.c;
    }
    // cadera de esta pierna en el mundo del jugador, y objetivo visto desde el cuerpo inclinado
    const jx = -HIP * sZ * cY + z0 * sY, jz = HIP * sZ * sY + z0 * cY, ax = T.x + jx, ay = o.y + HIP * cZ * cX - jz * sX, az = T.z + HIP * cZ * sX + jz * cX, wx = px - ax, wy = y - ay, wz = pz - az, y1 = wy * cX + wz * sX, z1 = -wy * sX + wz * cX, x1 = wx * cY - z1 * sY, zl = wx * sY + z1 * cY, x = x1 * cZ + y1 * sZ, yl = Math.min(-0.3, -x1 * sZ + y1 * cZ);
    const yy = Math.hypot(yl, zl), q = clamp(Math.hypot(x, yy), 0.4, L1 + L2 - 0.004), a = Math.atan2(x, yy) + Math.acos(clamp((L1 * L1 + q * q - L2 * L2) / (2 * L1 * q), -1, 1)), kn = Math.acos(clamp((L1 * L1 + L2 * L2 - q * q) / (2 * L1 * L2), -1, 1)) - Math.PI, ab = -Math.atan2(zl, -yl);
    if (s < 0) { o.lL = a; o.kL = kn; o.xL = ab; o.pL = pit - T.rz - a - kn; } else { o.lR = a; o.kR = kn; o.xR = ab; o.pR = pit - T.rz - a - kn; }
  }
  return o;
}

// REGATES: cada uno es un recorrido continuo de pies, cadera, hombros, brazos y balón (nada de poses fijas).
// q: avance 0 a 1 · s: pie que trabaja (-1 izquierdo, 1 derecho) · d: lado hacia el que sale · v: variante
export const TRICK = { 4: { T: 0.4, tp: 0.15 }, 5: { T: 0.27, tp: 0.11 }, 6: { T: 0.55, tp: 0.15 }, 23: { T: 0.45, tp: 0.2 }, 24: { T: 0.2, tp: 0.07 } };
const bump = (q, a, c, b) => ss((q - a) / (c - a)) * (1 - ss((q - c) / (b - c))), K0 = () => ({ L: [0, 0, 0], R: [0, 0, 0], hx: 0, hy: 0, hz: 0, rx: 0, ry: 0, rz: 0, tw: 0, hd: 0, w: 0, aL: 0, aR: 0, eL: 0.6, eR: 0.6, oL: 0, oR: 0, bx: 0, bz: 0, s: 1 });
export function trick(st, q, s, d, v, fwd) {
  const o = K0(); q = clamp(q, 0, 1); o.s = s; const F = s < 0 ? o.L : o.R, G = s < 0 ? o.R : o.L, env = bump(q, 0, 0.45, 1.05);
  if (st === 23) { // bicicleta: el pie rodea el balón por delante y el cuerpo se va con él; después sale al otro lado
    const one = (A, s1, a, b, inv) => { const u = clamp((q - a) / (b - a), 0, 1), h = Math.sin(Math.PI * u), c = inv ? 1 - u : u; A[0] += 0.34 * h; A[1] += 0.26 * Math.pow(h, 0.8); A[2] += s1 * (-0.17 * Math.sin(Math.PI * clamp(c * 1.7, 0, 1)) * h + 0.36 * bump(c, 0.3, 0.72, 1.12) * Math.sqrt(h)); return h; };
    let h1, h2 = 0; if (v === 2) { h1 = one(F, s, 0, 0.56, false); h2 = one(G, -s, 0.46, 1, false); } else h1 = one(F, s, 0.04, 0.86, v === 1);
    const side = v === 2 ? bump(q, 0.05, 0.36, 0.62) - bump(q, 0.45, 0.8, 1.1) : v === 1 ? bump(q, 0, 0.3, 0.7) - 0.5 * bump(q, 0.5, 0.8, 1.1) : bump(q, 0.15, 0.6, 0.95) - 0.35 * bump(q, 0, 0.18, 0.4);
    o.hz = s * 0.13 * side; o.rx = s * 0.24 * side; o.tw = -s * 0.42 * side; o.hd = s * 0.25 * side; o.hy = 0.085 * env; o.rz = -0.12 * env;
    o.w = env; o.aL = 0.25 - s * 0.55 * side; o.aR = 0.25 + s * 0.55 * side; o.oL = 0.75 + 0.3 * s * side; o.oR = 0.75 - 0.3 * s * side; o.eL = o.eR = 0.7; o.bx = 0.05 * h1 + 0.05 * h2; o.bz = -s * 0.05 * side;
  } else if (st === 4) { // amague de cuerpo: paso largo a un lado con caída de hombro y vuelve
    const a = bump(q, 0, 0.42, 0.95), b = bump(q, 0.5, 0.82, 1.15), k = v === 1 ? 0.8 : 1;
    F[2] += s * 0.3 * k * a; F[0] += 0.12 * a; F[1] += 0.1 * bump(q, 0, 0.2, 0.42) + 0.08 * bump(q, 0.55, 0.75, 1);
    o.hz = s * (0.19 * k * a - 0.06 * b); o.rx = s * (0.26 * a - 0.2 * b); o.tw = s * (0.38 * a - 0.35 * b) * (v === 1 ? -1 : 1); o.hd = -s * 0.3 * a; o.hy = 0.13 * a + 0.04 * b; o.rz = -0.16 * a - 0.1 * b;
    o.w = env; o.aL = 0.3 + s * 0.6 * a; o.aR = 0.3 - s * 0.6 * a; o.oL = 0.55 + (s < 0 ? 0.1 : 0.55) * a; o.oR = 0.55 + (s > 0 ? 0.1 : 0.55) * a; o.eL = o.eR = 0.85; o.bz = s * 0.06 * a;
  } else if (st === 5) { // sale disparado: de lado (elástico o croqueta) o de frente (arrancón)
    const a = bump(q, 0, 0.4, 1.25), l = 1 - fwd, A = d < 0 ? o.L : o.R, B = d < 0 ? o.R : o.L, pre = bump(q, 0, 0.2, 0.45), out = bump(q, 0.25, 0.6, 1.1);
    if (v === 1) { B[2] += d * 0.2 * l * bump(q, 0, 0.32, 0.7); B[1] += 0.07 * pre; A[2] += d * 0.12 * l * out; A[1] += 0.08 * bump(q, 0.35, 0.6, 0.95); } // croqueta: de un pie al otro
    else { B[2] += (-d * 0.14 * pre + d * 0.26 * out) * l; B[1] += 0.1 * bump(q, 0, 0.35, 0.8); B[0] += 0.18 * a * l; A[2] += d * 0.14 * l * out; }
    o.hz = d * (0.13 * out - 0.05 * pre) * l; o.rx = d * (0.34 * out - 0.14 * pre) * l; o.tw = -d * 0.35 * (out - pre) * l; o.hd = -d * 0.2 * out * l; o.hy = (0.1 + 0.03 * fwd) * a; o.rz = -(0.12 + 0.24 * fwd) * a;
    o.w = a * (1 - 0.7 * fwd); o.aL = 0.2 - d * 0.5 * out; o.aR = 0.2 + d * 0.5 * out; o.oL = 0.5 + (d > 0 ? 0.6 : 0) * out; o.oR = 0.5 + (d < 0 ? 0.6 : 0) * out; o.eL = o.eR = 0.8;
    o.bz = d * (-0.12 * pre + 0.13 * out) * l * (v === 1 ? 0.6 : 1); o.bx = 0.1 * out * fwd;
  } else if (st === 6) { // ruleta: pisa el balón, gira sobre ese pie y lo arrastra con el otro
    const g = clamp((q - 0.1) / 0.84, 0, 1); o.ry = -s * Math.PI * 2 * (0.35 * g + 0.65 * ss(g));
    const p1 = bump(q, 0, 0.2, 0.44), p2 = bump(q, 0.4, 0.62, 0.9); F[0] += 0.3 * p1; F[1] += 0.2 * p1; G[0] += -0.05 * p2 + 0.18 * p2; G[1] += 0.19 * p2;
    o.hy = 0.1 * env; o.rz = -0.1 * env; o.rx = -s * 0.1 * env; o.tw = -s * (0.4 * bump(q, 0, 0.22, 0.6) - 0.3 * bump(q, 0.5, 0.8, 1.1)); o.hd = s * 0.55 * bump(q, 0.15, 0.5, 0.9);
    o.w = env; const c = bump(q, 0.1, 0.5, 0.95); o.aL = 0.2 + 0.2 * p1; o.aR = 0.2 + 0.2 * p2; o.oL = o.oR = 1.15 - 0.35 * c; o.eL = o.eR = 0.45 + 0.5 * c; o.bx = -0.3 * bump(q, 0.12, 0.42, 0.85); o.bz = s * 0.16 * bump(q, 0.2, 0.5, 0.85);
  } else { const a = bump(q, 0, 0.4, 1); o.hy = 0.03 * a; // toque de conducción: empeine, exterior o interior
    if (v === 1) { F[0] += 0.17 * a; F[1] += 0.05 * a; F[2] += s * 0.1 * a; o.fy = s * 0.7 * a; o.tw = -s * 0.2 * a; o.hz = s * 0.03 * a; }
    else if (v === 2) { F[0] += 0.19 * a; F[1] += 0.05 * a; F[2] -= s * 0.09 * a; o.fy = -s * 0.95 * a; o.tw = s * 0.16 * a; o.hz = -s * 0.02 * a; }
    else { F[0] += 0.24 * a; F[1] += 0.05 * a; o.fp = -0.4 * a; o.tw = -s * 0.22 * a; } }
  return o;
}

// RECIBIR UN PASE: se prepara antes de que llegue, la amortigua y levanta la cabeza. El gesto depende de cómo viene la pelota:
// 0 interior · 1 la pisa · 2 exterior · 3 orientado (la recibe ya girando) · 4 viene de atrás, mira por encima del hombro · 5 pase fuerte: frena y la mata
export const RECV = ['interior', 'pisada', 'exterior', 'orientado', 'de atrás', 'fuerte'], RT = 0.5;
export function receive(f, p, b, dt, o, lx, lz, dx, dz, v) {
  const Q = f.rcq || (f.rcq = { k: 0, s: 1, a: 0, u: 9, n: p.i | 0, own: -2, on: 0 }), c = Math.cos(f.rf), s = Math.sin(f.rf); f.rc = null; if (!b) return;
  const mine = b.owner === p.i, bv = Math.hypot(b.vx, b.vz); let a = 0;
  if (b.owner < 0 && b.y < 0.6 && bv > 2.5 && b.lastTouch !== p.i) { const near = -(dx * b.vx + dz * b.vz) / bv, miss = Math.abs(dx * b.vz - dz * b.vx) / bv, eta = near / bv;
    if (near > 0 && eta < 0.5 && miss < 1.1) { a = 1 - ss((eta - 0.1) / 0.36);
      if (!Q.on) { Q.on = 1; Q.n++; Q.s = lz < 0 ? -1 : 1; const fr = (b.vx * c + b.vz * s) / bv, la = (-b.vx * s + b.vz * c) / bv, z = Q.n % 3;
        Q.k = fr > 0.35 ? 4 : bv > 19 ? 5 : Math.abs(la) > 0.6 ? (v > 2.2 || z === 1 ? 3 : z ? 0 : 2) : v < 1.2 && bv < 10 && z ? 1 : z === 2 ? 2 : z ? 3 : 0;
        if (Q.k === 3 || (Q.k === 0 && Math.abs(la) > 0.6)) Q.s = la > 0 ? 1 : -1; } } } // de costado: con el pie más lejano
  if (mine && Q.own !== p.i && Q.on) { Q.u = 0; } else if (Q.u < RT) Q.u += dt; if (!mine && b.owner >= 0) { Q.u = 9; } Q.own = b.owner;
  Q.a += (a - Q.a) * Math.min(1, dt * 16); if (!mine && a === 0 && Q.a < 0.03) Q.on = 0; if (mine && Q.u >= RT) Q.on = 0;
  const take = mine && Q.u < RT, u = take ? Q.u / RT : 0, w = take ? 1 - ss((u - 0.5) / 0.5) : Q.a; if (w < 0.02 || !Q.on) return;
  const k = Q.s, F = k < 0 ? o.L : o.R, G = k < 0 ? o.R : o.L, hit = take ? bump(u, 0, 0.28, 0.85) : 0, go = take ? bump(u, 0.12, 0.5, 1.05) : 0, rc = take ? 1 - ss(u / 0.55) : Q.a, X = clamp(lx, -0.05, 0.45), Z = clamp(lz - k * 0.12, -0.35, 0.35);
  const R = { w, tw: 0, bx: 0, bz: 0, hy: 0, hz: 0, aL: 0.3, aR: 0.3, oL: 0.6, oR: 0.6, e: 0.6, yL: 0, yR: 0, pit: 0, k }, yaw = (q, z = k) => { if (z < 0) R.yL = -z * q; else R.yR = -z * q; };
  const arm = (near, far, on, of) => { if (k > 0) { R.aR = near; R.aL = far; R.oR = on; R.oL = of; } else { R.aL = near; R.aR = far; R.oL = on; R.oR = of; } };
  if (Q.k === 0) { F[0] += X * rc - 0.17 * hit; F[1] += 0.1 * rc + 0.04 * hit; F[2] += Z * rc; yaw(0.95 * w); arm(-0.35, 0.65, 0.35, 0.95); R.tw = k * 0.22 * w; R.bz = -0.1 * w; o.hy += 0.055 * w; }
  else if (Q.k === 1) { F[0] += (Math.max(0.2, X) - 0.04) * w - 0.12 * go; F[1] += 0.25 * w; F[2] += Z * w; R.pit = 0.45 * w; arm(0.1, 0.35, 0.75, 0.85); R.bz = 0.07 * w; o.hy += 0.05 * w; }
  else if (Q.k === 2) { F[0] += X * rc + 0.06 * go; F[1] += 0.09 * rc + 0.05 * go; F[2] += Z * rc + k * 0.2 * go; yaw(-0.75 * w); arm(0.45, -0.25, 0.9, 0.5); R.tw = -k * 0.25 * w; R.bx = k * 0.16 * (0.4 * w + go); o.hy += 0.06 * w; }
  else if (Q.k === 3) { F[0] += X * rc + 0.12 * go; F[1] += 0.1 * rc + 0.05 * hit; F[2] += Z * rc - k * 0.24 * go; yaw(1.05 * w); G[0] -= 0.08 * w; arm(-0.5, 0.75, 0.55, 1.05); R.tw = k * (0.42 * rc - 0.4 * go); R.bx = -k * 0.2 * go; o.hy += 0.075 * w; R.hz = -k * 0.4 * go; }
  else if (Q.k === 4) { F[0] += 0.3 * rc + 0.1 * hit; F[1] += 0.07 * rc; F[2] += Z * rc * 0.6; yaw(0.35 * w); arm(-0.55, 0.5, 0.75, 0.85); R.tw = -k * 0.45 * rc; R.hz = -k * 0.95 * rc; R.bz = -0.08 * w; o.hy += 0.05 * w; }
  else { const hop = take ? 0 : Math.sin(Math.PI * clamp(Q.a, 0, 1)) * 0.1; F[0] += X * rc - 0.22 * hit; F[1] += 0.12 * rc + hop; F[2] += Z * rc; G[0] += 0.12 * w; G[1] += hop; G[2] -= k * 0.1 * w; yaw(0.9 * w); arm(0.5, 0.55, 1.15, 1.2); R.e = 0.35; R.bz = -0.24 * w; o.hy += 0.06 * w + 0.1 * hit; }
  R.look = take ? ss((u - 0.35) / 0.3) * (1 - ss((u - 0.8) / 0.2)) : -Q.a; // antes mira la pelota; después levanta la cabeza
  f.rc = R; f.rcK = Q.k;
}
// PIES CON VIDA: lo que hacen los pies además de correr. Se suma a los pasos (gait) y es solo dibujo.
// Con balón: toca con cada paso, lo pisa cuando está parado, lo jala con la suela al retroceder o girar, y lo recorta en las curvas.
// Sin balón: retrocede con pasos vivos, rebota en la punta de los pies si la jugada está cerca y estira el pie para recibir.
const swing = (th, V, s) => { const D = clamp(0.64 - 0.042 * V, 0.3, 0.6); let p = th / (2 * Math.PI) - (s < 0 ? 0.5 : 0) + D / 2; p -= Math.floor(p); return p < D ? 0 : Math.sin(Math.PI * (p - D) / (1 - D)); };
export function footwork(f, p, b, th, v, vf, t, dt, shield) {
  const o = K0(), T = { L: o.L, R: o.R }, S = f.fw || (f.fw = { L: [0, 0, 0], R: [0, 0, 0], hy: 0, rz: 0, bx: 0, bz: 0, own: 0, pull: 0, side: 1, still: 0 });
  const c = Math.cos(f.rf), s = Math.sin(f.rf), dx = b ? b.x - f.rx : 9, dz = b ? b.z - f.rz : 9, lx = dx * c + dz * s, lz = -dx * s + dz * c, d = Math.hypot(lx, lz), own = !!b && b.owner === p.i && !b.hold && d < 1.6, side = (k) => (k < 0 ? T.L : T.R), turn = f.turnS || 0;
  const sL = swing(th, v, -1), sR = swing(th, v, 1), mv = clamp((v - 0.5) / 0.9, 0, 1); S.still += ((v < (shield ? 1.3 : 0.7) ? 1 : 0) - S.still) * Math.min(1, dt * 7); S.pull = Math.max(0, S.pull - dt); S.own = own ? S.own + dt : 0;
  receive(f, p, b, dt, o, lx, lz, dx, dz, v);
  if (own) {
    const bxl = clamp(lx, 0.1, 0.62), sole = (F, k, w, rx, rz) => { F[0] += (bxl - 0.06 + rx - F[0]) * w; F[1] += 0.25 * w; F[2] += (clamp(lz, -0.25, 0.25) - k * 0.12 + rz) * w; };
    // la jala: pisa el balón y lo trae hacia atrás; el otro pie da un saltito
    if (S.pull <= 0 && ((vf < -0.35 && v > 0.45) || (Math.abs(turn) > 4.2 && v > 0.7 && v < 6))) { S.pull = 0.4; S.side = vf < -0.35 ? -S.side : turn > 0 ? 1 : -1; }
    if (S.pull > 0) { const u = 1 - S.pull / 0.4, e = bump(u, 0, 0.3, 1.02), F = side(S.side), G = side(-S.side); sole(F, S.side, e, -0.34 * ss((u - 0.25) / 0.6), 0); G[1] += 0.09 * bump(u, 0.35, 0.62, 0.95); G[0] -= 0.1 * bump(u, 0.35, 0.7, 1); o.hy += 0.05 * e; o.rz += 0.1 * e; o.bx -= 0.12 * bump(u, 0.15, 0.6, 1.05); }
    else {
      // conduciendo: el pie que va en el aire llega hasta el balón; en curva lo recorta con el interior
      const r = clamp(lx - 0.28, 0, 0.42) * mv * (1 - 0.6 * clamp((v - 4.5) / 3, 0, 1)), cut = clamp(turn / 5, -1, 1) * mv;
      for (const k of [-1, 1]) { const F = side(k), h = k < 0 ? sL : sR, g = h * h; F[0] += g * (0.12 * mv + 0.45 * r); F[1] += g * 0.05 * mv; F[2] += g * (clamp(lz - k * 0.12, -0.2, 0.2) * 0.6 * mv + (k * cut < 0 ? 0.24 * cut : 0.12 * cut)); }
      o.hy += 0.03 * mv; if (!p.human) o.bx += 0.09 * mv * (Math.max(sL, sR) - 0.5);
      // parado con ella: la pisa y la mueve con la suela, luego dos toques con el otro pie
      const w = S.still * clamp((S.own - 0.25) / 0.3, 0, 1); if (w > 0.02) { const q = t * (shield ? 0.8 : 0.55) + p.i * 0.37, n = Math.floor(q), u = q - n, k = n % 2 ? 1 : -1, F = side(k), G = side(-k), e = bump(u, 0, 0.16, 0.62) > 0 ? Math.min(1, u / 0.12) * (1 - ss((u - 0.5) / 0.12)) : 0, rl = Math.sin(u * 4 * Math.PI) * 0.07 * e;
        sole(F, k, e * w, rl, k * rl * 0.6); o.bx += rl * w; o.bz += k * rl * 0.6 * w; for (const a of [0.64, 0.8]) { const z = bump(u, a, a + 0.07, a + 0.15) * w; G[0] += clamp(lx - 0.2, 0, 0.36) * z; G[1] += 0.06 * z; G[2] += (lz - (-k) * 0.12) * 0.6 * z; } o.hy += 0.045 * w; }
    }
  } else {
    if (vf < -0.6) { const w = clamp((-vf - 0.6) / 1.2, 0, 1); for (const k of [-1, 1]) { const F = side(k), h = k < 0 ? sL : sR; F[1] += 0.075 * h * w; F[2] += k * 0.07 * w; F[0] -= 0.07 * h * w; } o.hy += 0.055 * w; } // retrocede agachado, con pasos vivos
    if (b && !f.rc && b.owner < 0 && b.y < 0.5) { // la pelota le pasa cerca: abre el pie y lo amortigua
      const bv = Math.hypot(b.vx, b.vz), near = bv > 3 ? -(dx * b.vx + dz * b.vz) / bv : 0, miss = bv > 3 ? Math.abs(dx * b.vz - dz * b.vx) / bv : 9; if (near > 0 && near / bv < 0.34 && miss < 0.9) { const w = 1 - ss((near / bv - 0.08) / 0.26), k = lz < 0 ? -1 : 1, F = side(k); S.side = k; F[0] += clamp(lx, -0.1, 0.42) * w; F[1] += 0.1 * w; F[2] += clamp(lz - k * 0.12, -0.35, 0.35) * w; o.hy += 0.05 * w; o.rz += 0.06 * w; }
    }
    const w = S.still * (b && d < 11 ? clamp((11 - d) / 4, 0, 1) : 0); if (w > 0.02) { const a = Math.sin(t * 9.5 + p.i * 1.9), on = 0.45 + 0.55 * clamp(Math.sin(t * 0.8 + p.i * 2.3) * 2 + 0.6, 0, 1); T.L[1] += 0.055 * Math.max(0, a) * w * on; T.R[1] += 0.055 * Math.max(0, -a) * w * on; T.L[2] -= 0.05 * w; T.R[2] += 0.05 * w; o.hy += 0.04 * w; } // en la punta de los pies, listo para salir
  }
  const e = Math.min(1, dt * 24); for (const k of ['L', 'R']) for (let i = 0; i < 3; i++) S[k][i] += (T[k][i] - S[k][i]) * e; for (const k of ['hy', 'rz', 'bx', 'bz']) S[k] += (o[k] - S[k]) * Math.min(1, dt * 14);
  return S;
}
// suma los pies de un regate (toque) con los de la conducción
export function addFeet(K, S) { if (!K) return S; const A = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; return { ...K, L: A(K.L, S.L), R: A(K.R, S.R), hy: K.hy + S.hy }; }
