# Estado del proyecto

**Fase actual:** 1. Moverse y pelear, sin planificar.
**Próximo paso:** instalar Tiled y correr `/planificar-fase 1`.

## Hecho

- Entorno: Phaser 4, TypeScript estricto, linter con reglas de arquitectura, pruebas y `npm run check`.
- Arte: packs CC0, scripts y PNG generados de los seis personajes, los tres enemigos, las tres armas y el escenario. Ver `art/LEEME.md`.
- **Fase 0. Cimientos**, cerrada el 27 dic 2026. El autor la probó con un mando real.

## Tareas de la fase 0 (cerrada)

**Meta:** una partida grabada en el navegador se repite idéntica en Node, sin abrir el juego.

- [x] 1. **Contenido validado.** Esquemas, velocidad del jugador y medidas de la sala de prueba. Un dato inválido frena el build y nombra archivo y campo.
- [x] 2. **Simulación mínima.** Estado, acciones, eventos y azar con semilla. La lista de jugadores arranca vacía y “sumarse” es una acción.
- [x] 3. **Partidas grabadas.** Semilla, contenido usado, acciones por paso y controles del estado. Si algo cambia, dice en qué paso.
- [x] 4. **Sprites con recarga** al guardar un PNG o su JSON. Si existe `sprites/editados/<ruta>`, gana sobre `sprites/generados/<ruta>`. Avisa si el retoque cambió de tamaño.
- [x] 5. **La sala en pantalla.** Bucle de 60 pasos con interpolación, piso, Jitters y Tantrum.
- [x] 6. **Controles.** Teclado con mouse y mandos mezclados. Cada dispositivo se suma al apretar un botón.
- [x] 7. **Textos.** Español, inglés, plurales, números, detección del idioma e idioma de prueba. Se comprueban solo con pruebas.
- [x] 8. **Panel de depuración.** Pausar, avanzar un paso, ver colisiones, cambiar un número y guardar la partida.

### Decidido por el autor (27 dic 2026)

- Contenido en JSON validado con Zod.
- Colisiones propias y simples. En la fase 0, solo el cuerpo del jugador y los límites de la sala.
- Jitters y Tantrum en un cuadro quieto.
- Cambiar un número durante una grabación empieza una grabación nueva.
- Panel de depuración en HTML, solo en desarrollo.
- El stick a medias camina más lento, con 165 como máximo.
- El personaje mira a donde apunta y, si no apunta, a donde camina.
- Cuerpo del jugador: círculo de 8 px de radio en los pies, ajustable desde los datos.
- Cualquier botón sirve para sumarse.
- En español, el juego tutea al jugador (“aprieta”, “tienes”). Nada de voseo en `content/textos/es.json`.

## Arte que falta

- Fase 1: balas (el clavo), salto y golpe por código, y la muerte de la Rat, que no tiene cuadros.
- Fase 3 en adelante: letras (con acentos, ñ y signos de apertura), explosiones, íconos de piezas, HUD y charcos.
- Management, Crank y The Press como jefe.

## Pendiente del autor

- Instalar [Tiled](https://www.mapeditor.org/) antes de la fase 1.

## Controles

| Control | Después de | Decisión  |
| ------- | ---------- | --------- |
| A       | Fase 3     | Pendiente |
| B       | Fase 6     | Pendiente |
| C       | Fase 8     | Pendiente |
