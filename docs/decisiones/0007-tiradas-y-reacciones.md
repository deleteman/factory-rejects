# 0007. Tiradas, y lo que se ve y se oye de ellas

29 dic 2026 · Aceptada

## Decisión

- **Un arma tirada es una entidad propia**, con una copia de sus piezas, de los slots fijos y de los tiros que le quedaban. Lo que cambie después en el jugador no la afecta mientras vuela.
- **Cada ejecución de la explosión es un disparo aparte**, con su tope de 64. Usa el mismo código que un disparo común.
- **El núcleo avisa y la pantalla elige.** Los efectos y los sonidos juntan los eventos de un cuadro y muestran o hacen sonar solo una parte, con un tope. El núcleo no sabe de ese tope, y una partida grabada no depende de él.
- **Los pasos y la caída del salto no son eventos.** Salen del cuadro de la animación, porque dependen de cómo está dibujado cada personaje.
- **Un tipo de evento nuevo no compila hasta decidir cómo suena**, o que no suena.
- **Los sonidos se cargan fuera del cargador de Phaser**, igual que los sprites. Uno que falta avisa en la consola y el juego sigue.
- **Arrancar apoyado en un borde e ir hacia adentro es chocar**, con una tolerancia de una millonésima de píxel. Sin eso, el redondeo dejaba escapar tiros de la sala.

## Consecuencias

- Con muchas balas a la vez, el tope de 256 borra las más viejas, también las de una tirada.
- Un personaje nuevo tiene que decir en qué cuadros apoya los pies.
- El navegador no deja sonar nada hasta un clic o una tecla. La versión de escritorio tendrá que resolverlo para quien juega solo con mando.
