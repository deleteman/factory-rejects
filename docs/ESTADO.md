# Estado del proyecto

**Fase actual:** 6. Entre etapas, sin empezar. La fase 5 está cerrada.
**Próximo paso:** planificar la fase 6 (`/planificar-fase 6`). Termina en el Control B.

## Hecho

- Entorno: Phaser 4, TypeScript estricto, linter con reglas de arquitectura, pruebas y `npm run check`.
- Arte: packs CC0, scripts y PNG generados de los seis personajes, los tres enemigos, las tres armas y el escenario. Ver `art/LEEME.md`.
- **Fase 0. Cimientos**, cerrada el 27 dic 2026. El autor la probó con un mando real.
- **Fase 1. Moverse y pelear**, cerrada el 28 dic 2026 con la aprobación del autor. Sin comprobar: cuatro mandos reales y el juego a pantalla completa.
- **Fase 2. La cadena**, cerrada el 29 dic 2026 por pedido del autor. Los números de las piezas siguen abiertos: se ajustan desde el panel. Sin comprobar: cuatro mandos reales, y las piezas de barriles rojos abiertas en el programa Tiled.
- **Fase 3. Tirar y comer**, cerrada el 29 dic 2026 con la aprobación del autor, que también aprobó el Control A. Sin comprobar: cuatro mandos reales y el juego a pantalla completa.
- **Fase 4. Presión**, cerrada el 30 dic 2026 con la aprobación del autor. Con dos o más jugadores es mucho más fácil, según los bots: mirarlo al planificar la fase 5. Sin comprobar: cuatro mandos reales y el juego a pantalla completa.
- **Fase 5. De a dos**, cerrada el 31 dic 2026 con la aprobación del autor. Queda abierto, para mirarlo jugando: si el personaje propio se pierde con cuatro jugadores y las oleadas nuevas, y si la Streak vive en x3 (69% del tiempo con cuatro bots). Volver y llegar tienen sonidos provisorios, e irse no tiene. Sin comprobar: mandos reales (sumarse, View/Select y desconexión), caer del cielo sobre una plataforma y el juego a pantalla completa.

## Tareas de la fase 5 (cerrada)

**Meta:** dos personas aguantan oleadas, el que cae vuelve del cielo, y cualquiera se suma o se va en plena pelea.

- [x] 1. **Bots en la partida,** para probar de a varios con un solo mando. Tarea agregada por el autor.
- [x] 2. **Colores.** Celeste, amarillo, naranja y turquesa, cambiando los cuatro tonos al cargar el PNG.
- [x] 3. **Volver solo.** Marca en el piso con cuenta regresiva, y caída del cielo que pega.
- [x] 4. **Sumarse en plena pelea.** El nuevo cae del cielo junto al grupo.
- [x] 5. **Irse,** con un botón o al desconectarse el mando. El panel también saca bots.
- [x] 6. **Arrastre del rezagado.** Nadie en pie sale de la pantalla.
- [x] 7. **Dificultad de grupo.** Los bots aprenden a volver, y se ajustan las oleadas.
- [x] 8. **Cierre técnico:** peleas al azar con gente que entra y sale, partida grabada nueva y rendimiento con 4.

En el panel de depuración, “Sumar un bot” suma hasta tres. El primer lugar queda siempre para una persona. “Sacar un bot” saca al último que entró.

Los colores salen del PNG al cargarlo: solo cambian los cuatro tonos de `personajes/colores.json`, así que un retoque en `sprites/editados/` vale para los cuatro jugadores. El arma en la mano lleva el borde de su dueño. El tercero y el cuarto repiten a Jitters y Tantrum, con otro color. Falta que el autor lo juzgue.

**Correcciones del autor (30 dic 2026).** El Blast que sale directo del arma lo tapaba a él mismo, y peor con Giant. Ahora es casi transparente, va en el piso, debajo de los personajes y los enemigos, no hace temblar la pantalla y se ve de a uno cada 0,2 s por jugador. Es solo lo que se ve: daño, alcance y ritmo no cambian. El que estalla donde pega un tiro, el de un arma tirada y el de un barril siguen igual. Falta que lo vuelva a juzgar.

El blanco se confundía con las Rats y con el Brick, así que el autor eligió turquesa para el cuarto jugador. Ya está en el GDD. Falta que lo juzgue en la pelea, sobre todo al lado del celeste y del verde de la vida y del ácido.

**Volver solo (30 dic 2026).** Las reglas están en `src/core/simulation/comeback.ts` y los números en `content/jugadores.json`, dentro de `comeback`: se cambian en el panel. Cada caído mueve un haz de luz de su color, con los segundos que faltan adentro. El autor lo pidió así, en lugar del óvalo con flechas que tenía al principio: es el haz de las armas (`haces/haz`), casi el doble de alto y sin anillos. Los paneles se vuelven transparentes si tienen un haz detrás. En los últimos 0,35 s el haz queda quieto y el personaje entra por el borde de arriba de la pantalla. Al caer sale una onda de su color, justo hasta donde pega. Las caídas se olvidan al reiniciar la sala o al cambiar de sala.

El encuadre del grupo pasó al núcleo (`src/core/framing/`), porque la marca no puede salir de la pantalla. Las siete partidas grabadas se convirtieron al formato nuevo, con una espera que nunca termina: todos sus pasos dan el mismo estado que antes. Las que hayas guardado antes ya no sirven.

Mirado en Chrome sin ventana, con tres bots: la espera, mover la marca, dos caídos a la vez, la caída y el golpe. Node repitió idéntica esa partida. **Sin mirar en el juego:** caer arriba de una plataforma. **Falta que el autor juzgue:** el haz, la espera, la velocidad de la marca, si la caída se entiende, y el sonido, que es el del Blast hasta que tenga uno propio.

**Sumarse en plena pelea.** Si ya hay alguien jugando, el nuevo espera 1 segundo con su haz (`comeback.arrival`) y cae del cielo a unos 48 px de alguien del grupo, del lado más lejos de los enemigos y a la vista. Llega con toda la vida, las armas del principio y 1,5 s sin daño. No les pega a los enemigos: por eso no lleva la onda. Mientras no cayó, no cuenta como en pie: si justo caen todos, la sala vuelve a empezar, con él también. Los que aprietan en el mismo paso, sin nadie antes, aparecen en su lugar como siempre.

De las siete partidas grabadas, cinco dan lo mismo que antes. En `chrome-dos-jugadores` y `dos-jugadores` el segundo entraba con la partida empezada, así que se regeneraron por el cambio de reglas. Las que hayas guardado antes ya no sirven.

Mirado en Chrome sin ventana, sumando bots en plena pelea. **Falta que el autor juzgue:** si 1 segundo alcanza para encontrarse, y el sonido al pisar, que es el de caer de un salto. **Sin comprobar:** sumarse con un segundo mando real.

**Irse.** Se mantiene 1 segundo View o Select, o Retroceso en el teclado, y al lado del panel se llena una barra. Un mando que se desconecta también se va. Quien se va sale de `players` y queda en `away`, así que oleadas, armas y cámara dejan de contarlo. Si vuelve, recupera su lugar y cae del cielo con la vida, las piezas y las armas que tenía; si se fue caído, sigue con la espera que le faltaba. La Streak no se guarda. Alguien nuevo toma primero un lugar que nadie haya dejado. Si se van todos, o caen todos los que quedan, la sala vuelve a empezar y no se guarda nada.

Antes, un mando desconectado dejaba quieto a su jugador: la prueba de esa regla se reescribió. Las siete partidas grabadas se convirtieron, y todos sus pasos dan lo mismo que antes. Las que hayas guardado antes ya no sirven.

Mirado en Chrome sin ventana, con teclado y dos bots: irse, seguir apretando, volver, sacar bots y quedar sin nadie. Node repitió idéntica esa partida. **Sin comprobar:** View/Select y la desconexión con un mando real; solo tienen pruebas automáticas. **Falta que el autor juzgue:** la barra, y si hace falta un sonido al irse, que hoy no tiene.

**Arrastre del rezagado.** Está en `src/core/simulation/group-edge.ts`. Los que están en pie se pueden separar hasta 608 px de ancho y 280 de alto: la pantalla, menos lo que ocupa un cuerpo en cada borde (`GROUP_SPAN`). Desde ahí, lo que uno avanza arrastra en la misma medida al del otro extremo. Al quieto se lo lleva sin perder velocidad, y dos que tiran para lados opuestos se frenan. Si algo traba al arrastrado, el que avanza espera en el borde; al segundo (`stuckDelay`), el trabado cae del cielo junto al grupo, con su vida y su Streak, y sin pegar. A los caídos no se los arrastra.

Seis de las siete partidas grabadas cambiaron: en cada una, el primer paso distinto es justo donde el grupo llega a ese límite. Con los controles viejos, `chrome-tres-enemigos` y `chrome-cinta-y-prensa` ya no mostraban todo lo que tienen que cuidar, así que las jugaron de nuevo los bots, en Chrome y con los mismos números. En la de la prensa los bots dejan de jugar a los 30 segundos, para que la sala vuelva a empezar. Las otras cuatro se regeneraron con los controles viejos. Las siete dan lo mismo en Chrome y en Node. Las que hayas guardado antes ya no sirven.

Mirado en Chrome sin ventana, con una persona que recorre la sala y un bot: los dos se ven siempre, y el bot se trabó contra una plataforma y cayó al lado. Node repitió idéntica esa partida. **Falta que el autor juzgue:** si 280 px de alto se sienten poco, y si se entiende qué pasa cuando el borde frena o arrastra, porque no hay ningún aviso.

**Dificultad de grupo (31 dic 2026).** El bot caído lleva su marca adonde el golpe les pega a más enemigos y, si no hay ninguno, con un compañero en pie. Mirado en Chrome sin ventana: el haz persigue a la oleada que entra y el bot cae en medio.

La meta anterior, que cayeran todos entre el 30 y el 70% de las veces, no se cumplía ni triplicando los enemigos por jugador: como el caído vuelve solo, casi nunca coinciden todos. **El autor la cambió:** cada uno cae tanto como jugando solo, entre 0,3 y 0,7 veces en 5 minutos. También subió de 50% a 150% los enemigos que trae cada jugador que se suma (`waves.perPlayer`), sin tocar la Streak. `npm run bots -- --players 4` ya dice si se cumple. Con 24 partidas por caso:

| Jugadores | Caídas por jugador | Caen todos | Tiempo en x3 |
| --------- | ------------------ | ---------- | ------------ |
| 2         | 0,35               | 4%         | 54%          |
| 3         | 0,36               | 0%         | 65%          |
| 4         | 0,28               | 0%         | 69%          |

Con cuatro queda apenas abajo, dentro del error de la medida. El x3 sube porque más enemigos son más bajas; lo único que lo bajó claramente fue acortar su tiempo (a 0,8 s, 37% con dos y 52% con cuatro). Queda así hasta que el autor lo pruebe.

El límite para que entre la próxima crece igual que la oleada, como antes: ahora son 2, 5, 8 y 11 enemigos.

En Chrome sin ventana, con cuatro jugadores que no mueren y hasta 98 enemigos: 60 cuadros por segundo, ninguno largo de unos 2000, y entre 5 y 7 ms de código por cuadro. **Para que el autor juzgue:** en esa prueba, quien se queda quieto queda enterrado entre las Rats y los Bricks y casi no se lo ve.

**Cierre técnico (31 dic 2026).**

- **Peleas al azar con gente que entra y sale:** 24, en una sala más grande que la pantalla (`random-groups.test.ts`). Con 328 salidas, 201 llegadas y 42 regresos, nunca hubo un jugador repetido ni nadie en pie fuera de la pantalla. Con el arrastre apagado a propósito, la prueba falla. Las otras 24 siguen con los cuatro siempre adentro: son 48, como antes. Lo compartido está en `test-fight.ts`.
- **Partida grabada nueva:** `chrome-entrar-y-salir`, 36 segundos jugados por bots en Chrome con los números de ahora. Tiene quien se suma, se va, vuelve, cae y regresa, y un trabado que cae junto al grupo. Node la repite idéntica.
- **Rendimiento** con cuatro jugadores que no mueren (tres bots tirando), hasta 161 enemigos y cadenas pesadas (Double con Saw, ácido, lava, Blast y Giant), en Chrome sin ventana y en la máquina del autor: 60 cuadros por segundo, uno largo de 2000, el peor de 27 ms, y entre 8 y 9 ms de código por cuadro. Sin medir: cuatro mandos reales y pantalla completa.
- **La suite** tarda unos 47 segundos, contra 61 a 66. Cada grabación se juega una sola vez, y las más largas y las peleas al azar van en archivos separados, que Vitest reparte. Con la notebook a batería tarda casi el doble, unos 90: por eso las largas tienen 2 minutos de tiempo límite.

### Decidido por el autor (30 dic 2026)

- **La corona entera pasa a la fase 6,** con los Fangs y el MVP. El PLAN ya lo dice.
- **Bots jugables en esta fase,** para probar con un solo mando.
- Aprobó el resto del plan:
  - **Dificultad:** la misma meta que con un jugador, 30 a 70% de caídas y menos del 40% del tiempo en x3, subiendo `perPlayer` y los topes por oleada. **Cambiada el 31 dic,** ver arriba. Con dos bots y sin regreso caen los dos en el 4% de 48 partidas, y pasan el 41% en x3.
  - **Volver:** 5 s, y 2 más por cada caída, con un tope provisorio de 11 s, porque esta sala no termina. La marca va a 165 px/s, sin salir de la pantalla ni quedar sobre paredes. El golpe saca 40 en 64 px, ignora el escudo, no rompe coberturas y sus bajas suman a la Streak. Los 1,5 s sin daño valen también para los charcos.
  - **Irse:** mantener 1 s View/Select, o Retroceso en el teclado, con una barra que se llena. Su lugar se guarda hasta que termina la partida: si vuelve, sigue con su vida, sus piezas y su espera. Si se van todos, la sala vuelve a empezar.
  - **Arrastre:** quien avanza arrastra al que está quieto, y si tiran para lados opuestos se frenan los dos. El que queda trabado 1 s cae del cielo junto al grupo, sin pegar.

## Tareas de la fase 4 (cerrada)

**Meta:** aguantar oleadas de Rats, Gunners y Bricks, con charcos en el piso, vida para recuperar y una Streak que sube y se corta. Se trabaja en la rama `fase-4`.

- [x] 1. **De Rats a enemigos.** Cada tipo combina comportamientos chicos desde los datos. Todo se juega igual.
- [x] 2. **Críticos y números de daño.** Cada chasis con su chance. El crítico empuja a los otros números.
- [x] 3. **Gunner**, con balas enemigas que se esquivan, y la estela del color de cada jugador en las propias.
- [x] 4. **Brick**, con escudo adelante, que rompe las coberturas que cruza. Las explosiones empujan a los enemigos.
- [x] 5. **Charcos** de ácido y lava, en tres tamaños. Las manchas se achican y se apagan para no confundirse.
- [x] 6. **Streak en el núcleo**, con bajas compartidas.
- [x] 7. **Streak en pantalla:** número, barra, cartel de nivel y calaveras que vuelan.
- [x] 8. **Director simple:** oleadas, y armas según la Streak.
- [x] 9. **Drops de vida:** haz verde con una cruz, 6 segundos en el piso, y cura solo a quien la agarra.
- [x] 10. **Bots y ajuste de números**, con `npm run bots`. Los números cumplen la meta sin tocarlos.
- [x] 11. **Sala de prueba con una cinta y una prensa**, para saber qué base común piden los peligros. Paso agregado por el autor.
- [x] 12. **Cierre técnico:** partidas grabadas nuevas, azar con escudos y charcos, y rendimiento.

Los tipos de enemigo están en `content/enemigos.json`, dentro de `kinds`, y en el panel (`enemies.kinds`). Las cinco partidas grabadas se convirtieron al formato nuevo: sus 9093 pasos dan el mismo estado que antes. Las que hayas guardado antes ya no sirven.

La chance de cada chasis es `critChance`, en `content/chasis.json`, y por cuánto multiplica, `critFactor`, en `content/cadena.json`. Las dos se cambian en el panel. Se sortea con la semilla, en cada golpe a cada enemigo, y con chance cero no se gasta azar. El núcleo avisa cada daño con `damageDealt`: de quién, cuánto y si fue crítico. El de un barril es de quien lo encendió, también en cadena, y lleva su color. Si lo encendió un enemigo, no es de nadie y va en rojo claro. Al principio era gris y chico, y el autor no lo vio: el fuego lo tapaba. Ahora va con letra grande y espera a que se vaya.

Un número normal espera quieto 8 pasos, mientras se suma, y después sube cada vez más rápido y se apaga. Con la SMG se junta en uno; con la Pistol y el Cannon, cada tiro tiene el suyo. El crítico aparece al doble, sin moverse, y corre hacia los costados a los que tapa. Aparecen hasta 12 por cuadro y se ven hasta 32. Están en `src/ui/damage-numbers.ts`. Falta que el autor los juzgue, y también el sonido `critico`.

Las cinco partidas grabadas se convirtieron otra vez, con chance cero: todos sus pasos dan el mismo estado que antes. Ninguna tiene críticos todavía: los suman las nuevas de la tarea 12. Las que hayas guardado antes ya no sirven.

El Gunner se acerca hasta 170 px, avisa medio segundo con una bala que crece en la punta del arma, dispara y se corre de costado. Si está a menos de 100 px, también se va para atrás. Sus números están en `gun`, dentro de su tipo. Sus balas van en una lista propia del estado, `enemyBullets`: las frenan las coberturas, a las que dañan, y las paredes; atraviesan a los otros enemigos y se esquivan con un salto. En pantalla van por encima de todo. Falta que el autor juzgue la dificultad, el aviso, la estela y el sonido `disparo-enemigo`.

El autor casi no veía la estela de los tiros. Ahora es el doble de larga, más gruesa y maciza, y cada tiro lleva atrás un brillo del color del jugador (`balas/brillo`). Falta que lo vuelva a juzgar.

El Brick combina `touch`, `shield` y `smashesCovers`. Su escudo cubre 120° (`shield.arc`) y gira 90° por segundo (`shield.turn`): el GDD pide que se lo pueda rodear y no decía a qué velocidad gira. Medido en una sala vacía, corriendo alrededor se le gana la espalda en 0,7 s a 50 px y en 3,4 s a 80; a 120 px, nunca. Falta que el autor lo juzgue.

El escudo frena el tiro entero: tampoco pasan el ácido ni Saw. Bounce rebota en él, y On Hit se activa igual. Contra él no se sortean críticos. Lo que sale de un arma tirada lo ignora. Se ve con un destello y chispas, y suena `escudo`, que falta que el autor escuche.

El Brick no rodea las coberturas ni se sube: las rompe apenas las toca, y a un barril rojo lo enciende. Si explota adelante suyo, no lo lastima.

Cuánto corre una explosión a cada tipo es `blastPush`: 24, 24 y 10. También empujan los barriles. Giant le suma sus 12 px.

**Error encontrado con el Brick, que ya estaba.** Pegado a la esquina de una plataforma, un enemigo creía que podía ir derecho y quedaba trabado para siempre. Está corregido en `chase-field.ts`, con su prueba. Llega a toda la sala, plataformas incluidas.

Ese arreglo cambia por dónde caminan las Rats, así que las cinco partidas grabadas se volvieron a calcular en Chrome, y Node da lo mismo en todos los pasos. Antes del arreglo, el formato nuevo daba el mismo estado que el viejo en todos. `chrome-tirar-y-comer` se grabó de nuevo, con cuatro jugadores manejados por reglas simples: con los controles viejos ya no se tiraban la SMG ni el Cannon. Ninguna tiene Gunners, Bricks ni críticos: los suman las de la tarea 12. Las que hayas guardado antes ya no sirven.

Mirado en Chrome sin ventana: el escudo en ocho direcciones, los tiros y Blast de frente, el arma tirada y los tres tipos juntos. Con 20 Rats, 6 Gunners y 6 Bricks, 60 cuadros por segundo, sin ninguno largo. Sin mirar en pantalla: Bounce contra el escudo, cómo rompe las coberturas y el Brick subiendo a una plataforma; están cubiertos por pruebas del núcleo.

Mirado en Chrome sin ventana: el Gunner, su aviso y sus balas, y los números de daño de tiros, Blast, ácido al pegar y armas tiradas. Con 20 Rats, 6 Gunners y una SMG con Double, Nail y Bounce sin parar, 60 cuadros por segundo, sin ninguno largo. Sin mirar en pantalla: el salto por encima de una bala, el tiro a quien está en una plataforma y el número del ácido por segundo; los dos primeros están cubiertos por pruebas del núcleo.

Los charcos están en `content/charcos.json` y en el panel (`puddles`). Qué charco deja cada pieza es `puddle`, en `piezas.json`, y el tamaño según el enemigo, `puddle`, en `enemigos.json`. Muerden 10 veces por segundo, y cuentan los pies: el que salta pasa por encima. Dos encimados no suman, vale el más fuerte. Lastiman un óvalo un poco más chico que el dibujo.

Lo que no estaba escrito, para que el autor lo juzgue: si la lava mata a un enemigo corroído, el charco es de lava; quien muere **por** un charco deja otro, pero si lo mata un clavo mientras lo pisa, no; y el daño de un charco es de quien lo dejó, para la Streak. Sobre una plataforma el charco se corre para no salirse del borde, y si se rompe la caja que tenía debajo, cae al piso.

El jugador que pisa uno se tiñe de a ratos con su color, y suena `quemadura`. Al aparecer suena `charco`. Falta que el autor escuche los dos. Las manchas de los tiros ahora son más chicas, más apagadas y duran 4 segundos. Los huesos en el piso van debajo de los charcos: tapaban al de las Rats la mitad de lo que dura.

Sin charcos, las cinco partidas grabadas dan el mismo estado que antes en todos los pasos. Con charcos cambian las dos que matan con ácido o lava, y se recalcularon en Chrome. Las que hayas guardado antes ya no sirven.

Mirado en Chrome sin ventana: los seis charcos, sobre el piso, una plataforma y una caja, el jugador parado en los dos, el barril que explota, y peleas con Acid y con Lava. Con 32 enemigos y 8 charcos grandes, 60 cuadros por segundo, sin ninguno largo. Sin mirar en pantalla: el salto por encima y cuánto frena el ácido; están cubiertos por pruebas del núcleo.

La Streak de cada jugador está en `src/core/streak/`, y sus números en `content/streak.json` y en el panel (`streak`). El panel de depuración muestra nivel, bajas y segundos que quedan. El núcleo avisa `streakRaised`, `streakCut` y, en `enemyKilled`, a quiénes les suma (`killers`): con eso se arma lo que se ve, y la tarea 8 decide qué cae.

Lo que no estaba escrito, para que el autor lo juzgue: al Brick hay que sacarle vida para que llene el tiempo, y lo que frena el escudo no cuenta, tampoco para compartir la baja; el ácido por segundo y los charcos sí. Una Streak en cero no empieza por pegarle a un Brick. Al cortarse, x3 queda en x2 con sus 2 segundos enteros. A un caído no le suman las bajas. Un barril que encendió un enemigo no le suma a quien lo mata, salvo que le haya pegado antes.

La Streak no cambia nada de lo demás: sin sus campos, las cinco partidas grabadas dan el mismo estado que antes en todos los pasos. Se recalcularon en Chrome. Las que hayas guardado antes ya no sirven.

En pantalla, la Streak va al lado del panel de cada uno, del lado del medio: el número, el arma que sueltan sus enemigos, con uno, dos o tres lugares llenos, y la barra. Sin ninguna baja, no está. De cada baja salta una calavera por jugador que la ganó: gira 0,3 s, vuela y llega en menos de un segundo. El número sube cuando llega, no antes. Las que salen a menos de 10 pasos y 120 px se juntan en una, que vale por todas. Van por debajo de las balas enemigas. Está en `src/ui/hud/` (`streaks.ts`, `skull-flights.ts`, `streak-look.ts`).

La barra y el número titilan en rojo en el último 40% del tiempo, salvo que esté frenado, y quedan en rojo un momento al cortarse. Los colores son marfil en x1, ámbar en x2 y violeta en x3. El cartel (“¡Streak x2!”) va un renglón más arriba que los otros. Lo que no estaba escrito: la primera baja no lleva cartel ni sonido, y perder una de x1 tampoco suena, porque pasaría con cada baja suelta. Los sonidos son `streak-sube` y `streak-se-corta`.

Mirado en Chrome sin ventana, a tamaño real y en cuadros seguidos: una calavera, varias que se juntan, bajas seguidas al pasar a x3, los dos cortes, el jugador que cae, el que queda atrás del panel, y bajas compartidas entre cuatro. Con 24 bajas por segundo y cuatro jugadores, 60 cuadros por segundo, sin ninguno largo. Sin mirar: una baja arriba de una plataforma, el cartel junto con otro y mandos reales. Falta que el autor juzgue todo esto, y que escuche los dos sonidos.

Las oleadas están en `content/oleadas.json` y en el panel (`waves`). De cada tipo dice desde qué oleada viene, cuántos, cuántos más en cada una (`growth`) y el tope con un jugador (`most`). La primera trae 6 Rats; los Gunners entran en la segunda y el Brick en la tercera. La próxima entra medio segundo después de que quedan 2 enemigos o menos, repartida entre los dos puntos más lejanos. Si caen todos, vuelve la primera. El panel muestra el número de oleada, y al entrar suena `oleada`, que falta que el autor escuche.

Las armas están en `weapons/drop-weapons.ts`. Una segura cada 15 s por jugador en pie, y además las que suelta cada tipo (`weaponDrop`, en `enemigos.json`). Cuántas piezas traen depende de la Streak más alta entre los que se llevaron la baja (`pieces`, en `streak.json`). Ahora también sueltan armas los que mueren en un charco. Lo que la segura esperó de más vale para la próxima, y si nadie mata a nadie se juntan dos como mucho. La chance de más piezas raras en x3 espera a que existan.

**El Brick trababa la llegada a x3**, como dijo el autor. Medido con un bot provisorio, que no está en el repo: con los grupos de antes no llegó nunca a x3 y el 70% del tiempo quedaban solo Bricks. Con las oleadas llega en unos 20 segundos, pasa cerca del 8% del tiempo en x3 y quedan solo Bricks el 8%. El tope de Bricks es 2, para que solos no frenen la próxima. No se le tocó la vida. Un bot no juega como una persona: los números finos son de la tarea 10.

**El límite para que entre la próxima crece con los jugadores**, por decisión del autor (29 dic 2026): 2, 3, 4 y 5 enemigos, igual que la oleada (desde el 31 dic, 2, 5, 8 y 11). Con el límite fijo en 2, cuatro bots pasaban el 37% del tiempo solo con Bricks (5 por oleada); con 5, el 15%.

Las cinco partidas grabadas se convirtieron con las reglas de los grupos dichas como oleadas. Tres dan el mismo estado en todos los pasos. `chrome-tirar-y-comer` cambia cuando cae la primera arma, porque ahora se sortea más tarde en el paso. `chrome-dos-jugadores`, cuando cae el primer jugador: en ese paso ya no suma a la espera del arma. Se recalcularon en Chrome. Las que hayas guardado antes ya no sirven.

Mirado en Chrome sin ventana: las primeras cuatro oleadas con un jugador, y la 15 con cuatro. Con 55 enemigos, 60 cuadros por segundo de media, pero 4 cuadros largos de 900, el peor de 33 ms. En la tarea 12 ya no aparecieron. Sin mirar: el arma que suelta un Brick.

La vida está en `content/vida.json` y en el panel (`healthDrops`), y cuánto la suelta cada tipo, en `healthDrop` de `enemigos.json`. Cae igual que las armas, con el mismo código (`drops/falling.ts`) y los números de `fall`. Los 6 segundos cuentan desde que toca el piso, y en el último segundo y medio la cruz titila. La agarra el más cercano. Con la vida llena no se agarra, y sigue ahí para otro: el autor lo aprobó y está en el GDD.

Al curarse, el jugador titila en verde y sale el número de lo que recuperó. La cruz gira, y pasa rápido de canto para que casi siempre se vea que es una cruz. Falta que el autor juzgue eso, si se distingue del ácido, y el sonido `curarse`.

A las cinco partidas grabadas se les sumó la vida con chance cero: sin el campo nuevo, todos sus pasos dan el mismo estado que antes. Ninguna tiene vida que cae: la suman las de la tarea 12. Las que hayas guardado antes ya no sirven.

Mirado en Chrome sin ventana: la vida que suelta una Rat, cómo rebota, en el piso, sobre una plataforma, al lado de ácido y de un arma, cuando titila, al agarrarla y con cuatro jugadores. Sin mirar: la que cae sobre una caja, la que sueltan un Gunner y un Brick, y curarse parado en ácido.

Los bots están en `tools/bots/`, y por qué son así, en `docs/decisiones/0009-bots.md`. `npm run bots` juega las 200 partidas de la meta en unos 2 minutos y medio. Se puede cambiar con `-- --runs 48 --players 4 --minutes 3 --seed 1`, y probar un número sin tocar los archivos con `--set waves.kinds.rat.count=4`, con los nombres del panel.

**Con los números de ahora se cumple la meta, y no se cambió ninguno.** En 200 partidas de 5 minutos con un jugador, cae el 42%, corta la Streak 7,3 veces por minuto y pasa el 33% del tiempo en x3. Un bot más torpe cae el 68% y uno más hábil, el 23% (40 partidas cada uno).

De las 84 que caen, 60 lo hacen en los dos primeros minutos, con pocas piezas: 35, 25, 7, 12 y 5 en cada minuto. Después la build crece más que las oleadas. Empezar con 4 Rats en lugar de 6 parece bajar las caídas (33% contra 52% en 48 partidas), pero con tan pocas no es seguro. Falta que el autor diga si el arranque le resulta duro.

**Para que el autor decida: con más jugadores, a los bots les resulta demasiado fácil.** Con dos cayeron juntos en 1 de 16 partidas, y con cuatro no cayó ninguno de los 32 jugadores de 8 partidas. Duplicar los enemigos por cada jugador que se suma tampoco alcanzó. Los bots no se estorban como las personas, así que falta probarlo con gente. No se cambió nada: el 50% lo decidió el autor.

Para que las partidas de los bots entren en pocos minutos, el núcleo dejó de repetir cuentas: el camino de los enemigos se arma solo hasta donde hace falta, y los obstáculos de la sala, una vez por sala. Las cinco partidas grabadas dan el mismo estado en todos los pasos. No se volvió a mirar en Chrome.

La sala de prueba es `content/salas/sala-peligros.tmj`. Se elige en el panel, en “Sala”, y al recargar vuelve la de siempre. Los números están en `content/peligros.json` y en el panel (`hazards`). Lo que comparten los peligros, y lo que van a pedir los que faltan, está en `docs/decisiones/0010-peligros.md`.

La cinta lleva 60 px por segundo hacia la derecha, y termina justo en la prensa. Mueve a jugadores, enemigos, armas y vida, pero no a los charcos. La prensa cae cada 3 s. A pedido del autor, está siempre a la vista, colgada de un brazo que llega hasta el borde de arriba de la sala. En los últimos 0,8 s la placa del piso titila en rojo y la prensa baja. Quien queda atrás se ve como silueta, igual que con las plataformas. Al pegar, la pantalla tiembla hasta 3 px, solo si la prensa está a la vista. La prensa y el brazo tienen PNG propios, con los colores de la sala, porque el original resaltaba demasiado. Saca 30 a los jugadores y los empuja afuera, y 100 a los enemigos.

Lo que no estaba escrito: la prensa también le pega al que salta; el medio segundo sin daño después de un golpe también protege de ella; si alguien le pegó al enemigo en los últimos 2 segundos, la baja es suya, como con los barriles; y a las armas y la vida no les hace nada. El autor aprobó que le pegue al que salta y de quién es la baja: están en el GDD.

Los peligros no guardan nada en el estado: las cinco partidas grabadas dan lo mismo en todos los pasos. A las cinco se les sumó el contenido nuevo; las que hayas guardado antes ya no sirven.

Mirado en Chrome sin ventana: la cinta con un jugador, un Brick, un arma y una vida; la prensa sobre dos Rats y un Brick, sobre uno y sobre cuatro jugadores; el Gunner que la rodea, y el cambio de sala. En 15 minutos de bots en esa sala, ningún enemigo quedó trabado. Sin mirar: mandos reales. Falta que el autor escuche `prensa`.

**Cierre técnico.** Hay dos partidas grabadas nuevas, jugadas por bots en Chrome con los números de ahora, y Node da lo mismo en todos los pasos. `chrome-tres-enemigos`, 70 segundos con cuatro jugadores, llega a la oleada 12: críticos y bajas de los tres enemigos, escudos, los dos charcos, vida y toda la Streak. `chrome-cinta-y-prensa`, 45 segundos con dos jugadores: la prensa les pega a enemigos y a un jugador, y la sala vuelve a empezar. Una prueba controla que no les falte nada de eso.

Las cadenas y las armas tiradas al azar ahora también pegan contra Bricks. `random-fights.test.ts` suma 48 peleas enteras con cuatro jugadores que hacen cualquier cosa, los tres enemigos, charcos, una cinta y una prensa. En cada paso controla los topes, que nadie salga de la sala y que cada enemigo pierda justo la vida que se avisó. No encontró errores. Con dos fallas puestas a propósito, las detecta.

**Rendimiento** con cuatro jugadores que no mueren, desde la oleada 15 y con hasta 58 enemigos, en Chrome sin ventana y en la máquina del autor: 60 cuadros por segundo, sin ninguno largo de 1500 en cada caso. De los 16,7 ms de cada cuadro, el código usa unos 4 con las armas que caen, en las dos salas; 5 a 6 con ácido o lava, 8 charcos y explosiones; y 7 en lo peor, sierras que rebotan con las 256 balas al tope, con un pico de 17. Falta medirlo con cuatro mandos reales y a pantalla completa.

**Encontrado al empezar el cierre.** Quien quedaba quieto justo en la unión de dos pedazos de cinta se frenaba ahí, y también las armas y la vida. Está corregido, con su prueba, y las siete partidas grabadas dan lo mismo. Lo que cae detrás de una prensa o de una plataforma ahora se ve como silueta: antes la cabeza de la prensa tapaba la vida entera. Mirado en Chrome sin ventana, además: el salto sobre la cinta, un caído arriba de ella, el Brick que rompe una cobertura y Bounce contra el escudo.

Cada tarea suma sus sonidos, CC0 y provisorios. Los PNG nuevos (escudo, cruz de vida, calavera y lo que pida la Streak) los escriben scripts nuevos en `sprites/generados/`.

### Decidido por el autor (29 dic 2026)

- **Escudo del Brick.** PNG aparte, que gira a su alrededor. Cubre 120° adelante y anula el daño de tiros y explosiones que vienen de ese lado, pero **no el empujón**. Bounce rebota en él y On Hit se activa igual. Lo que sale de un arma tirada lo ignora.
- **Las explosiones empujan a los enemigos:** 24 px a una Rat o a un Gunner y 10 a un Brick. Los tiros con Giant que frena el escudo también empujan.
- **Críticos.** Chance base: SMG 5%, Pistol 10%, Cannon 15%. Pegan el doble. Se sortean en cada golpe a cada enemigo y valen para todo lo que sale de la cadena, también Blast y las armas tiradas, con la chance de su chasis. No valen para lo que el ácido saca por segundo, los charcos, los barriles ni lo que frena el escudo.
- **Números de daño.** Los normales, chicos, del color del jugador y sumados por enemigo. El crítico, aparte. El autor vio el estallido detrás y no le gustó: pidió que los números suban con aceleración y se apaguen, y que el crítico aparezca de golpe en su lugar, más grande, y empuje a los otros hacia los lados. Contra el escudo no hay número: chispa y ruido a metal. Con tope por cuadro, y debajo de las balas enemigas.
- **Sweet Tooth**, pieza del taller para la fase 6: normal, 60 Fangs, +15 puntos de crítico a todas las armas. Ocupa un slot fijo.
- **Oleadas.** La próxima entra cuando quedan 2 enemigos o menos con un jugador, y ese límite crece igual que la oleada. Suben de a poco y no terminan. 150% más de enemigos por cada jugador que se suma (era 50% hasta el 31 dic).
- **Gunner:** 30 de vida, 90 px/s, 10 por bala, un tiro cada 2 s con 0,5 s de aviso. Le puede pegar a quien está en una plataforma.
- **Brick:** 160 de vida, 55 px/s, 20 al tocar.
- **Charcos, por segundo:** el ácido saca 10 a enemigos y 5 a jugadores, y frena un 40%. La lava saca 40 y 12. No dan ni respetan el medio segundo sin daño. Quien muere en uno deja otro. Un enemigo corroído lo deja siempre, lo remate lo que lo remate.
- **Vida:** cura 20. La sueltan el 4% de las Rats, el 15% de los Gunners y el 50% de los Bricks.
- **Armas:** además de la garantizada cada 15 s, sueltan una el 2% de las Rats, el 10% de los Gunners y el 40% de los Bricks. De 1, 2 y 3 piezas: x1, 70, 25 y 5%; x2, 35, 50 y 15%; x3, 15, 45 y 40%.
- **Streak.** También suman los pisotones, a quien los dio, y los barriles, a quien los encendió. Se hace completa en esta fase; la 5 solo agrega los colores de los personajes.
- Solo se aplasta a las Rats. El ácido sigue verde: la vida se distingue por el haz y la cruz.
- **Meta de los bots:** 200 partidas de 5 minutos con un jugador. Cae antes del final entre el 30 y el 70%, corta la Streak al menos una vez por minuto y pasa menos del 40% del tiempo en x3.
- La música espera a la fase 8.
- **Trampas del escenario.** Además de los peligros del GDD, eligió tres: el botón al que se le dispara, la grúa con carga y una sierra gigante que se columpia en una parte de una sala. Se suman a los cinco peligros; las otras ideas quedan afuera.
  - La baja es de quien activó la trampa, como con los barriles. Si va por ritmo fijo, no es de nadie.
  - La que activa un jugador también lastima a sus compañeros.
  - Las Rats no las esquivan, los Gunners sí, y el Brick las cruza y aguanta.
  - Siempre avisan, afectan a los dos bandos, se pasan sin esperar y no lastiman desde fuera de la pantalla. Una principal por sala y una secundaria como mucho.
  - Las salas se hacen más largas, no más grandes en todo: arena, pasillo de unos 1600 × 400 y anillo.
  - Al cerrar la fase 4 se arma una sala de prueba con una cinta y una prensa.
  - Los cambios ya están en el GDD y en el PLAN, con la aprobación del autor.

## Tareas de la fase 3 (cerrada)

**Meta:** jugar unos minutos contra Rats con el ciclo completo: agarrar, disparar, rotar, marcar, tirar y comer. Termina en el Control A.

- [x] 1. **Tres armas con munición.** Se cambia con RB, la rueda o 1/2/3, y cada una recuerda sus tiros.
- [x] 2. **Armas en el piso.** Caen rebotando y se agarran al pasar. Con haz de luz, 1 a 3 anillos, borde blanco y luz en el piso.
- [x] 3. **Tirar y reemplazar.** El arma vuela en arco y explota. Vacía, se tira sola. Sin armas, cae la pistola básica.
- [x] 4. **Marcar y comer.** La pieza vuelve en medio segundo y entra en los slots fijos.
- [x] 5. **Letras, íconos y marcos en PNG**, con tres scripts nuevos.
- [x] 6. **Panel de cada jugador:** vida, slots, arma activa, munición y las otras dos en chico.
- [x] 7. **Señales en la pelea:** anillo de munición, pieza marcada junto al monstruo, íconos sobre las armas del piso y cartel al agarrar.
- [x] 8. **El golpe de tirar:** “¡Ñam!”, mordida, sacudida y destellos regulables, y efectos con nombre y tope por cuadro.
- [x] 9. **Sonidos provisorios** atados a eventos: 17, con volumen en el panel. Con pasos y caída del salto, a pedido del autor.
- [x] 10. **Cierre técnico:** partidas grabadas, tiradas al azar y rendimiento con 4 SMG y tiradas a la vez.

Cada uno empieza solo con la Pistol con Nail (`startingBuild`). Cambiar una pieza en el panel vuelve a cargar las armas de ese jugador, y ponerle piezas a un chasis que no tiene se lo da. El panel muestra cuántos tiros le quedan a la que usa.

El daño del chasis multiplica todo lo que sale del disparo: los tiros, las explosiones, el ácido, el clavo débil y lo que ponen los slots fijos.

La rueda cambia de a una arma por vez, con 0,08 s de espera, para que un panel táctil no las haga girar.

El arma que suelta una Rat salta, rebota dos o tres veces y levanta su haz al tocar el piso. Recién ahí se puede agarrar, a menos de 20 px y a la misma altura: desde el piso no se agarra la que quedó sobre una plataforma. Si pasan dos, se la lleva el más cercano. La de un chasis que ya se tiene queda en el piso. La espera de 15 s corre por cada jugador en pie: con cuatro, cae una cada 3,75 s. Los números están en `content/armas-piso.json` y en el panel (`floorWeapons`). Falta que el autor lo juzgue.

Las piezas salen al azar, todas con la misma chance y en cualquier orden. Puede tocar la misma dos veces, o solo Blast con Bounce o Magnet, que juntos no hacen nada distinto.

A pedido del autor, un arma quieta levita: se despega del piso, sube y baja unos 5 px y gira, una vuelta cada 3,5 s. Es solo lo que se ve: se agarra en el mismo lugar. Falta que el autor lo juzgue.

Se tira con LT o clic derecho, hacia donde se apunta. El arma pasa por encima de las coberturas y explota al caer, o antes si toca una Rat o una pared. Si cae sobre una plataforma, sus tiros salen desde arriba. La explosión no daña ni empuja a quien la tiró. Cada ejecución de una Pistol con Nail pega 45, y una Rat tiene 20 de vida: la que toca el arma muere con la primera, y las demás siguen de largo. Al explotar hay fuego, un destello, brasas y una onda en el piso del color de quien la tiró: todo más grande cuanto más llena estaba. Los números están en `content/tirar.json` y en el panel (`throwing`). Falta que el autor lo juzgue.

Con el cargador vacío, seguir apretando disparar la tira sola, después de la espera del último tiro. Al tirar, pasa a la próxima que tenga tiros. Si todas están vacías, salen una atrás de otra.

Reemplazar es con X o E, y actúa sobre el arma del piso más cercana de un chasis que ya se tiene. Si no es la que está en la mano, se tira igual la vieja de ese chasis, y la mano no cambia.

La pistola básica toca el piso a los 1,5 s, a 24 px, del lado hacia donde se mira. La puede agarrar cualquiera: si se la lleva otro, cae una nueva.

Se marca con el clic del stick derecho o Q: ninguna, primera, segunda, tercera y ninguna. Cada arma recuerda la suya, y una recién agarrada viene sin marcar. Al explotar, la pieza marcada vuelve en 0,5 s y entra en el primer slot fijo vacío. Si no hay, reemplaza al próximo, y la marca avanza. Llenar un vacío no la mueve. Vale igual si el arma se tira sola o si se la reemplaza.

La pieza en camino se ve con su ícono y una estela del color del jugador. Cuál está marcada, y en qué slot va a entrar, se ve en el panel del jugador. Además, la marcada va chiquita sobre su cabeza, con borde blanco.

Las letras salen de Pixel Operator, CC0, en dos tamaños: `letras/chica`, de 8 px, y `letras/grande`, de 16 en negrita. Una prueba controla que estén todos los caracteres de los textos en español, en inglés y en el idioma de prueba. Al agregar un texto con un signo que falta, avisa. Hay un ícono por pieza, grande y chico, y uno por chasis. Los proyectiles llevan el color de su bala, los modificadores van en violeta y los disparadores en rojo. Falta que el autor juzgue los íconos.

Cada jugador tiene su panel en una esquina, con su color. A la izquierda, la vida y los slots fijos. A la derecha, el arma que usa, sus tiros y sus piezas. Abajo, las otras dos en chico, y apagada la que no tiene. La marcada lleva un marco blanco y se levanta. El próximo slot en llenarse lleva el color del jugador, y si tiene una pieza que se va a perder, titila mientras haya una marcada. El panel se vuelve transparente si tapa a un jugador en pie o a una Rat, y también si su jugador cayó. Está en `src/ui/hud/`. Falta que el autor lo juzgue.

Al comer, el monstruo se estira y se aplasta, unos colmillos se cierran sobre él y grita “¡Ñam!”. El slot donde quedó la pieza se destaca un momento.

La pantalla se sacude con las tiradas, el mordisco y las explosiones. Los golpes no se suman: manda el más fuerte. No mueve la mira. La sacudida y los destellos se regulan en el panel de depuración, y en cero no hay nada de eso, tampoco el blanco al recibir un golpe. Al recargar vuelven al máximo: el menú y el guardado son de otras fases.

En cada cuadro empiezan hasta 12 efectos, primero el mordisco y las tiradas. Las recetas están en `src/game/effects/`. Falta que el autor juzgue todo esto.

Los sonidos están en `audio/`, todos CC0 y con su licencia. `audio/LEEME.md` explica cómo cambiar uno, y `audio/sonidos.json` tiene el volumen de cada uno y cuánto espera para repetirse. En un mismo cuadro, cada sonido suena una sola vez. Para esto el núcleo avisa cuándo sale un disparo y cuándo una tirada. Los pasos salen del dibujo y no del núcleo: cada personaje suena cuando apoya, y entre todos hay como mucho 11 por segundo. Las Rats no hacen pasos. Las prioridades son de la fase 7. El navegador no deja sonar nada hasta el primer clic o la primera tecla, y un botón del mando no cuenta: si todos juegan con mando, hay que hacer un clic antes. Falta que el autor juzgue los sonidos y la mezcla.

**Ambiente de la sala, adelantado a pedido del autor (29 dic 2026).** El piso, las paredes, las plataformas y los objetos llevan el tono oscuro de The Scrapheap, con los valores de la simulación previa del autor. Las baldosas tienen las juntas marcadas, y en la pared hay cuatro antorchas prendidas y tres estandartes, que se mueven en Tiled (`adornos.tsj`). Los barriles rojos conservan su color. Los tonos están en `content/biomas/the-scrapheap.json`, y “Luz de la sala” se cambia en el panel. No es parte de la partida: las grabaciones siguen valiendo. Quedan para las fases 7 y 8 la luz que sube con los disparos y las explosiones, la mugre y los otros biomas. Falta que el autor lo juzgue.

Mientras no hay nadie, la sala muestra “Cualquier botón para sumarse”.

El haz, los anillos y la luz del piso son PNG de `art/scripts/haces.py`, en `sprites/generados/haces/`. Encima del último anillo van los íconos chicos de las piezas, en el orden en que se ejecutan. Al agarrarla, un cartel con el color del jugador dice cuál es, un poco más de un segundo. Si alguien agarra dos a la vez, se ve solo el de la última. Falta que el autor lo juzgue.

Las cuatro partidas grabadas se adaptaron al formato nuevo, con los mismos controles, y se volvieron a calcular en Chrome. Su Pistol trae 1000 tiros, para que sigan probando lo mismo hasta el final, y en ellas no cae ningún arma. Las que hayas guardado antes ya no sirven. Hay una quinta, `chrome-tirar-y-comer.json`: 75 segundos con cuatro jugadores que un bot maneja en Chrome, con los números de ahora. Usan las tres armas, las agarran, las reemplazan y las tiran, y comen piezas. Una prueba controla que no le falte nada de eso.

**Tiradas al azar:** 2000, con hasta 10 piezas y cualquier cantidad de tiros, contra Rats, cajas, barriles y paredes. Todas terminan, ninguna ejecución saca más de 64 y la pieza marcada llega siempre.

**Error encontrado con esas tiradas.** Un arma que explotaba contra un borde podía soltar tiros hacia afuera de la sala, que volaban para siempre. También podían atravesar una pared. Era un error de redondeo en el choque de los tiros. Ya está corregido, con pruebas.

**Rendimiento con 4 SMG** disparando sin parar contra grupos de 30 Rats, y los cuatro tirando la SMG a la vez, en Chrome sin ventana y con la placa integrada de la máquina del autor: 60 cuadros por segundo siempre, sin ningún cuadro largo. De los 16,7 ms de cada cuadro, el código usa unos 6 con Nail, unos 7 a 8 con builds fuertes y unos 9 en el peor caso, 16 sierras que rebotan por tiro, con algún pico de más de 16. Con la SMG el tope de 256 balas se llena más: el 12% del tiempo con `double`, `nail` y `bounce`, y casi siempre con 16 sierras que rebotan. Ahí desaparecen los tiros más viejos. Falta medirlo con cuatro mandos reales y a pantalla completa.

A pedido del autor, cada jugador tiene un óvalo en los pies, de su color, y una línea gruesa lo recorre mientras el arma no puede disparar. Se ve con la Pistol y el Cannon. Con la SMG no, porque espera 0,1 s y sería un parpadeo. En ese mismo óvalo, la línea fina es la munición: se vacía con los tiros, y titila en rojo desde un quinto del cargador. Los personajes todavía se ven todos en celeste: sus colores son de la fase 5. Falta que el autor lo juzgue.

### Decidido por el autor (29 dic 2026)

- La pistola básica trae Nail y 15 tiros, y tarda 1,5 s en caer.
- Provisorio, hasta el director de la fase 4: cada 15 s por jugador, la próxima Rat que muere suelta un arma, con 1, 2 o 3 piezas (60, 30 y 10%). Los tres chasis salen parejo.
- Toda arma que cae trae al menos un proyectil. Los slots fijos también pueden tener proyectiles: salen junto con los del arma.
- El arma tirada vuela 144 px en 0,35 s por encima de las coberturas, y explota antes si toca a un enemigo o una pared.
- La explosión reparte las ejecuciones en círculo. Cada una vale siempre un octavo de la explosión llena: cambia la cantidad, con un mínimo de una. Cada ejecución tiene su tope de 64.
- El arma agarrada pasa a la mano solo si no había ninguna o si reemplaza a la que se usaba.
- Cada arma lleva su propio tiempo entre tiros.
- El Cannon dispara 1 tiro por segundo, porque con 0,8 era muy lento.
- Si caen todos, se vuelve a empezar con la Pistol con Nail y los slots vacíos.
- Hasta 8 armas en el piso: si cae otra, se va la más vieja.
- Sin piezas iniciales de cada monstruo ni slots protegidos en esta fase.
- Un script nuevo agrega PNG a `sprites/generados/`, sin tocar los que hay. Se bajan una tipografía pixel y unos 12 sonidos, todo CC0 y con su licencia.
- Los haces son un PNG que Phaser mueve y tiñe, con mezcla aditiva.

## Tareas de la fase 2 (cerrada)

**Meta:** elegir cualquier combinación de piezas en el panel y que la Pistol dispare eso.

- [x] 1. **La cadena, como función pura**, con Nail, Bounce y Double.
- [x] 2. **La Pistol dispara su cadena**, y el panel arma builds: 3 slots fijos y 3 del arma por jugador.
- [x] 3. **On Hit, On Kill y el tope de 64.**
- [x] 4. **Blast y las explosiones.**
- [x] 5. **Barriles rojos.** Explotan y encienden al de al lado. Tres en la sala.
- [x] 6. **Saw y Giant.**
- [x] 7. **Magnet.**
- [x] 8. **Acid y Lava**, sin charcos. Con sus salpicaduras y manchas.
- [x] 9. **Cierre técnico.** Cada ejemplo del GDD, miles de cadenas al azar, partidas grabadas de nuevo y rendimiento.

Cada jugador tiene su build, que sale de `startingBuild`, en `content/jugadores.json`, y se conserva cuando la sala vuelve a empezar. Cambiarla desde el panel empieza otra grabación.

El abanico es de 8° en total, sin importar cuántos tiros salgan (`chain.fan` en el panel). También separa a dos proyectiles distintos de la misma cadena, para que no vuelen encimados. Falta que el autor lo juzgue.

Los tiros rebotan en paredes, coberturas, decorado que choca, bordes de plataforma y límites de la sala. Contra una Rat se terminan, salvo Saw.

Con On Hit o On Kill, lo que sigue en la cadena sale desde donde pegó el tiro, a 45° hacia un lado al azar (`chain.hitTurn` en el panel). Falta que el autor lo juzgue. Si un proyectil tiene los dos y el golpe mata, lo que sigue sale dos veces, una por cada uno.

**Regla nueva, a pedido del autor (29 dic 2026).** Un modificador va al próximo proyectil. Si no hay ninguno y antes hubo un disparador, va a lo que sale al pegar o al matar: `nail`, `onHit`, `double` saca 1 y suelta 2. Sin ningún proyectil, el clavo débil cuenta como si estuviera al principio de la cadena: `onHit`, `double`, `bounce` saca 1 débil y suelta 2 que rebotan.

El GDD ya lo dice así.

**Un modificador no cruza un disparador** (29 dic 2026): lo de antes es del tiro, y lo de después es de lo que sale. `nail`, `bounce`, `onHit`, `blast` saca un clavo que rebota. Si antes no hay ningún proyectil, sí lo cruza, como en `double`, `bounce`, `onHit`, `nail`. El GDD ya lo dice así.

**Bounce y Magnet saltean a Blast** (29 dic 2026), porque no vuela: van al próximo proyectil que vuele y, si no hay, al anterior. Prefieren uno de su lado del disparador, pero lo cruzan antes que perderse: `lava`, `bounce`, `blast` y `lava`, `onHit`, `bounce`, `blast` sacan una lava que rebota. Un disparador sin nada antes se sigue enganchando al proyectil siguiente (confirmado por el autor). El GDD ya lo dice así. Falta que el autor lo pruebe en el juego.

Blast estalla en la punta del arma o, con un disparador, donde pegó el tiro. Daña a todas las Rats y coberturas que toca su círculo, sin que nada haga de escudo, y corre 32 px a los compañeros (`pieces.blast.push`). A las Rats no las corre. On Hit actúa una vez, con la más cercana, y On Kill con cada baja. Dos Blast en el mismo lugar dañan dos veces, pero se ven como una sola. Bounce no le hace nada, así que lo saltea. Falta que el autor lo juzgue.

Un barril rojo aguanta 40, como las demás coberturas. Al quedarse sin vida arde 0,1 s, avisando, y explota: 40 de daño en 64 px a Rats y coberturas, y corre 48 px a todos los jugadores, también a quien lo rompió (`covers.explosive` en el panel). Si su daño rompe a otro barril rojo, ese se enciende y explota 0,1 s después. Sus restos quedan en el piso y no estorban. En Tiled son dos piezas más de `coberturas`, con la propiedad `explosiva`. Hay tres en la sala: dos juntos, a la derecha de los jugadores, y uno a la izquierda.

El tope de 64 cuenta todo lo que saca un disparo, también lo que sale al pegar.

Saw atraviesa a las Rats y le pega una vez a cada una. **Cada rebote le permite volver a pegarles** (decidido por el autor, 29 dic 2026). Contra paredes y coberturas choca como un clavo. On Hit actúa una sola vez por sierra, también si rebota, y On Kill con cada baja. Suelta chispas donde pega. Falta que el autor lo juzgue.

Giant multiplica el daño por 1,5 y el tamaño por 1,75, y corre 12 px a la Rat (`pieces.giant` en el panel). Con Blast agranda el círculo y corre a las Rats hacia afuera. Dos Giant se multiplican. Falta que el autor lo juzgue.

Magnet dobla el tiro hasta 270° por segundo hacia la Rat más cercana a menos de 160 px (`pieces.magnet` en el panel). Solo busca a las que tiene adelante, para no quedar dando vueltas, y a la vista: no dobla hacia una tapada por una pared o una cobertura. Dos Magnet doblan el doble, pero no buscan más lejos. A Blast solo no le hace nada, como Bounce. Falta que el autor lo juzgue.

Acid saca 5 al pegar y 5 más por segundo durante 3 segundos: una gota sola mata a una Rat (`pieces.acid.corrosion` en el panel). No se acumula: otro golpe vuelve a contar los 3 segundos, sin atrasar la próxima mordida, y vale el más fuerte. La Rat se ve verde mientras dura. Si muere por el ácido, On Kill actúa ahí mismo, y la baja es del último tiro que la corroyó. A las coberturas solo les hace el golpe. Lava vuela a 430 px/s y saca 20: mata a una Rat de un tiro. Falta que el autor lo juzgue.

Donde pegan salpican, y dejan una mancha que no hace nada y se borra a los 6 segundos y medio, con un tope de 40. Sobre las plataformas no quedan manchas. El autor las tomó por charcos, y decidió dejarlas como están (29 dic 2026). En la fase 4, con los charcos, se achicaron, se apagaron y duran 4 segundos.

**Los tiros ahora tienen tamaño** contra las Rats: el clavo ocupa 3 px de radio y la sierra 8 (`radius` en el panel). Antes el clavo era un punto, así que ahora acierta un poco más fácil. Contra la sala sigue chocando su centro, para que uno gigante pase por los mismos lugares.

Con la cadena terminada se grabaron de nuevo las partidas de Chrome, con los números de ahora, y Node las repite idénticas: una desde el principio, con caídas y un reinicio; otra con un número cambiado; y una nueva, `chrome-cadenas.json`, con cuatro jugadores que usan las 11 piezas. `dos-jugadores.json` es de la fase 0 y conserva el clavo sin tamaño.

**Error encontrado al grabar.** Una partida guardada a mitad de una pelea se separaba en el primer paso, porque el validador devolvía los campos en otro orden. Ya está corregido, con una prueba. Las partidas que hayas guardado antes desde el panel, si no empezaban de cero, pueden no repetirse.

**Cadenas al azar:** 3000, de hasta 10 piezas, contra Rats, cajas, barriles y una plataforma. Todas terminan y ninguna saca más de 64.

**Rendimiento** con 4 jugadores simulados y grupos de 30 Rats, en Chrome sin ventana y en la máquina del autor: 60 cuadros por segundo siempre, sin ningún cuadro largo. De los 16,7 ms de cada cuadro, el código usa unos 2 con Nail y entre 3 y 5 con builds fuertes. Lo peor que encontré, 16 sierras que rebotan y persiguen por jugador contra Rats que no mueren, usa 7,5, con picos de 14. El tope de 256 balas queda: se llena la mitad del tiempo solo con 16 sierras que rebotan por jugador. Hay que medirlo de nuevo en la fase 3, porque la SMG dispara mucho más seguido.

### Decidido por el autor (28 dic 2026)

- Dos disparadores seguidos se enganchan al mismo proyectil y comparten lo que sigue.
- On Kill actúa con cada baja, también si la Rat muere después por el ácido.
- Sin proyectiles sale un clavo débil, de 5 de daño, que sí recibe los modificadores y disparadores.
- Double abre un abanico de unos 8°.
- Lo que sale al pegar sigue la dirección del tiro, abierto unos 45° a un lado al azar, y no le pega enseguida al mismo enemigo. Blast estalla ahí mismo y sí lo daña.
- Bounce da 3 rebotes, también contra coberturas, a las que daña en cada golpe.
- Los barriles rojos empujan a todos los jugadores sin dañarlos, y dañan a enemigos y coberturas.
- Blast no empuja a quien dispara.
- Números de partida: Saw 430 px/s y 10 de daño, una vez por enemigo en cada rebote. Acid 520 px/s, 5 de daño y 5 por segundo durante 3 s, sin acumularse. Lava 430 px/s y 20. Blast 15 en 40 px. Giant × 1,5 de daño, × 1,75 de tamaño y un empujón chico. Magnet busca a 160 px. Barril rojo 40 en 64 px, y enciende a otros con 0,1 s de demora.
- El borde de una plataforma frena los tiros hechos desde el piso, haya o no un enemigo arriba, y ahí rebotan los de Bounce. Los hechos en cualquier momento de un salto pasan por encima: así se le pega a quien está arriba. Las coberturas siguen frenando los tiros de un salto desde el piso.
- Provisorio: todos empiezan con Nail en la Pistol y los slots fijos vacíos.
- Las sombras y las plataformas se generan con `plataformas.py`, y `clavo.png` se borró.

## Tareas de la fase 1 (cerrada)

**Meta:** correr, saltar y dispararles a Rats en una sala dibujada en Tiled, que se recarga al guardar.

- [x] 1. **Salto en la sala actual.** Sombra, estirado y cuadros de correr.
- [x] 2. **Sala de Tiled.** Proyecto, un mapa de 1024 × 600, conversor y formato propio de sala.
- [x] 3. **Recarga al guardar** el mapa. Uno roto avisa y sigue el anterior.
- [x] 4. **Cámara y paredes.** Sigue el centro del grupo sin salirse de la sala, y el mouse apunta bien.
- [x] 5. **Dos plataformas.** Se sube saltando, se baja caminando, y lo tapado se ve como silueta.
- [x] 6. **Pistol y clavos.** El arma gira alrededor del monstruo. Balas reutilizadas, con tope.
- [x] 7. **Coberturas que se rompen.** Desde una plataforma, los tiros les pasan por encima.
- [x] 8. **La Rat.** Aparece en grupo, persigue, se rompe en huesos y muere aplastada.
- [x] 9. **Vida.** Golpe, caída y reinicio.
- [x] 10. **Partidas grabadas y rendimiento.** Dos partidas de Chrome nuevas, y medido con 4 jugadores.

Mantener apretado saltar vuelve a saltar apenas se puede. Así no se pierde un salto por apretar un poco antes.

El autor probó el salto con un mando real y lo aprobó.

La cámara encuadra el medio entre los más alejados. Si dos se separan más que la pantalla, salen de cuadro: el arrastre del rezagado es de la fase 5.

Chocan las paredes, las coberturas y, del decorado, las jaulas, los escombros y la lápida. El autor lo probó y lo aprobó.

Las plataformas siguen una referencia del autor: contorno negro, filo claro, frente oscuro y sombra corrida a la derecha y abajo.

El contorno negro de paredes, coberturas y decorado lo pone el juego solo, a pedido del autor. Los PNG no lo llevan.

La altura de la plataforma es la de una fila del mapa, 24 px: el frente se dibuja en esa fila. A cada caja y barril se queda a la altura que tiene en el dibujo, de 13 a 18 px.

El tiro va derecho a donde se apunta en la pantalla. Desde el piso lo frenan paredes, coberturas, el decorado que choca y, desde la fase 2, el borde de las plataformas. Desde arriba de una plataforma, una caja o un barril solo lo frenan las paredes, también si saltó desde ahí.

El mouse apunta desde el arma, a 12 px de los pies, así el clavo pasa por el puntero. Hay un tope de 256 balas: si se llena, desaparece la más vieja.

De espaldas, el cuerpo tapa el arma. El arma lleva el mismo borde que los personajes, y lo pone el juego. Las dos cosas las pidió el autor.

Todas las coberturas aguantan 40, o sea 4 clavos, y no vuelven a aparecer. Guardar el mapa en Tiled las repone. El tiro también les pega en los 12 px de abajo, donde se lo ve pasar. Los pedazos, las chispas y el sonido son de la fase 3.

Las Rats vienen de a 6, a 1,5 s de que no queda ninguna, y salen del punto `Enemigos` más lejano a los jugadores. Esos puntos se ponen en Tiled, en la capa `apariciones`. Buscan el camino más corto: rodean paredes y cajas, y suben solo si hace falta.

Un clavo le pega a una Rat donde se la ve en la pantalla, a cualquier altura. Aplastar alcanza a todas las que quedan debajo de los pies, y vale en cualquier caída. Las que están abajo, contra el borde de una plataforma, se salvan.

En el panel, `Rats` las apaga y las vuelve a prender.

Una Rat saca 10 al tocar a un jugador que está a su altura. El golpe lo corre 24 px sin sacarle el control, y aleja 40 px a todas las que tiene a menos de 32: así no queda encerrado. Quieto y rodeado, cae en unos 4,6 s.

El caído queda acostado y las Rats lo dejan. La cámara sigue a los que pelean. Si caen todos, a los 1,5 s la sala vuelve a empezar: jugadores enteros, coberturas repuestas y sin Rats. Con más de un jugador, el caído no vuelve hasta que caigan los demás: la vuelta sola a los 5 s que pide el GDD es de más adelante.

La vida de cada uno se ve arriba en el panel. En pantalla llega con el HUD, en la fase 3.

Las dos partidas de Chrome se grabaron de nuevo con las reglas de esta fase, y Node las repite idénticas. Una tiene tiros, golpes, coberturas rotas, dos caídas y un reinicio. La otra empieza a mitad de la partida, con un número cambiado desde el panel.

Rendimiento con 4 jugadores disparando, en Chrome sin ventana y con la placa integrada de la máquina del autor: 60 cuadros por segundo. De los 16,7 ms que hay por cuadro, el código usa unos 2 con 6 Rats, y unos 2,6 con 30. Falta medirlo con cuatro mandos reales y a pantalla completa.

Phaser compilaba shaders en plena pelea, y cada uno trababa un cuadro unos 20 ms. Ahora usa uno solo: el peor cuadro medido bajó de 32 ms a 5.

### Decidido por el autor (27 dic 2026)

- Números de partida, ajustables en `content/`: salto de 0,45 s y 36 px; plataforma de 24 px; jugador con 100 de vida y 0,5 s sin recibir daño tras un golpe; Rat con 20 de vida, 120 px/s y 10 de daño; clavo de 10 de daño a 600 px/s; cobertura con 40 de vida.
- La altura se pinta en Tiled en una capa de celdas elevadas.
- Las Rats suben a las plataformas con un brinco y medio segundo de aviso.
- Se sube saltando a las cajas sueltas y los barriles, que cuentan como plataforma. Las pilas altas, el ataúd y las paredes no se cruzan. Solo los tiros hechos desde una plataforma les pasan por encima, no los de pleno salto.
- Provisorio: munición infinita hasta la fase 3. El caído espera, la sala se reinicia si caen todos y las Rats vuelven en grupo. El panel las puede apagar.
- Los barriles rojos llegan en la fase 2, con las explosiones.
- Un script chico suma tres PNG a `sprites/generados/`: sombra, clavo y frente de la plataforma.
- Bajar caminando no tiene los 0,3 s lentos, y aplastar una Rat vale en cualquier caída.
- En el mando se salta con A.
- En el aire se puede corregir la dirección. Mantener apretado sigue disparando.
- Los jugadores no se chocan entre sí. Las Rats se separan para no encimarse.

## Tareas de la fase 0 (cerrada)

**Meta:** una partida grabada en el navegador se repite idéntica en Node, sin abrir el juego.

- [x] 1. **Contenido validado.** Esquemas, velocidad del jugador y medidas de la sala de prueba. Un dato inválido frena el build y nombra archivo y campo.
- [x] 2. **Simulación mínima.** Estado, acciones, eventos y azar con semilla. La lista de jugadores arranca vacía y “sumarse” es una acción.
- [x] 3. **Partidas grabadas.** Semilla, contenido usado, acciones por paso y controles del estado. Si algo cambia, dice en qué paso.
- [x] 4. **Sprites con recarga** al guardar un PNG o su JSON. Si existe `sprites/editados/<ruta>`, gana sobre `sprites/generados/<ruta>`. Avisa si el retoque cambió de tamaño.
- [x] 5. **La sala en pantalla.** Bucle de 60 pasos con interpolación, piso, Jitters y Tantrum.
- [x] 6. **Controles.** Teclado con mouse y mandos mezclados. Cada dispositivo se suma al apretar un botón.
- [x] 7. **Textos.** Español, inglés, plurales, números, detección del idioma e idioma de prueba. Se comprueban solo con pruebas.
- [x] 8. **Panel de depuración.** Pausar, avanzar un paso, ver colisiones, cambiar un número y guardar la partida.

### Decidido por el autor (27 dic 2026)

- Contenido en JSON validado con Zod.
- Colisiones propias y simples. En la fase 0, solo el cuerpo del jugador y los límites de la sala.
- Jitters y Tantrum en un cuadro quieto.
- Cambiar un número durante una grabación empieza una grabación nueva.
- Panel de depuración en HTML, solo en desarrollo.
- El stick a medias camina más lento, con 165 como máximo.
- El personaje mira a donde apunta y, si no apunta, a donde camina.
- Cuerpo del jugador: círculo de 8 px de radio en los pies, ajustable desde los datos.
- Cualquier botón sirve para sumarse.
- En español, el juego tutea al jugador (“aprieta”, “tienes”). Nada de voseo en `content/textos/es.json`.

## Arte que falta

- Fase 3 en adelante: letras (con acentos, ñ y signos de apertura), íconos de piezas y HUD.
- Ya están los PNG de balas, charcos, salpicaduras, explosión, terreno de lava y barriles rojos. El juego usa el clavo; los demás entran con su mecánica.
- Management, Crank y The Press como jefe.

**Axe y Cinder (30 dic 2026).** El autor sumó su arte, y las reglas ya están en el GDD y en el PLAN. Su comportamiento no está programado: Axe es de la fase 7 y Cinder de la 9. Todo lo que hace falta está en `docs/enemigos-axe-y-cinder.md`. `art/generar.py` ya tiene sus cuatro pasos, que no se corrieron.

Sus PNG y JSON pasan `checkSprites`, y el juego ya puede leer el aro y el charco. Las hojas de los dos personajes, todavía no. El esquema de `sprite-library.ts` pide un solo `cuadrosPorSegundo` y ellas traen uno por animación, y además pide `quieto`, que en Cinder se llama `flotar`. Se amplía cuando le toque a cada uno. No hay galería de sprites donde sumarlas.

## Controles

| Control | Después de | Decisión  |
| ------- | ---------- | --------- |
| A       | Fase 3     | Aprobado  |
| B       | Fase 6     | Pendiente |
| C       | Fase 8     | Pendiente |
