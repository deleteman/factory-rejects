import { describe, expect, it } from 'vitest';
import players from '../../../content/jugadores.json';
import type { Rect } from '../collision/collision';
import type { Room } from '../content/room-schema';
import { testContent } from '../content/test-content';
import type { Vector } from '../math/vector';
import { createSimulation, type PlayerState } from './simulation-state';
import { stepSimulation } from './step-simulation';

const STILL = { x: 0, y: 0 };
const RIGHT = { x: 1, y: 0 };
const PLATFORM = 24;
const BOX_TOP = 18;

/** Una plataforma en x de 200 a 300, y 100 px más allá una caja a la que se puede subir. */
const area: Rect = { x: 200, y: 100, width: 100, height: 160 };
const box = { x: 400, y: 170, width: 26, height: 20 };
const crate = { sprite: 'caja', x: 413, y: 190, footprint: box, top: BOX_TOP };
const room: Room = {
  ...testContent.room,
  platforms: { height: PLATFORM, cells: [], areas: [area] },
  covers: [crate],
};

function playerAt(x: number, changes: Partial<Room> = {}) {
  const content = { ...testContent, players, room: { ...room, ...changes } };
  const state = createSimulation(1);
  stepSimulation(state, [{ type: 'join', playerId: 0 }], content);
  const [player] = state.players;
  if (!player) throw new Error('El jugador no se sumó');
  player.position = { x, y: 180 };
  const step = (move: Vector, jump = false, ticks = 1): PlayerState[] =>
    Array.from({ length: ticks }, () => {
      stepSimulation(
        state,
        [
          {
            type: 'control',
            playerId: 0,
            move,
            aim: STILL,
            jump,
            shoot: false,
            swap: null,
            throw: false,
            replace: false,
            mark: false,
          },
        ],
        content,
      );
      return { ...player, position: { ...player.position } };
    });
  return { player, step, content };
}

/** Un jugador ya parado en esa altura. */
function playerOn(x: number, height: number, changes: Partial<Room> = {}) {
  const setup = playerAt(x, changes);
  setup.player.height = height;
  return setup;
}

describe('subir', () => {
  it('caminando no se sube: la plataforma frena como una pared', () => {
    const { player, step } = playerAt(150);
    step(RIGHT, false, 60);
    expect(player).toMatchObject({ position: { x: 192, y: 180 }, height: 0 });
  });

  it('saltando se llega a la plataforma, y se aterriza a 24 píxeles', () => {
    const { player, step } = playerAt(192);
    step(RIGHT, true, 27);
    expect(player.position.x).toBeGreaterThan(200);
    expect(player).toMatchObject({ height: PLATFORM, motion: { type: 'landing' } });
  });

  it('saltando se sube a una caja, a la altura de la caja', () => {
    const { player, step } = playerAt(385);
    step(RIGHT, true);
    while (player.motion.type === 'airborne') step(player.position.x < 410 ? RIGHT : STILL);
    expect(player).toMatchObject({ height: BOX_TOP, motion: { type: 'landing' } });
  });

  it('a una cobertura sin altura para subir no se sube', () => {
    const tall = { sprite: crate.sprite, x: crate.x, y: crate.y, footprint: box };
    const { player, step } = playerAt(385, { covers: [tall] });
    step(RIGHT, true, 120);
    expect(player.position.x).toBe(392);
  });

  it('desde arriba se puede volver a saltar, 36 píxeles más', () => {
    const { step } = playerOn(250, PLATFORM);
    const heights = step(STILL, true, 27).map(({ height }) => height);
    expect(Math.max(...heights)).toBeGreaterThan(PLATFORM + 35.5);
    expect(heights.at(-1)).toBe(PLATFORM);
  });
});

describe('bajar', () => {
  it('alcanza con caminar, y no deja los 0,3 segundos lentos', () => {
    const { player, step } = playerOn(290, PLATFORM, { covers: [] });
    const path = step(RIGHT, false, 40);
    expect(player).toMatchObject({ height: 0, motion: { type: 'grounded' } });
    path.slice(1).forEach((point, index) => {
      expect(point.position.x - (path[index]?.position.x ?? 0)).toBeCloseTo(165 / 60, 6);
      expect(point.motion.type).not.toBe('landing');
    });
  });

  it('cae de a poco, sin saltar de una altura a la otra', () => {
    const { step } = playerOn(305, PLATFORM);
    const heights = step(RIGHT, false, 40).map(({ height }) => height);
    expect(heights).toEqual(heights.toSorted((a, b) => b - a));
    expect(heights.filter((height) => height > 0 && height < PLATFORM).length).toBeGreaterThan(5);
  });

  it('caerse no se puede cortar con un salto', () => {
    const { player, step } = playerOn(309, PLATFORM);
    step(RIGHT);
    expect(player.motion.type).toBe('falling');
    step(RIGHT, true);
    expect(player.motion.type).toBe('falling');
  });

  it('saltar desde arriba hasta el piso sí termina en un aterrizaje', () => {
    const { player, step } = playerOn(300, PLATFORM);
    step(RIGHT, true);
    while (player.motion.type === 'airborne') step(RIGHT);
    expect(player).toMatchObject({ height: 0, motion: { type: 'landing' } });
  });

  it('si desaparece la caja que pisa, cae', () => {
    const { player, content } = playerOn(413, BOX_TOP);
    const state = { ...createSimulation(1), players: [player] };
    const broken = { ...content, room: { ...content.room, covers: [] } };
    for (let tick = 0; tick < 30; tick++) stepSimulation(state, [], broken);
    expect(player).toMatchObject({ height: 0, motion: { type: 'grounded' } });
  });
});

it('en un hueco donde no entra, pasa por arriba en vez de quedar trabado', () => {
  const second = { ...crate, footprint: { ...box, x: box.x + box.width + 11 } };
  const { player, step } = playerOn(413, BOX_TOP, { covers: [crate, second] });
  const path = step(RIGHT, false, 13);
  expect(path.every(({ height }) => height === BOX_TOP)).toBe(true);
  expect(player.position.x).toBeGreaterThan(426 + 11);
});
