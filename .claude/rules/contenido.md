---
paths:
  - 'content/**'
  - 'sprites/**'
  - 'art/**'
  - 'audio/**'
---

# Contenido y arte

- Cada tipo de contenido tiene un esquema, y un dato inválido frena el build con el archivo y el campo.
- Las duraciones se escriben en segundos y las velocidades en píxeles por segundo, como en el GDD.
- Los nombres propios van en inglés en todos los idiomas. Lo demás lleva clave en español y en inglés, a la vez.
- `sprites/editados/` es del autor: nunca se escribe ahí. Los scripts escriben solo en `sprites/generados/`.
- Leé `art/LEEME.md` antes de usar un sprite: explica el orden de cuadros y direcciones, el ancla, las capas de brazos y los colores por jugador. El tamaño y el ancla salen del JSON de al lado, no se copian al código.
- **Los PNG ya están generados: se usan tal cual.** No corras `art/generar.py` ni cambies `sprites/generados/` salvo que el autor lo pida.
- Todo pack entra con su archivo de licencia, y se confirma que sea CC0 antes de usarlo.
