# 0003. Salas de Tiled y formato propio

27 dic 2026 · Aceptada

## Decisión

- **El juego nunca lee archivos de Tiled.** `tools/tiled/` convierte los mapas de `content/salas/` al formato de `src/core/content/room-schema.ts`, y el juego los recibe ya convertidos.
- **La posición de una pieza es el punto donde apoya**, el medio de su borde de abajo. Por eso las piezas se alinean abajo en Tiled.
- **Cada capa acepta un solo tipo de pieza.** El tipo está en el archivo de piezas, así que al poner una no hay que elegirlo.
- **Lo que el juego no dibuja igual es un error:** girar, espejar, estirar, correr una capa o usar una capa desconocida. El aviso nombra el mapa, la capa y el objeto.
- **El piso que ocupa una pieza se dibuja una vez**, como un rectángulo en el editor de colisiones de su archivo de piezas. Es obligatorio en paredes y coberturas. Un decorado sin rectángulo se pisa.
- **Las plataformas se pintan en la capa `altura`**, con las losas de `plataformas.tsj`. Lo pintado es la parte de arriba, tal como se ve. El piso que ocupa está una fila más abajo, y el frente, el contorno y la sombra los pone el juego.
- **La propiedad `altura` de una cobertura** dice a cuántos píxeles queda quien se le sube. En cero, no se puede.
- **La propiedad `redonda` de una pieza** le da sombra ovalada. No cambia cómo choca.
- **La propiedad `cuelga` de un decorado** dice a cuántos píxeles del piso está su borde de abajo, como una antorcha en la pared. Se pone en Tiled donde se tiene que ver.
- **Un cuerpo está arriba mientras lo pise con un borde**, y no solo con el centro. Si no, podría caer en un hueco donde no entra y quedar trabado.
- **La sala es parte del contenido**, así que una partida grabada lleva la suya. Mover una caja no rompe las grabaciones.

## Consecuencias

- Una capa nueva se suma al conversor cuando el juego la usa.
- Tiled muestra siempre la imagen de `sprites/generados/`. El juego usa la retocada, si existe.
- Todos los mapas de la carpeta se validan, pero por ahora se juega solo en `sala-1.tmj`.
