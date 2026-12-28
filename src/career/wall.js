// MURO DE HINCHAS: comentarios de la gente después de cada partido (apoyo, haters, rivales burlones, chistes y análisis).
// Sale al lado del periódico. Se arma igual en todas las PCs (misma semilla), así todos leen lo mismo.
import { makeRng } from '../sim/const.js';

const NICK_A = ['hincha', 'barra', 'ñaño', 'pana', 'tia', 'don', 'el_verdadero', 'sufridor', 'crack', 'gol', 'chulpi', 'encebollado', 'vecino', 'profe', 'abuelito', 'la_mama_de', 'cachudo', 'mijo', 'reina', 'patojo', 'doña', 'el_chato', 'la_flaca', 'tio', 'compadre', 'lic', 'ing', 'taxista', 'canguil', 'cevichero'];
const NICK_B = ['futbolero', 'de_corazon', 'del_barrio', 'fiel', 'loco', 'analista', 'mañoso', 'tactico', 'pelotero', 'bravo', 'desde_la_tribuna', '_ec', 'oficial', 'real', 'sufrido', 'del_sur', 'de_la_esquina', 'sin_filtro', 'cuentas', 'chismoso', 'de_siempre', 'fanatico', 'cero_envidia'];
const AV = ['🧔', '👵', '👴', '🧑', '👩', '👨‍🦱', '🧑‍🦲', '👱', '🧕', '🤠', '😎', '🦁', '🐶', '🐔', '⚽', '🥁', '👨‍🦳', '👩‍🦰', '🧑‍🍳', '🦊', '🐯', '🐸', '🤓', '😤', '🥳'];
const pick = (r, a) => a[Math.floor(r() * a.length)];
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ''));

// ---- ánimo general ----
const WIN = [
  '¡QUÉ PARTIDAZO! {club} es otra cosa 🔥🔥', 'Les dije que íbamos a ganar y nadie me creyó 😤', '{sc} y a dormir tranquilos 😴', 'Esto ya huele a campeonato 🏆',
  'Mi abuelita lloró de la emoción, gracias {club} ❤️', 'Que alguien le avise a {rv} que el partido ya terminó 😂', '¡VAMOS CARAJO! Este equipo es pura garra 💪',
  'Ni con la mamá de {rv} en la cancha nos ganaban', 'Jugamos como en el FIFA pero en la vida real 🎮', 'Hoy se celebra con encebollado para todos 🍲', 'Qué orgullo de equipo, no tengo palabras 🥹',
  'Y a {rv} les tocó la del barrio, gracias por venir 👋', 'Estoy afónico de tanto gritar 😮‍💨', 'Les pasamos por encima y sin pedir permiso 🚜', 'Se les notaba la categoría desde el primer minuto 😎',
  'Mañana no voy a trabajar, estoy de fiesta 🥳', 'El barrio entero cantando en la calle, qué noche 🎶', '¡Eso es {club}, carajo! Siempre arriba ⬆️', 'Me pellizqué tres veces para ver si era real 😭', 'Que se repita la próxima semana, por favor 🙏', 'Hoy sí dormí con la camiseta puesta 👕', 'Así se juega, con hambre y con cabeza 🧠', 'Me abracé con un desconocido y ahora es mi compadre 🫂', '{rv} vino de paseo y se llevó {sc} de recuerdo 🧳', 'El equipo me debía una alegría y me la pagó con intereses 💛', 'Mi papá apagó la tele y se quedó sonriendo solo 😌', 'Este plantel tiene algo, no sé qué es, pero lo tiene ✨', 'Pónganle candado a este equipo, que nadie se vaya 🔒', 'Vi el partido en la tienda y el dueño regaló colas 🥤', 'Cada pase tenía intención, qué gusto verlos así 👏', 'Tres puntos y la semana ya cambió de color 🌈', 'Nadie daba un sucre por nosotros y miren ahora 😏',
];
const DRAW = [
  'Un empate que sabe a nada 😐', 'Ni fu ni fa. Hay que meterle más ganas', 'Por lo menos no perdimos… 🫠', 'El arco de {rv} tenía candado 🔒', 'Partido para dormir la siesta 😴',
  'Dos puntos que se fueron volando ✈️', 'Faltó pegada, faltó todo 😮‍💨', 'Con ese empate no se hace historia, ojo', 'Pagué entrada para ver un 0 a 0 disfrazado 🙃', 'Un puntito es un puntito, a seguir 🤷', 'Lo bueno: no perdimos. Lo malo: todo lo demás', 'Empatamos y siento que perdimos, qué raro 😕', 'Se jugó con miedo a perder, y así no se gana', 'Un punto suma, pero no me pidan que aplauda 🙃', 'Faltó el último pase, siempre falta el último pase 😩', 'Al menos el arco terminó con vida 🧤', 'Partido trabado, como puerta de casa vieja 🚪', '{rv} salió contento con el empate, nosotros no tanto', 'Sumamos. Poquito, pero sumamos 🪙',
];
const LOSE = [
  'Qué vergüenza… mejor me voy a ver novelas 📺', 'Así no se puede, {club}. ASÍ NO 😡', 'Pagué la entrada para ESTO 💸', 'Que se vaya todo el equipo, menos el utilero', 'Defensa de mantequilla 🧈', 'Ya ni mi perro quiere ver los partidos 🐶', 'Mañana a entrenar doble turno, sin excusas',
  'Hoy hasta el canguil me supo amargo 🍿', 'Dolió más que la cuenta de la luz ⚡', 'Les dije que la táctica estaba mal y me dijeron loco', 'Me duele el alma, me duele el bolsillo y me duele la cabeza 🤕', 'No pasa nada, hay revancha… creo 😶',
  '{rv} no era tan bueno, nosotros fuimos peores 😤', 'Esto se arregla con trabajo, no con quejas. Pero igual me quejo 😅', 'Voy a llorar un ratito y mañana seguimos 😢', 'Cambien el esquema, cambien al DT, cambien la pelota 🔄', 'Hoy no, pero se viene la buena, fe ciega 🙏', 'Apagué el celular para no leer a los de {rv} 📵', 'Hoy perdió hasta el que vendía el agua 🥤', 'Nos ganaron todas las segundas pelotas, así es imposible', 'No corrieron, caminaron con estilo 🚶', 'Me puse la camiseta de la suerte y ya veo que no sirve 👕', 'Que alguien explique qué pasó, porque yo no entendí nada 🤯', 'Nos leyeron el partido como periódico viejo 📰', 'Perder se puede, perder así no 😠', 'Voy a ver la repetición a ver si cambia el resultado 🔁', 'Mi hijo me preguntó por qué somos de este equipo… no supe qué decir 😔', 'Salimos dormidos y despertamos cuando ya era tarde ⏰', 'Duele, pero el lunes me pongo la camiseta igual 💙',
];
// ---- marcador ----
const BIG_WIN = ['¡{sc}! Esto fue una masacre, pobre {rv} 😭', 'Goleada histórica, que lo cuenten mis nietos 👴', '{sc}. Hay que pedirle perdón a {rv}… o no 😈', 'Pasamos la aplanadora 🚜🚜', '¡Fiesta de goles! Se me acabó la voz 🗣️', 'Paren ya, que {rv} tiene familia 😂', '{sc} y todavía querían más, qué hambre 🍽️', 'El marcador se quedó sin números 🔢'];
const BIG_LOSE = ['{sc}… no tengo palabras, solo lágrimas 😭', 'Nos hicieron pasar la vergüenza del año 🫣', 'Hay que revisar hasta quién nos hizo el uniforme 👕', 'Goleada en contra, a esconderse unos días 🏃', '{sc}. Mejor apago el televisor y me voy a dormir 📴', 'Me fui en el tercero y me encontré a medio estadio en la parada 🚌', '{sc}. Eso no es un resultado, es un regaño 📢', 'Que devuelvan la entrada y el pasaje 🎫'];
const CLOSE_WIN = ['Ganamos por la mínima pero ganamos, ¡a celebrar! 🎉', 'Qué sufrimiento, casi me da un infarto 💓', 'Ganar así es más lindo, con el corazón en la mano ❤️‍🔥', 'Todo el partido mordiéndome las uñas y al final… ¡GANAMOS! 😭', 'Por un pelito, pero los tres puntos no preguntan cómo 😮‍💨', 'Ganar sufriendo también es ganar, díganle a mi corazón 🫀', 'El último minuto duró como dos horas ⏳'];
const CLOSE_LOSE = ['Perdimos por un golcito, qué dolor 😖', 'Pudo ser cualquiera, se nos fue por detalles 🥲', 'Estuvimos a nada, a NADA 🤏', 'La suerte no estuvo de nuestro lado hoy 🍀', 'Un descuido y adiós partido, así de cruel es esto 😣', 'Merecíamos el empate, por lo menos el empate 😞', 'Por un gol… uno solito 🫠'];
const PENS_WIN = ['¡PENALES! Nunca más me pongo así de nervioso 😰 ¡Pero ganamos!', 'Los penales me quitaron diez años de vida 🧓 pero qué alegría', 'Ese portero se merece una estatua en la plaza 🗿'];
const PENS_LOSE = ['Los penales son una lotería cruel 💔', 'Hasta el último penal creí… hasta el último 😢', 'Por penales no, por favor, otra vez no 😭'];
// ---- contexto ----
const FINAL_W = ['¡LA FINAL! Esto es historia del barrio escrita con tinta de oro 🏆', 'Final ganada, el cielo está de fiesta ✨', 'Mi papá lloró, mi mamá lloró y yo también 😭🏆'];
const FINAL_L = ['Una final perdida duele el triple 💔', 'Estuvimos tan cerca de la copa… tan cerca 😭', 'Se escapó la final, pero hay que levantarse 💪'];
const KO = ['En eliminatoria no hay margen, y {club} lo sabe ⚔️', 'Esto de jugar a vida o muerte me envejece 🧓', 'Uno se juega todo en un partido así, qué nervios 😬', 'Llave de ida y vuelta: aquí hay que tener cabeza fría 🧊', 'Estos partidos se juegan con el corazón en la garganta 😮', 'No dormí pensando en esta llave, y hoy tampoco voy a dormir 🌙'];
const NIGHT = ['Jugar de noche con esas luces da ambiente de Champions ✨🌙', 'Qué lindo el partido de noche, parecía una película 🎬'];
const RAIN = ['Con ese aguacero el balón parecía jabón 🧼', 'Se mojó la cancha y se mojó el hincha 🌧️', 'Llovió y nadie se movió de la tribuna, eso es fidelidad ☔'];
const FOG = ['No se veía nada con esa neblina 🌫️', 'Yo creo que hubo goles que nadie vio por la niebla 🌁'];
const STREAK3 = ['¡{n} seguidas! Esto ya es racha de campeón 🔥', 'Van {n} victorias al hilo, que no pare la fiesta 🎉', 'Con {n} triunfos seguidos ya nadie nos baja 😎'];
const REVENGE_LOST = ['{rv} otra vez… ya es personal 🥵', 'Contra {rv} siempre nos pasa lo mismo, qué cruz 😩'];
const NEXT = ['Ahora toca {nx}, a no confiarse eh 👀', 'Para el próximo contra {nx} necesitamos concentración total 🎯', '{nx} viene con todo, ¡a preparar la defensa! 🧱', 'Rumor: {nx} ya está estudiando cómo jugamos 🕵️', '{nx} no regala nada, hay que ir con todo 💥', 'Ya quiero que sea el partido con {nx} ⏰', 'Mi pronóstico contra {nx}: sufrimos, pero sacamos algo 🔮', '¿Alguien va a ver a {nx}? Yo llevo el bombo 🥁'];
const MONEY_W = ['Con la taquilla ya alcanza para mejorar el arquero 🧤', 'Esa plata de la taquilla se la merecen todos 🪙', 'A ver si el club invierte en un médico 🩺'];
const BOARD_LOW = ['La directiva ya está nerviosa, ojo 👔', 'Dicen que la directiva está pensando en cambios… 😬'];
const FAME_HIGH = ['Ya hasta salimos en la radio 📻 qué locura', 'Mi tía que vive en España ya sigue al club 🇪🇸'];
// ---- jugadores (humanos) ----
const GOAL1 = ['Golazo de {n}, lo vi 20 veces 🔁', '{n} la metió y el barrio explotó 💥', 'El gol de {n} es candidato a mejor del año 🏅', '{n} anotó y mi abuelita bailó cumbia 💃'];
const GOAL2 = ['{n} con doblete, ese man no es de este planeta 👽', 'Dos goles de {n}, que le paguen doble 💰', '{n} está endemoniado hoy 😈'];
const GOAL3 = ['¡HAT-TRICK DE {N}! Que le hagan una estatua 🗿🔥', '¡TRES GOLES DE {N}! Me tiemblan las piernas 🫨', '{n} se llevó la pelota a casa 🎁 (hat-trick)'];
const AST1 = ['Qué pase de {n} 🎯 eso no se enseña', '{n} puso la pelota en bandeja 🍽️', 'La asistencia de {n} fue pura magia 🪄'];
const AST2 = ['{n} con {a} asistencias, el cerebro del equipo 🧠', '{n} repartiendo pases como panes en la panadería 🥖', 'Con {a} asistencias, {n} es el arquitecto de la noche 📐'];
const SH_MISS = ['{n} pateó {sh} veces y nada… ni en el FIFA fallo tanto 😤', 'Que alguien le regale una brújula a {n} para encontrar el arco 🧭', '{n} le tiró a todo… menos al arco 🥲', 'La pelota de {n} dio la vuelta al mundo y no entró 🌍'];
const SAVE3 = ['{n} atajó TODO, muro total 🧱🧤', 'El arco de {n} está cerrado por vacaciones 🔒', '¡{n} voló como Superman! 🦸', '{n} merece el premio al mejor guante 🏆🧤'];
const TK3 = ['{n} ganó todos los duelos, ¡qué defensa! 🛡️', 'Nadie pasa por donde está {n} 🚧', '{n} quitó tantos balones que debería cobrar comisión 😂'];
const GHOST = ['¿{n} jugó hoy? No lo vi en toda la cancha 🔍', 'A {n} lo buscan hasta con la linterna del celular 🔦', '{n} estaba de turista en el campo 📸', 'Creo que {n} se quedó dormido en el vestuario 😴'];
const MVP_BOT = ['El bot {n} jugó mejor que los humanos 🤖😂', 'Mi voto de figura es para {n}, el bot 🤖', '{n} (bot) se llevó el partido, qué humillación para los de carne y hueso 🫠'];
const BOT_GOAL = ['El bot {n} metió gol, ya merece contrato 🤖⚽', '{n} anotó… y ni cuenta de Instagram tiene 📱'];
const REF = ['El árbitro estaba pagado, no me cambien de opinión 🙈', '¿Ese juez tiene lentes o es decorativo? 👓', 'Pidan VAR para el árbitro, no para la jugada 📺', 'Árbitro: nota 1/10, y es por pura lástima 📝', 'Pitó al revés y todavía se puso bravo 😡'];
const DOG = ['El perro que entró a la cancha merece un contrato 🐶', 'Lo mejor del partido: el perrito corriendo 🐕', 'Que el perro firme por {club}, ya ganó el cariño del barrio 🐾'];
const VUVU = ['Quién fue el de la vuvuzela 😭 tengo los oídos pitando', 'Esa vuvuzela me dejó sordo para toda la semana 📯', 'Vecino de la vuvuzela: te estamos viendo 👁️'];
const FAN = ['El hincha que se metió a la cancha corrió más que los 10 jugadores juntos 🏃', 'Seguridad: 0 · Hincha: 1. Qué zigzag 😂', 'Quién dejó entrar al hincha? Que lo fichen de extremo ⚡', 'Ese fanático tenía más ritmo que nuestro delantero 🤣'];
const VAR = ['El VAR revisó 3 minutos y dijo lo que todos vimos 📺', 'VAR: "revisando…" Yo: ¡ya es gol! 😤', 'Con VAR o sin VAR, el gol fue legal y punto ✅', 'Ese VAR se tardó más que mi internet 🐢'];
const DTC = ['El DT vio amarilla por protestar, ya ni los técnicos se aguantan 🟨', 'Tarjeta para el profe, qué vergüenza 😅', 'El DT se llevó la amarilla y ni jugó 😂'];
const FIGHT = ['¡Qué bronca! El árbitro tuvo que separarlos 🥊', 'Se armó la pelea y el árbitro de bombero 🧯', 'Amarilla para los dos, así se calman 🟨🟨', 'Eso fue un partido de fútbol o de boxeo? 🥊'];
const GF = ['La novia de {n} apareció en la cancha y se robó el show 💋', '{n} se quedó mirando a su novia y hasta ahí llegó el partido 😂'];
const GRANDPA = ['El abuelito festejando el gol, mi favorito de la noche 👴🎉', 'Ese abuelito baila mejor que los jugadores 🕺'];
// ---- haters / rivales / réplicas ----
const HATE_ANY = ['Pura suerte nomás 🙄', 'Sobrevalorados 🥱', 'Yo jugaba mejor en la escuela y era arquero', 'El VAR de mi barrio dice que fue offside', 'Muy lentos, parecen tortugas 🐢', 'Mi sobrino de 8 años juega mejor y no cobra 💸', 'Overrated total 🤡', 'No entiendo qué le ven a este equipo 🤷', 'Yo tengo mejores jugadores en mi grupo de WhatsApp ⚽📱', 'Jugaron con el freno de mano puesto 🚗', 'Le ganan a cualquiera y ya se creen la gran cosa 🙃', 'Mucho festejo y poco fútbol 🥱', 'Ese equipo es puro humo 💨', 'Cuando jueguen contra uno bueno, conversamos', 'Vi pintura secarse y fue más emocionante 🎨', 'Con ese estilo no llegan ni a la esquina 🚏', 'El balón les tiene miedo a ellos, no al revés ⚽', '¿Esto es fútbol o un simulacro de sismo? 😂', 'Les falta todo, menos cuento 📖', 'Dos pases seguidos y ya piden estatua 🗿', 'El arquero rival ni se despeinó 💇', 'Yo con chancletas les hago dos goles 🩴', 'Tanta bulla por eso, qué pereza 😴', 'Pasan más tiempo celebrando que entrenando 🕺', 'No me convencen ni con video editado 🎞️', 'El mejor jugador fue el poste 🥅', 'Le sobra camiseta a más de uno ahí 👕', 'Ese mediocampo tiene más huecos que mi calle 🕳️', 'Los inflan en las noticias y en la cancha se desinflan 🎈', 'Vine a criticar y me la pusieron fácil 😌', 'Mi equipo de los domingos les gana con resaca 🥴', '¿Dónde firman para que dejen de jugar? 📝', 'Se cansan antes que yo subiendo las gradas 🪜', 'Nivel de recreo, y del recreo corto 🔔', 'Un día de estos les toca un equipo serio y se acaba el cuento 😏', 'Bajo a mi perro a la cancha y mejora la defensa 🐕', 'Hasta la barrera se movía más 🚧', 'Dicen que tienen táctica. Yo no la vi 🔍', 'Juegan como mi internet: a ratos 📶', 'Con esa puntería no le dan ni a una vaca parada 🐄'];
// apoyo que sale ganen o pierdan
const APOYO = ['Pase lo que pase, yo soy de {club} hasta el último día 💙', 'Gracias por dejarlo todo en la cancha, muchachos 👏', 'A este equipo se lo quiere, no se lo negocia ❤️', 'Mi guagua ya se sabe el nombre de todos los jugadores 👶', 'Los sigo desde que no los seguía nadie 🫶', 'Fuerza, muchachos, que el barrio está con ustedes 💪', 'No hay lluvia ni trabajo que me quite un partido de {club} ☔', 'Cada semana mejoran un poquito, se nota el trabajo 📈', 'Yo confío en este grupo, tienen corazón 🫀', 'Un saludo a los que viajan a ver al equipo, ustedes son gigantes 🚌', 'Mi abuelo me hizo hincha y yo haré hinchas a mis hijos 👴👦', 'Con esa entrega, el resultado llega solo 🙌', 'Qué bonito es tener un equipo que te represente 🥹', 'Aplausos para los que nunca salen en la foto: utileros, médicos y cocineras 👏', 'Hay equipo, hay hambre y hay hinchada. Lo demás viene solo 🔥', 'Lloré, grité y volvería a hacerlo mañana 😭', 'Que nadie les quite las ganas de soñar, {club} ✨', 'Yo pongo la voz, ustedes pongan las piernas 📣', 'Aquí tienen a su jugador número 12 1️⃣2️⃣', 'Hasta mi suegra se hizo hincha, eso ya es un título 😂', 'La camiseta pesa y ellos la saben llevar 👕', 'Tomen agüita y descansen, que los necesitamos enteros 💧', 'Este equipo me alegra hasta los lunes ☀️', 'No somos los más grandes, somos los más fieles 🫡', 'Cuando duden, miren la tribuna: ahí vamos a estar 🏟️', 'Guarden este mensaje: este grupo va a hacer historia 📌'];
const RIVAL_WIN = ['Jajaja {club} ni con 12 jugadores 🤡', 'Vuelvan cuando aprendan a patear 😂', '{rv} manda en este barrio, acostúmbrense 😈', 'Gracias por los puntos, {club} 💅', '¡Eso es {rv}! Los bailamos de principio a fin 💃', '¿Trajeron pañuelos o les prestamos? 🤧', 'Pasen por la tienda de {rv}, hay descuento para tristes 🛍️', '{sc}, pónganlo de fondo de pantalla 📱', 'Les ganamos caminando 🚶😂', 'Gracias por venir, cierren la puerta al salir 🚪', 'Otro día será, {club}… otro año, mejor 😇'];
const RIVAL_LOSE = ['Robo descarado, el árbitro era primo de ellos 😤', 'La próxima los bailamos, anoten 📝', 'Ganaron de pura suerte, la cancha estaba torcida', 'Hoy no jugamos, mañana les ganamos 😠', '{club} tuvo suerte, nada más. Anótenlo 📝', 'Nos ganaron hoy, pero la revancha va a ser durísima 🔥', 'Disfruten hoy, que en la próxima se acaba la fiesta 😒', 'Con ese árbitro gana cualquiera 🙄', 'Nos faltaban tres titulares, eso no lo cuentan 🤐', 'Jugamos mejor y perdimos, así de injusto es esto 😡', 'Ya quisieran la hinchada de {rv} 📣', 'No se agranden, fue un accidente 🚑'];
const REPLY_LOVE = ['Cállate que tú ni vas al estadio 😂', 'Hater detectado 🚨', 'Anda a llorar a otro lado 😭', 'Y tú qué, jugaste alguna vez? 🤔', 'Bloqueado por envidioso 🚫', 'Ve a ver tu equipo, ahí sí hay de qué llorar 🤣', 'Qué mal pierde la gente 🙄', 'Tantos años de hincha y sigues sin entender el fútbol 🤦', 'Opinas mucho para no ver los partidos 👀', 'Te leo y me río, gracias 😂', 'El que critica siempre está en primera fila, qué curioso 🍿', 'Vuelve cuando tu equipo gane algo 🏆', 'Respira, toma agüita y vuelve a escribir 💧', 'Nadie te preguntó, pero gracias por la vista 👋', 'Tanto odio cansa, date una vuelta por el parque 🌳', 'Guárdalo, te lo recuerdo cuando salgamos campeones 📌'];
const REPLY_SUPPORT = ['Siempre con el equipo, en las buenas y en las malas 💪', 'Ya vamos a volver, fe 🙏', 'Tranquilos que esto se arregla', 'Un mal día lo tiene cualquiera 🫂', 'El que cree no se rinde, vamos 🔥', 'Pa\' adelante {club}, no se bajen 💙', 'Aquí seguimos, no se deja solo al equipo 🤝', 'De peores hemos salido 💪', 'Una caída no borra todo lo que hicieron ❤️', 'Aplausos igual, se notó el esfuerzo 👏', 'Mañana sale el sol y pasado mañana ganamos ☀️', 'Yo no me bajo del bus, ni aunque se pinche 🚌'];
const REPLY_RIVAL_W = ['Lloren más 😂', 'Cuando ganen algo me avisan 📞', 'Qué envidia les da 😎', 'Te presto un pañuelo 🤧', 'El marcador habla, tú solo escribes 📊', 'Para la próxima lleguen a jugar 😌', 'Respeto, pero hoy te tocó 🤫'];
const REPLY_RIVAL_L = ['Ya les toca, esperen nomás 😤', 'Calma, que en la revancha hablamos 🔥', 'Ni ustedes se la creen 🙃', 'Disfruta, que dura poco ⏳', 'Nos vemos en la tabla al final 📈', 'Hoy hablas tú, mañana hablamos nosotros 😤', 'Una golondrina no hace verano 🐦'];
const TAGS = { w: ['#VamosCarajo', '#Imparables', '#OrgulloDelBarrio', '#ModoCampeón', '#NoNosParaNadie', '#FelizBarrio'], d: ['#ParaLaProxima', '#Empate', '#HayQueMejorar', '#UnPuntito'], l: ['#FueraTodos', '#QuéPena', '#AúnCreemos', '#NoPasaNada', '#LaRevanchaVa', '#DuelePeroSeguimos'] };

// ---- según la categoría: del grupo del barrio a la conversación mundial ----
const LV_BARRIO = [
  'Yo lo grabé todo con mi celular, ya lo subo cuando compre megas 📱', 'Perdón que se mueva el video, estaba con el guagua en brazos 😅', 'Mi primo hizo la entrevista con el celular prestado jajaja 🎤', 'La cancha tenía un hueco y ahí se tropezaron todos 🕳️',
  'Vecinos, ¿quién se llevó el balón? Era prestado ⚽', 'El árbitro era el tío de la tienda, por eso pitaba así 😂', 'Después del partido hubo empanadas, gracias doña Rosa 🥟', 'Se me acabó la batería justo en el gol 😭🔋', 'Éramos 40 personas y sonábamos como 4 mil 🥁',
  'Mañana hay minga para arreglar el arco, vayan 🔨', 'Alguien dejó un zapato en la cancha, está en la tienda 👟', 'Nadie nos conoce todavía… todavía 😏', 'Se escuchaba más el perro que el narrador 🐕', 'Hoy vi el partido desde el techo de mi casa 🏠', 'De esta canchita de tierra salen los grandes ⭐', 'El marcador era una pizarra y se borró con la garúa 🌧️', 'El balón cayó en la casa de don Luis y no lo quiere devolver ⚽', 'Hicimos vaca para los chalecos, faltan dos dólares 🪙', 'Se jugó con un arco más chiquito que el otro, medí yo 📏', 'Mi mamá gritó más que todos juntos 📢', 'Al medio tiempo hubo naranjas para todos 🍊', 'La línea de cal ya no se ve, hay que pintar 🖌️', 'Paró el partido porque pasó el camión del gas 🚚', 'Hoy la tribuna fue la vereda del frente 🪑', 'El que filma, filme de lado por favor 🙏', 'Terminamos jugando con la luz de los carros 🚗', 'Mañana todos a lavar camisetas donde la vecina 🧺',
];
const LV_NAC = [
  'Ya nos pasan por la radio, qué emoción 📻', 'Salimos en Canguil TV, mi mamá grabó la pantalla 📺', 'La entrada ya cuesta 5 dólares, se nota que subimos 🎟️', 'Vine en bus cuatro horas y valió la pena 🚌', 'Vi a dos niños con la camiseta del equipo en el centro 🥹', 'Ya hay camisetas piratas en el mercado, somos famosos 👕',
  'En la tabla ya nos miran con respeto 📊', 'Los de la capital recién se enteran que existimos 😎', 'El comentarista dijo mal el nombre otra vez 🙃', 'Esta categoría ya es otra cosa, aquí nadie regala nada 😤', 'El estadio tiene baño y todo, qué nivel 🚽', 'Mi jefe me dejó salir temprano por ver esto 🙌', 'Hicimos fila desde las seis de la mañana 🌅', 'Ya nos piden autógrafos en el terminal 🖊️', 'El periódico nos puso en la página dos, subiendo 📰', 'Llevé a mi abuelo al estadio por primera vez 👴', 'La barra estrenó bombo nuevo, se sintió 🥁', 'Aquí cada punto vale oro, no se regala ni uno 🪙', 'En el trabajo ya todos saben de qué equipo soy 🏢', 'El narrador se quedó sin aire en la última jugada 🎙️', 'Vendieron hasta las gradas de atrás 🏟️', 'Se armó caravana desde el barrio, pitos y todo 📯',
];
const LV_INT = [
  'Desde Buenos Aires: estos juegan en serio 🇦🇷', 'Aquí en Madrid son las 3 a.m. y sigo despierto 🇪🇸', 'Who are these guys?! Amazing team 🤯', 'Que time é esse? Joga muito! 🇧🇷', 'Tendencia mundial, y yo los vi en la cancha de tierra 🥹', 'El dron de la tele hizo una toma de película 🎬', 'Los analistas europeos ya hicieron un hilo de 40 mensajes 🧵', 'Hay ojeadores en la tribuna, cuiden a los nuestros 👀',
  'Mi hijo ya no pide camisetas de otros equipos ❤️', 'El himno, las luces, la gente… se me puso la piel de gallina 🎆', 'De la canchita al mundo. Que nadie olvide de dónde salieron 🌎', 'Compré la entrada hace tres meses y no me arrepiento 🎟️', 'Desde Montevideo: respeto para ese equipo 🇺🇾', 'En Bogotá paramos la reunión para ver el partido 🇨🇴', 'What a match, greetings from Toronto 🇨🇦', 'Meu Deus, que time valente 🇧🇷', 'Desde Santiago: qué manera de correr 🇨🇱', 'Mi vecino en Milán ya preguntó dónde queda el barrio 🇮🇹', 'Crucé dos fronteras para estar en esa tribuna 🚌', 'Salieron en el resumen de cinco países 📺', 'Los de la tele ya aprendieron a decir bien el nombre 🎙️', 'Esa bandera gigante la cosieron doce vecinas 🧵',
];
const APP = [['Grupo «Vecinos del barrio»', 14, 60], ['Radio Barrio en vivo', 60, 300], ['Hinchada nacional', 900, 4000], ['Copa en vivo', 9000, 30000], ['Copa en vivo', 20000, 80000], ['Tendencia mundial', 200000, 900000], ['Tendencia mundial', 500000, 2000000]];

// textos que ya salieron en los últimos partidos: se evitan para que cada partido se sienta distinto
const RECENT = [], TPL = { last: '' }; // se guarda el texto sin nombres, para reconocerlo contra cualquier rival
export function fanWall(c, o) {
  try {
    const r = makeRng(((c.seed >>> 0) ^ Math.imul((c.matchNo | 0) + 13, 2246822519)) >>> 0);
    const club = c.club.name, rv = o.rival.name, res = o.res || {};
    const gf = res.gf | 0, ga = res.ga | 0, sc = `${gf}-${ga}`, dif = Math.abs(gf - ga);
    const nx = o.next && o.next.rival ? o.next.rival.name : '';
    const v = { club, rv, sc, nx, n: '', a: '', sh: '', N: '' };
    const user = (rival) => rival ? (String(rv).split(/\s+/)[0] || 'rival').toLowerCase().replace(/[^a-záéíóúñ0-9]/gi, '') + '_' + pick(r, ['fan', 'barra', 'hasta_la_muerte', 'oficial', 'brava', 'furia']) + (r() < 0.5 ? (r() * 99 | 0) : '')
      : pick(r, NICK_A) + '_' + pick(r, NICK_B) + (r() < 0.4 ? (r() * 999 | 0) : '');
    const out = [];
    const used = new Set();
    // elige un texto de la lista que no se haya usado y lo llena con los datos
    const fresh = (arr, vv) => { let opts = arr.filter((t) => !used.has(t) && !RECENT.includes(t)); if (!opts.length) { const L = arr.filter((t) => !used.has(t)).sort((a, b) => RECENT.lastIndexOf(a) - RECENT.lastIndexOf(b)); opts = L.slice(0, Math.max(1, L.length >> 2)); } const t = pick(r, opts.length ? opts : arr); used.add(t); TPL.last = t; return fill(t, { ...v, ...(vv || {}) }); };
    const push = (arr, kind, vv, extra = {}) => { out.push({ u: '@' + user(kind === 'rival'), av: kind === 'rival' ? pick(r, ['😈', '🤡', '😏', '🦹']) : pick(r, AV), txt: fresh(arr, vv), tpl: TPL.last, kind, likes: Math.floor((kind === 'hate' ? 8 : 20) + r() * (kind === 'love' ? 900 : 300)), ...extra }); };
    const re = (arr, p, vv) => (r() < p ? { re: { u: '@' + user(false), txt: fresh(arr, vv), tpl: TPL.last } } : {});
    const kindMood = o.win ? 'love' : o.draw ? 'meh' : 'hate';
    const res3 = o.win ? 'w' : o.draw ? 'd' : 'l';

    // lo que hizo cada humano
    for (const p of res.recs || []) {
      const n = p.name || 'el crack', g = p.g | 0, a = p.a | 0, sh = p.sh | 0, sv = p.sv | 0, tk = p.tk | 0, vn = { n, N: String(n).toUpperCase(), a, sh };
      if (g >= 3) push(GOAL3, 'love', vn); else if (g === 2) push(GOAL2, 'love', vn); else if (g === 1 && r() < 0.8) push(GOAL1, 'love', vn);
      if (a >= 2) push(AST2, 'love', vn); else if (a === 1 && r() < 0.6) push(AST1, 'love', vn);
      if (sh >= 3 && g === 0) push(SH_MISS, 'hate', vn, re(REPLY_SUPPORT, 0.6, vn));
      if (sv >= 3) push(SAVE3, 'love', vn);
      if (tk >= 4) push(TK3, 'love', vn);
      if (g === 0 && a === 0 && sh <= 1 && sv === 0 && tk <= 1 && r() < 0.5) push(GHOST, 'hate', vn, re(REPLY_LOVE, 0.9, vn));
    }
    // bots
    if (res.mvpName && !(res.recs || []).some((p) => p.name === res.mvpName)) push(MVP_BOT, 'joke', { n: res.mvpName });
    const botScorer = (res.bots || []).find((b) => (b.g | 0) > 0);
    if (botScorer && r() < 0.7) push(BOT_GOAL, 'joke', { n: botScorer.name });
    // cosas que pasaron en el partido
    if (res.refErr > 0) { push(REF, 'hate'); if (r() < 0.6) push(REF, 'hate'); }
    if (o.revengeDone) out.push({ u: '@' + user(false), av: '😈', txt: `¡SE LO COBRAMOS A ${String(rv).toUpperCase()}! Deuda saldada 😈`, kind: 'love', likes: 200 + Math.floor(r() * 700) });
    else if (!o.win && !o.draw && o.rvBefore && o.rvBefore.lost >= 1) push(REVENGE_LOST, 'hate');
    if (res.vuvu) push(VUVU, 'joke'); if (res.dog) push(DOG, 'joke'); if (res.grandpa) push(GRANDPA, 'joke');
    if (res.fan) push(FAN, 'joke'); if (res.varN > 0) push(VAR, 'joke'); if (res.dtCard >= 0) push(DTC, 'joke'); if (res.fightN > 0) push(FIGHT, 'hate');
    if (res.gf_name) push(GF, 'joke', { n: res.gf_name });
    // marcador
    if (res.pens) push(o.win ? PENS_WIN : PENS_LOSE, o.win ? 'love' : 'hate');
    else if (dif >= 3) push(o.win ? BIG_WIN : BIG_LOSE, o.win ? 'love' : 'hate');
    else if (dif === 1) push(o.win ? CLOSE_WIN : CLOSE_LOSE, o.win ? 'love' : 'hate');
    // etapa / clima / racha
    if (o.fx && o.fx.knockout && /^final/i.test(o.fx.round || '')) push(o.win ? FINAL_W : FINAL_L, o.win ? 'love' : 'hate');
    else if (o.fx && o.fx.knockout && o.fx.leg !== 1) push(KO, 'meh');
    if (c.streak >= 3 && o.win) push(STREAK3, 'love', { n: c.streak });
    if (o.money && o.win && r() < 0.5) push(MONEY_W, 'meh');
    if ((c.board | 0) > 0 && c.board < 35) push(BOARD_LOW, 'hate'); else if ((c.fame | 0) > 70 && r() < 0.5) push(FAME_HIGH, 'love');
    if (o.res && o.res.wx === 'rain') push(RAIN, 'joke'); else if (o.res && o.res.wx === 'fog') push(FOG, 'joke'); else if (o.res && o.res.night) push(NIGHT, 'joke');
    if (nx && o.outcome !== 'failed') push(NEXT, 'meh', { nx });
    const storyN = out.length; // lo que pasó de verdad en el partido
    // ánimo general: varios comentarios
    const base = o.win ? WIN : o.draw ? DRAW : LOSE, nGen = 6 + Math.floor(r() * 4);
    for (let i = 0; i < nGen; i++) push(base, kindMood, null, !o.win && r() < 0.35 ? re(REPLY_SUPPORT, 1, v) : o.win && r() < 0.2 ? re(REPLY_LOVE, 1, v) : {});
    const lv = o.fx && o.fx.stage ? Math.max(0, Math.min(6, o.fx.stage.id | 0)) : 0, local = []; { const n0 = out.length; for (let i = 0; i < 3; i++) push(lv === 0 ? LV_BARRIO : lv < 3 ? LV_NAC : LV_INT, 'joke'); local.push(...out.splice(n0)); }
    // haters y rivales
    for (let i = 0; i < 4; i++) push(APOYO, 'love', null, { apoyo: 1 });
    const nHate = 4 + Math.floor(r() * 3);
    for (let i = 0; i < nHate; i++) push(HATE_ANY, 'hate', null, re(REPLY_LOVE, 0.7, v));
    const nRiv = 3 + Math.floor(r() * 2);
    for (let i = 0; i < nRiv; i++) push(o.win ? RIVAL_LOSE : RIVAL_WIN, 'rival', null, re(o.win ? REPLY_RIVAL_W : REPLY_RIVAL_L, 0.6, v));
    // 14 a 16 comentarios por partido, con al menos 2 de haters y 2 de apoyo: hasta 5 de lo que pasó, 3 de la categoría y el resto de ánimo/haters/rivales, al azar
    const shuf = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const total = 14 + Math.floor(r() * 3), story = shuf(out.slice(0, storyN)).slice(0, 5), rest = shuf(out.slice(storyN));
    const hasRiv = rest.find((x) => x.kind === 'rival'), hasHate = rest.filter((x) => x.kind === 'hate').slice(0, 2), hasLove = rest.filter((x) => x.apoyo).slice(0, 2);
    const pickd = [...story, ...local]; for (const x of [hasRiv, ...hasHate, ...hasLove]) if (x && pickd.length < total && !pickd.includes(x)) pickd.push(x);
    for (const x of rest) { if (pickd.length >= total) break; if (!pickd.includes(x)) pickd.push(x); }
    out.length = 0; out.push(...shuf(pickd));
    for (const x of out) { if (x.tpl) RECENT.push(x.tpl); if (x.re) RECENT.push(x.re.tpl); } while (RECENT.length > 260) RECENT.shift();
    const viewers = Math.floor((APP[lv][1] + r() * (APP[lv][2] - APP[lv][1])) * (0.7 + (c.fame | 0) / 150)); // cuánta gente mira depende de la categoría
    return { tag: pick(r, TAGS[res3]), viewers, app: APP[lv][0], items: out.slice(0, 16).map(({ apoyo, tpl, ...x }) => (x.re ? { ...x, re: { u: x.re.u, txt: x.re.txt } } : x)) };
  } catch { return null; }
}
