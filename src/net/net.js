// Red P2P con PeerJS. El anfitrión (quien abre la sala) manda; los invitados envían teclas y reciben el estado.
// Sala fija: el código del club. Reintentos automáticos, ping y reconexión.
import { VERSION } from '../sim/const.js';
import { pingNuevo, newReloj, tarde } from './suave.js';
import { ICE, openFast, fastOk, sendFast, sendSafe, empaca, joinParts } from './canal.js';

const PREFIX = 'crackfc-v1-';
export const peerIdFor = (code) => PREFIX + String(code).toLowerCase().replace(/[^a-z0-9]/g, '');

function log(...a) { try { window.__log && window.__log('[net] ' + a.join(' ')); } catch { /* nada */ } }

export class Host {
  constructor(code, handlers, claim) { // claim: sala de relevo, si ya la tomó otro no se insiste
    this.claim = !!claim; this.code = code; this.h = handlers; this.conns = new Map(); this.sw = setInterval(() => this.sweep(), 1000); this.swT = performance.now(); this.dead = false; this.tries = 0; this.ready = false;
    this.open();
  }
  open() {
    if (this.dead) return;
    const P = window.Peer;
    if (!P) { this.h.onError && this.h.onError('No cargó PeerJS (¿sin internet?)'); return; }
    this.peer = new P(peerIdFor(this.code), { debug: 0, config: ICE });
    this.peer.on('open', () => { this.ready = true; this.claim = false; this.tries = 0; log('sala abierta', this.code); this.h.onOpen && this.h.onOpen(); });
    this.peer.on('connection', (c) => this.accept(c));
    this.peer.on('disconnected', () => { log('desconectado del servidor de señal, reintento'); if (!this.dead) { clearTimeout(this.rc); this.rc = setTimeout(() => this.again(), 1500); } });
    this.peer.on('error', (e) => {
      log('error', e.type);
      if (this.dead) return;
      if (this.claim) { const t = e.type === 'unavailable-id'; this.close(); this.h.onTaken && this.h.onTaken(t); return; }
      // con amigos conectados NO se destruye nada: ellos hablan directo con esta PC, sin pasar por ese servidor
      if (this.count() && e.type !== 'peer-unavailable') { clearTimeout(this.rc); this.rc = setTimeout(() => this.again(), 3000); return; }
      if (e.type === 'unavailable-id' && this.tries >= 2 && this.h.onBusy) { const f = this.h.onBusy; this.close(); f(); return; } // la abrió otro del equipo
      if (e.type === 'unavailable-id' && this.tries++ < 8) { // la sala quedó "ocupada" de la vez anterior: esperar y reintentar
        this.h.onStatus && this.h.onStatus('Recuperando la sala… (' + this.tries + ')');
        try { this.peer.destroy(); } catch { /* */ }
        setTimeout(() => this.open(), 2500);
      } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type) && this.tries++ < 20) {
        this.h.onStatus && this.h.onStatus('Sin conexión, reintentando…');
        try { this.peer.destroy(); } catch { /* */ }
        setTimeout(() => this.open(), 3000);
      } else if (e.type !== 'peer-unavailable') this.h.onError && this.h.onError('Error de red: ' + e.type);
    });
  }
  again() { try { if (!this.dead && this.peer && this.peer.disconnected && !this.peer.destroyed) this.peer.reconnect(); } catch { /* */ } }
  // conexiones muertas que nunca avisaron: se cierran a los 12 s. Si fue ESTA PC la que se durmió, no se culpa a nadie.
  sweep() {
    const now = performance.now(), slept = now - this.swT > 4000; this.swT = now;
    for (const c of [...this.conns.values()]) { if (slept) c._rx = now; else if (now - (c._rx || now) > 12000) { try { c.close(); } catch { /* */ } this.drop(c); } }
  }
  drop(c) { const key = c._key; if (key && this.conns.get(key) === c) { this.conns.delete(key); log('sale', key); this.h.onLeave && this.h.onLeave(key); } }
  // mayor silencio de ese amigo en los últimos 2-4 s
  gap(key) { const c = this.conns.get(key); if (!c) return 1e9; const now = performance.now(); if (now - (c._gt || 0) > 2000) { c._g1 = c._g0 || 0; c._g0 = 0; c._gt = now; } return Math.max(c._g0 || 0, c._g1 || 0, now - (c._rx || now)); }
  accept(c) {
    let key = null;
    const onData = (d) => {
      { const now = performance.now(); if (c._rx) c._g0 = Math.max(c._g0 || 0, now - c._rx); c._rx = now; }
      if (!d || typeof d !== 'object') return;
      if (d.t === '#') { d = joinParts(c, d); if (!d) return; }
      if (d.t === 'hello') {
        if (key) return; // una conexión solo se presenta una vez (no puede cambiarse de jugador)
        if (d.v !== VERSION) { c.send({ t: 'deny', why: `Versión distinta: tú ${d.v}, anfitrión ${VERSION}. Actualiza el juego.` }); setTimeout(() => c.close(), 500); return; }
        key = String(d.key || '').slice(0, 40);
        if (!key) { c.close(); return; }
        const old = this.conns.get(key);
        this.conns.set(key, c); c._key = key; // registrar ANTES de avisar, para poder enviarle cosas ya
        if (old && old !== c) { try { old.close(); } catch { /* */ } }
        const r = this.h.onJoin ? this.h.onJoin(key, d.prof || {}) : { ok: true };
        if (!r.ok) { this.conns.delete(key); c.send({ t: 'deny', why: r.why }); setTimeout(() => c.close(), 500); return; }
        openFast(c, onData);
        log('entra', key);
        return;
      }
      if (!key || this.conns.get(key) !== c) return;
      if (d.t === 'ping') { const r = { t: 'pong', c: d.c }; if (!d.f || !sendFast(c, r)) c.send(r); if (Number.isFinite(d.ls)) c._ls = d.ls; if (Number.isFinite(d.rtt)) this.h.onPing && this.h.onPing(key, d.rtt); return; }
      if (d.t === 'fok') { c._fok = true; return; }
      if (d.t === 'in' && d.q) { if (d.q <= (c._inq || 0)) return; c._inq = d.q; } // tecla vieja que llegó tarde
      if (d.t === 'bye') { try { c.close(); } catch { /* */ } this.drop(c); return; }
      this.h.onMsg && this.h.onMsg(key, d);
    };
    c.on('data', onData);
    c.on('close', () => this.drop(c));
    c.on('error', () => { /* se maneja en close */ });
  }
  send(key, o) { sendSafe(this.conns.get(key), o); }
  broadcast(o) { for (const c of this.conns.values()) sendSafe(c, o); }
  // foto del partido: a quien tiene la línea atascada se le saltan fotos viejas (no los eventos) para que no acumule retraso
  sendSnap(s) {
    s.n = this.sn = (this.sn || 0) + 1; let lite = null;
    for (const c of this.conns.values()) {
      if (!c.open) continue;
      if (c._f && c._f.readyState === 'open') { sendFast(c, lite || (lite = empaca({ ...s, ev: [] }))); if (fastOk(c) && !s.ev.length && !c._ev && s.n % 15) continue; } // rápido siempre; por el seguro solo eventos y un repaso cada medio segundo
      if (c.dataChannel && c.dataChannel.bufferedAmount > 40000) { if (s.ev.length) c._ev = (c._ev || []).concat(s.ev).slice(-120); continue; }
      let o = s; if (c._ev) { o = { ...s, ev: c._ev.concat(s.ev) }; c._ev = null; }
      sendSafe(c, o);
    }
  }
  // foto intermedia, solo por el canal rápido: si se pierde no importa, ya viene la otra. A quien está perdiendo paquetes no se le manda, para no atascarlo
  sendLite(s) { let k = null; for (const c of this.conns.values()) if (c.open && c._f && c._f.readyState === 'open' && c._f.bufferedAmount < 4000 && !(c._ls > 0.2)) { if (!k) { s.n = this.sn = (this.sn || 0) + 1; k = empaca({ ...s, ev: [] }); } sendFast(c, k); } }
  count() { return this.conns.size; }
  close() { this.dead = true; clearInterval(this.sw); clearTimeout(this.rc); for (const c of this.conns.values()) try { c.close(); } catch { /* */ } try { this.peer && this.peer.destroy(); } catch { /* */ } }
}

export class Guest {
  constructor(code, key, prof, handlers) {
    this.code = code; this.key = key; this.prof = prof; this.h = handlers; this.dead = false; this.tries = 0; this.lastRx = 0; this.rtt = 0; this.base = 0; this.pl = []; this.ps = this.pr = this.ls = 0; this.connected = false;
    this.open();
    this.hb = setInterval(() => this.beat(), 1000); this.hf = setInterval(() => this.mideRed(), 250);
  }
  open() {
    if (this.dead) return;
    const P = window.Peer;
    if (!P) { this.h.onError && this.h.onError('No cargó PeerJS (¿sin internet?)'); return; }
    try { this.peer && this.peer.destroy(); } catch { /* */ }
    const peer = this.peer = new P({ debug: 0, config: ICE });
    clearTimeout(this.ot); this.ot = setTimeout(() => { if (!this.connected && this.peer === peer) this.retry('No contesta'); }, 9000); // nunca quedarse colgado conectando
    this.peer.on('open', () => {
      if (this.dead || this.peer !== peer || this.connected) return;
      const c = this.peer.connect(peerIdFor(this.code), { reliable: true, serialization: 'json' });
      this.c = c;
      c.on('open', () => { if (this.dead || this.c !== c) return; clearTimeout(this.ot); this.connected = true; this.sn = 0; this.fk = 0; this.rl = newReloj(); this.pl = []; this.base = this.ps = this.pr = this.ls = 0; openFast(c, (d) => { if (this.dead || this.c !== c) return; if (!this.fk) { this.fk = 1; c._fok = true; sendSafe(c, { t: 'fok' }); } onData(d); }); this.gone = false; this.tries = 0; this.lastRx = performance.now(); c.send({ t: 'hello', v: VERSION, key: this.key, prof: this.prof }); this.h.onOpen && this.h.onOpen(); });
      const onData = (d) => {
        if (this.dead || this.c !== c) return;
        this.lastRx = performance.now();
        if (!d || typeof d !== 'object') return;
        if (d.t === '#') { d = joinParts(c, d); if (!d) return; }
        if (d.t === 's') d.late = tarde(this.rl, this.lastRx, d.ht);
        if (d.t === 's' && d.n) { if (d.n <= this.sn) d.old = true; else this.sn = d.n; } // foto atrasada: solo sirven sus eventos
        if (d.t === 'pong') { const r = pingNuevo(this.pl, performance.now() - d.c); this.rtt = r.ms; this.base = this.base ? this.base + (r.base - this.base) * 0.25 : r.base; this.pr = (this.pr || 0) + 1; return; }
        if (d.t === 'deny') { this.dead = true; this.h.onError && this.h.onError(d.why || 'No se pudo entrar'); return; }
        if (d.t === 'bye') { this.gone = true; this.lost('El anfitrión salió'); return; }
        this.h.onMsg && this.h.onMsg(d);
      };
      c.on('data', onData);
      c.on('close', () => { if (this.c === c && this.connected) this.lost('Se cortó la conexión'); });
      c.on('error', () => { /* close */ });
    });
    this.peer.on('error', (e) => {
      log('error', e.type);
      if (this.dead || this.peer !== peer) return;
      if (this.connected && this.c && this.c.open) return; // falló el servidor de encuentro, pero el partido va directo entre PCs: seguir
      if (e.type === 'peer-unavailable') this.gone = true;
      if (e.type === 'peer-unavailable') this.retry('No encuentro la sala ' + this.code + '. ¿Ya la abrió alguien del equipo?');
      else this.retry('Error de red: ' + e.type);
    });
  }
  lost(why) { this.retry(why); this.h.onLost && this.h.onLost(); }
  retry(why) {
    if (this.dead) return;
    this.connected = false;
    this.tries++;
    this.h.onStatus && this.h.onStatus(why + ' · reintentando (' + this.tries + ')…');
    clearTimeout(this.rt); clearTimeout(this.ot);
    this.rt = setTimeout(() => this.open(), this.tries === 1 ? 300 : Math.min(6000, 1000 + this.tries * 500));
  }
  beat() {
    if (!this.connected || !this.c || !this.c.open) return;
    if (!fastOk(this.c)) try { this.c.send({ t: 'ping', c: performance.now(), rtt: this.rtt }); } catch { /* */ }
    if (performance.now() - this.lastRx > (this.h.patience ? this.h.patience() : 8000)) { const c = this.c; this.c = null; try { c.close(); } catch { /* */ } this.lost('El anfitrión no responde'); }
  }
  // el ping va 4 veces por segundo por el canal rápido; los que no vuelven dicen cuánto se está perdiendo
  mideRed() {
    if (!this.connected || !this.c || !fastOk(this.c)) return; if (this.ps >= 16) { this.ls = Math.max(0, 1 - this.pr / this.ps); this.ps = this.pr = 0; }
    if (sendFast(this.c, { t: 'ping', f: 1, c: performance.now(), rtt: this.rtt, ls: +this.ls.toFixed(2) })) this.ps++;
  }
  send(o) { sendSafe(this.c, o); }
  // teclas: por los dos caminos si el rápido no está confirmado
  fast(o) { o.q = this.iq = (this.iq || 0) + 1; if (!(sendFast(this.c, o) && fastOk(this.c))) sendSafe(this.c, o); }
  close() { this.dead = true; clearInterval(this.hb); clearInterval(this.hf); clearTimeout(this.rt); clearTimeout(this.ot); try { this.c && this.c.close(); } catch { /* */ } try { this.peer && this.peer.destroy(); } catch { /* */ } }
}
