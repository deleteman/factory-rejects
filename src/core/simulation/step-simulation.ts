import type { Room } from '../content/room-schema';
import type { GameContent } from '../content/schemas';
import type { PlayerId, SimulationCommand } from './commands';
import { standingRoom } from './covers';
import type { SimulationEvent } from './events';
import { advanceMotion, facePlayer, movePlayer, startJump } from './player-movement';
import { crushRats } from './rats/rat-damage';
import { advanceGroups } from './rats/rat-groups';
import { advanceRats } from './rats/rat-movement';
import { advanceBullets, shoot } from './shooting';
import type { SimulationState } from './simulation-state';

function joinPlayer(state: SimulationState, id: PlayerId, room: Room): boolean {
  if (state.players.some((player) => player.id === id)) return false;
  state.players.push({
    id,
    position: { ...room.playerSpawns[id] },
    height: 0,
    motion: { type: 'grounded' },
    facing: { x: 0, y: 1 },
    shotCooldown: 0,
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
  // Antes que los controles: un clavo nuevo se ve primero en la punta del arma.
  events.push(...advanceBullets(state, content));
  const current = { ...content, room: standingRoom(state, content.room) };
  for (const command of commands) {
    const { playerId } = command;
    if (command.type === 'join') {
      if (joinPlayer(state, playerId, content.room)) {
        events.push({ type: 'playerJoined', playerId });
      }
      continue;
    }
    const player = state.players.find((candidate) => candidate.id === playerId);
    if (!player) continue;
    if (command.jump) startJump(player);
    movePlayer(player, command.move, current);
    facePlayer(player, command.move, command.aim);
    if (command.shoot) events.push(...shoot(state, player, content));
  }
  for (const player of state.players) {
    const { height } = player;
    advanceMotion(player, current);
    if (player.height < height) events.push(...crushRats(state, player, current));
    if (player.shotCooldown > 0) player.shotCooldown--;
  }
  advanceRats(state, current);
  advanceGroups(state, current);
  state.tick++;
  return events;
}
