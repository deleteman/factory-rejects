import { describe, expect, it } from 'vitest';
import chain from '../../../content/cadena.json';
import pieces from '../../../content/piezas.json';
import { contentFiles } from '../content/schemas';
import { executionsFrom, planChain } from './chain';

const content = { pieces: contentFiles.pieces.schema.parse(pieces), chain };

const unchanged = {
  copies: 1,
  bounces: 0,
  damageFactor: 1,
  sizeFactor: 1,
  knockback: 0,
  homingRange: 0,
  homingTurn: 0,
};

/**
 * Lo que sale de un disparo, en pocas palabras: `2 nail +3` son dos clavos con 3 rebotes. Con
 * `(hit)`, lo que viene después en la lista sale recién cuando ese pega. `x1.5` es su daño, con Giant.
 */
function plan(slots: readonly (string | null)[], weapon: readonly string[]): string[] {
  return planChain({ slots, weapon }, content).map(
    ({ piece, copies, bounces, damageFactor, triggers }) =>
      `${copies} ${piece} +${bounces}${damageFactor === 1 ? '' : ` x${damageFactor}`}` +
      triggers.map((on) => ` (${on})`).join(''),
  );
}

describe('la cadena', () => {
  it('con Double y Bounce en los slots fijos, un Nail sale dos veces y rebota', () => {
    expect(plan(['double', 'bounce', null], ['nail'])).toEqual(['2 nail +3']);
  });

  it('ejecuta primero los slots fijos y después las piezas del arma', () => {
    expect(plan(['nail', 'bounce', null], ['nail'])).toEqual(['1 nail +0', '1 nail +3']);
  });

  it.each([
    ['entre dos piezas', [null, 'double', null, 'bounce']],
    ['al principio y al final', ['double', 'bounce', null]],
  ])('un slot vacío no cambia nada: %s', (_name, slots) => {
    expect(plan(slots, ['nail'])).toEqual(['2 nail +3']);
  });

  it('el ejemplo del GDD: dos clavos que rebotan y explotan al pegar', () => {
    expect(plan(['double', 'bounce', null], ['nail', 'onHit', 'blast'])).toEqual([
      '2 nail +3 (hit)',
      '1 blast +0',
    ]);
  });

  it('Blast cuenta como proyectil: con él no sale el clavo débil', () => {
    expect(plan([], ['blast'])).toEqual(['1 blast +0']);
    expect(plan([], ['blast', 'onKill'])).toEqual(['1 blast +0 (kill)', '1 blast +0']);
  });

  it('cada pieza conserva sus números', () => {
    expect(planChain({ slots: [], weapon: ['nail'] }, content)).toEqual([
      {
        type: 'projectile',
        piece: 'nail',
        speed: 600,
        damage: 10,
        radius: 3,
        ...unchanged,
        triggers: [],
      },
    ]);
  });
});

describe('modificadores y multiplicadores', () => {
  it('se aplican al próximo proyectil, y no a los que vienen después', () => {
    expect(plan([], ['double', 'nail', 'nail'])).toEqual(['2 nail +0', '1 nail +0']);
  });

  it('si no queda ningún proyectil después, se aplican al anterior', () => {
    expect(plan([], ['nail', 'double', 'bounce'])).toEqual(['2 nail +3']);
  });

  it('al anterior se le suman a los que ya tenía', () => {
    expect(plan(['double', 'bounce', null], ['nail', 'double', 'bounce'])).toEqual(['4 nail +6']);
  });

  it('dos Double seguidos sacan cuatro, y dos Bounce suman sus rebotes', () => {
    expect(plan(['double', 'double', null], ['nail'])).toEqual(['4 nail +0']);
    expect(plan(['bounce', 'bounce', null], ['nail'])).toEqual(['1 nail +6']);
  });
});

describe('Bounce y Magnet con Blast, que no vuela', () => {
  const homing = (weapon: readonly string[]) =>
    planChain({ slots: [], weapon }, content).map(({ piece, homingRange }) => [piece, homingRange]);

  it('lo saltean: van al próximo que vuele o, si no hay, al anterior', () => {
    expect(plan(['lava', null, null], ['bounce', 'blast'])).toEqual(['1 lava +3', '1 blast +0']);
    expect(plan([], ['lava', 'blast', 'bounce'])).toEqual(['1 lava +3', '1 blast +0']);
    expect(plan([], ['bounce', 'blast', 'nail'])).toEqual(['1 blast +0', '1 nail +3']);
    expect(plan([], ['lava', 'bounce', 'blast', 'nail'])).toEqual([
      '1 lava +0',
      '1 blast +0',
      '1 nail +3',
    ]);
    expect(homing(['lava', 'magnet', 'blast'])).toEqual([
      ['lava', 160],
      ['blast', 0],
    ]);
  });

  it('Giant y Double no lo saltean', () => {
    expect(plan([], ['lava', 'giant', 'bounce', 'double', 'blast'])).toEqual([
      '1 lava +3',
      '2 blast +0 x1.5',
    ]);
  });

  it('si de su lado del disparador vuela algo, no lo cruzan', () => {
    expect(plan([], ['lava', 'onHit', 'bounce', 'nail'])).toEqual(['1 lava +0 (hit)', '1 nail +3']);
    expect(plan([], ['lava', 'bounce', 'blast', 'onHit', 'nail'])).toEqual([
      '1 lava +3',
      '1 blast +0 (hit)',
      '1 nail +0',
    ]);
  });

  it.each([[['lava', 'onHit', 'bounce', 'blast']], [['lava', 'onHit', 'blast', 'bounce']]])(
    'si no, lo cruzan hacia el anterior que vuela: %s',
    (weapon) => {
      expect(plan([], weapon)).toEqual(['1 lava +3 (hit)', '1 blast +0']);
    },
  );

  it('el anterior va primero, aunque después del disparador también vuele algo', () => {
    expect(plan([], ['lava', 'onHit', 'blast', 'bounce', 'onKill', 'nail'])).toEqual([
      '1 lava +3 (hit)',
      '1 blast +0 (kill)',
      '1 nail +0',
    ]);
  });

  it('sin ninguno antes que vuele, lo cruzan hacia el siguiente', () => {
    expect(plan([], ['blast', 'bounce', 'onHit', 'nail'])).toEqual([
      '1 blast +0 (hit)',
      '1 nail +3',
    ]);
  });

  it('con dos disparadores en el tiro, rebota el tiro', () => {
    expect(plan(['onHit', null, null], ['lava', 'bounce', 'onKill', 'blast'])).toEqual([
      '1 lava +3 (hit) (kill)',
      '1 blast +0',
    ]);
  });

  it('si lo que se repite es un Blast, van al anterior que vuela', () => {
    expect(plan([], ['lava', 'blast', 'onHit', 'bounce'])).toEqual([
      '1 lava +3',
      '1 blast +0 (hit)',
      '1 blast +0',
    ]);
  });

  it('sin un proyectil antes del disparador, sí lo cruzan', () => {
    expect(plan(['bounce', 'onHit', null], ['blast', 'nail'])).toEqual([
      '1 blast +0 (hit)',
      '1 nail +3',
    ]);
  });

  it('con un disparador del slot fijo, el tiro anterior rebota', () => {
    expect(plan(['onHit', null, null], ['lava', 'bounce', 'blast'])).toEqual([
      '1 lava +3 (hit)',
      '1 blast +0',
    ]);
  });

  it('si solo sale Blast, no hacen nada', () => {
    expect(plan([], ['bounce', 'blast'])).toEqual(['1 blast +0']);
    expect(plan([], ['blast', 'onHit', 'bounce'])).toEqual(['1 blast +0 (hit)', '1 blast +0']);
  });
});

describe('disparadores', () => {
  it('se enganchan al proyectil anterior, y lo que sigue sale cuando ese pega', () => {
    expect(plan([], ['nail', 'onHit', 'nail'])).toEqual(['1 nail +0 (hit)', '1 nail +0']);
    expect(plan([], ['nail', 'onKill', 'nail'])).toEqual(['1 nail +0 (kill)', '1 nail +0']);
  });

  it('sin ninguno antes, se enganchan al siguiente: así funcionan desde un slot fijo', () => {
    expect(plan(['onHit', null, null], ['nail', 'bounce', 'nail'])).toEqual([
      '1 nail +0 (hit)',
      '1 nail +3',
    ]);
  });

  it('si después no queda nada, repiten una vez el proyectil, sin modificadores', () => {
    // El ejemplo del GDD con la Pistol, con Nail en vez de Saw.
    expect(plan(['double', 'bounce', 'onHit'], ['nail'])).toEqual(['2 nail +3 (hit)', '1 nail +0']);
    expect(plan([], ['nail', 'onKill'])).toEqual(['1 nail +0 (kill)', '1 nail +0']);
  });

  it('sin otro proyectil, los modificadores de después del disparador son para el que se repite', () => {
    expect(plan([], ['nail', 'onHit', 'double'])).toEqual(['1 nail +0 (hit)', '2 nail +0']);
    expect(plan(['nail', null, null], ['onHit', 'double', 'bounce'])).toEqual([
      '1 nail +0 (hit)',
      '2 nail +3',
    ]);
    expect(plan(['onHit', null, null], ['nail', 'double'])).toEqual([
      '1 nail +0 (hit)',
      '2 nail +0',
    ]);
  });

  it('los de antes del disparador siguen siendo para el proyectil anterior', () => {
    expect(plan([], ['nail', 'double', 'onHit', 'bounce'])).toEqual([
      '2 nail +0 (hit)',
      '1 nail +3',
    ]);
  });

  it('no cruzan el disparador, aunque después haya otro proyectil', () => {
    expect(plan(['nail', 'bounce', null], ['onHit', 'blast'])).toEqual([
      '1 nail +3 (hit)',
      '1 blast +0',
    ]);
    expect(plan([], ['nail', 'double', 'onKill', 'bounce', 'nail'])).toEqual([
      '2 nail +0 (kill)',
      '1 nail +3',
    ]);
  });

  it('sin un proyectil antes, lo cruzan: son para el que engancha el disparador', () => {
    expect(plan(['double', 'bounce', 'onHit'], ['nail', 'blast'])).toEqual([
      '2 nail +3 (hit)',
      '1 blast +0',
    ]);
  });

  it('entre dos disparadores, también son para lo que sale', () => {
    expect(plan([], ['nail', 'onHit', 'double', 'onKill'])).toEqual([
      '1 nail +0 (hit) (kill)',
      '2 nail +0',
    ]);
  });

  it('con el proyectil al final, los modificadores van a ese y no a lo que sale', () => {
    expect(plan(['onHit', null, null], ['double', 'bounce', 'nail'])).toEqual([
      '2 nail +3 (hit)',
      '1 nail +0',
    ]);
  });

  it('los modificadores de después del disparador son para lo que sale al pegar', () => {
    expect(plan([], ['nail', 'onHit', 'double', 'bounce', 'nail'])).toEqual([
      '1 nail +0 (hit)',
      '2 nail +3',
    ]);
  });

  it('dos seguidos se enganchan al mismo proyectil y comparten lo que sigue', () => {
    const shared = ['1 nail +0 (hit) (kill)', '1 nail +0'];
    expect(plan([], ['nail', 'onHit', 'onKill', 'nail'])).toEqual(shared);
    expect(plan(['onHit', null, null], ['nail', 'onKill', 'nail'])).toEqual(shared);
  });

  it('uno puede ir adentro de otro', () => {
    expect(plan([], ['nail', 'onHit', 'nail', 'onKill', 'nail'])).toEqual([
      '1 nail +0 (hit)',
      '1 nail +0 (kill)',
      '1 nail +0',
    ]);
  });

  it('sin ningún proyectil, se enganchan al clavo débil', () => {
    expect(plan(['onHit', null, null], [])).toEqual(['1 weakNail +0 (hit)', '1 weakNail +0']);
  });

  it('el clavo débil cuenta como si estuviera al principio', () => {
    expect(plan([], ['onHit', 'double', 'bounce'])).toEqual([
      '1 weakNail +0 (hit)',
      '2 weakNail +3',
    ]);
    expect(plan([], ['double', 'onHit', 'bounce'])).toEqual([
      '2 weakNail +0 (hit)',
      '1 weakNail +3',
    ]);
  });
});

describe('Giant', () => {
  it('va al próximo proyectil o, si no hay, al anterior', () => {
    expect(plan(['giant', null, null], ['nail', 'saw'])).toEqual(['1 nail +0 x1.5', '1 saw +0']);
    expect(plan([], ['saw', 'giant'])).toEqual(['1 saw +0 x1.5']);
    expect(plan([], ['giant'])).toEqual(['1 weakNail +0 x1.5']);
    expect(plan([], ['giant', 'blast'])).toEqual(['1 blast +0 x1.5']);
  });

  it('antes de un disparador es del tiro, y después es de lo que sale', () => {
    expect(plan(['giant', 'onHit', null], ['saw'])).toEqual(['1 saw +0 x1.5 (hit)', '1 saw +0']);
    expect(plan([], ['saw', 'giant', 'onHit'])).toEqual(['1 saw +0 x1.5 (hit)', '1 saw +0']);
    expect(plan([], ['saw', 'onHit', 'giant'])).toEqual(['1 saw +0 (hit)', '1 saw +0 x1.5']);
    expect(plan(['saw', 'giant', null], ['onKill', 'blast'])).toEqual([
      '1 saw +0 x1.5 (kill)',
      '1 blast +0',
    ]);
  });

  it('dos se multiplican, y sus empujones se suman', () => {
    const [saw] = planChain({ slots: ['giant', 'giant', null], weapon: ['saw'] }, content);
    expect(saw).toMatchObject({ damageFactor: 2.25, sizeFactor: 3.0625, knockback: 24 });
    // Los números de la pieza no se tocan: por eso lo que se repite sale normal.
    expect(saw).toMatchObject({ damage: 10, radius: 8 });
  });
});

describe('Magnet', () => {
  const homing = (weapon: readonly string[]) =>
    planChain({ slots: [], weapon }, content).map(
      ({ piece, homingRange, homingTurn }) => `${piece} ${homingRange} ${homingTurn}`,
    );

  it('va al próximo proyectil o, si no hay, al anterior', () => {
    expect(homing(['magnet', 'nail', 'saw'])).toEqual(['nail 160 270', 'saw 0 0']);
    expect(homing(['nail', 'magnet'])).toEqual(['nail 160 270']);
    expect(homing(['magnet'])).toEqual(['weakNail 160 270']);
  });

  it('antes de un disparador es del tiro, y después es de lo que sale', () => {
    expect(homing(['nail', 'magnet', 'onHit'])).toEqual(['nail 160 270', 'nail 0 0']);
    expect(homing(['nail', 'onHit', 'magnet'])).toEqual(['nail 0 0', 'nail 160 270']);
    expect(homing(['magnet', 'onHit', 'nail'])).toEqual(['nail 160 270', 'nail 0 0']);
  });

  it('dos doblan el doble, pero no buscan más lejos', () => {
    expect(homing(['magnet', 'magnet', 'nail'])).toEqual(['nail 160 540']);
  });
});

describe('lo que sale junto', () => {
  const executions = (weapon: readonly string[], first = 0, limit = 64) =>
    executionsFrom(planChain({ slots: [], weapon }, content), first, limit);

  it('es todo hasta el primer proyectil con un disparador, incluido', () => {
    const weapon = ['nail', 'double', 'nail', 'onHit', 'nail', 'nail'];
    expect(executions(weapon)).toEqual([0, 1, 1]);
    expect(executions(weapon, 2)).toEqual([2, 3]);
  });

  it('nunca pasa del límite, por más Double que haya', () => {
    const doubles = Array.from({ length: 40 }, () => 'double');
    expect(executions([...doubles, 'nail'])).toHaveLength(64);
    expect(executions(['nail', 'nail', 'nail'], 0, 2)).toEqual([0, 1]);
    expect(executions(['nail'], 0, 0)).toEqual([]);
  });
});

describe('una cadena sin ningún proyectil', () => {
  it.each([
    ['vacía', [null, null, null]],
    ['sin slots', []],
  ])('%s, dispara un clavo débil', (_name, slots) => {
    expect(planChain({ slots, weapon: [] }, content)).toEqual([
      {
        type: 'projectile',
        piece: 'weakNail',
        speed: 600,
        damage: 5,
        radius: 3,
        ...unchanged,
        triggers: [],
      },
    ]);
  });

  it('el clavo débil recibe los modificadores', () => {
    expect(plan(['double', null, null], ['bounce'])).toEqual(['2 weakNail +3']);
  });
});

it('es una función pura: no cambia lo que recibe, y repite el resultado', () => {
  const build = { slots: ['double', null, 'bounce'], weapon: ['nail', 'double'] };
  const before = JSON.stringify({ build, content });
  expect(planChain(build, content)).toEqual(planChain(build, content));
  expect(JSON.stringify({ build, content })).toBe(before);
});

it('una pieza que no existe es un error que la nombra', () => {
  expect(() => plan(['doble'], ['nail'])).toThrow('doble');
});
