# Puerta I: fuego azul por capas
- Carga: llama procedural detrás de Joziel, con aumento leve en su luz de suelo existente. Descarga: fogonazo breve en la palma, en el fotograma y orientación que ya decide el ataque.
- Proyectil: se conserva la trayectoria, el primer contacto y el daño. El cierre se desvanece y el efecto se dibuja en el costado visible del monstruo; las paredes usan el contacto exacto. El monstruo reacciona con una inclinación breve del sprite, sin desplazar el hitbox, sin retrasar la IA y sin sustituir la muerte.
- Contacto, chispa y resplandor se reutilizan. Un lote para las chispas, seis por impacto en modo compacto y doce en escritorio. Movimiento reducido desactiva chispas e inclinación. No hay atlas, video, nuevo sonido o textura externa. No se editaron sprites de personajes.
- Validación en Chromium del módulo 17: carga, palma, fin de vuelo, impacto, partículas y recuperación visual. No es un benchmark de dispositivo físico.
