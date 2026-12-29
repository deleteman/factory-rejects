# 0008. Los tipos de enemigo son datos

29 dic 2026 · Aceptada

## Decisión

- **Un tipo de enemigo es una entrada en `content/enemigos.json`:** sus números y los comportamientos que combina, como `touch` (lastima al tocar), `gun` (dispara de lejos), `shield` (frena lo que viene de adelante), `smashesCovers` (rompe las coberturas) o `crushable` (muere si le caen encima). El que falta, no lo tiene.
- **El código mira qué comportamiento trae, nunca cómo se llama.** Solo la pantalla usa el nombre, para elegir el PNG.
- **Todos comparten una sola lista en el estado**, cada uno con su `kind`. Balas, explosiones, tiradas y Magnet no distinguen tipos.
- **El camino se calcula una vez por paso y por tipo presente**, porque cada cuerpo pasa por lugares distintos. Completa la decisión 0004.

## Consecuencias

- Un comportamiento nuevo necesita su campo en el esquema. Si guarda algo entre pasos, también en el estado y en el validador de partidas grabadas.
- Con tres tipos a la vez se calculan tres caminos por paso: hay que medirlo en el cierre de la fase 4.
- El formato de las partidas grabadas cambió. Las cinco del repo se convirtieron comprobando que cada paso diera el mismo estado que antes. Las guardadas aparte ya no sirven.
