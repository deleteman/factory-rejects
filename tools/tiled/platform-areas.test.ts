import { expect, it } from 'vitest';
import { platformAreas } from './platform-areas';

const grid = { columns: 5, cellWidth: 32, cellHeight: 24 };
/** Un dibujo de la sala: `#` es una celda elevada. */
const areasOf = (...rows: string[]) =>
  platformAreas(
    Array.from(rows.join(''), (cell) => (cell === '#' ? 0 : null)),
    grid,
  );

it('sin nada pintado no hay plataformas', () => {
  expect(areasOf('.....', '.....')).toEqual([]);
});

it('ocupa el piso de una fila más abajo de lo pintado', () => {
  expect(areasOf('.....', '.###.', '.###.', '.....')).toEqual([
    { x: 32, y: 48, width: 96, height: 48 },
  ]);
});

it('las columnas que arrancan o terminan en otra fila van aparte', () => {
  expect(areasOf('.....', '..##.', '.###.', '.....')).toEqual([
    { x: 32, y: 72, width: 32, height: 24 },
    { x: 64, y: 48, width: 64, height: 48 },
  ]);
});

it('dos plataformas separadas en las mismas columnas no se juntan', () => {
  expect(areasOf('#....', '.....', '.....', '#....')).toEqual([
    { x: 0, y: 24, width: 32, height: 24 },
    { x: 0, y: 96, width: 32, height: 24 },
  ]);
});
