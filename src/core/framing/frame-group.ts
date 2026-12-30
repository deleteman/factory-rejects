import { clamp, type Vector } from '../math/vector';

interface Size {
  width: number;
  height: number;
}

export interface CameraView {
  screen: Size;
  room: Size;
}

/** Lo que muestra la pantalla, en píxeles de juego. */
export const SCREEN: Size = { width: 640, height: 360 };

/** Lo que queda libre entre alguien y el borde de la pantalla, para que el cuerpo entre entero. */
export const SCREEN_MARGIN = { side: 16, top: 40, bottom: 12 };
/**
 * Lo más que se pueden separar los que están en pie. La cámara deja lo mismo arriba que abajo, así que
 * de alto cuenta dos veces el margen más grande.
 */
export const GROUP_SPAN = {
  x: SCREEN.width - 2 * SCREEN_MARGIN.side,
  y: SCREEN.height - 2 * SCREEN_MARGIN.top,
};

function scrollWithin(scroll: number, screen: number, room: number): number {
  return room < screen ? (room - screen) / 2 : clamp(scroll, 0, room - screen);
}

export function keepInRoom({ x, y }: Vector, { screen, room }: CameraView): Vector {
  return {
    x: scrollWithin(x, screen.width, room.width),
    y: scrollWithin(y, screen.height, room.height),
  };
}

/**
 * La esquina de arriba a la izquierda de lo que se ve, para encuadrar al grupo sin salir de la sala.
 * El centro es el medio entre los más alejados, no el promedio: así entran todos los que se pueda.
 */
export function frameGroup(positions: readonly Vector[], view: CameraView): Vector {
  const middle = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
  const x = middle(positions.map((position) => position.x)) - view.screen.width / 2;
  const y = middle(positions.map((position) => position.y)) - view.screen.height / 2;
  return keepInRoom({ x, y }, view);
}
