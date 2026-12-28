import type { Vector } from '../math/vector';
import type { PlayerId } from './commands';

/** Lo que pasó en un paso. Pantalla, sonido y estadísticas escuchan. */
export type SimulationEvent =
  | { type: 'playerJoined'; playerId: PlayerId }
  | { type: 'playerHit'; playerId: PlayerId }
  | { type: 'playerDown'; playerId: PlayerId }
  /** Todos vuelven a aparecer, y las coberturas están enteras. */
  | { type: 'roomRestarted' }
  /** `cover` es su lugar en la lista de coberturas de la sala. */
  | { type: 'coverHit'; cover: number }
  /** Un barril rojo que está por explotar. */
  | { type: 'coverLit'; cover: number }
  | { type: 'coverBroken'; cover: number }
  /** Contada como un tiro: se ve a la altura de la mano de quien disparó. */
  | { type: 'explosion'; position: Vector; height: number; radius: number }
  | { type: 'ratHit'; rat: number }
  /** Ya no está en el estado: acá va lo que hace falta para mostrar sus huesos. */
  | { type: 'ratKilled'; rat: number; position: Vector; height: number; cause: 'shot' | 'crushed' };
