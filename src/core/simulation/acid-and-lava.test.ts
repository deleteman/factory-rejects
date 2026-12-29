import { describe, expect, it } from 'vitest';
import type { Build } from '../chain/chain';
import { arm, ratAt, shooter } from './test-shooter';

/** Le pega un solo tiro a una Rat que está a 100 px, y deja pasar esos pasos desde el golpe. */
function hitRat(build: Partial<Build>, { health = 1000, ticks = 0 } = {}) {
  const game = shooter(build);
  const { state, events, step, fire } = game;
  // Que no muerda: acá no importa.
  game.player.safeTicks = 1_000_000;
  state.enemies.alive = [ratAt(0, 200, health)];
  events.length = 0;
  fire();
  for (let tick = 0; tick < 30 && events.length === 0; tick++) step();
  step(ticks);
  return { ...game, health: () => state.enemies.alive[0]?.health };
}

describe('Acid', () => {
  const acid = { weapon: ['acid'] };

  it('pega poco, y después saca 5 por segundo durante 3 segundos', () => {
    const { state, health, step } = hitRat(acid);
    const lost = [1000 - (health() ?? 0)];
    for (let second = 0; second < 5; second++) {
      step(60);
      lost.push(1000 - (health() ?? 0));
    }
    expect(lost).toEqual([5, 10, 15, 20, 20, 20]);
    expect(state.enemies.alive[0]?.corrosion).toBeNull();
  });

  it('cada mordida avisa, y una sola gota mata a una Rat en 3 segundos', () => {
    const { events, state } = hitRat(acid, { health: 20, ticks: 180 });
    expect(events.map(({ type }) => type)).toEqual([
      'enemyHit',
      'enemyHit',
      'enemyHit',
      'enemyKilled',
      'puddleLeft',
    ]);
    expect(state.enemies.alive).toEqual([]);
  });

  it('no se acumula: otro golpe vuelve a contar los 3 segundos, sin atrasar la mordida', () => {
    const { state, health, step, fire } = hitRat(acid, { ticks: 30 });
    fire();
    step(29);
    // Dos golpes y la primera mordida, que llega al segundo del primero.
    expect(1000 - (health() ?? 0)).toBe(15);
    expect(state.enemies.alive[0]?.corrosion?.bitesLeft).toBe(2);
    step(300);
    expect(1000 - (health() ?? 0)).toBe(5 + 5 + 3 * 5);
  });

  it('con Giant también corroe más fuerte', () => {
    const { health } = hitRat({ slots: ['giant', null, null], ...acid }, { ticks: 240 });
    expect(1000 - (health() ?? 0)).toBe(7.5 * 4);
  });

  it('después de uno gigante, uno común no lo debilita', () => {
    const { state, player, step, fire } = hitRat(
      { slots: ['giant', null, null], ...acid },
      { ticks: 20 },
    );
    arm(player, { weapon: ['acid'] });
    fire();
    step(20);
    expect(state.enemies.alive[0]?.corrosion?.damage).toBe(7.5);
  });

  it('On Kill también actúa si muere después, por el ácido', () => {
    const { state, step } = hitRat({ weapon: ['acid', 'onKill', 'nail'] }, { health: 20 });
    step(170);
    // El tiro ya no existe, pero su cadena espera a ver si la mata.
    expect(state.bullets).toEqual([]);
    expect(state.shots.active).toHaveLength(1);
    step(10);
    expect(state.enemies.alive).toEqual([]);
    expect(state.bullets).toMatchObject([{ damage: 10 }]);
  });

  it('On Hit no vuelve a actuar con cada mordida', () => {
    const { state, step } = hitRat({ weapon: ['acid', 'onHit', 'nail'] }, { health: 20 });
    expect(state.bullets).toHaveLength(1);
    step(180);
    expect(state.enemies.alive).toEqual([]);
    expect(state.bullets).toEqual([]);
  });

  it('cuando se le pasa, el disparo se olvida', () => {
    const { state } = hitRat({ weapon: ['acid', 'onKill'] }, { ticks: 181 });
    expect(state.shots.active).toEqual([]);
  });
});

describe('Lava', () => {
  it('es lenta y mata a una Rat de un tiro', () => {
    const { state, fire } = shooter({ weapon: ['lava'] });
    fire();
    expect(state.bullets).toMatchObject([{ velocity: { x: 430 }, damage: 20, corrosion: null }]);
    const { events } = hitRat({ weapon: ['lava'] }, { health: 20 });
    expect(events).toMatchObject([{ type: 'enemyKilled' }, { type: 'puddleLeft' }]);
  });
});
