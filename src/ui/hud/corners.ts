import type { Vector } from '../../core/math/vector';

interface Size {
  width: number;
  height: number;
}
export type Rect = Vector & Size;

const MARGIN = 4;
/** Lo que ocupa un cuerpo desde sus pies. */
const BODY = { side: 12, height: 32 };

/** La esquina de cada jugador: arriba los dos primeros, y abajo los otros. El centro queda libre. */
export function panelCorner(index: number, screen: Size, panel: Size): Rect {
  const right = index % 2 === 1;
  const bottom = index >= 2;
  return {
    x: right ? screen.width - panel.width - MARGIN : MARGIN,
    y: bottom ? screen.height - panel.height - MARGIN : MARGIN,
    ...panel,
  };
}

/** Si el panel tapa a alguno de esos cuerpos. `feet` es dónde pisan, en la pantalla. */
export function hidesSomeone(panel: Rect, feet: readonly Vector[]): boolean {
  return feet.some(
    ({ x, y }) =>
      x + BODY.side > panel.x &&
      x - BODY.side < panel.x + panel.width &&
      y > panel.y &&
      y - BODY.height < panel.y + panel.height,
  );
}
