---
name: planificar-fase
description: Planifica una fase del PLAN en tareas chicas antes de tocar código. Usar al empezar una fase nueva o cuando se pide el plan de una fase.
argument-hint: '[número de fase]'
---

Fase a planificar: $ARGUMENTS (si está vacío, la actual según `docs/ESTADO.md`).

1. Leé `docs/ESTADO.md`. Si la fase anterior no está cerrada, o hay un control A, B o C sin decidir, frená y decilo.
2. Leé en `docs/PLAN.md` el detalle de la fase y qué sistemas nacen en ella. Leé en `docs/GDD.md` las secciones que correspondan.
3. Mirá el código existente para reutilizar lo que hay.
4. Todavía no escribas código. Presentá:
   - Tareas en orden, cada una con una función visible o comprobable, sus archivos principales y qué pruebas salen del GDD.
   - Decisiones que le tocan al autor, con una recomendación.
   - Contradicciones o huecos del GDD que afecten la fase.
   - Lo que queda afuera por ser de otra fase.
5. Cuando el autor lo apruebe, copiá las tareas a `docs/ESTADO.md`.
