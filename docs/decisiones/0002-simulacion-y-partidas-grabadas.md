# 0002. Simulación y partidas grabadas

27 dic 2026 · Aceptada

## Decisión

- **El núcleo avanza de a un paso.** `stepSimulation` recibe el estado, las acciones y el contenido, modifica el estado y devuelve los eventos. No hay un bus con suscripciones: hoy escucha uno solo.
- **El estado son datos simples**, que se pueden pasar a JSON sin perder nada. De ahí salen la copia, la comparación y la grabación.
- **Una partida grabada lleva semilla, contenido, acciones y un resumen del estado por paso.** Lleva su contenido para que cambiar un número en `content/` no la rompa. El resumen por paso dice dónde se separó, y no solo que se separó.
- **Una grabación tiene un solo contenido.** Cambiar un número en el panel empieza otra, que guarda el estado del que parte.
- **El contenido y los textos se validan con Zod**, al compilar y al abrir el juego. Es la única dependencia que se sumó.
- **Las colisiones son propias.** Las de Phaser no se pueden usar: el núcleo no lo conoce.

## Consecuencias

- Agregar un campo al estado, o cambiar una regla, cambia los resúmenes. Las partidas afectadas se regeneran a propósito, y las que empiezan en curso hay que volver a grabarlas.
- Cada partida de `tests/replays/` se repite en cada `npm run check`: conviene guardar pocas y cortas.
- Está comprobado entre Chrome y Node, que usan el mismo motor. Otros navegadores no se probaron. El núcleo evita `Math.hypot` y la trigonometría, que pueden variar.
