import { describe, expect, it } from 'vitest';
import type { ChassisName } from '../../content/schemas';
import { testContent } from '../../content/test-content';
import type { SimulationCommand } from '../commands';
import { createSimulation } from '../simulation-state';
import { stepSimulation } from '../step-simulation';
import { RIGHT, STILL } from '../test-shooter';
import { createWeapons } from './weapons';

type Controls = Partial<Extract<SimulationCommand, { type: 'control' }>>;

/** Un jugador que apunta a la derecha con un arma sola, cargada con esas piezas. */
function game(chassis: ChassisName, pieces: string[] = ['nail']) {
  const state = createSimulation(1);
  stepSimulation(state, [{ type: 'join', playerId: 0 }], testContent);
  const [player] = state.players;
  if (!player) throw new Error('El jugador no se sumó');
  player.position = { x: 100, y: 180 };
  const weapons = { pistol: null, smg: null, cannon: null, [chassis]: pieces };
  Object.assign(player, createWeapons({ slots: [null, null, null], weapons }, testContent));
  const step = (controls: Controls = {}) => {
    const idle = { move: STILL, aim: RIGHT, jump: false, shoot: false, swap: null };
    const buttons = { throw: false, replace: false, mark: false };
    return stepSimulation(
      state,
      [{ type: 'control', playerId: 0, ...idle, ...buttons, ...controls }],
      testContent,
    ).filter(({ type }) => type === 'weaponFired' || type === 'weaponThrown');
  };
  return { player, step };
}

describe('aviso de disparo', () => {
  it.each(['pistol', 'smg', 'cannon'] as const)('dice con qué arma: %s', (chassis) => {
    expect(game(chassis).step({ shoot: true })).toEqual([
      { type: 'weaponFired', playerId: 0, chassis },
    ]);
  });

  it('es uno solo aunque la cadena suelte varios tiros', () => {
    expect(game('pistol', ['double', 'nail']).step({ shoot: true })).toHaveLength(1);
  });

  it('no sale mientras el arma espera', () => {
    const { step } = game('cannon');
    step({ shoot: true });
    expect(step({ shoot: true })).toEqual([]);
  });
});

describe('aviso de tirada', () => {
  it('sale al tirarla', () => {
    expect(game('smg').step({ throw: true })).toEqual([
      { type: 'weaponThrown', playerId: 0, chassis: 'smg' },
    ]);
  });

  it('sale cuando se tira sola, por vacía', () => {
    const { player, step } = game('pistol');
    if (player.weapons.pistol) player.weapons.pistol.shots = 0;
    expect(step({ shoot: true })).toEqual([
      { type: 'weaponThrown', playerId: 0, chassis: 'pistol' },
    ]);
  });

  it('no sale sin un arma en la mano', () => {
    const { player, step } = game('pistol');
    player.weapons.pistol = null;
    expect(step({ throw: true })).toEqual([]);
  });
});
