# 0005. Dibujo con un solo shader

27 dic 2026 · Aceptada

## Decisión

- **Cada tanda de dibujo lleva una sola imagen** (`setMaxParallelTextureUnits(1)`). Phaser 4 compila un shader por cada cantidad de imágenes distintas que junta en una tanda, de 1 a 16, la primera vez que aparece. Cada uno trababa un cuadro unos 20 ms en plena pelea.
- **Los bordes y las siluetas son copias teñidas de la misma imagen**, no filtros. Así no hacen falta shaders propios ni tocar los PNG.

## Consecuencias

- Con 4 jugadores, las llamadas de dibujo pasaron de 5 a unas 530 por cuadro. El trabajo normal sigue en unos 2 ms, y el peor cuadro bajó de 32 ms a 5. Medido en Chrome con una placa integrada.
- Si las llamadas llegan a pesar, el paso siguiente es juntar los PNG en una sola imagen al cargar, y no volver a varias por tanda.
- Hay que volver a medir cuando lleguen las explosiones y los charcos, y en la peor sala, en la fase 9.
