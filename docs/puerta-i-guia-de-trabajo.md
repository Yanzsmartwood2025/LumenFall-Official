# Puerta I · Guía de trabajo por módulos

El [plano maestro](lumenfall-mapa-maestro.md) define los nombres, la numeración y las conexiones. El juego toma los mismos números del registro en [door-i-map.js](../Lumenfall-juego/js/levels/door-i-map.js) y los muestra en **Opciones → Mapa**.

| Módulos | Recorrido disponible | Próximo trabajo visual |
|---|---|---|
| 01–03 | Umbral, calabozo y gradas | Fondos de transición y piedra rota en las gradas |
| 04–06 | Puente, repisa de recuperación y mirador | Puente nocturno de madera amarrada con pasamanos de soga, y tormenta detrás del bosque |
| 07–10 | Plataformas, reja, palanca y puerta de madera | Lectura de los saltos y señales de cada puerta |
| 11–15 | Descanso, ascensor, vestíbulo, laboratorio y cisterna | Detalle de fondos y pasos entre las salas |
| 16–20 | Pasaje bajo, galería, arena, retorno y torre | Prototipo jugable con texturas reutilizadas. Faltan fondos propios, estatuas y encuentro de la gárgola |

La ruta nueva hace **15 → 16 → 17 → 18 → 19 → 08**. La reja 08 queda utilizable en ambos sentidos después de abrirla desde el conducto. La torre 20 se alcanza desde el mirador y permite regresar al umbral. En la vista de prueba y en la sesión privada En vivo, la puerta de madera y la reja se habilitan para revisar el recorrido sin activar la palanca ni combatir.

## Cómo retomar desde otro chat

Pega el enlace a este archivo junto con el número del bloque. Un ejemplo para el chat normal:

> Estamos haciendo Lumenfall, Puerta I, en Yanzsmartwood2025/LumenFall-Official. Lee docs/puerta-i-guia-de-trabajo.md y docs/lumenfall-mapa-maestro.md. Trabajemos el módulo 03, Gradas del barranco. Quiero un dibujo lateral del fondo y las gradas, y revisar la salida desde el 02 hacia el puente 04. Respeta el tamaño y salto de Joziel. Devuélveme el dibujo, los recursos requeridos y la prueba de conexión.

Si el chat puede ver los archivos de GitHub, puede consultar el plano vigente con el enlace. Si no tiene acceso, adjunta esta guía y el plano, más una captura del módulo. Para implementar y fusionar cambios, usa el chat con acceso a GitHub.

## Orden para construir cada bloque

1. Fija entrada, salida y punto de reaparición. Anota a qué número lleva cada puerta y haz una prueba en ambos sentidos.
2. Dibuja en vista lateral el suelo, los huecos, los techos, la cámara y la silueta de Joziel a escala. Prueba las distancias de salto y de gateo antes de cerrar el arte.
3. Coloca fondos, luces y decoración en capas separadas. Usa las colisiones del suelo real del módulo.
4. Prueba en un teléfono en horizontal. Revisa que la llegada tenga suelo, que se pueda volver y que el mapa marque la posición.
5. Registra qué se puede recorrer, qué arte falta y el enlace de prueba.

Para probar un bloque en una compilación de vista previa, agrega `module=03` a la URL de invitado, por ejemplo `http://localhost:5173/?guest=1&module=03`. Los números válidos son 01–20. El juego carga al pulsar Empezar. El acceso normal de producción mantiene su recorrido y requisitos.
