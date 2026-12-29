import { describe, expect, it } from 'vitest';
import { planChain } from '../../chain/chain';
import type { ChassisName } from '../../content/schemas';
import { testContent } from '../../content/test-content';
import type { SimulationCommand } from '../commands';
import type { SimulationEvent } from '../events';
import { createSimulation } from '../simulation-state';
import { stepSimulation } from '../step-simulation';
import { RIGHT, STILL } from '../test-shooter';
import { createWeapons } from './weapons';

type Controls = Partial<Extract<SimulationCommand, { type: 'control' }>>;
const THREE = ['nail', 'onHit', 'blast'];

function game(weapons: Partial<Record<ChassisName, string[]>>, slots: (string | null)[] = []) {
  const state = createSimulation(1);
  stepSimulation(state, [{ type: 'join', playerId: 0 }], testContent);
  const [player] = state.players;
  if (!player) throw new Error('El jugador no se sumó');
  player.position = { x: 100, y: 180 };
  const all = { pistol: null, smg: null, cannon: null, ...weapons };
  const fixed = [0, 1, 2].map((slot) => slots[slot] ?? null);
  Object.assign(player, createWeapons({ slots: fixed, weapons: all }, testContent));
  const step = (controls: Controls = {}, ticks = 1): SimulationEvent[] => {
    const idle = { move: STILL, aim: RIGHT, jump: false, shoot: false, swap: null };
    const buttons = { throw: false, replace: false, mark: false };
    return Array.from({ length: ticks }, () =>
      stepSimulation(
        state,
        [{ type: 'control', playerId: 0, ...idle, ...buttons, ...controls }],
        testContent,
      ),
    ).flat();
  };
  /** Marca la pieza de ese lugar, contando desde 1, tira y espera a que llegue. */
  const eat = (place: number) => {
    step({ mark: true }, place);
    return step({ throw: true }).concat(step({}, 60));
  };
  const eaten = (events: readonly SimulationEvent[]) =>
    events.filter((event) => event.type === 'pieceEaten');
  return { state, player, step, eat, eaten };
}

describe('marcar', () => {
  it('recorre ninguna, primera, segunda, tercera y ninguna', () => {
    const { player, step } = game({ pistol: THREE });
    expect(player.weapons.pistol?.marked).toBeNull();
    const visited = Array.from({ length: 5 }, () => {
      step({ mark: true });
      return player.weapons.pistol?.marked;
    });
    expect(visited).toEqual([0, 1, 2, null, 0]);
  });

  it('con una sola pieza: ninguna, esa y ninguna', () => {
    const { player, step } = game({ pistol: ['nail'] });
    step({ mark: true });
    expect(player.weapons.pistol?.marked).toBe(0);
    step({ mark: true });
    expect(player.weapons.pistol?.marked).toBeNull();
  });

  it('cada arma recuerda la suya aunque no la esté usando', () => {
    const { player, step } = game({ pistol: THREE, smg: ['acid', 'blast'] });
    step({ mark: true }, 2);
    step({ swap: 'smg' });
    expect(player.weapons.smg?.marked).toBeNull();
    step({ mark: true });
    expect(player.weapons.pistol?.marked).toBe(1);
    expect(player.weapons.smg?.marked).toBe(0);
  });

  it('una recién agarrada viene sin ninguna marcada, también al reemplazar', () => {
    const { state, player, step } = game({ pistol: ['nail'] });
    step({ mark: true });
    state.floorWeapons.lying = [
      {
        ...{ id: 0, chassis: 'pistol', pieces: ['saw'], shots: 60, position: { x: 104, y: 180 } },
        ...{ height: 0, velocity: STILL, rise: 0, landed: true, basicOf: null },
      },
    ];
    step({ replace: true });
    expect(player.weapons.pistol).toMatchObject({ pieces: ['saw'], marked: null });
    // La vieja se tiró con las reglas de siempre: su pieza marcada vuelve.
    step({}, 60);
    expect(player.slots).toEqual(['nail', null, null]);
  });

  it('sin arma, o caído, no hace nada', () => {
    const { player, step } = game({ pistol: ['nail'] });
    player.health = 0;
    step({ mark: true });
    expect(player.weapons.pistol?.marked).toBeNull();
    player.health = 100;
    player.weapons.pistol = null;
    expect(() => step({ mark: true })).not.toThrow();
  });
});

describe('comer', () => {
  it('sin ninguna marcada, la build queda igual', () => {
    const { player, step, eaten } = game({ pistol: THREE }, ['double', null, null]);
    const events = step({ throw: true }).concat(step({}, 60));
    expect(eaten(events)).toEqual([]);
    expect(player.slots).toEqual(['double', null, null]);
  });

  it('la pieza vuelve en medio segundo desde la explosión', () => {
    const { state, step, eaten } = game({ pistol: THREE });
    step({ mark: true });
    step({ throw: true });
    let events: SimulationEvent[] = [];
    while (!events.some(({ type }) => type === 'weaponExploded')) events = step();
    expect(state.keptPieces).toMatchObject([{ playerId: 0, piece: 'nail', ticks: 0 }]);
    expect(state.keptPieces[0]?.from.x).toBeCloseTo(244);
    expect(eaten(step({}, 29))).toEqual([]);
    expect(eaten(step())).toEqual([
      { type: 'pieceEaten', playerId: 0, piece: 'nail', slot: 0, lost: null },
    ]);
    expect(state.keptPieces).toEqual([]);
  });

  it('primero llena los vacíos, y después reemplaza 1, 2, 3 y vuelve a 1', () => {
    const { player, step, eat, eaten } = game({ pistol: ['nail'] });
    const pieces = ['nail', 'saw', 'acid', 'lava', 'blast', 'bounce', 'magnet'];
    const eatenIn = pieces.map((piece) => {
      player.weapons.pistol = { pieces: [piece], shots: 0, cooldown: 0, marked: null };
      const [event] = eaten(eat(1));
      return event?.type === 'pieceEaten' ? [event.slot, event.lost] : null;
    });
    expect(eatenIn).toEqual([
      [0, null],
      [1, null],
      [2, null],
      [0, 'nail'],
      [1, 'saw'],
      [2, 'acid'],
      [0, 'lava'],
    ]);
    expect(player.slots).toEqual(['magnet', 'blast', 'bounce']);
    step();
  });

  it('un vacío del medio se llena primero, sin mover la marca', () => {
    const { player, eat } = game({ pistol: ['saw'] }, ['double', null, 'bounce']);
    player.nextSlot = 2;
    eat(1);
    expect(player).toMatchObject({ slots: ['double', 'saw', 'bounce'], nextSlot: 2 });
  });

  it('la que se tira sola al vaciarse también conserva la marcada', () => {
    const { player, step } = game({ pistol: ['saw'], smg: ['nail'] });
    if (player.weapons.pistol) player.weapons.pistol.shots = 0;
    step({ mark: true });
    step({ shoot: true });
    step({}, 60);
    expect(player.slots).toEqual(['saw', null, null]);
  });

  it('dos en camino entran en el orden en que llegan', () => {
    const { player, step } = game({ pistol: ['saw'], smg: ['nail'] });
    step({ mark: true });
    step({ throw: true });
    step({ mark: true });
    step({ throw: true });
    step({}, 60);
    expect(player.slots).toEqual(['saw', 'nail', null]);
  });

  it('si la sala vuelve a empezar, no llega ninguna', () => {
    const { state, player, step } = game({ pistol: ['saw'] });
    player.health = 0;
    step({}, 80);
    state.keptPieces = [{ playerId: 0, piece: 'saw', from: RIGHT, height: 0, ticks: 0 }];
    step({}, 40);
    expect(state.keptPieces).toEqual([]);
    expect(state.players[0]?.slots).toEqual([null, null, null]);
  });
});

it('el ejemplo completo del GDD: tirar el Cannon con On Hit marcada cambia las tres armas', () => {
  const { player, step } = game({ pistol: ['saw'], smg: ['acid', 'blast'], cannon: THREE }, [
    'double',
    'bounce',
    'magnet',
  ]);
  player.nextSlot = 2;
  const planOf = (weapon: string[]) =>
    planChain({ slots: player.slots, weapon }, testContent).map(
      ({ piece, copies, bounces, homingRange, triggers }) => ({
        ...{ piece, copies, bounces, homing: homingRange > 0, triggers },
      }),
    );
  const twoOf = (piece: string, homing: boolean, triggers: string[] = []) => ({
    ...{ piece, copies: 2, bounces: 3, homing, triggers },
  });
  const repeated = (piece: string) => ({
    ...{ piece, copies: 1, bounces: 0, homing: false, triggers: [] },
  });
  expect(planOf(['saw'])).toEqual([twoOf('saw', true)]);
  expect(planOf(['acid', 'blast'])).toEqual([twoOf('acid', true), repeated('blast')]);
  expect(planOf(THREE)).toEqual([twoOf('nail', true, ['hit']), repeated('blast')]);

  step({ swap: 'cannon' });
  if (player.weapons.cannon) player.weapons.cannon.shots = 12;
  step({ mark: true }, 2);
  const events = step({ throw: true }).concat(step({}, 60));
  expect(events).toContainEqual(expect.objectContaining({ type: 'weaponExploded', executions: 6 }));
  expect(events).toContainEqual({
    ...{ type: 'pieceEaten', playerId: 0, piece: 'onHit', slot: 2, lost: 'magnet' },
  });
  expect(player).toMatchObject({
    slots: ['double', 'bounce', 'onHit'],
    active: 'pistol',
    weapons: { pistol: { pieces: ['saw'] }, smg: { pieces: ['acid', 'blast'] }, cannon: null },
    // La próxima reemplaza a Double.
    nextSlot: 0,
  });
  expect(planOf(['saw'])).toEqual([twoOf('saw', false, ['hit']), repeated('saw')]);
  expect(planOf(['acid', 'blast'])).toEqual([twoOf('acid', false, ['hit']), repeated('blast')]);
});
