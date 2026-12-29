import { describe, expect, it } from 'vitest';
import peligros from '../../../../content/peligros.json';
import enemigos from '../../../../content/enemigos.json';
import { contentSchema, type GameContent } from '../../content/schemas';
import { testContent } from '../../content/test-content';
import type { Vector } from '../../math/vector';
import type { SimulationEvent } from '../events';
import { createSimulation, type EnemyState } from '../simulation-state';
import { stepSimulation } from '../step-simulation';

const BELT = { type: 'belt', area: { x: 100, y: 100, width: 300, height: 40 } } as const;
const PRESS = { type: 'press', area: { x: 300, y: 160, width: 60, height: 40 } } as const;
const ON_BELT = { x: 200, y: 120 };
const UNDER_PRESS = { x: 330, y: 180 };
const INTERVAL = 180;

const real = contentSchema.shape.enemies.parse(enemigos).kinds;

function game(room: Partial<GameContent['room']> = {}) {
  const kinds = Object.fromEntries(
    Object.entries(real).map(([kind, numbers]) => [
      kind,
      { ...numbers, weaponDrop: 0, healthDrop: 0 },
    ]),
  );
  const content: GameContent = {
    ...testContent,
    hazards: peligros,
    enemies: { kinds },
    room: { ...testContent.room, hazards: [BELT, PRESS], ...room },
  };
  const state = createSimulation(1);
  stepSimulation(state, [{ type: 'join', playerId: 0 }], content);
  const player = state.players[0];
  if (!player) throw new Error('Falta el jugador');
  player.position = { x: 40, y: 330 };
  const step = (ticks = 1): SimulationEvent[] =>
    Array.from({ length: ticks }, () => stepSimulation(state, [], content)).flat();
  const add = (kind: string, position: Vector, changes: Partial<EnemyState> = {}): EnemyState => {
    const enemy: EnemyState = {
      ...{ id: state.enemies.nextId++, kind, position: { ...position }, height: 0 },
      ...{ motion: { type: 'grounded' }, facing: { x: 1, y: 0 } },
      health: content.enemies.kinds[kind]?.health ?? 0,
      ...{ push: { x: 0, y: 0 }, corrosion: null, gun: null, hitBy: [] },
      ...changes,
    };
    state.enemies.alive.push(enemy);
    return enemy;
  };
  /** Deja la prensa a un paso de caer. */
  const beforeStrike = () => {
    state.tick = INTERVAL;
  };
  return { state, content, player, step, add, beforeStrike };
}

describe('la cinta', () => {
  it('se lleva a un jugador quieto, a 60 px por segundo', () => {
    const { player, step } = game();
    player.position = { ...ON_BELT };
    step(60);
    expect(player.position.x).toBeCloseTo(260);
    expect(player.position.y).toBe(120);
  });

  it('no se lleva al que salta hasta que vuelve a pisarla', () => {
    const { player, step } = game();
    player.position = { ...ON_BELT };
    player.motion = { type: 'airborne', ticks: 0, from: 0 };
    step(10);
    expect(player.position.x).toBe(200);
    step(40);
    expect(player.position.x).toBeGreaterThan(200);
  });

  it('suelta al que llega a la punta', () => {
    const { player, step } = game();
    player.position = { x: 390, y: 120 };
    step(120);
    expect(player.position.x).toBeCloseTo(400);
  });

  it('de un pedazo pasa al siguiente, aunque quede justo en la unión', () => {
    const next = { type: 'belt', area: { ...BELT.area, x: 400 } } as const;
    const { player, step } = game({ hazards: [BELT, next] });
    player.position = { x: 390, y: 120 };
    step(60);
    expect(player.position.x).toBeCloseTo(450);
  });

  it('una pared en el medio lo frena', () => {
    const wall = {
      sprite: 'pared',
      x: 270,
      y: 140,
      footprint: { x: 250, y: 90, width: 40, height: 50 },
    };
    const { player, step } = game({ walls: [wall] });
    player.position = { ...ON_BELT };
    step(120);
    expect(player.position.x).toBeCloseTo(250 - 8);
  });

  it('un Brick no le gana si camina en contra', () => {
    const { player, step, add } = game();
    player.position = { x: 40, y: 120 };
    const brick = add('brick', ON_BELT);
    step(60);
    expect(brick.position.x).toBeGreaterThan(200);
  });

  it('mueve las armas y la vida del piso, pero no las que rebotan', () => {
    const { state, step } = game();
    const drop = () => ({
      position: { ...ON_BELT },
      height: 0,
      velocity: { x: 0, y: 0 },
      rise: 0,
      landed: true,
    });
    state.healthDrops.lying.push({ id: 0, ...drop(), ticks: 0 });
    state.floorWeapons.lying.push(
      {
        id: 0,
        chassis: 'smg',
        pieces: ['nail'],
        shots: 5,
        ...drop(),
        basicOf: null,
      },
      {
        ...{ id: 1, chassis: 'smg', pieces: ['nail'], shots: 5 },
        ...{ ...drop(), height: 60, rise: 1, landed: false },
        basicOf: null,
      },
    );
    step(10);
    expect(state.healthDrops.lying[0]?.position.x).toBeCloseTo(210);
    expect(state.floorWeapons.lying.map(({ position }) => Math.round(position.x))).toEqual([
      210, 200,
    ]);
  });
});

describe('la prensa', () => {
  it('cae cada 3 segundos', () => {
    const { step } = game();
    const strikes = step(INTERVAL * 3).filter(({ type }) => type === 'pressFell');
    expect(strikes).toHaveLength(3);
  });

  it('le saca 30 a un jugador, y lo empuja afuera', () => {
    const { player, step, beforeStrike } = game();
    player.position = { ...UNDER_PRESS };
    beforeStrike();
    expect(step().map(({ type }) => type)).toEqual(
      expect.arrayContaining(['pressFell', 'playerHit']),
    );
    expect(player.health).toBe(70);
    step(40);
    const { x, y, width, height } = PRESS.area;
    const inside =
      player.position.x > x &&
      player.position.x < x + width &&
      player.position.y > y &&
      player.position.y < y + height;
    expect(inside).toBe(false);
  });

  it('también le pega al que salta', () => {
    const { player, step, beforeStrike } = game();
    player.position = { ...UNDER_PRESS };
    player.motion = { type: 'airborne', ticks: 5, from: 0 };
    beforeStrike();
    step();
    expect(player.health).toBe(70);
  });

  it('mata a una Rat y a un Gunner, y el Brick aguanta una, con el escudo adelante', () => {
    const { state, step, add, beforeStrike } = game();
    add('rat', UNDER_PRESS);
    add('gunner', { x: 310, y: 180 });
    const brick = add('brick', { x: 345, y: 175 });
    beforeStrike();
    const events = step();
    expect(state.enemies.alive).toEqual([brick]);
    expect(brick.health).toBe(60);
    expect(events.filter(({ type }) => type === 'shieldHit')).toEqual([]);
  });

  it('la baja no es de nadie, salvo que alguien le haya pegado recién', () => {
    const { state, step, add, beforeStrike } = game();
    const alone = add('rat', UNDER_PRESS);
    const hit = add('rat', { x: 310, y: 170 });
    beforeStrike();
    hit.hitBy = [{ playerId: 0, at: state.tick - 10 }];
    const killers = Object.fromEntries(
      step().flatMap((event) =>
        event.type === 'enemyKilled' ? [[event.enemy, event.killers]] : [],
      ),
    );
    expect(killers).toEqual({ [alone.id]: [], [hit.id]: [0] });
  });

  it('no le hace nada al que está al lado', () => {
    const { player, step, beforeStrike } = game();
    player.position = { x: PRESS.area.x - 1, y: 180 };
    beforeStrike();
    step();
    expect(player.health).toBe(100);
  });
});

describe('quién esquiva la prensa', () => {
  /** Cruza hacia el jugador, con la prensa justo en el medio. */
  function crosses(kind: string): boolean {
    const { content, player, step, add } = game({ hazards: [PRESS] });
    content.hazards = { ...content.hazards, press: { ...content.hazards.press, interval: 999 } };
    player.position = { x: 40, y: 180 };
    const enemy = add(kind, { x: 460, y: 180 });
    const { x, width } = PRESS.area;
    for (let tick = 0; tick < 600; tick++) {
      step();
      player.health = 100;
      const { position } = enemy;
      if (position.x > x && position.x < x + width && position.y > 160 && position.y < 200)
        return true;
    }
    expect(enemy.position.x).toBeLessThan(x);
    return false;
  }

  it('las Rats y el Brick la cruzan, y el Gunner la rodea', () => {
    expect(crosses('rat')).toBe(true);
    expect(crosses('brick')).toBe(true);
    expect(crosses('gunner')).toBe(false);
  });

  it('un Gunner que quedó abajo sale caminando, sin saltos', () => {
    const { player, step, add } = game({ hazards: [PRESS] });
    player.position = { x: 40, y: 180 };
    const gunner = add('gunner', UNDER_PRESS);
    const before = { ...gunner.position };
    step();
    expect(Math.abs(gunner.position.x - before.x)).toBeLessThan(2);
    step(60);
    expect(gunner.position.x).toBeLessThan(PRESS.area.x);
  });
});
