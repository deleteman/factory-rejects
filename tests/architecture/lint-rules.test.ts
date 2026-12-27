import { ESLint } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';
import architecture from '../../eslint.architecture.js';

const eslint = new ESLint({
  overrideConfigFile: true,
  overrideConfig: [
    { files: ['**/*.ts'], languageOptions: { parser: tseslint.parser } },
    ...architecture,
  ] as ESLint.Options['overrideConfig'] & object,
});

async function violatedRules(filePath: string, code: string): Promise<(string | null)[]> {
  const results = await eslint.lintText(code, { filePath });
  return results.flatMap((result) => result.messages.map((message) => message.ruleId));
}

describe('reglas de arquitectura', () => {
  it.each([
    ['importar Phaser', `import Phaser from 'phaser';`, 'no-restricted-imports'],
    ['importar src/game', `import { a } from '../game/a';`, 'no-restricted-imports'],
    ['importar src/ui', `import { a } from '../../ui/a';`, 'no-restricted-imports'],
    ['usar el azar del sistema', `Math.random();`, 'no-restricted-properties'],
    ['usar el reloj', `Date.now();`, 'no-restricted-globals'],
    ['usar temporizadores', `setTimeout(() => {}, 1);`, 'no-restricted-globals'],
  ])('el núcleo no puede %s', async (_name, code, rule) => {
    expect(await violatedRules('src/core/chain/example.ts', code)).toEqual([rule]);
  });

  it.each([
    ['dibujar con graphics', `this.add.graphics();`],
    ['dibujar un rectángulo', `scene.add.rectangle(0, 0, 8, 8);`],
    ['generar una textura', `g.generateTexture('x');`],
    ['usar letras que no salen de un PNG', `this.add.text(0, 0, label);`],
    ['escribir un texto con setText', `label.setText('Año');`],
    ['escribir un texto con bitmapText', `this.add.bitmapText(0, 0, 'font', 'Hola');`],
  ])('la presentación no puede %s', async (_name, code) => {
    expect(await violatedRules('src/game/hud/example.ts', code)).toEqual(['no-restricted-syntax']);
  });

  it.each([
    ['usar sprites', 'src/game/example.ts', `this.add.sprite(0, 0, 'rat');`],
    ['mostrar una clave', 'src/ui/example.ts', `this.add.bitmapText(0, 0, 'font', t(key));`],
    ['mostrar un número', 'src/ui/example.ts', `label.setText('12');`],
    ['dibujar en depuración', 'src/game/debug/example.ts', `this.add.graphics();`],
    ['importar dentro del núcleo', 'src/core/a/example.ts', `import { a } from '../b/a';`],
  ])('se permite %s', async (_name, filePath, code) => {
    expect(await violatedRules(filePath, code)).toEqual([]);
  });

  it('un archivo de más de 1000 líneas no pasa', async () => {
    const line = 'export {};\n';
    expect(await violatedRules('src/ui/example.ts', line.repeat(1000).trimEnd())).toEqual([]);
    expect(await violatedRules('src/ui/example.ts', line.repeat(1001).trimEnd())).toEqual([
      'max-lines',
    ]);
  });
});
