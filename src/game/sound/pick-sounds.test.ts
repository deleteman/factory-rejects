import { describe, expect, it } from 'vitest';
import { CHASSIS_NAMES } from '../../core/content/schemas';
import type { SimulationEvent } from '../../core/simulation/events';
import { pickSounds, SOUND_NAMES, SoundGaps, soundOf, type SoundName } from './pick-sounds';

const HERE = { position: { x: 0, y: 0 }, height: 0 };
const blast = (executions: number): SimulationEvent => ({
  ...{ type: 'weaponExploded', playerId: 0, chassis: 'smg', executions },
  ...HERE,
});
const hit: SimulationEvent = { type: 'bulletHit', piece: 'nail', size: 1, ...HERE };

const heard = (events: SimulationEvent[], feet: SoundName[] = []) =>
  pickSounds({ events, feet, most: 8 });

describe('qué suena', () => {
  it('cada arma dispara con su sonido', () => {
    const sounds = CHASSIS_NAMES.map((chassis) =>
      soundOf({ type: 'weaponFired', playerId: 0, chassis }),
    );
    expect(sounds).toEqual(CHASSIS_NAMES.map((chassis) => `disparo-${chassis}`));
    expect(SOUND_NAMES).toEqual(expect.arrayContaining(sounds));
  });

  it('la Streak suena al llegar a x2 y x3, y al perderlos', () => {
    const raised = (['x1', 'x2', 'x3'] as const).map((level) =>
      soundOf({ type: 'streakRaised', playerId: 0, level }),
    );
    const cut = (['x1', 'x2', 'x3'] as const).map((lost) =>
      soundOf({ type: 'streakCut', playerId: 0, lost, level: null }),
    );
    expect(raised).toEqual([null, 'streak-sube', 'streak-sube']);
    expect(cut).toEqual([null, 'streak-se-corta', 'streak-se-corta']);
  });

  it('lo mismo varias veces en un cuadro suena una sola', () => {
    expect([...heard([hit, hit, hit])]).toEqual([['golpe', 1]]);
  });

  it('dos cosas distintas suenan las dos', () => {
    const fired: SimulationEvent = { type: 'weaponFired', playerId: 0, chassis: 'pistol' };
    expect([...heard([fired, hit]).keys()]).toEqual(['disparo-pistol', 'golpe']);
  });

  it('un arma llena explota más fuerte que una vacía, y de varias manda la más fuerte', () => {
    const full = heard([blast(8)]).get('explosion-arma');
    const empty = heard([blast(1)]).get('explosion-arma') ?? 0;
    expect(full).toBe(1);
    expect(empty).toBeGreaterThan(0.5);
    expect(empty).toBeLessThan(0.6);
    expect(heard([blast(1), blast(8), blast(2)]).get('explosion-arma')).toBe(1);
  });

  it('el golpe a una Rat no suena dos veces: ya suena el del tiro', () => {
    expect(heard([{ type: 'enemyHit', enemy: 1 }]).size).toBe(0);
  });

  it('un crítico suena además del golpe, y uno común no agrega nada', () => {
    const dealt = (critical: boolean): SimulationEvent => ({
      ...{
        type: 'damageDealt',
        playerId: 0,
        enemy: 1,
        kind: 'rat',
        damage: 10,
        critical,
        barrel: false,
      },
      ...HERE,
    });
    expect([...heard([dealt(false), hit]).keys()]).toEqual(['golpe']);
    expect([...heard([dealt(true), hit]).keys()]).toEqual(['critico', 'golpe']);
  });
});

it('los pies de varios en un mismo cuadro suenan una sola vez, junto con lo demás', () => {
  expect([...heard([hit], ['paso', 'paso', 'caida']).keys()]).toEqual(['paso', 'caida', 'golpe']);
});

describe('espera entre repeticiones', () => {
  it('no repite antes de tiempo, y no frena a los demás', () => {
    const gaps = new SoundGaps();
    expect(gaps.take('golpe', { nowMs: 0, gapMs: 50 })).toBe(true);
    expect(gaps.take('golpe', { nowMs: 49, gapMs: 50 })).toBe(false);
    expect(gaps.take('explosion', { nowMs: 49, gapMs: 50 })).toBe(true);
    expect(gaps.take('golpe', { nowMs: 50, gapMs: 50 })).toBe(true);
  });
});
