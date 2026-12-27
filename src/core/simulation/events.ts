import type { PlayerId } from './commands';

/** Lo que pasó en un paso. Pantalla, sonido y estadísticas escuchan. */
export type SimulationEvent =
  | { type: 'playerJoined'; playerId: PlayerId }
  /** `cover` es su lugar en la lista de coberturas de la sala. */
  | { type: 'coverHit'; cover: number }
  | { type: 'coverBroken'; cover: number };
