import { describe, expect, it } from 'vitest';
import { CHASSIS_NAMES, type ChassisName } from '../../content/schemas';
import { testContent } from '../../content/test-content';
import type { SimulationCommand, WeaponSwap } from '../commands';
import { createSimulation } from '../simulation-state';
import { stepSimulation } from '../step-simulation';
import { ratAt, RIGHT, STILL } from '../test-shooter';
import { createWeapons } from './weapons';

const ALL = { pistol: ['nail'], smg: ['nail'], cannon: ['nail'] };

/** Un jugador en (100, 180) con esas armas y la Pistol en la mano, si la tiene. */
function armed(weapons: Partial<Record<ChassisName, string[]>> = ALL) {
  const state = createSimulation(1);
  stepSimulation(state, [{ type: 'join', playerId: 0 }], testContent);
  const [player] = state.players;
  if (!player) throw new Error('El jugador no se sumó');
  player.position = { x: 100, y: 180 };
  const loadout = {
    slots: [null, null, null],
    weapons: { pistol: null, smg: null, cannon: null, ...weapons },
  };
  Object.assign(player, createWeapons(loadout, testContent));
  const step = (controls: { shoot?: boolean; swap?: WeaponSwap } = {}, ticks = 1) => {
    const command: SimulationCommand = {
      ...{ type: 'control', playerId: 0, move: STILL, aim: RIGHT },
      ...{
        jump: false,
        shoot: false,
        swap: null,
        throw: false,
        replace: false,
        mark: false,
        ...controls,
      },
    };
    for (let tick = 0; tick < ticks; tick++) stepSimulation(state, [command], testContent);
  };
  return { state, player, step };
}

describe('cambiar de arma', () => {
  it('recorre las tres y vuelve a la primera, en los dos sentidos', () => {
    const { player, step } = armed();
    const visit = (swap: WeaponSwap) =>
      CHASSIS_NAMES.map(() => {
        step({ swap });
        return player.active;
      });
    expect(visit('next')).toEqual(['smg', 'cannon', 'pistol']);
    expect(visit('previous')).toEqual(['cannon', 'smg', 'pistol']);
  });

  it('saltea las que no tiene, y elegir una que no tiene no hace nada', () => {
    const { player, step } = armed({ pistol: ['nail'], cannon: ['nail'] });
    step({ swap: 'smg' });
    expect(player.active).toBe('pistol');
    step({ swap: 'next' });
    expect(player.active).toBe('cannon');
    step({ swap: 'next' });
    expect(player.active).toBe('pistol');
  });

  it('con una sola, se queda con esa', () => {
    const { player, step } = armed({ smg: ['nail'] });
    for (const swap of ['next', 'previous'] as const) {
      step({ swap });
      expect(player.active).toBe('smg');
    }
  });

  it('es al instante: en el mismo paso ya dispara la nueva', () => {
    const { state, step } = armed({ pistol: ['nail'], smg: ['saw'] });
    step({ swap: 'smg', shoot: true });
    expect(state.bullets).toMatchObject([{ radius: 8 }]);
  });

  it('caído no cambia', () => {
    const { player, step } = armed();
    player.health = 0;
    step({ swap: 'next' });
    expect(player.active).toBe('pistol');
  });
});

describe('la munición', () => {
  it.each([
    ['pistol', 60],
    ['smg', 200],
    ['cannon', 16],
  ] as const)('%s tiene %d tiros, que son unos 20 segundos de fuego', (chassis, shots) => {
    const { state, player, step } = armed({ [chassis]: ['nail'] });
    let fired = 0;
    let lastAt = 0;
    // Sin tiros, seguir apretando la tira.
    for (let tick = 0; tick < 60 * 25 && player.weapons[chassis]?.shots; tick++) {
      const before = state.shots.nextId;
      step({ shoot: true });
      if (state.shots.nextId === before) continue;
      fired++;
      lastAt = tick;
    }
    expect(fired).toBe(shots);
    expect(player.weapons[chassis]?.shots).toBe(0);
    expect(lastAt / 60).toBeGreaterThan(18);
    expect(lastAt / 60).toBeLessThanOrEqual(20);
  });

  it('cada arma recuerda sus tiros aunque no la esté usando', () => {
    const { player, step } = armed();
    step({ shoot: true }, 41);
    step({ swap: 'smg', shoot: true });
    step({ swap: 'cannon' });
    expect(CHASSIS_NAMES.map((chassis) => player.weapons[chassis]?.shots)).toEqual([57, 199, 16]);
  });

  it('un tiro de Double gasta uno solo', () => {
    const { state, player, step } = armed({ pistol: ['double', 'nail'] });
    step({ shoot: true });
    expect(state.bullets).toHaveLength(2);
    expect(player.weapons.pistol?.shots).toBe(59);
  });
});

it('cada arma lleva su propio tiempo entre tiros, también guardada', () => {
  const { player, step } = armed();
  step({ swap: 'cannon', shoot: true });
  step({ swap: 'pistol', shoot: true });
  expect(player.weapons).toMatchObject({ cannon: { shots: 15 }, pistol: { shots: 59 } });
  // El Cannon tarda 1,25 s: al volver enseguida todavía no puede.
  step({ swap: 'cannon', shoot: true }, 73);
  expect(player.weapons.cannon?.shots).toBe(15);
  step({ shoot: true });
  expect(player.weapons.cannon?.shots).toBe(14);
});

describe('el daño por tiro', () => {
  const lost = (chassis: ChassisName, pieces: string[], ticks = 20) => {
    const { state, step } = armed({ [chassis]: pieces });
    state.enemies.alive = [ratAt(0, 160, 1000)];
    step({ shoot: true });
    step({}, ticks);
    return 1000 - (state.enemies.alive[0]?.health ?? 0);
  };

  it.each([
    ['pistol', 10],
    ['smg', 3.5],
    ['cannon', 40],
  ] as const)('un clavo de %s hace %d', (chassis, damage) => {
    expect(lost(chassis, ['nail'])).toBeCloseTo(damage);
  });

  it('también cambia las explosiones, lo que sale al pegar y el clavo débil', () => {
    expect(lost('cannon', ['blast'])).toBeCloseTo(60);
    expect(lost('cannon', ['nail', 'onHit', 'blast'])).toBeCloseTo(100);
    expect(lost('cannon', [])).toBeCloseTo(20);
  });
});
