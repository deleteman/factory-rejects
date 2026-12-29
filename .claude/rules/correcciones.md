# Correcciones del autor

Los errores que el autor ya corrigió, para no repetirlos. **Repasá esta lista antes de hacer nada**: antes de planificar, de tocar un archivo y de dar algo por terminado.

Cómo se anota una corrección, apenas llega y antes de seguir con el trabajo:

- Se anota el **patrón**, no el caso: qué clase de error fue y en qué otras situaciones podría repetirse.
- Si ya hay una entrada del mismo patrón, se mejora esa en vez de sumar otra.
- Si se repite un error ya anotado, se le suma una comprobación concreta: una prueba o una regla del linter, si se puede.
- Si el autor cambia de idea, se corrige o se borra la entrada.
- Un pedido nuevo o un cambio de diseño no es una corrección: eso va en `docs/ESTADO.md`.

Formato de cada entrada:

```
## Qué hacer, en una frase
- **Pasó:** el error y qué dijo el autor, con la fecha.
- **Vale para:** cuándo se aplica.
- **Comprobar:** qué mirar antes de seguir.
```

---

## La cadena se lee en orden, de izquierda a derecha

- **Pasó:** cuatro veces una build hizo algo distinto de lo que se lee, por aplicar la regla del GDD al pie de la letra: `onHit`, `double`, `bounce` duplicaba el tiro de entrada, y con `nail`, `bounce`, `onHit`, `blast` el clavo no rebotaba; y con `lava`, `bounce`, `blast` el rebote iba a Blast, que no vuela, y se perdía (29 dic 2026). Este último ya estaba anotado en ESTADO como algo normal, en vez de avisarlo como problema. Al arreglarlo quedó otro igual: en `lava`, `onHit`, `bounce`, `blast` el rebote se perdía por no cruzar el disparador, y el autor espera que rebote la lava. Una pieza no se pierde si en la cadena hay algo a lo que le sirve.
- **Vale para:** toda pieza nueva y toda regla sobre qué modifica a qué.
- **Comprobar:** armar la pieza antes y después de un proyectil y de un disparador, y leer cada build como la leería quien juega. Lo de antes del disparador es del tiro, y lo de después es de lo que sale. Probar también cada modificador al lado de una pieza a la que no le hace efecto, como Bounce con Blast. Si una pieza se pierde sin hacer nada, o la regla del GDD sorprende, avisarlo antes de dar la tarea por terminada.

## Un sonido no se elige por el nombre del archivo

- **Pasó:** la rotura de coberturas, que son de madera, usaba `wood_breaking_01` y el autor dijo que parecía cerámica. Se había elegido por el nombre, la duración y el volumen (29 dic 2026).
- **Vale para:** todo sonido nuevo o reemplazado, y cualquier recurso que no se pueda oír o ver directamente.
- **Comprobar:** de qué material es lo que suena en el juego, y el espectro del archivo contra el de los otros candidatos. La madera tiene la energía abajo de 1000 Hz; con más de la mitad arriba de 2500 Hz suena a cerámica o a vidrio. Decir siempre que falta que el autor lo escuche.

## Lo que se ve se mira en cada situación en la que aparece

- **Pasó:** el autor no vio el daño de los barriles. El número salía, pero gris, chico y apagándose mientras el fuego todavía estaba en pantalla. Se habían mirado los números solo con tiros, y los del barril se dieron por buenos sin verlos (29 dic 2026). Después, la estela de las balas “no se ve prácticamente”: se la había aprobado en capturas quietas y ampliadas, donde un trazo de 5 px que dura un instante parece claro (29 dic 2026).
- **Vale para:** todo número, cartel, ícono o efecto que sale por más de una causa.
- **Comprobar:** hacer la lista de causas (tiro, explosión, barril, arma tirada, ácido) y mirar cada una en el juego, con lo que tenga encima o atrás en ese momento. Si algo dura menos que el efecto que lo acompaña, no se lee. Lo que se mueve rápido se mira a tamaño real, sin ampliar, y en cuadros seguidos: si hay que buscarlo, no se ve. Si una causa no se miró, decirlo.
