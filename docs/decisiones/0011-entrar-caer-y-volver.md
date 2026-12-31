# 0011. Entrar, caer y volver

31 dic 2026 · Aceptada

## Decisión

- **Volver, sumarse y destrabarse son lo mismo:** alguien que espera con una marca y cae del cielo. Los tres usan `comeback`, dentro del jugador. `arriving` guarda con cuánta vida llega el que se suma o estaba trabado. En `null`, es alguien que cayó: vuelve con la mitad de la vida y pega.
- **Mientras no cayó, no cuenta como en pie.** Tiene la vida en cero, así que oleadas, armas y cámara lo ignoran sin preguntar nada más.
- **Quien se va pasa de `players` a `away`.** El resto del núcleo recorre `players` y no se entera. Si vuelve, se recupera entero, menos la Streak.
- **El encuadre está en el núcleo** (`src/core/framing/`), como cuentas sin Phaser. La marca no puede salir de la pantalla y el borde arrastra al grupo, así que son reglas del juego y tienen que repetirse igual en una partida grabada. La cámara de Phaser usa las mismas cuentas.

## Consecuencias

- El tamaño de la pantalla de juego, 640 × 360, forma parte de las reglas: cambiarlo cambia las partidas grabadas.
- Un código nuevo que mire si alguien juega tiene que usar `standing`, no solo `players`.
