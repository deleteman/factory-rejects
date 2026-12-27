import type { GameContent } from '../content/schemas';
import type { PlayerId, SimulationCommand } from './commands';
import type { SimulationEvent } from './events';
import { advanceMotion, facePlayer, movePlayer, startJump } from './player-movement';
import type { SimulationState } from './simulation-state';

const PLACES_IN_ROW = 4;

function joinPlayer(state: SimulationState, id: PlayerId, room: GameContent['testRoom']): boolean {
  if (state.players.some((player) => player.id === id)) return false;
  state.players.push({
    id,
    // En fila en el medio de la sala, para que nadie aparezca encima de otro.
    position: { x: (room.width * (id + 1)) / (PLACES_IN_ROW + 1), y: room.height / 2 },
    height: 0,
    motion: { type: 'grounded' },
    facing: { x: 0, y: 1 },
  });
  return true;
}

/** Avanza la partida un paso: modifica `state` y devuelve lo que pasó. */
export function stepSimulation(
  state: SimulationState,
  commands: readonly SimulationCommand[],
  content: GameContent,
): SimulationEvent[] {
  const events: SimulationEvent[] = [];
  for (const command of commands) {
    const { playerId } = command;
    if (command.type === 'join') {
      if (joinPlayer(state, playerId, content.testRoom)) {
        events.push({ type: 'playerJoined', playerId });
      }
      continue;
    }
    const player = state.players.find((candidate) => candidate.id === playerId);
    if (!player) continue;
    if (command.jump) startJump(player);
    movePlayer(player, command.move, content);
    facePlayer(player, command.move, command.aim);
  }
  for (const player of state.players) advanceMotion(player, content.players);
  state.tick++;
  return events;
}
