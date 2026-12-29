import { resolvePosition } from '../collision/collision';
import { roomObstacles, supportHeight } from '../collision/room-solids';
import type { GameContent, PlayerContent } from '../content/schemas';
import { limitLength, vectorLength, type Vector } from '../math/vector';
import { secondsToTicks, TICKS_PER_SECOND } from '../simulation-constants';
import { advanceFlight, type AirMotion } from './flight';
import { advancePush } from './push';
import type { PlayerState } from './simulation-state';

function speedOf({ motion }: PlayerState, { runSpeed, jump }: PlayerContent): number {
  if (motion.type === 'airborne') return jump.airSpeed;
  return motion.type === 'landing' ? jump.landingSpeed : runSpeed;
}

export function startJump(player: PlayerState): void {
  if (player.motion.type !== 'grounded') return;
  player.motion = { type: 'airborne', ticks: 0, from: player.height };
}

/** `speed` es qué parte de su velocidad le deja lo que pisa. */
export function movePlayer(
  player: PlayerState,
  move: Vector,
  { content, speed }: { content: GameContent; speed: number },
): void {
  // En diagonal el teclado da un vector más largo que 1: sin el límite se correría más rápido.
  const direction = limitLength(move, 1);
  const distance = (speedOf(player, content.players) * speed) / TICKS_PER_SECOND;
  const { x, y } = player.position;
  moveTo(player, { x: x + direction.x * distance, y: y + direction.y * distance }, content);
}

function moveTo(player: PlayerState, target: Vector, { players, room }: GameContent): void {
  // Solo frena lo que es más alto que sus pies: por eso saltando se sube a una plataforma.
  const obstacles = roomObstacles(room, player.height);
  player.position = resolvePosition(player.position, target, players.bodyRadius, obstacles);
}

/** El retroceso de un golpe se suma a lo que camina: nunca le saca el control. */
export function advanceKnockback(player: PlayerState, content: GameContent): void {
  const { step, left } = advancePush(player.push);
  player.push = left;
  if (step.x === 0 && step.y === 0) return;
  const { x, y } = player.position;
  moveTo(player, { x: x + step.x, y: y + step.y }, content);
}

export function facePlayer(player: PlayerState, move: Vector, aim: Vector): void {
  const target = vectorLength(aim) > 0 ? aim : move;
  const length = vectorLength(target);
  if (length === 0) return;
  player.facing.x = target.x / length;
  player.facing.y = target.y / length;
}

/** Avanza el salto o el aterrizaje. Va aparte de los controles: sin mando también se cae. */
export function advanceMotion(player: PlayerState, { players, room }: GameContent): void {
  const { bodyRadius: radius, jump } = players;
  const { motion, position, height } = player;
  const support = supportHeight(room, position, { radius, height });
  if (motion.type === 'airborne' || motion.type === 'falling') {
    advanceAir(player, motion, { jump, support });
  } else if (support < height) {
    // Se terminó lo que pisaba.
    const falling: AirMotion = { type: 'falling', ticks: 0, from: height };
    player.motion = falling;
    advanceAir(player, falling, { jump, support });
  } else if (motion.type === 'landing') {
    motion.ticks++;
    if (motion.ticks >= secondsToTicks(jump.landingDuration)) player.motion = { type: 'grounded' };
  }
}

function advanceAir(
  player: PlayerState,
  motion: AirMotion,
  { jump, support }: { jump: PlayerContent['jump']; support: number },
): void {
  const { height, landed } = advanceFlight(motion, jump, { height: player.height, support });
  player.height = height;
  if (!landed) return;
  player.motion = motion.type === 'airborne' ? { type: 'landing', ticks: 0 } : { type: 'grounded' };
}
