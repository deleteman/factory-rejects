import { describe, expect, it } from 'vitest';
import type { Build } from '../chain/chain';
import type { Room } from '../content/room-schema';
import { vectorLength, type Vector } from '../math/vector';
import type { EnemyState } from './simulation-state';
import { ratAt, RIGHT, shooter } from './test-shooter';

const magnet = { slots: ['magnet', null, null] };
const ratIn = (position: Vector, health = 1000): EnemyState => ({
  ...ratAt(0, 0, health),
  position,
});
const degreesOf = ({ x, y }: Vector) => (Math.atan2(y, x) * 180) / Math.PI;

/** Dispara una vez a la derecha desde (100, 180), con esas Rats. */
function shootAt(build: Partial<Build>, rats: EnemyState[], room: Partial<Room> = {}) {
  const game = shooter(build, room);
  game.state.enemies.alive = rats;
  game.events.length = 0;
  game.fire();
  const angle = () => degreesOf(game.state.bullets[0]?.velocity ?? RIGHT);
  return { ...game, angle };
}

describe('Magnet', () => {
  it('dobla hacia una Rat por la que un clavo común pasa de largo', () => {
    const rat = () => ratIn({ x: 260, y: 230 });
    const plain = shootAt({}, [rat()]);
    plain.step(30);
    expect(plain.events).toEqual([]);
    const homing = shootAt(magnet, [rat()]);
    homing.step(30);
    expect(homing.events).toEqual([{ type: 'enemyHit', enemy: 0 }]);
  });

  it('dobla de a poco: 270° por segundo, sin cambiar la velocidad', () => {
    const { state, step, angle } = shootAt(magnet, [ratIn({ x: 200, y: 260 })]);
    step();
    expect(angle()).toBeCloseTo(270 / 60, 4);
    step(3);
    expect(vectorLength(state.bullets[0]?.velocity ?? RIGHT)).toBeCloseTo(600, 6);
  });

  it('también hacia arriba', () => {
    const { step, angle } = shootAt(magnet, [ratIn({ x: 200, y: 100 })]);
    step();
    expect(angle()).toBeCloseTo(-270 / 60, 4);
  });

  it('busca a 160 píxeles, no más', () => {
    const { step, angle } = shootAt(magnet, [ratIn({ x: 290, y: 240 })]);
    step();
    expect(angle()).toBe(0);
    step(5);
    expect(angle()).toBeGreaterThan(0);
  });

  it('elige a la más cercana', () => {
    const above = { ...ratIn({ x: 190, y: 130 }), id: 1 };
    const { step, angle } = shootAt(magnet, [ratIn({ x: 240, y: 240 }), above]);
    step();
    expect(angle()).toBeLessThan(0);
  });

  it('no se da vuelta por una que quedó atrás', () => {
    const { step, angle } = shootAt(magnet, [ratIn({ x: 60, y: 220 })]);
    step(10);
    expect(angle()).toBe(0);
  });

  it('no dobla hacia una que está detrás de una pared', () => {
    const footprint = { x: 150, y: 200, width: 150, height: 10 };
    const wall = { sprite: 'pieza', x: 150, y: 210, footprint };
    const { step, angle } = shootAt(magnet, [ratIn({ x: 220, y: 260 })], { walls: [wall] });
    step();
    expect(angle()).toBe(0);
  });

  it('con Saw, después de atravesar a una va por la siguiente', () => {
    const rats = [ratIn({ x: 200, y: 180 }), { ...ratIn({ x: 280, y: 215 }), id: 1 }];
    const { events, step } = shootAt({ ...magnet, weapon: ['saw'] }, rats);
    step(40);
    expect(events.map((event) => 'enemy' in event && event.enemy)).toEqual([0, 1]);
  });

  it('un tiro siempre se termina, aunque nunca alcance a nadie', () => {
    // Muy rápido para doblar a tiempo, con Rats que no mueren por todos lados.
    for (let seed = 0; seed < 20; seed++) {
      const rats = Array.from({ length: 8 }, (_rat, id) => ({
        ...ratIn({
          x: 60 + ((seed * 97 + id * 211) % 520),
          y: 40 + ((seed * 53 + id * 137) % 280),
        }),
        id,
      }));
      const { state, step } = shootAt({ ...magnet, weapon: ['saw'] }, rats);
      for (let tick = 0; tick < 600 && state.bullets.length > 0; tick++) step();
      expect(state.bullets).toEqual([]);
    }
  });
});
