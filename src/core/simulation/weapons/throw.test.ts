import { describe, expect, it } from 'vitest';
import type { Room } from '../../content/room-schema';
import { CHASSIS_NAMES, type ChassisName, type GameContent } from '../../content/schemas';
import { testContent } from '../../content/test-content';
import type { Vector } from '../../math/vector';
import type { SimulationCommand } from '../commands';
import type { SimulationEvent } from '../events';
import {
  createSimulation,
  type FloorWeaponState,
  type ThrownWeaponState,
} from '../simulation-state';
import { stepSimulation } from '../step-simulation';
import { ratAt, RIGHT, STILL } from '../test-shooter';
import { createWeapons } from './weapons';

type Controls = Partial<Extract<SimulationCommand, { type: 'control' }>>;
const FLIGHT = 21;

/** Un jugador en (100, 180) que apunta a la derecha, con esas armas cargadas. */
function game(
  weapons: Partial<Record<ChassisName, string[]>> = { pistol: ['nail'] },
  { room = {}, slots = [] }: { room?: Partial<Room>; slots?: string[] } = {},
) {
  const content: GameContent = { ...testContent, room: { ...testContent.room, ...room } };
  const state = createSimulation(1);
  stepSimulation(state, [{ type: 'join', playerId: 0 }], content);
  const [player] = state.players;
  if (!player) throw new Error('El jugador no se sumó');
  player.position = { x: 100, y: 180 };
  const all = { pistol: null, smg: null, cannon: null, ...weapons };
  const fixed = [0, 1, 2].map((slot) => slots[slot] ?? null);
  Object.assign(player, createWeapons({ slots: fixed, weapons: all }, content));
  const step = (controls: Controls = {}, ticks = 1): SimulationEvent[] => {
    const idle = { move: STILL, aim: RIGHT, jump: false, shoot: false, swap: null };
    const buttons = { throw: false, replace: false, mark: false };
    return Array.from({ length: ticks }, () =>
      stepSimulation(
        state,
        [{ type: 'control', playerId: 0, ...idle, ...buttons, ...controls }],
        content,
      ),
    ).flat();
  };
  /** La tira y espera a que explote. */
  const throwIt = (controls: Controls = {}) => {
    const events = step({ throw: true, ...controls });
    for (let tick = 0; tick < 60 && state.thrown.length > 0; tick++) events.push(...step());
    return events;
  };
  return { state, player, content, step, throwIt };
}

const pieceAt = (x: number, y: number, width: number, height: number) => ({
  ...{ sprite: 'pieza', x: x + width / 2, y: y + height },
  footprint: { x, y, width, height },
});
const explosionOf = (events: readonly SimulationEvent[]) =>
  events.find((event) => event.type === 'weaponExploded');
const degreesOf = ({ x, y }: Vector) => (Math.atan2(y, x) * 180) / Math.PI;

describe('cuánto suelta la explosión', () => {
  it.each(CHASSIS_NAMES)('%s llena: 8 ejecuciones, que suman el 60%% de su daño', (chassis) => {
    const { state, throwIt } = game({ [chassis]: ['nail'] });
    throwIt();
    const { shots, damageFactor } = testContent.chassis[chassis];
    expect(state.bullets).toHaveLength(8);
    const total = state.bullets.reduce((sum, { damage }) => sum + damage, 0);
    expect(total).toBeCloseTo(0.6 * shots * damageFactor * 10);
  });

  it.each([
    [60, 8],
    [30, 4],
    [8, 1],
    [1, 1],
    [0, 1],
  ])('con %d de 60 tiros, %d ejecuciones, y cada una pega lo mismo', (shots, executions) => {
    const { state, player, throwIt } = game();
    if (player.weapons.pistol) player.weapons.pistol.shots = shots;
    throwIt();
    expect(state.bullets.map(({ damage }) => Math.round(damage))).toEqual(
      Array(executions).fill(45),
    );
  });

  it('el ejemplo del GDD: un Cannon con 12 de 16 y Double suelta 6 ejecuciones y 12 clavos', () => {
    const { state, player, throwIt } = game(
      { cannon: ['nail', 'onHit', 'blast'] },
      { slots: ['magnet', 'double', 'bounce'] },
    );
    if (player.weapons.cannon) player.weapons.cannon.shots = 12;
    const events = throwIt();
    expect(explosionOf(events)).toMatchObject({ playerId: 0, chassis: 'cannon', executions: 6 });
    expect(state.shots.active).toHaveLength(6);
    expect(state.bullets).toHaveLength(12);
    expect(
      state.bullets.every(({ bounces, homingRange }) => bounces === 3 && homingRange > 0),
    ).toBe(true);
  });

  it('las ejecuciones salen repartidas en círculo, y la primera hacia donde se tiró', () => {
    const { state, throwIt } = game();
    throwIt();
    const angles = state.bullets.map(({ velocity }) => degreesOf(velocity));
    expect(angles[0]).toBeCloseTo(0);
    const sorted = angles.map((angle) => Math.round(angle + 360) % 360).sort((a, b) => a - b);
    expect(sorted).toEqual([0, 45, 90, 135, 180, 225, 270, 315]);
  });

  it('cada ejecución tiene su propio tope de 64', () => {
    const { state, player, throwIt } = game(
      { pistol: ['double', 'double', 'double'] },
      { slots: ['double', 'double', 'double'] },
    );
    if (player.weapons.pistol) player.weapons.pistol.shots = 15;
    throwIt();
    expect(state.bullets).toHaveLength(128);
    expect(state.shots.active.map(({ executionsLeft }) => executionsLeft)).toEqual([0, 0]);
  });

  it('Blast estalla donde explotó el arma', () => {
    const { state, player, throwIt } = game({ pistol: ['blast'] });
    if (player.weapons.pistol) player.weapons.pistol.shots = 0;
    state.enemies.alive = [ratAt(0, 280)];
    const events = throwIt();
    expect(events).toContainEqual(expect.objectContaining({ type: 'explosion', radius: 40 }));
    expect(events).toContainEqual(expect.objectContaining({ type: 'enemyKilled' }));
  });
});

describe('el vuelo', () => {
  it('recorre 144 píxeles en 0,35 segundos, en arco, y explota donde cae', () => {
    const { state, step } = game();
    step({ throw: true });
    const [thrown] = state.thrown;
    if (!thrown) throw new Error('No salió');
    const heights: number[] = [];
    const events: SimulationEvent[] = [];
    let ticks = 0;
    for (; state.thrown.length > 0; ticks++) {
      heights.push(thrown.height);
      events.push(...step());
    }
    expect(ticks).toBe(FLIGHT);
    expect(explosionOf(events)).toMatchObject({ height: 0 });
    expect(thrown.position.x).toBeCloseTo(244);
    expect(thrown.position.y).toBeCloseTo(180);
    expect(Math.max(...heights)).toBeGreaterThan(20);
    expect(heights[0]).toBeCloseTo(12);
  });

  it('va hacia donde apunta, con el mismo largo', () => {
    const { throwIt } = game();
    const explosion = explosionOf(throwIt({ aim: { x: 0, y: -1 } }));
    expect(explosion?.position.x).toBeCloseTo(100);
    expect(explosion?.position.y).toBeCloseTo(36);
  });

  it('pasa por encima de una cobertura', () => {
    const covers = [{ ...pieceAt(150, 160, 30, 40), top: 16 }];
    const { throwIt } = game(undefined, { room: { covers } });
    expect(explosionOf(throwIt())?.position.x).toBeCloseTo(244);
  });

  it('contra el borde de la sala, los tiros que salen hacia afuera se terminan ahí', () => {
    // El redondeo deja el arma de un lado o del otro del borde según el ángulo: se prueban muchos.
    for (let degrees = 0; degrees < 360; degrees++) {
      const { state, player, throwIt, step } = game();
      player.position = { x: 60, y: 70 };
      const angle = (degrees * Math.PI) / 180;
      throwIt({ aim: { x: Math.cos(angle), y: Math.sin(angle) } });
      step({}, 120);
      expect(state.bullets, `a ${degrees} grados`).toEqual([]);
    }
  });

  it('contra una pared explota antes, y no pasa del otro lado', () => {
    const { state, step, throwIt } = game(undefined, {
      room: { walls: [pieceAt(160, 100, 20, 160)] },
    });
    expect(explosionOf(throwIt())?.position.x).toBeCloseTo(160);
    for (let tick = 0; tick < 4; tick++) {
      step();
      expect(state.bullets.every(({ position }) => position.x <= 160)).toBe(true);
    }
  });

  it('si toca a una Rat explota ahí, la mata y los demás clavos siguen', () => {
    const { state, step, throwIt } = game();
    state.enemies.alive = [ratAt(0, 170)];
    const events = throwIt();
    expect(explosionOf(events)?.position.x).toBeLessThan(170);
    events.push(...step({}, 3));
    expect(events).toContainEqual(expect.objectContaining({ type: 'enemyKilled', enemy: 0 }));
    expect(state.bullets.length).toBeGreaterThanOrEqual(6);
  });

  it('sobre una plataforma explota arriba, y sus tiros pasan sobre las coberturas', () => {
    const areas = [{ x: 200, y: 100, width: 160, height: 160 }];
    const platforms = { height: 24, cells: [], areas };
    const { state, throwIt } = game(undefined, { room: { platforms } });
    expect(explosionOf(throwIt())).toMatchObject({ height: 24 });
    expect(state.bullets[0]).toMatchObject({ height: 24, overCovers: true, overPlatforms: true });
  });

  it('en el piso, las coberturas frenan sus tiros', () => {
    const { state, throwIt } = game();
    throwIt();
    expect(state.bullets[0]).toMatchObject({ height: 0, overCovers: false, overPlatforms: false });
  });

  it('si quien la tiró cae, explota igual', () => {
    const { player, step, throwIt } = game();
    step({ throw: true });
    player.health = 0;
    expect(explosionOf(throwIt())).toBeDefined();
  });

  it('si la sala vuelve a empezar, no queda ninguna volando', () => {
    const { state, player, step } = game();
    player.health = 0;
    step({}, 80);
    const thrown: ThrownWeaponState = {
      ...{ playerId: 0, chassis: 'smg', pieces: ['nail'], slots: [null, null, null] },
      ...{ shots: 1, marked: null, position: { x: 100, y: 180 }, facing: RIGHT },
      ...{ ticks: -1000, height: 0, from: 0, to: 0 },
    };
    state.thrown = [thrown];
    step({}, 20);
    expect(state.thrown).toEqual([]);
  });
});

describe('qué arma queda en la mano', () => {
  it('su lugar queda vacío y pasa a la siguiente', () => {
    const { player, step } = game({ pistol: ['nail'], smg: ['nail'], cannon: ['nail'] });
    step({ throw: true });
    expect(player.weapons.pistol).toBeNull();
    expect(player.active).toBe('smg');
  });

  it('prefiere la próxima que tenga tiros', () => {
    const { player, step } = game({ pistol: ['nail'], smg: ['nail'], cannon: ['nail'] });
    if (player.weapons.smg) player.weapons.smg.shots = 0;
    step({ throw: true });
    expect(player.active).toBe('cannon');
  });

  it('si las demás están vacías, pasa a la siguiente igual', () => {
    const { player, step } = game({ pistol: ['nail'], smg: ['nail'] });
    if (player.weapons.smg) player.weapons.smg.shots = 0;
    step({ throw: true });
    expect(player.active).toBe('smg');
  });

  it('sin arma no hay qué tirar, y disparar no hace nada', () => {
    const { state, step } = game();
    step({ throw: true });
    state.thrown = [];
    step({ throw: true, shoot: true }, 3);
    expect(state).toMatchObject({ thrown: [], bullets: [] });
  });

  it('caído no tira', () => {
    const { state, player, step } = game();
    player.health = 0;
    step({ throw: true });
    expect(state.thrown).toEqual([]);
  });
});

describe('con el cargador vacío', () => {
  it('al seguir apretando disparar se tira sola, y dispara la siguiente', () => {
    const { state, player, step } = game({ pistol: ['nail'], smg: ['nail'] });
    if (player.weapons.pistol) player.weapons.pistol.shots = 1;
    step({ shoot: true });
    expect(player.weapons.pistol?.shots).toBe(0);
    // El tiempo entre tiros de la Pistol: no se va con el mismo toque del último tiro.
    step({ shoot: true }, 19);
    expect(state.thrown).toEqual([]);
    step({ shoot: true });
    expect(state.thrown).toHaveLength(1);
    expect(player).toMatchObject({ active: 'smg', weapons: { pistol: null } });
    step({ shoot: true });
    expect(player.weapons.smg?.shots).toBe(199);
  });

  it('sin apretar disparar, se queda', () => {
    const { state, player, step } = game();
    if (player.weapons.pistol) player.weapons.pistol.shots = 0;
    step({}, 60);
    expect(state.thrown).toEqual([]);
    expect(player.weapons.pistol?.shots).toBe(0);
  });
});

function lying(changes: Partial<FloorWeaponState> = {}): FloorWeaponState {
  return {
    ...{ id: 5, chassis: 'pistol', pieces: ['saw'], shots: 60, position: { x: 110, y: 180 } },
    ...{ height: 0, velocity: { ...STILL }, rise: 0, landed: true, basicOf: null, ...changes },
  };
}

describe('reemplazar', () => {
  it('tira la vieja hacia donde apunta y queda la nueva en la mano, cargada', () => {
    const { state, player, step } = game();
    if (player.weapons.pistol) player.weapons.pistol.shots = 30;
    state.floorWeapons.lying = [lying()];
    const events = step({ replace: true });
    expect(events).toEqual([
      { type: 'weaponThrown', playerId: 0, chassis: 'pistol' },
      { type: 'weaponPicked', playerId: 0, weapon: 5, chassis: 'pistol' },
    ]);
    expect(player).toMatchObject({
      active: 'pistol',
      weapons: { pistol: { pieces: ['saw'], shots: 60, cooldown: 0 } },
    });
    expect(state.floorWeapons.lying).toEqual([]);
    expect(state.thrown).toMatchObject([{ pieces: ['nail'], shots: 30, facing: RIGHT }]);
  });

  it('si no es la que usaba, sigue con la que tenía en la mano', () => {
    const { state, player, step } = game({ pistol: ['nail'], smg: ['nail'] });
    state.floorWeapons.lying = [lying({ chassis: 'smg', shots: 200 })];
    step({ replace: true });
    expect(player.active).toBe('pistol');
    expect(player.weapons.smg?.pieces).toEqual(['saw']);
    expect(state.thrown).toMatchObject([{ chassis: 'smg' }]);
  });

  it('entre varias, la más cercana', () => {
    const { state, player, step } = game();
    const near = lying({ id: 6, pieces: ['lava'], position: { x: 104, y: 180 } });
    state.floorWeapons.lying = [lying(), near];
    step({ replace: true });
    expect(player.weapons.pistol?.pieces).toEqual(['lava']);
    expect(state.floorWeapons.lying.map(({ id }) => id)).toEqual([5]);
  });

  it.each([
    ['está lejos', { position: { x: 200, y: 180 } }],
    ['todavía no tocó el piso', { landed: false, height: 5, rise: 100 }],
  ])('si %s, no tira nada', (_name, changes) => {
    const { state, player, step } = game();
    state.floorWeapons.lying = [lying(changes)];
    step({ replace: true });
    expect(state.thrown).toEqual([]);
    expect(player.weapons.pistol?.pieces).toEqual(['nail']);
  });
});

describe('la pistola básica', () => {
  const DELAY = 90;

  it('sin ninguna arma, a los 1,5 segundos toca el piso al lado una Pistol con Nail y 15 tiros', () => {
    const { state, player, step } = game();
    step({ throw: true });
    let ticks = 1;
    while (!state.floorWeapons.lying[0]?.landed && ticks < 200) {
      step();
      ticks++;
    }
    expect(Math.abs(ticks - DELAY)).toBeLessThanOrEqual(1);
    const [basic] = state.floorWeapons.lying;
    expect(basic).toMatchObject({ chassis: 'pistol', pieces: ['nail'], shots: 15 });
    expect(Math.abs((basic?.position.x ?? 0) - player.position.x)).toBeLessThan(40);
    step({ move: RIGHT }, 20);
    expect(player).toMatchObject({ active: 'pistol', weapons: { pistol: { shots: 15 } } });
  });

  it('cae una sola, aunque tarde en agarrarla', () => {
    const { state, step } = game();
    step({ throw: true });
    step({}, 600);
    expect(state.floorWeapons.lying).toHaveLength(1);
  });

  it('si otro se la lleva, cae otra', () => {
    const { state, step } = game();
    step({ throw: true });
    step({}, 200);
    state.floorWeapons.lying = [];
    step({}, 100);
    expect(state.floorWeapons.lying).toHaveLength(1);
  });

  it('con otra arma, no cae', () => {
    const { state, step } = game({ pistol: ['nail'], smg: ['nail'] });
    step({ throw: true });
    step({}, 200);
    expect(state.floorWeapons.lying).toEqual([]);
  });

  it('pegado a una pared, cae de este lado', () => {
    const walls = [pieceAt(108, 100, 24, 160)];
    const { state, player, step } = game(undefined, { room: { walls } });
    step({ throw: true });
    step({}, 80);
    expect(state.floorWeapons.lying[0]?.position.x).toBeLessThanOrEqual(100);
    // Cae tan cerca que la agarra sola.
    step({}, 20);
    expect(player.weapons.pistol?.shots).toBe(15);
  });
});
