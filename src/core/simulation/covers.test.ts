import { describe, expect, it } from 'vitest';
import chassis from '../../../content/chasis.json';
import covers from '../../../content/coberturas.json';
import piecesFile from '../../../content/piezas.json';
import type { Rect } from '../collision/collision';
import type { Room, RoomPiece } from '../content/room-schema';
import { contentFiles } from '../content/schemas';
import { testContent } from '../content/test-content';
import type { PlayerId, SimulationCommand } from './commands';
import { standingRoom } from './covers';
import type { SimulationEvent } from './events';
import { createSimulation } from './simulation-state';
import { stepSimulation } from './step-simulation';
import { withoutShooting } from './test-shooter';

const pieces = contentFiles.pieces.schema.parse(piecesFile);
const RIGHT = { x: 1, y: 0 };
const STILL = { x: 0, y: 0 };
const BOX_TOP = 18;

function coverAt(footprint: Rect): RoomPiece {
  const { x, y, height } = footprint;
  return { sprite: 'caja', x, y: y + height, footprint, top: BOX_TOP };
}
const near = coverAt({ x: 200, y: 160, width: 30, height: 40 });
const far = coverAt({ x: 300, y: 160, width: 30, height: 40 });

/** Un jugador en (100, 180), con las coberturas a su derecha. */
function setup(changes: Partial<Room> = {}) {
  const room = { ...testContent.room, covers: [near, far], ...changes };
  const content = { ...testContent, chassis, pieces, covers, room };
  const state = createSimulation(1);
  const events: SimulationEvent[] = [];
  const run = (commands: SimulationCommand[], ticks = 1) => {
    for (let tick = 0; tick < ticks; tick++) {
      events.push(...withoutShooting(stepSimulation(state, commands, content)));
    }
  };
  const join = (playerId: PlayerId, x: number, height = 0) => {
    run([{ type: 'join', playerId }]);
    // El que se suma después tarda 1 segundo en caer del cielo.
    run([], 60);
    const player = state.players.at(-1);
    if (!player) throw new Error('El jugador no se sumó');
    player.position = { x, y: 180 };
    player.height = height;
    return player;
  };
  const player = join(0, 100);
  events.length = 0;
  /** Dispara hacia la derecha esa cantidad de veces, y espera a que lleguen los clavos. */
  const fire = (shots: number, aim = RIGHT) => {
    const controls = {
      type: 'control',
      playerId: 0,
      move: STILL,
      jump: false,
      swap: null,
      throw: false,
      replace: false,
      mark: false,
    } as const;
    for (let shot = 0; shot < shots; shot++) {
      run([{ ...controls, aim, shoot: true }]);
      run([{ ...controls, aim, shoot: false }], 59);
    }
  };
  return { state, content, events, player, run, join, fire };
}

describe('romper una cobertura', () => {
  it('aguanta 3 clavos y se rompe con el cuarto', () => {
    const { events, fire } = setup();
    fire(3);
    expect(events.map(({ type }) => type)).toEqual(['coverHit', 'coverHit', 'coverHit']);
    fire(1);
    expect(events.at(-1)).toEqual({ type: 'coverBroken', cover: 0 });
  });

  it('rota, deja pasar los tiros: el siguiente le pega a la de atrás', () => {
    const { events, fire } = setup();
    fire(5);
    expect(events.at(-1)).toEqual({ type: 'coverHit', cover: 1 });
  });

  it('rota, se camina por donde estaba', () => {
    const { player, run, fire } = setup();
    const walk = {
      type: 'control',
      playerId: 0,
      move: RIGHT,
      aim: STILL,
      jump: false,
      shoot: false,
      swap: null,
      throw: false,
      replace: false,
      mark: false,
    } as const;
    run([walk], 60);
    expect(player.position.x).toBe(192);
    fire(4);
    run([walk], 60);
    expect(player.position.x).toBe(292);
  });

  it('con el arma apoyada contra la caja también la rompe', () => {
    const { events, player, fire } = setup();
    player.position.x = 192;
    fire(4);
    expect(events.at(-1)).toEqual({ type: 'coverBroken', cover: 0 });
  });

  it('el que está parado encima cae al piso', () => {
    const { join, fire } = setup();
    const above = join(1, 215, BOX_TOP);
    fire(3);
    expect(above.height).toBe(BOX_TOP);
    fire(1);
    expect(above).toMatchObject({ height: 0, motion: { type: 'grounded' } });
  });

  it('desde arriba de algo, los tiros pasan por encima y no la dañan', () => {
    const { events, player, fire } = setup({
      platforms: { height: 24, cells: [], areas: [{ x: 60, y: 140, width: 80, height: 80 }] },
    });
    player.height = 24;
    fire(5);
    expect(events).toEqual([]);
  });

  it('si en un mismo paso el tiro cruza dos cosas, le pega a la primera', () => {
    const touching = coverAt({ x: 233, y: 160, width: 30, height: 40 });
    const thin = coverAt({ x: 230, y: 160, width: 2, height: 40 });
    const { events, fire } = setup({ covers: [touching, thin] });
    fire(1);
    expect(events).toEqual([{ type: 'coverHit', cover: 1 }]);
  });

  it('le pega también a la parte de abajo, donde se ve pasar el clavo', () => {
    const { events, player, fire } = setup();
    player.position.y = 200 + 11;
    fire(1);
    expect(events).toEqual([{ type: 'coverHit', cover: 0 }]);
    player.position.y = 200 + 13;
    fire(1);
    expect(events).toHaveLength(1);
  });

  it('pegado a su frente, le pega si le apunta y no si tira a lo largo', () => {
    const { events, player, fire } = setup({ covers: [near] });
    player.position = { x: 215, y: 208 };
    fire(1);
    expect(events).toEqual([]);
    fire(1, { x: 0, y: -1 });
    expect(events).toEqual([{ type: 'coverHit', cover: 0 }]);
  });

  it('una pared o un decorado no se rompen', () => {
    const { events, fire } = setup({ walls: [near], covers: [far] });
    fire(6);
    expect(events).toEqual([]);
  });
});

it('la sala de los datos no cambia: solo se saltea lo roto', () => {
  const { state, content, fire } = setup();
  expect(standingRoom(state, content.room)).toBe(content.room);
  fire(4);
  expect(standingRoom(state, content.room).covers).toEqual([far]);
  expect(content.room.covers).toEqual([near, far]);
});
