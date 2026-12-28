// FOTO COMPACTA: el estado del partido en números de 2 bytes en vez de texto. Pesa cerca de la tercera parte y siempre cabe en un solo paquete.
// Lo que casi nunca cambia (marcador, avisos, quién maneja a quién) va al final como texto, y solo lo que no está en cero.
const N16 = [0, 1, 2, 3, 4, 6, 7, 9, 10, 11, 12, 13, 14, 18], N8 = [5, 8, 15, 16, 19, 20], TAM = N16.length * 2 + N8.length;
const CERO = { gd: 0, gdt: 0, kc: 0, cel: undefined, gs: 0, res: undefined, pens: undefined, pk: -1, dg: 0, vr: 0, fs: 0, ou: -1, bs: [0, 0], ti: 0, sl: 0, rs: 0, gfx: 0, fg: 0, wt: 0 };
const MAGIA = 0xF7, lim = (v) => (v > 32767 ? 32767 : v < -32767 ? -32767 : v), num = (v) => typeof v === 'number' && Number.isFinite(v);
export function encFoto(s) { // null = algo no encaja: se manda como texto, igual que siempre
  const P = s.p, tail = {}, ctl = {}; if (!P || P.length > 40 || !s.b.every(num)) return null;
  for (const a of P) { for (const i of N16) if (!num(a[i])) return null; for (const i of N8) if (!Number.isInteger(a[i]) || a[i] < 0) return null; }
  for (const k in s) { if (k === 'p' || k === 'b' || k === 't' || k === 'ev') continue; const v = s[k], c = CERO[k]; if (v === undefined || v === null && c === undefined || v === c || (k === 'bs' && !v[0] && !v[1])) continue; tail[k] = v; }
  P.forEach((a, i) => { if (a[17] != null) ctl[i] = a[17]; }); tail.c = ctl;
  const T = new TextEncoder().encode(JSON.stringify(tail)), B = new Uint8Array(2 + 14 + P.length * TAM + T.length), D = new DataView(B.buffer); B[0] = MAGIA; B[1] = P.length; let o = 2;
  for (let i = 0; i < 6; i++, o += 2) D.setInt16(o, lim(Math.round(s.b[i] * 100))); D.setInt8(o++, s.b[6]); B[o++] = s.b[7];
  for (const a of P) { for (const i of N16) { let v = a[i]; if (i === 4 && Math.abs(v) > 300) v = Math.atan2(Math.sin(v), Math.cos(v)); D.setInt16(o, lim(Math.round(v * 100))); o += 2; } for (const i of N8) B[o++] = Math.min(255, a[i]); }
  B.set(T, o); return B.buffer;
}
export function decFoto(buf) {
  try {
    const B = new Uint8Array(buf), D = new DataView(buf), n = B[1]; if (B[0] !== MAGIA || n > 40) return null; let o = 2; const b = [], p = [];
    for (let i = 0; i < 6; i++, o += 2) b.push(D.getInt16(o) / 100); b.push(D.getInt8(o++)); b.push(B[o++]);
    for (let j = 0; j < n; j++) { const a = new Array(21); for (const i of N16) { a[i] = D.getInt16(o) / 100; o += 2; } for (const i of N8) a[i] = B[o++]; a[17] = null; p.push(a); }
    const t = JSON.parse(new TextDecoder().decode(B.subarray(o))), c = t.c || {}; delete t.c; for (const i in c) if (p[i]) p[i][17] = c[i];
    return { ...CERO, bs: [0, 0], ...t, t: 's', b, p, ev: [] };
  } catch { return null; }
}
