import type { GameContent } from '../content/schemas';
import type { Vector } from '../math/vector';
import { distanceBetween } from '../navigation/chase-field';
import { secondsToTicks } from '../simulation-constants';
import { contentOf } from './enemies/enemy-kind';
import type { SimulationEvent } from './events';
import { pushAway } from './push';
import { createWeapons } from './weapons/weapons';
import type { PlayerState, SimulationState } from './simulation-state';

export function isDown({ health }: Pick<PlayerState, 'health'>): boolean {
  return health <= 0;
}

/** Los que siguen peleando. */
export function standing(players: readonly PlayerState[]): PlayerState[] {
  return players.filter((player) => !isDown(player));
}

/** Los enemigos que lastiman al tocar. Los que le pasan por debajo en un salto, no. */
export function touchPlayers(state: SimulationState, content: GameContent): SimulationEvent[] {
  return standing(state.players).flatMap((player) => {
    if (player.safeTicks > 0) return [];
    for (const enemy of state.enemies.alive) {
      const { touch, body, bodyRadius } = contentOf(enemy, content);
      if (!touch || Math.abs(enemy.height - player.height) >= body.height / 2) continue;
      const reach = content.players.bodyRadius + bodyRadius;
      if (distanceBetween(enemy.position, player.position) >= reach) continue;
      return [hurt(state, { player, from: enemy.position, damage: touch.damage }, content)];
    }
    return [];
  });
}

/** El golpe empuja a los dos lados: al jugador, y a todos los que lo rodean, para que pueda salir. */
export function hurt(
  { enemies }: SimulationState,
  {
    player,
    from,
    damage,
    push,
  }: { player: PlayerState; from: Vector; damage: number; push?: Vector },
  { players }: GameContent,
): SimulationEvent {
  const { protection, clearRadius, clearPush } = players.hit;
  player.health = Math.max(0, player.health - damage);
  player.safeTicks = secondsToTicks(protection);
  player.push = push ?? pushAway(from, player.position, players.hit.push);
  for (const enemy of enemies.alive) {
    if (distanceBetween(enemy.position, player.position) >= clearRadius) continue;
    enemy.push = pushAway(player.position, enemy.position, clearPush);
  }
  return { type: isDown(player) ? 'playerDown' : 'playerHit', playerId: player.id };
}

/**
 * Si no queda nadie en pie, la partida terminó, aunque alguno estuviera por volver. Provisorio, hasta
 * que haya resultados: espera un momento y la sala vuelve a empezar, con las armas del principio.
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
  resetRoom(state);
  return [{ type: 'roomRestarted' }];
}

/** La partida terminó: la sala queda como al principio, y de los que se fueron no se guarda nada. */
export function resetRoom(state: SimulationState): void {
  state.away = [];
  state.bullets = [];
  state.shots.active = [];
  state.covers = [];
  state.enemies.alive = [];
  state.enemies.wave = 0;
  state.enemies.waitedTicks = 0;
  state.enemyBullets = [];
  state.puddles.active = [];
  state.floorWeapons.lying = [];
  state.healthDrops.lying = [];
  state.floorWeapons.waitedTicks = 0;
  state.thrown = [];
  state.keptPieces = [];
  state.allDownTicks = 0;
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
    guardTicks: 0,
    falls: 0,
    comeback: null,
    stuckTicks: 0,
    push: { x: 0, y: 0 },
    ...createWeapons(players.startingBuild, { chassis }),
    unarmedTicks: 0,
    nextSlot: 0,
    streak: { kills: 0, left: 0 },
  };
}
