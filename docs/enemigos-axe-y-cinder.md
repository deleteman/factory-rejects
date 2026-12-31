# Axe y Cinder

Dos enemigos nuevos, con arte terminado. `Axe` es un nombre provisorio: usarlo solo como id.

| | Axe | Cinder |
| --- | --- | --- |
| Se construye en | Fase 7, como prueba de que sumar un enemigo es barato | Fase 9, junto con The Furnace |
| Aparece en | The Conveyor, The Shredder, The Furnace y The Hatchery | The Furnace y The Hatchery |
| Reutiliza | Correr hacia el jugador, de Rat | Mantener distancia, de Gunner; charco de Lava |
| Comportamiento nuevo | Avisar y pegar de cerca | Proyectil que va y vuelve; estado sin aro |
| Fangs | 6 | 8 |
| Charco que deja | Mediano, si muere por ácido o lava | Lava mediano, siempre |

## Archivos

| Archivo | Qué es |
| --- | --- |
| `sprites/generados/enemigos/axe.png` y `.json` | 8 direcciones, 26 cuadros de 120 x 120: quieto, correr, atacar, golpe, morir |
| `sprites/generados/enemigos/cinder.png` y `.json` | 8 direcciones, 37 cuadros de 152 x 152: flotar, mover, lanzar, sin_aro, atrapar, golpe, morir |
| `sprites/generados/balas/cinder_ring.png` y `.json` | El aro en vuelo, 8 cuadros. Ya gira solo: no rotarlo por código |
| `sprites/generados/charcos/lava_medium.png` y `.json` | El charco que deja Cinder |
| `art/packs/dibujos/` | Los dibujos originales y los modelos 3D |
| `art/scripts/` | `dibujo_axe.py`, `axe.py`, `dibujo_cinder.py` y `cinder.py` |
| `refs/simulacion/enemigos/` | Videos de muestra. Son una guía visual, no parte del juego |

Los scripts de Cinder usan `dibujo_axe.py`, y todos usan `art/scripts/pix.py`, que ya estaba en el repo. En `art/generar.py` hay que sumar los pasos en este orden, si no están: `dibujo_axe`, `axe`, `dibujo_cinder`, `cinder`.

## Cómo pelea Axe

1. Corre directo al jugador más cercano.
2. A 36 píxeles o menos, se frena y levanta el hacha. No cambia de blanco.
3. Pega en `cuadroDelGolpe`, a los 0,38 segundos, en una zona al frente de unos 26 píxeles.
4. Espera hasta 1,1 segundos desde que empezó el ataque anterior para volver a pegar.

`duracionAtacar` tiene los segundos de cada cuadro. La estela ya viene pintada en el PNG.

## Cómo pelea Cinder

Cuatro estados: `con_aro` → `lanza` → `sin_aro` → `atrapa` → `con_aro`.

1. **con_aro:** flota y se mantiene a entre 120 y 160 píxeles.
2. **lanza:** quieto. El aro sale en `cuadroDelTiro`, a los 0,46 segundos.
3. **sin_aro:** retrocede despacio y recibe el doble de daño.
4. **atrapa:** cuando el aro lo toca. A los 0,75 segundos puede volver a tirar.

El aro:

- Va en curva, frena durante cerca de 1 segundo y vuelve hacia donde esté Cinder en ese momento.
- Le pega a cada jugador como mucho una vez a la ida y otra a la vuelta. Quien está saltando no lo recibe.
- Detona los barriles rojos que toca.
- Si Cinder muere, el aro se frena y se apaga en medio segundo.

## Valores para empezar

Salen de los videos de muestra y no están balanceados. Van en el archivo de datos de cada enemigo.

| Valor | Axe | Cinder |
| --- | --- | --- |
| Velocidad, en píxeles por segundo | 122 | 60 |
| Vida | Entre la de Gunner y la de Brick | Un poco más que Axe |
| Alcance | 36 | Entre 150 y 240 |
| Velocidad del aro | | Sale a 480 como máximo y frena; vuelve a 330 como máximo |

El aro sale más rápido que las balas enemigas, que van a 215. Se compensa con el aviso de 0,46 segundos. Si en las pruebas no se llega a esquivar, bajar primero esa velocidad.

## Dónde se ven

| Lugar | Qué cambia | Fase |
| --- | --- | --- |
| Banco de pruebas interno | Se pueden pedir los dos, solos o en grupo | 7 Axe, 9 Cinder |
| Galería de sprites, si existe | Todas las animaciones en las 8 direcciones | 7 Axe, 9 Cinder |
| Salas de The Conveyor en adelante | El director puede elegir a Axe. En la primera sala aparece solo | 9 |
| Salas de The Furnace y The Hatchery | El director puede elegir a Cinder. En la primera sala aparece solo | 9 |
| Banco de pruebas del jugador | Aparecen en la lista de enemigos a pedido | 10 |
| HUD, Streak y resultados | Nada: cuentan como cualquier enemigo | |

## Cambios en GDD.md

**1. Run, enemigos y progresión, tabla de enemigos**

Después de:

> | Brick | Lento, con escudo adelante | Tirarle un arma o rodearlo |

Agregar:

> | Axe | Corre hacia vos y pega de cerca con el hacha | Correrte apenas la levanta |
> | Cinder | Flota lejos y tira su aro, que va y vuelve | Saltar el aro y pegarle antes de que lo recupere |

**2. Run, enemigos y progresión, debajo de esa tabla**

Después de:

> | Cinder | Flota lejos y tira su aro, que va y vuelve | Saltar el aro y pegarle antes de que lo recupere |

Agregar:

> **Cuándo aparecen.** Rat, Gunner y Brick están desde The Scrapheap. Axe se suma en The Conveyor y Cinder en The Furnace, y los dos siguen hasta el final. En sus primeras salas aparecen solos, para aprender a leerlos.
>
> - **Axe avisa antes de pegar.** Levanta el hacha, aguanta y la baja al frente. El daño llega 0,38 segundos después de empezar.
> - **Cinder tiene un solo aro.** Lo levanta durante 0,46 segundos y lo tira en curva. Puede pegar una vez a la ida y otra a la vuelta, y se esquiva saltando.
> - **Sin el aro, Cinder es débil.** Se le apaga el pelo y recibe el doble de daño hasta que lo atrapa. Si muere antes, el aro se apaga.
> - **El aro prende los barriles rojos** que toca, igual que la Lava.
>
> Axe es un nombre provisorio.

**3. Economía: Fangs, tabla por enemigo**

Después de:

> | Brick | 14 |

Agregar:

> | Axe | 6 |
> | Cinder | 8 |

**4. Charcos**

Cambiar:

> mediano con un Gunner y grande con un Brick

Por:

> mediano con un Gunner, un Axe o un Cinder, y grande con un Brick

**5. Charcos**

Cambiar:

> , para que el piso no se llene.

Por:

> , para que el piso no se llene. Cinder deja siempre uno de Lava, muera como muera.

**6. Historia, Los enemigos**

Después de:

> El **Brick** es el de lujo, con armadura. Son todos iguales y prolijos, al revés que los fallados.

Agregar:

> **Axe** y **Cinder** son la excepción (propuesta). Management hizo un concurso de dibujo infantil para sumar ideas y mandó a fabricar a los ganadores sin cambiarles un trazo. Por eso no se parecen a nadie.

**7. Arte y animación**

Cambiar:

> Todo el arte sale de modelos 3D gratuitos convertidos en sprites 2D por un script.

Por:

> Todo el arte sale de modelos 3D convertidos en sprites 2D por un script. Casi todos son gratuitos; Axe y Cinder son modelos propios.

**8. Arte y animación**

Cambiar:

> los enemigos son esqueletos: se distinguen

Por:

> los enemigos son esqueletos, salvo Axe y Cinder: se distinguen

**9. Reglas para leer rápido**

Cambiar:

> Las balas enemigas usan un solo color, que no usa nada más.

Por:

> Las balas enemigas usan un solo color, que no usa nada más. El aro de Cinder es de fuego, pero lleva el borde de ese color.

**10. Fuentes de modelos y sprites**

Después de:

> Huesos, ataúdes, rejas, lápidas, altares y árboles secos | CC0 |

Agregar:

> | Modelos propios, hechos por script a partir de dibujos a lápiz | Axe y Cinder | Propia |

## Cambios en PLAN.md

**1. Arte y biomas, fila de la fase 7**

Cambiar:

> Un solo comando rehace todo el arte generado, sin tocar lo editado

Por:

> Un solo comando rehace todo el arte generado, sin tocar lo editado. Entra Axe

**2. Arte y biomas, fila de la fase 9**

Cambiar:

> Piezas que falten del kit, The Press y Management

Por:

> Piezas que falten del kit, The Press, Management y Cinder

**3. Cómo se comprueba que escala**

Cambiar:

> se suma una pieza, un enemigo, una sala

Por:

> se suma una pieza, un enemigo (Axe), una sala

**4. Fase 7, al final de la lista**

Después de:

> - Galería de interfaz en todos los idiomas, y bots que juegan miles de runs.

Agregar:

> - Axe, el primer enemigo nuevo y la prueba de que sumar uno es barato. Reutiliza correr hacia el jugador y estrena un comportamiento: avisar y pegar de cerca. Se prueba en el banco interno.

**5. Fase 9, al final de la lista**

Después de:

> - De 2 a 4 jugadores, con el rendimiento medido en la peor sala.

Agregar:

> - Axe entra en las salas desde The Conveyor.
> - Cinder se construye junto con The Furnace. Reutiliza mantener distancia, de Gunner, y el charco de Lava. Estrena el aro que va y vuelve.

**6. Lo que no va antes de tiempo**

Después de:

> - Juego en línea. No está en el GDD y cambiaría el plan.

Agregar:

> - Axe antes de la fase 7 y Cinder antes de la 9, aunque sus PNG ya estén en el repo.
