---
paths:
  - '**/*.test.ts'
  - 'tests/**'
---

# Pruebas

- La prueba unitaria va al lado del archivo: `chain.ts` y `chain.test.ts`. En `tests/` va lo que cruza sistemas: arquitectura, partidas grabadas y capturas.
- El nombre dice la regla del juego, en español. Las tablas del GDD se escriben con `it.each`.
- Se prueba lo que se ve desde afuera (estado y eventos), no los pasos internos. En el núcleo no hacen falta mocks.
- El valor esperado se copia del GDD, no se calcula con la misma fórmula del código.
- Para el azar, semillas fijas. Las pruebas con miles de casos informan la semilla que falló.
- Un error corregido deja una prueba que lo reproduce.
- Una partida grabada que cambia es una alarma: se regenera solo si el cambio de reglas era intencional, y se dice.
- No aflojes ni saltees una prueba para que pase.
- La suite completa tiene que tardar menos de un minuto. Las corridas largas de bots van en un comando aparte.
