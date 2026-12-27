---
paths:
  - 'src/core/**'
---

# Núcleo

- Todo lo que usa azar recibe el generador con semilla como parámetro. El tiempo se mide en pasos: `secondsToTicks` convierte los segundos del GDD.
- El orden de recorrido es parte del resultado: usá arrays o `Map`, y desempates explícitos al ordenar.
- `Math.sin`, `Math.cos`, `Math.atan2` y `Math.pow` pueden variar entre navegadores. La misma máquina repite igual; si una partida grabada tiene que coincidir entre equipos, hacen falta tablas propias. Concentralos en un solo módulo de matemática.
- El paso de simulación no debería crear objetos por cada bala: reutilizalos.
- Un evento describe lo que pasó (`weaponExploded`), no lo que la pantalla debe hacer (`shakeCamera`).
- Un tipo nuevo de pieza o enemigo se suma al registro. Si hay que agregar un `if` por nombre de contenido, el diseño está mal.
- Cobertura mínima: 90% de líneas.
