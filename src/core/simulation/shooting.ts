import { entryInto, type Rect } from '../collision/collision';
import { projectileOf } from '../chain/chain';
import { bulletTargets } from '../collision/room-solids';
import type { GameContent } from '../content/schemas';
import type { Vector } from '../math/vector';
import { TICKS_PER_SECOND } from '../simulation-constants';
import { damageCover } from './covers';
import type { SimulationEvent } from './events';
import { damageRat, ratTarget } from './rats/rat-damage';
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

interface Path {
  from: Vector;
  to: Vector;
}

/** Lo primero que choca en el camino, y en qué parte. */
function firstHit<Target extends { areas: readonly Rect[] }>(
  targets: readonly Target[],
  entry: (area: Rect) => number | null,
): { target: Target; at: number } | null {
  let first: { target: Target; at: number } | null = null;
  for (const target of targets) {
    for (const area of target.areas) {
      const at = entry(area);
      if (at !== null && (!first || at < first.at)) first = { target, at };
    }
  }
  return first;
}

/** A diferencia de una caja, a una Rat que ya está encima del arma también le pega. */
function entryIntoBody({ from, to }: Path, area: Rect): number | null {
  const inside =
    from.x > area.x &&
    from.x < area.x + area.width &&
    from.y > area.y &&
    from.y < area.y + area.height;
  return inside ? 0 : entryInto(from, to, area);
}

function firstRat(
  { rats }: SimulationState,
  bullet: BulletState,
  to: Vector,
  content: GameContent,
) {
  const path = { from: bullet.position, to };
  const targets = rats.alive.map((rat) => ({ rat, areas: [ratTarget(rat, bullet, content)] }));
  return firstHit(targets, (area) => entryIntoBody(path, area));
}

/** Dispara hacia donde mira, si ya pasó el tiempo desde el tiro anterior. */
export function shoot(
  state: SimulationState,
  player: PlayerState,
  content: GameContent,
): SimulationEvent[] {
  if (player.shotCooldown > 0) return [];
  const { shotsPerSecond, muzzleDistance } = content.chassis.pistol;
  const { speed } = projectileOf(content.pieces, 'nail');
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
  const { room, covers } = content;
  const { damage } = projectileOf(content.pieces, 'nail');
  const hit = firstHit(targetsNow(state, content, bullet.overCovers), (area) =>
    entryInto(bullet.position, to, area),
  );
  const ratHit = firstRat(state, bullet, to, content);
  if (ratHit && (!hit || ratHit.at < hit.at)) {
    return { flying: false, events: [damageRat(state, ratHit.target.rat, damage)] };
  }
  if (hit?.target.cover !== undefined) {
    const blow = { damage, fullHealth: covers.health };
    return { flying: false, events: [damageCover(state, hit.target.cover, blow)] };
  }
  bullet.position = to;
  const outside = to.x < 0 || to.y < 0 || to.x > room.width || to.y > room.height;
  return { flying: !hit && !outside, events: [] };
}
