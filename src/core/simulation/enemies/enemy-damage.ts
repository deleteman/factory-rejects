import type { Rect } from '../../collision/collision';
import { supportHeight } from '../../collision/room-solids';
import type { CorrosionContent, GameContent } from '../../content/schemas';
import type { Vector } from '../../math/vector';
import { distanceBetween } from '../../navigation/chase-field';
import { TICKS_PER_SECOND } from '../../simulation-constants';
import type { SimulationEvent } from '../events';
import { contentOf } from './enemy-kind';
import type {
  BulletState,
  HitSource,
  PlayerState,
  EnemyState,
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

function killEnemy({ enemies }: SimulationState, enemy: EnemyState, cause: 'shot' | 'crushed') {
  enemies.alive = enemies.alive.filter((other) => other !== enemy);
  const { id, kind, position, height } = enemy;
  return {
    type: 'enemyKilled',
    enemy: id,
    kind,
    position: { ...position },
    height,
    cause,
  } as const;
}

/** `push` es cuánto y hacia dónde lo corre, si queda vivo. */
export function damageEnemy(
  state: SimulationState,
  enemy: EnemyState,
  { damage, push }: { damage: number; push: Vector | null },
): SimulationEvent {
  enemy.health -= damage;
  if (push) enemy.push = push;
  return enemy.health > 0 ? { type: 'enemyHit', enemy: enemy.id } : killEnemy(state, enemy, 'shot');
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
    .map((enemy) => killEnemy(state, enemy, 'crushed'));
}
