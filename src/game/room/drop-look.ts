import type { GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import { dropProgress } from '../../core/simulation/comeback';
import type { PlayerState } from '../../core/simulation/simulation-state';

/** Los pies arrancan recién afuera de la pantalla: así se ve casi toda la caída. */
const ABOVE_SCREEN = 10;

/** Dónde se lo ve cuando ya está cayendo del cielo, cada vez más rápido. Si no, `null`. */
export function dropLook(
  player: Pick<PlayerState, 'comeback'>,
  content: Pick<GameContent, 'players'>,
  /** A qué altura va a pisar, y dónde empieza la pantalla. */
  { support, screenTop }: { support: number; screenTop: number },
): (Vector & { height: number }) | null {
  const progress = dropProgress(player, content);
  if (progress === null || !player.comeback) return null;
  const { mark } = player.comeback;
  const fall = Math.max(0, mark.y - support - screenTop + ABOVE_SCREEN);
  return { ...mark, height: support + fall * (1 - progress ** 2) };
}
