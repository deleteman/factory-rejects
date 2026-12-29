import type { Room } from '../../core/content/room-schema';
import type { Vector } from '../../core/math/vector';

/** Si en ese punto de la pantalla se ve el piso, y no una plataforma: ni su parte de arriba ni su frente. */
export function isOnFloor(
  { x, y }: Vector,
  { platforms: { areas, height } }: Pick<Room, 'platforms'>,
): boolean {
  return !areas.some(
    (area) =>
      x > area.x && x < area.x + area.width && y > area.y - height && y < area.y + area.height,
  );
}
