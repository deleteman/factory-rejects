import { describe, expect, it } from 'vitest';
import type { Room } from '../content/room-schema';
import { testContent } from '../content/test-content';
import { frameGroup, SCREEN } from '../framing/frame-group';
import type { Vector } from '../math/vector';
import type { PlayerId, SimulationCommand } from './commands';
import type { SimulationEvent } from './events';
import { createSimulation } from './simulation-state';
import { stepSimulation } from './step-simulation';

const RIGHT = { x: 1, y: 0 };
const LEFT = { x: -1, y: 0 };
const STILL = { x: 0, y: 0 };
/** Lo que se pueden separar: la pantalla, menos lo que ocupa un cuerpo en cada borde. */
const SPAN = { x: 608, y: 280 };

/** Una sala mucho más grande que la pantalla, con cada uno en su lugar. */
function play(places: Vector[], room: Partial<Room> = {}) {
  const big = { ...testContent.room, width: 3000, height: 2000, ...room };
  const content = { ...testContent, room: big };
  const state = createSimulation(1);
  stepSimulation(
    state,
    places.map((_place, id) => ({ type: 'join', playerId: id as PlayerId })),
    content,
  );
  state.players.forEach((player, index) => {
    player.position = { ...(places[index] ?? STILL) };
  });
  const step = (ticks: number, ...moves: Vector[]): SimulationEvent[] => {
    const commands = moves.map((move, id): SimulationCommand => {
      const controls = { move, aim: STILL, jump: false, shoot: false, swap: null };
      const once = { throw: false, replace: false, mark: false };
      return { type: 'control', playerId: id as PlayerId, ...controls, ...once };
    });
    return Array.from({ length: ticks }, () => stepSimulation(state, commands, content)).flat();
  };
  const x = (index: number) => state.players[index]?.position.x ?? NaN;
  const y = (index: number) => state.players[index]?.position.y ?? NaN;
  return { state, content, step, x, y };
}

describe('el borde arrastra al que se queda', () => {
  it('mientras entran todos en la pantalla, nadie arrastra a nadie', () => {
    const { step, x } = play([
      { x: 1000, y: 1000 },
      { x: 1300, y: 1000 },
    ]);
    step(60, STILL, RIGHT);
    expect(x(0)).toBe(1000);
    expect(x(1)).toBeCloseTo(1300 + 165);
  });

  it('quien avanza se lleva al que está quieto, sin ir más lento', () => {
    const { step, x } = play([
      { x: 1000, y: 1000 },
      { x: 1000 + SPAN.x, y: 1000 },
    ]);
    step(60, STILL, RIGHT);
    expect(x(1)).toBeCloseTo(1000 + SPAN.x + 165);
    expect(x(0)).toBeCloseTo(1000 + 165);
  });

  it('si tiran para lados opuestos, se frenan los dos', () => {
    const { step, x } = play([
      { x: 1000, y: 1000 },
      { x: 1000 + SPAN.x, y: 1000 },
    ]);
    step(60, LEFT, RIGHT);
    expect(x(0)).toBeCloseTo(1000);
    expect(x(1)).toBeCloseTo(1000 + SPAN.x);
  });

  it('para arriba y para abajo también', () => {
    const { step, y } = play([
      { x: 1000, y: 1000 },
      { x: 1000, y: 1000 + SPAN.y },
    ]);
    step(60, STILL, { x: 0, y: 1 });
    expect(y(0)).toBeCloseTo(1000 + 165);
  });

  it('se lleva a todos los que quedan en el borde, y al del medio no', () => {
    const { step, x } = play([
      { x: 1000, y: 1000 },
      { x: 1020, y: 1100 },
      { x: 1400, y: 1000 },
      { x: 1000 + SPAN.x, y: 1000 },
    ]);
    step(60, STILL, STILL, STILL, RIGHT);
    expect([x(0), x(1)]).toEqual([expect.closeTo(1165), expect.closeTo(1165)]);
    expect(x(2)).toBe(1400);
  });

  it('a un caído no lo arrastra, ni frena a los demás', () => {
    const { state, step, x } = play([
      { x: 1000, y: 1000 },
      { x: 1000 + SPAN.x, y: 1000 },
    ]);
    const [fallen] = state.players;
    if (!fallen) throw new Error('Falta J1');
    fallen.health = 0;
    step(60, STILL, RIGHT);
    expect(x(0)).toBe(1000);
    expect(x(1)).toBeCloseTo(1000 + SPAN.x + 165);
  });

  it('si estaban más separados, se juntan de a poco', () => {
    const { step, x } = play([
      { x: 1000, y: 1000 },
      { x: 1700, y: 1000 },
    ]);
    step(1, STILL, STILL);
    expect(x(0)).toBeCloseTo(1000 + 165 / 60 / 2);
    step(120, STILL, STILL);
    expect(x(1) - x(0)).toBeCloseTo(SPAN.x);
  });
});

describe('el que queda trabado', () => {
  const footprint = { x: 1020, y: 900, width: 40, height: 200 };
  const walls = [{ sprite: 'pared', x: 1040, y: 1100, footprint }];
  /** J1 está apoyado del lado izquierdo de una pared, y J2 en el borde de lo que se puede alejar. */
  const blocked = () =>
    play(
      [
        { x: 1012, y: 1000 },
        { x: 1012 + SPAN.x, y: 1000 },
      ],
      { walls },
    );

  it('frena a quien avanza: ninguno sale de la pantalla', () => {
    const { step, x } = blocked();
    step(59, STILL, RIGHT);
    expect(x(0)).toBeCloseTo(1012);
    expect(x(1)).toBeCloseTo(1012 + SPAN.x);
  });

  it('al segundo cae del cielo junto al grupo, con la vida que tenía', () => {
    const { state, step, x } = blocked();
    const [player] = state.players;
    if (!player) throw new Error('Falta J1');
    player.health = 30;
    player.streak = { kills: 4, left: 100 };
    const position = { ...player.position };
    expect(step(60, STILL, RIGHT)).toEqual([
      { type: 'playerRescued', playerId: 0, position, height: 0 },
    ]);
    const landed = step(60, STILL, STILL);
    expect(landed).toMatchObject([{ type: 'playerArrived', playerId: 0 }]);
    expect(player).toMatchObject({ health: 30, falls: 0, comeback: null });
    expect(Math.abs(x(1) - x(0))).toBeLessThanOrEqual(50);
    // Trabarse no es caer: no le corta la Streak.
    expect(player.streak.kills).toBe(4);
  });

  it('si dejan de tirar antes, la cuenta empieza de nuevo', () => {
    const { step } = blocked();
    step(40, STILL, RIGHT);
    step(1, STILL, STILL);
    expect(step(40, STILL, RIGHT)).toEqual([]);
  });
});

it('con cuatro que van para cualquier lado, siempre se ven todos', () => {
  const { state, content, step } = play([
    { x: 1500, y: 1000 },
    { x: 1540, y: 1000 },
    { x: 1500, y: 1040 },
    { x: 1540, y: 1040 },
  ]);
  const ways = [LEFT, RIGHT, { x: 0, y: -1 }, { x: 0, y: 1 }, { x: 0.7, y: 0.7 }, STILL];
  for (let turn = 0; turn < 60; turn++) {
    step(30, ...[1, 5, 7, 11].map((pace) => ways[(turn * pace + pace) % ways.length] ?? STILL));
    const positions = state.players.map(({ position }) => position);
    const corner = frameGroup(positions, { screen: SCREEN, room: content.room });
    for (const { x, y } of positions) {
      expect(x - corner.x, `turno ${turn}`).toBeGreaterThanOrEqual(15);
      expect(corner.x + SCREEN.width - x).toBeGreaterThanOrEqual(15);
      expect(y - corner.y).toBeGreaterThanOrEqual(39);
      expect(corner.y + SCREEN.height - y).toBeGreaterThanOrEqual(11);
    }
  }
});
