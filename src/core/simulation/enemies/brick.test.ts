import { describe, expect, it } from 'vitest';
import type { Build } from '../../chain/chain';
import type { RoomPiece } from '../../content/room-schema';
import type { GameContent } from '../../content/schemas';
import { testContent } from '../../content/test-content';
import { vectorLength, type Vector } from '../../math/vector';
import { explode } from '../explosions';
import { createSimulation, type EnemyState } from '../simulation-state';
import { stepSimulation } from '../step-simulation';
import { ratAt, RIGHT, shooter, STILL } from '../test-shooter';

const LEFT = { x: -1, y: 0 };
const UP = { x: 0, y: -1 };

const brickKind: GameContent['enemies']['kinds'][string] = {
  health: 160,
  bodyRadius: 11,
  body: { width: 32, height: 46 },
  runSpeed: 55,
  blastPush: 10,
  puddle: 'large',
  weaponDrop: 0,
  healthDrop: 0,
  hop: { warning: 0.5, duration: 0.4, height: 30 },
  touch: { damage: 20 },
  shield: { arc: 120, turn: 90 },
  smashesCovers: true,
};

/** Las pruebas usan el contenido compartido: el Brick se suma solo en este archivo. */
testContent.enemies.kinds.brick = brickKind;

const brickAt = (x: number, facing: Vector = LEFT): EnemyState => ({
  ...ratAt(1, x, 160),
  kind: 'brick',
  facing,
});

const coverAt = (x: number, y: number, extra: { explosive?: true } = {}): RoomPiece => ({
  ...{ sprite: 'caja', x, y: y + 8, top: 16, ...extra },
  footprint: { x: x - 16, y: y - 8, width: 32, height: 16 },
});

/** Un Brick a 100 px del jugador, que mira para ese lado, y un tiro hacia él. */
function shootAt(build: Partial<Build>, facing: Vector = LEFT) {
  const shot = shooter(build);
  const brick = brickAt(200, facing);
  shot.state.enemies.alive = [brick];
  shot.fire();
  return { ...shot, brick };
}

describe('el escudo', () => {
  it('de adelante frena el daño, y avisa', () => {
    const { brick, events, step, state } = shootAt({ weapon: ['nail'] });
    step(20);
    expect(brick.health).toBe(160);
    expect(events).toEqual([{ type: 'shieldHit', enemy: 1 }]);
    expect(state.bullets).toEqual([]);
  });

  it('de atrás y de costado no cubre', () => {
    for (const facing of [RIGHT, UP]) {
      const { brick, step } = shootAt({ weapon: ['nail'] }, facing);
      step(20);
      expect(brick.health).toBe(150);
    }
  });

  it('cubre 60 grados para cada lado de donde mira', () => {
    const hurtFrom = (degrees: number) => {
      const state = createSimulation(1);
      const angle = (degrees * Math.PI) / 180;
      const brick = brickAt(200, RIGHT);
      state.enemies.alive = [brick];
      const position = { x: 200 + 30 * Math.cos(angle), y: 180 + 30 * Math.sin(angle) };
      const numbers = { height: 0, damage: 15, radius: 60, push: 0, knockback: 0, by: null };
      explode(state, { ...numbers, position }, testContent);
      return 160 - brick.health;
    };
    expect([0, 58, -58].map(hurtFrom)).toEqual([0, 0, 0]);
    expect([62, -62, 180].map(hurtFrom)).toEqual([15, 15, 15]);
  });

  it('no frena el empujón: 10 px una explosión, y 12 un tiro con Giant', () => {
    const blast = shootAt({ weapon: ['nail', 'onHit', 'blast'] });
    while (blast.events.length === 0) blast.step();
    expect(blast.events.map(({ type }) => type)).toEqual(['shieldHit', 'explosion', 'shieldHit']);
    expect(blast.brick.health).toBe(160);
    // Ese mismo paso ya recorrió un cuarto.
    expect(vectorLength(blast.brick.push)).toBeCloseTo(7.5);

    const giant = shootAt({ weapon: ['giant', 'nail'] });
    while (giant.events.length === 0) giant.step();
    expect(giant.brick.push.x).toBeCloseTo(9);
  });

  it('no deja pasar el ácido', () => {
    const { brick, step } = shootAt({ weapon: ['acid'] });
    step(20);
    expect(brick.corrosion).toBeNull();
  });

  it('frena la sierra, que a los demás los atraviesa', () => {
    const { state, step } = shootAt({ weapon: ['saw'] });
    step(30);
    expect(state.bullets).toEqual([]);
  });

  it('un tiro con Bounce rebota en él', () => {
    const { state, brick, step } = shootAt({ weapon: ['bounce', 'nail'] });
    step(12);
    expect(state.bullets[0]?.velocity.x).toBe(-600);
    expect(state.bullets[0]?.bounces).toBe(2);
    expect(brick.health).toBe(160);
  });

  it('si rebota de costado, no le pega por adentro del escudo', () => {
    const facing = { x: -0.6, y: 0.8 };
    const { state, brick, step } = shootAt({ weapon: ['bounce', 'nail'] }, facing);
    step(30);
    expect(state.bullets).toHaveLength(1);
    expect(brick.health).toBe(160);
  });

  it('un tiro que frena no es crítico ni gasta azar', () => {
    const { state, step } = shootAt({ weapon: ['nail'] });
    const [shot] = state.shots.active;
    if (shot) shot.critChance = 1;
    const before = { ...state.random };
    step(20);
    expect(state.random).toEqual(before);
  });

  it('lo que sale de un arma tirada lo ignora', () => {
    const { state, player } = shooter({ weapon: ['blast'] });
    const brick = brickAt(180);
    state.enemies.alive = [brick];
    const controls = { move: STILL, aim: RIGHT, jump: false, shoot: false };
    const others = { swap: null, throw: true, replace: false, mark: false } as const;
    const command = { type: 'control', playerId: player.id, ...controls, ...others } as const;
    for (let tick = 0; tick < 30; tick++) {
      stepSimulation(state, [{ ...command, throw: tick === 0 }], testContent);
    }
    expect(brick.health).toBeLessThan(160);
  });
});

describe('rodearlo', () => {
  it('gira 90 grados por segundo, no de golpe', () => {
    const { state, step } = shooter({});
    const brick = brickAt(300, UP);
    state.enemies.alive = [brick];
    step(30);
    // Medio segundo, 45 grados: a mitad de camino hacia el jugador.
    expect(brick.facing.x).toBeCloseTo(-Math.SQRT1_2, 1);
    expect(brick.facing.y).toBeCloseTo(-Math.SQRT1_2, 1);
    step(40);
    expect(brick.facing.x).toBeCloseTo(-1);
  });

  it('justo de espaldas también se da vuelta', () => {
    const { state, step } = shooter({});
    const brick = brickAt(400, RIGHT);
    state.enemies.alive = [brick];
    step(130);
    expect(brick.facing.x).toBeCloseTo(-1);
  });
});

describe('las coberturas', () => {
  it('las cruza derecho, y rompe las que toca', () => {
    const { state, step, events } = shooter({}, { covers: [coverAt(240, 180), coverAt(240, 60)] });
    const brick = brickAt(300);
    state.enemies.alive = [brick];
    step(60);
    expect(events).toEqual([{ type: 'coverBroken', cover: 0 }]);
    // Ni las rodea ni se frena: 55 px en un segundo.
    expect(brick.position.x).toBeCloseTo(245, 0);
    expect(brick.position.y).toBe(180);
  });

  it('a un barril rojo lo enciende una sola vez', () => {
    const { state, step, events } = shooter(
      {},
      { covers: [coverAt(240, 180, { explosive: true })] },
    );
    state.enemies.alive = [brickAt(300)];
    step(60);
    const types = events.map(({ type }) => type);
    expect(types.filter((type) => type.startsWith('cover'))).toEqual(['coverLit', 'coverBroken']);
    expect(types).toContain('explosion');
  });

  it('una Rat no las rompe', () => {
    const { state, step, events } = shooter({}, { covers: [coverAt(240, 180)] });
    state.enemies.alive = [ratAt(1, 300)];
    step(60);
    expect(events).toEqual([]);
  });
});

it('una explosión corre 24 px a una Rat y 10 a un Brick, y Giant le suma lo suyo', () => {
  const pushed = (enemy: EnemyState, knockback: number) => {
    const state = createSimulation(1);
    state.enemies.alive = [enemy];
    const position = { x: enemy.position.x - 20, y: 170 };
    const numbers = { height: 0, damage: 1, radius: 60, push: 0, by: null };
    explode(state, { ...numbers, position, knockback }, testContent);
    return vectorLength(enemy.push);
  };
  expect(pushed(ratAt(1, 200), 0)).toBeCloseTo(24);
  expect(pushed(brickAt(200), 0)).toBeCloseTo(10);
  expect(pushed(brickAt(200), 12)).toBeCloseTo(22);
});

it('pegado a la esquina de una plataforma no se traba: se sube', () => {
  const platforms = { height: 24, cells: [], areas: [{ x: 128, y: 192, width: 256, height: 96 }] };
  const { state, player, step } = shooter({}, { platforms });
  player.position = { x: 200, y: 208 };
  player.height = 24;
  player.safeTicks = 100_000;
  const brick = { ...brickAt(387), position: { x: 387, y: 181.4 } };
  state.enemies.alive = [brick];
  step(600);
  expect(brick.height).toBe(24);
});
