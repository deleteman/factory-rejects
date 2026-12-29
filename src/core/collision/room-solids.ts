import type { Room } from '../content/room-schema';
import type { Vector } from '../math/vector';
import type { BulletState } from '../simulation/simulation-state';
import { overlaps, type Obstacles, type Rect } from './collision';

export interface Solid extends Rect {
  /** A qué altura se puede pisar. Lo que no se puede subir llega hasta el infinito. */
  top: number;
}

// Se consulta muchas veces por paso. Una sala no se modifica: si se rompe una cobertura, es otra.
const solidsByRoom = new WeakMap<Room, readonly Solid[]>();

/** Todo lo que ocupa piso en la sala. */
export function roomSolids(room: Room): readonly Solid[] {
  const known = solidsByRoom.get(room);
  if (known) return known;
  const solids = listSolids(room);
  solidsByRoom.set(room, solids);
  return solids;
}

function listSolids({ platforms, walls, covers, decorations }: Room): Solid[] {
  const pieces = [...walls, ...covers, ...decorations];
  return [
    ...platforms.areas.map((area) => ({ ...area, top: platforms.height })),
    ...pieces.flatMap(({ footprint, top = Infinity }) =>
      footprint ? [{ ...footprint, top }] : [],
    ),
  ];
}

/** Lo que frena a un cuerpo que está a esa altura: los límites de la sala y lo que es más alto. */
export function roomObstacles(room: Room, height: number): Obstacles {
  const solids = roomSolids(room).filter(({ top }) => top > height);
  return { width: room.width, height: room.height, solids };
}

export interface BulletTarget {
  /** Alcanza con que el tiro entre en una. */
  areas: Rect[];
  /** Su lugar en la lista de coberturas. Sin esto, no se rompe. */
  cover?: number;
}

/** Por encima de qué pasa un tiro, según desde dónde se hizo. */
export type BulletReach = Pick<BulletState, 'overCovers' | 'overPlatforms'>;

/** Los cuatro bordes de la sala, del lado de afuera. */
function roomEdges({ width, height }: Room): BulletTarget {
  const areas = [
    { x: -1, y: -1, width: width + 2, height: 1 },
    { x: -1, y: height, width: width + 2, height: 1 },
    { x: -1, y: -1, width: 1, height: height + 2 },
    { x: width, y: -1, width: 1, height: height + 2 },
  ];
  return { areas };
}

/**
 * Lo que frena un tiro. A las plataformas solo les pegan los hechos con los pies en el piso. Los
 * hechos desde arriba pasan por encima de todo, menos de las paredes y los bordes de la sala.
 */
export function bulletTargets(
  room: Room,
  { overCovers, overPlatforms, handHeight }: BulletReach & { handHeight: number },
): BulletTarget[] {
  const { platforms, walls, covers, decorations } = room;
  const pieces = (overCovers ? walls : [...walls, ...decorations]).flatMap(({ footprint }) =>
    footprint ? [{ areas: [footprint] }] : [],
  );
  const solid = [roomEdges(room), ...pieces];
  if (overCovers) return solid;
  // El tiro se ve a la altura de la mano, más arriba que el punto del piso con el que choca. Sin
  // esta franja, cruzaría la parte de abajo de una caja o de una plataforma sin pegarle.
  const withFront = (area: Rect) => [area, { ...area, height: area.height + handHeight }];
  const raised = overPlatforms ? [] : platforms.areas.map((area) => ({ areas: withFront(area) }));
  const breakable = covers.flatMap(({ footprint }, cover) =>
    footprint ? [{ areas: withFront(footprint), cover }] : [],
  );
  return [...solid, ...raised, ...breakable];
}

/**
 * Lo más alto que tiene debajo un cuerpo: una plataforma, una caja o el piso.
 * Alcanza con que la pise un borde del cuerpo. Así solo cae cuando entra entero en el hueco, y nunca
 * queda trabado entre dos cajas.
 */
export function supportHeight(
  room: Room,
  position: Vector,
  { radius, height }: { radius: number; height: number },
): number {
  let support = 0;
  for (const solid of roomSolids(room)) {
    const reachable = solid.top > support && solid.top <= height;
    if (reachable && overlaps(position, radius, solid)) support = solid.top;
  }
  return support;
}

/** Si ese cuerpo se apoya contra algo más alto que sus pies a lo que se puede subir. */
export function touchesStep(
  room: Room,
  position: Vector,
  { radius, height }: { radius: number; height: number },
): boolean {
  return roomSolids(room).some(
    (solid) => solid.top > height && solid.top < Infinity && overlaps(position, radius, solid),
  );
}
