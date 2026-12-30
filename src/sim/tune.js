// Valores de "sensación" de movimiento, tiros e IA (sin DOM: lo usa la simulación).
// BASE = lo aprobado y publicado. ANTES = el comportamiento anterior (solo para comparar en la página de prueba).
export const ANTES = { runUp: 27, runUpPace: 0.09, brake: 50, turnBase: 52, turnMin: 24, leadRun: 0.85, leadSprint: 1.15, touchSprint: 0.6, touchRun: 0.38, touchWalk: 0.28, overChance: 1, overBoost: 2.6, shotHold: 0, holdTime: 0.3, aiSmart: 0, pace: 1, passSpeed: 1, jog: 6, sprint: 8.4, armT: 0, press: 0.85 };
export const BASE = {
  jog: 4.8,         // velocidad trotando (m/s de juego)
  sprint: 7.9,      // velocidad esprintando
  armT: 0.13,       // lo que tarda la pierna en ir atrás y llegar al balón (pase y tiro)
  press: 0.85,      // segundos encima del rival para puntearle el balón sin barrerse
  runUp: 20,        // arranque: aceleración base (m/s²)
  runUpPace: 0.1,   // arranque extra por velocidad del jugador
  brake: 24,        // freno al soltar / ir contra el movimiento
  turnBase: 36,     // agilidad de giro parado (baja con la velocidad)
  turnMin: 14,      // giro mínimo a toda velocidad
  leadRun: 1.3,     // distancia máx. del balón al pie, corriendo (m)
  leadSprint: 1.8, // idem, esprintando
  touchSprint: 0.55, // largo del toquecito esprintando (m)
  touchRun: 0.36,   // idem corriendo
  touchWalk: 0.32,  // idem caminando / cerca del arco
  latAssist: 0.5,   // cuánto vuelve solo el balón a tu línea (1 = imán, 0 = nada)
  turnAssist: 1.0,  // cuánto se abre solo hacia donde giras (rad/s)
  cutPlant: 1,      // giros fuertes: planta el pie, frena y vuelve a arrancar (0 = como antes)
  overChance: 0,    // prob. de que un tiro a tope se eleve solo (0 = nunca: se eleva manteniendo)
  overBoost: 2.6,   // cuánto se eleva cuando pasa
  shotHold: 1,      // tiro: toque = raso y fuerte, mantener = elevado/picada
  holdTime: 0.3,    // menos que esto = tiro normal raso; mantener más carga un tiro elevado más fuerte (a tope a los 0,9 s)
  aiSmart: 1,       // IA con noción de fútbol: 0 apagada · 1 todos · 2 solo equipo 0 · 3 solo equipo 1 (para medir)
  pace: 0.84,       // ritmo del juego: 1 = como la 1.5, menos = más pausado (el reloj del partido no cambia)
  passSpeed: 1,     // multiplicador de la fuerza de los pases rasos
  fifa: 1,          // física de jugadores tipo FIFA (cuerpo.js): 1 = prendida · 0 = la de antes
};
export const TUNE = { ...BASE };
export const resetTune = () => { Object.assign(TUNE, BASE); };

// ARQUERO BOT según su nivel (1 = Segunda Categoría … 10 = Leyenda). Los humanos no pasan por aquí.
const mixK = (a, b, k) => a + (b - a) * k;
export function gkSkill(lv) {
  const k = 0.38 + 0.62 * Math.max(0, Math.min(1, ((lv || 5) - 1) / 9)); // hasta el más flojo sabe pararse, leer y tirarse
  return { k,
    react: mixK(0.38, 0.19, k),  // segundos en leer un tiro
    pos: mixK(1.3, 0.25, k),    // error al ubicarse (m)
    read: mixK(2.3, 0.4, k),    // error al calcular a dónde va (m)
    time: mixK(0.35, 0.04, k),   // mal cálculo al salir (s)
    ext: mixK(-0.34, 0.08, k),   // alcance extra de las manos (m)
    grab: mixK(-5, 3, k),        // qué tan fuerte puede venir un tiro para que lo atrape
    spill: mixK(0.55, 0.05, k),  // rebotes que deja vivos al medio
    freeze: mixK(0.07, 0.01, k), // se queda clavado
    aggr: mixK(0.2, 0.85, k),    // cuánto se anima a salir
    rec: mixK(0.62, 0.36, k),    // segundos en levantarse
  };
}
