import { describe, expect, it } from 'vitest';
import type { Room } from '../../content/room-schema';
import { CHASSIS_NAMES, type GameContent } from '../../content/schemas';
import { testContent } from '../../content/test-content';
import type { Vector } from '../../math/vector';
import type { PlayerId, SimulationCommand } from '../commands';
import type { SimulationEvent } from '../events';
import { createSimulation, type FloorWeaponState } from '../simulation-state';
import { stepSimulation } from '../step-simulation';
import { ratAt, RIGHT, STILL } from '../test-shooter';
import { dropWeapons } from './drop-weapons';

const FAR = { x: 500, y: 60 };
const INTERVAL = 15 * 60;
const EVERY_PIECE = Object.keys(testContent.pieces);

function lying(id: number, position: Vector, changes: Partial<FloorWeaponState> = {}) {
  return {
    ...{
      id,
      chassis: 'smg',
      pieces: ['nail'],
      shots: 200,
      basicOf: null,
      position: { ...position },
      height: 0,
    },
    ...{ velocity: { ...STILL }, rise: 0, landed: true, ...changes },
  } satisfies FloorWeaponState;
}

/** El primer jugador está en (100, 180), y los demás, en su lugar de aparición. */
function game({ players = 1, room = {} }: { players?: number; room?: Partial<Room> } = {}) {
  const content: GameContent = { ...testContent, room: { ...testContent.room, ...room } };
  const state = createSimulation(1);
  const ids = Array.from({ length: players }, (_player, index) => index as PlayerId);
  const join = ids.map((playerId): SimulationCommand => ({ type: 'join', playerId }));
  stepSimulation(state, join, content);
  const [player] = state.players;
  if (!player) throw new Error('El jugador no se sumó');
  player.position = { x: 100, y: 180 };
  const step = (ticks = 1, move = STILL): SimulationEvent[] => {
    const control = {
      aim: STILL,
      jump: false,
      shoot: false,
      swap: null,
      throw: false,
      replace: false,
      mark: false,
    };
    return Array.from({ length: ticks }, () =>
      stepSimulation(state, [{ type: 'control', playerId: 0, move, ...control }], content),
    ).flat();
  };
  /** Muere una Rat corroída. */
  const kill = (position = FAR, height = 0) => {
    const source = { shot: 0, step: 0, height: 0, overCovers: false, overPlatforms: false };
    const corrosion = {
      ...{ damage: 1000, bitesLeft: 1, nextBite: 1 },
      source: { ...source, facing: RIGHT },
    };
    state.enemies.alive = [{ ...ratAt(0, 0), position: { ...position }, height, corrosion }];
    return step();
  };
  return { state, player, content, step, kill };
}

describe('cuándo cae un arma', () => {
  it('cada 15 segundos, la próxima Rat que muere suelta una', () => {
    const { state, step, kill } = game();
    step(INTERVAL - 3);
    kill();
    expect(state.floorWeapons.lying).toEqual([]);
    step();
    kill();
    expect(state.floorWeapons.lying).toHaveLength(1);
    kill();
    expect(state.floorWeapons.lying).toHaveLength(1);
  });

  it('con cuatro jugadores tarda la cuarta parte', () => {
    const { state, step, kill } = game({ players: 4 });
    step(INTERVAL / 4 - 3);
    kill();
    expect(state.floorWeapons.lying).toEqual([]);
    step();
    kill();
    expect(state.floorWeapons.lying).toHaveLength(1);
  });

  it('los caídos no cuentan para la espera', () => {
    const { state, step } = game({ players: 2 });
    const [, other] = state.players;
    if (other) other.health = 0;
    const before = state.floorWeapons.waitedTicks;
    step(10);
    expect(state.floorWeapons.waitedTicks - before).toBe(10);
  });

  it('también si la aplastan', () => {
    const { state, player, step } = game();
    state.floorWeapons.waitedTicks = INTERVAL;
    Object.assign(player, { height: 20, motion: { type: 'falling', ticks: 0, from: 20 } });
    state.enemies.alive = [ratAt(0, 100)];
    expect(step(20)).toContainEqual(expect.objectContaining({ cause: 'crushed' }));
    expect(state.floorWeapons.nextId).toBe(1);
  });

  it('hay hasta 8: si cae otra, se va la más vieja', () => {
    const { state, kill } = game();
    state.floorWeapons.lying = Array.from({ length: 8 }, (_weapon, id) => lying(id, FAR));
    state.floorWeapons.nextId = 8;
    state.floorWeapons.waitedTicks = INTERVAL;
    kill();
    expect(state.floorWeapons.lying.map(({ id }) => id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('al volver a empezar la sala no queda ninguna', () => {
    const { state, player, step } = game();
    state.floorWeapons.lying = [lying(0, FAR)];
    state.floorWeapons.waitedTicks = 500;
    player.health = 0;
    step(100);
    expect(state.floorWeapons.lying).toEqual([]);
    expect(state.floorWeapons.waitedTicks).toBeLessThan(20);
  });
});

describe('qué arma cae', () => {
  const COUNT = 6000;
  const dropped = (() => {
    const { state, content } = game();
    return Array.from({ length: COUNT }, () => {
      state.floorWeapons = { lying: [], nextId: 0, waitedTicks: INTERVAL };
      dropWeapons(
        state,
        [
          {
            type: 'enemyKilled',
            enemy: 0,
            kind: 'rat',
            position: FAR,
            height: 0,
            cause: 'shot',
            killers: [],
          },
        ],
        content,
      );
      const [weapon] = state.floorWeapons.lying;
      if (!weapon) throw new Error('No cayó ninguna');
      return weapon;
    });
  })();
  const share = (matches: (weapon: FloorWeaponState) => boolean) =>
    dropped.filter(matches).length / COUNT;

  it('los tres chasis caen parejo', () => {
    for (const name of CHASSIS_NAMES) {
      expect(share(({ chassis }) => chassis === name)).toBeCloseTo(1 / 3, 1);
    }
  });

  it('sin Streak trae 1, 2 o 3 piezas: 70, 25 y 5%', () => {
    const shares = [1, 2, 3].map((count) => share(({ pieces }) => pieces.length === count));
    [0.7, 0.25, 0.05].forEach((expected, index) => {
      expect(Math.abs((shares[index] ?? 0) - expected)).toBeLessThan(0.03);
    });
    expect(shares.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1);
  });

  it('la cantidad de piezas no depende del chasis', () => {
    for (const name of CHASSIS_NAMES) {
      const single = share(({ chassis, pieces }) => chassis === name && pieces.length === 1);
      expect(Math.abs(single - 0.7 / 3)).toBeLessThan(0.03);
    }
  });

  it('siempre trae al menos un proyectil, en cualquier lugar', () => {
    const isProjectile = (name: string) =>
      ['projectile', 'explosion'].includes(testContent.pieces[name]?.type ?? '');
    expect(dropped.every(({ pieces }) => pieces.some(isProjectile))).toBe(true);
    for (const place of [0, 1, 2]) {
      expect(
        dropped.some(({ pieces }) => pieces.findIndex((name) => isProjectile(name)) === place),
      ).toBe(true);
    }
  });

  it('puede salir cualquier pieza', () => {
    const seen = new Set(dropped.flatMap(({ pieces }) => pieces));
    expect([...seen].sort()).toEqual([...EVERY_PIECE].sort());
  });
});

describe('la caída', () => {
  /** Deja caer una y anota su altura en cada paso. */
  function fall(room: Partial<Room> = {}, height = 0) {
    const setup = game({ room });
    setup.state.floorWeapons.waitedTicks = INTERVAL;
    setup.kill(FAR, height);
    const [weapon] = setup.state.floorWeapons.lying;
    if (!weapon) throw new Error('No cayó ninguna');
    const heights = Array.from({ length: 180 }, () => {
      setup.step();
      return weapon.height;
    });
    return { ...setup, weapon, heights };
  }
  const bouncesOf = (heights: readonly number[], floor: number) =>
    heights.filter((height, index) => height === floor && (heights[index - 1] ?? floor) > floor);

  it('salta, rebota cada vez más bajo y se queda quieta', () => {
    const { weapon, heights } = fall();
    expect(bouncesOf(heights, 0).length).toBeGreaterThanOrEqual(2);
    const firstLanding = heights.indexOf(0);
    expect(Math.max(...heights.slice(0, firstLanding))).toBeGreaterThan(20);
    const later = Math.max(...heights.slice(firstLanding));
    expect(later).toBeGreaterThan(2);
    expect(later).toBeLessThan(15);
    expect(weapon).toMatchObject({ height: 0, rise: 0, velocity: STILL, landed: true });
    expect(heights.slice(-60).every((height) => height === 0)).toBe(true);
  });

  it('sobre una plataforma queda arriba', () => {
    const areas = [{ x: 400, y: 0, width: 200, height: 160 }];
    const { weapon } = fall({ platforms: { height: 24, cells: [], areas } }, 24);
    expect(weapon.height).toBe(24);
  });

  it('no atraviesa las paredes ni sale de la sala', () => {
    const footprint = { x: 510, y: 0, width: 30, height: 200 };
    const walls = [{ sprite: 'pared', x: 525, y: 200, footprint }];
    const { state, step, content } = game({ room: { walls } });
    const positions = [
      { x: 501, y: 60 },
      { x: 9, y: 9 },
    ];
    for (let count = 0; count < 40; count++) {
      state.floorWeapons.waitedTicks = INTERVAL;
      const position = positions[count % 2] ?? FAR;
      dropWeapons(
        state,
        [
          {
            type: 'enemyKilled',
            enemy: 0,
            kind: 'rat',
            position,
            height: 0,
            cause: 'shot',
            killers: [],
          },
        ],
        content,
      );
      step(40);
      const { x, y } = state.floorWeapons.lying.at(-1)?.position ?? STILL;
      expect(x).toBeGreaterThanOrEqual(8);
      expect(y).toBeGreaterThanOrEqual(8);
      expect(x).toBeLessThanOrEqual(502);
    }
  });

  it('si se rompe la caja que la sostenía, cae al piso', () => {
    const footprint = { x: 480, y: 40, width: 40, height: 40 };
    const covers = [{ sprite: 'caja', x: 500, y: 80, footprint, top: 16 }];
    const { state, step } = game({ room: { covers } });
    const weapon = lying(0, FAR, { height: 16 });
    state.floorWeapons.lying = [weapon];
    step(5);
    expect(weapon.height).toBe(16);
    state.covers = [{ index: 0, health: 0, fuse: null, litBy: null }];
    step(120);
    expect(weapon).toMatchObject({ height: 0, rise: 0 });
  });
});

describe('agarrar', () => {
  const NEAR = { x: 130, y: 180 };

  it('al pasar por encima va a su lugar, cargada, sin cambiar la de la mano', () => {
    const { state, player, step } = game();
    state.floorWeapons.lying = [lying(7, NEAR, { pieces: ['saw', 'bounce'] })];
    const events = step(12, RIGHT);
    expect(events).toEqual([{ type: 'weaponPicked', playerId: 0, weapon: 7, chassis: 'smg' }]);
    expect(state.floorWeapons.lying).toEqual([]);
    expect(player.weapons.smg).toEqual({
      pieces: ['saw', 'bounce'],
      shots: 200,
      cooldown: 0,
      marked: null,
    });
    expect(player.active).toBe('pistol');
  });

  it('nunca lleva dos del mismo chasis: la que ya tiene se queda en el piso', () => {
    const { state, player, step } = game();
    state.floorWeapons.lying = [lying(0, NEAR, { chassis: 'pistol', pieces: ['saw'] })];
    expect(step(12, RIGHT)).toEqual([]);
    expect(state.floorWeapons.lying).toHaveLength(1);
    expect(player.weapons.pistol?.pieces).toEqual(['nail']);
  });

  it('de dos iguales en el mismo lugar agarra una sola', () => {
    const { state, step } = game();
    state.floorWeapons.lying = [lying(0, NEAR), lying(1, NEAR)];
    step(12, RIGHT);
    expect(state.floorWeapons.lying.map(({ id }) => id)).toEqual([1]);
  });

  it('si no tenía ninguna en la mano, pasa a la mano', () => {
    const { state, player, step } = game();
    player.weapons.pistol = null;
    state.floorWeapons.lying = [lying(0, NEAR)];
    step(12, RIGHT);
    expect(player.active).toBe('smg');
  });

  it('entre dos jugadores, se la lleva el que está más cerca', () => {
    const { state, step } = game({ players: 2 });
    const [one, other] = state.players;
    if (!one || !other) throw new Error('Faltan jugadores');
    one.position = { x: NEAR.x - 12, y: NEAR.y };
    other.position = { x: NEAR.x + 6, y: NEAR.y };
    state.floorWeapons.lying = [lying(0, NEAR)];
    step();
    expect(one.weapons.smg).toBeNull();
    expect(other.weapons.smg).not.toBeNull();
  });

  it('un caído no agarra', () => {
    const { state, player, step } = game({ players: 2 });
    player.health = 0;
    state.floorWeapons.lying = [lying(0, player.position)];
    step(5);
    expect(state.floorWeapons.lying).toHaveLength(1);
  });

  it('hasta que toca el piso por primera vez no se agarra: así se la ve caer', () => {
    const { state, player, step } = game();
    const weapon = lying(0, player.position, { height: 5, rise: 100, landed: false });
    state.floorWeapons.lying = [weapon];
    step(3);
    expect(player.weapons.smg).toBeNull();
    step(60);
    expect(player.weapons.smg).not.toBeNull();
  });

  it('desde el piso no agarra la que está arriba de una plataforma', () => {
    const areas = [{ x: 110, y: 100, width: 100, height: 160 }];
    const { state, player, step } = game({ room: { platforms: { height: 24, cells: [], areas } } });
    state.floorWeapons.lying = [lying(0, { x: 119, y: 180 }, { height: 24 })];
    step(5, RIGHT);
    expect(player.weapons.smg).toBeNull();
    player.height = 24;
    player.position.x = 119;
    step();
    expect(player.weapons.smg).not.toBeNull();
  });
});
