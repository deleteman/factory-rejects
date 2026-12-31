import type { ChassisName } from '../content/schemas';
import type { Vector } from '../math/vector';

/** Lugar que ocupa cada jugador en el grupo: de 1 a 4 en la misma pantalla. */
export type PlayerId = 0 | 1 | 2 | 3;

/** A qué arma cambiar: a una, o a la que sigue en el recorrido. */
export type WeaponSwap = ChassisName | 'next' | 'previous';

/** Lo que hace un jugador en un paso. El núcleo no sabe con qué botón ni con qué mando. */
export type SimulationCommand =
  | { type: 'join'; playerId: PlayerId }
  /** Se va de la partida. Su lugar queda guardado, por si vuelve a sumarse. */
  | { type: 'leave'; playerId: PlayerId }
  /**
   * `move` y `aim` van de 0 a 1 de largo. Un `aim` en cero quiere decir que no apunta.
   * Caído, `move` mueve la marca de dónde va a volver, y lo demás no hace nada.
   * `jump` vale mientras se mantiene apretado: así sirve apretarlo un poco antes de poder saltar.
   * `shoot` también: mantenerlo sigue disparando.
   * `swap`, `throw`, `replace` y `mark` valen una sola vez: cada paso que los trae lo hace de nuevo.
   * `replace` cambia un arma del piso por la del mismo chasis, y tira la vieja.
   * `mark` pasa a la siguiente pieza del arma para conservar, o a ninguna.
   */
  | {
      type: 'control';
      playerId: PlayerId;
      move: Vector;
      aim: Vector;
      jump: boolean;
      shoot: boolean;
      swap: WeaponSwap | null;
      throw: boolean;
      replace: boolean;
      mark: boolean;
    };
