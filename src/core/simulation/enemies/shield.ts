import type { EnemyContent, GameContent } from '../../content/schemas';
import { dot, rotateFar, turnTowards, vectorLength, type Vector } from '../../math/vector';
import { TICKS_PER_SECOND } from '../../simulation-constants';
import type { EnemyState } from '../simulation-state';
import { contentOf } from './enemy-kind';

/** Si su escudo tapa lo que le llega desde ese lado. `from` va del enemigo a de donde viene. */
export function isShielded(enemy: EnemyState, from: Vector, content: GameContent): boolean {
  const { shield } = contentOf(enemy, content);
  const distance = vectorLength(from);
  if (!shield || distance === 0) return false;
  const edge = rotateFar({ x: 1, y: 0 }, shield.arc / 2).x;
  return dot(enemy.facing, from) / distance >= edge;
}

/** Hacia dónde sale lo que rebota en un escudo que mira para ese lado. */
export function bounceOffShield(way: Vector, { facing }: EnemyState): Vector {
  const into = 2 * dot(way, facing);
  return { x: way.x - facing.x * into, y: way.y - facing.y * into };
}

/** El que lleva escudo gira de a poco: si no, nunca se le podría ganar la espalda. */
export function faceTowards(enemy: EnemyState, way: Vector, { shield }: EnemyContent): void {
  if (!shield) {
    enemy.facing = way;
    return;
  }
  const degrees = shield.turn / TICKS_PER_SECOND;
  const turned = turnTowards(enemy.facing, way, degrees);
  // Justo de espaldas da lo mismo para qué lado, pero tiene que elegir uno.
  const isStuck = turned === enemy.facing && dot(enemy.facing, way) < 0;
  enemy.facing = isStuck ? rotateFar(enemy.facing, degrees) : turned;
}
