// Equipos PARODIA (nombres inventados, no reales) y la escalera de la carrera.
import { makeRng } from '../sim/const.js';

// [nombre, corto, color1, color2, apodo, estrella, [arquero, defensa, medio, medio]]
const SERIE_A = [
  ['Barcelona Guayasamín SC', 'BGS', '#f5d000', '#111111', 'El Ídolo del Astillero', 'Benedetazo Díaz', ['Pepe Contreritas', 'Vallecillo', 'Kitu Damiancito', 'Jhonny Quiñonazo']],
  ['Eléctrico Puerto Viejo', 'EPV', '#1d4ed8', '#ffffff', 'Los Bombillos', 'Klimomotz', ['Vallerito', 'Legui Zamón', 'Mina de Focos', 'Nápoli de Pizza']],
  ['Liga de Quitumbe', 'LQU', '#ffffff', '#1e3a8a', 'Los Albos del Chullo', 'Deyverdura', ['Gonzalo Vallado', 'Riqui Minero', 'Villamielito', 'Lucas Rodriguito']],
  ['Independiente del Valle de los Chillos', 'IVC', '#111827', '#2563eb', 'Los Matagigantones', 'Charly Gonzálvez', ['Quintanilla', 'Schunke Chunche', 'Junior Sornozita', 'Alcivarazo']],
  ['El Nacionalito', 'NAC', '#dc2626', '#1e3a8a', 'Los Rojos del Cuartel', 'Fricson Borjita', ['Leodán Challa', 'Mazambomba', 'Jeison Chalaca', 'Borja de Mantequilla']],
  ['Aucas de la Gasolina', 'AUC', '#facc15', '#dc2626', 'El Ídolo del Surtidor', 'Ayrton Precioso', ['Iván Llaves', 'Burdisso Bus', 'Serpentina', 'Romario Bolazos']],
  ['Delfín de Manta Ray', 'DMR', '#facc15', '#1e40af', 'Los Atuneros', 'Ayuntamiento', ['Benja Cardenal', 'Aimará', 'Kliver Morenito', 'Perinciolín']],
  ['Macarrón de Ambato', 'MAC', '#7dd3fc', '#1e3a8a', 'Los Guaytambos', 'Fede Pazito', ['Rodri Rodriguero', 'Toño Espinaca', 'Gastón Blanquito', 'Telloso']],
  ['Deportivo Cuenca Mote Pillo', 'DCR', '#b91c1c', '#facc15', 'El Expreso Austral', 'Riverito Gol', ['Ferrerito Rocher', 'Nardelo', 'Edi Vegano', 'Romario Ibarrón']],
  ['Técnico Sin Título', 'TUA', '#dc2626', '#111111', 'El Rodillo de Cocina', 'Bryan Ñoña', ['Razzetazo', 'Stiwar Menaje', 'Liberman Torrezno', 'Estupinancito']],
  ['Orense Bananense', 'ORB', '#053d1c', '#facc15', 'Los Bananeros', 'Agustín Herradura', ['Rolo Silvato', 'Sixto Minutos', 'Angelito Menas', 'Pluasito']],
  ['Mushuc Runa del Ahorro', 'MRC', '#b91c1c', '#15803d', 'El Ponchito Rojo', 'Renatito Barra', ['Formentera', 'Biojote', 'Tomson Mindo', 'Freddy Minita']],
  ['Olmedo del Hornado', 'OLM', '#1e3a8a', '#dc2626', 'El Ciclón Andino', 'Detonador', ['Tolozano', 'Mallita Sig', 'Ushiñita', 'Pereazo']],
  ['Guayaquil City Boys', 'GCB', '#38bdf8', '#ffffff', 'Los Citadinos', 'Manu Palmita', ['Napa Napolitana', 'Ladinazo', 'Dixon Arroyito', 'Samborombón']],
  ['Universidad Chatoleí', 'UCH', '#93c5fd', '#1e3a8a', 'El Trencito Celeste', 'Londoño de Arroz', ['Lucas Cuevita', 'Palacitos', 'Cacciabueno', 'Rooney Troyano']],
  ['Cumbayá Hills FC', 'CUM', '#84cc16', '#ffffff', 'Los del Valle Fresco', 'Vernazazo', ['Alexi Limones', 'Paredón Paredes', 'Altunita', 'Maikel Valentín']],
  // añadidos en la 1.5 (siempre al final: el orden de los de arriba no cambia)
  ['Libertad Condimentada', 'LCO', '#f97316', '#111111', 'El Orgullo Repero', 'Orejuelita', ['David Cabezazo', 'Gruezote', 'Gabi Cortés', 'Elvis Patineta']],
  ['Manta Raya FC', 'MRF', '#38bdf8', '#ffffff', 'Los Pesqueros', 'Walter Chalaco', ['Chavecito', 'Nazarenito', 'Burbanito', 'Braian Ramirazo']],
  ['Leones de Peluche', 'LPE', '#facc15', '#7c2d12', 'Los de la Siesta', 'Melena Garrido', ['Bigote Zoo', 'Zarpazo Ruales', 'Rugido Pinto', 'Colmillo Lema']],
  ['Imbabura Gardenia SC', 'IGA', '#ffffff', '#1d4ed8', 'Los Gardenios', 'Jacson Pita Pan', ['Edi Recaldo', 'Coronelito', 'Gilmar Ceballitos', 'Pantojito']],
  ['Deportivo Quiteñito', 'DQT', '#1e3a8a', '#dc2626', 'Los Chullitas', 'Comachín', ['Calderito', 'Justiciero', 'Alemancito', 'Valarezongo']],
  ['Espolón de Policía', 'EPO', '#166534', '#dc2626', 'Los de la Ronda', 'Multa Benítez', ['Silbato Carpio', 'Sirena Bravo', 'Retén Aguas', 'Patrulla Ruiz']],
  ['Fuerza Amarillenta', 'FAM', '#fde047', '#111111', 'La Banana Mecánica', 'Zumbido Preciado', ['Panal Ortiz', 'Aguijón Mora', 'Miel Sánchez', 'Tractor Lindao']],
  ['Liga de Lojanísima', 'LLJ', '#ffffff', '#15803d', 'La Garra del Osito', 'Tamal Fábrega', ['Repe Ordóñez', 'Cecina Larrea', 'Horchata Uchuari', 'Café Vivanco']],
];

const SERIE_B = [
  ['Gualaceo Rosero', 'GUA', '#facc15', '#0625b9', 'El Jardín Goleador', 'Denilsonrisa', ['Denzel Quiñonete', 'Garis Minuto', 'Godoyito', 'Silvano Estación']],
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
  // añadidos en la 1.5 (siempre al final: el orden de los de arriba no cambia)
  ['Liga de Portoviejazo', 'LPV', '#15803d', '#ffffff', 'La Capirita', 'Cuerito Cristhian', ['Macías Manía', 'Cangancho', 'Uquillitas', 'Arboledita']],
  ['10 de Octubre FC', 'DOC', '#38bdf8', '#ffffff', 'Los Pasaditos de Fecha', 'Reison Arroyuelo', ['Obregoncito', 'Chichandé', 'Pontón de Playa', 'Orovio de Oro']],
  ['22 de Julio y Medio', 'VJM', '#dc2626', '#16a34a', 'Los del Feriado', 'Calendario Mina', ['Lunes Caicedo', 'Martes Quiñónez', 'Quincena Ayoví', 'Puente Largo']],
  ['Cuenca Juniorcitos', 'CJU', '#1d4ed8', '#facc15', 'La Bombonerita Azuaya', 'Romancito', ['Mote Pelado', 'Cuy Asado', 'Cascarita Bermeo', 'Río Tomebamba']],
  ['Tinto de Verano FC', 'TVF', '#7f1d1d', '#fde68a', 'Los Copa Llena', 'Uva Rosales', ['Corcho Lugo', 'Barril Pinto', 'Sorbito Parra', 'Brindis Salas']],
  ['San Antojo de Ibarra', 'SAI', '#b45309', '#ffffff', 'Los Talladores', 'Cincel Rosero', ['Madera Potosí', 'Gubia Chuquín', 'Nogal Recalde', 'Lija Montesdeoca']],
  ['Vargas Tortas', 'VTO', '#16a34a', '#ffffff', 'Los Pasteleros', 'Crema Valencia', ['Bizcocho Klinger', 'Merengue Tenorio', 'Relleno Nazareno', 'Velita Estacio']],
  ['América de Quitumbre', 'AMQ', '#15803d', '#ffffff', 'El Equipo Cebollita', 'Guayasamincito', ['Jordan Estupendo', 'Jere Ruizeñor', 'Velizito', 'Cortezano']],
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
  // añadidos en la 1.5 (siempre al final: el orden de los de arriba no cambia)
  ['Patria y Pan FC', 'PPF', '#dc2626', '#facc15', 'Los Patricitos', 'Himno Vargas'],
  ['Río Aguarrico', 'RAG', '#0ea5e9', '#16a34a', 'Los del Oriente', 'Chorro Grefa'],
  ['Clan Juvenilla', 'CLJ', '#ffffff', '#1e40af', '100% Sangolqueños', 'Narciso Minita', ['Zumbadito', 'Vayas Donde Vayas', 'Quillupanguito', 'Marwin Pitágoras']],
  ['Chacaritas de Jean', 'CHJ', '#dc2626', '#111111', 'Los Funebreros Mini', 'Botón Freire'],
  ['Astillerito FC', 'ATF', '#facc15', '#1d4ed8', 'Los Astilleros', 'Tablón Baque'],
  ['Baños Ciudad de Melcocha', 'BCM', '#ea580c', '#fde68a', 'Los Melcocheros', 'Cascada Villacís'],
  ['Anacondita FC', 'ANA', '#166534', '#fde047', 'Los Enroscados', 'Abrazo Shiguango'],
  ['Búhos Trasnochados', 'BTR', '#78350f', '#fef3c7', 'Los Ojerosos', 'Café Cargado'],
];

const SUDAMERICA = [
  ['Bocha Juniors', 'BOC', '#1d4ed8', '#facc15', 'Los Xeneizes Truchos', 'Merentielito', ['Leandro Breycito', 'Figalito', 'Paredón Leandro', 'Belmontaña']],
  ['Río de la Plata FC', 'RPL', '#ffffff', '#dc2626', 'Los Millonetas', 'Driussito', ['Centurión Romano', 'Portillito', 'Thiago Almohada', 'Fausto Verano']],
  ['Flamenco Carioca', 'FLA', '#dc2626', '#111111', 'El Mengão de Juguete', 'Pedrito Gol', ['Rossi de Arroz', 'Leo Ortigas', 'De Arrascuela', 'Paquetaxo']],
  ['Palmeritas', 'PAL', '#15803d', '#ffffff', 'El Verdão Mini', 'Vitor Rocón', ['Lombito', 'Giayaba', 'Felipe Andersón', 'Maurición']],
  ['Corinto Paulista', 'COR', '#111111', '#ffffff', 'El Timão Trucho', 'Memphis Depaypay', ['Huguito Souzafón', 'Matheuzote', 'Garrote Rodrigo', 'Bidoncito']],
  ['Peñarol Carbonero', 'PEÑ', '#facc15', '#111111', 'Los Manyas', 'Arezote', ['Britoso', 'Pezzellita', 'Leo Fernandito', 'Remediazo']],
  ['Nacional del Sur Montevideo', 'NSM', '#ffffff', '#1d4ed8', 'Los Bolsilludos', 'Maxi Gomita', ['Mejillón Luis', 'Rogelito', 'Bottazo Rubén', 'Boggioli']],
  ['Cola-Cola del Cacique', 'CCC', '#ffffff', '#111111', 'El Eterno Capitán', 'Jerall Astudillazo', ['Maxi Muñozo', 'Olguinazo', 'Bastián Silbato', 'Moyita']],
  ['Millonarios Bogotanos', 'MBO', '#1d4ed8', '#ffffff', 'Los Embajadores', 'Leo Castrol', ['Burraito', 'Sarabiado', 'Cuadradito', 'Dewar Victorioso']],
  ['Atlético Nacional de la Arepa', 'ANP', '#15803d', '#ffffff', 'El Verdolaga', 'Morelitos Gol', ['Armanito', 'Haydarín', 'Cardonazo', 'Mateus Uribín']],
  ['Alianza Limeña', 'ALI', '#1e3a8a', '#ffffff', 'Los Íntimos', 'Eryc Castillito', ['Duartazo', 'Chavecín', 'Gaiborcito', 'Pavesito']],
  ['Universitario Crema', 'UCR', '#fef3c7', '#991b1b', 'Los Cremas', 'Lapaduladora', ['Romerito Diego', 'Santa Marianita', 'Calcaterraza', 'Conchita Jairo']],
  ['Cerro Porteño Guaraní', 'CPG', '#1d4ed8', '#dc2626', 'El Ciclón Guaraní', 'Iturbetún', ['Roffolito', 'Fabri Dominguero', 'Morelazo', 'Almendrita']],
  ['Olimpia del Tereré', 'OLP', '#ffffff', '#111111', 'El Decano', 'Derlis Gonzálvez', ['Olveirita', 'Bentaberry Pie', 'Richard Ortega', 'Alfarito']],
  ['Bolívar Altura FC', 'BOL', '#38bdf8', '#ffffff', 'La Academia del Aire', 'Cauterucho', ['Lampezinho', 'Arreaga la Bola', 'Ervin Vaquita', 'Robson Mateo']],
  ['Caracas Arepa FC', 'CAF', '#991b1b', '#ffffff', 'Los Rojos del Ávila', 'De Santitos', ['Frankarlitos', 'Pagano Luigi', 'Covea la Pelota', 'Gudiñito']],
  ['Santos Playero', 'SAN', '#ffffff', '#111111', 'El Peixe Feliz', 'Gabi Barbacoa', ['Diogenito', 'Veríssimo Bien', 'Neymarmota', 'João Schmidito']],
  ['Gremio Gaúcho', 'GRE', '#38bdf8', '#111111', 'El Tricolor del Sur', 'Braithwaitito', ['Wevertón', 'Kannemanía', 'Nardonito', 'Krovinovichi']],
  ['Racing Avellanero', 'RAC', '#7dd3fc', '#ffffff', 'La Academia', 'Maravillita Martínez', ['Cambesito', 'Di Cesarito', 'Zarachito', 'Kranevidrio']],
  ['Dependiente de Avellaneda', 'IRD', '#dc2626', '#ffffff', 'El Rey de Copas Trucho', 'Chimichurri Ávila', ['Blazquecito', 'Arias de Tango', 'Marconi Iván', 'Cabralito']],
  ['San Lorenzo de Almuerzo', 'SLP', '#1e3a8a', '#dc2626', 'El Ciclón Santo', 'Cuellito Alexis', ['Altamiranito', 'Arboledazo', 'Insaurraldo', 'Perruzzito']],
  ['Junior de la Arepa de Huevo', 'JAH', '#dc2626', '#ffffff', 'Los Tiburones', 'Muriel Bondad', ['Silveirita', 'Herrerita Edwin', 'Celis Celeste', 'Schmalbachata']],
  ['Sporting Cristalito', 'SCR', '#38bdf8', '#ffffff', 'Los Cerveceros', 'Irven Avilés', ['Renato Solsito', 'Lutigre', 'Canchita Gonzálvez', 'Benaventura']],
  ['The Strongest Andino', 'TSA', '#facc15', '#111111', 'El Tigre de La Paz', 'Darwin Lomito', ['Banegasa', 'Jusinito', 'Chumacerote', 'Welchito']],
  ['Vélez el Fortincito', 'VEL', '#ffffff', '#1d4ed8', 'El Fortín', 'Álex Veronés', ['Marchiorito', 'Mammanita', 'Lanzinito', 'Robertonazo']],
  ['Estudiantes de la Plata Fina', 'EPF', '#dc2626', '#ffffff', 'Los Pincharratas', 'Carrillito Guido', ['Iacovichi', 'Rojito Marcos', 'Principito Sosa', 'Piovito']],
  ['Inter de Puerto Alegrías', 'IPA', '#dc2626', '#ffffff', 'El Colorado', 'Carbonerito Johan', ['Anthonio', 'Torrecitas Félix', 'Alan Patricio', 'Villagrita']],
  ['Deportivo Cali Salsa', 'DCS', '#16a34a', '#ffffff', 'Los Azucareros', 'Dinennito', ['Gallesito', 'Caldereta', 'Bebeloto Reynoso', 'Cuellarín']],
  ['Amérika del Calentao', 'ACR', '#dc2626', '#ffffff', 'La Mechita', 'Adrián Ramitos', ['Montoyita Juan', 'Rosero de Pan', 'Carrascalito', 'Yeison Guzmancito']],
  ['Defensor Deportista', 'DFC', '#7c3aed', '#ffffff', 'Los Violetas', 'Lozanito Brian', ['Dawsonrisa', 'Machadito', 'Barrioso', 'Biscayzazo']],
  // añadidos en la 1.5 (siempre al final: el orden de los de arriba no cambia)
  ['São Pablo de los Fritos', 'SPF', '#ffffff', '#dc2626', 'El Tricolor Frito', 'Callerito Jonathan', ['Rafaelito Mãos', 'Arboledón Robert', 'Lucas Mouraleja', 'Bobadillita']],
  ['Gallo Mineiro de Pelea', 'GMP', '#111111', '#ffffff', 'El Gallito', 'Cassierrita', ['Everzón', 'Natanaelito', 'Scarpado Gustavo', 'Fredericão']],
  ['Fluminencia', 'FLU', '#7f1d1d', '#15803d', 'El Polvo de Arroz', 'Hulkito Verde', ['Fabioso', 'Thiago Silbón', 'Martinellito', 'Savarinho']],
  ['Vaso da Gama', 'VAS', '#111111', '#ffffff', 'Los Navegantes', 'Colidiosito', ['Leo Jardinero', 'Puma Rodriguete', 'Lescanito', 'Thiago Mendoza']],
  ['Crucero do Brasil', 'CRU', '#1d4ed8', '#ffffff', 'La Zorrita Celeste', 'Kaio Jorginho', ['Cassito', 'Viñamar', 'Mateo Pereirão', 'Gersonrisa']],
  ['Rosario Centralita', 'ROS', '#1e3a8a', '#facc15', 'Los Guerreritos', 'Fideíto Di Marea', ['Conanito', 'Sandezazo', 'Pol Fernandete', 'Ibarrita Franco']],
  ['Lanús Granadina', 'LAN', '#7f1d1d', '#ffffff', 'Los Granates Dulces', 'Toto Salviento', ['Losadito', 'Morgantino', 'Marcelino Pan', 'Loaizita']],
  ['Santa Fe de Bogotazo', 'SFB', '#dc2626', '#ffffff', 'El Expreso Rojito', 'Rodallegol', ['Mosquerita', 'Victorino Moreno', 'Omarcito Fer', 'Zapatazo Alexis']],
  ['U. Catolítica de Chile', 'UCC', '#ffffff', '#1d4ed8', 'La Franjita', 'Amaro Peruco', ['Cristo del Riíto', 'Dazita', 'Barracita', 'Carcamito']],
  ['Ciencianito del Cusco', 'CIE', '#dc2626', '#fef3c7', 'El Papá de los Helados', 'Souzita Cristian', ['Falconcito', 'Becerrito', 'Hohbergamota', 'Caparocito']],
];

const MUNDO = [
  ['Real Madriz', 'RMZ', '#ffffff', '#a16207', 'Los Merenguitos', 'Mbapanqué', ['Curtuá de Pan', 'Militón', 'Belingüino', 'Valverdura']],
  ['Barçalona Tiqui Tacos', 'BTT', '#1e3a8a', '#b91c1c', 'Los Culesitos', 'Rafiña Coladinha', ['Joan Garcilaso', 'Cubarsito', 'Pedrito Pases', 'Gavilán']],
  ['Mánchester Cítrico', 'MCT', '#7dd3fc', '#ffffff', 'Los Limoncitos', 'Jalando Gol', ['Donarrumba', 'Rubén Días Buenos', 'Kovachicho', 'Cherkito']],
  ['Bayern Mostaza', 'BMO', '#dc2626', '#ffffff', 'Los Salchicheros', 'Harry Queque', ['Neuerito', 'Upa Mecano', 'Kimichurri', 'Musialoca']],
  ['Paris Saint-Baguette', 'PSB', '#1e3a8a', '#dc2626', 'Los Parisinos', 'Dembelelé', ['Chevaliercito', 'Jaquimi', 'Vitiña de Uva', 'Fabián Rueditas']],
  ['Al-Ahly Pirámide', 'AAP', '#dc2626', '#ffffff', 'Los Faraones', 'Shahatito', ['Shenagüi', 'Darito', 'Attiático', 'Tawfikito']],
  ['Urawa Samurai Reds', 'URS', '#dc2626', '#111111', 'Los Samuráis', 'Komorico', ['Nishikagua', 'Miyamotor', 'Kanekito', 'Gustafsón']],
  ['Monterrey de la Carne Asada', 'MCA', '#1e3a8a', '#ffffff', 'Los Rayados', 'Ocampitos', ['Andradita', 'Arteagazo', 'Oliver Torresmo', 'Ambricito']],
  // añadidos en la 1.5 (siempre al final: el orden de los de arriba no cambia)
  ['Inter Mi Amor', 'IMA', '#f9a8d4', '#111111', 'Las Garcitas', 'Lio Mesita', ['Ríos Nuevo', 'Reguilón Regalón', 'De Paulito', 'Casemirón']],
  ['Chelsea de Avena', 'CHA', '#1d4ed8', '#ffffff', 'Los Azulitos', 'João Pedrusco', ['Dibujo Martínez', 'Fofanita', 'Cole Palmera', 'Hendersonso']],
  ['Juventud Eterna de Turín', 'JET', '#111111', '#ffffff', 'La Señora Jovencita', 'Yildizote', ['Grabarita', 'Gattito', 'Locatellín', 'Koopmanteca']],
  ['Inter de Milanesa', 'IMI', '#1e40af', '#111111', 'Los Apanados', 'Lautarito Martín', ['Pepe Martinelli', 'Akanjito', 'Zielinskito', 'Sucicito']],
  ['Borussia Tortamund', 'BVT', '#fde047', '#111111', 'Los Amarillos Panaderos', 'Guirasol', ['Kobelito', 'Schlotterbeso', 'Nmechita', 'Belingüino Menor']],
  ['Atlético Colchonero', 'ACO', '#dc2626', '#ffffff', 'Los Colchonetas', 'La Arañita Julián', ['Oblakito', 'Llorentón', 'Kokete', 'Varguitas Obed']],
  ['Benfica de Nata', 'BNA', '#dc2626', '#ffffff', 'Las Aguilitas', 'Pavlidisco', ['Trubincito', 'Langletito', 'Aursnesito', 'Sudakito']],
  ['Oporto Seguro', 'OPS', '#1d4ed8', '#ffffff', 'Los Dragoncitos', 'Samurái Omo', ['Claudio Ramitos', 'Bednarekito', 'Gabri Veigazo', 'Froholdito']],
  ['Al Hilo Dental', 'AHD', '#1e3aba', '#ffffff', 'Los Olas Azules', 'Watkinito Ollie', ['Al Owaisito', 'Kuliboli', 'Nevecitas Rubén', 'Milinkovichas']],
  ['Wydad Casablanqueada', 'WYD', '#dc2626', '#ffffff', 'Los Rojos del Té', 'Ganvoulita', ['Ghanimito', 'Moufidito', 'Jabranito', 'Hassounito']],
  ['Mamelodía Sundowns', 'MSU', '#facc15', '#15803d', 'Los del Sol Bailarín', 'Raynersito', ['Onyanguito', 'Ndamanito', 'Mokoenita', 'Allendito']],
  ['Liverpul de Marisco', 'LIV', '#b91c1c', '#ffffff', 'Los Rojitos del Puerto', 'Isaquito', ['Alisón Becerro', 'Van Daik Dique', 'Wirtzito', 'Mac Alistar']],
  ['Arsenal de Empanadas', 'ARE', '#dc2626', '#ffffff', 'Los Cañoneritos', 'Sakapuntas', ['Rayita David', 'Salibita', 'Odegarden', 'Zubimendito']],
  ['Galatasaray de la Papaya', 'GSP', '#b91c1c', '#facc15', 'Los Leoncitos', 'Leroy Sanéate', ['Chakirito', 'Davinsón Sanchón', 'Gundogán', 'Gabi Sarita']],
];

const STYLES = ['equilibrado', 'defensivo', 'presión alta', 'contraataque', 'por bandas', 'toque corto', 'pelotazo'];

function build(list, tier, lvMin, lvMax, seed) {
  const r = makeRng(seed);
  return list.map((t, i) => ({
    id: `${tier}-${i}`, name: t[0], short: t[1], colors: [t[2], t[3]], nick: t[4], star: t[5], sq: t[6] || null, // sq: arquero, defensa y dos medios (parodias de jugadores reales)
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
const OLD_N = {barrio:34,serieB:24,serieA:16,sud:30,mundo:8}; // cuántos había en la 1.4
let _squads = null;
function allSquads() {
  if (_squads) return _squads;
  const r = makeRng(777), combos = [];
  for (const a of APODOS) for (const s of APELLIDOS) combos.push(a + ' ' + s);
  for (let i = combos.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [combos[i], combos[j]] = [combos[j], combos[i]]; }
  _squads = {}; let k = 0;
  const isNew = (t) => +t.id.split('-')[1] >= OLD_N[t.tier]; let e = combos.length - 1; // los equipos nuevos toman nombres del final: así no cambian los jugadores que ya conocían
  for (const t of ALL_TEAMS) _squads[t.id] = isNew(t) ? [combos[e--], combos[e--], combos[e--], combos[e--]] : [combos[k++], combos[k++], combos[k++], combos[k++]];
  _squads._next = k; _squads._combos = combos;
  return _squads;
}
// nombres fijos del rival: [arquero, defensa, medio, medio] + la estrella (delantero)
export function squadOf(team) {
  if (!team) return null;
  const q = allSquads()[team.id];
  return q ? [...(team.sq || q), team.star] : null;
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

// La escalera del fútbol de Ecuador y de las copas. Las fases de cada torneo (grupos, llaves, ascensos y descensos) están en src/career/torneo.js.
export const STAGES = [
  { id: 0, name: 'Segunda Categoría', pool: 'barrio', mate: 1.9, venue: 'tierra', prize: 300, reward: 'Ascenso a la Serie B' },
  { id: 1, name: 'Serie B', pool: 'serieB', mate: 3.1, venue: 'barrio', prize: 600, reward: 'Ascenso a la Serie A' },
  { id: 2, name: 'Serie A', pool: 'serieA', mate: 4.4, venue: 'provincia', prize: 1200, reward: 'Campeones nacionales: cupo a la Libertadores' },
  { id: 3, name: 'Copa Sudamericana', pool: 'sud', mate: 5.6, venue: 'grande', prize: 2500, reward: 'Clasificación a la Libertadores' },
  { id: 4, name: 'Copa Libertadores', pool: 'sud', mate: 6.6, venue: 'altura', prize: 5000, reward: 'Pase al Mundial de Clubes' },
  { id: 5, name: 'Mundial de Clubes', pool: 'mundo', mate: 7.6, venue: 'mundial', prize: 10000, reward: '¡Campeones del mundo!' },
  { id: 6, name: 'Modo Leyenda', pool: 'all', group: Infinity, need: 0, ko: [], mate: 8.6, venue: 'mundial', prize: 800, reward: 'Récords eternos', legend: true },
];
// formato de la 1.5 a la 1.9.4: las ligas que ya estaban empezadas se terminan así (partidos de tabla, equipos, vueltas y eliminatorias; pasan 2)
export const STAGES_15 = [[6, 7, 1, ['Final de ascenso']], [6, 7, 1, ['Final por el ascenso']], [6, 7, 1, ['Final del campeonato']], [6, 4, 2, ['Final']], [6, 4, 2, ['Final']], [3, 4, 1, ['Octavos de final', 'Cuartos de final', 'Semifinal', 'Final']]];
// formato de la 1.4: los torneos que ya estaban empezados se terminan con estas reglas
export const STAGES_14 = [[3, 6, ['Final de ascenso']], [4, 7, ['Final por el ascenso']], [4, 7, ['Final del campeonato']], [3, 6, ['Final']], [2, 4, ['Semifinal', 'Final']], [0, 0, ['Semifinal', 'Final']]];

export const PAPERS = ['El Chulpi Deportivo', 'La Tarde Futbolera', 'Diario El Gol Barrial', 'El Hincha Madrugador', 'Extra Extra Fútbol', 'El Pelotazo'];
// cómo juega cada rival y qué hacer: sale en la sala y en la presentación del partido
export const STYLE_TIP = { 'presión alta': 'Te persiguen arriba: suéltala rápido y busca el espacio a su espalda', defensivo: 'Se encierran atrás: paciencia, ábrela a las bandas y prueba de lejos', contraataque: 'Te esperan y salen disparados: no la pierdas con todos arriba', 'por bandas': 'Atacan por los costados: tapa los centros', 'toque corto': 'La tocan mucho: cierra los pases en vez de correr detrás', pelotazo: 'Mandan balones largos: cuida la espalda de tu defensa' };
