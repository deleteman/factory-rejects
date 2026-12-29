import { entryInto, isInside, overlaps, type Rect } from '../collision/collision';
import { roomSolids } from '../collision/room-solids';
import type { Room } from '../content/room-schema';
import { clamp, cross, dot, vectorLength, type Vector } from '../math/vector';

/** Lado de cada casilla, en píxeles: menos que lo que mide un cuerpo. */
export const CELL = 16;
const BLOCKED = Infinity;
const DIAGONAL = Math.round(CELL * Math.SQRT2);
// Apoyada justo contra un borde se tiene que poder ver a lo largo de él.
const GRAZE = 0.5;
const NEIGHBORS = [-1, 0, 1].flatMap((row) =>
  [-1, 0, 1].flatMap((column) => (row === 0 && column === 0 ? [] : [{ column, row }])),
);

export interface PathPoint {
  position: Vector;
  /** A qué altura se está parado ahí. */
  level: number;
}

export interface Walker {
  position: Vector;
  height: number;
  radius: number;
}

/**
 * El camino más corto desde cualquier punto de la sala hasta el blanco más cercano. Se arma de nuevo
 * en cada paso, con listas de números en lugar de un objeto por casilla: así cuesta poco.
 */
export class ChaseField {
  readonly #goals: readonly PathPoint[];
  /** Con una casilla de borde por lado, siempre bloqueada: así ninguna vecina se sale de la lista. */
  readonly #columns: number;
  readonly #levels: Float64Array;
  /** Cuánto falta para llegar, en píxeles. Subirse a algo cuenta como más camino. */
  readonly #costs: Float64Array;
  /** La casilla que sigue. Un negativo es un blanco: -1 el primero, -2 el segundo. */
  readonly #next: Int32Array;
  readonly #climbCost: number;
  readonly #steps: readonly { sideways: number; upright: number; distance: number }[];
  /** Las que faltan recorrer. Los costos son enteros: una lista por costo evita ordenar. */
  readonly #pending: number[][] = [];
  /** Las que cuestan menos que esto ya se recorrieron. */
  #spent = 0;

  constructor(
    room: Room,
    goals: readonly PathPoint[],
    { radius, climbCost }: { radius: number; climbCost: number },
  ) {
    this.#goals = goals;
    this.#columns = Math.ceil(room.width / CELL) + 2;
    const cells = this.#columns * (Math.ceil(room.height / CELL) + 2);
    this.#levels = new Float64Array(cells).fill(BLOCKED);
    this.#costs = new Float64Array(cells).fill(Infinity);
    this.#next = new Int32Array(cells);
    const floor = {
      x: radius,
      y: radius,
      width: room.width - 2 * radius,
      height: room.height - 2 * radius,
    };
    this.#eachCell(floor, (cell) => {
      this.#levels[cell] = 0;
    });
    this.#raiseSolids(room, radius);
    this.#climbCost = Math.round(climbCost);
    this.#steps = NEIGHBORS.map(({ column, row }) => ({
      sideways: column,
      upright: row * this.#columns,
      distance: column !== 0 && row !== 0 ? DIAGONAL : CELL,
    }));
    for (const cell of this.#start()) (this.#pending[this.#costAt(cell)] ??= []).push(cell);
  }

  /** Por dónde sigue el camino desde ahí, hasta el blanco. Vacío si no se puede llegar. */
  pathFrom(position: Vector, height: number): PathPoint[] {
    // Contra una caja, el centro de su casilla ya puede ser arriba de la caja: no sale de ahí.
    let start: number | null = null;
    let shortest = Infinity;
    const near = this.#around(position).filter((cell) => this.#levelAt(cell) <= height);
    this.#spreadTo(near);
    for (const cell of near) {
      const total = this.#costAt(cell) + distanceBetween(this.#centerOf(cell), position);
      if (total >= shortest) continue;
      start = cell;
      shortest = total;
    }
    if (start === null) return [];
    const path: PathPoint[] = [];
    let cell = start;
    for (; cell >= 0; cell = this.#next[cell] ?? -1) {
      path.push({ position: this.#centerOf(cell), level: this.#levelAt(cell) });
    }
    const goal = this.#goals[-cell - 1];
    return goal ? [...path, goal] : path;
  }

  #raiseSolids(room: Room, radius: number): void {
    for (const solid of roomSolids(room)) {
      const reached = {
        x: solid.x - radius,
        y: solid.y - radius,
        width: solid.width + 2 * radius,
        height: solid.height + 2 * radius,
      };
      this.#eachCell(reached, (cell) => {
        if (this.#levelAt(cell) >= solid.top) return;
        if (overlaps(this.#centerOf(cell), radius, solid)) this.#levels[cell] = solid.top;
      });
    }
  }

  /** Anota las casillas que rodean a cada blanco. */
  #start(): number[] {
    return this.#goals.flatMap(({ position }, goal) =>
      this.#around(position).filter((cell) => {
        const cost = Math.round(distanceBetween(this.#centerOf(cell), position));
        if (this.#levelAt(cell) === BLOCKED || cost >= this.#costAt(cell)) return false;
        this.#costs[cell] = cost;
        this.#next[cell] = -goal - 1;
        return true;
      }),
    );
  }

  /**
   * Reparte los costos desde los blancos hacia afuera, siempre desde la casilla más cercana, hasta que
   * esas ya no pueden cambiar. El próximo que pregunte sigue desde ahí.
   */
  #spreadTo(cells: readonly number[]): void {
    while (this.#spent < this.#pending.length) {
      if (cells.every((cell) => this.#costAt(cell) <= this.#spent)) return;
      const cost = this.#spent++;
      // Las que ya no tienen ese costo encontraron un camino más corto después de anotarse.
      for (const cell of this.#pending[cost] ?? []) {
        if (this.#costs[cell] === cost) this.#expand(cell, cost);
      }
    }
  }

  #expand(cell: number, spent: number): void {
    // Es lo que más se repite de todo el paso: así se lee cada lista una vez por vecina.
    const levels = this.#levels;
    const costs = this.#costs;
    const level = levels[cell] ?? BLOCKED;
    for (const { sideways, upright, distance } of this.#steps) {
      const neighbor = cell + sideways + upright;
      const known = costs[neighbor] ?? Infinity;
      if (spent + distance >= known) continue;
      const neighborLevel = levels[neighbor] ?? BLOCKED;
      const cost = spent + distance + (level > neighborLevel ? this.#climbCost : 0);
      if (neighborLevel === BLOCKED || cost >= known) continue;
      // En diagonal no se corta por la esquina de una pared.
      if (levels[cell + sideways] === BLOCKED || levels[cell + upright] === BLOCKED) continue;
      costs[neighbor] = cost;
      this.#next[neighbor] = cell;
      (this.#pending[cost] ??= []).push(neighbor);
    }
  }

  /** Las casillas con el centro en ese rectángulo, contando los bordes. */
  #eachCell({ x, y, width, height }: Rect, visit: (cell: number) => void): void {
    const first = (start: number) => Math.max(1, Math.ceil(start / CELL + 0.5));
    const last = (end: number) => Math.floor(end / CELL + 0.5);
    const lastColumn = Math.min(this.#columns - 2, last(x + width));
    const lastRow = Math.min(this.#levels.length / this.#columns - 2, last(y + height));
    for (let row = first(y); row <= lastRow; row++) {
      for (let column = first(x); column <= lastColumn; column++) {
        visit(row * this.#columns + column);
      }
    }
  }

  /** La casilla de ese punto de la sala y las que la rodean. */
  #around({ x, y }: Vector): number[] {
    const own = (Math.floor(y / CELL) + 1) * this.#columns + Math.floor(x / CELL) + 1;
    return [own, ...NEIGHBORS.map(({ column, row }) => own + row * this.#columns + column)];
  }

  #centerOf(cell: number): Vector {
    return {
      x: ((cell % this.#columns) - 0.5) * CELL,
      y: (Math.floor(cell / this.#columns) - 0.5) * CELL,
    };
  }

  #levelAt(cell: number): number {
    return this.#levels[cell] ?? BLOCKED;
  }

  #costAt(cell: number): number {
    return this.#costs[cell] ?? Infinity;
  }
}

export function distanceBetween(a: Vector, b: Vector): number {
  return vectorLength({ x: a.x - b.x, y: a.y - b.y });
}

/**
 * Un cuerpo redondo pegado a una esquina ya está adentro del rectángulo agrandado, que ahí es
 * cuadrado. Desde ese lugar pasa si se aleja de la esquina, o si la esquiva por lo que mide.
 */
function clearsCorner(
  { position, to }: { position: Vector; to: Vector },
  solid: Rect,
  margin: number,
): boolean {
  const way = { x: to.x - position.x, y: to.y - position.y };
  const corner = {
    x: clamp(position.x, solid.x, solid.x + solid.width) - position.x,
    y: clamp(position.y, solid.y, solid.y + solid.height) - position.y,
  };
  return dot(way, corner) <= 0 || Math.abs(cross(way, corner)) >= margin * vectorLength(way);
}

/** Si puede ir derecho hasta ahí, sin subirse a nada. */
export function canWalkTo(room: Room, { position, height, radius }: Walker, to: Vector): boolean {
  const margin = radius - GRAZE;
  return roomSolids(room).every((solid) => {
    if (solid.top <= height) return true;
    const wide = {
      x: solid.x - margin,
      y: solid.y - margin,
      width: solid.width + 2 * margin,
      height: solid.height + 2 * margin,
    };
    if (isInside(position, wide)) return clearsCorner({ position, to }, solid, margin);
    return entryInto(position, to, wide) === null;
  });
}
