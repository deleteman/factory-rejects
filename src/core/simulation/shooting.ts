import { planChain } from '../chain/chain';
import { bounceOff, entryInto } from '../collision/collision';
import type { BulletReach } from '../collision/room-solids';
import type { GameContent } from '../content/schemas';
import { vectorLength, type Vector } from '../math/vector';
import { TICKS_PER_SECOND } from '../simulation-constants';
import { firstHit, firstRat, grow, isInside, targetsNow } from './bullet-targets';
import { damageCover } from './covers';
import type { SimulationEvent } from './events';
import type { RatHit } from './explosions';
import { steer } from './homing';
import { damageRat, ratTarget } from './rats/rat-damage';
import type { BulletState, PlayerState, SimulationState } from './simulation-state';
import { closeShots, launch, openShot, release } from './volley';

/** Un límite técnico, no de balance: cuatro jugadores tirando de a cuatro clavos no llegan a 100. */
export const MAX_BULLETS = 256;

/** Por encima de qué pasan sus tiros. En un salto desde el piso, solo de las plataformas. */
function reachOf({ motion, height }: PlayerState): BulletReach {
  const inTheAir = motion.type === 'airborne' || motion.type === 'falling';
  const fromAbove = (inTheAir ? motion.from : height) > 0;
  return { overCovers: fromAbove, overPlatforms: fromAbove || inTheAir };
}

/** Suma tiros. Si no entran, desaparecen los más viejos. */
function addBullets(state: SimulationState, bullets: readonly BulletState[]): void {
  state.bullets = [...state.bullets, ...bullets].slice(-MAX_BULLETS);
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
  const { position, height, facing } = player;
  const shot = openShot(state, player.id, planChain(player.build, content));
  const muzzle = { x: facing.x * muzzleDistance, y: facing.y * muzzleDistance };
  const origin = { position, height, facing, leaving: null, ...reachOf(player) };
  const blastAt = reachablePoint(state, { ...origin, distance: muzzle }, content);
  const { bullets, released, events } = launch(
    state,
    { shot, step: 0, ...origin, blastAt },
    content,
  );
  // Pegado a una caja, la punta del arma queda del otro lado: el clavo le pega antes de salir.
  events.push(...moveAll(state, { bullets, distance: muzzleDistance }, content));
  addBullets(state, released);
  return events;
}

/** El final de ese camino, o donde algo de la sala lo corta. */
function reachablePoint(
  state: SimulationState,
  { position, distance, ...reach }: BulletReach & { position: Vector; distance: Vector },
  content: GameContent,
): Vector {
  const to = { x: position.x + distance.x, y: position.y + distance.y };
  const at = firstHit(targetsNow(state, content, reach), (area) =>
    entryInto(position, to, area),
  )?.at;
  if (at === undefined) return to;
  return { x: position.x + distance.x * at, y: position.y + distance.y * at };
}

/** Mueve los clavos un paso y saca los que se terminaron. */
export function advanceBullets(state: SimulationState, content: GameContent): SimulationEvent[] {
  const { bullets } = state;
  state.bullets = [];
  for (const bullet of bullets) steer(state, bullet, content);
  const events = moveAll(state, { bullets }, content);
  closeShots(state);
  return events;
}

/**
 * Mueve esos tiros, y suma a la partida los que siguen volando y los que salieron de un golpe, que
 * se mueven recién en el próximo paso. Sin una distancia, avanzan lo que les toca en un paso.
 */
function moveAll(
  state: SimulationState,
  { bullets, distance }: { bullets: readonly BulletState[]; distance?: number },
  content: GameContent,
): SimulationEvent[] {
  const events: SimulationEvent[] = [];
  const flying: BulletState[] = [];
  const released: BulletState[] = [];
  for (const bullet of bullets) {
    const { x, y } = bullet.velocity;
    const time = distance === undefined ? 1 / TICKS_PER_SECOND : distance / vectorLength({ x, y });
    const moved = moveBullet(state, { bullet, distance: { x: x * time, y: y * time } }, content);
    events.push(...moved.events);
    if (moved.flying) flying.push(bullet);
    released.push(...moved.released);
  }
  addBullets(state, [...flying, ...released]);
  return events;
}

function directionOf({ velocity: { x, y } }: BulletState): Vector {
  const speed = vectorLength({ x, y });
  return { x: x / speed, y: y / speed };
}

/** El aviso de que ese tiro pegó donde está ahora. */
function impactOf({ shots }: SimulationState, bullet: BulletState): SimulationEvent[] {
  const { position, height, shot, step } = bullet;
  const planned = shots.active.find(({ id }) => id === shot)?.plan[step];
  if (!planned) return [];
  const { piece, sizeFactor: size } = planned;
  return [{ type: 'bulletHit', piece, position: { ...position }, height, size }];
}

/** Lo que sigue en la cadena, si ese golpe cumple alguno de sus disparadores. */
function releaseFrom(
  state: SimulationState,
  bullet: BulletState,
  hit: RatHit,
  content: GameContent,
) {
  const shot = state.shots.active.find(({ id }) => id === bullet.shot);
  if (!shot) return { bullets: [], events: [] };
  const { step, position, height, overCovers, overPlatforms } = bullet;
  const facing = directionOf(bullet);
  const origin = { position, height, overCovers, overPlatforms, leaving: null };
  return release(state, { shot, step, facing, ...origin, hits: [hit] }, content);
}

/** Si ya terminó de atravesar a la Rat de la que salió, le puede volver a pegar. */
function finishLeaving({ rats }: SimulationState, bullet: BulletState, content: GameContent) {
  const rat = rats.alive.find(({ id }) => id === bullet.leaving);
  const area = rat && grow(ratTarget(rat, bullet, content), bullet.radius);
  if (!area || !isInside(bullet.position, area)) bullet.leaving = null;
}

/** Recorre esa distancia. Si rebota, lo que le faltaba lo hace para el otro lado. */
function moveBullet(
  state: SimulationState,
  { bullet, distance }: { bullet: BulletState; distance: Vector },
  content: GameContent,
): { flying: boolean; events: SimulationEvent[]; released: BulletState[] } {
  const { damage, knockback } = bullet;
  const events: SimulationEvent[] = [];
  const released: BulletState[] = [];
  let left = distance;
  // Cada vuelta gasta un rebote o atraviesa a otra Rat, así que siempre termina.
  for (;;) {
    const from = bullet.position;
    const to = { x: from.x + left.x, y: from.y + left.y };
    const hit = firstHit(targetsNow(state, content, bullet), (area) => entryInto(from, to, area));
    const ratHit = firstRat(state, bullet, to, content);
    if (ratHit && (!hit || ratHit.at < hit.at)) {
      const { rat } = ratHit.target;
      bullet.position = { x: from.x + left.x * ratHit.at, y: from.y + left.y * ratHit.at };
      const { x, y } = directionOf(bullet);
      const push = knockback > 0 ? { x: x * knockback, y: y * knockback } : null;
      const event = damageRat(state, rat, { damage, push });
      events.push(event, ...impactOf(state, bullet));
      const killed = event.type === 'ratKilled';
      const first = !bullet.hasHit;
      bullet.hasHit = true;
      const ratWasHit = { rat: rat.id, killed, first, position: bullet.position };
      const next = releaseFrom(state, bullet, ratWasHit, content);
      events.push(...next.events);
      released.push(...next.bullets);
      if (!bullet.pierces) return { flying: false, events, released };
      bullet.hits.push(rat.id);
      left = { x: left.x * (1 - ratHit.at), y: left.y * (1 - ratHit.at) };
      continue;
    }
    if (!hit) {
      bullet.position = to;
      finishLeaving(state, bullet, content);
      return { flying: true, events, released };
    }
    const { target, area, at } = hit;
    if (target.cover !== undefined) {
      events.push(damageCover(state, { cover: target.cover, damage }, content));
    }
    bullet.position = { x: from.x + left.x * at, y: from.y + left.y * at };
    events.push(...impactOf(state, bullet));
    if (bullet.bounces === 0) return { flying: false, events, released };
    bullet.bounces--;
    // De vuelta, les puede pegar otra vez a las que ya atravesó.
    bullet.hits = [];
    const turn = bounceOff(from, to, area);
    const { velocity } = bullet;
    bullet.velocity = { x: velocity.x * turn.x, y: velocity.y * turn.y };
    left = { x: left.x * (1 - at) * turn.x, y: left.y * (1 - at) * turn.y };
  }
}
