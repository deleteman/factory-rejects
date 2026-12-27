import type { GameContent } from '../content/schemas';
import { clamp, limitLength, vectorLength, type Vector } from '../math/vector';
import { TICKS_PER_SECOND } from '../simulation-constants';
import type { PlayerId, SimulationCommand } from './commands';
import type { SimulationEvent } from './events';
import type { PlayerState, SimulationState } from './simulation-state';

const PLACES_IN_ROW = 4;

function joinPlayer(state: SimulationState, id: PlayerId, room: GameContent['testRoom']): boolean {
  if (state.players.some((player) => player.id === id)) return false;
  state.players.push({
    id,
    // En fila en el medio de la sala, para que nadie aparezca encima de otro.
    position: { x: (room.width * (id + 1)) / (PLACES_IN_ROW + 1), y: room.height / 2 },
    facing: { x: 0, y: 1 },
  });
  return true;
}

function movePlayer(player: PlayerState, move: Vector, content: GameContent): void {
  const { runSpeed, bodyRadius } = content.players;
  const { width, height } = content.testRoom;
  // En diagonal el teclado da un vector más largo que 1: sin el límite se correría más rápido.
  const direction = limitLength(move, 1);
  const distance = runSpeed / TICKS_PER_SECOND;
  const { position } = player;
  position.x = clamp(position.x + direction.x * distance, bodyRadius, width - bodyRadius);
  position.y = clamp(position.y + direction.y * distance, bodyRadius, height - bodyRadius);
}

function facePlayer(player: PlayerState, move: Vector, aim: Vector): void {
  const target = vectorLength(aim) > 0 ? aim : move;
  const length = vectorLength(target);
  if (length === 0) return;
  player.facing.x = target.x / length;
  player.facing.y = target.y / length;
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
    movePlayer(player, command.move, content);
    facePlayer(player, command.move, command.aim);
  }
  state.tick++;
  return events;
}
