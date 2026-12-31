# CRACK FC Carrera — cómo jugar esta noche

## 1. Entrar al juego (cada jugador)
- Abre https://ruilovaalex.github.io/crack-fc/ en Chrome o Edge. No hay que instalar nada.
- Pasa ese link a tus compas por WhatsApp.
- Tu carrera se guarda en ese navegador: juega siempre desde el mismo navegador y la misma PC.
- Si no ves lo último, recarga con **Ctrl+F5**.

## 2. La primera vez
1. **Crea tu jugador**: nombre, dorsal, posición, estilo y look. Es la primera pantalla.
2. **Uno de ustedes (cualquiera)**: elige **CREAR CLUB (abrir sala)**, ponle nombre y colores, y pasa el **código de la sala** (por ejemplo `CLUB-3G74`) a tus compas. Siempre será el mismo código.
3. **Compas**: eligen **UNIRME A LA SALA DE UN AMIGO**, pegan el código y entran. El código queda guardado para la próxima vez.
4. El que abrió la sala aprieta **¡A JUGAR!** Cada humano va a su posición y los huecos los llenan bots.

## 3. Controles
| Tecla | Atacando | Defendiendo |
|---|---|---|
| Flechas | Moverse | Moverse |
| **Espacio** | **Tiro**: toque = raso al palo · mientras más lo mantienes, más fuerte y más arriba, a tope a los 0,85 s (picadita si el arquero sale a taparte); flecha en diagonal = a la esquina | **Despeje** si el balón está suelto en tu mitad · **quitarla al pie** si el rival está pegado |
| **S** | **Pase** (toque = corto, mantener = largo) | **Barrida** (cuando quieras, cada 2 s; si no tocas balón es falta) |
| **Shift** | **Correr** | **Presión**: vas solo encima del rival que lleva el balón |
| **D** | **Regate** | — |
| **Q** | **Pedir que un compañero pique al espacio** | — |
| C | Cambiar cámara | |

**Barrida:** la 2ª falta es amarilla. La 4ª es roja y ese jugador sale 20 segundos.

**Teclas 1, 2 y 3 (durante el partido):**
- **Jugando:** le pides algo al DT: 1 *¡Más ganas!* (presión arriba), 2 *¡Calma!* (tocarla), 3 *¡Atrás!* (cuidarla). Dura 20 segundos. Si juegan varios, hacen falta **dos de acuerdo**.
- **Tras una falta**, si te toca ser capitán: 1 reclamar (puede salir bien o costarte amarilla), 2 aceptar, 3 dar la mano.
- **Gol nuestro:** todos marcan 1, 2 o 3; si entran todos hay **festejo en combo** con el DT.

**Esc** vuelve atrás en los menús.

## 4. La carrera
Segunda Categoría → Serie B → Serie A → Copa Sudamericana → Copa Libertadores → Mundial de Clubes → **Modo Leyenda** (infinito).
Cada competición funciona como en la vida real (reglamentos de 2026; el Mundial, el de 2025):
- **Segunda Categoría:** hexagonal (pasan 2) → cuadrangular (pasa 1) → cuadrangular final: **suben los 2 primeros**.
- **Serie B:** 12 equipos. Los 6 primeros van al hexagonal de ascenso (**suben 2**) y los otros 6 al de descenso (**bajan 2**). Los puntos se conservan.
- **Serie A:** 16 equipos. 1.º a 6.º: hexagonal por el título (los 3 primeros van a la **Libertadores** y los otros 3 a la **Sudamericana**). 7.º a 10.º: cuadrangular por un cupo a la Sudamericana. 11.º a 16.º: hexagonal de descenso (**bajan 2**).
- **Copa Sudamericana:** 8 grupos de 4, ida y vuelta. El primero va a octavos; el segundo juega playoffs contra un tercero de la Libertadores. Octavos, cuartos y semifinal son a **ida y vuelta** (si el global empata, penales directos) y la **final es a un partido**. El campeón va a la Libertadores.
- **Copa Libertadores:** igual, pero pasan los 2 primeros del grupo y el tercero sigue en la Sudamericana. El campeón va al Mundial.
- **Mundial de Clubes:** 32 equipos, grupos de 3 partidos y desde octavos todo a un partido.
- Si los eliminan de una copa, vuelven a la Serie A a clasificar otra vez (del Mundial se vuelve a la Libertadores).
- **Duración de las ligas:** en 📅 Calendario el anfitrión elige *Corta* (una vuelta) o *Completa* (ida y vuelta, como en la vida real).
Al terminar cada partido cae **el periódico** con el resultado y el próximo rival.

## 5. Si algo falla
- Si se va el internet de un compa, su jugador pasa a ser bot. Cuando vuelve a entrar con el mismo código, recupera su lugar.
- Si sale la pantalla **"Algo falló"**: aprieta **Reintentar**. Si se repite, **Copiar reporte** y mándalo por WhatsApp.
- La carrera se guarda sola después de cada partido y se conservan las últimas 5 copias. En la sala tienes **Exportar copia** para guardarla aparte.
- F11 = pantalla completa · F5 = recargar.

## 6. Comprobar que todo funciona (5 minutos)
Corre `npm test` en esta carpeta (o `node tests/run-all.mjs`). Debe terminar en **TODO OK**.

## Ayudas
- **Balón suelto o por el aire:** si eres el más cercano y no tocas las flechas, tu jugador va solo a buscarlo. Una marca amarilla muestra dónde va a caer.
- **Pared (pase y corre):** pásala a un compañero bot y sal corriendo hacia adelante: te la devuelve al primer toque al espacio por donde vas.
- **Recibir:** el pase busca tus pies y tu jugador sale a su encuentro.
- **Faltas:** se cobran como tiro libre (rivales a 5 m; apunta con flechas y patea con Espacio o pasa con S). **Falta dentro del área = penal**: apunta con las flechas y patea.

## Mejoras del club
Con las monedas 🪙 que ganan en cada partido, el anfitrión compra mejoras en la sala: Arquero, Defensa, Medio campo, Delantera y Preparación física (5 niveles cada una). Mejoran a los bots de ese puesto y a los humanos que juegan ahí.

## Vida del modo carrera
- Antes de cada partido: presentación con la cámara recorriendo el estadio y la tarjeta del partido.
- En la sala: **📅 Calendario** del torneo (resultados en verde/amarillo/rojo y el próximo rival).
- Al ganar un torneo: celebración con trofeo y confeti.

## Rivalidades y vitrina
- Si un equipo les gana, queda como **cuenta pendiente 🔥**. Cuando vuelvan a enfrentarlo es **REVANCHA**: viene un poco más fuerte, pero ganarle da monedas extra.
- Al terminar cada torneo se entregan **premios de temporada** (Goleador, Asistencias, MVP, Muro) que quedan en la **🏅 Vitrina del club**.

## Créditos de sonido
- Público del estadio: **Gregor Quendel** — "Free Crowd Cheering Sounds" (CC-BY 4.0), https://opengameart.org/content/free-crowd-cheering-sounds · www.gregorquendel.com
- Golpes, patadas y palo: **Kenney** — "Impact Sounds" (CC0), https://kenney.nl/assets/impact-sounds
- Botones: **Kenney** — "Interface Sounds" (CC0), https://kenney.nl/assets/interface-sounds
- Silbato: hecho por código.

## Clima
Algunos partidos se juegan con **🌧️ lluvia** o **🌫️ neblina** (en la altura hay más neblina). Es solo visual: el balón rueda igual.

## Novedades

### Versión 1.7: el equipo decide
- **Entrenamiento:** cada nivel te da puntos en *Plantilla* para velocidad, fuerza, tiro, pase, regate, defensa o arquero. Se nota en la cancha y en el cuerpo.
- **Fichajes:** hay compañeros que reciben ofertas y se van; en *Plantilla* puedes fichar a otros.
- **El DT pregunta y el equipo vota** (antes del partido, en el medio tiempo y después). Si hay empate o nadie vota, decide él.
- **DT y jueces de línea en la banda:** gritan, festejan, reclaman y hasta patean la jaba.
- **Caras y cuerpos distintos** en cada equipo rival.
- **Más contacto con el balón:** pies, frente y manos del arquero llegan de verdad a la pelota.
- **Barrida cuando quieras**, con 2 segundos de recarga.
- El pase largo ya no vuelve de cabeza, el tiro fuerte de cerca baja al arco y pegarle desde media cancha ya no es gol fácil.
- En los penales el arquero elige un lado: apunta con ← y →.

### Versión 1.5.1: pies con vida
- **Pies con vida:** el jugador toca la pelota con cada paso, la pisa cuando está parado, la jala con la suela al retroceder o girar, estira el pie para recibir y acompaña pases y tiros con las dos piernas. Pases nuevos con el exterior y rasos firmes.
- **Narrador sin repetir:** cada frase sale una vez por partido (solo goles, atajadas y casi goles pueden volver, cuando ya salieron todas) y recuerda lo que oíste en partidos anteriores.

### Versión 1.5: del barrio a lo profesional
- **Detalles con vida:** goleadores bajo el marcador, velocidad y distancia de cada gol, doblete, hat-trick (caen gorras), empate y remontada, últimos segundos con latidos, flashes en la tribuna y palomas en las canchas de barrio.
- **Calendario** con todas las fechas y la racha de cada equipo en la tabla. El periódico celebra números redondos (10, 25, 50 goles…).
- **Cada categoría se siente distinta:** en Segunda llegan en camioneta, hay perro, apagón y cola con los vecinos; en Serie B llega el bus y los niños piden autógrafos; en Serie A aparecen el VAR y la prensa; en las copas y el Mundial hay ceremonia, premio al mejor y casi nadie se mete a la cancha. Al subir, un aviso cuenta qué cambia.
- **Encebollados en el medio tiempo:** llega el carrito y todos comen (se puede saltar).
- **Narrador** con frases para goles, atajadas, regates, faltas y sucesos.
- **Menú de pausa (Esc):** volumen general, narrador y música, comentarios sí/no, cambiar controles y salir. En línea el partido no se detiene.
- **Después del gol:** festejo más largo, luego VAR o sucesos, luego la repetición y los jugadores vuelven a su sitio antes del saque.
- **Pelota más pequeña y con 8 diseños** que cambian según el partido y la cancha; con lluvia, niebla o noche sale de color fuerte.
- **Regates nuevos:** bicicleta (3 formas), amague, elástico, croqueta, arrancón y ruleta con movimiento continuo.
- **Arquero con cuerpo de verdad:** el balón ya no lo atraviesa.
- **Liga con tabla (hasta la 1.9.4):** 7 equipos, 6 fechas y final entre los 2 primeros (Segunda, Serie B y Serie A). Las copas son grupo de 4 a ida y vuelta y final; el Mundial, 3 de grupo y luego octavos, cuartos, semifinal y final. Un torneo ya empezado termina con las reglas de antes.
- **48 equipos nuevos** (160 en total) y opción **Liga: 6 partidos + final** en el Torneo Rápido.
- **Nombres parodia:** equipos y jugadores salen de clubes reales de Ecuador, Sudamérica y el mundo (por ejemplo Real Madriz, Macarrón de Ambato o Jalando Gol). Casi 100 equipos tienen plantel parodia propio.
- **Arqueros según la categoría:** en Segunda dudan y sueltan balones; arriba achican, salen a los centros y reaccionan rápido.
- **Entrevistas según la categoría:** celular de la vecina, radio local, tele nacional, copas y mundial. En el celular salen de 10 a 12 comentarios, también según la categoría.
- **Festejo con cámara al goleador**, salida del expulsado y, tras un suceso, saque desde el medio (la bronca sigue con tiro libre porque es falta).
- Los jugadores ya no giran como trompo y el balón no te sigue si estás lejos.

### Versión 1.2 (para probar)
- **Retos** en el menú: seis entrenamientos con medallas, desafío del día y partido leyenda.
- **Clásico** contra tu rival de siempre, y camiseta y escudo propios en la pestaña Club.
- **Q** pide a un compañero que pique. Cerca del rival, si te quedas quieto o retrocedes, tu jugador lo mira de frente. Si un pase te pasa cerca, puedes cortarlo.
- Choques con peso, la red cede con el tiro y el balón rebota en los jugadores caídos.
- Animaciones nuevas: pases, tiros, taco, caídas, cansancio, arquero y reclamos.
- Mini cinemáticas de bronca, perro, dron, VAR, tarjetas y final. La calidad baja sola si la PC no alcanza.

### Estilo PS2 (diciembre 2026)
- Jugadores, público, estadios, bus, calle y túnel con el mismo estilo. Menús y marcador nuevos: el menú también se maneja con las flechas y Enter.
- **Filtro** (en el menú principal): Clásico PS2, Transmisión TV, Colores vivos o Sin filtro. **Gráficos**: Baja no usa filtro y es la más rápida; si cambias a Baja o desde Baja, recarga la página para el mejor suavizado.
- Festejos con más movimiento. Al pitazo final los ganadores se juntan a celebrar y los que pierden se quedan apenados.

### Estadios con vida
- **Vallas de publicidad nuevas:** carteles ilustrados con icono, texto y marco propio en cada estadio (pintados a mano en la cancha de tierra, neón en la sintética, grafiti en la calle, banderines de feria en provincia, guardas andinas en la altura, estilo surf en la playa). En el estadio grande y el moderno son **pantallas LED que rotan el anuncio**.
- **Cada estadio tiene vida y algo único:** tierra (ceibo gigante, ropa tendida al viento, perros dormidos, vendedor de canguil), sintética (puente peatonal, tienditas, cometas, globos), calle (mural gigante, parrillas con humo, tienditas), provincia (iglesia con campana, noria de feria, banda de pueblo, banderines), grande (dirigible y banderas), altura (volcán nevado con humo, nubes, cóndores, llamas), moderno (cámara aérea sobre la cancha, banderas y LED que late), playa (olas, gaviotas, faro con luz giratoria, muelle, palmeras que se mueven).
- Con gráficos en **Bajo** se muestran las vallas simples y sin animaciones.

### Más eventos en el partido
- **🏃 Invasión de hincha:** a veces un fanático salta a la cancha, corre en zigzag y seguridad lo persigue (junto al perro, el dron y el apagón).
- **📺 VAR de broma:** tras algunos goles el VAR "revisa" unos segundos y confirma el gol.
- **🟨 Tarjeta al DT:** a veces el técnico de un equipo ve amarilla por protestar.
- **🥊 Bronca:** ahora pasa bastante más seguido tras una falta; el árbitro llega, separa y saca **amarilla a los dos**.
- El muro de hinchas del celular comenta todos estos momentos.

### Torneo rápido y prórroga
- **🏆 Torneo rápido** en el menú de inicio: abre una sala y te da un **código** para pasárselo a tus amigos; armas el torneo (4, 6 u 8 equipos) y juegan juntos. No cambia tu carrera.
- **Se acabó el gol de oro:** si hay empate en un partido de eliminación se juega una **prórroga de 2 minutos** y, si sigue empatado, **penales**.

### Más fluidez y bots con noción de juego
- **Movimiento con peso:** arranque y freno mucho más rápidos y giros más nítidos; el balón va más pegado al pie con toques cortos.
- **Tiro:** un toque a **Espacio** sale raso y fuerte; **mantenerlo** lo eleva (vaselina, o picadita si el arquero está cerca). Ya no se eleva solo.
- **Animación:** la cabeza sigue al balón, los pasos no patinan, pisada marcada al frenar y la patada sigue de largo. El dibujo se interpola para verse más suave.
- **Bots más inteligentes (todos los equipos):** se ofrecen a un espacio libre, marcan hombre a hombre cubriendo el pase, eligen el rumbo menos poblado, sueltan el balón si los rodean y disparan desde un poco más lejos.

### Repetición, lesiones, tienda, muro de hinchas y Torneo Relámpago
- **Repetición del gol:** después del festejo se ve el gol otra vez en cámara lenta desde atrás del arco. Anfitrión: Espacio o Enter para saltarla.
- **Roja:** el que la recibe sale 20 segundos (se ve su cuenta atrás arriba) y luego vuelve a entrar por su mitad.
- **Lesiones:** solo les pasa a los **bots** de tu club (nunca a los humanos). Un suplente juega mientras tanto y el lesionado aparece con muletas en la enfermería de la pestaña Plantilla. La mejora nueva **🩺 Médico** los recupera antes y reduce las lesiones.
- **Tienda (pestaña 🛍️):** chimpunes de colores, vinchas, guantes, muñequeras y cadena para tu jugador, pagados con la plata del club. Lo que te pones lo ven todos en los partidos.
- **Muro de la hinchada:** al lado del periódico, después de cada partido, comentarios en vivo con apoyo, haters, rivales burlones y chistes que cambian según cómo jugaron (6 o 7 por partido, y en el siguiente cambian).
- **⚡ Torneo Relámpago (ahora es TORNEO RÁPIDO en el inicio):** torneo de una noche con 4, 6 u 8 equipos, 4 dificultades y partidos de 2 a 4 minutos. No toca tu carrera: ni monedas, ni nivel, ni trofeos.

### Súper mejora: cambio de lado, sala nueva, votos, fotos, copas y gala
- **Cambio de lado:** en el 2do tiempo los equipos cambian de portería, como en el fútbol real.
- **Sala nueva:** a la izquierda tu club, el rival (VS) y el botón ¡A JUGAR!; a la derecha pestañas (Partido, Plantilla, Club, Vitrina, Historia). Ya se puede bajar con la rueda del mouse.
- **Estadísticas de todos:** cada amigo ve sus goles, asistencias, tiros, pases, quites y atajadas; los bots también cuentan. La tabla del partido sale en el medio tiempo, en la pausa y en la sala (Último partido).
- **Votos del club:** cualquiera propone una mejora (arquero, estadio…) y todos votan 20 s. Gana la mayoría; si hay empate decide el anfitrión.
- **Más historias:** 26 situaciones nuevas (cábala, apuesta, fiesta, oferta, el niño hincha…) con decisiones que tienen consecuencias partidos después.
- **Animaciones:** fiesta en el vestuario, foto oficial (dos filas, 3-2-1 y flash) antes de cada final y al salir campeones, y desfile en bus por el barrio. Las fotos se guardan en el álbum.
- **Copas distintas:** cada torneo tiene su trofeo (Barrio, Bronce, Nacional, Plata, Continente, Globo Mundial y Diamante Leyenda).
- **Gala nueva:** presentador, 3 nominados por premio, sobre con suspenso, discurso del ganador, premios de broma (El incansable, Mejor bot del año), foto de la gala y fiesta.

### Toque de balón, regates y árbitro
- **Conducción con toques:** el balón ya no va pegado. Corriendo lo llevas cerca del pie con toques cortos (menos de 1 m); con **Shift** (sprint) los toques son un poco más largos. Tu jugador acompaña al balón entre toque y toque: no se pasa de largo ni lo deja escapar al girar.
- **Proteger el balón:** si un rival te presiona por detrás y no vas esprintando, tu jugador se cubre solo. Cuesta más quitártela, pero vas más lento y con presión se puede robar.
- **Regate (tecla de regate):** sin flecha hace la **bicicleta**; hacia adelante con un rival parado enfrente, **caño**; si el rival viene encima, **sombrerito**; sin nadie enfrente, **freno y arranque**. Hacia atrás sigue la ruleta y de costado el elástico.
- **Minimapa** transparente abajo al centro: la tecla **M** lo oculta o lo muestra.
- **Árbitro** en la cancha: sigue la jugada, señala las faltas y saca la amarilla o la roja.
- **Festejo con un clic:** cuando metes gol salen los festejos para que elijas uno.

### Se ve como transmisión de TV
- Luces con color de cine, cielo con degradado y reflectores que brillan de noche.
- Estadios con techos, torres de luz, bancas con suplentes y DT, y cámaras de TV. En el barrio hay postes con cables.
- Pasto gastado frente a los arcos, huellas en la tierra y la arena, y redes que se inflan con el gol.
- Botón **🖥️ Gráficos** en el menú: **Baja** para PC básicas, **Media** (normal) y **Alta** (sombras más finas).
- El amague ahora manda al defensa para el otro lado, los jugadores se empujan hombro a hombro y el arquero abre piernas y brazos para achicar el mano a mano.

### Juego aéreo y físicas nuevas
- **Cabezazo:** con el balón por el aire, aprieta **Tirar**: tu jugador va al balón y salta a tiempo. Apunta con las flechas. En tu campo despeja; con **Pase** la cabeceas a un compañero.
- **Chilena:** de espaldas al arco y con el balón alto, aprieta **Tirar** (sin flecha hacia el arco). Sale en cámara lenta. Si mantienes la flecha hacia el arco, hace cabezazo.
- **Palomita:** con el balón a media altura cerca del área rival, aprieta **Tirar** y te lanzas de cabeza.
- **Tijera:** sale sola cuando el balón te llega de costado a la altura de la cintura.
- **De primera:** aprieta **Tirar** o **Pase** antes de que te llegue la pelota y le pegas sin controlarla.
- **Centros:** un pase largo desde la banda en campo rival va al área a la altura de la cabeza. Si lo cargas más, va al segundo palo.
- **Picadita:** si el arquero sale encima y tiras sin correr, se la picas por arriba.
- **El balón tiene efecto:** el tiro fuerte cae y la vaselina flota. La estela cambia de color según el efecto.
- **Cada cancha rueda distinto:** la tierra y la arena frenan y pican raro, la sintética y el cemento corren, y en la altura el balón vuela un poco más.
- **Control:** de pecho o de muslo según la altura. Si apuntas con la flecha, el balón queda hacia ese lado.
- **Cuerpo:** los choques fuertes hacen trastabillar. Cansado aceleras menos. Presionando de cerca, defiendes de frente.
- **Teclas:** en el menú, "Configurar teclas" (cada uno en su PC). **C** cambia de cámara (normal, aérea, TV, detrás de tu jugador).
- **Shift cerca del rival** = hombro: gana el más fuerte; por detrás es falta.
- **Festejo de gol:** elígelo en "Editar mi jugador".
- **Decisiones:** a veces hay entrevista antes del partido o algo después (camiseta, escándalo, patrocinio). Responde uno de los que están en la sala, al azar; los demás miran.
- **Estadio y utilería:** se compran en la sala con monedas (solo el que abre la sala).
- **Álbum de recuerdos:** fotos de copas, de la novia y del equipo antes de las finales; se guarda en cada PC.

### Versión 1.7.1: arreglos
- El penal cargado ahora va adonde apuntas (fuerte y elevado).
- Movimientos más suaves: el cuerpo ya no salta al tocar el balón, los pies no patinan al girar y el arquero estira las manos hasta la pelota.
- En línea: las compras a medias ya no sacan a nadie del partido y las votaciones no se quedan pegadas si se cae el anfitrión.

### Versión 1.7.2: penales de verdad
- Si la prórroga termina empatada, la tanda se patea: ← → eligen la esquina y el tiro patea (tienes 9 segundos). Primero patean los jugadores humanos.
- El goleador ya no desaparece al celebrar y la cámara lo muestra entero.
- El narrador ya no se va callando con los partidos, y el público baja un poco cuando habla.

### Versión 1.7.3: pulido para jugar en línea
- Si el anfitrión salta la presentación, se quita para todos a la vez (antes los invitados la seguían viendo unos 12 segundos con el partido ya empezado).
- El torneo se llama "Torneo Rápido" en todas las pantallas.

### Versión 1.8.0: más justo y mejor conexión
- Solo es falta cuando de verdad golpean al rival. Las peleas son raras y como mucho una por partido.
- Los bots te quitan menos el balón, regatean menos y defienden mejor puestos entre tu arco y el que lleva la pelota. Los arqueros de categorías bajas ya no son tan torpes.
- El arquero no puede meterse un autogol al sacar: si apuntas a tu arco, el balón sale hacia adelante.
- Conexión: un paquete perdido ya no congela el partido.
- Cualquiera del equipo puede abrir la sala: el club se copia en la PC de cada amigo que entra. Si otro ya la abrió, entras a la suya.
- En la pausa (Esc) puedes cambiar los controles y tu puesto. El cambio se hace cuando se calma la jugada.

### Versión 1.9.0: físicas nuevas
- **Caídas de verdad:** cuando te barren o chocan fuerte, el cuerpo cae con peso según de dónde vino el golpe. Cada caída sale distinta, y después el jugador se sienta, se apoya y se para.
- **Movimientos nuevos:** al correr se inclina al arrancar, frenar y girar; la cabeza y los hombros giran antes que las piernas. Al patear planta un pie, echa la otra pierna atrás y golpea el balón. La bicicleta, el corte, la ruleta y la barrida también cambiaron.
- **Correr:** un poco más lento y con más peso.
- **Pases:** si mantienes la tecla hasta llenar la barra, el pase sale solo. El pase busca el hueco al lado del rival y nadie te la puntea mientras lo preparas (con una barrida sí te la quitan).
- **Robar el balón:** sobre todo con barridas. Si presionas casi un segundo pegado al rival, se la punteas y queda suelta.

### Versión 1.9.1: se siente como la beta y online más fluido
- **Balón y giros:** el balón va más pegado al pie, y si sueltas las teclas te frenas con él. El jugador ya no se va solo.
- **Cuerpo:** el tuyo, el del que lleva el balón y los que están cerca de otro jugador tienen músculos y peso todo el tiempo. Un roce los desequilibra y levantarse toma más tiempo.
- **Piernas:** al caminar ya no van agachados, al frenar apoyan los dos pies y de costado dan pasos cortos sin cruzar las piernas.
- **Cámaras:** se empieza con la normal con un poco más de zoom. Con la tecla de cámara siguen todas las de antes y una nueva, la cercana.
- **Online:** los demás se mueven parejo y casi donde de verdad están, tu frenazo se ve al instante y se envían menos datos.
- **Arreglo:** el contador para volver a barrerte daba un error y la imagen se detenía mientras recargaba.
- Todos los amigos necesitan la 1.9.1 para jugar juntos.

### Versión 1.9.2: el tiro, los arcos y los arqueros
- **Tiro como en la beta:** el balón vuela con gravedad y aire reales, y sale apuntado a una altura del arco. Un toque va raso al palo; si mantienes, sale más fuerte y más arriba (de 90 a 130 km/h). A tope de fuerza a veces se va por encima.
- **Arcos como en la beta:** la red es una tela que el balón estira, lo frena y lo deja caer. Suena al entrar y el gol se ve un segundo en cámara lenta.
- **Arqueros, estirada:** se tiran en el momento justo y a la altura del balón, y llegan con las manos (antes se pasaban de largo y atajaban a distancia).
- **Arqueros, manos:** atrapan más los tiros centrados, mandan al córner los de la esquina y dejan menos rebotes en el medio. Un cañonazo a la esquina les puede doblar la mano.
- **Arqueros, balón suelto:** si el balón viene rodando solo hacia el área, lo esperan y lo toman con las manos.
- El nivel del arquero se nota más: el malo reacciona tarde y el bueno llega.
- Todos los amigos necesitan la 1.9.2 para jugar juntos.

### Versión 1.9.3: pases más suaves y por el piso
- **Fuerza:** tus pases rasos salen un poco más suaves (cerca de 13 % menos) y son más fáciles de controlar.
- **Por el piso:** los compañeros, los rivales y los arqueros ya no elevan todo pase largo. Solo lo elevan si un rival tapa el camino o si el compañero está muy lejos (más de 26 m). Los centros siguen igual.
- Todos los amigos necesitan la 1.9.3 para jugar juntos.

### Versión 1.9.4: espacio al arquero
- **Saque de arco y balón en las manos:** los rivales esperan fuera del área. Si estás adentro, tu jugador sale solo; si estás afuera, no pasa de la línea.
- El área se abre cuando el balón sale de ella, cuando lo toca otro jugador o poco después de que el arquero lo suelta.
- **Arqueros:** esperan a que salgan los rivales y ya no sacan por donde hay uno tapando el pase.
- Todos los amigos necesitan la 1.9.4 para jugar juntos.

### Versión 1.13.1: revisión completa y arreglos

**Partido:** un penal pitado al final siempre se patea (el reloj lo espera). En el saque de arco el balón vuela a las manos del arquero en vez de aparecer ahí, y si había subido a atacar vuelve corriendo. Los bots llegan al balón antes de pegarle y ya no se quedan mirando un balón suelto si tú no vas por él.

**Online:** el balón ya no salta de un lado a otro cuando el internet va mal ni atraviesa la red o la valla, y tu jugador no se sale de la cancha, no se desliza en los penales ni se adelanta al cargar un tiro. Salir de la sala con una votación abierta ya no puede tocar tu propio club, y dos personas no pueden entrar con el mismo perfil.

### Versión 1.13.0: penales nuevos, física de choques y online más parejo

**Penales:** cámara fija detrás del pateador, carrera de verdad y un aro que muestra adónde va. ← → elige la esquina, mantén **Espacio** para darle altura y suelta para patear; si te pasas de fuerza, se va por arriba. De arquero, elige tu lado con ← → **antes** del tiro (Espacio = te quedas al centro).

**El balón:** rebota en las piernas según por dónde pega, ya no atraviesa el cuerpo de quien lo lleva, rueda y frena como en el pasto, y se controla cuando llega al pie. Si viene muy fuerte, si corres o si te aprietan, el primer toque se te va más largo.

**Online:** el balón en tus pies y tu patada responden al instante en tu pantalla, sin esperar al anfitrión. Si el internet va disparejo, el juego compensa las demoras y los rivales tiemblan mucho menos.

**Choques entre jugadores:** los decide el peso, la velocidad y el equilibrio, no la suerte. El chico y hábil arranca y gira más rápido; el grande tarda más en frenar, pero gana el hombro a hombro. Si ves venir el golpe, pones el cuerpo y aguantas.

### Versión 1.12.0: arquero, cinemáticas, quites y estadio completo

**Antes del partido:** salen los equipos caminando, suenan los himnos, la cámara busca a tu jugador y tu equipo se abraza en ronda. En los partidos grandes hay fuegos, luces apagadas y saludo de capitanes. En los penales hay duelo de miradas (se corta apenas cargas el tiro). Espacio o un toque salta la previa.

**De arquero:** un aro te marca por dónde va a pasar el tiro: celeste = espera, rojo = ¡ya! Flecha hacia el aro + Espacio = te lanzas. En el celular los botones dicen ATAJAR y ACHICAR, y con el balón en las manos DESPEJE y SAQUE.

**Quites, barridas y regates:** quien recibe un quite tropieza, trastabilla o cae según el golpe, y se levanta de corrido. Tiros y pases acompañan el balón con toda la pierna.

**Estadio:** techo, tribunas, pantalla, estatuas y fuegos ya se ven al instante en el editor, también en canchas de barrio.

**Popularidad, moral y directiva ahora sirven** (pestaña **Club**): la popularidad llena la tribuna y sube los patrocinios, la moral cambia cómo rinde el equipo y la directiva sube o baja los precios.

### Versión 1.11.0: tu estadio, mejor celular y jugadores más fluidos

**Personaliza tu estadio.** En la sala, pestaña **Club** → **🎨 Personalizar estadio** (lo hace el dueño del club). El estadio se ve de fondo y cambia al momento: arrastra para girarlo y acerca con dos dedos o con la rueda.
- **Cancha:** nombre, tipo, color y dibujo del pasto. **Vallas:** 4 frases tuyas con su dibujo, estilo y colores. **Arcos:** color de los postes y de la red.
- **Tribuna:** asientos, tamaño, techo y luces. **Hinchada:** colores de la gente, tifo gigante, pancartas y banderas. **Ambiente:** hora, clima y alrededores.
- Casi todo es gratis. Seis extras cuestan monedas una sola vez, o se regalan al llegar a cierta categoría: luces, estilos de vallas, tifo, alrededores, techo y tribuna amplia. Puedes probarlos antes de comprarlos.
- Se ve en tus partidos **de local**, y tus amigos lo ven igual. También sale en **Partido rápido → Mi estadio**.

**En el celular:** botones de tamaño y transparencia a tu gusto, palanca a la izquierda o a la derecha, correr siempre, vibración, y botón para instalar el juego como aplicación.

**Animaciones:** los jugadores ya no saltan de una postura a otra: frenan, giran, reciben, se levantan y patean de corrido.

**Arreglado:** en los goles el comentarista ya no grita "tarjeta roja".

### Versión 1.10.0: en el celular y rivales con personalidad
- **Celular**: abre el mismo link en Chrome (Android) o Safari (iPhone) y gira el teléfono. Pulgar izquierdo = palanca (si la llevas lejos, corre). A la derecha: TIRO, PASE, REGATE, CORRER y PICA. Al defender cambian a QUITAR, BARRIDA y PRESIÓN. Mantener TIRO o PASE da más fuerza, igual que en el teclado.
- Arriba a la derecha: pausa, cámara 🎥 y grito al DT 📣. Las opciones numeradas se tocan con el dedo.
- **Si va lento**: menú → Gráficos → Baja. El juego también baja solo la calidad cuando hace falta.
- **Rivales**: el de *presión alta* te persigue arriba, el *defensivo* se encierra mientras no vaya perdiendo y el de *contraataque* espera y sale disparado al robarla. Antes del partido sale un consejo 💡 para ganarle a cada uno.
- El estadio pesa menos también en la PC: se ve igual con cerca de la mitad de órdenes de dibujo.

### Versión 1.9.9: más vida en el cuerpo
- **Sin el balón:** miran a los lados mientras un compañero la tiene, el que se desmarca señala el espacio con el brazo y el defensa que espera se agacha y da pasitos.
- **En carrera:** se echan con todo el cuerpo hacia adentro en las curvas, frenan con la cadera abajo y los talones clavados, y arrancan agachados empujando con los brazos.
- **Reacciones:** el agotado apoya las manos en las rodillas, el que falla un pase agacha la cabeza o abre los brazos, a veces cojean unos pasos después de una caída y un compañero aplaude la buena jugada.
- **Arqueros:** dan saltitos con el peligro cerca, chocan los guantes y ordenan a la defensa con el brazo. Si sale un tiro, lo dejan todo y van a atajar.
- Es solo dibujo: no cambia la velocidad, los controles ni quién gana cada jugada.

### Versión 1.9.8: jugadores más fluidos
- **Pies:** el pie que apoya se queda clavado en el pasto al caminar, girar y frenar; parado, el jugador se acomoda con un pasito en vez de resbalar.
- **Cuerpo:** los brazos y el pecho llegan un poquito tarde al arrancar y frenar, los que no tienen el balón lo siguen con la cabeza, y parados respiran y cambian el peso de pierna.
- Esos dos cambios son solo de dibujo: la velocidad, los controles y quién gana cada jugada siguen igual.
- **Dificultad en la pausa (en línea):** el anfitrión la cambia con Esc en pleno partido (Original, Tranqui, Normal, Bravo o Locura). Vale para todos y solo para ese partido.

### Versión 1.9.7: peinados nuevos
- **Peinados:** los 14 del editor están rehechos con mechones de verdad: nacen con la forma natural de la frente, dejan libre o tapan bien la oreja y terminan en puntas irregulares. Los nombres y el orden son los mismos, así que tu jugador conserva el que eligió.
- **Degradados:** en Volumen, Cresta y Rapado el pelo se desvanece hacia los lados.
- **Rendimiento:** cada jugador se sigue dibujando de una sola vez y con la misma textura; ningún peinado pasa de 600 triángulos.

### Versión 1.9.6: regates con peso y rivales que pican
- **Regates:** cada uno tiene su movimiento. En la bicicleta el pie rodea el balón y el cuerpo cae hacia ese lado; en la elástica el mismo pie saca el balón y lo devuelve; en la ruleta gira de verdad pisándolo; en el freno lo mata con la suela y arranca.
- **Rivales:** el que se come el engaño carga la pierna del lado equivocado, tarda en voltearse y se recompone. En el caño cierra las rodillas tarde, en el sombrerito la mira pasar y en la ruleta mete la pierna y no encuentra nada. Pica más si defiende mal o está muy cerca.
- **Sombrerito:** si te sale, el rival burlado ya no puede cortar el balón al instante; tiene que esperar a que baje.
- En los demás regates es solo dibujo: los controles y quién gana cada jugada siguen igual.
- Todos los amigos necesitan la 1.9.6 para jugar juntos.

### Versión 1.9.5: tiros, pases, golpes en el aire, choques y barridas como en la vida real
- **Mientras cargas:** el jugador ya no se queda parado. Retrocede dos pasos, se perfila y abre los brazos; si viene corriendo, prepara el cuerpo sin dejar de correr.
- **Al soltar:** da un último paso largo, planta el pie junto al balón y le pega con el empeine. La pierna sigue de largo y cae sobre ella.
- El balón sale en el mismo momento de antes. Solo en penales y tiros libres espera un instante (0,17 s) a que llegue el pie.
- **Pase raso:** da un pasito atrás, levanta la vista y toca con el interior del pie. **Pase largo:** echa el cuerpo atrás y levanta el balón con el empeine. La fuerza y la dirección son las de antes.
- **En el aire:** volea, cabezazo, palomita, tijera y chilena tienen animación nueva: el cuerpo se prepara, golpea, cae y se levanta. Si aprietas antes de que llegue el balón, el jugador ya lo espera con la pierna atrás.
- **Choques:** al tocarse, los jugadores se apoyan hombro con hombro, meten el brazo, protegen el balón con el cuerpo y se tambalean según la fuerza y el físico de cada uno.
- **Barridas:** el que se barre se desliza pegado al pasto con una pierna estirada y la otra doblada, y se levanta con el mismo envión. El derribado cae según de dónde lo tocan, sin salir volando.
- **Arqueros:** esperan agachados y abiertos, dan un saltito cuando sale el tiro y se tiran empujando con la pierna contraria, según vaya bajo, medio o alto. Agarran el balón con las dos manos, lo llevan al pecho al caer y se levantan apoyando una rodilla. El raso lo recogen agachándose.
- **Arreglo:** los tiros directos al cuerpo del arquero ya no le rebotan como a un jugador de campo (decía «¡DESVIADO!» en 1 de cada 3); ahora los atrapa o los rechaza.
- **Más fuerza:** choques, tiros y pases mueven más el cuerpo. La velocidad del balón es la misma.
- **Torneos como en la vida real:** todas las competiciones, desde Segunda hasta el Mundial, con sus fases, ascensos, descensos, clasificación a copas y llaves de ida y vuelta (ver *La carrera*). En 📅 Calendario se ven las llaves y los 8 grupos.
- **Carreras ya empezadas:** la copa que estén jugando sigue con el mismo grupo y los mismos resultados, y desde ahí las llaves de verdad. Una liga ya empezada termina como estaba y la siguiente ya es la nueva.
- **Muro de hinchas:** muchos comentarios nuevos de haters y de apoyo, más por partido, y tardan más en repetirse.
- Todos los amigos necesitan la 1.9.5 para jugar juntos.
