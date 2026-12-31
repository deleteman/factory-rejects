import {
  CHASSIS_NAMES,
  WEAPON_SLOTS,
  type ChassisName,
  type GameContent,
  type LoadoutContent,
} from '../../core/content/schemas';
import type { PlayerId } from '../../core/simulation/commands';
import type { PlayerState } from '../../core/simulation/simulation-state';
import { element } from './element';

const EMPTY = '—';

type OnChange = (id: PlayerId, loadout: LoadoutContent) => void;

interface PlayerFields {
  row: HTMLElement;
  slots: HTMLSelectElement[];
  weapons: Record<ChassisName, HTMLSelectElement[]>;
}

/** Las piezas de cada jugador, para armar cualquier combinación. Aparecen cuando se suma. */
export class BuildFields {
  readonly root = element('div');
  readonly #onChange: OnChange;
  readonly #fields = new Map<PlayerId, PlayerFields>();
  /** Las que lleva cada uno: una sin piezas dispara el clavo débil, y no es lo mismo que no tenerla. */
  readonly #owned = new Map<PlayerId, PlayerState['weapons']>();

  constructor(onChange: OnChange) {
    this.#onChange = onChange;
  }

  update(players: readonly PlayerState[], { pieces }: GameContent): void {
    for (const [id, { row }] of this.#fields) {
      row.style.display = players.some((player) => player.id === id) ? '' : 'none';
    }
    for (const player of players) {
      const fields = this.#fields.get(player.id) ?? this.#add(player.id, Object.keys(pieces));
      this.#owned.set(player.id, player.weapons);
      show(fields.slots, player.slots);
      for (const chassis of CHASSIS_NAMES) {
        show(fields.weapons[chassis], player.weapons[chassis]?.pieces ?? []);
      }
    }
  }

  #add(id: PlayerId, pieces: readonly string[]): PlayerFields {
    const change = () => {
      const inWeapon = (chassis: ChassisName) => {
        const chosen = fields.weapons[chassis].map(pieceIn).filter((piece) => piece !== null);
        return chosen.length > 0 || this.#owned.get(id)?.[chassis] ? chosen : null;
      };
      this.#onChange(id, {
        slots: fields.slots.map(pieceIn),
        weapons: { pistol: inWeapon('pistol'), smg: inWeapon('smg'), cannon: inWeapon('cannon') },
      });
    };
    const row = () => Array.from({ length: WEAPON_SLOTS }, () => pieceField(pieces, change));
    const fields: PlayerFields = {
      row: element('div', { className: 'build' }),
      slots: row(),
      weapons: { pistol: row(), smg: row(), cannon: row() },
    };
    this.#fields.set(id, fields);
    const weapons = CHASSIS_NAMES.flatMap((chassis) => [chassis, ...fields.weapons[chassis]]);
    fields.row.append(`J${id + 1}`, ...fields.slots, ...weapons);
    this.root.append(fields.row);
    return fields;
  }
}

/** La partida también las cambia: al volver a empezar, cada uno tiene las del principio. */
function show(fields: readonly HTMLSelectElement[], pieces: readonly (string | null)[]): void {
  fields.forEach((field, index) => {
    const piece = pieces[index] ?? '';
    // Con la lista abierta, cambiarla la cerraría.
    if (field.value !== piece && field !== document.activeElement) field.value = piece;
  });
}

function pieceIn({ value }: HTMLSelectElement): string | null {
  return value === '' ? null : value;
}

function pieceField(pieces: readonly string[], onChange: () => void): HTMLSelectElement {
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
  return select;
}
