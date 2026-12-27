# Arte de Factory Rejects

Copiá `art/` y `sprites/` a la raíz del repo. **Los PNG ya están generados:** no hace falta instalar Blender para usarlos en el juego.

## Qué hay

| Carpeta | Contenido |
| --- | --- |
| `art/packs/` | Modelos originales, todos CC0, con su licencia |
| `art/scripts/` | Lo que convierte los modelos en pixel art |
| `sprites/generados/` | Los PNG que lee el juego. Los escribe el script |
| `sprites/editados/` | Retoques a mano. Si existe un PNG con la misma ruta y nombre, gana sobre el generado |

## Hojas de personajes y enemigos

- 12 columnas: 0 a 3 quieto, 4 a 11 corriendo.
- 8 filas: abajo, abajo-derecha, derecha, arriba-derecha, arriba, arriba-izquierda, izquierda, abajo-izquierda.
- El JSON de al lado trae el tamaño de celda y el `ancla`, que es el punto donde pisa.
- `tantrum_brazos` y `gunner_brazos` son una segunda capa. Se dibuja en este orden: cuerpo, arma, brazos. Así parecen sostener el arma. De espaldas, en las tres filas de arriba, el arma va detrás del cuerpo.
- El arma va por separado: 32 ángulos en `sprites/generados/armas/`, en sentido antihorario desde la derecha. No traen borde: el juego les agrega el mismo que llevan los personajes. A los personajes sin capa de brazos les flota al lado.

## Colores de los jugadores

Las hojas de `personajes/` salen con los colores de p1. Para los otros jugadores se cambian 4 colores exactos: sombra, medio, luz y borde. Están en `personajes/colores.json`. Ningún otro píxel usa esos colores, salvo al retocar a mano: ahí hay que respetarlos.

## Escenario

`sprites/generados/escenario/` tiene un PNG por pieza, sin borde ni tinte. El contorno oscuro lo agrega el juego: no hace falta dibujarlo. Los que empiezan con `hw_` vienen del pack de Halloween. El tono de cada bioma se aplica en el juego. Los que empiezan con `platform_` arman las plataformas y los escribe `art/scripts/efectos.py`: las losas `top` se pintan en Tiled, y el juego agrega el frente, el contorno negro y la sombra.

## Efectos

`sprites/generados/efectos/` tiene lo que no sale de un modelo, como la sombra y el clavo. El clavo apunta a la derecha y el juego lo gira. Lo escribe `art/scripts/efectos.py`, que no necesita Blender.

## Rehacer el arte

Probado en Linux con Python 3.13:

```
pip install -r art/requirements.txt
python art/generar.py                    # todo
python art/generar.py personajes hojas   # solo una parte
```

Nunca escribe en `sprites/editados/`.

## Qué falta

- Animaciones de salto, golpe y muerte.
- Las otras balas, explosiones, charcos, lava, íconos de piezas y HUD: en los videos de muestra se dibujaban por código. En el juego tienen que ser PNG.
- Management, Crank y The Press como jefe. `press.png` es solo la prensa del escenario.

## Origen y licencias

- **Personajes:** Quaternius, CC0.
- **Rat, Gunner, Brick, escenario:** Kay Lousberg (KayKit), CC0.
- **Armas y objetos sueltos:** hechos por estos scripts.
