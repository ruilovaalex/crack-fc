// Equipos PARODIA (nombres inventados, no reales) y la escalera de la carrera.
import { makeRng } from '../sim/const.js';

// [nombre, corto, color1, color2, apodo, estrella]
const SERIE_A = [
  ['Barcelona Guayasamín SC', 'BGS', '#f5d000', '#111111', 'El Ídolo del Astillero', 'Pepe Caicedo'],
  ['Eléctrico Puerto Viejo', 'EPV', '#1d4ed8', '#ffffff', 'Los Bombillos', 'Kilowatt Mena'],
  ['Liga Quitumbe', 'LQU', '#ffffff', '#1e3a8a', 'Los Albos del Chullo', 'Toño Arboleda'],
  ['Independiente del Valle de los Chillos', 'IVC', '#111827', '#2563eb', 'Los Cantera', 'Kendry Junior'],
  ['El Nacionalito', 'NAC', '#dc2626', '#1e3a8a', 'Los Rojos del Cuartel', 'Sargento Chalá'],
  ['Aucas del Oriente', 'AUC', '#facc15', '#dc2626', 'Los Petroleros', 'Barril Quiñónez'],
  ['Delfín de Manta Ray', 'DMR', '#facc15', '#1e40af', 'Los Atuneros', 'Atún Vera'],
  ['Macará Ambato Fuerte', 'MAC', '#1e3a8a', '#0ea5e9', 'Los Corona', 'Celeste Paredes'],
  ['Deportivo Cuenca Real', 'DCR', '#b91c1c', '#facc15', 'El Expreso Austral', 'Tranvía Ordóñez'],
  ['Técnico Universitario Ambateño', 'TUA', '#ffffff', '#991b1b', 'Los Albos de la Fruta', 'Profe Lozada'],
  ['Orense del Banano', 'ORB', '#16a34a', '#facc15', 'Los Bananeros', 'Racimo Montaño'],
  ['Mushuc Runa del Cotopaxi', 'MRC', '#f97316', '#111111', 'Los Pijuyos', 'Ponchito Tituaña'],
  ['Olmedo Chimborazo', 'OLM', '#facc15', '#b91c1c', 'El Ciclón Andino', 'Volcán Guamán'],
  ['Guayaquil City Boys', 'GCB', '#38bdf8', '#ffffff', 'Los Citadinos', 'Malecón Rivas'],
  ['Católica del Pichincha', 'CAP', '#1e3a8a', '#e5e7eb', 'Los Camaratas', 'Rosario Pineida'],
  ['Cumbayá Hills FC', 'CUM', '#84cc16', '#ffffff', 'Los del Valle Fresco', 'Brunch Salazar'],
];

const SERIE_B = [
  ['Gualaceo United', 'GUA', '#dc2626', '#ffffff', 'Los Paisanos', 'Mote Vintimilla'],
  ['Santa Rosa Alianza', 'SRA', '#0ea5e9', '#facc15', 'Los Camaroneros', 'Langosta Ruiz'],
  ['Imbabura Los Chivos', 'IMB', '#15803d', '#ffffff', 'Los Chivos', 'Lago Andrango'],
  ['Loja Fantasma FC', 'LOJ', '#6b7280', '#111827', 'Los Fantasmas', 'Espanto Jaramillo'],
  ['Esmeraldas Reggae FC', 'ERF', '#16a34a', '#facc15', 'Los Marimberos', 'Encocao Valencia'],
  ['Manabí Bolón Power', 'MBP', '#f59e0b', '#7c2d12', 'Los Bolones', 'Maduro Zambrano'],
  ['Riobamba Hornado Club', 'RHC', '#7c2d12', '#facc15', 'Los Chanchos', 'Cuero Yungán'],
  ['Latacunga Chugchucara', 'LCH', '#ea580c', '#ffffff', 'Los Chugchucaras', 'Fritada Toapanta'],
  ['Milagro Piña FC', 'MPF', '#eab308', '#16a34a', 'Los Piñeros', 'Coronita Sánchez'],
  ['Babahoyo Río Bravo', 'BRB', '#1d4ed8', '#22c55e', 'Los Ribereños', 'Balsa Morán'],
  ['Ibarra Helado de Paila', 'IHP', '#f9a8d4', '#ffffff', 'Los Paileros', 'Frío Benítez'],
  ['Puyo Canela SC', 'PCS', '#92400e', '#16a34a', 'Los de la Selva', 'Guayusa Tanguila'],
  ['Machala Bananazo', 'MBZ', '#facc15', '#15803d', 'Los Bananazos', 'Oro Jumbo'],
  ['Tulcán Frontera FC', 'TFF', '#0f766e', '#ffffff', 'Los Fronterizos', 'Cumbia Pozo'],
  ['Salinas Surf Club', 'SSC', '#06b6d4', '#fde047', 'Los Tablistas', 'Ola Tomalá'],
  ['Galápagos Tortugas FC', 'GTF', '#65a30d', '#0e7490', 'Las Tortugas', 'Lento Pinzón'],
  ['Otavalo Poncho Rojo', 'OPR', '#dc2626', '#1e3a8a', 'Los Ponchos', 'Telar Cotacachi'],
  ['Zamora Oro Verde', 'ZOV', '#facc15', '#166534', 'Los Mineros', 'Pepita Jiménez'],
  ['Quevedo Fuego FC', 'QFF', '#ea580c', '#fde047', 'Los Quevedeños', 'Chifa Wong'],
  ['Portoviejo Maní FC', 'PMF', '#a16207', '#ffffff', 'Los Maniceros', 'Salprieta Loor'],
  ['Santo Domingo Tsáchila', 'SDT2', '#f97316', '#111111', 'Los Colorados', 'Achiote Calazacón'],
  ['Azogues Sombrero Fino', 'ASF', '#fef3c7', '#1e3a8a', 'Los Toquilleros', 'Paja Toquilla'],
  ['Guaranda Carnaval FC', 'GCF', '#7c3aed', '#facc15', 'Los Carnavaleros', 'Pájaro Azul'],
  ['Nueva Loja Petróleo', 'NLP', '#111827', '#eab308', 'Los Pozos', 'Crudo Andi'],
];

const BARRIO = [
  ['Los Chulpis del Barrio Sur', 'CHU', '#f97316', '#111111', 'Los Chulpis', 'Tostado Guerrero'],
  ['Atlético Cevichero', 'ACE', '#ef4444', '#fde047', 'Los Cevicheros', 'Limón Cedeño'],
  ['Furia Guagua', 'FUG', '#a855f7', '#ffffff', 'Los Guaguas', 'Bebé Pilco'],
  ['Deportivo La Tienda', 'DLT', '#0ea5e9', '#f97316', 'Los Fiaditos', 'Don Fiado'],
  ['Real Encebollado', 'REN', '#facc15', '#ffffff', 'Los Encebollados', 'Albacora Tomalá'],
  ['Sporting Canguil', 'SCA', '#fef08a', '#b91c1c', 'Los Canguileros', 'Pop Yánez'],
  ['Inter de la Esquina', 'IDE', '#1e40af', '#111111', 'Los Esquineros', 'Paradero Villa'],
  ['Juventus del Mercado', 'JDM', '#111111', '#ffffff', 'Los Caseritos', 'Caserita Chimbo'],
  ['Unión Bolón de Verde', 'UBV', '#16a34a', '#facc15', 'Los Bolones', 'Chicharrón Mera'],
  ['Club Chifa Pacífico', 'CCP', '#dc2626', '#fde047', 'Los Arroz Chaufa', 'Wantán Chang'],
  ['Atlético Volquetero', 'AVO', '#f59e0b', '#374151', 'Los Volqueteros', 'Ripio Quishpe'],
  ['Deportivo Ecuavóley', 'DEV', '#22c55e', '#1e3a8a', 'Los Malla Alta', 'Saque Ponce'],
  ['Real Pambamesa FC', 'RPM', '#84cc16', '#7c2d12', 'Los Pambamesa', 'Choclo Cando'],
  ['Los Pibes del Parque', 'PDP', '#06b6d4', '#ffffff', 'Los del Parque', 'Columpio Ortiz'],
  ['Atlético Colada Morada', 'ACM', '#7e22ce', '#fde047', 'Los Morados', 'Guagua Pan'],
  ['Barrio Fino FC', 'BFF', '#e11d48', '#111111', 'Los Finos', 'Perreo Castillo'],
  ['Unión Busetera', 'UBU', '#eab308', '#1d4ed8', 'Los Buseteros', 'Pasaje Mendoza'],
  ['Deportivo Sánduche de Chancho', 'DSC', '#ea580c', '#fef3c7', 'Los Sanduches', 'Pernil Arias'],
  ['Selección del Taller', 'SDT', '#374151', '#f97316', 'Los Mecánicos', 'Llave Inglesa Ríos'],
  ['Atlético Guatita', 'AGU', '#facc15', '#92400e', 'Los Guatiteros', 'Maní Andrade'],
  ['Club Tigrillo Lojano', 'CTL', '#f59e0b', '#111111', 'Los Tigrillos', 'Queso Ludeña'],
  ['Sport Empanada de Viento', 'SEV', '#fde68a', '#dc2626', 'Los Azucarados', 'Viento Ramos'],
  ['Los Cuyes de Baños', 'CUY', '#a16207', '#ffffff', 'Los Cuyes', 'Asado Yépez'],
  ['Real Morocho', 'RMO', '#fef9c3', '#78350f', 'Los Morocheros', 'Canela Gualoto'],
  ['Deportivo Tripa Mishqui', 'DTM', '#be123c', '#fde68a', 'Los Parrilleros', 'Carbón Lema'],
  ['Atlético Humita', 'AHU', '#fde047', '#15803d', 'Los Humiteros', 'Hoja Guamán'],
  ['Sporting Fanesca', 'SFA', '#a3e635', '#7c2d12', 'Los Cuaresmeros', 'Bacalao Proaño'],
  ['Unión Tricimoto', 'UTM', '#f43f5e', '#0f172a', 'Los Tricimoteros', 'Pito Macías'],
  ['Club Colectivo Azul', 'CCA', '#2563eb', '#fde047', 'Los Colectivos', 'Asiento Atrás'],
  ['Inter Cancha Sintética', 'ICS', '#22c55e', '#111111', 'Los Sintéticos', 'Grama Falsa'],
  ['Atlético Bolo de Hielo', 'ABH', '#67e8f9', '#e11d48', 'Los Congelados', 'Mora Cevallos'],
  ['Deportivo Tostadas', 'DTO', '#d97706', '#ffffff', 'Los Tostados', 'Maní Aguirre'],
  ['Real Corviche', 'RCO', '#16a34a', '#f97316', 'Los Corvicheros', 'Verde Bravo'],
  ['Furia Tigrillera', 'FTI', '#fbbf24', '#7f1d1d', 'Los Furiosos', 'Queso Criollo'],
];

const SUDAMERICA = [
  ['Bocha Juniors', 'BOC', '#1d4ed8', '#facc15', 'Los Xeneizes Truchos', 'Riquelmito'],
  ['Río de la Plata FC', 'RPL', '#ffffff', '#dc2626', 'Los Millonetas', 'Banda Roja Pérez'],
  ['Flamenco Carioca', 'FLA', '#dc2626', '#111111', 'El Mengão de Juguete', 'Gabigol Silva'],
  ['Palmeritas', 'PAL', '#15803d', '#ffffff', 'El Verdão Mini', 'Dudu Palmito'],
  ['Corinto Paulista', 'COR', '#111111', '#ffffff', 'El Timão Trucho', 'Fiel Souza'],
  ['Peñarol Carbonero', 'PEÑ', '#facc15', '#111111', 'Los Manyas', 'Carbón Rodríguez'],
  ['Nacional del Sur Montevideo', 'NSM', '#ffffff', '#1d4ed8', 'Los Bolsilludos', 'Tricolor Suárez'],
  ['Colo-Colo Cacique', 'CCC', '#ffffff', '#111111', 'El Cacique', 'Indio Vidal'],
  ['Millonarios Bogotanos', 'MBO', '#1d4ed8', '#ffffff', 'Los Embajadores', 'Ajiaco Torres'],
  ['Atlético Nacional Paisa', 'ANP', '#15803d', '#ffffff', 'El Verdolaga', 'Bandeja Paisa'],
  ['Alianza Limeña', 'ALI', '#1e3a8a', '#ffffff', 'Los Íntimos', 'Cebiche Cueto'],
  ['Universitario Crema', 'UCR', '#fef3c7', '#991b1b', 'Los Cremas', 'Lúcuma Chale'],
  ['Cerro Porteño Guaraní', 'CPG', '#1d4ed8', '#dc2626', 'El Ciclón Guaraní', 'Chipa Benítez'],
  ['Olimpia Paraguayo', 'OLP', '#ffffff', '#111111', 'El Decano', 'Tereré Paredes'],
  ['Bolívar Altura FC', 'BOL', '#38bdf8', '#ffffff', 'La Academia del Aire', 'Oxígeno Mamani'],
  ['Caracas Arepa FC', 'CAF', '#991b1b', '#ffffff', 'Los Rojos del Ávila', 'Arepa Rondón'],
  ['Santos Playero', 'SAN', '#ffffff', '#111111', 'El Peixe Feliz', 'Pelecito Neves'],
  ['Gremio Gaúcho', 'GRE', '#38bdf8', '#111111', 'El Tricolor del Sur', 'Churrasco Lima'],
  ['Racing Avellanero', 'RAC', '#7dd3fc', '#ffffff', 'La Academia', 'Mate Milito'],
  ['Independiente Rojo Diablo', 'IRD', '#dc2626', '#ffffff', 'El Rey de Copas Trucho', 'Diablito Bochini'],
  ['San Lorenzo del Papa', 'SLP', '#1e3a8a', '#dc2626', 'El Ciclón Santo', 'Cuervo Ortigoza'],
  ['Junior Barranquillero', 'JUB', '#dc2626', '#ffffff', 'Los Tiburones', 'Carnaval Teo'],
  ['Sporting Cristalito', 'SCR', '#38bdf8', '#ffffff', 'Los Cerveceros', 'Cristal Lobatón'],
  ['The Strongest Andino', 'TSA', '#facc15', '#111111', 'El Tigre de La Paz', 'Salteña Escobar'],
  ['Vélez Fortín', 'VEL', '#ffffff', '#1d4ed8', 'El Fortín', 'Choripán Gareca'],
  ['Estudiantes de la Plata Fina', 'EPF', '#dc2626', '#ffffff', 'Los Pincharratas', 'Brujita Verón'],
  ['Inter Porto Alegre', 'IPA', '#dc2626', '#ffffff', 'El Colorado', 'Chimarrão D\'Ale'],
  ['Deportivo Cali Salsa', 'DCS', '#16a34a', '#ffffff', 'Los Azucareros', 'Salsa Cuesta'],
  ['América de Cali Rojo', 'ACR', '#dc2626', '#ffffff', 'La Mechita', 'Diablo Willington'],
  ['Defensor Celeste', 'DFC', '#7c3aed', '#ffffff', 'Los Violetas', 'Mate Amargo'],
];

const MUNDO = [
  ['Real Madrí de los Galácticos', 'RMG', '#ffffff', '#a16207', 'Los Merengues', 'Vini Ancelotti'],
  ['Barcelona Culé', 'BCU', '#1e3a8a', '#b91c1c', 'Los Culés', 'Pedri Lamine'],
  ['Manchester Ciudad', 'MCI', '#7dd3fc', '#ffffff', 'Los Ciudadanos', 'Robot Haaland'],
  ['Bayern Múnich Salchicha', 'BMS', '#dc2626', '#ffffff', 'Los Bávaros', 'Pretzel Kane'],
  ['Paris Saint-Baguette', 'PSB', '#1e3a8a', '#dc2626', 'Los Parisinos', 'Croissant Mbappito'],
  ['Al-Ahly Pirámide', 'AAP', '#dc2626', '#ffffff', 'Los Faraones', 'Esfinge Salah'],
  ['Urawa Samurai Reds', 'URS', '#dc2626', '#111111', 'Los Samuráis', 'Sushi Honda'],
  ['Monterrey Rayado Norteño', 'MRN', '#1e3a8a', '#ffffff', 'Los Rayados', 'Machaca Funes'],
];

const STYLES = ['equilibrado', 'defensivo', 'presión alta', 'contraataque', 'por bandas', 'toque corto', 'pelotazo'];

function build(list, tier, lvMin, lvMax, seed) {
  const r = makeRng(seed);
  return list.map((t, i) => ({
    id: `${tier}-${i}`, name: t[0], short: t[1], colors: [t[2], t[3]], nick: t[4], star: t[5],
    lv: Math.round((lvMin + (lvMax - lvMin) * (i % 6) / 5 + (r() - 0.5) * 0.6) * 10) / 10,
    style: STYLES[Math.floor(r() * STYLES.length)], tier,
  }));
}

export const POOLS = {
  barrio: build(BARRIO, 'barrio', 1, 2.6, 11),
  serieB: build(SERIE_B, 'serieB', 3, 4.6, 22),
  serieA: build(SERIE_A, 'serieA', 5, 6.6, 33),
  sud: build(SUDAMERICA, 'sud', 6.6, 9, 44),
  mundo: build(MUNDO, 'mundo', 9, 10, 55),
};
export const ALL_TEAMS = Object.values(POOLS).flat();

// ===== PLANTELES PROPIOS: cada equipo tiene sus 4 jugadores fijos (+ su estrella), sin repetirse entre equipos =====
const APODOS = ['Chino', 'Negro', 'Flaco', 'Gordo', 'Pibe', 'Cholo', 'Mono', 'Pato', 'Toro', 'Lobo', 'Tigre', 'Puma', 'Burro', 'Conejo', 'Chivo', 'Gallo', 'Pollo', 'Mosca', 'Bala', 'Rayo', 'Trueno', 'Tanque', 'Muro', 'Roca', 'Pulpo', 'Gato', 'Zorro', 'Oso', 'Cuy', 'Cangrejo', 'Choclo', 'Mote', 'Yuca', 'Chifle', 'Bolón', 'Pan', 'Queso', 'Mango', 'Coco', 'Pepino', 'Topo', 'Grillo', 'Chulla', 'Guagua', 'Ñato', 'Calvo', 'Rulo', 'Pecas', 'Mudo', 'Profe'];
const APELLIDOS = ['Caicedo', 'Valencia', 'Estupiñán', 'Plata', 'Hincapié', 'Preciado', 'Méndez', 'Arboleda', 'Cifuentes', 'Ibarra', 'Mena', 'Quiñónez', 'Castillo', 'Angulo', 'Bolaños', 'Ayoví', 'Corozo', 'Minda', 'Guerrón', 'Chalá', 'Reasco', 'Tenorio', 'Benítez', 'Delgado', 'Montaño', 'Cortez', 'Salazar', 'Espinoza', 'Cevallos', 'Pazmiño', 'Palacios', 'Vera', 'Lara', 'Rojas', 'Guagua', 'Achilier', 'Erazo', 'Noboa', 'Ordóñez', 'Mina', 'Ramírez', 'Torres', 'Paredes', 'Zambrano', 'Andrade', 'Tituaña', 'Chicaiza', 'Toapanta', 'Guamán', 'Yépez'];
let _squads = null;
function allSquads() {
  if (_squads) return _squads;
  const r = makeRng(777), combos = [];
  for (const a of APODOS) for (const s of APELLIDOS) combos.push(a + ' ' + s);
  for (let i = combos.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [combos[i], combos[j]] = [combos[j], combos[i]]; }
  _squads = {}; let k = 0;
  for (const t of ALL_TEAMS) _squads[t.id] = [combos[k++], combos[k++], combos[k++], combos[k++]];
  _squads._next = k; _squads._combos = combos;
  return _squads;
}
// nombres fijos del rival: [arquero, defensa, medio, medio] + la estrella (delantero)
export function squadOf(team) {
  if (!team) return null;
  const q = allSquads()[team.id];
  return q ? [...q, team.star] : null;
}
// los bots de tu club también tienen nombre fijo (sale del código del club, no se guarda nada)
export function clubSquad(code) {
  const S = allSquads(), r = makeRng([...String(code || 'CLUB')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7));
  const pool = S._combos.slice(S._next), out = [];
  while (out.length < 5) { const n = pool[Math.floor(r() * pool.length)]; if (!out.includes(n)) out.push(n); }
  return out;
}
export const STYLE_LBL = { equilibrado: '⚖️ Equilibrado', defensivo: '🧱 Defensivo', 'presión alta': '🔥 Presión alta', contraataque: '⚡ Contraataque', 'por bandas': '↔️ Por bandas', 'toque corto': '🎯 Toque corto', pelotazo: '🚀 Pelotazo' };
export const teamById = (id) => ALL_TEAMS.find((t) => t.id === id) || null;

// group: partidos de fase de grupos; need: puntos para pasar a la eliminatoria; ko: rondas eliminatorias.
export const STAGES = [
  { id: 0, name: 'Segunda Categoría', pool: 'barrio', group: 3, need: 6, ko: ['Final de ascenso'], mate: 1.9, venue: 'tierra', prize: 300, reward: 'Ascenso a la Serie B' },
  { id: 1, name: 'Serie B', pool: 'serieB', group: 4, need: 7, ko: ['Final por el ascenso'], mate: 3.1, venue: 'barrio', prize: 600, reward: 'Ascenso a la Serie A' },
  { id: 2, name: 'Serie A', pool: 'serieA', group: 4, need: 7, ko: ['Final del campeonato'], mate: 4.4, venue: 'provincia', prize: 1200, reward: 'Campeón nacional: cupo a la Sudamericana' },
  { id: 3, name: 'Copa Sudamericana', pool: 'sud', group: 3, need: 6, ko: ['Final'], mate: 5.6, venue: 'grande', prize: 2500, reward: 'Clasificación a la Libertadores' },
  { id: 4, name: 'Copa Libertadores', pool: 'sud', group: 2, need: 4, ko: ['Semifinal', 'Final'], mate: 6.6, venue: 'altura', prize: 5000, reward: 'Pase al Mundial de Clubes' },
  { id: 5, name: 'Mundial de Clubes', pool: 'mundo', group: 0, need: 0, ko: ['Semifinal', 'Final'], mate: 7.6, venue: 'mundial', prize: 10000, reward: '¡Campeones del mundo!' },
  { id: 6, name: 'Modo Leyenda', pool: 'all', group: Infinity, need: 0, ko: [], mate: 8.6, venue: 'mundial', prize: 800, reward: 'Récords eternos', legend: true },
];

export const PAPERS = ['El Chulpi Deportivo', 'La Tarde Futbolera', 'Diario El Gol Barrial', 'El Hincha Madrugador', 'Extra Extra Fútbol', 'El Pelotazo'];
