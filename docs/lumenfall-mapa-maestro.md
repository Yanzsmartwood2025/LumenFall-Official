# Lumenfall · Mapa maestro y puertas embrujadas

## Cómo se diseña antes de decorar

1. **Plano del mundo.** Dibujar el inicio, las regiones, los ascensores y la ruta crítica. Anotar qué habilidad se obtiene y qué sello cambia de estado. El jugador debe poder ver alguna puerta antes de saber abrirla.
2. **Prototipo geométrico.** Montar cada tramo con bloques, plataformas, techos y entradas simples. Recorrerlo con Joziel real en ambos sentidos y en móvil. Fijar distancias de salto, altura de gateo, posiciones de reaparición y encuadre de cámara.
3. **Pase de arte.** Sustituir los bloques visibles por piedra, madera y durmientes sin cambiar sus límites de colisión. Añadir fondos, luces, niebla y sonido en una capa separada. Si algo tapa una salida o un salto, corregir antes de llenar de decoración.
4. **Encuentros.** Ubicar enemigos cuando el recorrido y la cámara estén resueltos. Para un encuentro fuerte, probar una arena con un marcador provisional, espacio para esquivar y un reinicio cercano. El enemigo se desarrolla después.

Nintendo describe la necesidad de preparar planos detallados para Super Metroid y documenta puertas que responden a distintas capacidades. Naughty Dog describe cómo pasó del papel a prototipos de geometría simple para comprobar navegación, cámara y duración antes del arte final. Guerrilla presenta un proceso de concepto, prototipo, prueba e iteración en las ruinas de Horizon Forbidden West. En Lumenfall conservamos la idea de ver una puerta, aprender a abrirla y volver por un camino diferente. Las rutas, siluetas, materiales y mecanismos son propios. [Entrevista de Nintendo](https://www.nintendo.com/es-es/Noticias/2017/septiembre/Entrevista-con-desarrolladores-de-juegos-para-Nintendo-Classic-Mini-SNES-Parte-3-Super-Metroid-1285309.html) · [Manual de Super Metroid](https://www.nintendo.co.jp/clvs/manuals/common/pdf/CLV-P-SAAHE.pdf) · [Producción de Uncharted 2](https://media.gdcvault.com/GD_Mag_Archives/GDM_March_2010.pdf#page=24) · [Guerrilla en GDC](https://www.gdcvault.com/play/1034875/Relic-Ruins-Creating-Environmental-Puzzles).

## Mundo completo propuesto

El **Salón Principal** sigue como punto de orientación y retorno. Puerta I desarrolla una bajada desde el calabozo a los interiores mediante el ascensor de cadenas. Las puertas II–VI son sectores de producción propuestos para el mapa maestro. Sus nombres y recompensas se pueden iterar.

```mermaid
flowchart TB
    H["Salón Principal"] --> I["I · Calabozo y cisterna"]
    I --> II["II · Catacumbas inundadas"]
    II --> III["III · Bosque de los ahorcados"]
    III --> IV["IV · Archivo de los ecos"]
    IV --> V["V · Forja del juramento"]
    V --> VI["VI · Núcleo del umbral"]
    I -. "Retorno al mirador y al salón" .-> H
    IV -. "Atajo hacia el salón" .-> H
```

| Sector | Cómo se ve | Ruta principal y regreso | Llave jugable propuesta |
|---|---|---|---|
| I · Calabozo y cisterna | Piedra húmeda, madera oscurecida, cuerda, antorchas de llama fría | Calabozo → barranco → puerta de madera → ascensor → laboratorio → cisterna → galería → arena → conducto al mirador | Pulso de Ánima en un altar antes de la puerta de madera. Impulso aéreo como recompensa reservada para el cierre de la región. |
| II · Catacumbas inundadas | Nichos, agua negra, hierro calcificado, reflejos fríos | Descenso a tres terrazas, dos rutas alrededor de una cámara inundada y escalera de retorno al vestíbulo | Impulso aéreo para alcanzar el sello en altura. Una esclusa mecánica abre el atajo desde dentro. |
| III · Bosque de los ahorcados | Raíces altas, troncos inclinados, sogas y niebla | Suelo del bosque → ascenso por raíces → capilla elevada → regreso por un descenso lateral | La llama azul revela la marca entre raíces. El paso bajo utiliza el gateo que ya tiene Joziel. |
| IV · Archivo de los ecos | Estanterías hundidas, piedra grabada, puertas que devuelven sonidos | Vestíbulo silencioso → salas de eco → archivo central → retorno al Salón Principal | Resonancia, interacción prevista que permite contestar el patrón de un sello. La pista también se ve para que pueda resolverse con audio silenciado. |
| V · Forja del juramento | Hierro forjado, humo oscuro y fuego bajo | Hornos laterales → puente de servicio → cámara de presión → atajo interior | Resonancia para despertar el mecanismo. Pulso de Ánima para limpiar el sello embrujado. |
| VI · Núcleo del umbral | Piedra negra, luz muy baja y costuras entre cámaras | Antesala → punto seguro → cámara final → salida de epílogo | Los sellos de región completados abren el último umbral. La secuencia de combate se define después del mapa. |

## Puerta I · Cómo se conectan los 20 módulos

De la entrada existente hasta la cisterna se conserva el recorrido del [plano de producción](puerta-i-plano-20-modulos.md). La reja 08 conecta con el retorno. Los bloques 16–20 tienen un recorrido jugable de prototipo. Consulta la [guía de trabajo por módulos](puerta-i-guia-de-trabajo.md) para continuar el mapa y revisar el estado del arte.

| Bloques | Planta y función | Conexión |
|---|---|---|
| 01–03 · Umbral, calabozo y gradas | Entrada ancha, suelo que presenta la carrera, descenso corto que deja ver el barranco. | Salón Principal ↔ 01 → 02 → 03 |
| 04–06 · Puente, repisa y mirador | Puente en el plano superior y repisa inferior con retorno. El mirador anticipa el hierro bloqueado. | 03 → 04 → 06, con caída recuperable por 05 |
| 07–09 · Paso, reja y palanca | Ruta principal hacia la palanca; reja de hierro visible en un desvío. Altar de Pulso de Ánima en la repisa de la palanca, alcanzable antes del sello. | 06 → 07 → 09, con reja en 08 |
| 10–12 · Madera y ascensor | Puerta de madera tejida como umbral visual. Descanso con espacio antes de entrar al pozo vertical. | 09 → 10 ↔ 11 ↔ 12 |
| 13–15 · Vestíbulo, laboratorio y cisterna | Vestíbulo con dos puertas, laboratorio con espacio de control y puente sobre la repisa de recuperación de la cisterna. | 12 ↔ 13 ↔ 14 ↔ 15 |
| 16 · Pasaje bajo | Entrada alta que permite agacharse con margen, tramo corto de gateo y salida alta que se ve desde dentro. | 15 ↔ 16 ↔ 17 |
| 17 · Galería | Corredor con estatuas, punto de reaparición y puerta de arena a la vista. | 16 ↔ 17 → 18 |
| 18 · Arena | Entrada elevada corta, suelo de combate legible, espacio para esquivar en ambos sentidos y dos extremos libres. | 17 → 18 → 19. Salida de arena prevista con valor de prueba para recorrer el mapa antes de los enemigos. |
| 19 · Conducto | Subida de retorno con repisas. El mismo paso de hierro se abre desde el lado opuesto y queda disponible en ambos sentidos. | 18 → 19 ↔ 08 → 06 |
| 20 · Torre opcional | Subida vertical de prueba para un salto extra. El camino principal puede cerrarse sin subirla. | 06 ↔ 20 → 01 o Salón Principal |

Los pasos de puertas al pozo, vestíbulo, laboratorio y cisterna ya existen. El cambio visible de esta entrega es la hoja de madera y cuerda del módulo 10. El Pulso de Ánima y el sello embrujado siguen previstos. El prototipo de los módulos 16–20 usa fondos temporales y deja la arena sin enemigos para comprobar el recorrido.

## Aspecto y lectura de las puertas

| Tipo | Silueta y material | Señal de bloqueo | Respuesta prevista |
|---|---|---|---|
| Madera tejida, primera | Dos montantes y tablillas irregulares de roble húmedo. Tres franjas de cuerda trenzada atraviesan la hoja. Tirador pequeño de hierro oscuro. | Nudo central tenso, golpecitos huecos, señal espectral bajo la cuerda. | La palanca descorre el pestillo. En el plan de progresión el Pulso de Ánima disipa el sello; la cuerda se afloja y se abre la hoja. |
| Hierro del retorno | Reja angosta, lamas verticales, remaches mate y placa marcada en altura. | Marca alta visible desde abajo y sonido de cadena trabada. | Alcanzar el punto con el impulso y liberar desde el conducto. La reja conserva el mismo estado en los dos sentidos. |
| Piedra de eco | Lintel ancho, dos caras grabadas y ranura vertical. | Ritmo lento de signos, visible incluso con audio silenciado. | Activar Resonancia frente al grabado. Confirmación con movimiento físico del umbral y una luz breve. |
| Umbral final | Piedra negra gruesa, tres cavidades y junta central irregular. | Cavidades claramente vacías o encendidas según los sellos de región. | Abre cuando el recorrido principal ya entregó los sellos. La cámara entrega el control antes de la siguiente acción. |

### Cómo dibujar el próximo bloque

- Usar vista lateral con cuadrícula y siluetas de Joziel de pie y agachada a la misma escala. Marcar altura libre, borde de apoyo y punto seguro de caída. Las distancias se prueban con el personaje real antes de fijar las medidas.
- En cada módulo dibujar cuatro capas. La primera lleva suelo, techos y colisiones. La segunda, entradas, salidas y puntos de aparición. La tercera, cámara, lugares de reposo y señales de progreso. La cuarta, fondos, luces y decoración.
- Rotular por separado cada puerta con su sala de destino, punto de llegada, pista de cierre y requisito. El paso de retorno de hierro debe compartir estado entre ambos lados. La reaparición queda del lado accesible y fuera del alcance inmediato del encuentro.
- Para la demo, probar primero la secuencia **cisterna → gateo → galería → arena → conducto → reja del mirador**. Terminar el recorrido, el ritmo de la cámara y el regreso antes de dibujar o retocar los monstruos.
