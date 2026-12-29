import { describe, expect, it } from 'vitest';
import type { Room } from '../content/room-schema';
import { testContent } from '../content/test-content';
import type { Vector } from '../math/vector';
import { distanceBetween } from '../navigation/chase-field';
import type { PlayerId, SimulationCommand } from './commands';
import type { SimulationEvent } from './events';
import { createSimulation, type EnemyState } from './simulation-state';
import { stepSimulation } from './step-simulation';

const STILL = { x: 0, y: 0 };
const RIGHT = { x: 1, y: 0 };
const CENTER = { x: 300, y: 180 };

function ratAt(position: Vector, id = 0): EnemyState {
  return {
    id,
    kind: 'rat',
    position: { ...position },
    height: 0,
    motion: { type: 'grounded' },
    facing: RIGHT,
    health: 20,
    push: STILL,
    corrosion: null,
    gun: null,
    hitBy: [],
  };
}

/** El primer jugador está en (300, 180), y los demás, en su lugar de aparición. */
function fight({
  rats = [],
  players = 1,
  room = {},
}: { rats?: Vector[]; players?: number; room?: Partial<Room> } = {}) {
  const content = { ...testContent, room: { ...testContent.room, ...room } };
  const state = createSimulation(1);
  const ids = Array.from({ length: players }, (_player, index) => index as PlayerId);
  stepSimulation(
    state,
    ids.map((playerId) => ({ type: 'join', playerId })),
    content,
  );
  const player = (index = 0) => {
    const found = state.players[index];
    if (!found) throw new Error('Falta un jugador');
    return found;
  };
  player().position = { ...CENTER };
  state.enemies.alive = rats.map(ratAt);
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
    return Array.from({ length: ticks }, () =>
      stepSimulation(state, [{ type: 'control', playerId: 0, ...idle, ...controls }], content),
    ).flat();
  };
  return { state, player, step };
}

const BESIDE = { x: 314, y: 180 };

describe('un golpe', () => {
  it('una Rat saca 10 al tocar', () => {
    const { player, step } = fight({ rats: [BESIDE] });
    expect(step()).toEqual([{ type: 'playerHit', playerId: 0 }]);
    expect(player().health).toBe(90);
  });

  it('varias a la vez sacan lo mismo que una', () => {
    const { player, step } = fight({ rats: [BESIDE, { x: 286, y: 180 }, { x: 300, y: 194 }] });
    step();
    expect(player().health).toBe(90);
  });

  it('después hay medio segundo sin recibir otro', () => {
    const { state, step } = fight({ rats: [BESIDE] });
    const hits: number[] = [];
    for (let tick = 0; tick < 31; tick++) {
      // Siempre encima, aunque el golpe la aleje.
      state.enemies.alive = [ratAt(state.players[0]?.position ?? CENTER)];
      if (step().length > 0) hits.push(tick);
    }
    expect(hits).toEqual([0, 30]);
  });

  it('empuja al jugador 24 píxeles para el otro lado, sin sacarle el control', () => {
    const still = fight({ rats: [BESIDE] });
    still.step(25);
    expect(still.player().position.x).toBeCloseTo(300 - 24, 6);

    const running = fight({ rats: [BESIDE] });
    running.step(1);
    running.step(20, { move: { x: 0, y: -1 } });
    expect(running.player().position.y).toBeCloseTo(180 - (20 * 165) / 60, 6);
  });

  it('una pared frena el retroceso', () => {
    const footprint = { x: 270, y: 150, width: 20, height: 60 };
    const walls = [{ sprite: 'pared', x: 280, y: 210, footprint }];
    const { player, step } = fight({ rats: [BESIDE], room: { walls } });
    step(25);
    expect(player().position.x).toBe(298);
  });

  it('aleja a todas las que lo rodean, para que pueda salir', () => {
    const around = [BESIDE, { x: 286, y: 180 }, { x: 300, y: 194 }, { x: 300, y: 166 }];
    const { state, player, step } = fight({ rats: around });
    step(12);
    for (const { position } of state.enemies.alive) {
      expect(distanceBetween(position, player().position)).toBeGreaterThan(20);
    }
  });

  it('en pleno salto no lo tocan, y al caer las aplasta sin recibir daño', () => {
    const { state, player, step } = fight();
    step(8, { jump: true });
    state.enemies.alive = [ratAt(CENTER)];
    expect(step(19)).toMatchObject([
      { type: 'enemyKilled', cause: 'crushed' },
      { type: 'streakRaised' },
    ]);
    expect(player().health).toBe(100);
  });
});

describe('caer', () => {
  /** El próximo golpe lo voltea. */
  function almostDown(players: number) {
    const setup = fight({ players, rats: [BESIDE] });
    setup.player().health = 10;
    return setup;
  }

  it('sin vida cae, y no se mueve ni dispara', () => {
    const { state, player, step } = almostDown(2);
    expect(step()).toEqual([{ type: 'playerDown', playerId: 0 }]);
    step(25);
    const { x, y } = player().position;
    step(10, { move: RIGHT, aim: RIGHT, shoot: true, jump: true });
    expect(player()).toMatchObject({ health: 0, height: 0, position: { x, y } });
    expect(state.bullets).toEqual([]);
  });

  it('las Rats lo dejan y van por los que siguen en pie', () => {
    const { player, step } = almostDown(2);
    expect(step(90)).toContainEqual({ type: 'playerHit', playerId: 1 });
    expect(player(1).health).toBeLessThan(100);
  });

  it('mientras quede alguien, espera: la sala sigue', () => {
    const { player, step } = almostDown(2);
    player(1).safeTicks = 10_000;
    expect(step(300)).toEqual([{ type: 'playerDown', playerId: 0 }]);
    expect(player().health).toBe(0);
  });
});

describe('si caen todos', () => {
  it('a los 1,5 segundos la sala vuelve a empezar, con todos enteros', () => {
    const { state, player, step } = fight({ players: 2, rats: [BESIDE] });
    state.covers = [{ index: 0, health: 0, fuse: null, litBy: null }];
    player(0).health = 0;
    player(1).health = 0;
    expect(step(89)).toEqual([]);
    expect(step()).toEqual([{ type: 'roomRestarted' }]);
    expect(state).toMatchObject({ covers: [], bullets: [], enemies: { alive: [] } });
    expect(state.players.map(({ health }) => health)).toEqual([100, 100]);
    expect(state.players.map(({ position }) => position)).toEqual(
      testContent.room.playerSpawns.slice(0, 2),
    );
  });

  it('sin nadie en pie, las Rats se quedan quietas', () => {
    const { state, player, step } = fight({ rats: [{ x: 400, y: 180 }] });
    player().health = 0;
    step(60);
    expect(state.enemies.alive[0]?.position).toEqual({ x: 400, y: 180 });
  });
});
