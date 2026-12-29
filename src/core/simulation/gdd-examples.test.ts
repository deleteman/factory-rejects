import { describe, expect, it } from 'vitest';
import { ratAt, shooter } from './test-shooter';

/** Los slots fijos del ejemplo “Una tirada cambia la base de todas tus armas”, del GDD. */
const BEFORE = ['double', 'bounce', 'magnet'];
const AFTER = ['double', 'bounce', 'onHit'];
const REPEATED = { bounces: 0, homingRange: 0 };

/** Dispara una vez. `hitRat` sigue hasta el paso en que pega el primer tiro. */
function fireOnce(slots: string[], weapon: string[]) {
  const game = shooter({ slots, weapon });
  const { state, events, step, fire } = game;
  state.enemies.alive = [ratAt(0, 220, 1000)];
  events.length = 0;
  fire();
  const isHit = () => events.some(({ type }) => type === 'enemyHit');
  const hitRat = () => {
    for (let tick = 0; tick < 30 && !isHit(); tick++) step();
    // Los dos del abanico pueden pegar con un paso de diferencia.
    step(2);
  };
  const explosions = () => events.filter(({ type }) => type === 'explosion').length;
  return { ...game, hitRat, explosions };
}

describe('el ejemplo del GDD: qué dispara cada arma antes y después de la tirada', () => {
  it.each([
    ['Pistol', ['saw'], { velocity: 430, pierces: true }],
    ['SMG', ['acid', 'blast'], { velocity: 520, pierces: false }],
    ['Cannon', ['nail', 'onHit', 'blast'], { velocity: 600, pierces: false }],
  ])('antes, con Magnet, %s saca dos que rebotan y persiguen', (_name, weapon, expected) => {
    const { state } = fireOnce(BEFORE, weapon);
    expect(state.bullets).toHaveLength(2);
    for (const { velocity, pierces, bounces, homingRange } of state.bullets) {
      expect(Math.sqrt(velocity.x ** 2 + velocity.y ** 2)).toBeCloseTo(expected.velocity, 6);
      expect({ pierces, bounces, homingRange }).toEqual({
        pierces: expected.pierces,
        ...{ bounces: 3, homingRange: 160 },
      });
    }
  });

  it('Pistol después, con On Hit: cada sierra suelta otra al pegar', () => {
    const { state, hitRat } = fireOnce(AFTER, ['saw']);
    expect(state.bullets).toMatchObject([{ bounces: 3 }, { bounces: 3 }]);
    hitRat();
    expect(state.bullets.filter(({ bounces }) => bounces === 3)).toHaveLength(2);
    expect(state.bullets.filter(({ bounces }) => bounces === 0)).toMatchObject([
      { ...REPEATED, pierces: true },
      { ...REPEATED, pierces: true },
    ]);
  });

  it('SMG antes: la explosión sale pegada al arma', () => {
    const { events, explosions } = fireOnce(BEFORE, ['acid', 'blast']);
    expect(explosions()).toBe(1);
    expect(events).toMatchObject([{ type: 'explosion', position: { x: 124, y: 180 } }]);
  });

  it('SMG después: la explosión sale donde pega cada uno', () => {
    const { events, explosions, hitRat } = fireOnce(AFTER, ['acid', 'blast']);
    expect(explosions()).toBe(0);
    hitRat();
    expect(explosions()).toBe(2);
    for (const event of events) {
      if (event.type === 'explosion') expect(event.position.x).toBeGreaterThan(180);
    }
  });

  it('Cannon antes: los dos clavos explotan al pegar', () => {
    const { state, explosions, hitRat } = fireOnce(BEFORE, ['nail', 'onHit', 'blast']);
    expect(explosions()).toBe(0);
    hitRat();
    expect(explosions()).toBe(2);
    expect(state.bullets).toEqual([]);
  });
});
