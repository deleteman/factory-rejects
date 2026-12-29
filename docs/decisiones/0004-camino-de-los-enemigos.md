# 0004. Camino de los enemigos

27 dic 2026 · Aceptada

## Decisión

- **El camino se calcula una vez por paso y lo comparten todas las Rats.** La sala se divide en casillas de 16 px y el costo se reparte desde los jugadores en pie hacia afuera. Sumar Rats cuesta poco, porque ninguna busca su propio camino.
- **Subir a una plataforma o a una caja cuesta lo que tarda el aviso del brinco.** Por eso rodean lo que pueden y suben solo si conviene.
- **Van derecho al punto más lejano que ven**, y no de casilla en casilla. Si no, caminarían en escalera.
- **Las casillas se guardan en listas de números.** Con objetos era unas 5 veces más lento.

- **Se calcula solo lo que se usa** (29 dic 2026). El reparto frena al llegar hasta el enemigo que pregunta, y sigue desde ahí para el próximo. Con un solo jugador al que se llega derecho, no se calcula nada. El camino es el mismo que con la sala entera.

## Consecuencias

- El costo depende del tamaño de la sala y no de la cantidad de enemigos. En la sala actual son unos 0,2 ms por paso.
- Un enemigo que ande distinto, como el Brick, que rompe las coberturas, va a necesitar otros costos sobre las mismas casillas.
