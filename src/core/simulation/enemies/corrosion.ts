import type { GameContent } from '../../content/schemas';
import { TICKS_PER_SECOND } from '../../simulation-constants';
import type { SimulationEvent } from '../events';
import { middleOf } from '../explosions';
import { puddleFrom } from '../puddles/leave-puddle';
import { addBullets } from '../shooting';
import type { SimulationState } from '../simulation-state';
import { releaseFrom } from '../volley';
import { damageEnemy, enemyTarget } from './enemy-damage';

/** Los enemigos con ácido pierden vida cada segundo. Si alguno muere así, es una baja de quien le tiró. */
export function advanceCorrosion(state: SimulationState, content: GameContent): SimulationEvent[] {
  const events: SimulationEvent[] = [];
  for (const enemy of [...state.enemies.alive]) {
    const { corrosion } = enemy;
    if (!corrosion || --corrosion.nextBite > 0) continue;
    corrosion.nextBite = TICKS_PER_SECOND;
    corrosion.bitesLeft--;
    if (corrosion.bitesLeft === 0) enemy.corrosion = null;
    const { damage, source } = corrosion;
    const shot = state.shots.active.find(({ id }) => id === source.shot);
    const by = shot ? { playerId: shot.playerId, critChance: 0, ignoresShields: true } : null;
    // Con la última mordida ya no está corroído: se lo dice el golpe.
    const puddle = shot ? puddleFrom(shot, source.step) : null;
    const { killed, events: hurt } = damageEnemy(
      state,
      enemy,
      { damage, push: null, by, from: null, puddle },
      content,
    );
    events.push(...hurt);
    if (!killed) continue;
    const position = middleOf(enemyTarget(enemy, source, content));
    // El golpe ya fue antes: On Hit no vuelve a actuar.
    const hit = { enemy: enemy.id, killed: true, first: false, position };
    const next = releaseFrom(state, source, hit, content);
    events.push(...next.events);
    addBullets(state, next.bullets);
  }
  return events;
}
