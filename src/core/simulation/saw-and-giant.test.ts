import { describe, expect, it } from 'vitest';
import type { Build } from '../chain/chain';
import { testContent } from '../content/test-content';
import { vectorLength } from '../math/vector';
import { explode } from './explosions';
import { ratAt, shooter, STILL } from './test-shooter';

const LEFT = { x: -1, y: 0 };
const wall = {
  ...{ sprite: 'pieza', x: 400, y: 260 },
  footprint: { x: 400, y: 100, width: 30, height: 160 },
};

/** Dispara una vez con esas Rats enfrente, y deja pasar esos pasos. */
function shootAt(build: Partial<Build>, rats: ReturnType<typeof ratAt>[], ticks = 30) {
  const game = shooter(build);
  game.state.enemies.alive = rats;
  game.events.length = 0;
  game.fire();
  game.step(ticks);
  return game;
}

describe('Saw', () => {
  it('es más lenta que el clavo', () => {
    const { state } = shootAt({ weapon: ['saw'] }, [], 0);
    expect(state.bullets).toMatchObject([{ velocity: { x: 430, y: 0 }, damage: 10 }]);
  });

  it('atraviesa a un grupo y le pega una sola vez a cada una', () => {
    const { state, events } = shootAt({ weapon: ['saw'] }, [
      ratAt(0, 200),
      ratAt(1, 230),
      ratAt(2, 260),
    ]);
    expect(events).toEqual([0, 1, 2].map((enemy) => ({ type: 'enemyHit', enemy })));
    expect(state.enemies.alive.map(({ health }) => health)).toEqual([10, 10, 10]);
    expect(state.bullets).toHaveLength(1);
  });

  it('atraviesa a dos encimadas en el mismo paso, y no pierde el resto del camino', () => {
    const { state, events } = shootAt({ weapon: ['saw'] }, [ratAt(0, 200), ratAt(1, 201)], 15);
    expect(events).toHaveLength(2);
    expect(state.bullets[0]?.position.x).toBeCloseTo(124 + (15 * 430) / 60, 6);
  });

  it('también sigue después de matar', () => {
    const { state, events } = shootAt({ weapon: ['saw'] }, [ratAt(0, 200, 10), ratAt(1, 240, 10)]);
    expect(events).toMatchObject([{ type: 'enemyKilled' }, { type: 'enemyKilled' }]);
    expect(state.bullets).toHaveLength(1);
  });

  it('contra una pared se termina', () => {
    const { state, fire, step } = shooter({ weapon: ['saw'] }, { walls: [wall] });
    fire();
    step(60);
    expect(state.bullets).toEqual([]);
  });

  it('con Bounce vuelve, y cada rebote le permite pegarle otra vez a la misma', () => {
    const { state, events, fire, step } = shooter(
      { slots: ['bounce', null, null], weapon: ['saw'] },
      { walls: [wall] },
    );
    state.enemies.alive = [ratAt(0, 330, 1000)];
    events.length = 0;
    fire();
    step(70);
    expect(state.bullets[0]?.velocity.x).toBeLessThan(0);
    const hit = { type: 'enemyHit', enemy: 0 };
    expect(events).toEqual([hit, hit]);
  });

  it('On Hit no vuelve a actuar cuando le pega de nuevo a la vuelta', () => {
    const build = { slots: ['bounce', null, null], weapon: ['saw', 'onHit', 'nail'] };
    const { state, events, fire, step } = shooter(build, { walls: [wall] });
    state.enemies.alive = [ratAt(0, 330, 1000)];
    events.length = 0;
    fire();
    step(70);
    expect(events.length).toBeGreaterThan(1);
    expect(state.shots.active[0]?.executionsLeft).toBe(64 - 1 - 1);
  });

  it('On Hit actúa solo con la primera, aunque atraviese a tres', () => {
    const rats = [ratAt(0, 200), ratAt(1, 230), ratAt(2, 260)];
    const { state } = shootAt({ weapon: ['saw', 'onHit', 'nail'] }, rats, 60);
    expect(state.shots.active[0]?.executionsLeft ?? 62).toBe(62);
  });

  it('el ejemplo del GDD: dos sierras que rebotan, y cada una suelta otra al pegar', () => {
    const build = { slots: ['double', 'bounce', 'onHit'], weapon: ['saw'] };
    const { state } = shootAt(build, [ratAt(0, 200, 1000)], 12);
    expect(state.bullets.map(({ bounces }) => bounces).sort()).toEqual([0, 0, 3, 3]);
    expect(state.bullets.every(({ pierces }) => pierces)).toBe(true);
  });

  it('On Kill actúa con cada baja', () => {
    const rats = [ratAt(0, 200, 10), ratAt(1, 240, 10)];
    const { state } = shootAt({ weapon: ['saw', 'onKill', 'nail'] }, rats, 20);
    expect(state.shots.active[0]?.executionsLeft).toBe(64 - 1 - 2);
  });
});

describe('Giant', () => {
  it('pega 1,5 veces más y mide 1,75 veces más', () => {
    const { state } = shootAt({ slots: ['giant', null, null] }, [], 0);
    expect(state.bullets).toMatchObject([{ damage: 15, radius: 3 * 1.75 }]);
  });

  it('le pega a una Rat por la que un clavo común pasa de largo', () => {
    // La Rat se ve 4 px por debajo del tiro: el clavo ocupa 3, y el gigante 5,25.
    const beside = () => ({ ...ratAt(0, 200), position: { x: 200, y: 200 } });
    expect(shootAt({}, [beside()], 6).events).toEqual([]);
    expect(shootAt({ slots: ['giant', null, null] }, [beside()], 6).events).toHaveLength(1);
  });

  it('corre un poco a la Rat hacia donde iba el tiro', () => {
    const pushed = (slots: Build['slots']) =>
      shootAt({ slots }, [ratAt(0, 200, 1000)], 14).state.enemies.alive[0]?.position.x ?? 0;
    const walking = pushed([null, null, null]);
    expect(pushed(['giant', null, null])).toBeGreaterThan(walking + 12);
  });

  it('una sierra gigante sigue atravesando', () => {
    const { state, events } = shootAt({ slots: ['giant', null, null], weapon: ['saw'] }, [
      ratAt(0, 200, 1000),
      ratAt(1, 240, 1000),
    ]);
    expect(events).toHaveLength(2);
    expect(state.enemies.alive.map(({ health }) => health)).toEqual([985, 985]);
    expect(state.bullets).toHaveLength(1);
  });

  it('un Blast gigante alcanza más lejos, pega más y corre a las Rats hacia afuera', () => {
    const { state, events } = shootAt({ weapon: ['giant', 'blast'] }, [ratAt(0, 185, 1000)], 0);
    expect(events).toMatchObject([{ type: 'explosion', radius: 70 }, { type: 'enemyHit' }]);
    expect(state.enemies.alive[0]).toMatchObject({ health: 1000 - 22.5 });
    expect(state.enemies.alive[0]?.position.x).toBeGreaterThan(185);
    expect(shootAt({ weapon: ['blast'] }, [ratAt(0, 185, 1000)], 0).events).toHaveLength(1);
  });

  it('una explosión sin Giant las corre 24 px, y con Giant, 12 más', () => {
    for (const [knockback, distance] of [
      [0, 24],
      [12, 36],
    ] as const) {
      const { state } = shooter({});
      state.enemies.alive = [ratAt(0, 200, 1000)];
      const numbers = { height: 0, damage: 1, radius: 40, push: 32, knockback, by: null };
      explode(state, { position: { x: 190, y: 180 }, ...numbers }, testContent);
      expect(vectorLength(state.enemies.alive[0]?.push ?? STILL)).toBeCloseTo(distance);
    }
  });
});

describe('el tamaño de un tiro', () => {
  it('no cuenta para la Rat que quedó atrás de quien dispara', () => {
    const { state, events } = shootAt({ slots: ['giant', null, null] }, [ratAt(0, 86)], 0);
    expect(events.filter(({ type }) => type === 'enemyHit')).toEqual([]);
    expect(state.bullets).toHaveLength(1);
  });

  it('pero sí para la que está pegada adelante', () => {
    const game = shooter({ slots: ['giant', null, null] });
    game.state.enemies.alive = [ratAt(0, 86)];
    game.events.length = 0;
    game.fire(LEFT);
    expect(game.events).toContainEqual({ type: 'enemyHit', enemy: 0 });
  });
});

describe('los golpes de los tiros', () => {
  it('avisan qué pieza pegó, dónde y de qué tamaño, contra Rats y paredes', () => {
    const { state, impacts, fire, step } = shooter(
      { slots: ['giant', null, null], weapon: ['saw'] },
      { walls: [wall] },
    );
    state.enemies.alive = [ratAt(0, 200, 1000)];
    fire();
    step(60);
    expect(impacts).toMatchObject([
      { piece: 'saw', size: 1.75, height: 0, position: { y: 180 } },
      { piece: 'saw', size: 1.75, position: { x: 400, y: 180 } },
    ]);
  });
});
