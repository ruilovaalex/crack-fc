// Valores de "sensación" de movimiento, tiros e IA (sin DOM: lo usa la simulación).
// BASE = lo aprobado y publicado. ANTES = el comportamiento anterior (solo para comparar en la página de prueba).
export const ANTES = { runUp: 27, runUpPace: 0.09, brake: 50, turnBase: 52, turnMin: 24, leadRun: 0.85, leadSprint: 1.15, touchSprint: 0.6, touchRun: 0.38, touchWalk: 0.28, overChance: 1, overBoost: 2.6, shotHold: 0, holdTime: 0.3, aiSmart: 0, passSpeed: 1 };
export const BASE = {
  runUp: 32,        // arranque: aceleración base (m/s²)
  runUpPace: 0.1,   // arranque extra por velocidad del jugador
  brake: 40,        // freno al soltar / ir contra el movimiento
  turnBase: 48,     // agilidad de giro parado (baja con la velocidad)
  turnMin: 20,      // giro mínimo a toda velocidad
  leadRun: 1.3,     // distancia máx. del balón al pie, corriendo (m)
  leadSprint: 1.8, // idem, esprintando
  touchSprint: 1.15, // largo del toquecito esprintando (m)
  touchRun: 0.7,    // idem corriendo
  touchWalk: 0.32,  // idem caminando / cerca del arco
  latAssist: 0.5,   // cuánto vuelve solo el balón a tu línea (1 = imán, 0 = nada)
  turnAssist: 1.0,  // cuánto se abre solo hacia donde giras (rad/s)
  cutPlant: 1,      // giros fuertes: planta el pie, frena y vuelve a arrancar (0 = como antes)
  overChance: 0,    // prob. de que un tiro a tope se eleve solo (0 = nunca: se eleva manteniendo)
  overBoost: 2.6,   // cuánto se eleva cuando pasa
  shotHold: 1,      // tiro: toque = raso y fuerte, mantener = elevado/picada
  holdTime: 0.3,    // menos que esto = tiro normal raso; mantener más carga un tiro elevado más fuerte (a tope a los 0,9 s)
  aiSmart: 1,       // IA con noción de fútbol: 0 apagada · 1 todos · 2 solo equipo 0 · 3 solo equipo 1 (para medir)
  passSpeed: 1,     // multiplicador de la fuerza de los pases rasos
};
export const TUNE = { ...BASE };
export const resetTune = () => { Object.assign(TUNE, BASE); };
