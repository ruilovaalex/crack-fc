// Animaciones por contexto (etapa 7): qué golpe es, pie al balón, pies en el piso, caídas, cansancio y reacciones.
// Todo sale de lo que se ve (jugador y balón), así que el anfitrión y los invitados ven lo mismo sin mandar nada extra.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (q) => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
const L1 = 0.46, L2 = 0.47, HIP = 1.0;
export const KICK = { corto: 1, largo: 2, taco: 3, colocado: 4, fuerte: 5, punta: 6, estiron: 7 };
// al empezar un golpe: mira cómo salió el balón y elige el gesto
export function pickKick(f, p, b) {
  f.kick = 0; f.mir = false; if (!b) return;
  const sp = Math.hypot(b.vx, b.vz), c = Math.cos(f.rf), s = Math.sin(f.rf), fw = sp > 0.5 ? (b.vx * c + b.vz * s) / sp : 1, lat = -(b.x - f.rx) * s + (b.z - f.rz) * c;
  f.mir = lat < -0.12; // el balón está del lado izquierdo: le pega con la zurda
  f.kick = sp < 5 ? KICK.estiron : fw < -0.35 ? KICK.taco : b.vy > 4.5 && sp < 24 ? KICK.largo : sp > 23 ? KICK.fuerte : sp > 16.5 ? (Math.abs(b.spin || 0) > 0.25 ? KICK.colocado : (p.i * 7 + Math.floor(sp * 10)) % 4 ? KICK.fuerte : KICK.punta) : KICK.corto;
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
  }
  return null;
}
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
  const q = ss(at / 0.26), m = Math.sin(t * 7) * 0.12 * clamp((at - 0.3) * 4, 0, 1), roll = f.fall === 0 && f.fallV > 5 ? ss((at - 0.18) / 0.5) * Math.PI * 2 * f.fallS : 0;
  if (f.fall === 3) { // le barren las piernas corriendo: vuela de frente, cae de hombro, rueda y se agarra la canilla
    const fly = ss(at / 0.3), r3 = ss((at - 0.26) / 0.42), g = ss((at - 0.6) / 0.25), s = f.fallS;
    return { tz: -1.5 * fly + 0.1 * g, px: 0.4 * fly, py: -0.5 * fly, tx: 0.25 * s * fly * (1 - r3), ty: r3 * Math.PI * 1.5 * s, lL: 0.75 * fly - 0.3 * r3 + 0.6 * g + m, lR: -0.65 * fly + 0.6 * r3 + 0.9 * g - m, kL: -0.7 * fly - 0.7 * g, kR: -1.0 * fly - 0.6 * g, aL: 2.5 * fly - 1.1 * g, aR: 2.2 * fly - 1.0 * g, eL: 0.4 + 0.8 * g, eR: 0.6 + 0.7 * g };
  }
  if (f.fall === 4) { // lo enganchan casi parado: cae sentado y apoya las manos atrás
    const k = ss((at - 0.3) / 0.3); return { tz: 0.95 * q + 0.35 * k, px: -0.25 * q, py: -0.6 * q, tx: 0.12 * f.fallS * q, lL: 1.25 * q - 0.25 * k + m, lR: 0.95 * q - 0.2 * k, kL: -0.75 * q, kR: -1.15 * q, aL: -1.05 * q, aR: -0.95 * q, eL: 0.2, eR: 0.3 };
  }
  if (f.fall === 1) return { tz: 1.45 * q, px: -0.3 * q, py: -0.52 * q, tx: 0, lL: 0.7 * q + m, lR: 0.35 * q - m, kL: -1.0 * q, kR: -0.4 * q, aL: -1.0 * q, aR: -0.8 * q, eL: 0.6, eR: 0.4 }; // de espaldas
  if (f.fall === 2) return { tz: -0.25 * q, px: 0, py: -0.62 * q, tx: 1.4 * q * f.fallS, lL: 0.6 * q + m, lR: 0.95 * q - m, kL: -1.1 * q, kR: -1.5 * q, aL: 1.3 * q, aR: 0.9 * q, eL: 1.2, eR: 1.3 }; // de costado, se agarra la pierna
  return { tz: -1.45 * q, px: 0.35 * q, py: -0.5 * q + Math.abs(Math.sin(roll / 2)) * 0.1, tx: 0, ty: roll, lL: 0.3 * q + m, lR: -0.2 * q - m, kL: -0.5 * q, kR: -0.3 * q, aL: 2.4 * q, aR: 2.6 * q, eL: 0.7, eR: 0.5 }; // de frente; si iba rápido, rueda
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
