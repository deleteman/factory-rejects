import { describe, expect, it } from 'vitest';
import chassis from '../../../content/chasis.json';
import piecesFile from '../../../content/piezas.json';
import type { Rect } from '../collision/collision';
import type { Room } from '../content/room-schema';
import { contentFiles } from '../content/schemas';
import { testContent } from '../content/test-content';
import type { SimulationCommand } from './commands';
import { MAX_BULLETS } from './shooting';
import { createSimulation } from './simulation-state';
import { stepSimulation } from './step-simulation';

const STILL = { x: 0, y: 0 };
const pieces = contentFiles.pieces.schema.parse(piecesFile);
const RIGHT = { x: 1, y: 0 };
const DOWN = { x: 0, y: 1 };
const PLATFORM = 24;
const MUZZLE = chassis.pistol.muzzleDistance;

const pieceAt = (footprint: Rect, top?: number) => ({
  sprite: 'pieza',
  x: footprint.x,
  y: footprint.y + footprint.height,
  footprint,
  ...(top !== undefined && { top }),
});
const inFront: Rect = { x: 200, y: 160, width: 30, height: 40 };

/** Un jugador en (100, 180), en una sala de 640 × 360. */
function shooter(changes: Partial<Room> = {}) {
  const content = { ...testContent, chassis, pieces, room: { ...testContent.room, ...changes } };
  const state = createSimulation(1);
  stepSimulation(state, [{ type: 'join', playerId: 0 }], content);
  const [player] = state.players;
  if (!player) throw new Error('El jugador no se sumó');
  player.position = { x: 100, y: 180 };
  type Controls = Partial<Extract<SimulationCommand, { type: 'control' }>>;
  const step = (controls: Controls = {}, ticks = 1) => {
    const idle = {
      move: STILL,
      aim: STILL,
      jump: false,
      shoot: false,
      swap: null,
      throw: false,
      replace: false,
      mark: false,
    };
    for (let tick = 0; tick < ticks; tick++) {
      stepSimulation(state, [{ type: 'control', playerId: 0, ...idle, ...controls }], content);
    }
  };
  /** Hasta dónde llega un clavo tirado hacia la derecha. */
  const reach = () => {
    let farthest = 0;
    for (let tick = 0; tick < 120 && state.bullets.length > 0; tick++) {
      farthest = Math.max(farthest, ...state.bullets.map(({ position }) => position.x));
      step();
    }
    return farthest;
  };
  return { state, player, step, reach, content };
}

describe('disparar', () => {
  it('mantener apretado dispara 3 veces por segundo, y el primero sale en el acto', () => {
    const { state, step } = shooter();
    const shots: number[] = [];
    for (let tick = 0; tick < 60; tick++) {
      const before = state.bullets.length;
      step({ aim: RIGHT, shoot: true });
      if (state.bullets.length > before) shots.push(tick);
    }
    expect(shots).toEqual([0, 20, 40]);
  });

  it('soltar y volver a apretar no dispara más rápido', () => {
    const { state, step } = shooter();
    for (let tick = 0; tick < 40; tick++) step({ aim: RIGHT, shoot: tick % 2 === 0 });
    expect(state.bullets).toHaveLength(2);
  });

  it('el clavo sale de la punta del arma y vuela a 600 píxeles por segundo', () => {
    const { state, step } = shooter();
    step({ aim: RIGHT, shoot: true });
    expect(state.bullets[0]?.position).toEqual({ x: 100 + MUZZLE, y: 180 });
    step({}, 30);
    expect(state.bullets[0]?.position.x).toBeCloseTo(100 + MUZZLE + 300, 6);
  });

  it('sin apuntar, sale hacia donde mira', () => {
    const { state, step } = shooter();
    step({ move: DOWN });
    step({ shoot: true });
    expect(state.bullets[0]?.velocity).toEqual({ x: 0, y: 600 });
  });

  it('apuntar a medias con el stick no hace más lento al clavo', () => {
    const { state, step } = shooter();
    step({ aim: { x: 0.3, y: 0 }, shoot: true });
    expect(state.bullets[0]?.velocity).toEqual({ x: 600, y: 0 });
  });

  it('se puede disparar en el aire, y el clavo sale desde esa altura', () => {
    const { state, player, step } = shooter();
    step({ jump: true }, 10);
    const { height } = player;
    step({ aim: RIGHT, shoot: true });
    expect(height).toBeGreaterThan(20);
    expect(state.bullets[0]?.height).toBe(height);
  });

  it('cada jugador tiene su propio ritmo', () => {
    const { state, content } = shooter();
    stepSimulation(state, [{ type: 'join', playerId: 1 }], content);
    // Tarda 1 segundo en caer del cielo.
    for (let tick = 0; tick < 60; tick++) stepSimulation(state, [], content);
    const both = ([0, 1] as const).map((playerId) => {
      const controls = {
        move: STILL,
        aim: RIGHT,
        jump: false,
        shoot: true,
        swap: null,
        throw: false,
        replace: false,
        mark: false,
      };
      return { type: 'control', playerId, ...controls } as const;
    });
    stepSimulation(state, both, content);
    expect(state.bullets).toHaveLength(2);
  });

  it('hay un tope: el más viejo deja su lugar', () => {
    const { state, step } = shooter();
    state.bullets = Array.from({ length: MAX_BULLETS }, () => ({
      position: { x: 50, y: 50 },
      height: 0,
      velocity: STILL,
      overCovers: false,
      overPlatforms: false,
      damage: 10,
      radius: 3,
      knockback: 0,
      pierces: false,
      corrosion: null,
      hits: [],
      hasHit: false,
      homingRange: 0,
      homingTurn: 0,
      bounces: 0,
      shot: 0,
      step: 0,
      leaving: null,
    }));
    step({ aim: RIGHT, shoot: true });
    expect(state.bullets).toHaveLength(MAX_BULLETS);
    expect(state.bullets.at(-1)?.velocity).toEqual({ x: 600, y: 0 });
  });
});

describe('hasta dónde llega', () => {
  const box = pieceAt(inFront, 18);
  const tall = pieceAt(inFront);

  it('desaparece al salir de la sala', () => {
    const { step, reach, state } = shooter();
    step({ aim: RIGHT, shoot: true });
    expect(reach()).toBeGreaterThan(620);
    expect(state.bullets).toEqual([]);
  });

  it.each([
    ['una pared', { walls: [tall] }],
    ['una cobertura', { covers: [box] }],
    ['un decorado que choca', { decorations: [tall] }],
  ])('%s lo frena', (_name, changes) => {
    const { step, reach } = shooter(changes);
    step({ aim: RIGHT, shoot: true });
    const farthest = reach();
    expect(farthest).toBeGreaterThan(200 - 11);
    expect(farthest).toBeLessThanOrEqual(200);
  });

  it('pegado a una caja, no sale del otro lado', () => {
    const { state, player, step } = shooter({ covers: [box] });
    player.position.x = 192;
    step({ aim: RIGHT, shoot: true });
    expect(state.bullets).toEqual([]);
  });

  it('un decorado que se pisa no lo frena', () => {
    const { step, reach } = shooter({ decorations: [{ sprite: 'hueso', x: 210, y: 190 }] });
    step({ aim: RIGHT, shoot: true });
    expect(reach()).toBeGreaterThan(620);
  });

  describe('una plataforma', () => {
    const platforms = { height: PLATFORM, cells: [], areas: [inFront] };

    it('desde el piso, su borde lo frena', () => {
      const { step, reach } = shooter({ platforms });
      step({ aim: RIGHT, shoot: true });
      expect(reach()).toBeLessThanOrEqual(200);
    });

    it('también en la parte de abajo de su frente, donde se ve pasar el clavo', () => {
      const { player, step, reach } = shooter({ platforms });
      player.position.y = 200 + 11;
      step({ aim: RIGHT, shoot: true });
      expect(reach()).toBeLessThanOrEqual(200);
    });

    it.each([1, 13, 25])('en el paso %d de un salto, le pasa por encima', (ticks) => {
      const { player, step, reach } = shooter({ platforms });
      step({ jump: true }, ticks);
      expect(player.motion.type).toBe('airborne');
      step({ aim: RIGHT, shoot: true });
      expect(reach()).toBeGreaterThan(620);
    });

    it('al volver a pisar el piso, lo frena otra vez', () => {
      const { step, reach } = shooter({ platforms });
      step({ jump: true });
      step({}, 40);
      step({ aim: RIGHT, shoot: true });
      expect(reach()).toBeLessThanOrEqual(200);
    });
  });
});

describe('desde arriba', () => {
  const standing: Rect = { x: 60, y: 140, width: 80, height: 80 };
  const platforms = { height: PLATFORM, cells: [], areas: [standing] };
  const cover = pieceAt(inFront);

  function shooterAbove(changes: Partial<Room>, height: number) {
    const setup = shooter(changes);
    setup.player.height = height;
    return setup;
  }

  it('desde una plataforma pasa por encima de las coberturas', () => {
    const { step, reach } = shooterAbove({ platforms, covers: [cover] }, PLATFORM);
    step({ aim: RIGHT, shoot: true });
    expect(reach()).toBeGreaterThan(620);
  });

  it('desde una caja también', () => {
    const { step, reach } = shooterAbove({ covers: [cover, pieceAt(standing, 18)] }, 18);
    step({ aim: RIGHT, shoot: true });
    expect(reach()).toBeGreaterThan(620);
  });

  it('saltando desde una plataforma, también', () => {
    const { step, reach } = shooterAbove({ platforms, covers: [cover] }, PLATFORM);
    step({ jump: true }, 5);
    step({ aim: RIGHT, shoot: true });
    expect(reach()).toBeGreaterThan(620);
  });

  it('en pleno salto desde el piso, no: la cobertura lo frena', () => {
    const { step, reach } = shooter({ covers: [cover] });
    step({ jump: true }, 13);
    step({ aim: RIGHT, shoot: true });
    expect(reach()).toBeLessThanOrEqual(200);
  });

  it('una pared lo frena igual', () => {
    const { step, reach } = shooterAbove({ platforms, walls: [cover] }, PLATFORM);
    step({ aim: RIGHT, shoot: true });
    expect(reach()).toBeLessThanOrEqual(200);
  });
});
