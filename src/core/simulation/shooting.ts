import { planChain } from '../chain/chain';
import { bounceOff, entryInto, type Rect } from '../collision/collision';
import { bulletTargets, type BulletReach } from '../collision/room-solids';
import type { GameContent } from '../content/schemas';
import { rotate, vectorLength, type Vector } from '../math/vector';
import { nextRandom } from '../random/random';
import { TICKS_PER_SECOND } from '../simulation-constants';
import { damageCover } from './covers';
import type { SimulationEvent } from './events';
import { damageRat, ratTarget } from './rats/rat-damage';
import type { BulletState, PlayerState, RatState, SimulationState } from './simulation-state';
import { closeShots, launch, openShot } from './volley';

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

function isInside({ x, y }: Vector, area: Rect): boolean {
  return x > area.x && x < area.x + area.width && y > area.y && y < area.y + area.height;
}

/** A diferencia de una caja, a una Rat que ya está encima del arma también le pega. */
function entryIntoBody({ from, to }: Path, area: Rect): number | null {
  return isInside(from, area) ? 0 : entryInto(from, to, area);
}

function firstRat(
  { rats }: SimulationState,
  bullet: BulletState,
  to: Vector,
  content: GameContent,
) {
  const path = { from: bullet.position, to };
  const targets = rats.alive
    .filter(({ id }) => id !== bullet.leaving)
    .map((rat) => ({ rat, areas: [ratTarget(rat, bullet, content)] }));
  return firstHit(targets, (area) => entryIntoBody(path, area));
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
  const bullets = launch({
    ...{ shot: openShot(state, planChain(player.build, content)), step: 0 },
    ...{ position, height, facing, fan: content.chain.fan, leaving: null },
    ...reachOf(player),
  });
  // Pegado a una caja, la punta del arma queda del otro lado: el clavo le pega antes de salir.
  return moveAll(state, { bullets, distance: muzzleDistance }, content);
}

/** Mueve los clavos un paso y saca los que se terminaron. */
export function advanceBullets(state: SimulationState, content: GameContent): SimulationEvent[] {
  const { bullets } = state;
  state.bullets = [];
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

/** Si ese golpe cumple sus disparadores, saca lo que sigue en la cadena, una vez por cada uno. */
function release(
  state: SimulationState,
  { bullet, rat, killed }: { bullet: BulletState; rat: RatState; killed: boolean },
  { chain }: GameContent,
): BulletState[] {
  const shot = state.shots.active.find(({ id }) => id === bullet.shot);
  if (!shot) return [];
  const triggers = shot.plan[bullet.step]?.triggers ?? [];
  const { position, height, overCovers, overPlatforms, velocity } = bullet;
  const speed = vectorLength(velocity);
  const ahead = { x: velocity.x / speed, y: velocity.y / speed };
  return triggers.flatMap((on) => {
    if (on === 'kill' && !killed) return [];
    const side = nextRandom(state.random) < 0.5 ? -1 : 1;
    return launch({
      ...{ shot, step: bullet.step + 1, facing: rotate(ahead, side * chain.hitTurn) },
      ...{ position, height, overCovers, overPlatforms, fan: chain.fan, leaving: rat.id },
    });
  });
}

/** Si ya terminó de atravesar a la Rat de la que salió, le puede volver a pegar. */
function finishLeaving({ rats }: SimulationState, bullet: BulletState, content: GameContent) {
  const rat = rats.alive.find(({ id }) => id === bullet.leaving);
  if (!rat || !isInside(bullet.position, ratTarget(rat, bullet, content))) bullet.leaving = null;
}

/** Recorre esa distancia. Si rebota, lo que le faltaba lo hace para el otro lado. */
function moveBullet(
  state: SimulationState,
  { bullet, distance }: { bullet: BulletState; distance: Vector },
  content: GameContent,
): { flying: boolean; events: SimulationEvent[]; released: BulletState[] } {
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
      const { rat } = ratHit.target;
      bullet.position = { x: from.x + left.x * ratHit.at, y: from.y + left.y * ratHit.at };
      const event = damageRat(state, rat, damage);
      events.push(event);
      const killed = event.type === 'ratKilled';
      return { flying: false, events, released: release(state, { bullet, rat, killed }, content) };
    }
    if (!hit) {
      bullet.position = to;
      finishLeaving(state, bullet, content);
      return { flying: true, events, released: [] };
    }
    const { target, area, at } = hit;
    if (target.cover !== undefined) {
      events.push(damageCover(state, target.cover, { damage, fullHealth: content.covers.health }));
    }
    if (bullet.bounces === 0) return { flying: false, events, released: [] };
    bullet.bounces--;
    const turn = bounceOff(from, to, area);
    const { velocity } = bullet;
    bullet.velocity = { x: velocity.x * turn.x, y: velocity.y * turn.y };
    bullet.position = { x: from.x + left.x * at, y: from.y + left.y * at };
    left = { x: left.x * (1 - at) * turn.x, y: left.y * (1 - at) * turn.y };
  }
}
