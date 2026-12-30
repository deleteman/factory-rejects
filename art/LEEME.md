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

`sprites/generados/escenario/` tiene un PNG por pieza, sin borde ni tinte. El contorno oscuro lo agrega el juego: no hace falta dibujarlo. Los que empiezan con `hw_` vienen del pack de Halloween. El tono de cada bioma se aplica en el juego. Los que empiezan con `platform_` arman las plataformas y los escribe `art/scripts/plataformas.py`, junto con las sombras de `efectos/`: las losas `top` se pintan en Tiled, y el juego agrega el frente, el contorno negro y la sombra. `floor_joint` son las juntas, en grises: el juego las pone encima de cada baldosa y las tiñe como el piso. Las escribe `art/scripts/ambiente.py`, junto con `efectos/llama`, la llama de las antorchas.

## Balas, charcos y efectos

Cada PNG es una tira de cuadros con su JSON al lado (`ancho`, `alto`, `ancla`, `cuadrosPorSegundo`).

| Archivo | Uso |
| --- | --- |
| `balas/` nail, saw, acid, lava, enemy | Apuntan a la derecha; el código las gira. `saw` se anima sola y no hace falta girarla |
| `balas/estela` | La cola de los tiros propios. Blanca: el juego la tiñe con el color de quien tiró. La escribe `art/scripts/estela.py` |
| `balas/brillo` | El brillo alrededor de los tiros propios. Blanco: se tiñe igual que la estela. Lo escribe el mismo script |
| `enemigos/escudo` y `enemigos/escudo-atras` | El escudo del Brick, con 32 ángulos. En dos hojas, para que el cuerpo quede en el medio: lo que pasa por adelante y lo que pasa por atrás. Lo escribe `art/scripts/escudo.py` |
| `charcos/` acid y lava, en small, medium y large | Tamaño según el enemigo: Rat, Gunner, Brick. Animaciones: `aparecer`, `quieto` (en bucle) y `apagarse`, que ya incluye el parpadeo |
| `efectos/` acid_splash, lava_splash | 4 filas = 4 variantes, elegir una al azar |
| `efectos/` acid_stain, lava_stain | Mancha sin daño que queda en el piso, 4 variantes. Es opcional |
| `efectos/` destello, onda, brasa, mordisco | El golpe de tirar y el de comer. `destello` y `onda` son blancos: el juego los tiñe. Los escribe `art/scripts/golpes.py` |
| `streak/` calavera, calavera_chica, botin | La calavera de cada baja gira en 8 cuadros. Blanca: el juego la tiñe con el color de quien la ganó. La chica se usa en x2 y x3. `botin` es el arma que sueltan los enemigos en cada nivel. Los escribe `art/scripts/streak.py` |
| `drops/` vida | La cruz verde que cura, en 16 ángulos, en el mismo orden que las armas. La escribe `art/scripts/vida.py` |
| `efectos/` blast, saw_spark | Explosión y chispas de la sierra |
| `escenario/` barrel_red_small, barrel_red_large | 3 cuadros: entero, avisa (alternar con entero antes de explotar) y roto |
| `escenario/` conveyor_belt_run, press_plate, press_head, press_arm | La cinta andando, con un cuadro por píxel, la placa que marca dónde cae la prensa, la prensa, y su brazo, que el juego repite hasta el borde de arriba. `press.png` es la primera versión, más clara, y el juego ya no la usa. Los escribe `art/scripts/peligros.py`. En Tiled la cinta se dibuja con `conveyor_belt` |
| `escenario/lava_terrain` | Terreno para Tiled: 16 combinaciones de esquinas de 32 x 32, y 4 filas de animación. Usarlo como Terrain Set de tipo Corner |

El charco grande mide 66 x 38 píxeles. Las balas enemigas se dibujan siempre encima de todo esto.

## HUD

`hud/anillo` es el óvalo de los pies. `hud/anillo_municion` es esa misma línea fina, en 32 cuadros: lo que queda del cargador. `hud/anillo_recarga` es la línea gruesa que lo recorre entre un tiro y otro: 32 cuadros, del primer pedacito a la vuelta entera. Son blancos: el juego los tiñe con el tono `luz` de cada jugador. Los escribe `art/scripts/hud.py`.

`hud/marca` es dónde va a volver un caído: un óvalo con flechas que apuntan al medio, en 4 cuadros. Blanca: el juego la tiñe. La escribe `art/scripts/marca.py`.

## Haces de luz

`haces/` tiene la luz de lo que se agarra: `haz` es la columna, `anillo` la rodea, uno por cada pieza del arma, y `luz` es la mancha en el piso. `antorcha` es la luz redonda de las antorchas. Son blancos y con tramado: el juego los tiñe, los estira y los suma a lo que hay debajo. Los escribe `art/scripts/haces.py`.

## Letras, íconos y marcos

- **`letras/`:** `chica`, de 8 píxeles, y `grande`, de 16 y en negrita. Una celda por letra, en el orden que dice `letras` en su JSON; `avances` es lo que ocupa cada una en el renglón. Son blancas con borde oscuro: el juego las tiñe. Salen de Pixel Operator con `art/scripts/letras.py`.
- **`iconos/`:** `piezas`, `piezas_chicas` y `armas`. Un cuadro por pieza o por chasis, con su nombre en `cuadros`. Los proyectiles llevan el color de su bala, los modificadores van en violeta y los disparadores en rojo. Los escribe `art/scripts/iconos.py`.
- **`marcos/`:** `panel`, `slot` (vacío, con pieza, marcada y próximo a reemplazar), `barra` y `barra_relleno`. En grises, para teñirlos. Con `borde`, el juego estira el medio y deja quietas las esquinas. Los escribe `art/scripts/marcos.py`.

Los tres necesitan solo Pillow.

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
- Laser, Lightning y Black Hole, y los íconos de las piezas del taller y las raras.
- Management, Crank y The Press como jefe. `press.png` es solo la prensa del escenario.

## Origen y licencias

- **Personajes:** Quaternius, CC0.
- **Rat, Gunner, Brick, escenario:** Kay Lousberg (KayKit), CC0.
- **Letras:** Pixel Operator, de Jayvee Enaguas, CC0. Bajada de [DaFont](https://www.dafont.com/pixel-operator.font).
- **Armas, objetos sueltos, íconos y marcos:** hechos por estos scripts.
