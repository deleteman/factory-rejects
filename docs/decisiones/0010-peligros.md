# 0010. Peligros del escenario

29 dic 2026 · Aceptada

Salió de una sala de prueba con una cinta y una prensa, `content/salas/sala-peligros.tmj`, hecha para saber qué piden en común los peligros de los biomas y las trampas.

## Lo que comparten

- **Un rectángulo de piso, dibujado en Tiled** en la capa `peligros`. Los números van en `content/peligros.json`, uno por tipo y no por pieza.
- **Cuenta el centro del cuerpo**, igual que en los charcos: lo que lastima es lo que se ve pintado.
- **Actúan sobre los dos bandos en un lugar fijo del paso**, y avisan con eventos, como todo.
- **No guardan nada en el estado.** La cinta no cambia, y cuándo cae la prensa sale del número de paso. Las partidas grabadas siguieron iguales en todos los pasos.

## Lo que no comparten

- **A quién alcanzan.** La cinta, solo a lo que apoya en el piso, también a las armas, la vida y los caídos. La prensa viene de arriba: también al que salta, y no a lo que hay para agarrar.
- **Qué hacen.** Mover y lastimar no tienen nada en común. Son dos funciones chicas en `src/core/simulation/hazards/`, sin una clase base.
- **Quién los esquiva.** Es de cada enemigo (`avoidsPresses`). Para el que la rodea, la prensa es una pared solo al caminar: un empujón igual lo mete abajo.

## Lo que van a pedir los que faltan

- **El botón, la grúa y la caída de cajas sí necesitan estado**: si se activaron, hace cuánto y quién fue, para darle la baja. Es lo mismo que ya guarda un barril encendido (`fuse` y `litBy`).
- **La sierra** se mueve, pero a ritmo fijo: su lugar también puede salir del número de paso.
- **Varias prensas a destiempo** piden una demora por pieza, escrita en Tiled. Hoy caen todas juntas.
- **Cintas hacia otros lados** piden la dirección en Tiled y un dibujo por lado. Hoy van solo a la derecha.
- **Las coberturas sobre la cinta** son lo más caro: hoy una cobertura es parte de la sala, sin posición propia en el estado. Hay que cambiarlo antes de hacer The Conveyor. Por ahora Tiled avisa si un peligro se encima con algo que ocupa lugar.
