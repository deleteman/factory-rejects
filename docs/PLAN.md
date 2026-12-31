# Plan de desarrollo

Borrador para revisar con Claude Code. El orden sigue una sola idea: **cada fase deja el juego jugable y agrega una base que la siguiente usa sin rehacerla**. Las reglas del juego están en el GDD; acá está solo en qué orden se construyen.

## Mapa de fases

| Fase | Qué se puede jugar al terminar | Qué base deja |
| --- | --- | --- |
| 0. Cimientos | Jitters y Tantrum se mueven en una sala vacía | Núcleo separado, datos, eventos, controles, textos, pruebas |
| 1. Moverse y pelear | Correr, saltar y dispararle a Rats en una sala dibujada en Tiled | Salas desde el editor, colisiones, alturas, balas, cámara, sprites |
| 2. La cadena | Las armas cambian según sus piezas | Motor de piezas como datos |
| 3. Tirar y comer | El ciclo completo del arma, con HUD | Inventario de 3 armas, slots, interfaz |
| **Control A** | **¿Tirar y comer da gusto?** |  |
| 4. Presión | Oleadas con tres enemigos, Streak y charcos | Comportamientos combinables, director simple |
| 5. De a dos | Regreso, y sumarse o irse en plena pelea | Reglas de grupo |
| 6. Entre etapas | Pelea, resultados, corona robable, tienda y otra vez | Economía, estado de la run, componentes de pantalla |
| **Control B** | **¿Se sigue o se mata la idea?** |  |
| 7. Fábrica de contenido | Lo mismo, pero sumar una sala o un enemigo es barato | Validador de salas, armador de etapas, efectos, sonido, bots |
| 8. Una etapa terminada | The Scrapheap completo, con calidad final | El molde de las otras cuatro |
| **Control C** | **¿Una etapa ya parece el juego?** |  |
| 9. La run entera | Cinco biomas, dos jefes, final, de 1 a 4 | Peligros y jefes como datos |
| 10. Personajes | Los seis, con cartas y estómago | Guardado con versiones |
| 11. The Pit habla | Management, Crank, las otras fosas | Frases por evento, reglas por fosa |
| 12. Que dure | Modelos en prueba, biomas alternativos, prueba del día | Modificadores de run |
| 13. Publicar | Versión de escritorio | Accesibilidad, idiomas, empaquetado |

Los controles son paradas de verdad: no se empieza la fase siguiente sin haber jugado y decidido.

## Reglas que no se rompen

Son las que permiten escalar. Van en el `CLAUDE.md` del repo, y las que se puedan se controlan solas.

1. **El núcleo no conoce Phaser.** Simula la partida entera sin pantalla. Una regla del linter prohíbe importarlo ahí.
2. **Paso fijo de 60 por segundo y una semilla.** El núcleo no usa el reloj ni el azar del sistema. Misma semilla y mismos controles, misma partida.
3. **El contenido son datos validados.** Piezas, armas, enemigos, salas, cartas y precios viven en archivos. Un dato mal escrito frena la compilación.
4. **El núcleo recibe acciones y emite eventos.** Entra “tirar”, sale “arma explotó”. Pantalla, sonido, Streak y estadísticas escuchan.
5. **Siempre hay una lista de jugadores.** Nunca “el jugador”, ni siquiera cuando se prueba solo.
6. **Ningún texto en el código.** Todo tiene clave, en español e inglés desde el primer día.
7. **Nada pausa la pelea.** El pilar de velocidad del GDD vale más que cualquier función nueva.
8. **No se construye por adelantado.** Un sistema se generaliza cuando aparece el segundo caso que lo necesita.
9. **Todo lo que se ve sale de un PNG.** Lo que genera un script se guarda como PNG y el juego lo lee de ahí. El código mueve, gira, estira y tiñe, pero no dibuja.

## Estructura del repo

```
docs/        GDD.md, PLAN.md, decisiones/
art/         packs CC0 originales, licencias y script de sprites
sprites/     generados/ (los escribe el script) y editados/ (los tuyos)
audio/       sonidos y música CC0, con sus licencias
content/     piezas, chasis, enemigos, cartas, textos
  salas/     proyecto y mapas de Tiled
src/core/    simulación, cadena, Streak, economía, run
src/game/    Phaser: escenas, sprites, efectos, cámara, sonido
src/ui/      estilos, componentes, pantallas
src/input/   gamepad y teclado convertidos en acciones
tools/       conversor de Tiled, validadores, bots
tests/       reglas del GDD, partidas grabadas, capturas
```

## Editor de niveles: Tiled

**No hace falta desarrollar uno.** Usamos [Tiled](https://www.mapeditor.org/), que es gratis, sigue activo y exporta JSON. Lo que sí hacemos es chico y crece por partes:

| Qué | Para qué | Fase |
| --- | --- | --- |
| Proyecto de Tiled con las piezas del dungeon y los tipos de objeto | Poner coberturas, puertas y apariciones eligiéndolas de una lista | 1 |
| Conversor de Tiled a nuestro formato de sala | El núcleo nunca lee archivos de Tiled; si un día se cambia de editor, se cambia solo esto | 1 |
| Probar esta sala | Guardar en Tiled y verla recargada en el juego, sin pasar por el menú | 1 |
| Validador | Avisar si falta una puerta, algo queda encerrado o no entran 4 jugadores | 7 |
| Decorado automático | Que Tiled complete bordes y paredes con sus reglas | 7 |

Cada sala lleva las mismas capas: piso, altura, coberturas, charcos y peligros, puertas, apariciones y decorado.

**Por qué no LDtk:** es más cómodo de usar, pero su última versión publicada es de enero de 2024, y Phaser ya trae soporte para mapas de Tiled.

**Un editor dentro del juego** solo tendría sentido si algún día querés que los jugadores hagan sus propias fosas. Con el formato de sala propio, esa puerta queda abierta.

## Arte y biomas: dónde entra cada cosa

**Los modelos 3D no van dentro del juego.** Son la materia prima: un script los filma, guarda PNG y el juego solo lee esos PNG. Si cambia la cámara o la paleta, se vuelve a correr y salen todos de nuevo, menos los que hayas retocado.

Pack CC0 → script de Blender → sprites → piezas en Tiled → sala → bioma

| Fase | Modelos y packs | Biomas |
| --- | --- | --- |
| 0 | Carpeta `art/` con los packs originales, sus licencias y el script que ya usamos |  |
| 1 | Jitters, Tantrum, la Rat, la Pistol y las piezas de The Scrapheap | The Scrapheap, una sala |
| 3 | SMG y Cannon |  |
| 4 | Gunner y Brick |  |
| 7 | Un solo comando rehace todo el arte generado, sin tocar lo editado. Entra Axe | Cada bioma pasa a ser datos: piezas, paleta, luz, peligro y sus salas |
| 8 | Arte final de The Scrapheap | The Scrapheap completo: el molde |
| 9 | Piezas que falten del kit, The Press, Management y Cinder | The Conveyor, The Shredder, The Furnace y The Hatchery, en ese orden |
| 10 | Skidmark, Klepto, Dumpster y Migraine |  |
| 11 | Crank | Las otras fosas |
| 12 | Nada nuevo: se reutilizan modelos | Los dos biomas alternativos |

**Cómo retocar un sprite sin tocar código:**

1. Copiás el PNG de `sprites/generados/` a `sprites/editados/`, con el mismo nombre.
2. Lo cambiás en cualquier editor de imágenes, sin cambiar el tamaño ni el lugar de cada cuadro.
3. Guardás y el juego lo recarga. Si existe la versión editada, siempre gana.

El script solo escribe en `generados/`, así que nunca pisa lo tuyo. Si el modelo original cambia después, avisa qué retoques quedaron viejos.

**Vale para todo:** personajes, armas, balas, explosiones, charcos, peligros, íconos, marcos del HUD y letras. Las barras y los haces de luz también usan un PNG, que el código estira. Las animaciones llevan al lado un archivo de datos con sus cuadros y tiempos.

**Cómo se controla:** una regla del linter prohíbe dibujar formas por código, salvo en el panel de depuración. Otra comprobación avisa si falta un PNG o si cambió de tamaño.

**Qué se genera y qué no.** Las salas se dibujan a mano en Tiled. Lo que se arma solo es la etapa: el juego elige salas del bioma, enemigos y armas según la semilla. Así cada run cambia sin salas rotas ni aburridas.

**Cómo se suma un bioma.** Elegir piezas del kit, definir paleta y luz, programar su peligro, dibujar las salas y pasar el validador. Solo el peligro lleva código.

**Lo que todavía no tiene modelo elegido:** Management, Crank y The Press. La música y los sonidos salen de las fuentes CC0 anotadas en el GDD.

## Dónde entra cada sistema del GDD

Cada sistema nace chico, en la primera fase que lo necesita, y se completa después sin rehacerlo.

| Sistema | Nace | Se completa |
| --- | --- | --- |
| Simulación | 0: paso fijo, semilla y partidas grabadas | 7: bots que juegan runs enteras |
| Controles | 0: acciones, mandos y teclado mezclados | 13: reasignar y mostrar el ícono de cada mando |
| Idiomas | 0: claves, plurales, números y un idioma de prueba con textos alargados | 13: más idiomas y sus tipografías |
| Herramientas | 0: panel de depuración. 2: armar cualquier build al instante | 7: ver estadísticas. 10: se vuelve el banco de pruebas |
| Balas y partículas | 1: se reutilizan, con un tope | 9: medido con 4 jugadores en la peor sala |
| Cámara | 1: encuadre del grupo y límites. 3: sacudida | 5: arrastre del rezagado |
| Niveles | 1: sala de Tiled, con el bioma aparte de la sala | 7: validador, director y armador de etapas |
| Sprites | 1: el script actual | 7: un comando rehace todo |
| Cadena de piezas | 2: las 11 iniciales | 6: las 3 del taller. 9: raras, resto del taller y defectos de chasis |
| Interfaz | 3: estilos y textos por función, y los componentes del HUD | 6: carta, ventana, un cursor por jugador, animaciones con nombre y acomodo de 1 a 4. 7: galería |
| Efectos | 3: recetas con nombre, tope por cuadro y balas enemigas siempre arriba | 8: calidad final |
| Sonido | 3: sonidos provisorios atados a eventos | 7: prioridades. 8: música que suma capas con la Streak |
| Run | 6: sala, resultados, ajuste y otra vez | 9: cinco etapas, final y segunda oportunidad jugando solo |
| Accesibilidad | 3: formas además de colores, y destellos y sacudida regulables | 13: texto más grande y menú completo |
| Guardado | 10: personajes, cartas, builds, desbloqueos y opciones, con versión | 12: récords y prueba del día |

**Cómo se comprueba que escala.** Al cerrar la fase 7 se suma una pieza, un enemigo (Axe), una sala, un bioma, un idioma y una pantalla de prueba, y se compara con la tabla “Cuánto cuesta sumar algo” del GDD. Si algo pide tocar el núcleo, se arregla antes de seguir.

## Las fases en detalle

### 0. Cimientos

- Repo con Phaser 4 y TypeScript estricto, versión exacta fijada, y un comando que corre todas las comprobaciones.
- Bucle de simulación, azar con semilla, bus de eventos, carga de datos validados, claves de texto.
- Controles por acción para dos jugadores, con mandos y teclado mezclados.
- Panel de depuración: pausar, avanzar un paso, ver colisiones, cambiar un número sin reiniciar.

* Carpeta `art/` con los packs CC0, sus licencias y el script de sprites. Carpeta sprites/, con recarga al guardar y la regla de que lo editado gana.

**Listo cuando:** una partida grabada se repite idéntica sin abrir el juego.

### 1. Moverse y pelear

- Movimiento, salto y altura dentro del núcleo desde el principio. Agregar la altura después obliga a rehacer colisiones y balas.
- Proyecto de Tiled, conversor y recarga al guardar.
- Una sala dibujada ahí, con dos plataformas y coberturas que se rompen, y cámara que sigue al grupo.
- Pistol con clavos, la Rat y vida.
- Sprites de Jitters, Tantrum, el esqueleto y The Scrapheap. Las balas se reutilizan en vez de crearse.

**Listo cuando:** correr y saltar ya se siente bien sin nada más, las velocidades coinciden con la tabla del GDD, y podés mover una cobertura en Tiled y probarla sin tocar código.

### 2. La cadena

- Una función pura: recibe slots fijos y piezas del arma, y devuelve qué se ejecuta.
- Primero Nail, Bounce y Double. Después las otras ocho, cada una como dato.
- Orden de modificadores y disparadores, y el tope de 64 ejecuciones.
- Barriles rojos, con su explosión.

**Listo cuando:** cada ejemplo del GDD es una prueba automática que pasa, y miles de cadenas al azar no cuelgan ni pasan el tope.

### 3. Tirar y comer

- Los tres chasis, cambiar de arma, reemplazar y agarrar del piso.
- Marcar, tirar, explosión con el 60% del daño restante, y la pieza que vuelve y se come.
- HUD siempre visible, con los primeros componentes de interfaz.
- Vuelo del arma, “¡Ñam!”, sacudida y destellos. Acá no es adorno: es lo que se está probando.

**Control A.** Sesión corta contra Rats. ¿Dan ganas de tirar? ¿Se entiende sin explicar? ¿Marcar con el stick mueve la mira? Si no divierte, se ajusta acá antes de sumar nada.

### 4. Presión

- Gunner y Brick, armados combinando comportamientos chicos.
- Director simple: oleadas, y al menos un arma cada 15 segundos por jugador.
- Drops de vida, Streak con bajas compartidas, charcos.
- Al final, sala de prueba con una cinta y una prensa, para saber qué base común piden los peligros.

**Listo cuando:** un bot sobrevive y muere en proporciones razonables, y la Streak se corta de vez en cuando.

### 5. De a dos

- Regreso a los 5 segundos, final si caen todos.
- Bots que se suman a la partida, para probar de a varios con un solo mando.
- Streak y colores por jugador, cámara que arrastra al rezagado.

**Listo cuando:** alguien se suma y se va en medio de la pelea sin romper nada.

### 6. Entre etapas

- Fangs, estadísticas reales y pantalla de resultados.
- MVP y corona robable, con su 25% extra de Fangs.
- Tienda mínima: On Landing, Echo, Vampire y algunas mejoras +. Reordenar y proteger hasta 2 slots.
- Sin reloj, con la cuenta de 5 segundos cuando todos están listos.

**Control B: seguir o matar.** Se usan los criterios del GDD, con gente que nunca lo jugó. Si pasa, antes de seguir se vuelve a mirar el nombre en Steam y en el registro de marcas.

### 7. Fábrica de contenido

Recién acá conviene invertir en herramientas, porque ya se sabe qué contenido hace falta.

- Validador de salas: se llega a todos lados, entran 4 jugadores y nadie aparece encima de un enemigo.
- Decorado automático en Tiled, para dibujar la forma de la sala y no cada borde.
- Director con presupuesto, puertas y armador de etapas.
- Script de sprites limpio y repetible, efectos con nombre, sonido por evento.
- Galería de interfaz en todos los idiomas, y bots que juegan miles de runs.
- Axe, el primer enemigo nuevo y la prueba de que sumar uno es barato. Reutiliza correr hacia el jugador y estrena un comportamiento: avisar y pegar de cerca. Se prueba en el banco interno.

**Listo cuando:** sumar una pieza, un enemigo, una sala, un bioma, un idioma o una pantalla no toca el núcleo.

### 8. Una etapa terminada

- The Scrapheap con tres salas, puertas, oleada final, aprendizaje jugando y calidad final de arte y sonido.
- The Scrapheap estrena la caída de cajas y la grúa.

**Control C.** Esta etapa es la vara para las otras cuatro. Si algo cuesta demasiado de producir, se cambia ahora.

### 9. La run entera

- Un bioma por vez, y cada uno estrena un peligro: cintas, prensas, lava, huevos.
- The Press junto con The Shredder, y Management al final.
- The Shredder suma el botón y la sierra gigante.
- Tienda completa, con rarezas, carta tapada, oferta y legendarias.
- De 2 a 4 jugadores, con el rendimiento medido en la peor sala.
- Axe entra en las salas desde The Conveyor.
- Cinder se construye junto con The Furnace. Reutiliza mantener distancia, de Gunner, y el charco de Lava. Estrena el aro que va y vuelve.

### 10. Personajes

- Primero Skidmark y Klepto. Después Dumpster y Migraine, que se desbloquean.
- Guardado con versiones, cartas, estómago, pantalla de selección y banco de pruebas.
- Las 18 cartas propias al final, porque son las que más rompen el balance.

El GDD deja el guardado con versiones para antes de publicar. Conviene adelantarlo a esta fase: es la primera que guarda progreso.

### 11. The Pit habla

- Frases de Management disparadas por eventos, Crank, intro y final.
- Las otras fosas, cada una como una regla sobre lo que ya existe.

### 12. Que dure

En el orden del GDD: 10 salas por bioma, el modelo en prueba, biomas alternativos, pruebas sorpresa y la prueba del día. Las semillas de la fase 0 ya dejan resuelta la mitad de la última.

### 13. Publicar

- Reasignar controles, accesibilidad, más idiomas, versión de escritorio, Steam y pruebas en equipos modestos.

## Cómo trabajar cada fase con el agente

1. **Planificar antes de tocar código.** En modo plan, el agente lee el GDD y la fase, y propone tareas chicas.
2. **Una tarea, una función visible, un commit.** Si no se puede mostrar o probar, es demasiado grande o demasiado abstracta.
3. **La regla primero como prueba.** Los números y ejemplos del GDD se convierten en pruebas del núcleo.
4. **Comprobar siempre lo mismo:** tipos, linter, datos, pruebas, partidas grabadas y una captura del juego.
5. **Lo que se siente lo juzgás vos.** El agente puede comprobar que la explosión ocurre, no que da gusto.
6. **Cerrar la fase.** Se anota qué cambió en el GDD y las decisiones técnicas quedan en `docs/decisiones/`.

## Para decidir con el agente

- **Colisiones propias o de una biblioteca.** Recomiendo propias y simples: el núcleo no puede depender de Phaser, y la altura es un caso particular.
- **Formato del contenido.** JSON validado o TypeScript con tipos. JSON facilita el editor; TypeScript facilita refactorizar.
- **Cómo se dibuja la altura en Tiled.** Una capa por nivel o una propiedad por zona. Se prueba con la primera sala.
- **Versión de Phaser.** Una exacta, elegida al empezar. El agente tiene que leer la documentación de la 4, porque mucho ejemplo que circula es de la 3.
- **La decisión abierta del diseño:** el duelo entre jugadores, después de la fase 9.

## Lo que no va antes de tiempo

- Biomas, jefes y personajes nuevos antes del control B.
- Validador, decorado automático y demás herramientas antes de la fase 7. Lo básico de Tiled entra en la 1.
- Juego en línea. No está en el GDD y cambiaría el plan.
- Axe antes de la fase 7 y Cinder antes de la 9, aunque sus PNG ya estén en el repo.
