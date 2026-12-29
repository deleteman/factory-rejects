import type { Rect } from '../../collision/collision';
import { supportHeight } from '../../collision/room-solids';
import type { CorrosionContent, GameContent } from '../../content/schemas';
import type { Vector } from '../../math/vector';
import { distanceBetween } from '../../navigation/chase-field';
import { nextRandom } from '../../random/random';
import { secondsToTicks, TICKS_PER_SECOND } from '../../simulation-constants';
import type { PlayerId } from '../commands';
import type { SimulationEvent } from '../events';
import { standing } from '../health';
import { leavePuddle, type PuddleSource } from '../puddles/leave-puddle';
import { contentOf } from './enemy-kind';
import { isShielded } from './shield';
import type {
  BulletState,
  HitSource,
  PlayerState,
  EnemyState,
  ShotState,
  SimulationState,
} from '../simulation-state';

/**
 * Dónde le pega un tiro: donde se lo ve en la pantalla. El tiro choca con su punto del piso, así que
 * la silueta se corre lo que el tiro vuela más arriba que ese punto.
 */
export function enemyTarget(
  enemy: EnemyState,
  bullet: Pick<BulletState, 'height'>,
  content: GameContent,
): Rect {
  const { position, height } = enemy;
  const { body } = contentOf(enemy, content);
  const feet = position.y - height + bullet.height + content.players.handHeight;
  return { x: position.x - body.width / 2, y: feet - body.height, ...body };
}

interface Death {
  cause: 'shot' | 'crushed';
  /** Quién lo remató. */
  by: PlayerId | null;
  puddle: PuddleSource | null;
}

/** Quien lo remató, y los que le pegaron hace poco. A los caídos no les suma. */
function killersOf(
  { players, tick }: SimulationState,
  { hitBy }: EnemyState,
  { by, content }: { by: PlayerId | null; content: GameContent },
): PlayerId[] {
  const shared = secondsToTicks(content.streak.sharedWindow);
  const recent = new Set(
    hitBy.filter(({ at }) => tick - at <= shared).map(({ playerId }) => playerId),
  );
  return standing(players)
    .map(({ id }) => id)
    .filter((id) => id === by || recent.has(id));
}

function killEnemy(
  state: SimulationState,
  enemy: EnemyState,
  { cause, by, puddle }: Death,
  content: GameContent,
): SimulationEvent[] {
  const { enemies } = state;
  enemies.alive = enemies.alive.filter((other) => other !== enemy);
  const { id, kind, position, height } = enemy;
  const killers = killersOf(state, enemy, { by, content });
  return [
    { type: 'enemyKilled', enemy: id, kind, position: { ...position }, height, cause, killers },
    ...leavePuddle(state, enemy, { source: puddle, content }),
  ];
}

/** De quién es un golpe, qué chance tiene de ser crítico y si pasa los escudos. */
export type Attacker = Pick<ShotState, 'playerId' | 'critChance' | 'ignoresShields'>;

interface Blow {
  damage: number;
  /** Cuánto y hacia dónde lo corre, si queda vivo. */
  push: Vector | null;
  /** `null` si no es de nadie: nunca es crítico. */
  by: Attacker | null;
  /** Del enemigo hacia donde vino. `null` si no viene de ningún lado, como el ácido. */
  from: Vector | null;
  /** El charco que deja si lo mata. Sin uno, igual deja el suyo un enemigo corroído. */
  puddle: PuddleSource | null;
  /** Si es de la explosión de un barril. */
  barrel?: boolean;
}

/** Sin chance no se sortea nada. */
function isCritical({ random }: SimulationState, by: Attacker | null): boolean {
  return by !== null && by.critChance > 0 && nextRandom(random) < by.critChance;
}

/** Si lo remata otro, la baja también es suya. */
function rememberHit(
  { tick }: SimulationState,
  enemy: EnemyState,
  playerId: PlayerId | null,
): void {
  if (playerId === null) return;
  enemy.hitBy = enemy.hitBy.filter((hit) => hit.playerId !== playerId);
  enemy.hitBy.push({ playerId, at: tick });
}

/** `blocked` dice si lo frenó su escudo: ahí solo actúa el empujón. */
export function damageEnemy(
  state: SimulationState,
  enemy: EnemyState,
  { damage: base, push, by, from, puddle, barrel = false }: Blow,
  content: GameContent,
): { killed: boolean; blocked: boolean; events: SimulationEvent[] } {
  if (push) enemy.push = push;
  if (from && !by?.ignoresShields && isShielded(enemy, from, content)) {
    return { killed: false, blocked: true, events: [{ type: 'shieldHit', enemy: enemy.id }] };
  }
  const playerId = by?.playerId ?? null;
  rememberHit(state, enemy, playerId);
  const critical = isCritical(state, by);
  const damage = critical ? base * content.chain.critFactor : base;
  enemy.health -= damage;
  const killed = enemy.health <= 0;
  const { id, kind, position, height } = enemy;
  const dealt: SimulationEvent = {
    ...{ type: 'damageDealt', playerId, enemy: id, kind, damage, critical },
    ...{ barrel, position: { ...position }, height },
  };
  const result: SimulationEvent[] = killed
    ? killEnemy(state, enemy, { cause: 'shot', by: playerId, puddle }, content)
    : [{ type: 'enemyHit', enemy: id }];
  return { killed, blocked: false, events: [dealt, ...result] };
}

/**
 * No se acumula: otro golpe vuelve a contar los segundos y vale el más fuerte. La próxima mordida no
 * se atrasa: si no, a quien le pegan seguido no le haría nada.
 */
export function corrode(
  enemy: EnemyState,
  { damage, duration }: CorrosionContent,
  source: HitSource,
): void {
  enemy.corrosion = {
    damage: Math.max(damage, enemy.corrosion?.damage ?? 0),
    bitesLeft: Math.max(duration, enemy.corrosion?.bitesLeft ?? 0),
    nextBite: enemy.corrosion?.nextBite ?? TICKS_PER_SECOND,
    source,
  };
}

/**
 * Aplasta a los que tiene justo debajo un jugador que viene cayendo. Si algo lo sostiene antes de
 * llegar a ellos, como el borde de una plataforma, se salvan. A algunos tipos no se los aplasta.
 */
export function crushEnemies(
  state: SimulationState,
  player: PlayerState,
  content: GameContent,
): SimulationEvent[] {
  const { room, players } = content;
  const { position, height } = player;
  const support = supportHeight(room, position, { radius: players.bodyRadius, height });
  return state.enemies.alive
    .filter((enemy) => {
      const { crushable, bodyRadius, body } = contentOf(enemy, content);
      if (!crushable) return false;
      const above = height - enemy.height;
      const falling = support <= enemy.height && above >= 0 && above < body.height;
      return falling && distanceBetween(enemy.position, position) < players.bodyRadius + bodyRadius;
    })
    .flatMap((enemy) =>
      killEnemy(state, enemy, { cause: 'crushed', by: player.id, puddle: null }, content),
    );
}
