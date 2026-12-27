# Estado del proyecto

**Fase actual:** 0. Cimientos, sin planificar.
**Próximo paso:** `/planificar-fase 0`.

## Hecho

- Entorno: Phaser 4, TypeScript estricto, linter con reglas de arquitectura, pruebas y `npm run check`.
- Arte: packs CC0, scripts y PNG generados de los seis personajes, los tres enemigos, las tres armas y el escenario. Ver `art/LEEME.md`.

## Entra en la fase 0

- Recarga del juego al guardar un PNG o su JSON.
- Si existe `sprites/editados/<ruta>`, gana sobre `sprites/generados/<ruta>`.

## Arte que falta

- Fase 1: balas (el clavo), salto y golpe por código, y la muerte de la Rat, que no tiene cuadros.
- Fase 3 en adelante: explosiones, íconos de piezas, HUD y charcos.
- Management, Crank y The Press como jefe.

## Pendiente del autor

- Instalar [Tiled](https://www.mapeditor.org/) antes de la fase 1.
- Decidir el formato del contenido. Recomendación: JSON validado con Zod, porque lo pueden escribir el conversor de Tiled y otras herramientas, y se recarga sin recompilar.
- Decidir las colisiones. Recomendación: propias y simples, como sugiere el PLAN.

## Controles

| Control | Después de | Decisión  |
| ------- | ---------- | --------- |
| A       | Fase 3     | Pendiente |
| B       | Fase 6     | Pendiente |
| C       | Fase 8     | Pendiente |
