import type { Rect } from '../../collision/collision';
import { supportHeight } from '../../collision/room-solids';
import type { CorrosionContent, GameContent } from '../../content/schemas';
import type { Vector } from '../../math/vector';
import { distanceBetween } from '../../navigation/chase-field';
import { TICKS_PER_SECOND } from '../../simulation-constants';
import type { SimulationEvent } from '../events';
import type {
  BulletState,
  HitSource,
  PlayerState,
  RatState,
  SimulationState,
} from '../simulation-state';

/**
 * Dónde le pega un tiro: donde se la ve en la pantalla. El tiro choca con su punto del piso, así que
 * la silueta se corre lo que el tiro vuela más arriba que ese punto.
 */
export function ratTarget(
  { position, height }: RatState,
  bullet: Pick<BulletState, 'height'>,
  { enemies, players }: GameContent,
): Rect {
  const { body } = enemies.rat;
  const feet = position.y - height + bullet.height + players.handHeight;
  return { x: position.x - body.width / 2, y: feet - body.height, ...body };
}

function killRat({ rats }: SimulationState, rat: RatState, cause: 'shot' | 'crushed') {
  rats.alive = rats.alive.filter((other) => other !== rat);
  const { id, position, height } = rat;
  return { type: 'ratKilled', rat: id, position: { ...position }, height, cause } as const;
}

/** `push` es cuánto y hacia dónde la corre, si queda viva. */
export function damageRat(
  state: SimulationState,
  rat: RatState,
  { damage, push }: { damage: number; push: Vector | null },
): SimulationEvent {
  rat.health -= damage;
  if (push) rat.push = push;
  return rat.health > 0 ? { type: 'ratHit', rat: rat.id } : killRat(state, rat, 'shot');
}

/**
 * No se acumula: otro golpe vuelve a contar los segundos y vale el más fuerte. La próxima mordida no
 * se atrasa: si no, a quien le pegan seguido no le haría nada.
 */
export function corrode(
  rat: RatState,
  { damage, duration }: CorrosionContent,
  source: HitSource,
): void {
  rat.corrosion = {
    damage: Math.max(damage, rat.corrosion?.damage ?? 0),
    bitesLeft: Math.max(duration, rat.corrosion?.bitesLeft ?? 0),
    nextBite: rat.corrosion?.nextBite ?? TICKS_PER_SECOND,
    source,
  };
}

/**
 * Aplasta a las que tiene justo debajo un jugador que viene cayendo. Si algo lo sostiene antes de
 * llegar a ellas, como el borde de una plataforma, se salvan.
 */
export function crushRats(
  state: SimulationState,
  player: PlayerState,
  { room, players, enemies }: GameContent,
): SimulationEvent[] {
  const { rat: ratContent } = enemies;
  const { position, height } = player;
  const support = supportHeight(room, position, { radius: players.bodyRadius, height });
  const reach = players.bodyRadius + ratContent.bodyRadius;
  return state.rats.alive
    .filter((rat) => {
      const above = height - rat.height;
      const falling = support <= rat.height && above >= 0 && above < ratContent.body.height;
      return falling && distanceBetween(rat.position, position) < reach;
    })
    .map((rat) => killRat(state, rat, 'crushed'));
}
