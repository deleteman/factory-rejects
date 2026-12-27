import type { PlayerId } from './commands';

/** Lo que pasó en un paso. Pantalla, sonido y estadísticas escuchan. */
export interface SimulationEvent {
  type: 'playerJoined';
  playerId: PlayerId;
}
