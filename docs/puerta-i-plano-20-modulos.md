# LumenFall · Plano de producción de la Puerta I

La ruta empieza en el calabozo y desciende al laboratorio por un ascensor de cadenas. Los desvíos enseñan una entrada cerrada antes de presentar la herramienta que la abre. El ascensor y el conducto de retorno unen pisos diferentes. Cada identificador corresponde a un módulo y cada conexión indica su objetivo jugable.

| ID | Módulo | Conexión y condición | Estado |
|---|---|---|---|
| 01 | Umbral I | Entrada desde el Salón Principal → 02 | Jugable |
| 02 | Calabozo | Primer enemigo revela el mapa. Continúa a 03 | Jugable |
| 03 | Gradas del barranco | Descenso a 04 | Jugable |
| 04 | Puente de madera | Salto de aproximación hacia 06. La caída lleva a 05 | Jugable |
| 05 | Repisa baja | Permite recuperar altura hacia 04 o 06 | Jugable |
| 06 | Mirador del bosque | Acceso a 07 | Jugable |
| 07 | Paso de los bloques | Alterna bloques altos y suelo bajo. Ramal a 08, palanca en 09 | Jugable |
| 08 | Puerta de hierro | Requiere impulso aéreo. Al abrir, conecta con 19 | Puerta visible, conexión pendiente |
| 09 | Repisa de la palanca | Activa el pestillo de 10 | Jugable |
| 10 | Puerta de roble | Abre con la palanca de 09. Da acceso al descanso de 11 | Jugable |
| 11 | Descanso del ascensor | La misma puerta de roble conduce al pozo 12 | Jugable |
| 12 | Pozo de cadenas | Plataforma de cadenas en ambos sentidos. Una puerta en cada descanso hacia 11 y 13 | Jugable |
| 13 | Vestíbulo subterráneo | Puerta de regreso al pozo y puerta de acceso a 14 | Jugable |
| 14 | Laboratorio alquímico | Puerta a 15. Punto de control previsto | Sala jugable |
| 15 | Cisterna rota | Segundo puente, repisa de recuperación y gradas. Futura conexión a 16 | Sala jugable |
| 16 | Pasaje bajo | Requiere agacharse. Conecta laboratorio y galería | Pendiente |
| 17 | Galería de estatuas | Anticipa la gárgola. Desemboca en 18 | Pendiente |
| 18 | Cámara de la gárgola | Recompensa prevista: impulso aéreo. Abre la salida a 19 | Pendiente |
| 19 | Conducto de retorno | Usa el impulso para abrir 08 desde este lado y volver al mirador | Pendiente |
| 20 | Torre del umbral | Salto vertical opcional con doble salto. Regreso al Salón Principal | Pendiente |

## Orden de trabajo

- [x] Mejorar Opciones y validar idioma, entrada, audio y vibración.
- [x] Forrar puente y puertas secundarias con texturas de madera y hierro. Dar relieve al cielo durante el relámpago.
- [x] Añadir bloques, repisas de recuperación, pestillo, palanca y la puerta secundaria de hierro.
- [x] Crear cuatro fondos originales y sus salas 12–15 con puertas, colisiones, hierro y madera en 3D, y fuego azul.
- [x] Integrar pozo, vestíbulo, laboratorio y cisterna al mapa antiguo. Cargar solo la sala activa y retirar sus recursos al salir.
- [ ] Construir el paso bajo y el punto de control del laboratorio.
- [ ] Implementar agachado e impulso aéreo. Medir los saltos en ambos sentidos y probar las condiciones de regreso.
- [ ] Construir galería, cámara de la gárgola y atajo. Añadir enemigos cuando el recorrido completo sea estable.

El doble salto se reserva para el ramal de la torre. El bloque principal se diseña para el salto actual hasta que se desbloquee el impulso. Abrir una puerta debe actualizar el mapa y permitir regresar sin repetir su mecanismo.

## Referencia de diseño

Yoshio Sakamoto explicó que el equipo organizó caminos que empujaban al jugador a explorar y lo hacían regresar a puntos conocidos antes de avanzar. Para la Puerta I, aplicamos ese principio con la puerta de hierro visible desde el mirador, el impulso obtenido más abajo y un regreso que evita repetir todo el camino. Nintendo sitúa el desarrollo de Super Metroid en aproximadamente dos años y medio.

- [Entrevista a los desarrolladores publicada por Nintendo](https://www.nintendo.com/es-es/Noticias/2017/septiembre/Entrevista-con-desarrolladores-de-juegos-para-Nintendo-Classic-Mini-SNES-Parte-3-Super-Metroid-1285309.html)
- [Entrevista a Yoshio Sakamoto sobre el diseño y la producción](https://www.gamesradar.com/making-of-super-metroid/)

## Audio del ascensor

- Cadenas en movimiento a partir de [Chains Dragging de craigsmith](https://freesound.org/people/craigsmith/sounds/486285/), grabación de archivo CC0 recortada y procesada.
- Asentamiento al final del recorrido a partir de [Metal Chain Crash de wordwiz1](https://freesound.org/people/wordwiz1/sounds/849963/), grabación CC0 recortada y procesada.
