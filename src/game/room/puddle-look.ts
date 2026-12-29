/** Los cuadros de la hoja de un charco, por parte. */
export interface PuddleFrames {
  appear: readonly number[];
  still: readonly number[];
  /** Encendido y apagado, y al final, los que se achica. */
  leave: readonly number[];
}

/** Cuánto se ve cada cuadro. */
const FRAME_TICKS = 6;
/** Cuánto antes de apagarse empieza a titilar. */
export const WARNING_TICKS = 48;
/** Los últimos cuadros de `leave`: ya no lastima, y se achica. */
const SHRINKING = 2;

/** Qué cuadro se ve mientras lastima. */
export function puddleFrame(
  { appear, still, leave }: PuddleFrames,
  { ticks, duration }: { ticks: number; duration: number },
): number {
  const step = Math.floor(ticks / FRAME_TICKS);
  const appearing = appear[step];
  if (appearing !== undefined) return appearing;
  const frames = duration - ticks <= WARNING_TICKS ? leave.slice(0, -SHRINKING) : still;
  return frames[step % frames.length] ?? 0;
}

/** Qué cuadro se ve cuando ya no está. `null` si terminó de irse. */
export function leavingFrame({ leave }: PuddleFrames, ticksGone: number): number | null {
  return leave.slice(-SHRINKING)[Math.floor(ticksGone / FRAME_TICKS)] ?? null;
}
