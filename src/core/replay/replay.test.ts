import { describe, expect, it } from 'vitest';
import { testContent as content } from '../content/test-content';
import type { SimulationCommand } from '../simulation/commands';
import { arm } from '../simulation/test-shooter';
import { createSimulation, type SimulationState } from '../simulation/simulation-state';
import { stepSimulation } from '../simulation/step-simulation';
import { parseReplay } from './parse-replay';
import { playReplay } from './play-replay';
import { createReplay, recordStep, type Replay } from './replay';

/** Se suma en el paso 1, espera quieto y empieza a correr en el paso 11. */
function commandsAt(tick: number): SimulationCommand[] {
  if (tick === 1) return [{ type: 'join', playerId: 0 }];
  const move = tick > 10 ? { x: 1, y: -0.3 } : { x: 0, y: 0 };
  return [
    {
      type: 'control',
      playerId: 0,
      move,
      aim: { x: 0, y: 0 },
      jump: false,
      shoot: false,
      swap: null,
      throw: false,
      replace: false,
      mark: false,
    },
  ];
}

function recordGame(ticks: number): { replay: Replay; state: SimulationState } {
  const state = createSimulation(42);
  const replay = createReplay(42, content);
  for (let tick = 1; tick <= ticks; tick++) {
    const commands = commandsAt(tick);
    stepSimulation(state, commands, content);
    recordStep(replay, commands, state);
  }
  return { replay, state };
}

describe('partida grabada', () => {
  it('se repite idéntica después de guardarla y leerla', () => {
    const { replay, state } = recordGame(120);
    const saved = parseReplay(JSON.parse(JSON.stringify(replay)));
    expect(playReplay(saved)).toEqual({ state, divergedAt: null });
  });

  it('puede empezar con la partida en curso', () => {
    const { state } = recordGame(50);
    const replay = createReplay(42, content, state);
    for (let tick = 51; tick <= 80; tick++) {
      stepSimulation(state, commandsAt(tick), content);
      recordStep(replay, commandsAt(tick), state);
    }
    const saved = parseReplay(JSON.parse(JSON.stringify(replay)));
    expect(playReplay(saved)).toEqual({ state, divergedAt: null });
    saved.checksums[4] = 0;
    expect(playReplay(saved).divergedAt).toBe(5);
  });

  it('puede empezar en plena pelea, con tiros volando, ácido y un barril encendido', () => {
    const footprint = { x: 500, y: 100, width: 30, height: 30 };
    const barrel = { sprite: 'barril', x: 515, y: 130, footprint, explosive: true as const };
    const { waves, room } = content;
    const fight = {
      ...content,
      waves: { ...waves, kinds: { rat: { from: 1, count: 6, growth: 0, most: 6 } } },
      room: { ...room, covers: [barrel] },
    };
    const state = createSimulation(42);
    const commands: SimulationCommand[] = [
      {
        ...{ type: 'control', playerId: 0, move: { x: 0, y: 0 }, aim: { x: -1, y: -0.6 } },
        ...{ jump: false, shoot: true, swap: null, throw: false, replace: false, mark: false },
      },
    ];
    stepSimulation(state, [{ type: 'join', playerId: 0 }], fight);
    const [player] = state.players;
    if (!player) throw new Error('El jugador no se sumó');
    arm(player, { slots: ['double', 'magnet', 'onKill'], weapon: ['acid', 'blast'] });
    const isCorroded = () => state.enemies.alive.some(({ corrosion }) => corrosion);
    for (let tick = 0; tick < 600 && !(isCorroded() && state.bullets.length > 0); tick++) {
      stepSimulation(state, commands, fight);
    }
    expect(isCorroded()).toBe(true);
    state.covers = [{ index: 0, health: 0, fuse: 3, litBy: null }];
    const replay = createReplay(42, fight, state);
    for (let tick = 0; tick < 120; tick++) {
      stepSimulation(state, commands, fight);
      recordStep(replay, commands, state);
    }
    const saved = parseReplay(JSON.parse(JSON.stringify(replay)));
    expect(playReplay(saved).divergedAt).toBeNull();
  });

  it('junta los pasos seguidos con las mismas acciones', () => {
    const { replay } = recordGame(120);
    expect(replay.runs.map((run) => run.ticks)).toEqual([1, 9, 110]);
  });

  it('guarda el contenido con el que empezó, aunque después cambie', () => {
    const editable = structuredCopy(content);
    const replay = createReplay(42, editable);
    editable.players.runSpeed = 999;
    expect(replay.content.players.runSpeed).toBe(165);
  });

  it('guarda las acciones de cada paso, aunque los controles reutilicen el objeto', () => {
    const state = createSimulation(42);
    const replay = createReplay(42, content);
    const move = { x: 1, y: 0 };
    const commands: SimulationCommand[] = [
      {
        type: 'control',
        playerId: 0,
        move,
        aim: { x: 0, y: 0 },
        jump: false,
        shoot: false,
        swap: null,
        throw: false,
        replace: false,
        mark: false,
      },
    ];
    recordStep(replay, commands, state);
    move.x = -1;
    recordStep(replay, commands, state);
    expect(replay.runs).toHaveLength(2);
    expect(replay.runs[0]?.commands[0]).toMatchObject({ move: { x: 1, y: 0 } });
  });
});

describe('si algo cambia, dice en qué paso', () => {
  it('una regla distinta se nota en el primer paso que la usa', () => {
    const { replay } = recordGame(120);
    replay.content.players.runSpeed = 166;
    expect(playReplay(replay).divergedAt).toBe(11);
  });

  it('un estado distinto se nota en ese mismo paso', () => {
    const { replay } = recordGame(120);
    replay.checksums[49] = 0;
    expect(playReplay(replay).divergedAt).toBe(50);
  });
});

describe('un archivo de partida inválido se rechaza', () => {
  const { replay } = recordGame(20);

  it.each([
    ['otra versión del formato', { ...replay, version: 2 }, 'version'],
    ['un jugador que no existe', withCommand({ type: 'join', playerId: 4 }), 'playerId'],
    ['una acción desconocida', withCommand({ type: 'fly', playerId: 0 }), 'type'],
    ['una partida cortada', { ...replay, checksums: [1, 2] }, 'checksums'],
  ])('%s', (_name, file, field) => {
    expect(() => parseReplay(file)).toThrow(field);
  });

  function withCommand(command: unknown) {
    return { ...replay, runs: [{ ticks: 20, commands: [command] }] };
  }
});

function structuredCopy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
