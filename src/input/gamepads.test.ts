import { describe, expect, it } from 'vitest';
import { Gamepads } from './gamepads';

function gamepad(changes: Partial<Gamepad> = {}): Gamepad {
  return {
    index: 0,
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: [{ pressed: false, touched: false, value: 0 }],
    ...changes,
  } as Gamepad;
}

const readGamepads = (pads: (Gamepad | null)[]) => new Gamepads().read(pads);
const PRESSED = { pressed: true, touched: true, value: 1 };

describe('mandos', () => {
  it('mueve con el stick izquierdo y apunta con el derecho', () => {
    const [reading] = readGamepads([gamepad({ axes: [1, 0, 0, -1] })]);
    expect(reading?.move).toEqual({ x: 1, y: 0 });
    expect(reading?.aim).toEqual({ x: 0, y: -1 });
  });

  it('cualquier botón cuenta como apretado, y un stick no', () => {
    const released = { pressed: false, touched: false, value: 0 };
    const pads = [
      gamepad({ buttons: [released, released, PRESSED] }),
      gamepad({ axes: [1, 0, 0, 0] }),
    ];
    expect(readGamepads(pads).map(({ pressed }) => pressed)).toEqual([true, false]);
  });

  it('salta con A, y no con otro botón', () => {
    const buttons = Array.from({ length: 17 }, () => ({
      pressed: false,
      touched: false,
      value: 0,
    }));
    const pads = [
      gamepad({ buttons: buttons.with(0, PRESSED) }),
      gamepad({ buttons: buttons.with(4, PRESSED) }),
    ];
    expect(readGamepads(pads).map(({ jump }) => jump)).toEqual([true, false]);
  });

  it('dispara con el gatillo derecho, y no con el izquierdo', () => {
    const released = { pressed: false, touched: false, value: 0 };
    const buttons = Array.from({ length: 17 }, () => released);
    const pads = [
      gamepad({ buttons: buttons.with(7, PRESSED) }),
      gamepad({ buttons: buttons.with(6, PRESSED) }),
    ];
    expect(readGamepads(pads).map(({ shoot }) => shoot)).toEqual([true, false]);
  });

  it('RB cambia de arma una vez por toque, y no afecta a otro mando', () => {
    const released = { pressed: false, touched: false, value: 0 };
    const buttons = Array.from({ length: 17 }, () => released);
    const [up, down] = [gamepad({ buttons }), gamepad({ buttons: buttons.with(5, PRESSED) })];
    const other = gamepad({ index: 1, buttons });
    const pads = new Gamepads();
    const swaps = [down, down, up, down].map((pad) =>
      pads.read([pad, other]).map(({ swap }) => swap),
    );
    expect(swaps).toEqual([
      ['next', null],
      [null, null],
      [null, null],
      ['next', null],
    ]);
  });

  it('LT tira el arma, X la reemplaza y el stick derecho marca, una vez por toque', () => {
    const released = { pressed: false, touched: false, value: 0 };
    const buttons = Array.from({ length: 17 }, () => released);
    const pads = new Gamepads();
    const read = (button: number) =>
      pads.read([gamepad({ buttons: buttons.with(button, PRESSED) })])[0];
    expect(read(6)).toMatchObject({ throw: true, replace: false, shoot: false });
    expect(read(6)).toMatchObject({ throw: false });
    expect(read(2)).toMatchObject({ throw: false, replace: true });
    expect(read(2)).toMatchObject({ replace: false });
    expect(read(11)).toMatchObject({ mark: true, replace: false });
    expect(read(11)).toMatchObject({ mark: false });
    expect(read(6)).toMatchObject({ throw: true });
  });

  it('View o Select sirve para irse, mientras está apretado', () => {
    const released = { pressed: false, touched: false, value: 0 };
    const buttons = Array.from({ length: 17 }, () => released);
    const pads = new Gamepads();
    const read = () => pads.read([gamepad({ buttons: buttons.with(8, PRESSED) })])[0]?.leave;
    expect([read(), read()]).toEqual([true, true]);
  });

  it('saltea los lugares vacíos y los desconectados, sin cambiar de número a los demás', () => {
    const pads = [null, gamepad({ index: 1, connected: false }), gamepad({ index: 2 })];
    expect(readGamepads(pads).map(({ device }) => device)).toEqual(['gamepad-2']);
  });

  it('ignora un mando que el navegador no reconoce: sus ejes pueden ser cualquier cosa', () => {
    expect(readGamepads([gamepad({ mapping: '' })])).toEqual([]);
  });
});
