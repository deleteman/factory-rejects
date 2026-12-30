# Factory Rejects — GDD

25 dic 2026 · @Fernando

Roguelike shooter looter 2D, en vista 3/4 desde arriba, para 1 a 4 jugadores en la misma pantalla. Son monstruos fallados que la fábrica tira a una mazmorra para que los modelos nuevos practiquen con ellos. Llevás hasta 3 armas, una por chasis. No se recargan: cuando una se gasta la tirás, explota y te comés una de sus piezas, que cambia a todas las demás.

## Qué lo hace distinto

**Tiren el arma, cómanse una pieza y sobrevivan.** El juego se presenta por esa mecánica, no por el tema.

Las partes sueltas ya existen; no encontramos ningún juego que las junte así:

| Parte | Quién la tiene | Qué cambia acá |
| --- | --- | --- |
| Tirar el arma y que explote | Borderlands, con las armas Tediore | Al tirarla te comés una pieza, y esa pieza cambia todas las demás |
| Cadena de piezas | Noita y Magicraft | Se arma robando en plena pelea, sin pantalla de edición |
| Comedia de empresa | Going Under y Monday Syndrome | Sos el monstruo descartado, y el chiste es el control de calidad, no la oficina |
| Hasta 4 en el mismo sillón | Muchos | Se pelea por el loot y se roba la corona |

## Pilar: velocidad de juego y de decisión

Todo se juega rápido y se decide rápido. Una mecánica que obliga a frenar se rediseña o queda afuera.

Reglas para filtrar cualquier idea:

1. **Nada pausa la acción.** Durante una etapa no hay inventario, tienda ni menú. El único descanso es entre etapas: sin reloj, y para todos a la vez.
2. **Una decisión por vez, con pocas opciones.** Nunca más de 3 para elegir, y siempre con un solo botón.
3. **Se entiende en menos de un segundo.** Ícono, color y forma. Si una pieza necesita un texto para usarse, está mal diseñada.
4. **No decidir también funciona.** Si no elegís nada, el juego sigue sin castigarte.
5. **Ir rápido paga.** El juego premia encadenar bajas y tiradas, no esperar.
6. **Morir no cuesta tiempo.** De la muerte a la próxima run pasan menos de 2 segundos.

## Vista: 3/4 desde arriba

El piso se ve desde arriba y los personajes se ven de frente, de costado o de espaldas. Es la vista que mejor sostiene la velocidad con 4 jugadores en pantalla.

| Vista | A favor | En contra |
| --- | --- | --- |
| **3/4 (elegida)** | Moverse y apuntar en 360°, siluetas claras de armas y enemigos, tiradas con arco visible | Más sprites por personaje |
| Cenital pura | La más barata de dibujar | Los personajes son cabezas y hombros, y las armas casi no se distinguen |
| Side scroller, como Noita | Gravedad, saltos y destrucción | Las plataformas frenan, y 4 jugadores a distintas alturas no entran en una cámara |

El arma es un sprite aparte que gira alrededor del personaje, así cada chasis se dibuja una sola vez.

## Loop y controles

Cada arma aguanta entre 16 y 20 segundos de fuego continuo. Con las 3 cargadas tenés cerca de un minuto, y rotando entre ellas duran bastante más.

1. **Agarrar.** Si no tenés ese chasis, alcanza con pasar por encima. Si ya lo tenés, un botón lo reemplaza. El arma vuela hasta tus manos y un cartel dice cuál es, para que todos vean quién la agarró.
2. **Disparar y rotar.** Cambiás entre tus 3 armas al instante, sin animación de espera.
3. **Elegir.** Si una pieza del arma te tienta, la marcás. Por defecto no hay ninguna marcada.
4. **Tirar.** El arma explota donde cae. Si marcaste una pieza, vuelve volando desde la explosión en medio segundo, tu monstruo la muerde con un “¡Ñam!” y queda en tus slots fijos. Si no marcaste nada, tu build queda igual. Seguís con la próxima arma cargada.

Si seguís apretando disparar con el cargador vacío, el arma se tira sola y pasás a la siguiente. Si te quedás sin ninguna arma, te cae una pistola básica al lado, con Nail y 15 tiros.

| Acción | Gamepad | Teclado y mouse |
| --- | --- | --- |
| Moverse / apuntar | Stick izquierdo / derecho | WASD / mouse |
| Disparar | RT | Clic izquierdo |
| Tirar el arma | LT | Clic derecho |
| Saltar | A | Espacio |
| Cambiar de arma | RB | Rueda, o 1 / 2 / 3 |
| Marcar una pieza | Clic del stick derecho | Q |
| Reemplazar el arma | X | E |
| Irse | Mantener View / Select 1 segundo | Mantener Retroceso 1 segundo |

Todo lo que se usa en plena pelea se aprieta sin sacar el pulgar de la mira, salvo el salto.

- **Cualquier botón sirve para sumarse**, en un mando o en el teclado con mouse.
- **El stick a medias camina más lento.** A fondo se llega a la velocidad máxima.
- **El personaje mira hacia donde apunta.** Si no apunta, mira hacia donde camina.

### Streak

La Streak convierte velocidad en loot. Cada jugador tiene la suya: sube con sus bajas y se corta si pasa un rato sin sumar ninguna.

Se ve al lado del panel de cada uno: el número de bajas, el arma que sueltan sus enemigos y una barra con el tiempo que le queda. De cada enemigo muerto salta una calavera del color de quien la ganó, que queda girando un instante y vuela en curva, con una estela, hasta ese número. Si varias salen a la vez, se juntan en una sola. En x2 y x3 son la mitad de grandes y con la estela más corta, para no tapar la pelea.

| Nivel | Bajas seguidas | Tiempo para la próxima baja | Qué sueltan sus enemigos |
| --- | --- | --- | --- |
| x1 | 1 a 5 | 2,5 segundos | Sobre todo armas de 1 pieza |
| x2 | 6 a 13 | 2 segundos | Más armas de 2 piezas |
| x3 | 14 o más | 1,5 segundos | Más armas de 3 piezas y piezas raras |

- **Bajas compartidas:** si le pegaste a un enemigo en los últimos 2 segundos y lo remata otro, suma para los dos. Sale una calavera para cada uno, y lo que suelta depende de la Streak más alta entre ellos.
- **Qué cuenta como tuyo:** tus tiros, la explosión de un arma que tiraste y los charcos que dejaste.
- **Al subir de nivel** aparece un cartel sobre el monstruo, con el color del nivel.
- **Al cortarse** baja un nivel: de x3 a x2 con 6 bajas, y de x2 o x1 a cero. Si el jugador cae, vuelve a cero.
- **Antes de cortarse** la barra titila en rojo, para dar tiempo a salvarla.
- **El tiempo se frena** cuando no queda ningún enemigo en la sala. Pegarle a un Brick o a un jefe lo vuelve a llenar, porque tardan más en caer.
- **El loot sigue siendo de todos:** la Streak mejora lo que cae, pero lo agarra el primero que llega.
- **Arriba al centro queda libre** para la vida del jefe, que solo aparece durante esa pelea.

## Espacio, salto y coberturas

Las salas son más grandes que la pantalla y tienen dos alturas. El escenario sirve para esquivar y atacar mejor, nunca para quedarse quieto.

### Tamaño y velocidad

- La pantalla muestra 640 × 360 píxeles de juego. Las salas miden cerca de 1000 × 600 y la cámara sigue al grupo.
- Con más jugadores hay más enemigos y salas más grandes.
- Hay tres formas de sala: arena, de unos 1000 × 600; pasillo, de unos 1600 × 400; y anillo, con un peligro grande en el centro.

| Qué | Velocidad, en píxeles por segundo |
| --- | --- |
| Jugador corriendo | 165 |
| Jugador en el aire | 190 |
| Jugador al aterrizar, durante 0,3 segundos | 110 |
| Balas propias | 430 a 640, según la pieza |
| Balas enemigas | 215 |

Las balas enemigas son más lentas a propósito: apenas más rápidas que correr, para que se puedan ver y esquivar.

### Salto

El salto reemplaza al dash, así que no suma botones. Es corto, rápido y va hacia donde te movés. Se puede disparar y tirar armas en el aire. Al aterrizar hay 0,3 segundos más lentos y sin poder saltar: saltar sirve para esquivar y subir, no para ir más rápido.

- **Esquiva:** las balas al ras del piso, los charcos y las Rats pasan por debajo.
- **Sube:** es la forma de llegar a una plataforma. Para bajar alcanza con caminar, y así no hay 0,3 segundos lentos.
- **Pega:** caer sobre una Rat la aplasta, venga de un salto o de bajar caminando.

### Dos alturas

- Hay solo dos niveles: piso y plataforma. Más niveles no se leen bien en 3/4.
- Desde arriba, tus tiros pasan por encima de las coberturas. A cambio quedás más expuesto.
- El borde de una plataforma frena los tiros hechos desde el piso. Los hechos en un salto pasan por encima.
- La puntería ajusta la altura sola: apuntás en 2D y el tiro sube o baja hasta el blanco.
- La sombra marca siempre dónde vas a caer. Lo que queda tapado detrás de una plataforma se ve como silueta.

### Coberturas

- Cajas, barriles y contenedores frenan las balas de los dos bandos.
- Todas se rompen con pocos tiros, y los barriles rojos explotan. Cubrirse da un respiro de 1 o 2 segundos.
- A las cajas sueltas y los barriles se sube saltando, y cuentan como plataforma. Si se rompen, el que está arriba cae.
- El Brick avanza sobre las coberturas y las destruye, para sacarte de ahí.
- **Cobertura móvil, solo en The Conveyor.** Las cintas llevan ataúdes, cajas y barriles que frenan balas y se rompen como cualquier otra. La cobertura pasa y se va, así que hay que moverse con ella o soltarla. Por el borde de la sala siguen entrando nuevas.

## Armas: chasis descartable, piezas propias

Cada disparo ejecuta una cadena de piezas en orden, al estilo de las varitas de Noita: primero tus 3 slots fijos, después las piezas del arma. Por eso la misma arma se comporta distinto según quién la agarre.

Ejemplo: con **Double** y **Bounce** en los slots fijos, un arma con **Nail → On Hit → Blast** dispara dos clavos que rebotan y explotan al pegar.

### Tres armas, una por chasis

- Hay un lugar para la Pistol, uno para la SMG y uno para el Cannon. Nunca llevás dos del mismo chasis.
- **Las 3 comparten los mismos slots fijos.** Cambiar una pieza fija cambia las 3 armas a la vez.
- Reemplazar un arma tira la vieja hacia donde apuntás, con las reglas de cualquier tirada.
- Cada arma recuerda su munición y su pieza marcada aunque no la estés usando. También lleva su propia espera entre tiros.
- La que agarrás pasa a la mano solo si no tenías ninguna o si reemplaza a la que estabas usando.

### Slots fijos

- Son 3 y te acompañan toda la run. Son tu build.
- La pieza que conservás entra en el slot marcado como próximo. La marca avanza sola: 1, 2, 3 y vuelve a 1, salteando los protegidos. Si hay un slot vacío, entra primero ahí.
- El orden de la cadena sale del orden en que vas robando piezas, así que en combate no hace falta una pantalla para editarla. Entre etapas se puede reordenar.

**Slots protegidos.** En la pantalla de ajuste entre etapas marcás 1 o 2 slots como protegidos. Una pieza protegida no se pisa, y eso no cambia hasta el próximo ajuste. Siempre queda al menos un slot abierto, así robar piezas sigue siendo una decisión hasta el final de la run. En la primera etapa solo está protegida la pieza inicial de tu monstruo, y los otros slots arrancan vacíos.

### Slots del arma

- Cada arma trae de 1 a 3 piezas, y al menos una es un proyectil.
- En el piso hay hasta 8 armas. Si cae otra, desaparece la más vieja.
- Al agarrarla **no hay ninguna marcada**. Tirarla así no toca tu build.
- Un botón recorre las opciones: ninguna, primera, segunda, tercera y vuelta a ninguna. Hay **una sola marcada a la vez**.
- La pieza marcada se conserva al tirar. Las demás se pierden con la explosión.

### Tirar

- El arma vuela 144 px en 0,35 segundos, por encima de las coberturas. Si antes toca a un enemigo o una pared, explota ahí.
- La explosión suelta de golpe el 60% del daño que le quedaba al arma. Vale igual para los 3 chasis.
- Ese daño se reparte en hasta 8 ejecuciones de la cadena: llena son 8, a la mitad son 4. Salen repartidas en círculo, y cada una tiene su propio tope de 64.
- Un arma vacía ejecuta la cadena una vez, para que tirar nunca se sienta inútil.
- La decisión es una sola: exprimir el cargador o gastarlo todo ahora.

### Chasis

| Chasis | Tiros | Tiros por segundo | Daño por tiro | Piezas | Para qué |
| --- | --- | --- | --- | --- | --- |
| Pistol | 60 | 3 | × 1 | 1 a 3 | Básica, confiable |
| SMG | 200 | 10 | × 0,35 | 1 a 3 | Repetir efectos chicos muchas veces |
| Cannon | 16 | 1 | × 4 | 1 a 3 | Cadenas largas y golpes enormes |

El daño por tiro empareja a los tres: con la misma cadena pegan parecido por segundo, y cambia cómo se sienten.

La cantidad de piezas no depende del chasis: una Pistol puede traer 3 y un Cannon puede traer 1. Los tres chasis caen parejo, y la Streak solo decide cuántas piezas traen. Así, jugar bien nunca llena el piso de un arma que ya tenés.

Algunos chasis traen un defecto, visible en su silueta: dispara también para atrás, te empuja con cada tiro o ejecuta la cadena en orden aleatorio.

### Golpe crítico

Cada golpe a un enemigo puede ser crítico y pegar el doble. La chance depende del chasis: SMG 5%, Pistol 10%, Cannon 15%. Vale para todo lo que sale de la cadena, también Blast y las armas tiradas. No vale para lo que el ácido saca por segundo, los charcos, los barriles ni lo que frena un escudo.

### Piezas iniciales

Tres reglas definen cómo se combinan:

- **Modificadores y multiplicadores** se guardan hasta el próximo proyectil de la cadena y se aplican a ese. Si no queda ninguno después, se aplican al anterior. Si antes de ese proyectil hay un disparador, se aplican al anterior, si lo hay. **Bounce y Magnet** solo se aplican a proyectiles que vuelan, así que saltean a Blast. Buscan primero uno que vuele de su lado del disparador. Si no hay, cruzan: van al anterior que vuele y, si no hay, al siguiente. Solo se pierden si en toda la cadena no vuela nada.
- **Los disparadores se enganchan a un proyectil:** al anterior o, si no hay ninguno antes, al siguiente. Así funcionan también desde un slot fijo.
- **Si después del disparador no queda ningún proyectil**, repite una vez el que tiene enganchado, solo con los modificadores que vengan después del disparador.

| Pieza | Tipo | Efecto |
| --- | --- | --- |
| Nail | Proyectil | Rápido y recto |
| Saw | Proyectil | Lenta, atraviesa enemigos. Le pega una vez a cada uno, y otra después de cada rebote |
| Acid | Proyectil | Corroe: el enemigo sigue perdiendo vida unos segundos. Si muere, deja un charco |
| Lava | Proyectil | Lenta y pesada, pega fuerte. Si mata, deja un charco |
| Blast | Proyectil | Estalla en el lugar |
| Bounce | Modificador | Lo siguiente rebota en paredes, coberturas y bordes de plataforma |
| Magnet | Modificador | Lo siguiente persigue enemigos |
| Giant | Modificador | Lo siguiente es más grande y pega más |
| Double | Multiplicador | Lo siguiente sale dos veces |
| On Hit | Disparador | La primera vez que el proyectil le pega a un enemigo, ejecuta lo que sigue |
| On Kill | Disparador | Si el proyectil mata, ejecuta lo que sigue |

Si la cadena completa no tiene ningún proyectil, dispara un clavo débil, como si estuviera al principio. Cada disparo tiene un tope de 64 ejecuciones, para que los combos rotos no congelen el juego.

### Charcos

Cuando un enemigo muere por ácido o por lava, deja un charco en el lugar. Daña a todos, enemigos y jugadores, y hay que saltarlo o rodearlo.

| Charco | Qué hace | Cuánto dura |
| --- | --- | --- |
| Acid | Daña poco y frena a quien lo pisa | 4 segundos |
| Lava | Daña mucho y hace explotar los barriles que toca | 2,5 segundos |

- **El tamaño depende del enemigo:** chico con una Rat, mediano con un Gunner, un Axe o un Cinder, y grande con un Brick. Hasta el más grande se cruza de un salto.
- **Solo lo deja la muerte**, no cada disparo, para que el piso no se llene. Cinder deja siempre uno de Lava, muera como muera.
- **Hay un tope de 8 a la vez.** Si aparece otro, se apaga el más viejo.
- **Se lee de reojo:** borde brillante, burbujas y un parpadeo antes de apagarse. Las balas enemigas siempre se ven por encima.
- **Los enemigos no los esquivan.** Matar a uno en una puerta o en un pasillo es una trampa para los que vienen atrás.
- **A los jugadores les sacan poca vida**, pero alcanza para complicar un rescate del loot. Junto con las trampas, es lo único propio que lastima a los compañeros.
- **Acid+ y Lava+** agrandan el charco y lo hacen durar 1 segundo más.

### Piezas del piso y piezas del taller

Hay piezas que solo salen de las armas que caen y otras que solo se compran entre etapas. Ninguna aparece en los dos lados.

- **Del piso: con qué disparás.** Son las 11 piezas iniciales y las raras. Salen gratis, peleando y arriesgando tu build.
- **Del taller: reglas nuevas.** Se activan con lo que hacés, no con el disparo. Cuestan Fangs y ocupan un slot fijo.

| Solo en el piso, raras | Efecto |
| --- | --- |
| Laser | Rayo instantáneo que atraviesa todo |
| Lightning | Salta entre enemigos cercanos |
| Black Hole | Chupa enemigos hacia un punto |

Las raras solo vienen en armas de 3 piezas, y aparecen más con la Streak en x3.

| Solo en el taller | Efecto | Rareza |
| --- | --- | --- |
| Echo | Cada cuarto disparo sale dos veces | Normal |
| Vampire | Cada 10 bajas recuperás vida | Normal |
| Last Bullet | El último tiro del cargador pega 5 veces más | Normal |
| Sharp Fangs | Cuando el imán te trae Fangs, lastiman a los enemigos que cruzan en el camino | Normal |
| Sweet Tooth | +15 puntos de crítico a todas tus armas | Normal |
| On Landing | Cada salto ejecuta tu cadena donde caés | Especial |
| Fuse | Las armas que tirás explotan dos veces | Especial |
| On Swap | El primer tiro después de cambiar de arma sale triple | Especial |
| Envy | Pegás más mientras otro lleva la corona | Especial |
| Scavenger | Las coberturas que rompés sueltan Fangs | Especial |
| On Hurt | Ejecuta tu cadena alrededor tuyo | Épica |
| Unstoppable | Con tu Streak en x3 disparás más rápido | Épica |
| Comeback | Volvés 2 segundos antes y tu caída pega el doble | Épica |
| Boomerang | Las armas que tirás explotan y vuelven a tu mano con medio cargador | Legendaria |
| Twin | Una copia tuya te sigue y dispara lo mismo que vos | Legendaria |
| Fourth Slot | Sumás un slot fijo más a tu build | Legendaria |
| Chain Reaction | Cada enemigo que matás explota y daña a los de al lado | Legendaria |

Las mejoras con + también se consiguen solo en el taller, y sirven para piezas de los dos lados.

## HUD del arma, siempre visible

El panel muestra tus slots fijos y el arma activa en una sola línea, en el orden en que se ejecutan. Abajo quedan las otras dos armas, en chico. No se abre ni se cierra nunca.

*Diagram: Una tirada cambia la base de todas tus armas (HUD de un jugador: 3 slots fijos, 3 slots del arma y munición)*

Antes de tirar\
Slots fijos · Double · Bounce · Magnet · próximo\
Arma: Cannon · Nail · On Hit · Blast · marcada\
Pistol: Saw · SMG: Acid · Blast\
Cada tiro: dos clavos que rebotan, persiguen y explotan al pegar.\
Tirás el Cannon al 75%: 12 clavos de golpe, y On Hit reemplaza a Magnet · Después de tirar\
Slots fijos · Double · Bounce · On Hit · próximo · nueva\
Arma: Pistol · Saw · marcada\
Cannon: vacío · SMG: Acid · Blast\
Cada tiro: dos sierras que rebotan y sueltan otra sierra al pegar.

### Qué pasa en este ejemplo

Al Cannon le quedan 12 de sus 16 tiros, así que la explosión ejecuta la cadena 6 veces: 12 clavos que rebotan, persiguen y explotan. Perdés **Nail**, **Blast** y **Magnet**, y ganás **On Hit** para todas tus armas.

| Arma | Antes, con Magnet | Después, con On Hit |
| --- | --- | --- |
| Pistol (Saw) | Dos sierras que rebotan y persiguen | Dos sierras que rebotan; cada una suelta otra sierra al pegar |
| SMG (Acid, Blast) | Dos ácidos que rebotan y persiguen; la explosión sale pegada al arma | Dos ácidos que rebotan; la explosión sale donde pega cada uno |
| Cannon (Nail, On Hit, Blast) | Dos clavos que rebotan, persiguen y explotan al pegar | Vacío, hasta que agarres otro |

La próxima pieza que conserves va a reemplazar a **Double**.

### Cómo se lee en plena pelea

- En el juego las piezas son íconos grandes; los nombres del boceto son solo para leerlo acá.
- La pieza elegida se marca con color, tamaño y borde, para que se vea de reojo.
- La pieza que se va a perder parpadea apenas cambiás la selección. Los slots protegidos llevan un candado.
- Si marcaste una pieza, aparece chiquita al lado del personaje, así no hay que sacar la vista de la pelea.
- Las armas del piso muestran arriba los íconos de sus piezas, sin números ni descripciones.

### Que cada uno siga su arma

- **Estela del color del jugador.** El centro de la bala muestra la pieza (clavo, sierra, ácido) y la estela dice de quién es.
- **Munición en los pies.** El anillo de cada monstruo se vacía con los tiros y titila en rojo cuando queda poco.
- **Espera entre tiros, en el mismo anillo.** Una línea más gruesa, del color del jugador, lo recorre hasta que el arma puede volver a disparar. Se nota sobre todo con el Cannon. Con la SMG no aparece, porque sería un parpadeo.
- **Números de daño** en el color de cada jugador, sumados por enemigo. Suben cada vez más rápido y se apagan. El crítico aparece de golpe en su lugar, más grande, y empuja a los otros hacia los costados. Lo que frena un escudo no muestra número.
- **Paneles que se vuelven transparentes** cuando hay un jugador o un enemigo detrás.

### Drops que se ven de lejos

Todo lo que se agarra tiene haz de luz, y lo que no se agarra nunca lo tiene. Vale para cualquier drop que se sume después. La única excepción es la columna que marca dónde vuelve un caído: es del color del jugador, más alta, sin anillos y con la cuenta atrás. Cada drop cae rebotando y levanta su haz. Mientras espera, flota apenas sobre el piso y gira despacio. El color y la cantidad de anillos dicen qué es sin leer nada:

| Haz | Qué es |
| --- | --- |
| Verde, con una cruz | Vida |
| Blanco, 1 anillo | Arma de 1 pieza |
| Blanco, 2 anillos | Arma de 2 piezas |
| Blanco, 3 anillos | Arma de 3 piezas |
| Blanco, 3 anillos que giran | Arma con una pieza rara |
| Dorado | La corona |
| Marfil, bajito y fino | Fangs |

La altura del haz dice cuánto importa: los Fangs apenas asoman, y la corona y las armas se ven desde lejos.

**Borde claro.** Los jugadores llevan un borde casi blanco, con un toque de su color, y las armas en el piso un borde blanco. Los enemigos y el escenario tienen siempre borde oscuro. Así se encuentra al personaje de un vistazo, sobre cualquier piso.

### Partículas

Chispas al pegar, casquillos al disparar, humo y brasas en las explosiones, destello en cada caño y pedazos que quedan en el piso. Las balas enemigas siempre se dibujan por encima de los efectos.

## Multijugador local

De 1 a 4 jugadores cooperan en la misma pantalla, y cualquiera se suma o se va en medio de la run apretando un botón.

- **Cámara compartida.** Encuadra a todos, sin pantalla dividida, y nadie en pie sale de ella. Quien avanza arrastra al que se queda atrás, y si dos tiran para lados opuestos se frenan. El que queda trabado 1 segundo cae del cielo junto al grupo, con la vida que tenía y sin pegar.
- **El loot es de quien llega primero.** Caen más armas cuantos más jugadores hay, pero no se reparten. La pelea por el arma buena es parte del chiste.
- **Volver solo.** Un jugador caído vuelve a los 5 segundos, sin ayuda de nadie. Mientras espera mueve una marca en el piso, y cae del cielo ahí: el golpe daña a los enemigos cercanos. Cada caída en la misma sala suma 2 segundos de espera. Vuelve con la mitad de la vida, sus armas y 1,5 segundos sin recibir daño. La espera no pasa de 11 segundos. La marca va a la velocidad de caminar, no sale de la pantalla y no queda sobre paredes. El golpe saca 40 en 64 px, ignora el escudo, no rompe coberturas y sus bajas suman a la Streak. El tiempo sin daño vale también para los charcos.
- **Irse y volver.** El lugar de quien se va, o de un mando que se desconecta, se guarda hasta que termina la partida. Si vuelve, cae del cielo con la vida, las piezas y las armas que tenía, y si estaba caído sigue con su espera. La Streak se pierde. Quien se suma por primera vez en plena pelea cae junto al grupo con toda la vida, sin pegar. Si se van todos, la sala vuelve a empezar.
- **Sin fuego amigo.** Las explosiones empujan a los compañeros, pero no los dañan. Las excepciones son los charcos de ácido y lava, y las trampas que activa un jugador: lastiman a cualquiera.
- **Un panel por jugador.** Cada uno tiene su HUD en una esquina, con el color de su personaje.
- **Streak de cada uno.** Nadie depende de la de otro, y las bajas entre varios suman para todos los que le pegaron.

La run termina si todos están caídos a la vez, así que el último en pie tiene que aguantar hasta que vuelva alguien. Jugando solo, tenés una segunda oportunidad por etapa.

## Run, enemigos y progresión

Una run completa dura unos 15 minutos: 5 etapas de 3 minutos, cada una con 3 salas cortas y un cierre. El cierre es un jefe en las etapas 3 y 5, y una oleada final en las otras.

- **Salas de 30 a 60 segundos.** Las puertas se abren en el instante en que cae el último enemigo.
- **Elegir camino corriendo.** Cada sala tiene 2 puertas con un ícono de lo que hay detrás: más armas, vida o una sala difícil con mejor loot. Se elige cruzando. En grupo, el primero que cruza decide, y los demás tienen 3 segundos para agarrar lo que quede antes de aparecer a su lado. Los Fangs sueltos vuelan solos al jugador más cercano.
- **Vida.** Se recupera con drops que sueltan los enemigos y se levantan al pasar por encima. Desaparecen a los 6 segundos, así que curarse es avanzar y no esconderse. Cada uno recupera 20. En grupo, cura al que lo agarra. Con la vida llena no se agarra, y queda para otro.
- **Armas suficientes.** Cae por lo menos un arma cada 15 segundos por jugador, porque cada una aguanta unos 20 de fuego continuo.
- **Aprender jugando.** En la primera run, cada sala de la etapa 1 presenta una sola cosa: tirar, marcar una pieza y saltar.

| Enemigo | Qué hace | Qué te obliga a hacer |
| --- | --- | --- |
| Rat | Corre hacia vos en grupo | Moverte y pegar en área |
| Gunner | Dispara de lejos y se reubica | Ir a buscarlo |
| Brick | Lento, con escudo adelante | Tirarle un arma o rodearlo |
| Axe | Corre hacia vos y pega de cerca con el hacha | Correrte apenas la levanta |
| Cinder | Flota lejos y tira su aro, que va y vuelve | Saltar el aro y pegarle antes de que lo recupere |

**Cuándo aparecen.** Rat, Gunner y Brick están desde The Scrapheap. Axe se suma en The Conveyor y Cinder en The Furnace, y los dos siguen hasta el final. En sus primeras salas aparecen solos, para aprender a leerlos.

- **Axe avisa antes de pegar.** Levanta el hacha, aguanta y la baja al frente. El daño llega 0,38 segundos después de empezar.
- **Cinder tiene un solo aro.** Lo levanta durante 0,46 segundos y lo tira en curva. Puede pegar una vez a la ida y otra a la vuelta, y se esquiva saltando.
- **Sin el aro, Cinder es débil.** Se le apaga el pelo y recibe el doble de daño hasta que lo atrapa. Si muere antes, el aro se apaga.
- **El aro prende los barriles rojos** que toca, igual que la Lava.

Axe es un nombre provisorio.

- **Escudo del Brick.** Cubre 120° adelante y anula el daño de tiros y explosiones, pero no el empujón. Lo que sale de un arma tirada lo ignora.
- **Empujón.** Las explosiones corren 24 px a una Rat o a un Gunner, y 10 a un Brick.

Entre runs se desbloquean chasis y piezas nuevas, que se suman a lo que puede caer. Lo único permanente son las cartas y el estómago de cada personaje, explicado en Personajes y builds.

### Vida y daño

Son números de partida, para ajustar jugando.

| Quién | Vida | Daño | Velocidad, en píxeles por segundo |
| --- | --- | --- | --- |
| Jugador | 100 | Según su arma | 165 |
| Rat | 20 | 10 al tocar | 120 |
| Gunner | 30 | 10 por bala | 90 |
| Brick | 160 | 20 al tocar | 55 |
| Cobertura | 40 |  |  |

- **Un clavo hace 10 de daño:** una Rat cae con 2 y una cobertura se rompe con 4.
- **Tras un golpe**, el jugador pasa medio segundo sin recibir daño.

## Personajes y builds

Hay un grupo de personajes ya armados, cada uno con su forma, su falla y su manera de arrancar. El jugador elige uno y lo hace crecer de una partida a otra con las cartas que gana.

### Los seis fallados

| Personaje | Cómo se reconoce | Falla | A favor | En contra | Pieza inicial | Arma inicial |
| --- | --- | --- | --- | --- | --- | --- |
| Jitters | Un solo ojo y tentáculos que se sacuden | Entusiasta | Salta más lejos | Tarda más en recuperarse al caer | Bounce | Pistol |
| Skidmark | Un moco con cuernos que se desliza | Sin freno | Corre más rápido | Sus armas traen menos munición | Acid | SMG |
| Tantrum | Un demonio alto, de brazos largos | Rebelde | Sus tiradas explotan más grande | En la tienda paga 10% más | Blast | Cannon |
| Klepto | Un pajarraco narigón | Mano larga | Atrae Fangs desde más lejos | Tiene menos vida | Magnet | Pistol |
| Dumpster | Una bola peluda enorme, con la lengua afuera | Cabeza dura | Tiene más vida | Corre más lento | Giant | Cannon |
| Migraine | Dos cabezas pegadas | Dos cabezas | Arranca con 2 piezas | Ve 2 cartas en la tienda en vez de 3 | Double y Nail | SMG |

Todos los nombres propios del juego van en inglés en todos los idiomas: personajes, enemigos, armas, piezas, cartas, biomas, jefes y moneda. Las palabras comunes, como slot, charco o estómago, sí se traducen. Falta revisar que ningún nombre de personaje lo use otro juego.

- **La forma dice quién es y el color dice quién lo maneja.** Cualquier personaje puede ser celeste, amarillo, naranja o turquesa.
- Ninguna falla suma daño directo. Todas cambian la forma de jugar.
- Jitters, Skidmark, Tantrum y Klepto están desde el principio. Dumpster y Migraine se desbloquean jugando.

### Evolución con cartas

Cada personaje guarda cartas de una partida a otra y tiene un **estómago** para usarlas. El estómago se mide en **bocados**, y cada carta puesta ocupa los suyos.

1. Al terminar una run, ganada o perdida, el personaje se queda con **una de las cartas que compró** en ella. Por cada fosa cruzada, se queda con una más.
2. Antes de la próxima run, elige cuáles de sus cartas guardadas se come.
3. Cada carta ocupa bocados según su rareza: la normal **1**, la especial **2**, la épica **3** y la legendaria **4**.
4. El estómago empieza en **2 bocados** y llega hasta **8**. Suma 1 cada 5 etapas superadas con ese personaje.

| Estómago | Ejemplo de lo que entra |
| --- | --- |
| 2 bocados | Echo (1) y Vampire (1), o Fuse (2) sola |
| 3 bocados | Fuse (2) y Echo (1) |
| 8 bocados | Boomerang (4), Unstoppable (3) y Echo (1) |

Las dos cosas no se mezclan: los **Fangs** compran cartas durante la run, y los **bocados** limitan cuántas se usan a la vez. Los bocados no se gastan ni se pierden: al sacar una carta vuelven a quedar libres.

**Cómo se muestra.** El estómago dibuja solo los lugares que el personaje ya tiene, uno por bocado. Cada carta puesta ocupa los suyos con su ícono y su color, y los libres quedan vacíos. Cuando el estómago crece se alarga, y no se muestran los lugares que faltan, para que nunca parezca vacío.

Las cartas del estómago **no ocupan slots fijos**: van aparte, activas desde el primer segundo. Se pueden cambiar entre runs las veces que se quiera, sin costo.

Las cartas que no entran quedan guardadas. Dos jugadores que usan a Tantrum terminan con personajes distintos.

### Cartas propias

Cada personaje tiene 3 cartas que solo le salen a él, y son las que lo llevan al extremo:

| Personaje | Especial, 2 bocados | Épica, 3 bocados | Legendaria, 4 bocados |
| --- | --- | --- | --- |
| Jitters | Doble salto | Cae como un rayo | Mientras está en el aire no recibe daño |
| Skidmark | Deja fuego al correr | Atropella Rats | Cuanto más rápido va, más rápido dispara |
| Tantrum | Embiste al tirar un arma | Sus tiradas atraen enemigos | Puede tirar un Brick entero |
| Klepto | Roba un Fang con cada golpe | Copia una pieza de un compañero | Pega más cuantos más Fangs tiene |
| Dumpster | Empuja balas al recibir un golpe | Cubre a los que tiene detrás | Al caer explota y vuelve enseguida |
| Migraine | Cada cabeza apunta a un enemigo | Lleva dos armas del mismo chasis | Las dos cabezas disparan a la vez |

### Que crecer no rompa el juego

- **El estómago da un arranque mejor, no una run resuelta.** Los slots fijos, las armas y la tienda se siguen armando en cada partida.
- **Las fosas siguientes piden estómagos grandes.** La primera se puede ganar sin ninguna carta puesta.
- **Jugar parejos.** Al jugar con alguien nuevo, el grupo puede limitar todos los estómagos al más chico. Así el pique sigue siendo justo.

### Elegir con quién jugar

- Todos eligen a la vez, y se puede repetir personaje.
- Cada personaje guarda sus cartas, su estómago, su historial y sus títulos.
- Se le puede cambiar el nombre y la pintura de detalles.

La pantalla tiene dos pasos, y cada jugador avanza a su ritmo:

1. **Personaje.** Se recorren con izquierda y derecha. Se ven la falla, la pieza y el arma inicial, y el tamaño del estómago.
2. **Cartas.** Abajo están las cartas guardadas de ese personaje, con los bocados que ocupa cada una. Un botón pone o saca la carta marcada, que vuela hasta la boca. La que está puesta queda como un hueco en la colección, para que se vea de dónde salió.

- **Si una carta no entra,** el estómago se marca en rojo y dice cuántos bocados faltan.
- **La última configuración ya viene puesta.** El que no quiere cambiar nada marca listo y sigue.
- **Un personaje nuevo no tiene cartas.** En lugar de la colección se le explica que se guarda una al terminar la partida.

### Cómo se hacen los modelos

Los cuerpos son monstruos 3D gratuitos de Quaternius, recoloreados por script. Los redondos respiran, saltan y se aplastan por código, y Tantrum usa las animaciones de su modelo. Migraine es el mismo cuerpo dos veces, pegado. Skidmark no salta: se desliza y deja un rastro fino, opaco y sin brillo, para que nadie lo confunda con un charco. Ya hay una prueba en pixel art de los seis, en 8 direcciones. Sumar un personaje es elegir un modelo y correr el script.

### Banco de pruebas

Es una sala de práctica para probar builds sin arriesgar nada, y entra también el resto del grupo.

- Se arma cualquier build con las piezas que ya se descubrieron, y se cambia al instante.
- Hay muñecos quietos, enemigos de verdad a pedido y un contador de daño por segundo.
- Al terminar una run se puede guardar esa build con un nombre, para volver a jugarla acá o mostrársela a alguien.
- No da Fangs, desbloqueos ni récords.

### En qué momento se construye

El prototipo usa a Jitters y a Tantrum, sin estómago. Después entran los otros personajes y la evolución, y por último las cartas propias. El banco sale casi gratis, porque es la misma herramienta interna para probar builds, con una interfaz más cuidada.

## Historia: The Pit

The Plant (la planta) fabrica monstruos para mazmorras. Ustedes salieron fallados: no asustan a nadie. Como no se pueden vender, los tiran a una mazmorra de prueba para que los modelos nuevos practiquen con ustedes. El objetivo es uno solo: sobrevivir.

Esa mazmorra es **The Pit** (la fosa) y la maneja **Management**, una voz por altoparlante que mide todo. Cada etapa es una prueba y cada oleada es un modelo nuevo en evaluación. Un fallado que aguanta de más le arruina la planilla.

El tono es comedia negra: el lugar es mortal y Management lo cuenta como si leyera la ficha técnica de un producto.

### Cada bioma es una prueba

Las etapas son las cinco pruebas que pasa un monstruo antes de salir a la venta, en orden. Por eso cada una es un lugar distinto y siempre se sabe cuánto falta.

| Etapa | Bioma | Qué se prueba | Cómo se ve | El escenario juega | Cierre |
| --- | --- | --- | --- | --- | --- |
| 1 | The Scrapheap | Reflejos | Piedra gris, rejas y huesos | Caen jaulas y cajas del techo, con la sombra avisando dónde | Oleada final |
| 2 | The Conveyor | Velocidad | Madera oscura, estantes y cintas | Cintas que mueven a todos: jugadores, enemigos, armas y coberturas | Oleada final |
| 3 | The Shredder | Resistencia | Rejillas en el piso, luz roja | Prensas que aplastan con ritmo fijo, también a los enemigos | Jefe: The Press |
| 4 | The Furnace | Calor | Tierra quemada y lava | Canales de lava que se cruzan saltando | Oleada final |
| 5 | The Hatchery | Producción | Piedra clara, luz verde y huevos | Huevos de los que salen enemigos en vivo: romperlos corta la oleada | Jefe: Management |

Cada peligro daña a los dos bandos, así el escenario es una herramienta más y no solo un obstáculo.

- **Cinta:** lleva a 60 píxeles por segundo.
- **Prensa:** cae cada 3 segundos y avisa 0,8 segundos antes. Saca 30 a los jugadores y los empuja afuera, y 100 a los enemigos. También le pega al que salta.

**Trampas.** Se suman al peligro de algunos biomas:

- **Grúa con carga, en The Scrapheap.** Al pegarle al gancho cae la carga, que aplasta lo que hay abajo y queda como cobertura.
- **Botón, en The Shredder.** Al pegarle, baja una prensa.
- **Sierra gigante, en The Shredder.** Se columpia por una franja marcada en el piso, a ritmo fijo.

Toda trampa avisa antes, se pasa sin esperar y no lastima desde fuera de la pantalla. Hay una principal por sala y una secundaria como mucho. La baja es de quien la activó; si va a ritmo fijo, no es de nadie, salvo que alguien le haya pegado a ese enemigo en los últimos 2 segundos. Las Rats no las esquivan, los Gunners sí, y el Brick las cruza y aguanta.

### Por qué las reglas son así

| Regla del juego | Explicación en el mundo |
| --- | --- |
| Las armas no se recargan y explotan | También son prototipos a prueba. Nadie los terminó |
| Te quedás con una pieza | Los fallados comen cualquier cosa, y lo que comen les cambia el tiro. La pieza vuelve volando y la muerden sin frenar |
| Streak | Management le manda mejores armas al que más mata: quiere saber hasta dónde llega |
| Volver del cielo | Al que cae lo vuelven a tirar por el tubo. La prueba no terminó |
| Resultados entre etapas | Es el informe de la prueba |
| Corona | El MVP es la Muestra Destacada. La corona es de cartón |
| Taller | Crank, otra fallada que sobrevivió y vive escondida en los ductos, vende mejoras. Cuando todos están listos abre la compuerta, y ahí empieza la cuenta de 5 |
| Volver a empezar | Si caen todos, la prueba se repite desde The Scrapheap |

### Por qué los tiraron

Management los nombra por su motivo de descarte. La tabla de juego está en Personajes y builds.

| Personaje | Motivo de descarte, según Management |
| --- | --- |
| Jitters | Exceso de entusiasmo |
| Skidmark | No entiende la palabra “despacio” |
| Tantrum | Discute las órdenes |
| Klepto | Se lleva cosas que no son suyas |
| Dumpster | Se comió al inspector |
| Migraine | No se pone de acuerdo ni consigo mismo |

### Los enemigos

Son los modelos nuevos, la línea Skeleton, que sí pasó el control de calidad. La **Rat** es el modelo económico, que se vende por docena. El **Gunner** es el de larga distancia. El **Brick** es el de lujo, con armadura. Los tres son iguales y prolijos, al revés que los fallados. **Axe** y **Cinder** son la excepción (propuesta). Management hizo un concurso de dibujo infantil para sumar ideas y mandó a fabricar a los ganadores sin cambiarles un trazo. Por eso no se parecen a nadie.

### Final

Al vencer a Management, los fallados pasaron todas las pruebas. La planilla da un resultado incómodo: son el mejor modelo de la fábrica. Abren la compuerta y salen al sol. La cámara se aleja y muestra que The Pit no era la única: hay otra al lado, y otra, hasta el horizonte.

Llegar ahí ya es ganar la run. En ese momento el equipo elige, cruzando una de dos puertas:

- **Irse.** Termina la run con la victoria, los desbloqueos y el resumen final.
- **Entrar en la fosa de al lado.** La run sigue, más difícil, con todo lo que tenés puesto.

### Las otras fosas

Es la misma secuencia de cinco biomas, con otra jefa y una regla nueva. No hace falta crear biomas para que se sienta distinta.

- **Seguís con tu build.** Piezas, mejoras, legendarias, Fangs y corona pasan a la siguiente.
- **Crank atiende entre fosas**, con las chances de la última visita.
- **Cada fosa es más dura:** enemigos con más vida, más cantidad y salas nuevas.
- **Perder ya no quita la victoria.** Si caen en la segunda fosa, la run cuenta como ganada, con la cantidad de fosas cruzadas.
- **No hay límite.** El récord del equipo es cuántas fosas cruzó.

| Fosa | Quién la maneja | Cómo habla | Regla nueva |
| --- | --- | --- | --- |
| 1 | Management | Como una ficha técnica | Ninguna |
| 2 | Human Resources | Dulce y pasivo agresiva | Los enemigos que están juntos se protegen entre sí |
| 3 | Sales | Todo es una oferta imperdible | Los enemigos sueltan más Fangs, pero todo cuesta más |
| 4 | Legal | Lee cláusulas a toda velocidad | Cada etapa prohíbe un chasis distinto |
| 5 en adelante | Vuelven, combinadas | Se interrumpen entre ellas | Dos reglas a la vez |

### Cómo se cuenta sin frenar el juego

- **Intro de 10 segundos**, que se saltea con cualquier botón.
- **Altoparlante.** Management comenta en vivo con frases de menos de 10 palabras. Reacciona a lo que pasa: una caída, una corona robada, una tirada enorme.
- **Carteles del fondo**, con normas absurdas de seguridad y fichas de defectos de los fallados.
- **Crank** dice una sola línea por visita.
- **Nunca hay un diálogo que pause la pelea** ni un texto obligatorio para avanzar.
- Las frases usan claves de texto como todo lo demás, y los chistes se adaptan a cada idioma.

Frases de ejemplo de Management:

- “Recordamos que explotar no cuenta como descanso.”
- “Tantrum: no asusta. Muerde a los clientes.”
- “La corona es propiedad de la empresa.”
- “Duraron más de lo previsto. Vamos a corregir eso.”

## Arte y animación, sin dibujar a mano

Todo el arte sale de modelos 3D convertidos en sprites 2D por un script. Casi todos son gratuitos; Axe y Cinder son modelos propios. Los jugadores son monstruos de colores fuertes y los enemigos son esqueletos, salvo Axe y Cinder: se distinguen por la silueta antes que por el color.

**Todo lo que se ve sale de un PNG.** Los scripts generan imágenes y el juego las lee; el código las mueve, gira, estira y tiñe, pero no dibuja. Así cualquier sprite se puede retocar a mano sin tocar código, y la versión retocada siempre gana sobre la generada.

### Estilo: pixel art retro

- Resolución interna de 640 × 360, ampliada por números enteros y sin suavizado.
- Tres tonos planos por color, sin degradados, y contorno oscuro de 1 píxel.
- Personajes de unos 40 píxeles de alto. El mismo modelo cambia de paleta para cada jugador.
- Luz con tramado (dithering) en pocos niveles, que sube con los disparos y las explosiones.

Una pelea de prueba con los monstruos de Quaternius y los esqueletos de KayKit ya validó el proceso: los sprites salen por script, sin retoque a mano.

### De modelo 3D a sprite

1. Elegir un modelo con licencia CC0, ya animado, o hacer uno propio por script, como Axe y Cinder.
2. Un script de Blender lo filma con la cámara 3/4 fija y la misma luz para todos.
3. Lo renderiza en 5 direcciones. Las otras 3 salen espejando.
4. Lo reduce a tamaño de juego y le aplica la paleta común.
5. Guarda la hoja de sprites como PNG, que es lo que lee el juego.

Con 4 cuadros de reposo, 8 de correr y 8 de muerte, cada personaje son 100 cuadros generados sin intervención. Si cambia la cámara o la paleta, se corre el script de nuevo, y los sprites retocados a mano no se pisan.

### Qué se anima y cómo

| Elemento | Cómo se hace |
| --- | --- |
| Reposo, correr y muerte | Cuadros renderizados del modelo |
| Salto, golpe recibido, retroceso y aparición | Código: estirar, inclinar, sacudir y destello blanco |
| Armas | Un sprite por chasis, que gira alrededor del monstruo. Los que tienen brazos la sostienen con las dos manos; a los demás les flota al lado |
| Defectos y piezas | Partes superpuestas e íconos |
| Balas, explosiones y ácido | Sprites en PNG, generados por script. El código los lanza, los mueve y los tiñe |
| Enemigos destruidos | Se rompen en huesos que quedan en el piso |

### Terreno

Cada bioma se reconoce por sus objetos y su peligro, no solo por el color: pilas de huesos y jaulas en The Scrapheap, cintas con ataúdes y mesas de taller en The Conveyor, prensas con púas en The Shredder, bocas de horno y ríos de lava en The Furnace, nidos y tanques en The Hatchery.

- Pisos y paredes salen de kits 3D modulares por el mismo script, así comparten luz y paleta con los personajes.
- El juego elige solo los bordes y las esquinas de cada pared (autotiling).
- Las salas son plantillas con variaciones de cajas, barriles, columnas y antorchas.
- Los cinco biomas son partes de la misma mazmorra: comparten kit y cambian piezas, paleta y luz. Las cintas, las prensas, la lava y los huevos también son PNG generados por script.

### Reglas para leer rápido

- El fondo es apagado y oscuro. El color fuerte queda para jugadores, enemigos, balas y loot.
- Los jugadores son celeste, amarillo, naranja y turquesa. Ninguno es blanco, porque se perdería entre las Rats y el Brick. El verde queda solo para la vida. Cada enemigo tiene una silueta única.
- Las balas enemigas usan un solo color, que no usa nada más. El aro de Cinder es de fuego, pero lleva el borde de ese color.

### Fuentes de modelos y sprites

| Recurso | Para qué | Licencia |
| --- | --- | --- |
| Monstruos animados, de Quaternius (quaternius.com) | Los seis fallados | CC0 |
| KayKit Character Pack: Skeletons, de Kay Lousberg (GitHub: KayKit-Game-Assets) | Rat, Gunner y Brick | CC0 |
| [Sci-Fi Essentials Kit, de Quaternius](https://opengameart.org/content/sci-fi-essentials-kit) | Armas y cajas | CC0 |
| [Top-down Shooter, de Kenney](https://kenney.nl/assets/top-down-shooter) | Arte provisorio del prototipo | CC0 |
| KayKit Dungeon Remastered, de Kay Lousberg (GitHub: KayKit-Game-Assets) | Pisos, paredes, rejas, antorchas, barriles, cofres y muebles de los cinco biomas | CC0 |
| KayKit Halloween Bits, de Kay Lousberg (GitHub: KayKit-Game-Assets) | Huesos, ataúdes, rejas, lápidas, altares y árboles secos | CC0 |
| Modelos propios, hechos por script a partir de dibujos a lápiz | Axe y Cinder | Propia |

La licencia se confirma en el archivo de cada descarga antes de usarla.

### Fuentes de sonido y música

| Recurso | Para qué |
| --- | --- |
| [Impact Sounds, de Kenney](https://kenney.nl/assets/impact-sounds): 130 sonidos | Golpes, pisadas, caídas del salto |
| [Interface Sounds, de Kenney](https://kenney.nl/assets/interface-sounds): 100 sonidos | Menús, tienda y cuenta de 5 segundos |
| [Sci-fi Sounds, de Kenney](https://kenney.nl/assets/sci-fi-sounds): 70 sonidos | Laser, Lightning y piezas raras |
| [80 CC0 creature SFX](https://opengameart.org/content/80-cc0-creature-sfx) y su [segunda parte](https://opengameart.org/content/80-cc0-creture-sfx-2), de rubberduck | Voces de los fallados, enemigos y el “¡Ñam!” |
| [Colección CC0 de rubberduck](https://opengameart.org/content/cc0-audio-uploader-rubberduck) | Metal y madera, cosas que se rompen, líquidos para los charcos |
| [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library) | Pistol, SMG y Cannon |
| [512 Sound Effects, de SubspaceAudio](https://opengameart.org/content/512-sound-effects-8-bit-style) | Fangs, Streak, corona y avisos con sonido retro |
| [Music Loop Bundle, de Tallbeard Studios](https://tallbeard.itch.io/music-loop-bundle): más de 200 loops | Música de los biomas, la tienda y los menús |
| [5 Chiptunes (Action), de SubspaceAudio](https://opengameart.org/content/5-chiptunes-action) | Jefes y oleadas finales |

Todo figura como CC0, y la licencia se confirma en cada descarga. Cada sonido es un archivo suelto con nombre, así se puede reemplazar sin tocar código.

**Música y Streak.** No apareció música CC0 separada en capas. Se logra con un solo loop: en x1 suena apagado, en x2 se abre y en x3 se le suma una percusión aparte, al mismo ritmo.

## Entre etapas: resultados y ajuste

Hay 4 cortes por run, uno después de cada etapa menos la última. Si el equipo sigue a otra fosa, hay uno más antes de entrar. Son dos pantallas seguidas: los resultados y la tienda. Es el momento para respirar y pensar.

### El recorrido de una carta

1. **Durante la etapa** se juntan Fangs.
2. **En la tienda** se compra con Fangs. La carta funciona en el momento y ocupa un slot fijo. Los bocados no cuentan acá: una legendaria se usa en esa run aunque el estómago sea de 2.
3. **Al terminar la run**, de las cartas compradas el personaje se guarda una.
4. **Antes de la próxima run** se eligen las cartas guardadas que van al estómago. Queda puesta la última configuración, así que alcanza con marcar listo.

La pantalla de personajes usa la misma regla que la tienda: sin reloj, y con una cuenta de 5 segundos cuando todos están listos.

### 1. Resultados, para generar pique

Dura unos 6 segundos y se saltea si todos aprietan un botón. Las barras de los jugadores corren a la vez, una estadística por vez, y el mejor de cada una se lleva una corona:

- Daño hecho
- Daño recibido (gana el que menos recibió)
- Bajas
- Mejor tirada
- Loot agarrado
- Caídas (gana el que menos cayó)

Cada jugador se va con un título, bueno o para la burla: **Tirada del terror**, **Imán de balas**, **Manos largas**. El que junta más coronas es el **MVP** y lleva la corona puesta en la etapa siguiente, a la vista de todos. Mientras la lleva, sus Fangs valen 25% más. No suma daño ni vida.

Jugando solo, la comparación es contra tu mejor run.

### 2. Ajuste, todos a la vez

Cada jugador tiene su cuarto de pantalla y su propio cursor. No hay reloj: cada uno se toma su tiempo y marca listo. Cuando todos están listos arranca una cuenta de 5 segundos, y si alguien se arrepiente y vuelve a tocar algo, la cuenta se cancela.

- **Reordenar** los 3 slots fijos, sin costo.
- **Proteger** 1 o 2 slots, sin costo. Vale para toda la etapa siguiente. Al entrar viene protegido lo mismo que la vez anterior.
- **Comprar** con Fangs: Crank muestra 3 cartas por jugador, con piezas del taller y mejoras +. Cambian en cada partida. Podés comprar todas las que te alcancen, y las piezas entran solas en un slot vacío o sin proteger. Moverlas es opcional.
- **Vista previa en vivo:** tu monstruo dispara con la build tal como está quedando. Se entiende mirando.
- **Siempre hay una carta marcada.** Lo mínimo para seguir son dos botones: comprar y listo. También se puede marcar listo sin comprar, y los Fangs quedan guardados.

**Para los que esperan.** Se ve siempre quién falta. Los que ya están listos pueden mover a su monstruo en su cuarto de pantalla, saltar y disparar contra el muñeco, y Management apura con frases al que se demora.

Una pieza mejorada muestra un signo + en su ícono:

| Pieza | Mejora |
| --- | --- |
| Double+ | Sale tres veces |
| Bounce+ | 2 rebotes más |
| Saw+ | Se parte en dos al pegar |
| Acid+ | Charco más grande |
| Lava+ | Charco más grande |
| Nail+ | Atraviesa a un enemigo |
| Giant+ | Empuja más |
| On Kill+ | Ejecuta lo que sigue dos veces |

### Lo que Crank consiguió hoy

La tienda nunca es la misma: Crank vende lo que pudo robar de los ductos. No hay un catálogo para mirar, así que cada visita se improvisa con lo que hay.

- **Al azar por partida.** Cada jugador recibe sus propias 3 cartas, distintas de las de los demás.
- **Va creciendo.** Cuanto más avanza la run, más raras son las cartas que salen.
- **Una carta tapada.** Desde la segunda visita, una de las 3 está boca abajo y cuesta 75 Fangs. Se da vuelta al comprarla. Es siempre especial o mejor, y hasta puede ser legendaria. La apuesta es que te sirva.
- **Una oferta.** En cada visita, una de las cartas de algún jugador sale a mitad de precio.
- **Lo que no comprás se va.** Esa carta no vuelve en la visita siguiente, salvo que sea legendaria.

#### Rareza de las cartas

Hay cuatro rarezas. Se reconocen por el color y por la cantidad de mordidas en el borde, así no dependen solo del color. Las mordidas son también los bocados que ocupa la carta si el personaje se la guarda.

| Rareza | Mordidas | Color | Qué trae | Precio |
| --- | --- | --- | --- | --- |
| Normal | 1 | Gris | Mejoras + y piezas simples | 60 |
| Especial | 2 | Azul | Piezas que cambian cómo te movés o tirás | 90 |
| Épica | 3 | Violeta | Piezas que definen una build | 130 |
| Legendaria | 4 | Dorado | Rompe una regla del juego | 200 |

La chance de cada carta depende de la visita:

| Visita | Normal | Especial | Épica | Legendaria |
| --- | --- | --- | --- | --- |
| 1 | 70% | 25% | 5% | 0% |
| 2 | 45% | 38% | 15% | 2% |
| 3 | 27% | 40% | 28% | 5% |
| 4 | 15% | 37% | 40% | 8% |

Así, cada jugador ve una legendaria en algo más de 1 de cada 3 runs, y en la mitad de esos casos le aparece antes de la última visita. Con 4 jugadores, a alguno le toca en más de 8 de cada 10 runs.

- **Cuesta más que lo que se junta en una etapa.** Hay que llegar con ahorros, así que guardar Fangs también es una estrategia.
- **Cada legendaria sale una sola vez por run.** Si le toca a uno, no le toca a otro.
- **Se festeja.** Cuando aparece, la pantalla entera destella y todos ven a quién le tocó.
- **Es la única carta que espera.** Si no te alcanza, Crank te la guarda para la visita siguiente, además de tus 3 cartas. Pasa a ser tu meta de la próxima etapa.

El azar tiene reglas para que nadie quede sin opciones:

1. Siempre hay al menos una mejora + para una pieza que ya tenés.
2. Siempre hay al menos una carta que podés pagar.
3. Nunca sale una pieza del taller que ya tenés puesta.
4. La carta marcada por defecto nunca es la tapada.

El orden sale de la semilla de la run, así que dos partidas con la misma semilla tienen la misma tienda.

Entre runs se desbloquean piezas nuevas para el taller, que se suman a lo que Crank puede encontrar.

## Economía: Fangs

Hay una sola moneda, los Fangs (colmillos de monstruo), y no hay XP. Dos sistemas de progreso serían el doble de números para mirar.

- **De dónde salen:** cada enemigo suelta Fangs al romperse.
- **Cómo se agarran:** un imán los lleva al jugador más cercano, desde 160 píxeles a la redonda, un cuarto del ancho de la pantalla. Con Klepto llega a 240. Vuelan en curva, girando y a destiempo. No hay que frenar ni apretar nada, pero sí estar donde está la pelea.
- **De quién son:** cada jugador tiene los suyos, y se ven siempre en su panel.
- **Para qué sirven:** solo para comprar mejoras entre etapas. Lo que no gastás queda para la siguiente.
- **Cuánto duran:** hasta que termina la run. Lo comprado se pierde, salvo la carta que el personaje se guarda al final.

| Enemigo | Fangs |
| --- | --- |
| Rat | 2 |
| Gunner | 4 |
| Brick | 14 |
| Axe | 6 |
| Cinder | 8 |

| Compra | Precio |
| --- | --- |
| Normal, incluidas las mejoras + | 60 |
| Carta tapada | 75 |
| Especial | 90 |
| Épica | 130 |
| Legendaria | 200 |

La meta es que cada jugador junte entre 60 y 100 por etapa. Con los 40 fijos del final, alcanza para una o dos compras. Subir de nivel una pieza la mejora por el resto de la run, esté en un slot fijo o en un arma. Si una pieza del taller se pisa, se pierde: por eso conviene protegerla.

**Freno a la bola de nieve.** Al terminar la etapa todos reciben 40 Fangs fijos. Así el último siempre puede comprar algo pronto y el MVP no se escapa.

### La corona se roba

- Si el que la lleva cae, la corona queda rebotando en el piso con un haz dorado.
- Se la lleva el primero que pasa por encima, y el 25% extra de Fangs se va con ella.
- Si nadie la agarra en 10 segundos, vuelve al que la perdió.
- Al terminar la etapa se elige un MVP nuevo y la corona pasa a él.

## Idiomas

El juego es multi idioma desde el primer día. Sale en español e inglés, y sumar otro idioma es agregar un archivo, sin tocar código.

- **Ningún texto escrito en el código ni dentro de una imagen.** Cada texto tiene una clave, y cada idioma un archivo con sus traducciones.
- **Primero íconos.** En combate casi no hay texto, así que el idioma no afecta la velocidad.
- **Lugar de sobra.** Los carteles soportan textos 40% más largos que en español.
- **Números y plurales por idioma:** 1.180 en español, 1,180 en inglés.
- **Los títulos se adaptan, no se traducen literal.** “Manos largas” sería “Sticky Fingers”.
- **En español, el juego tutea.** Nada de voseo.
- **Tipografía pixel con acentos, ñ y signos de apertura.** Japonés, chino, coreano o ruso necesitan otra tipografía, que se elige por idioma.
- **Detección automática** del idioma del sistema, con selector en el menú. Si el juego no tiene ese idioma, sale en inglés.
- **Idioma de prueba.** Uno falso, con textos alargados y símbolos raros, muestra enseguida qué quedó sin traducir o se corta.

## Sistemas: la base para crecer

El juego se divide en tres capas para que sumar contenido no obligue a tocar código, y para que todo lo que se ve salga de los mismos moldes.

*Diagram: El núcleo decide y las otras dos capas se cambian sin tocarlo (sistemas del juego · 3 capas)*

Contenido: archivos de datos · Piezas · Enemigos · Salas · Economía · Textos\
Núcleo: las reglas, sin dibujar nada · Simulación · Cadena · Niveles · Director · Run\
Presentación: lo que se ve, se oye y se aprieta · Interfaz · Efectos · Cámara · Sonido · Sprites · Controles\
datos validados\
estado y eventos\
acciones de cada jugador

Tres reglas sostienen todo:

1. **El núcleo no sabe que existe una pantalla.** Se puede correr y probar sin abrir el juego.
2. **El contenido son datos.** Los archivos se validan al compilar, y un error se ve ahí y no en medio de una partida.
3. **Los sistemas se avisan por eventos.** Cuando un enemigo muere, el núcleo lo anuncia una vez. Efectos, sonido, estadísticas y Streak reaccionan por su cuenta.

### Interfaz

Ninguna pantalla dibuja sus propios textos, colores o ventanas: todas usan las mismas piezas.

- **Estilos en un solo lugar.** Colores, tamaños de letra, márgenes y tiempos tienen nombre. Cambiar uno lo cambia en todo el juego.
- **Textos por función.** Título, etiqueta, número y ayuda. Cada uno con su tamaño, su sombra y su contraste mínimo.
- **Componentes.** Ventana, carta, botón, slot, barra, contador, panel de jugador y cartel flotante.
- **Animaciones con nombre.** Entrar, salir, marcar, comprar y error. Duran entre 0,1 y 0,25 segundos y nunca bloquean los controles.
- **Acomodo automático.** Los textos largos se ajustan o pasan de línea, y las pantallas se arman para 1, 2, 3 o 4 jugadores.
- **Un cursor por jugador**, siempre con algo marcado.
- **Galería.** Una pantalla interna muestra todos los componentes en todos los idiomas, para ver de un vistazo si algo se rompió.

### Niveles

- **Salas dibujadas en un editor** (Tiled), con capas de piso, altura, coberturas, puertas y puntos de aparición.
- **Bioma aparte de la sala.** La misma sala sirve en cualquier bioma: cambian paleta, luz, objetos y música.
- **Armador de etapas.** Elige salas según dificultad, cantidad de jugadores y lo que ya salió, para no repetir.
- **Director.** Reparte enemigos y armas con un presupuesto por sala, que sube con la etapa y los jugadores.
- **Validador.** Revisa solo que se pueda llegar a todos lados, que entren 4 jugadores y que nadie aparezca encima de un enemigo.

### Los demás sistemas

| Sistema | Qué resuelve |
| --- | --- |
| Simulación | Paso fijo de 60 veces por segundo y una semilla por run. La misma semilla y los mismos controles dan la misma partida, y eso permite repetir un error |
| Cadena de piezas | Ejecuta slots y arma en orden. Cada pieza es un dato con efectos combinables |
| Balas y partículas | Se reutilizan en vez de crearse, para que 4 jugadores disparando no traben el juego |
| Run | Pasa de sala a resultados, ajuste y siguiente etapa. Guarda builds, Fangs, corona y estadísticas |
| Efectos | Recetas con nombre, como impacto chico o explosión grande. Tienen un tope por cuadro y un orden fijo, con las balas enemigas siempre arriba |
| Cámara | Encuadre del grupo, límites, sacudida y arrastre del borde |
| Sonido | Cada evento tiene su sonido, con prioridades para que lo importante se oiga. La música suma capas con la Streak más alta del grupo |
| Sprites | El script de 3D a pixel art, con una lista de modelos y paletas |
| Controles | El juego recibe acciones como saltar o tirar, nunca botones. Permite reasignar, mezclar mandos y mostrar el ícono correcto |
| Idiomas | Claves de texto, plurales, números y tipografía por idioma |
| Guardado | Personajes, builds guardadas, desbloqueos, récords y opciones, con versión para no perderlos al actualizar |
| Accesibilidad | Menos destellos, menos sacudida, texto más grande y formas además de colores |
| Herramientas | Probar una sala suelta, armar cualquier build, cambiar datos sin reiniciar y ver estadísticas |
| Pruebas | Miles de cadenas y runs jugadas por bots, para encontrar combos rotos y armas que nadie usaría |

### Cuánto cuesta sumar algo

La base está bien hecha si sumar contenido cuesta esto:

| Qué se suma | Qué hace falta |
| --- | --- |
| Una pieza | Un archivo de datos, un ícono y sus textos |
| Un enemigo | Un modelo, un archivo de datos y combinar comportamientos que ya existen |
| Una sala | Dibujarla en el editor y pasar el validador |
| Un bioma | Paleta, luz, objetos y música |
| Un idioma | Un archivo de textos |
| Una pantalla | Combinar componentes que ya existen |

Si algo pide tocar el núcleo, se agrega ahí una vez y queda disponible como dato para todo lo demás.

### Qué se arma primero

Armar todo de entrada sería construir una base para un juego que todavía no sabemos si divierte. Va por partes:

| Etapa del proyecto | Sistemas |
| --- | --- |
| Prototipo | Simulación, cadena, eventos, controles por acción, datos en archivos, primera sala en Tiled, claves de texto, estilos de interfaz y los componentes que se usen |
| Si el prototipo divierte | Niveles, director, armador de etapas, efectos completos, sonido, sprites en serie, galería de interfaz y bots |
| Antes de publicar | Guardado con versiones, accesibilidad completa, reasignar controles y más idiomas |

Lo del prototipo es lo que después sale caro agregar. El resto se suma sin rehacer nada.

## Prototipo

El prototipo responde una sola pregunta: ¿es divertido disparar, rotar entre 3 armas, elegir pieza y tirar, una y otra vez, durante 5 minutos?

**Entra:** una sala grande con oleadas, 2 plataformas y coberturas, el salto, los 3 chasis, las 11 piezas iniciales, los charcos, 3 del taller (On Landing, Echo y Vampire), los 3 enemigos, los drops de vida, la Streak, el HUD completo y 2 jugadores locales con regreso a los 5 segundos y corona robable.

**No entra:** los otros cuatro biomas, jefes, puertas, desbloqueos, defectos ni historia.

**También entra:** Fangs, las dos pantallas entre etapas con estadísticas reales, y los textos en español e inglés.

**Arte del prototipo:** se usan los sprites que ya hizo el script: Jitters, Tantrum, los tres esqueletos, las armas y la sala de The Scrapheap. El resto se convierte solo si el prototipo divierte.

### Base técnica

Phaser 4 y TypeScript, con la versión fijada durante todo el prototipo. Corre en el navegador, y para Steam se empaqueta como programa de escritorio. El prototipo arma solo la primera fila de “Qué se arma primero”, en la sección de Sistemas. El segundo jugador entra desde el primer día, porque agregarlo después sale mucho más caro.

### Seguir o matar la idea

Todos los números de este documento son puntos de partida para ajustar jugando. Estos son los que deciden si se sigue:

- [ ] Un arma dura entre 30 y 60 segundos de pelea desde que la agarrás, y los jugadores usan las 3.
- [ ] Los jugadores marcan una pieza en al menos una de cada tres armas. Si no, el piso no tienta y hay que mejorar lo que cae.
- [ ] Alguien que nunca jugó entiende tirar y conservar en menos de un minuto, sin explicación.
- [ ] Nadie frena para leer el HUD.
- [ ] Al terminar, piden otra.

Tres dudas que solo se contestan jugando:

- **Marcar con el stick de la mira.** Apretarlo puede mover la puntería. Si pasa, se cambia de botón.
- **La Streak.** Tiene que cortarse de vez en cuando, también con 4 jugadores y bajas compartidas. Si siempre está en x3, se acortan los tiempos.
- **Calaveras, Fangs y chispas a la vez.** Si tapan las balas enemigas, se achican o se juntan más.

## Contenido para que dure

Cinco biomas alcanzan; lo que hace repetitiva una run son las salas. Con 3 salas por bioma, la segunda run ya se repite. Con 10, hacen falta unas 9 runs para verlas todas.

Nada de esto se construye antes de que el prototipo demuestre que tirar y comer divierte en una sola sala. Después va en este orden, de lo que más rinde a lo que menos:

| Orden | Qué se suma | Cómo funciona | Qué cuesta |
| --- | --- | --- | --- |
| 1 | 10 salas por bioma | Plantillas nuevas con las piezas del kit | Dibujarlas en el editor |
| 2 | El modelo en prueba | En cada run, Management estrena un esqueleto distinto que aparece en todas las etapas | Un comportamiento por modelo, con los mismos sprites |
| 3 | Biomas alternativos | En las etapas 2 y 4 se elige entre dos puertas con biomas distintos. Con 2 biomas más hay 4 recorridos | Paleta, luz, objetos y un peligro nuevo por bioma |
| 4 | Pruebas sorpresa | Salas de 30 segundos con una regla especial y mejor premio | Una regla por prueba |
| 5 | La prueba del día | La misma run para todos, para comparar puntajes | Una semilla compartida y una tabla en línea |

Ideas para empezar:

- **Modelos en prueba:** uno que se parte en dos al morir, uno que atrapa las armas que le tirás y uno que se come tus Fangs y los devuelve si lo matás.
- **Pruebas sorpresa:** todo rebota, o solo dañan las armas tiradas.
- **Sin frenar el juego:** el modelo se presenta con una frase de Management y la prueba sorpresa con un ícono en la puerta. Ninguno abre un menú.

## Decisiones abiertas

- [ ] **¿Duelo entre jugadores?** Podría ser un modo aparte, después del prototipo.
- [ ] **¿Se puede usar el nombre Factory Rejects?** Al 27 de diciembre de 2026 no hay ningún juego con ese nombre en Steam ni entre los primeros resultados de itch.io, ni una marca con ese nombre en el buscador de la Unión Europea. En Estados Unidos hubo un pedido para juguetes y juegos de mesa, abandonado en 2007. Antes de publicar, que lo confirme un especialista en marcas.

**Ideas en pausa.** No entran en el plan. Se pueden retomar cuando el juego funcione:

- **Pasar armas:** tirarle un arma a un compañero para que la ataje en vez de explotar.
- **Carta única en la tienda:** una pieza sola para todos, que se lleva el primero que la compra.
