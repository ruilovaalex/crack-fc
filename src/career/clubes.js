// CLUB COMPARTIDO: cada amigo guarda una copia del club donde juega, así cualquiera puede abrir la sala y ser anfitrión.
// La copia propia nunca se pisa con una más vieja, y saveCareer deja respaldos de la anterior.
import { loadCareer, saveCareer, validateCareer, prefixStore, careerVer } from './career.js';

const LIST = 'crackfc.clubs', MAX = 6;
const codeOk = (c) => /^[A-Z0-9-]{4,20}$/.test(String(c || ''));
const read = (store) => { try { const a = JSON.parse(store.getItem(LIST) || '[]'); return Array.isArray(a) ? a.filter((x) => x && codeOk(x.code)) : []; } catch { return []; } };
export const clubStoreOf = (store, code) => prefixStore(store, 'amigos.' + code + '.');
// dónde vive ese club en esta PC: el propio, en el guardado de siempre; los de amigos, aparte
export function storeFor(store, code) {
  const own = loadCareer(store).career; if (own && own.club.code === code) return store;
  return read(store).some((x) => x.code === code) ? clubStoreOf(store, code) : null;
}
export function sharedClubs(store) {
  const own = loadCareer(store).career, mine = own ? own.club.code : '';
  return read(store).filter((x) => x.code !== mine).map((x) => ({ ...x, c: loadCareer(clubStoreOf(store, x.code)).career })).filter((x) => x.c).sort((a, b) => (b.at | 0) - (a.at | 0));
}
export const localClub = (store, code) => { const s = storeFor(store, code); return s ? loadCareer(s).career : null; };
// guarda la copia que mandó el anfitrión. 'nueva' si se guardó, 'vieja' si aquí hay una más avanzada, '' si no sirve
export function keepClub(store, raw, code) {
  const c = validateCareer(raw); if (!c || c.club.code !== code || !codeOk(code)) return '';
  const have = localClub(store, code), v = careerVer(c), h = careerVer(have);
  if (h > v) return 'vieja'; if (have && h === v) return '';
  let s = storeFor(store, code);
  if (!s) {
    s = clubStoreOf(store, code); const l = read(store); l.push({ code, at: 0 });
    while (l.length > MAX) { const o = l.reduce((a, b) => ((b.at | 0) < (a.at | 0) && b.code !== code ? b : a)); if (o.code === code) break; l.splice(l.indexOf(o), 1); }
    store.setItem(LIST, JSON.stringify(l));
  }
  saveCareer(s, c, true);
  const l = read(store), e = l.find((x) => x.code === code); if (e) { e.at = Math.floor(Date.now() / 1000); store.setItem(LIST, JSON.stringify(l)); }
  return 'nueva';
}
