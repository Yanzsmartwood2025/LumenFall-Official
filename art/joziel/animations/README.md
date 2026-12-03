# Animaciones de Joziel

Material de arte para la integración de animaciones. Las diez hojas PNG de `sources/` conservan los bytes recibidos. Los WebP de `atlases/` se exportaron con transparencia y compresión sin pérdida. `manifest.json` indica las rutas, la dirección, el número de cuadros y la huella SHA-256 de cada original.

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

Las tres hojas de agacharse comparten acción y tienen poses y tiempos distintos. Las tres secuencias de daño tienen caídas diferentes. El lote no incluye una caminata. El juego ya tiene secuencias de carrera independientes en [izquierda](../../../Lumenfall-juego/assets/sprites/aligned/joziel-run-left.webp) y [derecha](../../../Lumenfall-juego/assets/sprites/aligned/joziel-run-right.webp).

## Cuadros y dirección

- `right` y `left` indican hacia dónde mira Joziel. Las hojas de dos direcciones muestran derecha arriba e izquierda abajo. En todas las filas, el tiempo avanza de izquierda a derecha.
- Cada atlas tiene una fila de celdas de 256 × 256 px. El anclaje al suelo está en (128, 240), medido desde la esquina superior izquierda de cada celda. Para cada hoja se aplicó una misma escala a sus direcciones, con altura de pie de referencia de 220 px. Al cambiar de postura se conserva la diferencia de altura.
- Se usaron las dos tomas originales de cada acción. La palanca, el agachado, el reposo y el daño principal muestran el tatuaje en el brazo visible al mirar a la derecha y el brazo cercano sin tatuaje al mirar a la izquierda.
- `tattooReview` señala las tomas izquierdas de recarga y caída aérea. La marca aparece en el brazo visible en varias poses, incluso en la recarga al principio y al final. La caída de espaldas muestra partes del tatuaje durante el giro y vuelve al perfil izquierdo con el brazo cercano sin marca. Los originales conservan todos esos detalles.
- `source-only` identifica combate y las dos caídas de daño adicionales. El combo tiene fondo gris semitransparente y las caídas tienen poses vecinas con proyecciones horizontales superpuestas. Sus hojas enteras están disponibles para limpieza o recorte manual.
- El tiempo de cada cuadro y la activación de cada acción se definen al integrar el arte. La secuencia de reposo se puede activar tras cuatro segundos quieta. En la animación de palanca, sincronizar el cambio de estado con el tirón; en agachado, conservar la pose baja mientras se mantiene el control.
