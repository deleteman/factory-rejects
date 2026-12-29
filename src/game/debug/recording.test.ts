import { expect, it } from 'vitest';
import { testContent as content } from '../../core/content/test-content';
import { parseReplay } from '../../core/replay/parse-replay';
import { playReplay } from '../../core/replay/play-replay';
import type { SimulationCommand } from '../../core/simulation/commands';
import { SimulationRunner } from '../loop/simulation-runner';
import { Recording } from './recording';

function runRight(tick: number): SimulationCommand[] {
  if (tick === 0) return [{ type: 'join', playerId: 0 }];
  return [
    {
      type: 'control',
      playerId: 0,
      move: { x: 1, y: 0 },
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

function startGame() {
  const runner = new SimulationRunner({ seed: 1, content, readCommands: runRight });
  const advance = (steps: number) => {
    for (let step = 0; step < steps; step++) runner.advance(1000 / 60);
  };
  return { runner, advance, recording: new Recording(runner) };
}

const replayFile = (recording: Recording) =>
  parseReplay(JSON.parse(JSON.stringify(recording.replay)));

it('graba desde el primer paso', () => {
  const { runner, advance, recording } = startGame();
  advance(30);
  expect(recording.steps).toBe(30);
  expect(playReplay(replayFile(recording))).toEqual({ state: runner.state, divergedAt: null });
});

it('cambiar un número empieza una grabación nueva, y la partida sigue donde estaba', () => {
  const { runner, advance, recording } = startGame();
  advance(30);
  const { x } = runner.state.players[0]?.position ?? { x: 0 };
  recording.changeContent({
    ...runner.content,
    players: { ...runner.content.players, runSpeed: 200 },
  });
  expect(recording.steps).toBe(0);
  expect(runner.state.players[0]?.position.x).toBe(x);
  advance(20);
  expect(recording.steps).toBe(20);
  expect(playReplay(replayFile(recording))).toEqual({ state: runner.state, divergedAt: null });
});

it('cambiar una build también empieza una grabación nueva, y se repite idéntica', () => {
  const { runner, advance, recording } = startGame();
  advance(30);
  const slots = ['double', 'bounce', null];
  recording.changeLoadout(0, { slots, weapons: { pistol: null, smg: ['nail'], cannon: null } });
  expect(recording.steps).toBe(0);
  advance(20);
  expect(replayFile(recording).start?.players[0]).toMatchObject({ slots, active: 'smg' });
  expect(playReplay(replayFile(recording))).toEqual({ state: runner.state, divergedAt: null });
});

it('una partida guardada con un arma en pleno rebote y otra tirada también se repite idéntica', () => {
  const { runner, advance, recording } = startGame();
  advance(1);
  runner.state.floorWeapons.lying.push({
    ...{
      id: 0,
      chassis: 'smg',
      pieces: ['saw'],
      shots: 200,
      basicOf: null,
      position: { x: 160, y: 180 },
      height: 0,
    },
    ...{ velocity: { x: 20, y: -10 }, rise: 200, landed: false },
  });
  runner.state.thrown.push({
    ...{ playerId: 0, chassis: 'pistol', pieces: ['nail'], slots: ['double', null, null] },
    ...{ shots: 30, marked: 0, position: { x: 300, y: 100 }, height: 12, facing: { x: 0, y: 1 } },
    ...{ ticks: 0, from: 12, to: 0 },
  });
  advance(5);
  recording.restart();
  advance(120);
  expect(playReplay(replayFile(recording))).toEqual({ state: runner.state, divergedAt: null });
});
