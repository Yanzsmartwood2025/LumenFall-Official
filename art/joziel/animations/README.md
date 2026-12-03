# Animaciones de Joziel

Material de arte para la integración de animaciones. Las catorce hojas PNG de `sources/` conservan los bytes recibidos. Los WebP de `atlases/` se exportaron con transparencia y compresión sin pérdida. `manifest.json` indica las rutas, la dirección, el número de cuadros y la huella SHA-256 de cada original.

| Original | Animación | Cuadros por dirección | Uso previsto |
| --- | --- | --- | --- |
| `1000261763.png` | `lever-pull` | 8 derecha, 8 izquierda | Alcanzar, jalar y soltar la palanca |
| `1000261777.png` | `crouch` | 8 derecha, 8 izquierda | Agacharse y levantarse, toma principal |
| `1000261778.png` | `crouch-alternate-right` | 6 derecha | Variante, termina a media altura |
| `1000261779.png` | `crouch-alternate-left` | 7 izquierda | Variante con regreso a la postura erguida |
| `1000261780.png` | `melee-combo` | 8 derecha, 8 izquierda | Puños y patada, el original conserva el fondo gris |
| `1000261781.png` | `idle-gesture` | 8 derecha, 8 izquierda | Gesto de manos en reposo |
| `1000261782.png` | `hurt-airborne-knockdown` | 11 derecha, 11 izquierda | Daño con caída aérea hacia delante |
| `1000261783.png` | `hurt-stagger-recovery` | 9 derecha, 9 izquierda | Daño con tropiezo, caída hacia delante y recuperación, toma principal |
| `1000261784.png` | `hurt-backward-knockdown` | 10 derecha, 10 izquierda | Daño con caída de espaldas y recuperación |
| `1000261785.png` | `energy-charge` | 8 derecha, 8 izquierda | Recarga de energía, con revisión de arte en la toma izquierda |
| `1000261786.png` | `ground-slide-right` | 14 derecha | Carrera, deslizamiento y recuperación |
| `1000261787.png` | `ground-slide-left` | 14 izquierda | Carrera, deslizamiento y recuperación |

El reenvío de `1000261785.png` coincide byte a byte con la recarga archivada.

Las tres hojas de agacharse comparten acción y tienen poses y tiempos distintos. Las tres secuencias de daño tienen caídas diferentes. El lote no incluye una caminata. El juego ya tiene secuencias de carrera independientes en [izquierda](../../../Lumenfall-juego/assets/sprites/aligned/joziel-run-left.webp) y [derecha](../../../Lumenfall-juego/assets/sprites/aligned/joziel-run-right.webp).

## Cuadros y dirección

- `right` y `left` indican hacia dónde mira Joziel. Las hojas de dos direcciones muestran derecha arriba e izquierda abajo. En todas las filas, el tiempo avanza de izquierda a derecha.
- Cada atlas tiene una fila de celdas de 256 × 256 px. El anclaje al suelo está en (128, 240), medido desde la esquina superior izquierda de cada celda. Para cada hoja se aplicó una misma escala a sus direcciones, con altura de pie de referencia de 220 px. Al cambiar de postura se conserva la diferencia de altura.
- Se usaron las dos tomas originales de cada acción. La palanca, el agachado, el reposo y el daño principal muestran el tatuaje en el brazo visible al mirar a la derecha y el brazo cercano sin tatuaje al mirar a la izquierda.
- `tattooReview` señala las tomas izquierdas de recarga y caída aérea. La marca aparece en el brazo visible en varias poses, incluso en la recarga al principio y al final. La caída de espaldas muestra partes del tatuaje durante el giro y vuelve al perfil izquierdo con el brazo cercano sin marca. Los originales conservan todos esos detalles.
- `source-only` identifica las hojas sin exportación a los atlas de archivo de 256 × 256. Para el juego se aisló el personaje del fondo de la hoja de pelea y se separaron por silueta los cuadros de la caída de espaldas. Se conserva la caída aérea como toma alternativa.

## Uso en el juego

Los WebP de [sprites alineados](../../../Lumenfall-juego/assets/sprites/aligned) usan celdas de 192 × 192 px, pies en el borde inferior y la altura de referencia del reposo actual. La geometría, escala, ancho y radio de colisión de Joziel se mantienen. La dirección de combo, recarga, palanca, caídas, agachado y deslizamiento proviene de las tomas originales.

- **Deslizamiento**. Mientras Joziel corre, inclina el control hacia abajo y hacia el lado de avance. Se usan las poses de entrada, roce y recuperación. El destello blanco y el polvo se generan durante el contacto de la bota con el suelo.
- **Salto doble**. Suelta el control de salto en el aire y vuelve a activarlo. Se reutiliza la hoja direccional de salto. El impulso extra se recarga al aterrizar.
- **Combo**. Pulsa Golpear, F o el botón derecho de la cara del mando. El golpe sólo alcanza a enemigos cercanos delante de Joziel.
- **Palanca**. Interactúa frente a la palanca. El pestillo cambia en el cuadro del tirón.
- **Daño**. La procedencia del golpe elige una caída de espaldas o de boca abajo.
- **Recarga**. Mantén Recargar estando quieta. La animación conserva el perfil en el que estaba mirando Joziel.

## Catálogo de integración de Joziel

Los atlas de personaje usan celdas RGBA de 192 × 192 px y hojas propias por lado. Los recortes conservan la escala de los originales. Los efectos se ejecutan por separado de los sprites.

| Acción | Hoja o prefijo en `assets/sprites/aligned` | Cuadros por lado | Activación y transición |
|---|---|---|---|
| Reposo y respiración | `joziel-idle-gesture-` | 8 por lado | Mantiene la última dirección con la última pose de cada fila y respiración sutil. |
| Gesto de inactividad | `joziel-idle-gesture-` | 8 por lado | Al quedar quieta, espera 6–10 s. Alterna la mirada hacia arriba y la mano al mentón, con 10–16 s de reposo entre gestos. |
| Carrera | `joziel-run-` | cuadrícula de 8 × 2 | Joystick horizontal o flechas. Ciclo existente. |
| Agacharse | `joziel-crouch-` | 8 | Joystick abajo o ↓. Entra en unos 0,29 s, sostiene la postura y se incorpora al soltar cuando hay altura. |
| Gatear | `joziel-crawl-` | 9 | Desde agachada, mantener abajo y avanzar. Entrada y ciclo de 4 poses a 9 fps. |
| Salto normal | `joziel-jump-` | 6 derecha, 8 izquierda | Joystick arriba, ↑ o Espacio. Impulso, ascenso, caída y aterrizaje existentes. |
| Doble salto | `joziel-double-jump-` | 8 | Soltar y volver a saltar en el aire. Un segundo impulso y una voltereta de 0,50 s. |
| Deslizar | `joziel-slide-` | 14, en 7 × 2 | Desde carrera, bajar el joystick hacia el lado de avance. Aplica impulso, polvo, destello y un impacto por enemigo por ejecución. |
| Golpear | `joziel-melee-` | 8 | Icono cian, F o botón derecho del mando. Los pulsos durante el combo encadenan puño, segundo puño y patada. |
| Disparar | `joziel-shoot-` | 8 derecha, 6 izquierda | Disparar, X o botón inferior del mando. Proyectil y daño separados del combo. |
| Daño leve y aéreo | `joziel-hurt-front-` | poses 1–2 de la tira | Breve retroceso con daño leve. En el aire sostiene la pose de dolor hasta aterrizar. |
| Caídas y recuperación | `joziel-hurt-front-`, `joziel-hurt-back-` | 9 y 10 | Un impacto fuerte elige la caída según la procedencia. Si el golpe es aéreo, la caída se reproduce al tocar tierra. |
| Recargar | `joziel-charge-` | 8 | Sostener Recargar o C. Una entrada, pose 7 sostenida con respiración leve y retorno al soltar. La barra azul sube sólo mientras se sostiene. |
| Palanca | `joziel-lever-` | 8 | Acercarse e interactuar. Joziel se orienta hacia la palanca y el pestillo se libera en el cuadro del tirón. |
| Derrota | sistema existente | — | Salud cero. Se cancela la reacción normal de daño. |

`LumenfallGame.setAbilities({ doubleJump, energy })` permite a la historia habilitar o quitar poderes durante una partida. Se conserva la disponibilidad actual hasta que una escena cambie estos valores. El modo de prueba de Puerta I permite el doble salto.

`layout.ceilings` acepta intervalos `{x0, x1, y}` para módulos futuros. El motor distingue altura normal y baja, conserva la postura baja si falta espacio y bloquea el ascenso bajo el techo. Los mapas actuales aún no contienen un túnel con techo configurado. Las hojas de recarga y gateo conservan el arte entregado y quedan pendientes de una revisión del tatuaje visible en sus tomas izquierdas.
