import { describe, expect, it } from 'vitest';
import type { GameContent } from '../../core/content/schemas';
import type { SimulationCommand } from '../../core/simulation/commands';
import { SimulationRunner } from './simulation-runner';

const content: GameContent = {
  players: { runSpeed: 165, bodyRadius: 8 },
  testRoom: { width: 640, height: 360 },
};

/** El jugador se suma en el primer paso y corre a la derecha. */
function runRight(tick: number): SimulationCommand[] {
  if (tick === 0) return [{ type: 'join', playerId: 0 }];
  return [{ type: 'control', playerId: 0, move: { x: 1, y: 0 }, aim: { x: 0, y: 0 } }];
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

  it('el que recién se suma se dibuja donde aparece', () => {
    const runner = createRunner();
    runner.advance(1500 / 60);
    expect(runner.drawPosition(0)).toEqual(runner.state.players[0]?.position);
  });

  it('el que no está no tiene posición', () => {
    expect(createRunner().drawPosition(3)).toBeUndefined();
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
    expect(runner.drawPosition(0)).toEqual(runner.state.players[0]?.position);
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

it('un contenido nuevo vale desde el paso siguiente, sin reiniciar', () => {
  const runner = createRunner();
  runner.advance(1000 / 60);
  const start = runner.state.players[0]?.position.x ?? 0;
  runner.content = { ...content, players: { ...content.players, runSpeed: 330 } };
  runner.advance(1000 / 60);
  expect(runner.state.players[0]?.position.x).toBeCloseTo(start + 5.5);
});
