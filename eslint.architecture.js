// Reglas del PLAN que se controlan solas. Son solo de sintaxis, sin información de tipos,
// para que tests/architecture/lint-rules.test.ts pueda comprobar que de verdad saltan.

const NONDETERMINISTIC =
  'El núcleo es determinista: usá el azar con semilla y el número de paso de la simulación.';
const NO_SHAPES = 'Todo lo que se ve sale de un PNG. Solo src/game/debug/ puede dibujar formas.';
const NO_TEXT = 'Ningún texto en el código: usá una clave de texto.';

const SHAPE_FACTORIES =
  '/^(graphics|rectangle|circle|ellipse|triangle|polygon|star|line|arc|curve|grid|isobox|isotriangle)$/';

const hardcodedText = [
  {
    selector: 'CallExpression[callee.property.name="setText"] > Literal[value=/\\p{L}/u]',
    message: NO_TEXT,
  },
  {
    selector:
      'CallExpression[callee.property.name="bitmapText"] > Literal[value=/\\p{L}/u]:nth-child(4)',
    message: NO_TEXT,
  },
];

const drawnShapes = [
  {
    selector: `CallExpression[callee.object.property.name=/^(add|make)$/][callee.property.name=${SHAPE_FACTORIES}]`,
    message: NO_SHAPES,
  },
  {
    selector: 'CallExpression[callee.property.name=/^(generateTexture|getContext)$/]',
    message: NO_SHAPES,
  },
  { selector: 'NewExpression[callee.property.name="Graphics"]', message: NO_SHAPES },
  {
    selector:
      'CallExpression[callee.object.property.name=/^(add|make)$/][callee.property.name="text"]',
    message: 'Las letras también salen de un PNG: usá bitmapText.',
  },
];

export default [
  {
    name: 'factory-rejects/file-size',
    files: ['**/*.{ts,js,mjs}'],
    rules: {
      'max-lines': ['error', { max: 1000 }],
      'max-lines-per-function': ['error', { max: 80, skipBlankLines: true, skipComments: true }],
      complexity: ['error', 12],
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
    },
  },
  {
    name: 'factory-rejects/tests',
    files: ['**/*.test.ts'],
    rules: { 'max-lines-per-function': 'off' },
  },
  {
    name: 'factory-rejects/core',
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['phaser', 'phaser/*'], message: 'El núcleo no conoce Phaser.' },
            {
              group: ['**/game/**', '**/ui/**', '**/input/**'],
              message: 'El núcleo no depende de la presentación: emití un evento.',
            },
            { group: ['node:*'], message: 'El núcleo corre igual en el navegador y en Node.' },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        ...['Date', 'performance', 'crypto', 'setTimeout', 'setInterval'].map((name) => ({
          name,
          message: NONDETERMINISTIC,
        })),
        ...['window', 'document', 'requestAnimationFrame'].map((name) => ({
          name,
          message: 'El núcleo no sabe que existe una pantalla.',
        })),
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: NONDETERMINISTIC },
      ],
    },
  },
  {
    name: 'factory-rejects/presentation',
    files: ['src/game/**/*.ts', 'src/ui/**/*.ts'],
    rules: { 'no-restricted-syntax': ['error', ...drawnShapes, ...hardcodedText] },
  },
  {
    name: 'factory-rejects/debug-panel',
    files: ['src/game/debug/**/*.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
];
