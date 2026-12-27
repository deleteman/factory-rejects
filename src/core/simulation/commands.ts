import type { Vector } from '../math/vector';

/** Lugar que ocupa cada jugador en el grupo: de 1 a 4 en la misma pantalla. */
export type PlayerId = 0 | 1 | 2 | 3;

/** Lo que hace un jugador en un paso. El núcleo no sabe con qué botón ni con qué mando. */
export type SimulationCommand =
  | { type: 'join'; playerId: PlayerId }
  /**
   * `move` y `aim` van de 0 a 1 de largo. Un `aim` en cero quiere decir que no apunta.
   * `jump` vale mientras se mantiene apretado: así sirve apretarlo un poco antes de poder saltar.
   * `shoot` también: mantenerlo sigue disparando.
   */
  | {
      type: 'control';
      playerId: PlayerId;
      move: Vector;
      aim: Vector;
      jump: boolean;
      shoot: boolean;
    };
