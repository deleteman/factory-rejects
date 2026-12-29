import type { EnemyContent, GameContent } from '../../content/schemas';
import type { EnemyState } from '../simulation-state';

/** Los números y los comportamientos de su tipo. */
export function contentOf(
  { kind }: Pick<EnemyState, 'kind'>,
  { enemies }: Pick<GameContent, 'enemies'>,
): EnemyContent {
  const content = enemies.kinds[kind];
  if (!content) throw new Error(`No existe el enemigo ${kind}`);
  return content;
}
