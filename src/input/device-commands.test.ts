import { describe, expect, it } from 'vitest';
import { DeviceCommands } from './device-commands';
import type { DeviceReading } from './device-reading';

const STILL = { x: 0, y: 0 };
const ORIGIN = { x: 0, y: 0 };
const NOBODY = { players: [], camera: ORIGIN, handHeight: 0 };

function reading(device: DeviceReading['device'], changes: Partial<DeviceReading> = {}) {
  return {
    device,
    pressed: false,
    jump: false,
    shoot: false,
    swap: null,
    throw: false,
    replace: false,
    mark: false,
    leave: false,
    move: STILL,
    aim: STILL,
    ...changes,
  };
}
const joins = (commands: ReturnType<DeviceCommands['read']>) =>
  commands.filter(({ type }) => type === 'join').map(({ playerId }) => playerId);

describe('asignación de dispositivos', () => {
  it('nadie entra hasta apretar un botón, aunque mueva el stick', () => {
    const commands = new DeviceCommands();
    expect(commands.read([reading('gamepad-0', { move: { x: 1, y: 0 } })], NOBODY)).toEqual([]);
  });

  it('cada dispositivo toma el primer lugar libre, en el orden en que se suma', () => {
    const commands = new DeviceCommands();
    expect(joins(commands.read([reading('gamepad-1', { pressed: true })], NOBODY))).toEqual([0]);
    expect(
      joins(commands.read([reading('keyboard', { pressed: true }), reading('gamepad-1')], NOBODY)),
    ).toEqual([1]);
  });

  it('volver a apretar no suma otro jugador', () => {
    const commands = new DeviceCommands();
    const pressed = [reading('keyboard', { pressed: true })];
    commands.read(pressed, NOBODY);
    expect(joins(commands.read(pressed, NOBODY))).toEqual([]);
  });

  it('el quinto dispositivo no entra', () => {
    const devices = ['keyboard', 'gamepad-0', 'gamepad-1', 'gamepad-2', 'gamepad-3'] as const;
    const pressed = devices.map((device) => reading(device, { pressed: true }));
    expect(joins(new DeviceCommands().read(pressed, NOBODY))).toEqual([0, 1, 2, 3]);
  });

  it('nadie toma el lugar de un bot', () => {
    const devices = ['keyboard', 'gamepad-0', 'gamepad-1'] as const;
    const pressed = devices.map((device) => reading(device, { pressed: true }));
    const placement = { ...NOBODY, bots: [1, 2] as const };
    expect(joins(new DeviceCommands().read(pressed, placement))).toEqual([0, 3]);
  });

  it('teclado y mando mueven cada uno a su jugador en el mismo paso', () => {
    const commands = new DeviceCommands();
    const right = reading('keyboard', { pressed: true, move: { x: 1, y: 0 } });
    const up = reading('gamepad-0', {
      pressed: true,
      move: { x: 0, y: -1 },
      jump: true,
      shoot: true,
      swap: null,
      throw: false,
      replace: false,
      mark: false,
    });
    expect(commands.read([right, up], NOBODY)).toEqual([
      { type: 'join', playerId: 0 },
      {
        type: 'control',
        playerId: 0,
        move: { x: 1, y: 0 },
        aim: STILL,
        jump: false,
        shoot: false,
        swap: null,
        throw: false,
        replace: false,
        mark: false,
      },
      { type: 'join', playerId: 1 },
      {
        type: 'control',
        playerId: 1,
        move: { x: 0, y: -1 },
        aim: STILL,
        jump: true,
        shoot: true,
        swap: null,
        throw: false,
        replace: false,
        mark: false,
      },
    ]);
  });

  it('el botón con el que se suma no cambia de arma, y después sí', () => {
    const commands = new DeviceCommands();
    const swapping = [reading('gamepad-0', { pressed: true, swap: 'next' })];
    expect(commands.read(swapping, NOBODY)).toContainEqual(expect.objectContaining({ swap: null }));
    expect(commands.read(swapping, NOBODY)).toMatchObject([{ type: 'control', swap: 'next' }]);
  });

  it('el botón con el que se suma tampoco tira, ni reemplaza, ni marca', () => {
    const commands = new DeviceCommands();
    const pressing = [
      reading('gamepad-0', { pressed: true, throw: true, replace: true, mark: true }),
    ];
    const [, first] = commands.read(pressing, NOBODY);
    expect(first).toMatchObject({ type: 'control', throw: false, replace: false, mark: false });
    expect(commands.read(pressing, NOBODY)).toMatchObject([
      { throw: true, replace: true, mark: true },
    ]);
  });

  it('un mando desconectado se va, y al volver recupera su lugar con cualquier botón', () => {
    const commands = new DeviceCommands();
    commands.read([reading('gamepad-0', { pressed: true })], NOBODY);
    expect(commands.read([], NOBODY)).toEqual([{ type: 'leave', playerId: 0 }]);
    expect(commands.read([], NOBODY)).toEqual([]);
    expect(commands.read([reading('gamepad-0')], NOBODY)).toEqual([]);
    expect(joins(commands.read([reading('gamepad-0', { pressed: true })], NOBODY))).toEqual([0]);
  });
});

describe('apuntar con el mouse', () => {
  it('apunta desde su jugador hacia el puntero, con largo 1', () => {
    const commands = new DeviceCommands();
    const player = { id: 0 as const, position: { x: 100, y: 100 }, height: 0 };
    const keyboard = reading('keyboard', { pressed: true, pointer: { x: 130, y: 140 } });
    expect(
      commands.read([keyboard], { players: [player], camera: ORIGIN, handHeight: 0 }),
    ).toContainEqual({
      type: 'control',
      playerId: 0,
      move: STILL,
      aim: { x: 0.6, y: 0.8 },
      jump: false,
      shoot: false,
      swap: null,
      throw: false,
      replace: false,
      mark: false,
    });
  });

  it('con la cámara corrida, apunta a lo que se ve bajo el puntero', () => {
    const player = { id: 0 as const, position: { x: 500, y: 300 }, height: 0 };
    const keyboard = reading('keyboard', { pressed: true, pointer: { x: 330, y: 220 } });
    const placement = { players: [player], camera: { x: 200, y: 120 }, handHeight: 0 };
    expect(new DeviceCommands().read([keyboard], placement)).toContainEqual(
      expect.objectContaining({ type: 'control', aim: { x: 0.6, y: 0.8 } }),
    );
  });

  it('arriba de una plataforma, apunta desde donde se lo ve', () => {
    const player = { id: 0 as const, position: { x: 100, y: 124 }, height: 24 };
    const keyboard = reading('keyboard', { pressed: true, pointer: { x: 160, y: 100 } });
    const placement = { players: [player], camera: ORIGIN, handHeight: 0 };
    expect(new DeviceCommands().read([keyboard], placement)).toContainEqual(
      expect.objectContaining({ type: 'control', aim: { x: 1, y: 0 } }),
    );
  });

  it('el tiro pasa por el puntero: se apunta desde el arma y no desde los pies', () => {
    const player = { id: 0 as const, position: { x: 100, y: 112 }, height: 0 };
    const keyboard = reading('keyboard', { pressed: true, pointer: { x: 160, y: 100 } });
    const placement = { players: [player], camera: ORIGIN, handHeight: 12 };
    expect(new DeviceCommands().read([keyboard], placement)).toContainEqual(
      expect.objectContaining({ type: 'control', aim: { x: 1, y: 0 } }),
    );
  });

  it('con el puntero justo encima del jugador, no apunta', () => {
    const player = { id: 0 as const, position: { x: 100, y: 100 }, height: 0 };
    const keyboard = reading('keyboard', { pressed: true, pointer: { x: 100, y: 100 } });
    expect(
      new DeviceCommands().read([keyboard], { players: [player], camera: ORIGIN, handHeight: 0 }),
    ).toContainEqual(expect.objectContaining({ type: 'control', aim: STILL }));
  });
});

describe('irse', () => {
  type Reading = ReturnType<typeof reading>;
  /** Lee varias veces lo mismo, y devuelve a quiénes sacó. */
  const leaves = (commands: DeviceCommands, ticks: number, ...readings: Reading[]) =>
    Array.from({ length: ticks }, () => commands.read(readings, NOBODY))
      .flat()
      .filter(({ type }) => type === 'leave')
      .map(({ playerId }) => playerId);
  const entered = (...devices: DeviceReading['device'][]) => {
    const commands = new DeviceCommands();
    commands.read(
      devices.map((device) => reading(device, { pressed: true })),
      NOBODY,
    );
    commands.read(
      devices.map((device) => reading(device)),
      NOBODY,
    );
    return commands;
  };
  const HOLD = { pressed: true, leave: true };

  it('hay que mantener el botón 1 segundo', () => {
    const commands = entered('gamepad-0');
    expect(leaves(commands, 59, reading('gamepad-0', HOLD))).toEqual([]);
    expect(leaves(commands, 1, reading('gamepad-0', HOLD))).toEqual([0]);
  });

  it('soltarlo antes empieza de nuevo', () => {
    const commands = entered('gamepad-0');
    leaves(commands, 40, reading('gamepad-0', HOLD));
    expect(commands.leaving.get(0)).toBeCloseTo(40 / 60);
    leaves(commands, 1, reading('gamepad-0'));
    expect(commands.leaving.size).toBe(0);
    expect(leaves(commands, 59, reading('gamepad-0', HOLD))).toEqual([]);
  });

  it('seguir apretando después de irse no lo vuelve a sumar, y otro toque sí', () => {
    const commands = entered('gamepad-0');
    leaves(commands, 60, reading('gamepad-0', HOLD));
    expect(commands.read([reading('gamepad-0', HOLD)], NOBODY)).toEqual([]);
    commands.read([reading('gamepad-0')], NOBODY);
    expect(joins(commands.read([reading('gamepad-0', { pressed: true })], NOBODY))).toEqual([0]);
  });

  it('entrar con ese mismo botón y no soltarlo no lo saca', () => {
    expect(leaves(new DeviceCommands(), 200, reading('gamepad-0', HOLD))).toEqual([]);
  });

  it('al desconectarse el mando se va, y los demás no', () => {
    const commands = entered('keyboard', 'gamepad-0');
    expect(leaves(commands, 2, reading('keyboard'))).toEqual([1]);
  });

  it('el que vuelve recupera su lugar, y uno nuevo no se lo saca', () => {
    const commands = entered('keyboard', 'gamepad-0');
    leaves(commands, 1, reading('gamepad-0'), reading('keyboard'));
    leaves(commands, 60, reading('keyboard', HOLD), reading('gamepad-0'));
    const released = [reading('keyboard'), reading('gamepad-0'), reading('gamepad-1')];
    commands.read(released, NOBODY);
    const press = (device: DeviceReading['device']) =>
      joins(
        commands.read(
          released.map((each) => (each.device === device ? { ...each, pressed: true } : each)),
          NOBODY,
        ),
      );
    expect(press('gamepad-1')).toEqual([2]);
    expect(press('keyboard')).toEqual([0]);
  });
});
