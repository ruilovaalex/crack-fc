// CARAS: cada nombre tiene siempre la misma cara y el mismo cuerpo; dos jugadores distintos casi nunca se parecen.
import { makeRng } from '../sim/const.js';
const hash = (s) => [...String(s || 'x')].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
const SKIN = ['#ffdbac', '#f1c27d', '#e8b98a', '#e0ac69', '#d19a66', '#c68642', '#b0733c', '#a0662f', '#8d5524', '#70421c', '#5a3417'];
const PELO = ['#111111', '#1a1a1a', '#241812', '#3a2410', '#4a2f1a', '#6b4423', '#7a2e12'], TENIDO = ['#d9b26f', '#f0dfae', '#c9c9c9', '#b5452c', '#e23b6d', '#3a6ea8'];
const BOTIN = ['#111111', '#ffffff', '#ff3d3d', '#2dff7a', '#ffd62e', '#2f7bff', '#ff7ac8', '#ff8a1f'];
export function nameLook(name) {
  const r = makeRng(hash(name)); for (let i = 0; i < 3; i++) r();
  const of = (a) => a[Math.floor(r() * a.length)], n = (k) => Math.floor(r() * k), g = () => Math.round(100 * (r() + r()) / 2);
  const vet = r() < 0.1, skin = of(SKIN), tall = g(), wide = Math.round(g() * 0.8 + 10), mus = g();
  return {
    skin, hair: n(14), hairC: vet ? '#8b8f94' : r() < 0.13 ? of(TENIDO) : of(PELO), beard: r() < 0.48 ? 1 + n(6) : 0,
    body: wide > 66 ? 2 : wide < 34 ? 0 : 1, height: tall > 66 ? 2 : tall < 34 ? 0 : 1, tall, wide, mus, legs: g(),
    face: n(5), nose: n(5), brow: n(5), eyes: n(4), mouth: n(3), eyeC: of(['#3b2212', '#24150b', '#5a3a1a', '#111111', '#3b2212', '#2f5d3a', '#2b5f8f']), mark: r() < 0.3 ? 1 + n(4) : 0,
    tat: r() < 0.3 ? 1 + n(3) : 0, tatS: n(3), sock: r() < 0.25 ? 1 : 0, tuck: n(2), run: n(5), boots: of(BOTIN), sleeve: r() < 0.72 ? 1 : 0, acc: r() < 0.14 ? 1 : r() < 0.1 ? 3 : 0, wrist: r() < 0.25 ? 1 + n(3) : 0, celeb: n(31),
    hw: 0.94 + r() * 0.13, hh: 0.95 + r() * 0.1, // cabeza más ancha o más larga
  };
}
// cuerpo técnico: cada equipo tiene su DT, con nombre, cara y ropa propios (nombres inventados)
const DTN = ['Washo', 'Tito', 'Lucho', 'Nelson', 'Fausto', 'Rómulo', 'Homero', 'Vinicio', 'Segundo', 'Patricio', 'Galo', 'Eloy'], DTA = ['Pizarrón', 'Cronómetro', 'Silbato', 'Estrategia', 'Cuatrocuatro', 'Bufanda', 'Chaleco', 'Gritón', 'Tranquilino', 'Libreta', 'Contragolpe', 'Concentración'];
export function dtOf(team) {
  const r = makeRng(hash('DT ' + team)); r(); r(); const k = Math.floor(r() * 5), of = (a) => a[Math.floor(r() * a.length)], name = 'Profe ' + of(DTN) + ' ' + of(DTA), L = nameLook(name + team);
  return { name, look: { ...L, hairC: r() < 0.6 ? of(['#8b8f94', '#c9c9c9', '#5a5a5a']) : L.hairC, mus: 20, wide: 45 + Math.round(r() * 55), sleeve: 0, acc: r() < 0.3 ? 2 : 0, boots: '#111111', tat: 0, sock: 0, run: 0 }, suit: ['#1f2937', '#4b5f80', '#3b2f2a', '#23402f', '#5b1f2a'][k], pants: ['#111827', '#2c3850', '#2a211d', '#1b1f24', '#1f2937'][k] };
}
