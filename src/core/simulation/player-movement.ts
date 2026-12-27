import { resolvePosition } from '../collision/collision';
import { roomObstacles } from '../collision/room-obstacles';
import type { GameContent, PlayerContent } from '../content/schemas';
import { limitLength, vectorLength, type Vector } from '../math/vector';
import { secondsToTicks, TICKS_PER_SECOND } from '../simulation-constants';
import type { PlayerState } from './simulation-state';

function speedOf({ motion }: PlayerState, { runSpeed, jump }: PlayerContent): number {
  if (motion.type === 'airborne') return jump.airSpeed;
  return motion.type === 'landing' ? jump.landingSpeed : runSpeed;
}

export function startJump(player: PlayerState): void {
  if (player.motion.type === 'grounded') player.motion = { type: 'airborne', ticks: 0 };
}

export function movePlayer(player: PlayerState, move: Vector, content: GameContent): void {
  // En diagonal el teclado da un vector más largo que 1: sin el límite se correría más rápido.
  const direction = limitLength(move, 1);
  const distance = speedOf(player, content.players) / TICKS_PER_SECOND;
  const { x, y } = player.position;
  const target = { x: x + direction.x * distance, y: y + direction.y * distance };
  // En el aire choca igual: saltando no se cruzan ni las paredes ni las coberturas.
  const { bodyRadius } = content.players;
  player.position = resolvePosition(
    player.position,
    target,
    bodyRadius,
    roomObstacles(content.room),
  );
}

export function facePlayer(player: PlayerState, move: Vector, aim: Vector): void {
  const target = vectorLength(aim) > 0 ? aim : move;
  const length = vectorLength(target);
  if (length === 0) return;
  player.facing.x = target.x / length;
  player.facing.y = target.y / length;
}

/** Avanza el salto o el aterrizaje. Va aparte de los controles: sin mando también se cae. */
export function advanceMotion(player: PlayerState, { jump }: PlayerContent): void {
  const { motion } = player;
  if (motion.type === 'grounded') return;
  motion.ticks++;
  if (motion.type === 'landing') {
    if (motion.ticks >= secondsToTicks(jump.landingDuration)) player.motion = { type: 'grounded' };
    return;
  }
  const progress = motion.ticks / secondsToTicks(jump.duration);
  if (progress >= 1) {
    player.height = 0;
    player.motion = { type: 'landing', ticks: 0 };
  } else player.height = 4 * jump.height * progress * (1 - progress);
}
