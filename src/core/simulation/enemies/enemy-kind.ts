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

export type ContentFor = (enemy: Pick<EnemyState, 'kind'>) => GameContent;

/** Para el que rompe las coberturas, es como si no estuvieran: ni las rodea ni se sube. */
export function contentByEnemy(content: GameContent): ContentFor {
  const open = { ...content, room: { ...content.room, covers: [] } };
  return (enemy) => (contentOf(enemy, content).smashesCovers ? open : content);
}
