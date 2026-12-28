import type { Build } from '../../core/chain/chain';
import { WEAPON_SLOTS, type GameContent } from '../../core/content/schemas';
import type { PlayerId } from '../../core/simulation/commands';
import type { PlayerState } from '../../core/simulation/simulation-state';
import { element } from './element';

const EMPTY = '—';

type OnChange = (id: PlayerId, build: Build) => void;

/** Las piezas de cada jugador, para armar cualquier combinación. Aparecen cuando se suma. */
export class BuildFields {
  readonly root = element('div');
  readonly #onChange: OnChange;
  readonly #shown = new Set<PlayerId>();

  constructor(onChange: OnChange) {
    this.#onChange = onChange;
  }

  update(players: readonly PlayerState[], { pieces }: GameContent): void {
    for (const { id, build } of players) {
      if (this.#shown.has(id)) continue;
      this.#shown.add(id);
      this.root.append(this.#fieldsOf(id, build, Object.keys(pieces)));
    }
  }

  #fieldsOf(id: PlayerId, { slots, weapon }: Build, pieces: readonly string[]): HTMLElement {
    const change = () => {
      this.#onChange(id, {
        slots: fixed.map(pieceIn),
        weapon: inWeapon.map(pieceIn).filter((piece) => piece !== null),
      });
    };
    const field = (piece: string | null) => pieceField(piece, pieces, change);
    const fixed = slots.map(field);
    const inWeapon = Array.from({ length: WEAPON_SLOTS }, (_slot, index) =>
      field(weapon[index] ?? null),
    );
    const name = `J${id + 1}`;
    return element('div', { className: 'build' }, name, ...fixed, 'arma', ...inWeapon);
  }
}

function pieceIn({ value }: HTMLSelectElement): string | null {
  return value === '' ? null : value;
}

function pieceField(
  piece: string | null,
  pieces: readonly string[],
  onChange: () => void,
): HTMLSelectElement {
  const options = pieces.map((name) => element('option', { value: name, textContent: name }));
  const select = element(
    'select',
    {
      onchange: () => {
        // Con el foco puesto, correr con WASD cambiaría la pieza.
        select.blur();
        onChange();
      },
    },
    element('option', { value: '', textContent: EMPTY }),
    ...options,
  );
  select.value = piece ?? '';
  return select;
}
