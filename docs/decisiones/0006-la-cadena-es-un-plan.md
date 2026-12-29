# 0006. La cadena es un plan, y cada disparo lo recuerda

29 dic 2026 · Aceptada

## Decisión

- **La cadena se resuelve una sola vez, al disparar.** Una función pura convierte los slots fijos y las piezas del arma en una lista de pasos, cada uno con sus modificadores ya puestos. Cambiar la build no cambia lo que ya salió.
- **Un paso con disparador corta la lista.** Lo que viene después sale recién cuando el tiro pega o mata.
- **El disparo vive en el estado mientras le quede algo pendiente:** un tiro volando, o ácido en alguna Rat. Guarda su plan y cuántas ejecuciones le quedan de las 64. Así el tope es de todo el disparo, y On Kill actúa aunque el enemigo muera segundos después.
- **Los modificadores se guardan aparte de los números de la pieza**, y se aplican al salir. Por eso lo que repite un disparador sale sin los modificadores del original.
- **Cada pieza es un dato con sus números**, y el código mira qué trae, nunca cómo se llama. Solo la pantalla usa el nombre, para elegir el PNG.
- **Los tiros tienen tamaño contra los enemigos, y son un punto contra la sala.** Uno gigante pasa por los mismos lugares que uno común.

## Consecuencias

- Una pieza que combine efectos que ya existen se agrega sin tocar el código. Un efecto nuevo necesita su campo en el esquema, en el estado y en el validador de partidas grabadas, y obliga a regenerarlas.
- Hay un tope de 256 balas en total. Con la Pistol sobra. La SMG dispara más seguido: hay que medirlo en la fase 3.
