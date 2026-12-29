import { describe, expect, it } from 'vitest';
import { testContent as content } from '../../core/content/test-content';
import type { SimulationCommand } from '../../core/simulation/commands';
import { SimulationRunner } from './simulation-runner';

/** El jugador se suma en el primer paso y corre a la derecha. */
function runRight(tick: number): SimulationCommand[] {
  if (tick === 0) return [{ type: 'join', playerId: 0 }];
  return [
    {
      type: 'control',
      playerId: 0,
      move: { x: 1, y: 0 },
      aim: { x: 0, y: 0 },
      jump: false,
      shoot: false,
      swap: null,
      throw: false,
      replace: false,
      mark: false,
    },
  ];
}

function createRunner(): SimulationRunner {
  return new SimulationRunner({ seed: 1, content, readCommands: runRight });
}

describe('paso fijo de 60 por segundo', () => {
  it.each([30, 60, 144])('a %d cuadros por segundo la partida es la misma', (framesPerSecond) => {
    const runner = createRunner();
    for (let frame = 0; frame < framesPerSecond; frame++) runner.advance(1000 / framesPerSecond);

    const reference = createRunner();
    for (let step = 0; step < 60; step++) reference.advance(1000 / 60);

    expect(runner.state.tick).toBe(60);
    expect(runner.state).toEqual(reference.state);
  });

  it('al volver de otra pestaña no recupera de golpe el tiempo perdido', () => {
    const runner = createRunner();
    runner.advance(60_000);
    const { tick } = runner.state;
    expect(tick).toBeLessThanOrEqual(6);
    runner.advance(1000 / 60);
    expect(runner.state.tick).toBe(tick + 1);
  });

  it('devuelve los eventos de todos los pasos del cuadro', () => {
    expect(createRunner().advance(1000 / 30)).toEqual([{ type: 'playerJoined', playerId: 0 }]);
  });
});

describe('dibujar entre dos pasos', () => {
  it('a mitad de camino, la posición es la del medio', () => {
    const runner = createRunner();
    runner.advance(1000 / 60);
    const start = runner.state.players[0]?.position.x ?? 0;
    runner.advance(1500 / 60);
    // Un paso son 165 / 60 = 2,75 píxeles.
    expect(runner.drawPosition(0)?.x).toBeCloseTo(start + 1.375, 6);
  });

  it('la altura del salto también se dibuja entre dos pasos', () => {
    const jump: SimulationCommand = {
      type: 'control',
      playerId: 0,
      move: { x: 0, y: 0 },
      aim: { x: 0, y: 0 },
      jump: true,
      shoot: false,
      swap: null,
      throw: false,
      replace: false,
      mark: false,
    };
    const runner = new SimulationRunner({
      seed: 1,
      content,
      readCommands: () => [{ type: 'join', playerId: 0 }, jump],
    });
    runner.advance(1000 / 60);
    const low = runner.state.players[0]?.height ?? 0;
    runner.advance(1500 / 60);
    const high = runner.state.players[0]?.height ?? 0;
    expect(runner.drawPosition(0)).toMatchObject({ moving: false });
    expect(runner.drawPosition(0)?.height).toBeCloseTo((low + high) / 2, 6);
  });

  it('el que recién se suma se dibuja donde aparece', () => {
    const runner = createRunner();
    runner.advance(1500 / 60);
    expect(runner.drawPosition(0)).toMatchObject(runner.state.players[0]?.position ?? {});
  });

  it('el que no está no tiene posición', () => {
    expect(createRunner().drawPosition(3)).toBeUndefined();
  });
});

it('un tiro se dibuja entre el paso anterior y el actual, y en pausa donde está', () => {
  const runner = createRunner();
  const bullet = {
    position: { x: 100, y: 50 },
    height: 0,
    velocity: { x: 600, y: 0 },
    overCovers: false,
    overPlatforms: false,
    damage: 10,
    radius: 3,
    knockback: 0,
    pierces: false,
    corrosion: null,
    hits: [],
    hasHit: false,
    homingRange: 0,
    homingTurn: 0,
    bounces: 0,
    shot: 0,
    step: 0,
    leaving: null,
  };
  runner.advance(1500 / 60);
  expect(runner.drawBullet(bullet).x).toBeCloseTo(95);
  runner.paused = true;
  expect(runner.drawBullet(bullet)).toEqual(bullet.position);
});

it('un tiro que rebota se dibuja entre sus dos posiciones, sin meterse en la pared', () => {
  const wall = {
    ...{ sprite: 'pared', x: 200, y: 260 },
    footprint: { x: 200, y: 100, width: 30, height: 160 },
  };
  const shoot = (tick: number): SimulationCommand[] => {
    if (tick === 0) return [{ type: 'join', playerId: 0 }];
    const controls = {
      move: { x: 0, y: 0 },
      aim: { x: 1, y: 0 },
      jump: false,
      swap: null,
      throw: false,
      replace: false,
      mark: false,
    };
    return [{ type: 'control', playerId: 0, ...controls, shoot: tick === 1 }];
  };
  const room = { ...content.room, walls: [wall] };
  const runner = new SimulationRunner({
    seed: 1,
    content: { ...content, room },
    readCommands: shoot,
  });
  runner.advance(1000 / 60);
  runner.setLoadout(0, {
    slots: ['bounce', null, null],
    weapons: { pistol: ['nail'], smg: null, cannon: null },
  });
  const drawn: number[] = [];
  for (let frame = 0; frame < 60; frame++) {
    runner.advance(1000 / 240);
    drawn.push(...runner.state.bullets.map((bullet) => runner.drawBullet(bullet).x));
  }
  expect(Math.max(...drawn)).toBeGreaterThan(190);
  expect(Math.max(...drawn)).toBeLessThanOrEqual(200);
});

it('cambiar la build de un jugador no toca la de los demás', () => {
  const join: SimulationCommand[] = [
    { type: 'join', playerId: 0 },
    { type: 'join', playerId: 1 },
  ];
  const runner = new SimulationRunner({ seed: 1, content, readCommands: () => join });
  runner.advance(1000 / 60);
  const weapons = { pistol: ['nail', 'bounce'], smg: null, cannon: null };
  runner.setLoadout(1, { slots: ['double', null, null], weapons });
  const [one, other] = runner.state.players;
  expect(one).toMatchObject({
    slots: [null, null, null],
    weapons: { pistol: { pieces: ['nail'] } },
  });
  expect(other).toMatchObject({
    slots: ['double', null, null],
    weapons: { pistol: { pieces: ['nail', 'bounce'] } },
  });
});

describe('pausa y paso a paso', () => {
  it('en pausa solo avanza los pasos pedidos', () => {
    const runner = createRunner();
    runner.advance(1000 / 60);
    runner.paused = true;
    runner.advance(1000);
    expect(runner.state.tick).toBe(1);
    runner.requestStep();
    runner.advance(1000 / 60);
    runner.advance(1000 / 60);
    expect(runner.state.tick).toBe(2);
    expect(runner.drawPosition(0)).toMatchObject(runner.state.players[0]?.position ?? {});
  });

  it('al seguir no recupera el tiempo de la pausa ni los pasos pedidos sin pausa', () => {
    const runner = createRunner();
    runner.requestStep();
    runner.paused = true;
    runner.advance(5000);
    runner.paused = false;
    runner.advance(1000 / 60);
    expect(runner.state.tick).toBe(1);
  });
});

it('cambiar la sala repone las coberturas rotas, y la partida sigue', () => {
  const runner = createRunner();
  const cover = { sprite: 'caja', x: 10, y: 10 };
  runner.content = { ...content, room: { ...content.room, covers: [cover] } };
  runner.advance(1000 / 60);
  runner.state.covers = [{ index: 0, health: 0, fuse: null, litBy: null }];
  expect(runner.room.covers).toEqual([]);
  runner.changeRoom({ ...content.room, covers: [cover, cover] });
  expect(runner.room.covers).toHaveLength(2);
  expect(runner.state.tick).toBe(1);
});

it('al entrar a otra sala, cada uno aparece en su lugar', () => {
  const runner = createRunner();
  for (let step = 0; step < 30; step++) runner.advance(1000 / 60);
  runner.enterRoom(content.room);
  expect(runner.state.players[0]).toMatchObject({
    position: content.room.playerSpawns[0],
    height: 0,
  });
});

it('a quien se lo lleva una cinta no se lo ve caminar', () => {
  const area = { x: 0, y: 0, width: 640, height: 360 };
  const room = { ...content.room, hazards: [{ type: 'belt' as const, area }] };
  const readCommands = (tick: number) => (tick > 5 ? [] : runRight(tick));
  const runner = new SimulationRunner({ seed: 1, content: { ...content, room }, readCommands });
  for (let step = 0; step < 4; step++) runner.advance(1000 / 60);
  expect(runner.drawPosition(0)?.moving).toBe(true);
  const { x } = runner.drawPosition(0) ?? { x: 0 };
  for (let step = 0; step < 6; step++) runner.advance(1000 / 60);
  expect(runner.drawPosition(0)?.x).toBeGreaterThan(x);
  expect(runner.drawPosition(0)?.moving).toBe(false);
});

it('un contenido nuevo vale desde el paso siguiente, sin reiniciar', () => {
  const runner = createRunner();
  runner.advance(1000 / 60);
  const start = runner.state.players[0]?.position.x ?? 0;
  runner.content = { ...content, players: { ...content.players, runSpeed: 330 } };
  runner.advance(1000 / 60);
  expect(runner.state.players[0]?.position.x).toBeCloseTo(start + 5.5);
});

it('al cambiar la sala se van las Rats: donde estaban puede haber una pared', () => {
  const kinds = { rat: { from: 1, count: 3, growth: 0, most: 3 } };
  const withRats = { ...content, waves: { ...content.waves, kinds } };
  const runner = new SimulationRunner({ seed: 1, content: withRats, readCommands: runRight });
  for (let step = 0; step < 100; step++) runner.advance(1000 / 60);
  expect(runner.state.enemies.alive).toHaveLength(3);
  runner.changeRoom(content.room);
  expect(runner.state.enemies).toMatchObject({ alive: [], wave: 0, waitedTicks: 0 });
});
