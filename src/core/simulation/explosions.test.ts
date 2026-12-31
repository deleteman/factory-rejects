import { describe, expect, it } from 'vitest';
import { testContent } from '../content/test-content';
import { contentOf } from './enemies/enemy-kind';
import { ratAt, RIGHT, shooter } from './test-shooter';
import { createPlayer } from './health';

const MUZZLE = testContent.chassis.pistol.muzzleDistance;
const HAND = testContent.players.handHeight;
/** De la mano del jugador a la punta del arma. */
const BLAST_X = 100 + MUZZLE;
const REACH = 40;
const BODY = contentOf({ kind: 'rat' }, testContent).body;

/** Los números de Blast en las pruebas: 15 de daño, 40 de radio y 32 de empujón. */
function blaster(...weapon: string[]) {
  const game = shooter({ weapon });
  game.events.length = 0;
  return game;
}

describe('Blast', () => {
  it('sin nada adelante, estalla en la punta del arma', () => {
    const { state, events, fire } = blaster('blast');
    fire();
    expect(events).toEqual([
      {
        type: 'explosion',
        position: { x: BLAST_X, y: 180 },
        height: 0,
        radius: REACH,
        muzzleOf: 0,
      },
    ]);
    expect(state.bullets).toEqual([]);
  });

  it('daña a todas las que alcanza, y no a las demás', () => {
    const { state, fire } = blaster('blast');
    const edge = BLAST_X + REACH + BODY.width / 2;
    state.enemies.alive = [ratAt(0, 150), ratAt(1, edge - 1), ratAt(2, edge + 1)];
    fire();
    expect(state.enemies.alive.map(({ health }) => health)).toEqual([5, 5, 20]);
  });

  it('después de un clavo con On Hit, estalla donde pegó y también daña a esa', () => {
    const { state, events, step, fire } = blaster('nail', 'onHit', 'blast');
    state.enemies.alive = [ratAt(0, 250, 100)];
    fire();
    step(15);
    expect(events.map(({ type }) => type)).toEqual(['enemyHit', 'explosion', 'enemyHit']);
    expect(state.enemies.alive[0]?.health).toBe(100 - 10 - 15);
  });

  it('con Double y Bounce, cada clavo explota por su lado', () => {
    const { state, events, step, fire } = shooter({
      slots: ['double', 'bounce', null],
      weapon: ['nail', 'onHit', 'blast'],
    });
    state.enemies.alive = [ratAt(0, 200, 100)];
    events.length = 0;
    fire();
    expect(state.bullets.map(({ bounces }) => bounces)).toEqual([3, 3]);
    step(15);
    expect(events.filter(({ type }) => type === 'explosion')).toHaveLength(2);
    expect(state.enemies.alive[0]?.health).toBe(100 - 2 * (10 + 15));
  });

  it('no abre el abanico: el clavo que sale con ella va derecho', () => {
    const { state, fire } = blaster('blast', 'nail');
    fire();
    expect(state.bullets.map(({ velocity }) => velocity)).toEqual([{ x: 600, y: 0 }]);
  });

  it('contra una pared estalla de este lado', () => {
    const footprint = { x: 110, y: 100, width: 5, height: 160 };
    const wall = { sprite: 'pieza', x: 110, y: 260, footprint };
    const { events, fire } = shooter({ weapon: ['blast'] }, { walls: [wall] });
    fire();
    expect(events).toContainEqual(expect.objectContaining({ position: { x: 110, y: 180 } }));
  });

  it('daña las coberturas que alcanza, y no a las rotas', () => {
    const coverAt = (x: number) => ({
      ...{ sprite: 'caja', x, y: 200 },
      footprint: { x, y: 160, width: 30, height: 40 },
    });
    const { state, events, fire } = shooter(
      { weapon: ['blast'] },
      { covers: [coverAt(150), coverAt(300), coverAt(155)] },
    );
    state.covers = [{ index: 2, health: 0, fuse: null, litBy: null }];
    events.length = 0;
    fire();
    expect(events.slice(1)).toEqual([{ type: 'coverHit', cover: 0 }]);
    expect(state.covers).toContainEqual({ index: 0, health: 40 - 15, fuse: null, litBy: null });
  });
});

describe('las explosiones y los jugadores', () => {
  it('empujan a los compañeros sin dañarlos, y no a quien dispara', () => {
    const { state, player, step, fire } = blaster('blast');
    const { x } = player.position;
    const friend = { ...createPlayer(1, testContent), position: { x: BLAST_X + 20, y: 180 } };
    const far = { ...createPlayer(2, testContent), position: { x: 300, y: 180 } };
    state.players.push(friend, far);
    fire();
    step(40);
    expect(player.position.x).toBe(x);
    expect(friend.position.x).toBeGreaterThan(BLAST_X + 20 + 28);
    expect(friend.health).toBe(100);
    expect(far.position.x).toBe(300);
  });

  it('al que está caído lo dejan donde está', () => {
    const { state, step, fire } = blaster('blast');
    const position = { x: BLAST_X + 20, y: 180 };
    const friend = { ...createPlayer(1, testContent), position, health: 0 };
    state.players.push(friend);
    fire();
    step(10);
    expect(friend.position).toEqual(position);
  });
});

describe('disparadores en una explosión', () => {
  it('On Hit actúa una sola vez, desde la más cercana', () => {
    const { state, fire } = blaster('blast', 'onHit', 'nail');
    state.enemies.alive = [ratAt(0, 160), ratAt(1, 140), ratAt(2, 150)];
    fire();
    expect(state.bullets).toHaveLength(1);
    // El centro de lo que se ve de ella, a la altura de la mano.
    const y = 180 + HAND - BODY.height / 2;
    expect(state.bullets[0]).toMatchObject({ leaving: 1, position: { x: 140, y } });
  });

  it('On Kill actúa con cada baja', () => {
    const { state, fire } = blaster('blast', 'onKill', 'nail');
    state.enemies.alive = [ratAt(0, 160, 10), ratAt(1, 140, 10), ratAt(2, 150, 100)];
    fire();
    expect(state.bullets.map(({ leaving }) => leaving)).toEqual([1, 0]);
  });

  it('sin alcanzar a nadie, no sale nada más', () => {
    const { state, events, fire } = blaster('blast', 'onHit');
    fire(RIGHT);
    expect(events).toHaveLength(1);
    expect(state.bullets).toEqual([]);
  });

  it('una reacción en cadena respeta el tope de 64', () => {
    const doubles = ['double', 'double', 'double', 'double', 'double'];
    const { state, events, fire } = blaster(...doubles, 'blast', 'onHit', ...doubles, 'blast');
    state.enemies.alive = [ratAt(0, 140, 100_000)];
    fire();
    expect(events.filter(({ type }) => type === 'explosion')).toHaveLength(64);
  });
});

it('un clavo con Bounce antes de On Hit rebota en la pared, y explota al pegarle a una Rat', () => {
  const footprint = { x: 200, y: 100, width: 30, height: 160 };
  const wall = { sprite: 'pieza', x: 200, y: 260, footprint };
  const build = { slots: ['nail', 'bounce', null], weapon: ['onHit', 'blast'] };
  const { state, events, step, fire } = shooter(build, { walls: [wall] });
  events.length = 0;
  fire();
  step(8);
  expect(state.bullets).toMatchObject([{ velocity: { x: -600, y: 0 }, bounces: 2 }]);
  expect(events).toEqual([]);
  state.enemies.alive = [ratAt(0, 140, 100)];
  step(10);
  expect(events.slice(0, 3).map(({ type }) => type)).toEqual(['enemyHit', 'explosion', 'enemyHit']);
});
