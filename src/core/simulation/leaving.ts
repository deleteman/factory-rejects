import type { GameContent } from '../content/schemas';
import type { PlayerId } from './commands';
import { arrive } from './comeback';
import type { SimulationEvent } from './events';
import { createPlayer, resetRoom } from './health';
import type { PlayerState, SimulationState } from './simulation-state';

/**
 * Entra alguien nuevo, o vuelve alguien que se había ido: sigue con su vida, sus armas y su espera.
 * `before` son los que ya jugaban: si queda alguno, la pelea está empezada y cae del cielo.
 */
export function join(
  state: SimulationState,
  playerId: PlayerId,
  { before, content }: { before: readonly PlayerState[]; content: GameContent },
): SimulationEvent[] {
  if (state.players.some(({ id }) => id === playerId)) return [];
  const saved = state.away.find(({ id }) => id === playerId);
  const player = saved ?? createPlayer(playerId, content);
  const playing = before.filter((other) => state.players.includes(other));
  state.away = state.away.filter((other) => other !== saved);
  // El que se fue caído sigue esperando donde estaba.
  const waiting = player.comeback?.arriving === null;
  if (playing.length > 0 && !waiting) arrive(player, playing, { state, content });
  state.players.push(player);
  return [{ type: 'playerJoined', playerId }];
}

/** Se va, y su lugar queda guardado hasta que termine la partida. Si no queda nadie, terminó. */
export function leave(state: SimulationState, playerId: PlayerId): SimulationEvent[] {
  const player = state.players.find(({ id }) => id === playerId);
  if (!player) return [];
  state.players = state.players.filter((other) => other !== player);
  const { position, height } = player;
  const left = { type: 'playerLeft', playerId, position: { ...position }, height } as const;
  if (state.players.length === 0) {
    resetRoom(state);
    return [left, { type: 'roomRestarted' }];
  }
  // La Streak no se guarda: irse la dejaría congelada.
  Object.assign(player, {
    ...{ streak: { kills: 0, left: 0 }, push: { x: 0, y: 0 } },
  } satisfies Partial<PlayerState>);
  state.away.push(player);
  return [left];
}
