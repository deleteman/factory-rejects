---
paths:
  - 'src/game/**'
  - 'src/ui/**'
  - 'src/input/**'
---

# Presentación

- Lee el estado y escucha eventos; nunca modifica el estado del núcleo ni decide una regla. Si hace falta una cuenta del juego, va en el núcleo.
- Dibuja interpolando entre pasos: la pantalla puede ir a otra velocidad que la simulación.
- Los botones existen solo en `src/input/`. De ahí sale una lista de acciones por jugador.
- Colores, tamaños, márgenes y tiempos tienen nombre en los estilos de `src/ui/`.
- Las balas enemigas se dibujan siempre por encima de los efectos.
- Balas, partículas y números de daño se reutilizan, con un tope.
- Los textos soportan un 40% más de largo, y el color nunca es la única señal.
- Quitá los listeners y objetos al cerrar la escena.
