import { describe, expect, it } from 'vitest';
import type { Room } from '../content/room-schema';
import type { GameContent } from '../content/schemas';
import { testContent } from '../content/test-content';
import type { Vector } from '../math/vector';
import { comebackTicks } from './comeback';
import type { PlayerId, SimulationCommand } from './commands';
import type { SimulationEvent } from './events';
import { createSimulation, type EnemyState } from './simulation-state';
import { stepSimulation } from './step-simulation';

const STILL = { x: 0, y: 0 };
const RIGHT = { x: 1, y: 0 };
const FALLEN = { x: 300, y: 180 };
const FAR = { x: 360, y: 300 };
/** 5 segundos. */
const WAIT = 300;

function enemyAt(kind: string, position: Vector, id = 0): EnemyState {
  const health = kind === 'brick' ? 160 : 20;
  return {
    ...{ id, kind, position: { ...position }, height: 0, motion: { type: 'grounded' }, health },
    ...{ facing: { x: -1, y: 0 }, push: STILL, corrosion: null, gun: null, hitBy: [] },
  };
}

/** J1 acaba de caer en (300, 180), y los demás siguen en pie, lejos y sin que nada los lastime. */
function fallen({ players = 2, room = {} }: { players?: number; room?: Partial<Room> } = {}) {
  const { rat } = testContent.enemies.kinds;
  if (!rat) throw new Error('Falta la Rat');
  const brick = { ...rat, health: 160, blastPush: 10, shield: { arc: 120, turn: 90 } };
  const content: GameContent = {
    ...testContent,
    room: { ...testContent.room, ...room },
    enemies: { kinds: { rat, brick } },
  };
  const state = createSimulation(1);
  const ids = Array.from({ length: players }, (_player, index) => index as PlayerId);
  stepSimulation(
    state,
    ids.map((playerId) => ({ type: 'join', playerId })),
    content,
  );
  const [player] = state.players;
  if (!player) throw new Error('Falta el jugador');
  player.position = { ...FALLEN };
  player.health = 0;
  const others = state.players.slice(1);
  for (const other of others) {
    other.position = { ...FAR };
    other.safeTicks = 1e6;
  }
  const step = (ticks = 1, move: Vector = STILL): SimulationEvent[] => {
    const command: SimulationCommand = {
      ...{ type: 'control', playerId: 0, move, aim: STILL, swap: null, jump: false },
      ...{ shoot: false, throw: false, replace: false, mark: false },
    };
    return Array.from({ length: ticks }, () => stepSimulation(state, [command], content)).flat();
  };
  step();
  return { state, player, others, step };
}

describe('volver solo', () => {
  it('a los 5 segundos vuelve, con la mitad de la vida y sin ayuda de nadie', () => {
    const { player, step } = fallen();
    expect(step(WAIT - 1)).toEqual([]);
    expect(player.health).toBe(0);
    expect(step()).toEqual([
      { type: 'playerReturned', playerId: 0, position: FALLEN, height: 0, radius: 64 },
    ]);
    expect(player).toMatchObject({ health: 50, position: FALLEN, comeback: null });
  });

  it.each([
    [1, 5],
    [2, 7],
    [3, 9],
    [4, 11],
    [5, 11],
  ])('la caída %i en la misma sala espera %i segundos', (falls, seconds) => {
    expect(comebackTicks(falls, testContent)).toBe(seconds * 60);
  });

  it('cada caída cuenta, y cuando la sala vuelve a empezar se olvidan', () => {
    const { state, player, step } = fallen();
    step(WAIT);
    player.health = 0;
    step();
    expect(player).toMatchObject({ falls: 2, comeback: { left: 420 } });
    for (const each of state.players) each.health = 0;
    step(90);
    expect(state.players[0]).toMatchObject({ falls: 0, comeback: null, health: 100 });
  });

  it('conserva sus armas, sus tiros y sus piezas', () => {
    const { player, step } = fallen();
    const pistol = { pieces: ['saw'], shots: 7, cooldown: 0, marked: 0 };
    player.weapons.pistol = { ...pistol };
    player.slots = ['double', null, null];
    step(WAIT);
    expect(player.weapons.pistol).toEqual(pistol);
    expect(player.slots).toEqual(['double', null, null]);
  });

  it('pasa 1,5 segundos sin recibir daño, tampoco de un charco', () => {
    const { state, player, step } = fallen();
    step(WAIT);
    const lava = { id: 0, kind: 'lava', size: 'large', height: 0, ticks: 30, by: null } as const;
    let hurtAt: number | null = null;
    for (let tick = 1; tick <= 100 && hurtAt === null; tick++) {
      state.puddles.active = [{ ...lava, position: { ...player.position } }];
      state.enemies.alive = [enemyAt('rat', player.position)];
      step();
      if (player.health < 50) hurtAt = tick;
    }
    expect(hurtAt).toBe(90);
  });
});

describe('si caen todos', () => {
  it('termina, aunque a uno le faltara un paso para volver', () => {
    const { others, player, step } = fallen();
    step(WAIT - 1);
    for (const other of others) other.health = 0;
    expect(step(89)).toEqual([]);
    expect(player.health).toBe(0);
    expect(step()).toEqual([{ type: 'roomRestarted' }]);
  });

  it('jugando solo no vuelve', () => {
    const { state, step } = fallen({ players: 1 });
    expect(step(89)).toEqual([{ type: 'roomRestarted' }]);
    expect(state.players[0]?.health).toBe(100);
  });
});

describe('la marca', () => {
  it('se mueve a 165 px por segundo, y cae ahí', () => {
    const { player, step } = fallen();
    step(30, RIGHT);
    expect(player.comeback?.mark.x).toBeCloseTo(300 + 165 / 2, 6);
    expect(player.position).toEqual(FALLEN);
    step(WAIT - 30);
    expect(player.position.x).toBeCloseTo(300 + 165 / 2, 6);
  });

  it('no se mueve más cuando ya está cayendo', () => {
    const { player, step } = fallen();
    step(WAIT - 21);
    step(20, RIGHT);
    expect(player.comeback?.mark).toEqual(FALLEN);
  });

  it('no queda sobre una pared', () => {
    const footprint = { x: 340, y: 100, width: 60, height: 160 };
    const walls = [{ sprite: 'pared', x: 370, y: 260, footprint }];
    const { player, step } = fallen({ room: { walls } });
    step(60, RIGHT);
    expect(player.comeback?.mark).toEqual({ x: 332, y: 180 });
  });

  it('puede caer arriba de una plataforma', () => {
    const areas = [{ x: 340, y: 100, width: 100, height: 160 }];
    const platforms = { ...testContent.room.platforms, height: 24, areas };
    const { player, step } = fallen({ room: { platforms } });
    step(30, RIGHT);
    step(WAIT - 30);
    expect(player).toMatchObject({ height: 24, motion: { type: 'grounded' }, health: 50 });
  });

  it('no sale de la pantalla: la lleva la cámara de los que siguen en pie', () => {
    const { others, player, step } = fallen({ room: { width: 2000, height: 1000 } });
    for (const other of others) other.position = { x: 1500, y: 500 };
    step();
    // La pantalla va de 1180 a 1820, y quedan 16 px libres a los costados.
    expect(player.comeback?.mark.x).toBe(1180 + 16);
    step(WAIT - 1, { x: -1, y: 0 });
    expect(player.position.x).toBe(1180 + 16);
  });
});

describe('el golpe al caer', () => {
  /** Un paso antes de caer, con esos enemigos en la sala. */
  function landOn(...enemies: EnemyState[]) {
    const setup = fallen();
    setup.step(WAIT - 1);
    setup.state.enemies.alive = enemies;
    return { ...setup, events: setup.step() };
  }

  it('saca 40 en 64 px, y no llega más lejos', () => {
    const near = enemyAt('brick', { x: 350, y: 180 }, 1);
    const away = enemyAt('brick', { x: 420, y: 180 }, 2);
    landOn(near, away);
    expect([near.health, away.health]).toEqual([120, 160]);
  });

  it('el escudo no lo frena, ni siquiera de frente', () => {
    const { events } = landOn(enemyAt('brick', { x: 340, y: 180 }));
    expect(events).toContainEqual(expect.objectContaining({ type: 'damageDealt', damage: 40 }));
    expect(events).not.toContainEqual(expect.objectContaining({ type: 'shieldHit' }));
  });

  it('las bajas suman a su Streak', () => {
    const rats = [enemyAt('rat', { x: 320, y: 180 }, 1), enemyAt('rat', { x: 280, y: 180 }, 2)];
    const { player, events } = landOn(...rats);
    expect(events.filter(({ type }) => type === 'enemyKilled')).toHaveLength(2);
    expect(player.streak.kills).toBe(2);
  });

  it('no rompe coberturas ni les hace nada a los compañeros', () => {
    const footprint = { x: 310, y: 170, width: 20, height: 20 };
    const covers = [{ sprite: 'caja', x: 320, y: 190, top: 16, footprint }];
    const { state, others, step } = fallen({ room: { covers } });
    for (const other of others) other.position = { x: 350, y: 200 };
    step(WAIT);
    expect(state.covers).toEqual([]);
    expect(others[0]).toMatchObject({ health: 100, push: STILL });
  });
});
