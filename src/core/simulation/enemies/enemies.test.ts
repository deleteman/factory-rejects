import { describe, expect, it } from 'vitest';
import type { Rect } from '../../collision/collision';
import type { Room } from '../../content/room-schema';
import { testContent } from '../../content/test-content';
import type { Vector } from '../../math/vector';
import { distanceBetween } from '../../navigation/chase-field';
import type { PlayerId, SimulationCommand } from '../commands';
import type { SimulationEvent } from '../events';
import { createSimulation, type EnemyState } from '../simulation-state';
import { stepSimulation } from '../step-simulation';
import { withoutShooting } from '../test-shooter';

const STILL = { x: 0, y: 0 };
const RIGHT = { x: 1, y: 0 };
const PLATFORM = 24;
const BOX_TOP = 18;

const pieceAt = (footprint: Rect, top?: number) => ({
  sprite: 'pieza',
  x: footprint.x,
  y: footprint.y + footprint.height,
  footprint,
  ...(top !== undefined && { top }),
});

interface Setup {
  players?: Vector[];
  rats?: Vector[];
  room?: Partial<Room>;
  groupSize?: number;
}

/** Jugadores y Rats en esos lugares, en una sala de 640 × 360. */
function fight({ players = [{ x: 400, y: 180 }], rats = [], room = {}, groupSize = 0 }: Setup) {
  const { enemies } = testContent;
  const content = {
    ...testContent,
    enemies: { ...enemies, groups: { ...enemies.groups, sizes: { rat: groupSize } } },
    room: { ...testContent.room, ...room },
  };
  const state = createSimulation(1);
  const ids = players.map((_position, index) => index as PlayerId);
  stepSimulation(
    state,
    ids.map((playerId) => ({ type: 'join', playerId })),
    content,
  );
  state.players.forEach((player, index) => {
    player.position = { ...(players[index] ?? STILL) };
    // Acá no importa si lastiman: eso está en health.test.ts.
    player.safeTicks = 1_000_000;
  });
  state.enemies.alive = rats.map((position, id) => ({
    id,
    kind: 'rat',
    position: { ...position },
    height: 0,
    motion: { type: 'grounded' },
    facing: { x: 0, y: 1 },
    health: 20,
    push: STILL,
    corrosion: null,
    gun: null,
    hitBy: [],
  }));
  state.enemies.nextId = rats.length;
  type Controls = Partial<Extract<SimulationCommand, { type: 'control' }>>;
  const step = (ticks = 1, controls: Controls = {}): SimulationEvent[] => {
    const idle = {
      move: STILL,
      aim: STILL,
      jump: false,
      shoot: false,
      swap: null,
      throw: false,
      replace: false,
      mark: false,
    };
    const events = Array.from({ length: ticks }, () =>
      stepSimulation(state, [{ type: 'control', playerId: 0, ...idle, ...controls }], content),
    );
    return withoutShooting(events.flat());
  };
  const player = (index = 0) => {
    const found = state.players[index];
    if (!found) throw new Error('Falta un jugador');
    return found;
  };
  const rat = (index = 0): EnemyState => {
    const found = state.enemies.alive[index];
    if (!found) throw new Error('Falta una Rat');
    return found;
  };
  return { state, step, player, rat };
}

describe('perseguir', () => {
  it('corre a 120 píxeles por segundo hacia el jugador', () => {
    const { rat, step } = fight({ rats: [{ x: 100, y: 180 }] });
    step(60);
    expect(rat().position.x).toBeCloseTo(220, 6);
    expect(rat().facing.x).toBeCloseTo(1, 6);
  });

  it('va al jugador más cercano', () => {
    const { rat, step } = fight({
      players: [
        { x: 600, y: 180 },
        { x: 100, y: 180 },
      ],
      rats: [{ x: 250, y: 180 }],
    });
    step(30);
    expect(rat().position.x).toBeLessThan(250);
  });

  it('lo alcanza y se queda contra él, sin taparlo', () => {
    const { rat, player, step } = fight({ rats: [{ x: 350, y: 180 }] });
    step(120);
    expect(distanceBetween(rat().position, player().position)).toBeCloseTo(12, 6);
  });

  it('rodea una pared, aunque el jugador esté justo del otro lado', () => {
    const wall = pieceAt({ x: 250, y: 100, width: 24, height: 160 });
    const { rat, player, step } = fight({ rats: [{ x: 200, y: 180 }], room: { walls: [wall] } });
    step(300);
    expect(distanceBetween(rat().position, player().position)).toBeLessThan(13);
  });

  it('sale de un rincón cerrado de los dos lados', () => {
    const walls = [
      pieceAt({ x: 250, y: 100, width: 24, height: 160 }),
      pieceAt({ x: 150, y: 100, width: 100, height: 24 }),
      pieceAt({ x: 150, y: 236, width: 100, height: 24 }),
    ];
    const { rat, player, step } = fight({ rats: [{ x: 220, y: 180 }], room: { walls } });
    step(480);
    expect(distanceBetween(rat().position, player().position)).toBeLessThan(13);
  });

  it('si no hay camino, se acerca todo lo que puede', () => {
    const wall = pieceAt({ x: 250, y: 0, width: 24, height: 360 });
    const { rat, step } = fight({ rats: [{ x: 100, y: 180 }], room: { walls: [wall] } });
    step(120);
    expect(rat().position).toEqual({ x: 242, y: 180 });
  });

  it('no se enciman: se hacen lugar', () => {
    const rats = Array.from({ length: 6 }, (_rat, index) => ({ x: 100 + index, y: 180 }));
    const { state, step } = fight({ rats });
    step(300);
    const { alive } = state.enemies;
    for (const [index, first] of alive.entries()) {
      for (const second of alive.slice(index + 1)) {
        expect(distanceBetween(first.position, second.position)).toBeGreaterThan(10);
      }
    }
  });

  it('dos en el mismo punto exacto también se separan', () => {
    const start = { x: 100, y: 180 };
    const { rat, step } = fight({ rats: [start, start] });
    step(60);
    expect(distanceBetween(rat(0).position, rat(1).position)).toBeGreaterThan(10);
  });
});

describe('subir', () => {
  const platforms = {
    height: PLATFORM,
    cells: [],
    areas: [{ x: 350, y: 100, width: 100, height: 160 }],
  };

  it.each([
    ['una plataforma', { platforms }, PLATFORM],
    [
      'una caja',
      { covers: [pieceAt({ x: 387, y: 170, width: 26, height: 20 }, BOX_TOP)] },
      BOX_TOP,
    ],
  ])('a %s, con medio segundo de aviso y un brinco', (_name, room, height) => {
    const { rat, player, step } = fight({ rats: [{ x: 300, y: 180 }], room });
    player().height = height;
    while (rat().motion.type !== 'warning') step();
    const start = { ...rat().position };
    let warned = 0;
    for (; rat().motion.type === 'warning'; warned++) step();
    expect(warned).toBe(30);
    expect(rat().position).toEqual(start);
    step(90);
    expect(rat()).toMatchObject({ height, motion: { type: 'grounded' } });
  });

  it('no sube a algo alto: lo rodea', () => {
    const coffin = pieceAt({ x: 300, y: 160, width: 40, height: 40 });
    const { rat, step } = fight({ rats: [{ x: 250, y: 180 }], room: { covers: [coffin] } });
    for (let tick = 0; tick < 180; tick++) {
      step();
      expect(rat().motion.type).toBe('grounded');
    }
    expect(rat().position.x).toBeGreaterThan(380);
  });

  it('una caja en el camino la rodea, porque subir tarda más', () => {
    const box = pieceAt({ x: 300, y: 170, width: 26, height: 20 }, BOX_TOP);
    const { rat, step } = fight({ rats: [{ x: 250, y: 180 }], room: { covers: [box] } });
    for (let tick = 0; tick < 120; tick++) {
      step();
      expect(rat().motion.type).toBe('grounded');
    }
    expect(rat().position.x).toBeGreaterThan(380);
  });

  it('baja caminando cuando el jugador está en el piso', () => {
    const { rat, step } = fight({
      players: [{ x: 550, y: 180 }],
      rats: [{ x: 400, y: 180 }],
      room: { platforms },
    });
    rat().height = PLATFORM;
    step(90);
    expect(rat()).toMatchObject({ height: 0, motion: { type: 'grounded' } });
  });
});

describe('los clavos', () => {
  const shoot = { aim: RIGHT, shoot: true };

  it('muere con 2, y avisa dónde quedaron los huesos', () => {
    const { state, step } = fight({ players: [{ x: 100, y: 180 }], rats: [{ x: 400, y: 180 }] });
    const events = step(60, shoot);
    expect(events).toMatchObject([
      { type: 'enemyHit', enemy: 0 },
      { type: 'enemyKilled', enemy: 0, cause: 'shot', height: 0 },
    ]);
    expect(state.enemies.alive).toEqual([]);
  });

  it('le pega a la que ya está encima', () => {
    const { step } = fight({ players: [{ x: 100, y: 180 }], rats: [{ x: 106, y: 180 }] });
    expect(step(1, shoot)).toEqual([{ type: 'enemyHit', enemy: 0 }]);
  });

  it('una caja en el medio la cubre', () => {
    const box = pieceAt({ x: 200, y: 170, width: 26, height: 20 }, BOX_TOP);
    const setup = { players: [{ x: 100, y: 180 }], rats: [{ x: 300, y: 180 }] };
    const { step } = fight({ ...setup, room: { covers: [box] } });
    expect(step(15, shoot)).toEqual([{ type: 'coverHit', cover: 0 }]);
  });

  const platformAround = (x: number) => ({
    platforms: {
      height: PLATFORM,
      cells: [],
      areas: [{ x: x - 40, y: 60, width: 80, height: 260 }],
    },
  });

  it('desde una plataforma, a una en el piso: le pega donde se la ve', () => {
    const { player, step } = fight({
      // A la misma altura en la pantalla: y - height da lo mismo.
      players: [{ x: 100, y: 180 + PLATFORM }],
      rats: [{ x: 300, y: 180 }],
      room: platformAround(100),
    });
    player().height = PLATFORM;
    expect(step(20, shoot)).toContainEqual({ type: 'enemyHit', enemy: 0 });
  });

  it.each([
    ['desde el piso, a una en una plataforma: el borde la cubre', 0, 0],
    ['en un salto, a una en una plataforma: le pega', 10, 1],
  ])('%s', (_name, jumpTicks, hits) => {
    const { rat, step } = fight({
      players: [{ x: 100, y: 180 }],
      rats: [{ x: 300, y: 180 }],
      room: platformAround(300),
    });
    rat().height = PLATFORM;
    step(jumpTicks, { aim: RIGHT, jump: true });
    const events = step(1, shoot).concat(step(18, { aim: RIGHT }));
    expect(events.filter(({ type }) => type === 'enemyHit')).toHaveLength(hits);
  });

  it('pasa de largo si en la pantalla no se cruzan', () => {
    const { step } = fight({ players: [{ x: 100, y: 180 }], rats: [{ x: 160, y: 225 }] });
    expect(step(5, shoot)).toEqual([]);
  });
});

describe('aplastar', () => {
  it('saltar encima mata a todas las que están debajo', () => {
    const { state, step } = fight({
      rats: [
        { x: 392, y: 180 },
        { x: 408, y: 180 },
        { x: 100, y: 180 },
      ],
    });
    const events = step(27, { jump: true });
    expect(events).toMatchObject([
      { type: 'enemyKilled', enemy: 0, cause: 'crushed' },
      { type: 'enemyKilled', enemy: 1, cause: 'crushed' },
    ]);
    expect(state.enemies.alive.map(({ id }) => id)).toEqual([2]);
  });

  it('subiendo no: recién al caer', () => {
    const { step } = fight({ rats: [{ x: 392, y: 180 }] });
    expect(step(13, { jump: true })).toEqual([]);
  });

  it('bajar caminando de una plataforma también', () => {
    const areas = [{ x: 200, y: 100, width: 100, height: 160 }];
    const { player, step } = fight({
      players: [{ x: 295, y: 180 }],
      rats: [{ x: 330, y: 180 }],
      room: { platforms: { height: PLATFORM, cells: [], areas } },
    });
    player().height = PLATFORM;
    const events = step(40, { move: RIGHT });
    expect(events).toMatchObject([{ type: 'enemyKilled', cause: 'crushed' }]);
  });

  it('aterrizar en una plataforma no alcanza a la que está abajo, contra el borde', () => {
    const areas = [{ x: 200, y: 100, width: 100, height: 160 }];
    const { player, step } = fight({
      players: [{ x: 296, y: 180 }],
      rats: [{ x: 309, y: 180 }],
      room: { platforms: { height: PLATFORM, cells: [], areas } },
    });
    player().height = PLATFORM;
    expect(step(27, { jump: true })).toEqual([]);
  });
});

describe('los grupos', () => {
  it('llega un grupo 1,5 segundos después de que hay alguien', () => {
    const { state, step } = fight({ groupSize: 6 });
    step(88);
    expect(state.enemies.alive).toEqual([]);
    step();
    expect(state.enemies.alive).toHaveLength(6);
  });

  it('sale del punto más lejano, y cada una en un lugar distinto', () => {
    const enemySpawns = [
      { x: 500, y: 180 },
      { x: 60, y: 300 },
    ];
    const { state, step } = fight({ groupSize: 6, room: { enemySpawns } });
    step(89);
    const { alive } = state.enemies;
    for (const { position } of alive) {
      expect(Math.abs(position.x - 60)).toBeLessThanOrEqual(24);
      expect(Math.abs(position.y - 300)).toBeLessThanOrEqual(24);
    }
    expect(new Set(alive.map(({ position }) => position.x)).size).toBe(6);
  });

  it('al morir todas viene otro, con números nuevos', () => {
    const { state, step } = fight({ groupSize: 2 });
    step(89);
    state.enemies.alive = [];
    step(89);
    expect(state.enemies.alive).toEqual([]);
    step();
    expect(state.enemies.alive.map(({ id }) => id)).toEqual([2, 3]);
  });

  it('en cero no viene nadie', () => {
    const { state, step } = fight({ groupSize: 0 });
    step(200);
    expect(state.enemies.alive).toEqual([]);
  });
});
