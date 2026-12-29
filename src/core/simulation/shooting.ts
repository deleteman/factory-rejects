import { bounceOff, entryInto, isInside } from '../collision/collision';
import type { BulletReach } from '../collision/room-solids';
import type { GameContent } from '../content/schemas';
import { vectorLength, type Vector } from '../math/vector';
import { TICKS_PER_SECOND } from '../simulation-constants';
import { firstHit, firstEnemy, grow, targetsNow } from './bullet-targets';
import { damageCover } from './covers';
import type { PlayerId } from './commands';
import type { SimulationEvent } from './events';
import { steer } from './homing';
import { corrode, damageEnemy, enemyTarget } from './enemies/enemy-damage';
import { bounceOffShield } from './enemies/shield';
import { puddleFrom } from './puddles/leave-puddle';
import { activeWeapon, buildOf, cooldownTicks } from './weapons/weapons';
import type {
  BulletState,
  EnemyState,
  HitSource,
  PlayerState,
  SimulationState,
} from './simulation-state';
import { closeShots, launch, openShot, planWith, releaseFrom } from './volley';

/**
 * Un límite técnico, no de balance. Con la Pistol, cuatro jugadores tirando de a cuatro sierras que
 * rebotan llegan a unas 150. Solo se llena con builds de 8 o más por tiro.
 */
export const MAX_BULLETS = 256;

/** Por encima de qué pasan sus tiros. En un salto desde el piso, solo de las plataformas. */
function reachOf({ motion, height }: PlayerState): BulletReach {
  const inTheAir = motion.type === 'airborne' || motion.type === 'falling';
  const fromAbove = (inTheAir ? motion.from : height) > 0;
  return { overCovers: fromAbove, overPlatforms: fromAbove || inTheAir };
}

/** Suma tiros. Si no entran, desaparecen los más viejos. */
export function addBullets(state: SimulationState, bullets: readonly BulletState[]): void {
  state.bullets = [...state.bullets, ...bullets].slice(-MAX_BULLETS);
}

/** Ejecuta la cadena hacia donde mira, si al arma le quedan tiros y ya pasó el tiempo del anterior. */
export function shoot(
  state: SimulationState,
  player: PlayerState,
  content: GameContent,
): SimulationEvent[] {
  const weapon = activeWeapon(player);
  if (!weapon || weapon.shots === 0 || weapon.cooldown > 0) return [];
  const { muzzleDistance, damageFactor, critChance } = content.chassis[player.active];
  weapon.shots--;
  weapon.cooldown = cooldownTicks(player.active, content);
  const { position, height, facing } = player;
  const plan = planWith(buildOf(player), damageFactor, content);
  const shot = openShot(state, { playerId: player.id, critChance, ignoresShields: false }, plan);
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
  return [{ type: 'weaponFired', playerId: player.id, chassis: player.active }, ...events];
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

function ownerOf({ shots }: SimulationState, { shot }: BulletState): PlayerId | null {
  return shots.active.find(({ id }) => id === shot)?.playerId ?? null;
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

function sourceOf(bullet: BulletState): HitSource {
  const { shot, step, height, overCovers, overPlatforms } = bullet;
  return { shot, step, height, overCovers, overPlatforms, facing: directionOf(bullet) };
}

/** Si ya terminó de atravesar al enemigo del que salió, le puede volver a pegar. */
function finishLeaving({ enemies }: SimulationState, bullet: BulletState, content: GameContent) {
  const enemy = enemies.alive.find(({ id }) => id === bullet.leaving);
  const area = enemy && grow(enemyTarget(enemy, bullet, content), bullet.radius);
  if (!area || !isInside(bullet.position, area)) bullet.leaving = null;
}

/** Le pega a ese enemigo, y ejecuta lo que sale al pegar. Un escudo no deja pasar el ácido. */
function hitEnemy(
  state: SimulationState,
  { bullet, enemy }: { bullet: BulletState; enemy: EnemyState },
  content: GameContent,
): { blocked: boolean; events: SimulationEvent[]; released: BulletState[] } {
  const { damage, knockback, corrosion } = bullet;
  const source = sourceOf(bullet);
  const { x, y } = source.facing;
  const push = knockback > 0 ? { x: x * knockback, y: y * knockback } : null;
  const by = state.shots.active.find(({ id }) => id === bullet.shot) ?? null;
  const puddle = by && puddleFrom(by, bullet.step);
  const blow = { damage, push, by, from: { x: -x, y: -y }, puddle };
  const { killed, blocked, events } = damageEnemy(state, enemy, blow, content);
  events.push(...impactOf(state, bullet));
  if (corrosion && !blocked) corrode(enemy, corrosion, source);
  const first = !bullet.hasHit;
  bullet.hasHit = true;
  const enemyWasHit = { enemy: enemy.id, killed, first, position: bullet.position };
  const next = releaseFrom(state, source, enemyWasHit, content);
  return { blocked, events: [...events, ...next.events], released: next.bullets };
}

/** Gasta un rebote contra ese escudo. Devuelve lo que le faltaba recorrer, para el otro lado. */
function leaveShield(bullet: BulletState, enemy: EnemyState, left: Vector): Vector {
  bullet.bounces--;
  bullet.hits = [];
  // De costado puede salir rozando el cuerpo: que no le pegue por adentro del escudo.
  bullet.leaving = enemy.id;
  bullet.velocity = bounceOffShield(bullet.velocity, enemy);
  return bounceOffShield(left, enemy);
}

/** Recorre esa distancia. Si rebota, lo que le faltaba lo hace para el otro lado. */
function moveBullet(
  state: SimulationState,
  { bullet, distance }: { bullet: BulletState; distance: Vector },
  content: GameContent,
): { flying: boolean; events: SimulationEvent[]; released: BulletState[] } {
  const events: SimulationEvent[] = [];
  const released: BulletState[] = [];
  let left = distance;
  // Cada vuelta gasta un rebote o atraviesa a otro enemigo, así que siempre termina.
  for (;;) {
    const from = bullet.position;
    const to = { x: from.x + left.x, y: from.y + left.y };
    const hit = firstHit(targetsNow(state, content, bullet), (area) => entryInto(from, to, area));
    const enemyHit = firstEnemy(state, bullet, to, content);
    if (enemyHit && (!hit || enemyHit.at < hit.at)) {
      const { enemy } = enemyHit.target;
      bullet.position = { x: from.x + left.x * enemyHit.at, y: from.y + left.y * enemyHit.at };
      const struck = hitEnemy(state, { bullet, enemy }, content);
      events.push(...struck.events);
      released.push(...struck.released);
      left = { x: left.x * (1 - enemyHit.at), y: left.y * (1 - enemyHit.at) };
      const goesOn = struck.blocked ? bullet.bounces > 0 : bullet.pierces;
      if (!goesOn) return { flying: false, events, released };
      if (struck.blocked) left = leaveShield(bullet, enemy, left);
      else bullet.hits.push(enemy.id);
      continue;
    }
    if (!hit) {
      bullet.position = to;
      finishLeaving(state, bullet, content);
      return { flying: true, events, released };
    }
    const { target, area, at } = hit;
    if (target.cover !== undefined) {
      const by = ownerOf(state, bullet);
      const { damage } = bullet;
      events.push(damageCover(state, { cover: target.cover, damage, by }, content));
    }
    bullet.position = { x: from.x + left.x * at, y: from.y + left.y * at };
    events.push(...impactOf(state, bullet));
    if (bullet.bounces === 0) return { flying: false, events, released };
    bullet.bounces--;
    // De vuelta, les puede pegar otra vez a los que ya atravesó.
    bullet.hits = [];
    const turn = bounceOff(from, to, area);
    const { velocity } = bullet;
    bullet.velocity = { x: velocity.x * turn.x, y: velocity.y * turn.y };
    left = { x: left.x * (1 - at) * turn.x, y: left.y * (1 - at) * turn.y };
  }
}
