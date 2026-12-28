import { planChain } from '../chain/chain';
import { bounceOff, entryInto, type Rect } from '../collision/collision';
import { bulletTargets, type BulletReach } from '../collision/room-solids';
import type { GameContent } from '../content/schemas';
import { rotate, type Vector } from '../math/vector';
import { TICKS_PER_SECOND } from '../simulation-constants';
import { damageCover } from './covers';
import type { SimulationEvent } from './events';
import { damageRat, ratTarget } from './rats/rat-damage';
import type { BulletState, PlayerState, SimulationState } from './simulation-state';

/** Un límite técnico, no de balance: cuatro jugadores tirando de a cuatro clavos no llegan a 100. */
export const MAX_BULLETS = 256;

/** Por encima de qué pasan sus tiros. En un salto desde el piso, solo de las plataformas. */
function reachOf({ motion, height }: PlayerState): BulletReach {
  const inTheAir = motion.type === 'airborne' || motion.type === 'falling';
  const fromAbove = (inTheAir ? motion.from : height) > 0;
  return { overCovers: fromAbove, overPlatforms: fromAbove || inTheAir };
}

/** Lo que un tiro puede chocar en este momento, según desde dónde se hizo. */
function targetsNow({ covers }: SimulationState, content: GameContent, bullet: BulletState) {
  const broken = new Set(covers.filter(({ health }) => health <= 0).map(({ index }) => index));
  const { handHeight } = content.players;
  return bulletTargets(content.room, { ...bullet, handHeight }).filter(
    ({ cover }) => cover === undefined || !broken.has(cover),
  );
}

interface Path {
  from: Vector;
  to: Vector;
}

interface Hit<Target> {
  target: Target;
  /** Cuál de sus rectángulos chocó. */
  area: Rect;
  /** En qué parte del camino, de 0 a 1. */
  at: number;
}

/** Lo primero que choca en el camino. */
function firstHit<Target extends { areas: readonly Rect[] }>(
  targets: readonly Target[],
  entry: (area: Rect) => number | null,
): Hit<Target> | null {
  let first: Hit<Target> | null = null;
  for (const target of targets) {
    for (const area of target.areas) {
      const at = entry(area);
      if (at !== null && (!first || at < first.at)) first = { target, area, at };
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

/** Hacia dónde sale cada proyectil: en abanico, parejo a los dos lados de donde se apunta. */
function fanOut(facing: Vector, count: number, degrees: number): Vector[] {
  if (count === 1) return [facing];
  return Array.from({ length: count }, (_shot, index) =>
    rotate(facing, degrees * (index / (count - 1) - 0.5)),
  );
}

/** Ejecuta la cadena hacia donde mira, si ya pasó el tiempo desde el tiro anterior. */
export function shoot(
  state: SimulationState,
  player: PlayerState,
  content: GameContent,
): SimulationEvent[] {
  if (player.shotCooldown > 0) return [];
  const { shotsPerSecond, muzzleDistance } = content.chassis.pistol;
  player.shotCooldown = Math.round(TICKS_PER_SECOND / shotsPerSecond);
  const projectiles = planChain(player.build, content).flatMap((projectile) =>
    Array.from({ length: projectile.copies }, () => projectile),
  );
  const directions = fanOut(player.facing, projectiles.length, content.chain.fan);
  return projectiles.flatMap(({ speed, damage, bounces }, index) => {
    const direction = directions[index] ?? player.facing;
    const bullet: BulletState = {
      position: { ...player.position },
      height: player.height,
      velocity: { x: direction.x * speed, y: direction.y * speed },
      ...reachOf(player),
      damage,
      bounces,
    };
    // Pegado a una caja, la punta del arma queda del otro lado: el clavo le pega antes de salir.
    const muzzle = { x: direction.x * muzzleDistance, y: direction.y * muzzleDistance };
    const { flying, events } = moveBullet(state, { bullet, distance: muzzle }, content);
    if (flying) {
      if (state.bullets.length >= MAX_BULLETS) state.bullets.shift();
      state.bullets.push(bullet);
    }
    return events;
  });
}

/** Mueve los clavos un paso y saca los que se terminaron. */
export function advanceBullets(state: SimulationState, content: GameContent): SimulationEvent[] {
  const events: SimulationEvent[] = [];
  state.bullets = state.bullets.filter((bullet) => {
    const { x, y } = bullet.velocity;
    const distance = { x: x / TICKS_PER_SECOND, y: y / TICKS_PER_SECOND };
    const moved = moveBullet(state, { bullet, distance }, content);
    events.push(...moved.events);
    return moved.flying;
  });
  return events;
}

/** Recorre esa distancia. Si rebota, lo que le faltaba lo hace para el otro lado. */
function moveBullet(
  state: SimulationState,
  { bullet, distance }: { bullet: BulletState; distance: Vector },
  content: GameContent,
): { flying: boolean; events: SimulationEvent[] } {
  const { damage } = bullet;
  const events: SimulationEvent[] = [];
  let left = distance;
  // Cada vuelta gasta un rebote, así que siempre termina.
  for (;;) {
    const from = bullet.position;
    const to = { x: from.x + left.x, y: from.y + left.y };
    const hit = firstHit(targetsNow(state, content, bullet), (area) => entryInto(from, to, area));
    const ratHit = firstRat(state, bullet, to, content);
    if (ratHit && (!hit || ratHit.at < hit.at)) {
      events.push(damageRat(state, ratHit.target.rat, damage));
      return { flying: false, events };
    }
    if (!hit) {
      bullet.position = to;
      return { flying: true, events };
    }
    const { target, area, at } = hit;
    if (target.cover !== undefined) {
      events.push(damageCover(state, target.cover, { damage, fullHealth: content.covers.health }));
    }
    if (bullet.bounces === 0) return { flying: false, events };
    bullet.bounces--;
    const turn = bounceOff(from, to, area);
    const { velocity } = bullet;
    bullet.velocity = { x: velocity.x * turn.x, y: velocity.y * turn.y };
    bullet.position = { x: from.x + left.x * at, y: from.y + left.y * at };
    left = { x: left.x * (1 - at) * turn.x, y: left.y * (1 - at) * turn.y };
  }
}
