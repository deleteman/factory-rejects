import { describe, expect, it } from 'vitest';
import players from '../../../content/jugadores.json';
import { testContent } from '../content/test-content';
import type { Vector } from '../math/vector';
import { createSimulation, type PlayerState, type SimulationState } from './simulation-state';
import { stepSimulation } from './step-simulation';

// Las reglas valen para los números del juego, no solo para los de prueba.
const content = { ...testContent, players };
const STILL = { x: 0, y: 0 };
const LEFT = { x: -1, y: 0 };
/** 0,45 y 0,3 segundos. */
const AIR_TICKS = 27;
const LANDING_TICKS = 18;

function start(): { state: SimulationState; player: PlayerState } {
  const state = createSimulation(1);
  stepSimulation(state, [{ type: 'join', playerId: 0 }], content);
  const [player] = state.players;
  if (!player) throw new Error('El jugador no se sumó');
  player.position.x = 600;
  return { state, player };
}

function step(state: SimulationState, move: Vector, jump: boolean, ticks = 1): void {
  for (let tick = 0; tick < ticks; tick++) {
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
  }
}

/** Píxeles por segundo en el próximo paso, corriendo a la izquierda. */
function speedOfNextStep(state: SimulationState, player: PlayerState): number {
  const before = player.position.x;
  step(state, LEFT, false);
  return (before - player.position.x) * 60;
}

describe('velocidades de la tabla del GDD', () => {
  it('en el aire va a 190 píxeles por segundo', () => {
    const { state, player } = start();
    step(state, LEFT, true);
    expect(speedOfNextStep(state, player)).toBeCloseTo(190, 6);
  });

  it('al aterrizar va a 110 durante 0,3 segundos, y después vuelve a 165', () => {
    const { state, player } = start();
    step(state, LEFT, true);
    step(state, LEFT, false, AIR_TICKS - 1);
    for (let tick = 0; tick < LANDING_TICKS; tick++) {
      expect(speedOfNextStep(state, player)).toBeCloseTo(110, 6);
    }
    expect(speedOfNextStep(state, player)).toBeCloseTo(165, 6);
  });

  it('saltar sin parar es más lento que correr', () => {
    const { state, player } = start();
    const cycle = AIR_TICKS + LANDING_TICKS;
    step(state, LEFT, true, cycle * 3);
    expect(600 - player.position.x).toBeLessThan((165 / 60) * cycle * 3);
  });
});

describe('recorrido del salto', () => {
  it('sube hasta 36 píxeles y vuelve al piso en 0,45 segundos', () => {
    const { state, player } = start();
    const heights: number[] = [];
    for (let tick = 0; tick < AIR_TICKS; tick++) {
      step(state, STILL, tick === 0);
      heights.push(player.height);
    }
    expect(Math.max(...heights)).toBeGreaterThan(35.5);
    expect(Math.max(...heights)).toBeLessThanOrEqual(36);
    expect(heights.slice(0, -1).every((height) => height > 0)).toBe(true);
    expect(heights.at(-1)).toBe(0);
  });

  it('sin moverse, salta en el lugar', () => {
    const { state, player } = start();
    step(state, STILL, true, AIR_TICKS);
    expect(player.position.x).toBe(600);
  });

  it('en el aire se puede cambiar de dirección', () => {
    const { state, player } = start();
    step(state, LEFT, true);
    const before = { ...player.position };
    step(state, { x: 0, y: 1 }, false);
    expect(player.position.x).toBe(before.x);
    expect(player.position.y).toBeGreaterThan(before.y);
  });

  it('en el aire tampoco se sale de la sala', () => {
    const { state, player } = start();
    player.position.x = 10;
    step(state, LEFT, true, 5);
    expect(player.position.x).toBe(8);
  });

  it('si deja de recibir acciones en el aire, igual cae', () => {
    const { state, player } = start();
    step(state, STILL, true);
    for (let tick = 0; tick < AIR_TICKS; tick++) stepSimulation(state, [], content);
    expect(player.height).toBe(0);
  });
});

it('no puede volver a saltar hasta que pasan los 0,3 segundos del aterrizaje', () => {
  const { state, player } = start();
  step(state, STILL, true, AIR_TICKS);
  for (let tick = 0; tick < LANDING_TICKS; tick++) {
    step(state, STILL, true);
    expect(player.height).toBe(0);
  }
  step(state, STILL, true);
  expect(player.height).toBeGreaterThan(0);
});
