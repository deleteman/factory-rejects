# 0001. Herramientas y versiones

27 dic 2026 · Aceptada

## Decisión

- **Versiones exactas**, sin rangos: Phaser 4.3.0, Vite 8, Vitest 5, ESLint 10 y Prettier 3.
- **Node 24 LTS.** Node 21 no tiene soporte, y Vite, Vitest y ESLint ya no lo aceptan.
- **TypeScript 6.0.3 y no 7.** `typescript-eslint` 8 exige una versión menor que 6.1, y sin él no hay reglas con tipos.
- **El núcleo tiene su propio `tsconfig`**, sin tipos del DOM ni de Node. Usar `document` ahí no compila.
- **Las reglas de arquitectura tienen pruebas**, para que un cambio de configuración no las apague en silencio.

## Consecuencias

Phaser queda fijo durante todo el prototipo. Pasar a TypeScript 7 se revisa cuando `typescript-eslint` lo soporte.
