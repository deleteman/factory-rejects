import { secondsToTicks } from '../simulation-constants';

/**
 * Un cuerpo en el aire. `ticks` cuenta los pasos desde que se despegó, y `from` es la altura desde
 * donde saltó o cayó. `falling` es quedarse sin piso: no sube.
 */
export interface AirMotion {
  type: 'airborne' | 'falling';
  ticks: number;
  from: number;
}

export interface JumpShape {
  duration: number;
  height: number;
}

/** La altura en este punto del salto o de la caída. Las dos caen con la misma gravedad. */
function heightOf(motion: AirMotion, { duration, height }: JumpShape): number {
  const progress = motion.ticks / secondsToTicks(duration);
  const rise = motion.type === 'airborne' ? progress : 0;
  return motion.from + 4 * height * (rise - progress * progress);
}

/** Avanza un paso en el aire. Al bajar se queda en `support`, lo más alto que tiene debajo. */
export function advanceFlight(
  motion: AirMotion,
  jump: JumpShape,
  { height, support }: { height: number; support: number },
): { height: number; landed: boolean } {
  motion.ticks++;
  const next = heightOf(motion, jump);
  const landed = next < height && next <= support;
  return { height: landed ? support : next, landed };
}
