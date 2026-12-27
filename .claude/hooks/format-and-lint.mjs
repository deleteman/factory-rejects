// Después de cada edición de Claude: formatea el archivo y le devuelve los errores del linter.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const file = JSON.parse(readFileSync(0, 'utf8')).tool_input?.file_path;
const bin = (...parts) => join(root, 'node_modules', ...parts);

const isInsideProject = file && !relative(root, file).startsWith('..');
if (!isInsideProject || !existsSync(file) || !existsSync(bin('prettier'))) process.exit(0);

const run = (script, args) =>
  spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' });

const format = run(bin('prettier', 'bin', 'prettier.cjs'), ['--write', '--ignore-unknown', file]);
let errors = format.status === 0 ? '' : format.stderr;

if (/\.(ts|js|mjs)$/.test(file)) {
  const lint = run(bin('eslint', 'bin', 'eslint.js'), ['--max-warnings', '0', file]);
  if (lint.status !== 0) errors += lint.stdout + lint.stderr;
}

if (errors) {
  process.stderr.write(errors);
  process.exit(2);
}
