import type { GameContent } from '../content/schemas';
import { distanceBetween } from '../navigation/chase-field';
import { secondsToTicks } from '../simulation-constants';
import type { SimulationEvent } from './events';
import { pushAway } from './push';
import { createWeapons } from './weapons/weapons';
import type { PlayerState, RatState, SimulationState } from './simulation-state';

export function isDown({ health }: PlayerState): boolean {
  return health <= 0;
}

/** Los que siguen peleando. */
export function standing(players: readonly PlayerState[]): PlayerState[] {
  return players.filter((player) => !isDown(player));
}

/** Las Rats que tocan a un jugador lo lastiman. Las que le pasan por debajo en un salto, no. */
export function ratsBite(state: SimulationState, content: GameContent): SimulationEvent[] {
  const { rat: ratContent } = content.enemies;
  const reach = content.players.bodyRadius + ratContent.bodyRadius;
  return standing(state.players).flatMap((player) => {
    if (player.safeTicks > 0) return [];
    const biter = state.rats.alive.find(
      (rat) =>
        Math.abs(rat.height - player.height) < ratContent.body.height / 2 &&
        distanceBetween(rat.position, player.position) < reach,
    );
    return biter ? [hurt(state, { player, biter }, content)] : [];
  });
}

/** El golpe empuja a los dos lados: al jugador, y a todas las que lo rodean, para que pueda salir. */
function hurt(
  { rats }: SimulationState,
  { player, biter }: { player: PlayerState; biter: RatState },
  { players, enemies }: GameContent,
): SimulationEvent {
  const { protection, push, clearRadius, clearPush } = players.hit;
  player.health = Math.max(0, player.health - enemies.rat.damage);
  player.safeTicks = secondsToTicks(protection);
  player.push = pushAway(biter.position, player.position, push);
  for (const rat of rats.alive) {
    if (distanceBetween(rat.position, player.position) >= clearRadius) continue;
    rat.push = pushAway(player.position, rat.position, clearPush);
  }
  return { type: isDown(player) ? 'playerDown' : 'playerHit', playerId: player.id };
}

/**
 * Provisorio, hasta que la fase 5 traiga la vuelta del caído: si no queda nadie en pie, espera un
 * momento y la sala vuelve a empezar, con todos y con las armas del principio.
 */
export function restartWhenAllDown(
  state: SimulationState,
  content: GameContent,
): SimulationEvent[] {
  if (state.players.length === 0 || standing(state.players).length > 0) {
    state.allDownTicks = 0;
    return [];
  }
  state.allDownTicks++;
  if (state.allDownTicks < secondsToTicks(content.players.restartDelay)) return [];
  state.players = state.players.map(({ id }) => createPlayer(id, content));
  state.bullets = [];
  state.shots.active = [];
  state.covers = [];
  state.rats.alive = [];
  state.rats.emptyTicks = 0;
  state.floorWeapons.lying = [];
  state.floorWeapons.waitedTicks = 0;
  state.thrown = [];
  state.keptPieces = [];
  state.allDownTicks = 0;
  return [{ type: 'roomRestarted' }];
}

export function createPlayer(
  id: PlayerState['id'],
  { players, room, chassis }: Pick<GameContent, 'players' | 'room' | 'chassis'>,
): PlayerState {
  return {
    id,
    position: { ...room.playerSpawns[id] },
    height: 0,
    motion: { type: 'grounded' },
    facing: { x: 0, y: 1 },
    health: players.health,
    safeTicks: 0,
    push: { x: 0, y: 0 },
    ...createWeapons(players.startingBuild, { chassis }),
    unarmedTicks: 0,
    nextSlot: 0,
  };
}
