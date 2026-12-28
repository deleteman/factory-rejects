import { executionsFrom, MAX_EXECUTIONS, type PlannedProjectile } from '../chain/chain';
import { rotate, type Vector } from '../math/vector';
import type { BulletState, ShotState, SimulationState } from './simulation-state';

/** Empieza un disparo. Lo que salga al pegar o al matar cuenta para el mismo tope. */
export function openShot({ shots }: SimulationState, plan: PlannedProjectile[]): ShotState {
  const shot = { id: shots.nextId, plan, executionsLeft: MAX_EXECUTIONS };
  shots.nextId++;
  shots.active.push(shot);
  return shot;
}

/** Olvida los disparos a los que no les queda ningún tiro volando. */
export function closeShots({ shots, bullets }: SimulationState): void {
  const flying = new Set(bullets.map(({ shot }) => shot));
  shots.active = shots.active.filter(({ id }) => flying.has(id));
}

/** Hacia dónde sale cada proyectil: en abanico, parejo a los dos lados de donde se apunta. */
function fanOut(facing: Vector, count: number, degrees: number): Vector[] {
  if (count === 1) return [facing];
  return Array.from({ length: count }, (_shot, index) =>
    rotate(facing, degrees * (index / (count - 1) - 0.5)),
  );
}

interface Launch extends Pick<
  BulletState,
  'position' | 'height' | 'overCovers' | 'overPlatforms' | 'leaving'
> {
  shot: ShotState;
  /** Desde qué paso del plan. */
  step: number;
  /** Con largo 1. */
  facing: Vector;
  /** Los grados que abre el abanico. */
  fan: number;
}

/** Los tiros que salen juntos, si al disparo todavía le quedan ejecuciones. */
export function launch({ shot, step: first, facing, fan, ...origin }: Launch): BulletState[] {
  const steps = executionsFrom(shot.plan, first, shot.executionsLeft);
  shot.executionsLeft -= steps.length;
  const directions = fanOut(facing, steps.length, fan);
  return steps.flatMap((step, index) => {
    const projectile = shot.plan[step];
    const direction = directions[index];
    if (!projectile || !direction) return [];
    const { speed, damage, bounces } = projectile;
    return {
      ...origin,
      position: { ...origin.position },
      velocity: { x: direction.x * speed, y: direction.y * speed },
      ...{ damage, bounces, shot: shot.id, step },
    };
  });
}
