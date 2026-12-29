import { describe, expect, it } from 'vitest';
import type { Room } from '../../content/room-schema';
import type { EnemyContent } from '../../content/schemas';
import { testContent } from '../../content/test-content';
import type { Vector } from '../../math/vector';
import { distanceBetween } from '../../navigation/chase-field';
import { copyOf } from '../../replay/replay';
import type { SimulationCommand } from '../commands';
import type { SimulationEvent } from '../events';
import { createSimulation, type EnemyState } from '../simulation-state';
import { stepSimulation } from '../step-simulation';
import { ratAt, STILL } from '../test-shooter';

const PLATFORM = 24;
const WARNING = 30;
const INTERVAL = 120;
const gunner: EnemyContent = {
  health: 30,
  bodyRadius: 8,
  body: { width: 22, height: 35 },
  runSpeed: 90,
  blastPush: 24,
  puddle: 'medium',
  weaponDrop: 0,
  healthDrop: 0,
  hop: { warning: 0.5, duration: 0.4, height: 30 },
  gun: {
    interval: 2,
    warning: 0.5,
    range: { min: 100, max: 170 },
    muzzleDistance: 40,
    bullet: { speed: 215, damage: 10, radius: 4, clearance: 12 },
  },
};
const boxAt = (x: number, y: number, extra: { explosive?: true } = {}) => ({
  ...{ sprite: 'caja', x: x + 15, y: y + 30, top: 18, ...extra },
  footprint: { x, y, width: 30, height: 30 },
});

interface Setup {
  /** Dónde está cada uno. El Gunner ya tiene el arma lista. */
  player?: Vector;
  enemy?: Vector;
  height?: number;
  room?: Partial<Room>;
  numbers?: EnemyContent;
}

function duel({
  player: place = { x: 300, y: 180 },
  enemy: from = { x: 150, y: 180 },
  height = 0,
  room = {},
  numbers = gunner,
}: Setup = {}) {
  const { enemies } = testContent;
  const content = {
    ...testContent,
    enemies: { ...enemies, kinds: { ...enemies.kinds, gunner: numbers } },
    room: { ...testContent.room, ...room },
  };
  const state = createSimulation(1);
  stepSimulation(state, [{ type: 'join', playerId: 0 }], content);
  const [player] = state.players;
  if (!player) throw new Error('El jugador no se sumó');
  Object.assign(player, { position: { ...place }, height });
  const enemy: EnemyState = {
    ...{ ...ratAt(0, 0, 30), kind: 'gunner', position: { ...from } },
    gun: { cooldown: 0, aiming: null, side: 1 },
  };
  state.enemies.alive = [enemy];
  const step = (ticks = 1, controls: { move?: Vector; jump?: boolean } = {}) => {
    const command: SimulationCommand = {
      ...{ type: 'control', playerId: 0, move: STILL, aim: STILL, jump: false, shoot: false },
      ...{ swap: null, throw: false, replace: false, mark: false, ...controls },
    };
    return Array.from({ length: ticks }, () => stepSimulation(state, [command], content)).flat();
  };
  const only = (events: SimulationEvent[], type: SimulationEvent['type']) =>
    events.filter((event) => event.type === type);
  /** Hasta que sale la bala, sin contar cuánto tarda en llegar. */
  const waitShot = () => {
    for (let tick = 0; tick < 200; tick++) if (only(step(), 'enemyFired').length > 0) return;
    throw new Error('No disparó');
  };
  return { state, player, enemy, step, only, waitShot };
}

describe('el Gunner', () => {
  it('avisa medio segundo quieto, y dispara hacia el jugador', () => {
    const { state, enemy, step } = duel();
    expect(step(WARNING)).toEqual([]);
    expect(enemy.gun?.aiming).toBe(1);
    expect(enemy.position).toEqual({ x: 150, y: 180 });
    expect(step()).toEqual([{ type: 'enemyFired', enemy: 0, kind: 'gunner' }]);
    expect(state.enemyBullets).toHaveLength(1);
    expect(state.enemyBullets[0]?.position.x).toBeCloseTo(190, 6);
    expect(state.enemyBullets[0]?.velocity).toEqual({ x: 215, y: 0 });
  });

  it('dispara cada 2 segundos, contando el aviso', () => {
    const { step, only, player } = duel();
    player.safeTicks = 100_000;
    const shots: number[] = [];
    for (let tick = 0; tick < 600; tick++) if (only(step(), 'enemyFired').length) shots.push(tick);
    const gaps = shots.slice(1).map((shot, index) => shot - (shots[index] ?? 0));
    expect(shots.length).toBeGreaterThanOrEqual(4);
    for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(INTERVAL);
    for (const gap of gaps) expect(gap).toBeLessThanOrEqual(INTERVAL + 2);
  });

  it('apunta a donde está el jugador al disparar, y la bala no dobla', () => {
    const { state, player, step, waitShot } = duel();
    waitShot();
    player.position = { x: 300, y: 300 };
    step(20);
    expect(state.enemyBullets[0]?.velocity.y).toBe(0);
  });

  it('entre un tiro y otro camina de costado, mirando al jugador', () => {
    const { enemy, player, step, waitShot } = duel();
    waitShot();
    step(60);
    expect(Math.abs(enemy.position.y - 180)).toBeGreaterThan(40);
    const toPlayer = {
      x: player.position.x - enemy.position.x,
      y: player.position.y - enemy.position.y,
    };
    const { facing } = enemy;
    expect(facing.x * toPlayer.x + facing.y * toPlayer.y).toBeCloseTo(
      distanceBetween(player.position, enemy.position),
      0,
    );
  });

  it('si está muy cerca se aleja, y si está lejos se acerca', () => {
    const near = duel({ enemy: { x: 250, y: 180 } });
    near.waitShot();
    near.step(60);
    expect(distanceBetween(near.enemy.position, near.player.position)).toBeGreaterThan(90);
    const far = duel({ enemy: { x: 40, y: 180 } });
    far.step(60);
    expect(far.enemy.position.x).toBeCloseTo(130, 6);
    expect(far.state.enemyBullets).toEqual([]);
  });

  it('contra una pared cambia de lado', () => {
    const { enemy, step, waitShot } = duel({ enemy: { x: 150, y: 9 }, player: { x: 300, y: 9 } });
    waitShot();
    const { gun } = enemy;
    if (!gun) throw new Error('Tiene que tener arma');
    // Mirando a la derecha, -1 es hacia arriba: ahí está el borde.
    gun.side = -1;
    step(30);
    expect(gun.side).toBe(1);
    expect(enemy.position.y).toBeGreaterThan(30);
  });

  it('sin verlo no dispara: lo va a buscar', () => {
    const wall = { ...boxAt(200, 100), footprint: { x: 210, y: 100, width: 20, height: 160 } };
    const { state, enemy, step } = duel({ room: { walls: [wall] } });
    step(60);
    expect(state.enemyBullets).toEqual([]);
    expect(enemy.position).not.toEqual({ x: 150, y: 180 });
  });

  it('si el jugador se esconde durante el aviso, dispara igual hacia donde lo vio', () => {
    const wall = { ...boxAt(200, 100), footprint: { x: 250, y: 0, width: 20, height: 160 } };
    const { state, player, step, waitShot } = duel({ room: { walls: [wall] } });
    step(10);
    player.position = { x: 300, y: 80 };
    waitShot();
    expect(state.enemyBullets[0]?.velocity.x).toBeCloseTo(215, 6);
  });

  it('encimado con el jugador también dispara', () => {
    const { player, step } = duel({ enemy: { x: 300, y: 180 } });
    step(WARNING + 1);
    expect(player.health).toBe(90);
  });
});

describe('las balas enemigas', () => {
  it('sacan 10, empujan para el lado en el que iban y desaparecen', () => {
    const { state, player, step, only, waitShot } = duel();
    waitShot();
    const { x } = player.position;
    expect(only(step(60), 'playerHit')).toHaveLength(1);
    expect(player.health).toBe(90);
    expect(player.position.x).toBeGreaterThan(x + 20);
    expect(state.enemyBullets).toEqual([]);
  });

  it('se esquivan corriendo de costado', () => {
    const { player, step, waitShot } = duel();
    waitShot();
    step(60, { move: { x: 0, y: 1 } });
    expect(player.health).toBe(100);
  });

  it('pasan por debajo de un salto', () => {
    const { state, player, step, waitShot } = duel();
    waitShot();
    // Le faltan 110 px: medio segundo.
    step(17);
    step(1, { jump: true });
    step(28);
    expect(player.health).toBe(100);
    expect(state.enemyBullets[0]?.position.x).toBeGreaterThan(320);
  });

  /** La misma bala, con algo en el camino. Si estuviera de antes, el Gunner no dispararía. */
  const against = (room: Partial<Room>) => {
    const free = duel();
    free.waitShot();
    const blocked = duel({ room });
    blocked.state.enemies.alive = [];
    blocked.state.enemyBullets = copyOf(free.state.enemyBullets);
    return blocked;
  };

  it('las frena una caja, que se rompe con 4', () => {
    const { state, player, step } = against({ covers: [boxAt(240, 165)] });
    expect(step(60)).toEqual([{ type: 'coverHit', cover: 0 }]);
    expect(state.covers).toMatchObject([{ index: 0, health: 30 }]);
    expect(state.enemyBullets).toEqual([]);
    expect(player.health).toBe(100);
  });

  it('encienden un barril rojo', () => {
    const { state, step } = against({ covers: [boxAt(240, 165, { explosive: true })] });
    state.covers = [{ index: 0, health: 10, fuse: null, litBy: null }];
    expect(step(60)).toContainEqual({ type: 'coverLit', cover: 0 });
  });

  it('las frena una pared', () => {
    const { state, player, step } = against({ walls: [boxAt(240, 165)] });
    expect(step(60)).toEqual([]);
    expect(state.enemyBullets).toEqual([]);
    expect(player.health).toBe(100);
  });

  it('a los otros enemigos no les hacen nada', () => {
    const { state, player, step, waitShot } = duel();
    state.enemies.alive.push({ ...ratAt(1, 230), kind: 'gunner' });
    waitShot();
    step(60);
    expect(state.enemies.alive).toHaveLength(2);
    expect(state.enemies.alive[1]?.health).toBe(20);
    expect(player.health).toBe(90);
  });

  it('a un recién golpeado lo atraviesan', () => {
    const { state, player, step, waitShot } = duel();
    player.safeTicks = 1000;
    waitShot();
    step(60);
    expect(player.health).toBe(100);
    expect(state.enemyBullets).toHaveLength(1);
  });

  it('de dos jugadores, le pega al que está primero', () => {
    const { state, player, step, waitShot } = duel();
    waitShot();
    const other = copyOf(player);
    state.players.push(Object.assign(other, { id: 1, position: { x: 260, y: 180 } }));
    step(60);
    expect([player.health, other.health]).toEqual([100, 90]);
  });

  it('al reiniciarse la sala no queda ninguna', () => {
    const { state, player, step, only, waitShot } = duel({ enemy: { x: 140, y: 180 } });
    waitShot();
    player.health = 0;
    // Casi quieta: si no, ya habría chocado contra el borde.
    for (const bullet of state.enemyBullets) bullet.velocity = { x: 1, y: 0 };
    expect(only(step(85), 'roomRestarted')).toEqual([]);
    expect(state.enemyBullets).toHaveLength(1);
    expect(only(step(10), 'roomRestarted')).toHaveLength(1);
    expect(state.enemyBullets).toEqual([]);
  });
});

describe('las dos alturas', () => {
  const platforms = {
    ...{ height: PLATFORM, cells: [] },
    areas: [{ x: 250, y: 100, width: 160, height: 160 }],
  };

  it('le pega a quien está en una plataforma, y la bala sube hasta él', () => {
    const { state, player, step, waitShot } = duel({
      room: { platforms },
      player: { x: 310, y: 180 },
      height: PLATFORM,
    });
    waitShot();
    expect(state.enemyBullets[0]?.height).toBeGreaterThan(0);
    // Justo después del borde ya va por arriba: no atraviesa la plataforma.
    step(20);
    expect(state.enemyBullets[0]?.height).toBe(PLATFORM);
    step(40);
    expect(player.health).toBe(90);
  });

  it('desde una plataforma le pega a quien está en el piso', () => {
    const { enemy, player, step } = duel({
      room: { platforms },
      enemy: { x: 330, y: 180 },
      player: { x: 190, y: 180 },
    });
    enemy.height = PLATFORM;
    step(WARNING + 60);
    expect(player.health).toBe(90);
  });

  it('a quien se sube a una caja le tira a la caja', () => {
    const { step } = duel({ room: { covers: [boxAt(285, 165)] }, height: 18 });
    expect(step(WARNING + 40)).toContainEqual({ type: 'coverHit', cover: 0 });
  });

  it('una que va por arriba no toca a quien está abajo', () => {
    const { state, player, step, waitShot } = duel();
    waitShot();
    for (const bullet of state.enemyBullets) Object.assign(bullet, { from: 24, to: 24 });
    step(60);
    expect(player.health).toBe(100);
  });
});
