import { describe, expect, it } from 'vitest';
import { frameGroup } from '../../core/framing/frame-group';
import { GroupCamera } from './group-camera';

const view = { screen: { width: 640, height: 360 }, room: { width: 1024, height: 600 } };

describe('encuadre', () => {
  it.each([
    ['1 jugador, en el centro', [{ x: 500, y: 300 }], { x: 180, y: 120 }],
    [
      '2 jugadores, el medio entre los dos',
      [
        { x: 400, y: 250 },
        { x: 600, y: 350 },
      ],
      { x: 180, y: 120 },
    ],
    [
      '3 jugadores: dos juntos no arrastran la cámara para su lado',
      [
        { x: 400, y: 300 },
        { x: 400, y: 300 },
        { x: 700, y: 300 },
      ],
      { x: 230, y: 120 },
    ],
    [
      '4 jugadores, uno por esquina',
      [
        { x: 300, y: 200 },
        { x: 800, y: 200 },
        { x: 300, y: 420 },
        { x: 800, y: 420 },
      ],
      { x: 230, y: 130 },
    ],
  ])('%s', (_name, positions, scroll) => {
    expect(frameGroup(positions, view)).toEqual(scroll);
  });

  it('a los que entran juntos en la pantalla los muestra a todos', () => {
    const positions = [
      { x: 110, y: 90 },
      { x: 130, y: 100 },
      { x: 120, y: 95 },
      { x: 700, y: 400 },
    ];
    const scroll = frameGroup(positions, view);
    for (const { x, y } of positions) {
      expect(x - scroll.x).toBeGreaterThanOrEqual(0);
      expect(x - scroll.x).toBeLessThanOrEqual(640);
      expect(y - scroll.y).toBeGreaterThanOrEqual(0);
      expect(y - scroll.y).toBeLessThanOrEqual(360);
    }
  });

  it.each([
    ['arriba a la izquierda', { x: 8, y: 8 }, { x: 0, y: 0 }],
    ['abajo a la derecha', { x: 1016, y: 592 }, { x: 384, y: 240 }],
  ])('%s, no muestra afuera de la sala', (_name, position, scroll) => {
    expect(frameGroup([position], view)).toEqual(scroll);
  });

  it('una sala más chica que la pantalla queda centrada', () => {
    const small = { ...view, room: { width: 400, height: 600 } };
    expect(frameGroup([{ x: 390, y: 300 }], small)).toEqual({ x: -120, y: 120 });
  });
});

describe('seguir al grupo', () => {
  const FRAME_MS = 1000 / 60;

  it('sigue sin retraso, y en píxeles enteros', () => {
    const camera = new GroupCamera();
    camera.update([{ x: 500, y: 300 }], view, FRAME_MS);
    expect(camera.update([{ x: 502.75, y: 300 }], view, FRAME_MS)).toEqual({ x: 183, y: 120 });
  });

  it('cuando alguien se suma se desliza hasta el nuevo centro, sin un salto', () => {
    const camera = new GroupCamera();
    const alone = [{ x: 400, y: 300 }];
    const both = [...alone, { x: 700, y: 300 }];
    expect(camera.update(alone, view, FRAME_MS).x).toBe(80);
    const path = Array.from({ length: 60 }, () => camera.update(both, view, FRAME_MS).x);
    expect(path[0]).toBeGreaterThan(80);
    expect(path[0]).toBeLessThan(110);
    expect(path).toEqual(path.toSorted((a, b) => a - b));
    expect(path.at(-1)).toBe(230);
  });

  it('mientras se desliza tampoco muestra afuera de la sala', () => {
    const camera = new GroupCamera();
    camera.update([{ x: 1000, y: 300 }], view, FRAME_MS);
    const shrunk = { ...view, room: { width: 800, height: 600 } };
    const both = [
      { x: 700, y: 300 },
      { x: 780, y: 300 },
    ];
    expect(camera.update(both, shrunk, FRAME_MS).x).toBe(160);
  });
});
