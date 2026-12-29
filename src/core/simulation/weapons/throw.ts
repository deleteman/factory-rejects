import { entryInto } from '../../collision/collision';
import { bulletTargets, supportHeight } from '../../collision/room-solids';
import type { Room } from '../../content/room-schema';
import type { ChassisName, GameContent } from '../../content/schemas';
import { rotate, type Vector } from '../../math/vector';
import { distanceBetween } from '../../navigation/chase-field';
import { secondsToTicks } from '../../simulation-constants';
import { firstHit } from '../bullet-targets';
import { contentOf } from '../enemies/enemy-kind';
import type { SimulationEvent } from '../events';
import { addBullets } from '../shooting';
import type {
  PlayerState,
  EnemyState,
  SimulationState,
  ThrownWeaponState,
  WeaponState,
} from '../simulation-state';
import { launch, openShot, planWith } from '../volley';
import { releaseMarked } from './keep-piece';
import { activeWeapon, dropActive } from './weapons';

/** `rotate` es exacto en giros cortos: uno largo se hace de a pedazos. */
const SMALL_TURN = 15;

/** Tira la que tiene en la mano, y pasa a la próxima. */
export function throwActive(
  state: SimulationState,
  player: PlayerState,
  content: GameContent,
): SimulationEvent[] {
  const weapon = activeWeapon(player);
  if (!weapon) return [];
  const thrown = throwWeapon(state, { player, chassis: player.active, weapon }, content);
  dropActive(player);
  return [thrown];
}

/** Si apretar disparar la tira: ya gastó el último tiro, y pasó el tiempo de ese tiro. */
export function isSpent(player: PlayerState): boolean {
  const weapon = activeWeapon(player);
  return weapon?.shots === 0 && weapon.cooldown === 0;
}

/** Un arma sale volando hacia donde apunta. No la saca de su lugar. */
export function throwWeapon(
  state: SimulationState,
  { player, chassis, weapon }: { player: PlayerState; chassis: ChassisName; weapon: WeaponState },
  { throwing, players, room }: GameContent,
): SimulationEvent {
  const { position, facing } = player;
  const landing = {
    x: position.x + facing.x * throwing.distance,
    y: position.y + facing.y * throwing.distance,
  };
  const from = player.height + players.handHeight;
  state.thrown.push({
    ...{ playerId: player.id, chassis, pieces: [...weapon.pieces], slots: [...player.slots] },
    ...{ shots: weapon.shots, position: { ...position }, height: from, facing: { ...facing } },
    marked: weapon.marked,
    ...{ ticks: 0, from, to: topAt(room, landing, throwing.radius) },
  });
  return { type: 'weaponThrown', playerId: player.id, chassis };
}

/** Lo más alto que se puede pisar en ese punto. */
function topAt(room: Room, position: Vector, radius: number): number {
  return supportHeight(room, position, { radius, height: Number.MAX_VALUE });
}

/** `content` trae la sala como está ahora, sin las coberturas rotas. */
export function advanceThrown(state: SimulationState, content: GameContent): SimulationEvent[] {
  const events: SimulationEvent[] = [];
  const { thrown } = state;
  state.thrown = [];
  for (const weapon of thrown) {
    const landedAt = flyOneStep(state, weapon, content);
    if (landedAt === null) state.thrown.push(weapon);
    else {
      events.push(...explodeWeapon(state, { weapon, height: landedAt }, content));
      releaseMarked(state, { weapon, height: landedAt });
    }
  }
  return events;
}

/** Avanza un paso. Si llegó, o tocó una pared o un enemigo, devuelve a qué altura explota. */
function flyOneStep(
  { enemies }: SimulationState,
  weapon: ThrownWeaponState,
  content: GameContent,
): number | null {
  const { throwing, room, players } = content;
  const { distance, duration, arc, radius } = throwing;
  const { position: from, facing } = weapon;
  const total = secondsToTicks(duration);
  const length = distance / total;
  const to = { x: from.x + facing.x * length, y: from.y + facing.y * length };
  // Pasa por encima de todo, menos de las paredes y los bordes de la sala.
  const reach = { overCovers: true, overPlatforms: true, handHeight: players.handHeight };
  const wall = firstHit(bulletTargets(room, reach), (area) => entryInto(from, to, area));
  const part = wall?.at ?? 1;
  weapon.position = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
  weapon.ticks++;
  const progress = weapon.ticks / total;
  weapon.height =
    weapon.from + (weapon.to - weapon.from) * progress + 4 * arc * progress * (1 - progress);
  const touched = touchedEnemy(
    enemies.alive,
    weapon.position,
    (enemy) => radius + contentOf(enemy, content).bodyRadius,
  );
  if (touched) return touched.height;
  return wall || progress >= 1 ? topAt(room, weapon.position, radius) : null;
}

/** El más cercano de los que alcanza. */
function touchedEnemy(
  enemies: readonly EnemyState[],
  position: Vector,
  reachOf: (enemy: EnemyState) => number,
): EnemyState | null {
  let nearest: EnemyState | null = null;
  let distance = Infinity;
  for (const enemy of enemies) {
    const away = distanceBetween(enemy.position, position);
    if (away >= distance || away >= reachOf(enemy)) continue;
    nearest = enemy;
    distance = away;
  }
  return nearest;
}

/**
 * Ejecuta la cadena varias veces, en círculo. Cada una vale siempre lo mismo, y lo que cambia con
 * los tiros que le quedaban es cuántas son: una, por lo menos.
 */
function explodeWeapon(
  state: SimulationState,
  { weapon, height }: { weapon: ThrownWeaponState; height: number },
  content: GameContent,
): SimulationEvent[] {
  const { playerId, chassis, pieces, slots, position } = weapon;
  const { damageShare, executions: most } = content.throwing;
  const { shots: full, damageFactor, critChance } = content.chassis[chassis];
  const executions = Math.max(1, Math.round((most * weapon.shots) / full));
  const factor = (damageFactor * damageShare * full) / most;
  const plan = planWith({ slots, weapon: pieces }, factor, content);
  const events: SimulationEvent[] = [
    { type: 'weaponExploded', playerId, chassis, executions, position: { ...position }, height },
  ];
  const reach = { overCovers: height > 0, overPlatforms: height > 0 };
  let { facing } = weapon;
  for (let execution = 0; execution < executions; execution++) {
    const shot = openShot(state, { playerId, critChance }, plan);
    const origin = { position, height, facing, leaving: null, ...reach };
    const {
      bullets,
      released,
      events: happened,
    } = launch(state, { shot, step: 0, ...origin }, content);
    addBullets(state, [...bullets, ...released]);
    events.push(...happened);
    facing = turn(facing, 360 / executions);
  }
  return events;
}

function turn(facing: Vector, degrees: number): Vector {
  const parts = Math.ceil(degrees / SMALL_TURN);
  let turned = facing;
  for (let part = 0; part < parts; part++) turned = rotate(turned, degrees / parts);
  return turned;
}
