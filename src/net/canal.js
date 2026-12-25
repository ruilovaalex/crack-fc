// CANALES: el partido viaja por un canal rápido que no espera a los paquetes perdidos (la foto siguiente ya trae lo nuevo).
// Lo importante (eventos, sala, votos) sigue por el canal seguro. Los mensajes grandes se parten: PeerJS descarta sin avisar lo que pasa de 16 KB.
import { encFoto, decFoto } from './foto.js';
const FAST_ID = 77, CUT = 4000, MAX_PARTS = 400;
export const ICE = { iceServers: [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
  { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }, // los que ya trae PeerJS
], sdpSemantics: 'unified-plan' };

export function openFast(c, onData) {
  try {
    const pc = c.peerConnection; if (!pc || c._f) return;
    const f = c._f = pc.createDataChannel('rapido', { negotiated: true, id: FAST_ID, ordered: false, maxRetransmits: 0 });
    f.binaryType = 'arraybuffer';
    f.onmessage = (e) => { let d = null; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : decFoto(e.data); } catch { return; } if (d && typeof d === 'object') onData(d); };
  } catch { c._f = null; } // sin canal rápido se juega igual, por el de siempre
}
// el otro lado confirmó que recibe por el canal rápido (algunas redes lo bloquean)
export const fastOk = (c) => !!(c && c._f && c._f.readyState === 'open' && c._fok);
export const empaca = (s) => encFoto(s) || JSON.stringify(s); // una sola vez, aunque haya varios invitados
export function sendFast(c, o) { if (!c || !c._f || c._f.readyState !== 'open') return false; if (c._f.bufferedAmount > 30000) return true; try { c._f.send(typeof o === 'string' || o instanceof ArrayBuffer ? o : JSON.stringify(o)); return true; } catch { return false; } }

let bigId = 0;
export function sendSafe(c, o) {
  if (!c || !c.open) return;
  try {
    const s = JSON.stringify(o); if (s.length <= CUT) { c.send(o); return; }
    const id = ++bigId, n = Math.ceil(s.length / CUT); for (let i = 0; i < n; i++) c.send({ t: '#', id, i, n, s: s.slice(i * CUT, (i + 1) * CUT) });
  } catch { /* se cerró */ }
}
// junta las partes; devuelve el mensaje cuando está completo (o null si falta)
export function joinParts(c, d) {
  if (!Number.isInteger(d.n) || d.n < 1 || d.n > MAX_PARTS || !Number.isInteger(d.i) || d.i < 0 || d.i >= d.n || typeof d.s !== 'string') return null;
  if (!c._big || c._big.id !== d.id) c._big = { id: d.id, got: 0, p: new Array(d.n) };
  const B = c._big; if (B.p.length !== d.n || B.p[d.i] !== undefined) return null; B.p[d.i] = d.s; if (++B.got < d.n) return null;
  c._big = null; try { const o = JSON.parse(B.p.join('')); return o && typeof o === 'object' ? o : null; } catch { return null; }
}
// ¿la conexión va directa entre las dos PCs o por un servidor intermedio?
export async function pathOf(c) {
  try {
    const st = await c.peerConnection.getStats(); let pair = null; st.forEach((r) => { if (r.type === 'candidate-pair' && r.state === 'succeeded' && (r.nominated || r.selected)) pair = r; });
    if (!pair) return ''; const l = st.get(pair.localCandidateId), r = st.get(pair.remoteCandidateId); return (l && l.candidateType === 'relay') || (r && r.candidateType === 'relay') ? 'por servidor intermedio' : 'directa';
  } catch { return ''; }
}
