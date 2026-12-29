import { describe, expect, it } from 'vitest';
import type { Rect } from '../collision/collision';
import type { RoomPiece } from '../content/room-schema';
import { testContent } from '../content/test-content';
import { createPlayer } from './health';
import { ratAt, shooter } from './test-shooter';

const FUSE = 6;
const BARREL_TOP = 18;

const pieceAt = (footprint: Rect): RoomPiece => ({
  ...{ sprite: 'pieza', footprint, top: BARREL_TOP },
  ...{ x: footprint.x + footprint.width / 2, y: footprint.y + footprint.height },
});
const barrelAt = (x: number): RoomPiece => ({
  ...pieceAt({ x: x - 10, y: 170, width: 20, height: 20 }),
  explosive: true,
});

/** Barriles rojos a la derecha del jugador. El primero está por romperse: le queda un clavo. */
function withBarrels(...covers: RoomPiece[]) {
  const game = shooter({}, { covers });
  game.state.covers = [{ index: 0, health: 10, fuse: null, litBy: null }];
  game.events.length = 0;
  const types = () => game.events.map(({ type }) => type);
  /** Dispara y espera hasta que el primero se enciende. */
  const light = () => {
    game.fire();
    for (let tick = 0; tick < 60 && !types().includes('coverLit'); tick++) game.step();
  };
  return { ...game, light, types };
}

describe('un barril rojo', () => {
  it('al quedarse sin vida se enciende, y explota a la décima de segundo', () => {
    const { events, light, step } = withBarrels(barrelAt(250));
    light();
    expect(events).toEqual([{ type: 'coverLit', cover: 0 }]);
    step(FUSE - 1);
    expect(events).toHaveLength(1);
    step();
    expect(events.slice(1)).toEqual([
      { type: 'coverBroken', cover: 0 },
      { type: 'explosion', position: { x: 250, y: 180 }, height: 0, radius: 64 },
    ]);
  });

  it('antes de eso aguanta lo mismo que las otras coberturas', () => {
    const { state, types, step, fire } = withBarrels(barrelAt(250));
    state.covers = [];
    fire();
    step(20);
    expect(types()).toEqual(['coverHit']);
    expect(state.covers).toEqual([{ index: 0, health: 30, fuse: null, litBy: null }]);
  });

  it('explota una sola vez, aunque le sigan pegando mientras arde', () => {
    const { state, types, light, step, fire } = withBarrels(barrelAt(140));
    light();
    state.players.forEach((player) => {
      if (player.weapons.pistol) player.weapons.pistol.cooldown = 0;
    });
    fire();
    step(30);
    expect(types().filter((type) => type === 'explosion')).toHaveLength(1);
    expect(types().filter((type) => type === 'coverLit')).toHaveLength(1);
  });

  it('daña a las Rats y a las coberturas que alcanza, y no a las demás', () => {
    const near = pieceAt({ x: 290, y: 170, width: 20, height: 20 });
    const far = pieceAt({ x: 330, y: 170, width: 20, height: 20 });
    const { state, events, light, step } = withBarrels(barrelAt(250), near, far);
    light();
    state.enemies.alive = [ratAt(0, 290, 100), ratAt(1, 400, 100)];
    step(FUSE);
    expect(state.enemies.alive.map(({ health }) => health)).toEqual([60, 100]);
    expect(events).toContainEqual({ type: 'coverBroken', cover: 1 });
    expect(state.covers.some(({ index }) => index === 2)).toBe(false);
  });

  it('empuja a todos los jugadores sin dañarlos, también a quien lo rompió', () => {
    const { state, player, light, step } = withBarrels(barrelAt(150));
    const friend = { ...createPlayer(1, testContent), position: { x: 190, y: 180 } };
    state.players.push(friend);
    light();
    step(FUSE + 30);
    expect(player.position.x).toBeLessThan(100 - 40);
    expect(friend.position.x).toBeGreaterThan(190 + 40);
    expect([player.health, friend.health]).toEqual([100, 100]);
  });

  it('sostiene a quien está arriba hasta que explota, y ahí cae', () => {
    const { state, light, step } = withBarrels(barrelAt(250));
    const above = { ...createPlayer(1, testContent), position: { x: 250, y: 180 } };
    above.height = BARREL_TOP;
    state.players.push(above);
    light();
    step(FUSE - 1);
    expect(above.height).toBe(BARREL_TOP);
    step(30);
    expect(above.height).toBe(0);
  });

  it('una caja común se rompe sin explotar', () => {
    const { events, step, fire } = withBarrels(pieceAt({ x: 240, y: 170, width: 20, height: 20 }));
    fire();
    step(30);
    expect(events).toEqual([{ type: 'coverBroken', cover: 0 }]);
  });
});

describe('una reacción en cadena', () => {
  it('enciende al de al lado, que explota una décima después', () => {
    const { state, types, light, step } = withBarrels(barrelAt(250), barrelAt(300), barrelAt(350));
    light();
    step(FUSE);
    expect(types()).toEqual(['coverLit', 'coverBroken', 'explosion', 'coverLit']);
    step(FUSE - 1);
    expect(types()).toHaveLength(4);
    step(1 + FUSE);
    expect(types().filter((type) => type === 'explosion')).toHaveLength(3);
    expect(state.covers.every(({ health, fuse }) => health <= 0 && fuse === null)).toBe(true);
  });

  it('no llega a uno que está lejos', () => {
    const { types, light, step } = withBarrels(barrelAt(250), barrelAt(400));
    light();
    step(60);
    expect(types().filter((type) => type === 'explosion')).toHaveLength(1);
  });
});
