# Factory Rejects

Roguelike shooter 2D en vista 3/4, de 1 a 4 jugadores en la misma pantalla. Phaser 4 y TypeScript estricto.

- [docs/ESTADO.md](docs/ESTADO.md): fase actual y próxima tarea. **Leelo al empezar y actualizalo al terminar cada tarea.**
- [docs/PLAN.md](docs/PLAN.md): orden de construcción. Leé la fase actual antes de planificar.
- [docs/GDD.md](docs/GDD.md): reglas y números del juego. Es largo: buscá la sección que necesitás.
- [docs/decisiones/](docs/decisiones/): decisiones técnicas y su porqué.
- [.claude/rules/correcciones.md](.claude/rules/correcciones.md): errores que el autor ya corrigió. **Repasalo siempre antes de hacer nada.**

**Cada vez que el autor te corrija, sacá el patrón y anotalo en ese archivo antes de seguir**, sin que te lo pida.

Si el GDD y el código se contradicen, manda el GDD. Si el GDD es ambiguo o se contradice, preguntá. El GDD y el PLAN los cambia el autor: proponé el cambio, no lo hagas por tu cuenta.

## Comandos

**Antes de empezar cualquier trabajo, corré `nvm use 24.24.0`** y confirmá con `node -v`. Si no queda en esa versión, frená y avisale al autor.

`npm run dev` abre el juego.

| Comando                              | Cuándo                                                                                                              |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `npm run check`                      | Antes de dar una tarea por terminada. Corre todo en paralelo: tipos, linter, formato, pruebas con cobertura y build |
| `npx vitest run src/core/<sistema>`  | Mientras trabajás en un sistema                                                                                     |
| `npm run lint:fix`, `npm run format` | Para arreglar lo automático                                                                                         |

## Reglas que no se rompen

1. **El núcleo no conoce Phaser**, ni el DOM, ni `src/game`, `src/ui` o `src/input`.
2. **Paso fijo de 60 por segundo y una semilla.** Nada de reloj ni azar del sistema en el núcleo.
3. **El contenido son datos validados** en `content/`. Un número de balance no va en el código.
4. **El núcleo recibe acciones y emite eventos.** Pantalla, sonido y estadísticas escuchan.
5. **Siempre hay una lista de jugadores.** Nunca “el jugador”.
6. **Ningún texto en el código.** Todo tiene clave, en español e inglés.
7. **Nada pausa la pelea.**
8. **No se construye por adelantado.** Se generaliza cuando aparece el segundo caso real.
9. **Todo lo que se ve sale de un PNG.** El código mueve, gira, estira y tiñe, pero no dibuja, salvo en `src/game/debug/`.

El linter controla la 1, la 2, la 9 y parte de la 6 ([eslint.architecture.js](eslint.architecture.js)). Las demás dependen de vos. No desactives una regla para que pase: si estorba, explicá por qué y preguntá.

## Estructura

Las carpetas se crean cuando se usan por primera vez.

```
content/     piezas, chasis, enemigos, cartas, textos; salas/ tiene los mapas de Tiled
src/core/    simulación, cadena, Streak, economía, run
src/game/    Phaser: escenas, sprites, efectos, cámara, sonido
src/ui/      estilos, componentes, pantallas
src/input/   gamepad y teclado convertidos en acciones
tools/       conversor de Tiled, validadores, bots
tests/       arquitectura, partidas grabadas, capturas
art/ audio/  originales CC0 con sus licencias, y el script de sprites
sprites/     generados/ (los escribe el script) y editados/ (del autor: no se tocan)
```

## Código

- Identificadores en inglés, con los nombres propios del GDD (`Streak`, `Fangs`, `Brick`). Comentarios, documentos y commits en español.
- Archivos en `kebab-case`. Un archivo, una responsabilidad. **Máximo 1000 líneas**; cerca de 400 ya conviene pensar cómo partirlo.
- Funciones puras siempre que se pueda. El estado de la simulación son datos simples, que se puedan copiar y comparar.
- Los comentarios explican por qué, no qué.
- No agregues dependencias sin preguntar.
- Phaser es la versión **4**: mucho ejemplo que circula es de la 3. Verificá la API en `node_modules/phaser/types/phaser.d.ts`.

## Patrones de diseño

Usá el que resuelva un problema que ya existe, no por las dudas (regla 8).

| Problema                                       | Patrón                                                       |
| ---------------------------------------------- | ------------------------------------------------------------ |
| Controles, bots y partidas grabadas            | Command: acciones como datos                                 |
| Reacciones a lo que pasa en el núcleo          | Observer: eventos tipados, como uniones discriminadas        |
| Piezas, cartas, peligros y reglas de cada fosa | Strategy en un registro por tipo, con parámetros desde datos |
| Enemigos                                       | Composición de comportamientos chicos, no herencia           |
| Fases de la run y estados de una entidad       | State: unión discriminada y transiciones explícitas          |
| Balas y partículas                             | Object Pool, con tope                                        |
| Formatos externos, como Tiled y mandos         | Adapter en el borde                                          |

## Cómo se trabaja

1. **Cada fase empieza con un plan** (`/planificar-fase`) y termina con un cierre (`/cerrar-fase`). Al cerrarla, se hace merge de su rama a `main` y push al repo. Los controles A, B y C son paradas: no se empieza la fase siguiente sin la decisión del autor.
2. **Una tarea, una función visible o comprobable, un commit.** Después de cada tarea terminada con éxito se hace el commit, sin preguntar.
3. **La regla primero como prueba.** Los números y ejemplos del GDD se escriben como prueba que falla, y después el código.
4. **Terminado quiere decir:** `npm run check` pasa, lo visible se miró en el juego y `docs/ESTADO.md` está al día. Si algo no se pudo comprobar, decilo.
5. **Lo que se siente lo juzga el autor.** Decile qué probar y qué mirar; no afirmes que algo “se siente bien”.
6. **Al final de cada fase, dale al autor las instrucciones de prueba manual**, siempre que haya algo que se pueda probar a mano: cómo abrirlo, qué hacer paso a paso con los controles, qué tiene que pasar y qué juzgar. Si no hay nada que probar a mano, decilo y explicá por qué.
7. Una decisión técnica difícil de revertir se anota en `docs/decisiones/`.
