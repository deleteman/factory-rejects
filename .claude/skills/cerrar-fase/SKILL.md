---
name: cerrar-fase
description: Verifica y cierra la fase actual del PLAN. Usar cuando se terminaron sus tareas o se pide cerrar la fase.
---

1. Corré `npm run check`. Si algo falla, la fase no se cierra.
2. Repasá cada punto de la fase y su “Listo cuando” en `docs/PLAN.md`. Para cada uno, mostrá la evidencia: una prueba, una captura o lo que falta.
3. Entregá las **instrucciones de prueba manual**. Es obligatorio si la fase dejó algo que se pueda probar a mano; si no, decí que no aplica y por qué. Incluí:
   - Cómo abrirlo: comando, sala o build, y qué mandos hacen falta.
   - Pasos numerados, con el botón de gamepad y de teclado, y qué tiene que pasar en cada uno.
   - Casos límite que valga la pena forzar.
   - Aparte, lo que solo puede juzgar el autor, como preguntas concretas. Si sigue un control A, B o C, usá sus preguntas del PLAN y del GDD.
   - Lo que todavía no funciona y no hay que reportar como error.

   Seguí vos mismo los pasos que puedas antes de entregarlos, y aclará cuáles no pudiste comprobar.

4. Revisá la deuda: archivos de más de 400 líneas, números de balance en el código, reglas del linter desactivadas, abstracciones con un solo uso.
5. Proponé los cambios al GDD o al PLAN que salieron de la fase. No los apliques sin aprobación.
6. Anotá en `docs/decisiones/` las decisiones técnicas que falten.
7. Con la aprobación del autor, actualizá `docs/ESTADO.md`. Si sigue un control A, B o C, dejá la fase siguiente bloqueada hasta que decida.
8. Con la fase aprobada y todo en commits, hacé merge de la rama a `main` y push a `origin`:
   - Antes, `git fetch` y `git status`. Si `main` cambió en el remoto o hay conflictos, frená y avisale al autor. Nunca `push --force`.
   - Después del merge, corré `npm run check` en `main`. Si falla, no hagas el push.
   - Subí `main` y la rama de la fase, y confirmá que `main` y `origin/main` quedaron en el mismo commit.
