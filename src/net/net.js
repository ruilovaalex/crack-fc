// Red P2P con PeerJS. El anfitrión (Axel) manda; los invitados envían teclas y reciben el estado.
// Sala fija: el código del club. Reintentos automáticos, ping y reconexión.
import { VERSION } from '../sim/const.js';

const PREFIX = 'crackfc-v1-';
export const peerIdFor = (code) => PREFIX + String(code).toLowerCase().replace(/[^a-z0-9]/g, '');

function log(...a) { try { window.__log && window.__log('[net] ' + a.join(' ')); } catch { /* nada */ } }

export class Host {
  constructor(code, handlers) {
    this.code = code; this.h = handlers; this.conns = new Map(); this.dead = false; this.tries = 0; this.ready = false;
    this.open();
  }
  open() {
    if (this.dead) return;
    const P = window.Peer;
    if (!P) { this.h.onError && this.h.onError('No cargó PeerJS (¿sin internet?)'); return; }
    this.peer = new P(peerIdFor(this.code), { debug: 0 });
    this.peer.on('open', () => { this.ready = true; this.tries = 0; log('sala abierta', this.code); this.h.onOpen && this.h.onOpen(); });
    this.peer.on('connection', (c) => this.accept(c));
    this.peer.on('disconnected', () => { log('desconectado del servidor de señal, reintento'); if (!this.dead) setTimeout(() => { try { this.peer.reconnect(); } catch { /* */ } }, 1500); });
    this.peer.on('error', (e) => {
      log('error', e.type);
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
  accept(c) {
    let key = null;
    c.on('data', (d) => {
      if (!d || typeof d !== 'object') return;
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
        log('entra', key);
        return;
      }
      if (!key || this.conns.get(key) !== c) return;
      if (d.t === 'ping') { c.send({ t: 'pong', c: d.c }); if (Number.isFinite(d.rtt)) this.h.onPing && this.h.onPing(key, d.rtt); return; }
      this.h.onMsg && this.h.onMsg(key, d);
    });
    c.on('close', () => { if (key && this.conns.get(key) === c) { this.conns.delete(key); log('sale', key); this.h.onLeave && this.h.onLeave(key); } });
    c.on('error', () => { /* se maneja en close */ });
  }
  send(key, o) { const c = this.conns.get(key); if (c && c.open) try { c.send(o); } catch { /* */ } }
  broadcast(o) { for (const c of this.conns.values()) if (c.open) try { c.send(o); } catch { /* */ } }
  count() { return this.conns.size; }
  close() { this.dead = true; for (const c of this.conns.values()) try { c.close(); } catch { /* */ } try { this.peer && this.peer.destroy(); } catch { /* */ } }
}

export class Guest {
  constructor(code, key, prof, handlers) {
    this.code = code; this.key = key; this.prof = prof; this.h = handlers; this.dead = false; this.tries = 0; this.lastRx = 0; this.rtt = 0; this.connected = false;
    this.open();
    this.hb = setInterval(() => this.beat(), 1000);
  }
  open() {
    if (this.dead) return;
    const P = window.Peer;
    if (!P) { this.h.onError && this.h.onError('No cargó PeerJS (¿sin internet?)'); return; }
    try { this.peer && this.peer.destroy(); } catch { /* */ }
    this.peer = new P({ debug: 0 });
    this.peer.on('open', () => {
      const c = this.peer.connect(peerIdFor(this.code), { reliable: true, serialization: 'json' });
      this.c = c;
      c.on('open', () => { this.connected = true; this.tries = 0; this.lastRx = performance.now(); c.send({ t: 'hello', v: VERSION, key: this.key, prof: this.prof }); this.h.onOpen && this.h.onOpen(); });
      c.on('data', (d) => {
        this.lastRx = performance.now();
        if (!d || typeof d !== 'object') return;
        if (d.t === 'pong') { this.rtt = Math.round(performance.now() - d.c); return; }
        if (d.t === 'deny') { this.dead = true; this.h.onError && this.h.onError(d.why || 'No se pudo entrar'); return; }
        this.h.onMsg && this.h.onMsg(d);
      });
      c.on('close', () => { this.connected = false; this.retry('Se cortó la conexión'); });
      c.on('error', () => { /* close */ });
    });
    this.peer.on('error', (e) => {
      log('error', e.type);
      if (e.type === 'peer-unavailable') this.retry('No encuentro la sala ' + this.code + '. ¿Axel ya la abrió?');
      else this.retry('Error de red: ' + e.type);
    });
  }
  retry(why) {
    if (this.dead) return;
    this.connected = false;
    this.tries++;
    this.h.onStatus && this.h.onStatus(why + ' · reintentando (' + this.tries + ')…');
    clearTimeout(this.rt);
    this.rt = setTimeout(() => this.open(), Math.min(6000, 1500 + this.tries * 500));
  }
  beat() {
    if (!this.connected || !this.c || !this.c.open) return;
    try { this.c.send({ t: 'ping', c: performance.now(), rtt: this.rtt }); } catch { /* */ }
    if (performance.now() - this.lastRx > 8000) { try { this.c.close(); } catch { /* */ } this.retry('El anfitrión no responde'); }
  }
  send(o) { if (this.c && this.c.open) try { this.c.send(o); } catch { /* */ } }
  close() { this.dead = true; clearInterval(this.hb); clearTimeout(this.rt); try { this.c && this.c.close(); } catch { /* */ } try { this.peer && this.peer.destroy(); } catch { /* */ } }
}
