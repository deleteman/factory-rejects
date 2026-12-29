import { describe, expect, it } from 'vitest';
import type { Room } from '../../content/room-schema';
import type { GameContent } from '../../content/schemas';
import { testContent } from '../../content/test-content';
import type { Vector } from '../../math/vector';
import type { PlayerId } from '../commands';
import type { SimulationEvent } from '../events';
import { createPlayer } from '../health';
import { createSimulation, type HealthDropState } from '../simulation-state';
import { stepSimulation } from '../step-simulation';
import { STILL } from '../test-shooter';
import { dropHealth } from './health-drops';

const COUNT = 4000;
const DURATION = 6 * 60;

const killed = (kind: string, position = { x: 300, y: 100 }, height = 0): SimulationEvent => ({
  ...{ type: 'enemyKilled', enemy: 0, kind, position, height, cause: 'shot', killers: [0] },
});

const lying = (position: Vector, changes: Partial<HealthDropState> = {}): HealthDropState => ({
  ...{ id: 0, position: { ...position }, height: 0, velocity: { ...STILL }, rise: 0 },
  ...{ landed: true, ticks: 0, ...changes },
});

/** Un jugador por cada vida, en fila desde (100, 180) y separados por 10 píxeles. */
function game({
  healths = [50],
  drop = 1,
  room = {},
}: { healths?: number[]; drop?: number; room?: Partial<Room> } = {}) {
  const { rat } = testContent.enemies.kinds;
  if (!rat) throw new Error('Falta la Rat');
  const content: GameContent = {
    ...testContent,
    room: { ...testContent.room, ...room },
    enemies: { kinds: { rat, lucky: { ...rat, healthDrop: drop } } },
  };
  const state = createSimulation(1);
  state.players = healths.map((health, id) => ({
    ...createPlayer(id as PlayerId, content),
    ...{ health, position: { x: 100 + id * 10, y: 180 } },
  }));
  return {
    state,
    drops: state.healthDrops,
    kill: (...events: SimulationEvent[]) => {
      dropHealth(state, events, content);
    },
    step: (ticks = 1) =>
      Array.from({ length: ticks }, () => stepSimulation(state, [], content)).flat(),
    healths: () => state.players.map(({ health }) => health),
  };
}

describe('soltar vida', () => {
  it('cada tipo la suelta con su chance', () => {
    const { drops, kill } = game({ drop: 0.15 });
    kill(...Array.from({ length: COUNT }, () => killed('lucky')));
    expect(drops.lying.length / COUNT).toBeCloseTo(0.15, 1);
  });

  it('con chance cero no cae ninguna, y no se gasta azar', () => {
    const { state, drops, kill } = game();
    const { value } = state.random;
    kill(killed('rat'));
    expect(drops.lying).toEqual([]);
    expect(state.random.value).toBe(value);
  });

  it('sale de donde murió, rebota y queda quieta en el piso', () => {
    const { drops, kill, step } = game();
    kill(killed('lucky', { x: 300, y: 100 }, 12));
    const [drop] = drops.lying;
    expect(drop).toMatchObject({ position: { x: 300, y: 100 }, height: 12, landed: false });
    step(10);
    expect(drop?.height).toBeGreaterThan(12);
    step(170);
    expect(drop).toMatchObject({ height: 0, rise: 0, landed: true });
  });
});

describe('agarrarla', () => {
  it('con pasar por encima cura 20, solo a quien la agarra', () => {
    const { drops, step, healths } = game({ healths: [50, 50] });
    drops.lying = [lying({ x: 96, y: 180 })];
    expect(step()).toContainEqual({ type: 'healthPicked', playerId: 0, healed: 20 });
    expect(healths()).toEqual([70, 50]);
    expect(drops.lying).toEqual([]);
  });

  it('se la lleva el más cercano, aunque se haya sumado después', () => {
    const { drops, step, healths } = game({ healths: [50, 50] });
    drops.lying = [lying({ x: 108, y: 180 })];
    step();
    expect(healths()).toEqual([50, 70]);
  });

  it('no pasa del máximo, y avisa cuánto curó de verdad', () => {
    const { drops, step, healths } = game({ healths: [95] });
    drops.lying = [lying({ x: 100, y: 180 })];
    expect(step()).toContainEqual({ type: 'healthPicked', playerId: 0, healed: 5 });
    expect(healths()).toEqual([100]);
  });

  it('con la vida llena no la gasta: queda para otro', () => {
    const { drops, step, healths } = game({ healths: [100, 50] });
    drops.lying = [lying({ x: 100, y: 180 })];
    step();
    expect(healths()).toEqual([100, 70]);
  });

  it('dos juntas curan de a una: la que sobra queda en el piso', () => {
    const { drops, step, healths } = game({ healths: [90] });
    drops.lying = [lying({ x: 100, y: 180 }), lying({ x: 100, y: 180 }, { id: 1 })];
    step();
    expect(healths()).toEqual([100]);
    expect(drops.lying.map(({ id }) => id)).toEqual([1]);
  });

  it.each([
    ['un caído', { healths: [0, 50] }, lying({ x: 85, y: 180 })],
    ['quien pasa lejos', {}, lying({ x: 121, y: 180 })],
    ['quien está abajo', {}, lying({ x: 100, y: 180 }, { height: 24, rise: 60 })],
    ['nadie, mientras cae', {}, lying({ x: 100, y: 180 }, { landed: false, rise: 100 })],
  ])('no la agarra %s', (_who, options, drop) => {
    const { drops, step } = game(options);
    drops.lying = [drop];
    expect(step().filter(({ type }) => type === 'healthPicked')).toEqual([]);
    expect(drops.lying).toHaveLength(1);
  });
});

describe('desaparecer', () => {
  it('a los 6 segundos de tocar el piso', () => {
    const { drops, step } = game();
    drops.lying = [lying({ x: 400, y: 60 })];
    step(DURATION - 1);
    expect(drops.lying).toHaveLength(1);
    step();
    expect(drops.lying).toEqual([]);
  });

  it('mientras cae no le corre el tiempo', () => {
    const { drops, step } = game();
    drops.lying = [lying({ x: 400, y: 60 }, { landed: false, height: 100, rise: 0 })];
    step(10);
    expect(drops.lying).toMatchObject([{ landed: false, ticks: 0 }]);
  });

  it('cuando la sala vuelve a empezar', () => {
    const { state, drops, step } = game({ healths: [0] });
    let restarted = false;
    for (let i = 0; i < 600 && !restarted; i++) {
      drops.lying = [lying({ x: 400, y: 60 })];
      restarted = step().some(({ type }) => type === 'roomRestarted');
    }
    expect(restarted).toBe(true);
    expect(state.healthDrops.lying).toEqual([]);
  });
});
