import { entryInto } from '../collision/collision';
import { bulletTargets, type BulletTarget } from '../collision/room-solids';
import type { GameContent } from '../content/schemas';
import type { Vector } from '../math/vector';
import { TICKS_PER_SECOND } from '../simulation-constants';
import { damageCover } from './covers';
import type { SimulationEvent } from './events';
import type { BulletState, PlayerState, SimulationState } from './simulation-state';

/** Un límite técnico, no de balance: cuatro jugadores con la Pistol no pasan de unos 25. */
export const MAX_BULLETS = 256;

/** Si está parado en algo más alto que el piso, o saltó desde ahí. */
function shootsFromAbove({ motion, height }: PlayerState): boolean {
  const inTheAir = motion.type === 'airborne' || motion.type === 'falling';
  return (inTheAir ? motion.from : height) > 0;
}

/** Lo que un tiro puede chocar en este momento, según desde dónde se hizo. */
function targetsNow({ covers }: SimulationState, content: GameContent, overCovers: boolean) {
  const broken = new Set(covers.filter(({ health }) => health <= 0).map(({ index }) => index));
  const { handHeight } = content.players;
  return bulletTargets(content.room, { overCovers, handHeight }).filter(
    ({ cover }) => cover === undefined || !broken.has(cover),
  );
}

/** Lo primero que choca en el camino. */
function firstHit(from: Vector, to: Vector, targets: readonly BulletTarget[]) {
  let first: BulletTarget | undefined;
  let nearest = Infinity;
  for (const target of targets) {
    for (const area of target.areas) {
      const entry = entryInto(from, to, area);
      if (entry === null || entry >= nearest) continue;
      first = target;
      nearest = entry;
    }
  }
  return first;
}

/** Dispara hacia donde mira, si ya pasó el tiempo desde el tiro anterior. */
export function shoot(
  state: SimulationState,
  player: PlayerState,
  content: GameContent,
): SimulationEvent[] {
  if (player.shotCooldown > 0) return [];
  const { shotsPerSecond, muzzleDistance } = content.chassis.pistol;
  const { speed } = content.pieces.nail;
  const { position, facing, height } = player;
  player.shotCooldown = Math.round(TICKS_PER_SECOND / shotsPerSecond);
  if (state.bullets.length >= MAX_BULLETS) state.bullets.shift();
  const bullet: BulletState = {
    position: { ...position },
    height,
    velocity: { x: facing.x * speed, y: facing.y * speed },
    overCovers: shootsFromAbove(player),
  };
  const muzzle = {
    x: position.x + facing.x * muzzleDistance,
    y: position.y + facing.y * muzzleDistance,
  };
  // Pegado a una caja, la punta del arma queda del otro lado: el clavo le pega antes de salir.
  const { flying, events } = moveBullet(state, { bullet, to: muzzle }, content);
  if (flying) state.bullets.push(bullet);
  return events;
}

/** Mueve los clavos un paso y saca los que chocaron o se fueron de la sala. */
export function advanceBullets(state: SimulationState, content: GameContent): SimulationEvent[] {
  const events: SimulationEvent[] = [];
  state.bullets = state.bullets.filter((bullet) => {
    const { position, velocity } = bullet;
    const to = {
      x: position.x + velocity.x / TICKS_PER_SECOND,
      y: position.y + velocity.y / TICKS_PER_SECOND,
    };
    const moved = moveBullet(state, { bullet, to }, content);
    events.push(...moved.events);
    return moved.flying;
  });
  return events;
}

function moveBullet(
  state: SimulationState,
  { bullet, to }: { bullet: BulletState; to: Vector },
  content: GameContent,
): { flying: boolean; events: SimulationEvent[] } {
  const { room, pieces, covers } = content;
  const hit = firstHit(bullet.position, to, targetsNow(state, content, bullet.overCovers));
  if (hit?.cover !== undefined) {
    const blow = { damage: pieces.nail.damage, fullHealth: covers.health };
    return { flying: false, events: [damageCover(state, hit.cover, blow)] };
  }
  bullet.position = to;
  const outside = to.x < 0 || to.y < 0 || to.x > room.width || to.y > room.height;
  return { flying: !hit && !outside, events: [] };
}
