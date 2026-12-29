import {
  executionsFrom,
  MAX_EXECUTIONS,
  planChain,
  type Build,
  type PlannedProjectile,
} from '../chain/chain';
import type { GameContent } from '../content/schemas';
import { rotate, type Vector } from '../math/vector';
import { nextRandom } from '../random/random';
import type { Attacker } from './enemies/enemy-damage';
import type { SimulationEvent } from './events';
import { explode, type EnemyHit } from './explosions';
import type { BulletState, HitSource, ShotState, SimulationState } from './simulation-state';

type FlyingPlan = Extract<PlannedProjectile, { type: 'projectile' }>;

/** La cadena de esa build, con todo su daño multiplicado. */
export function planWith(build: Build, factor: number, content: GameContent): PlannedProjectile[] {
  return planChain(build, content).map((planned) => ({
    ...planned,
    damageFactor: planned.damageFactor * factor,
  }));
}

/** Empieza un disparo. Lo que salga al pegar o al matar cuenta para el mismo tope. */
export function openShot(
  { shots }: SimulationState,
  { playerId, critChance, ignoresShields }: Attacker,
  plan: PlannedProjectile[],
): ShotState {
  const shot = {
    ...{ id: shots.nextId, playerId, critChance, ignoresShields, plan },
    executionsLeft: MAX_EXECUTIONS,
  };
  shots.nextId++;
  shots.active.push(shot);
  return shot;
}

/** Olvida los disparos a los que no les queda ningún tiro volando, ni ácido en ningún enemigo. */
export function closeShots({ shots, bullets, enemies }: SimulationState): void {
  const pending = new Set(bullets.map(({ shot }) => shot));
  for (const { corrosion } of enemies.alive) if (corrosion) pending.add(corrosion.source.shot);
  shots.active = shots.active.filter(({ id }) => pending.has(id));
}

/** Giant también hace más fuerte lo que queda después del golpe. */
function corrosionOf({ corrosion, damageFactor }: FlyingPlan): BulletState['corrosion'] {
  return corrosion ? { ...corrosion, damage: corrosion.damage * damageFactor } : null;
}

/** Hacia dónde sale cada proyectil: en abanico, parejo a los dos lados de donde se apunta. */
function fanOut(facing: Vector, count: number, degrees: number): Vector[] {
  if (count === 1) return [facing];
  return Array.from({ length: count }, (_shot, index) =>
    rotate(facing, degrees * (index / (count - 1) - 0.5)),
  );
}

/** Desde dónde y hacia dónde se ejecuta una parte de la cadena. */
interface Launch extends Pick<
  BulletState,
  'position' | 'height' | 'overCovers' | 'overPlatforms' | 'leaving'
> {
  shot: ShotState;
  /** Desde qué paso del plan. */
  step: number;
  /** Con largo 1. */
  facing: Vector;
  /** Solo al disparar: la punta del arma, donde estallan las explosiones. Si no, es en `position`. */
  blastAt?: Vector;
}

interface Launched {
  /** Los que salieron de acá. */
  bullets: BulletState[];
  /** Los que soltaron las explosiones, al pegar o al matar. */
  released: BulletState[];
  events: SimulationEvent[];
}

/** Ejecuta lo que sale junto, si al disparo todavía le quedan ejecuciones. */
export function launch(
  state: SimulationState,
  { shot, step: first, facing, blastAt, ...origin }: Launch,
  content: GameContent,
): Launched {
  const steps = executionsFrom(shot.plan, first, shot.executionsLeft);
  shot.executionsLeft -= steps.length;
  const launched: Launched = { bullets: [], released: [], events: [] };
  const flying: { step: number; projectile: FlyingPlan }[] = [];
  for (const step of steps) {
    const planned = shot.plan[step];
    if (planned?.type === 'projectile') flying.push({ step, projectile: planned });
    if (planned?.type !== 'explosion') continue;
    const { push, knockback } = planned;
    const position = blastAt ?? origin.position;
    const damage = planned.damage * planned.damageFactor;
    const radius = planned.radius * planned.sizeFactor;
    const explosion = { position, height: origin.height, damage, radius, push, knockback };
    const { events, hits } = explode(
      state,
      { ...explosion, by: shot, muzzleOf: blastAt && shot.playerId },
      content,
    );
    const next = release(state, { ...origin, shot, step, facing, hits }, content);
    launched.events.push(...events, ...next.events);
    launched.released.push(...next.bullets);
  }
  // Las explosiones no abren el abanico: estallan en el lugar.
  const directions = fanOut(facing, flying.length, content.chain.fan);
  launched.bullets = flying.map(({ step, projectile }, index) => {
    const direction = directions[index] ?? facing;
    const { speed, bounces, knockback, homingRange, homingTurn } = projectile;
    return {
      ...origin,
      position: { ...origin.position },
      velocity: { x: direction.x * speed, y: direction.y * speed },
      damage: projectile.damage * projectile.damageFactor,
      radius: projectile.radius * projectile.sizeFactor,
      pierces: projectile.pierces === true,
      corrosion: corrosionOf(projectile),
      hits: [],
      hasHit: false,
      ...{ bounces, knockback, homingRange, homingTurn, shot: shot.id, step },
    };
  });
  return launched;
}

/**
 * Si esos golpes cumplen los disparadores de ese paso, ejecuta lo que sigue en la cadena desde donde
 * pegaron. On Hit actúa una vez, con el primero, y On Kill con cada baja.
 */
function release(
  state: SimulationState,
  { step, facing, hits, shot, ...origin }: Launch & { hits: readonly EnemyHit[] },
  content: GameContent,
): { bullets: BulletState[]; events: SimulationEvent[] } {
  const bullets: BulletState[] = [];
  const events: SimulationEvent[] = [];
  for (const on of shot.plan[step]?.triggers ?? []) {
    const matching = hits.filter(({ first, killed }) => (on === 'hit' ? first : killed));
    for (const { enemy, position } of matching) {
      const side = nextRandom(state.random) < 0.5 ? -1 : 1;
      const turned = rotate(facing, side * content.chain.hitTurn);
      const next = { ...origin, shot, step: step + 1, facing: turned, position, leaving: enemy };
      const launched = launch(state, next, content);
      bullets.push(...launched.bullets, ...launched.released);
      events.push(...launched.events);
    }
  }
  return { bullets, events };
}

/** Lo mismo, para el golpe de un tiro. */
export function releaseFrom(
  state: SimulationState,
  { shot: id, ...source }: HitSource,
  hit: EnemyHit,
  content: GameContent,
): { bullets: BulletState[]; events: SimulationEvent[] } {
  const shot = state.shots.active.find((candidate) => candidate.id === id);
  if (!shot) return { bullets: [], events: [] };
  const origin = { ...source, position: hit.position, leaving: null };
  return release(state, { ...origin, shot, hits: [hit] }, content);
}
