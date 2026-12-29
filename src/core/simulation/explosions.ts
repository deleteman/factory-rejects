import { overlaps, type Rect } from '../collision/collision';
import { bulletTargets } from '../collision/room-solids';
import { clamp, type Vector } from '../math/vector';
import type { GameContent } from '../content/schemas';
import { distanceBetween } from '../navigation/chase-field';
import { damageCover, isBroken } from './covers';
import type { PlayerId } from './commands';
import type { SimulationEvent } from './events';
import { standing } from './health';
import { pushAway } from './push';
import { damageEnemy, enemyTarget, type Attacker } from './enemies/enemy-damage';
import { contentOf } from './enemies/enemy-kind';
import type { SimulationState } from './simulation-state';

interface Explosion {
  /** Como en un tiro: el punto del piso que tiene debajo, y la altura desde la que se disparó. */
  position: Vector;
  height: number;
  damage: number;
  radius: number;
  /** Cuánto corre a los jugadores que alcanza. */
  push: number;
  /** Cuánto más corre a los enemigos que alcanza, además de lo que se corre cada tipo. */
  knockback: number;
  /** `null` si no es de nadie. */
  by: Attacker | null;
  /** La de un barril empuja a todos. Las demás, a todos menos a quien la causó. */
  barrel?: boolean;
  /** Si estalla en la punta de un arma, de quién. */
  muzzleOf?: PlayerId | undefined;
}

/** Un enemigo al que le pegó algo de la cadena. */
export interface EnemyHit {
  enemy: number;
  killed: boolean;
  /** Si es el primero al que le pega ese tiro o esa explosión. */
  first: boolean;
  /** Dónde estaba, contado igual que la posición de un tiro. */
  position: Vector;
}

export function middleOf({ x, y, width, height }: Rect): Vector {
  return { x: x + width / 2, y: y + height / 2 };
}

function distanceTo({ x, y }: Vector, area: Rect): number {
  const nearest = {
    x: clamp(x, area.x, area.x + area.width),
    y: clamp(y, area.y, area.y + area.height),
  };
  return distanceBetween({ x, y }, nearest);
}

function explosionAt({
  position,
  height,
  radius,
  muzzleOf,
}: Pick<Explosion, 'position' | 'height' | 'radius' | 'muzzleOf'>): SimulationEvent {
  const explosion = { type: 'explosion', position: { ...position }, height, radius } as const;
  return muzzleOf === undefined ? explosion : { ...explosion, muzzleOf };
}

/**
 * Daña a los enemigos y a las coberturas que alcanza, donde se los ve en la pantalla, y empuja a los
 * jugadores sin dañarlos. Nada le hace de escudo a otra cosa. Devuelve los enemigos del más cercano al
 * más lejano.
 */
export function explode(
  state: SimulationState,
  { position, height, damage, radius, push, knockback, by, barrel = false, muzzleOf }: Explosion,
  content: GameContent,
): { events: SimulationEvent[]; hits: EnemyHit[] } {
  const { players, room } = content;
  const owner = by?.playerId ?? null;
  const events: SimulationEvent[] = [explosionAt({ position, height, radius, muzzleOf })];
  const reached = state.enemies.alive
    .map((enemy) => {
      const area = enemyTarget(enemy, { height }, content);
      return { enemy, position: middleOf(area), distance: distanceTo(position, area) };
    })
    .filter(({ distance }) => distance < radius)
    .sort((one, other) => one.distance - other.distance);
  const hits = reached.map(({ enemy, position: middle }, index) => {
    const pushed = contentOf(enemy, content).blastPush + knockback;
    const away = pushed > 0 ? pushAway(position, middle, pushed) : null;
    // De qué lado estalló se mide en el piso, como hacia dónde mira.
    const from = {
      x: position.x - enemy.position.x,
      y: position.y - height - (enemy.position.y - enemy.height),
    };
    const blow = { damage, push: away, by, from, puddle: null, barrel };
    const { killed, events: hurt } = damageEnemy(state, enemy, blow, content);
    events.push(...hurt);
    return { enemy: enemy.id, killed, first: index === 0, position: middle };
  });
  // Lo que sigue se mide en el piso: ahí, el centro está debajo de donde se lo ve.
  const center = { x: position.x, y: position.y - height };
  const reach = { overCovers: false, overPlatforms: true, handHeight: players.handHeight };
  for (const { cover, areas } of bulletTargets(room, reach)) {
    if (cover === undefined || isBroken(state, cover)) continue;
    if (!areas.some((area) => overlaps(center, radius, area))) continue;
    events.push(damageCover(state, { cover, damage, by: owner }, content));
  }
  for (const player of standing(state.players)) {
    const seen = { x: player.position.x, y: player.position.y - player.height };
    if (!barrel && player.id === owner) continue;
    if (distanceBetween(center, seen) >= radius + players.bodyRadius) continue;
    player.push = pushAway(center, seen, push);
  }
  return { events, hits };
}
