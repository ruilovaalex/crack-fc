// RELEVO DE ANFITRIÓN: el que manda reparte una copia completa del partido cada segundo.
// Si se cae, uno de los invitados la abre en una sala de relevo y el partido sigue desde ahí.
// El resultado queda guardado en las PCs de los amigos hasta que el dueño del club lo registre en su carrera.
import { createMatch } from '../sim/match.js';
import { setFlip, sideFlip } from '../sim/const.js';

export const LIVE_KEY = 'crackfc.live'; // en la PC del dueño: qué partido quedó en juego
export const PEND_KEY = 'crackfc.pend'; // en la PC de los amigos: resultado por entregar
export const RELAY_MAX = 2; // con 3 jugadores solo puede haber dos relevos seguidos
export const relayRoom = (code, n) => code + 'relevo' + n;

const SKIP = new Set(['cfg', 'hist', 'look', 'ev', 'dtl', 'dribO']);
// los jugadores van en tabla (los nombres de los campos una sola vez): pesa la mitad
const FALTA = '~', tabla = (P) => { const k = [...new Set(P.flatMap(Object.keys))]; return { k, v: P.map((p) => k.map((c) => (p[c] === undefined ? FALTA : p[c]))) }; };
const lista = (T) => (Array.isArray(T) ? T : T.v.map((v) => { const p = {}; T.k.forEach((c, i) => { if (v[i] !== FALTA) p[c] = v[i]; }); return p; }));
export function packMatch(m) {
  const d = JSON.parse(JSON.stringify({ r: m.rng.get(), sty: ((m.cfg && m.cfg.teams) || []).map((t, i) => (i === 0 && m.dtl && m.dtl.was !== null ? m.dtl.was : t.style) || ''), m }, (k, v) => (SKIP.has(k) || k[0] === '_' ? undefined : typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1e4) / 1e4 : v))); d.m.P = tabla(d.m.P); return d;
}
export function unpackMatch(cfg, d) {
  const m = createMatch(cfg), s = d.m;
  for (const k in s) if (k !== 'P' && k !== 'ball') m[k] = s[k];
  if (Array.isArray(d.sty) && cfg.teams) d.sty.slice(0, 2).forEach((y, i) => { if (cfg.teams[i] && typeof y === 'string') cfg.teams[i].style = y.slice(0, 20) || undefined; }); // la táctica votada sigue con el relevo
  Object.assign(m.ball, s.ball);
  lista(s.P).forEach((q, i) => { const p = m.P[i]; if (!p) return; Object.assign(p, q); p.hist = []; if (p.ai && p.ai.shotSeen) p.ai.shotSeen = m.ball.shot; });
  m.rng.set(d.r); m.ev = []; setFlip(sideFlip(m));
  return m;
}

const int = (v, a, b) => { v = Math.floor(+v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a; };
const str = (v, n) => String(v ?? '').slice(0, n);
const rec = (r) => { r = r && typeof r === 'object' ? r : {}; const o = { name: str(r.name, 20), ctl: r.ctl ? str(r.ctl, 40) : null, human: !!r.human, t: r.t ? 1 : 0 }; for (const k of ['g', 'a', 'sv', 'sh', 'ps', 'pc', 'tk']) o[k] = int(r[k], 0, 500); return o; };
const two = (a, n) => (Array.isArray(a) && a.length === 2 ? [int(a[0], 0, n), int(a[1], 0, n)] : null);
// un resultado que llega de otra PC: se revisa campo por campo antes de tocar la carrera
export function cleanPack(p) {
  if (!p || typeof p !== 'object' || !p.res || typeof p.res !== 'object' || !p.code) return null;
  const R = p.res, L = p.last && typeof p.last === 'object' ? p.last : {}, col = (c) => (Array.isArray(c) && c.length >= 2 && c.every((x) => /^#[0-9a-f]{6}$/i.test(x)) ? c.slice(0, 2) : null);
  const list = (a, n) => (Array.isArray(a) ? a.slice(0, n) : []);
  const res = { gf: int(R.gf, 0, 99), ga: int(R.ga, 0, 99), pens: two(R.pens, 60), recs: list(R.recs, 5).map(rec), bots: list(R.bots, 5).map(rec), mvpCtl: R.mvpCtl ? str(R.mvpCtl, 40) : null, mvpName: R.mvpName ? str(R.mvpName, 20) : null, scorers: list(R.scorers, 40).map((x) => str(x, 20)), dog: !!R.dog, refErr: int(R.refErr, 0, 50), wx: ['clear', 'rain', 'fog'].includes(R.wx) ? R.wx : null, night: !!R.night, casa: R.casa === true, tipo: R.tipo ? str(R.tipo, 20) : undefined };
  const last = { us: str(L.us, 40), them: str(L.them, 40), c0: col(L.c0), c1: col(L.c1), sc: [res.gf, res.ga], pens: res.pens, mvp: int(L.mvp, 0, 9), recs: list(L.recs, 10).map((r) => { const q = rec(r); return { name: q.name, t: q.t, h: r && r.h ? 1 : 0, k: r && r.k ? str(r.k, 40) : null, g: q.g, a: q.a, sh: q.sh, pc: q.pc, ps: q.ps, tk: q.tk, sv: q.sv }; }) };
  return { code: str(p.code, 20), no: int(p.no, 0, 1e6), seed: p.seed >>> 0, fl: !!p.fl, res, last };
}
// ¿este resultado es del partido que dejó a medias esta PC? (así nunca se cuenta dos veces)
export const packMatches = (live, p) => !!live && !!p && live.code === p.code && live.seed === p.seed && live.no === p.no && !!live.fl === !!p.fl;

// nivel de señal: 0 bien, 1 regular, 2 mala. gap: mayor silencio reciente (ms)
export const sigLevel = (rtt, gap) => (rtt >= 280 || gap > 1000 ? 2 : rtt >= 140 || gap > 400 ? 1 : 0);
