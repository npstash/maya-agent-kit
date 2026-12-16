import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { diagrams, problems } from '../src/check-diagrams.ts';

const root = join(import.meta.dirname, '..');
const GOOD = '```mermaid\nflowchart TD\n    A[One] --> B[Two]\n```\n';
const BAD = '```mermaid\nflowchart TD\n    A[One --> B\n```\n';

test('finds only the Mermaid blocks, with their lines', () => {
  const text = `# Title\n${GOOD}\n\`\`\`text\nflowchart\n\`\`\`\n\`\`\`\`text\n${GOOD}\`\`\`\`\n${GOOD}`;
  assert.deepEqual(diagrams(text).map((diagram) => diagram.line), [3, 17]);
});

test('accepts valid diagrams of the types of the templates', async () => {
  const text = `${GOOD}\`\`\`mermaid\nsequenceDiagram\n    A->>B: call\n\`\`\`\n\`\`\`mermaid\nstateDiagram-v2\n    [*] --> Off\n\`\`\`\n`;
  assert.deepEqual(await problems(text), []);
});

test('gives the line and the reason of a diagram that is not valid', async () => {
  const found = await problems(`${GOOD}${BAD}`);
  assert.equal(found.length, 1);
  assert.equal(found[0]?.line, 6);
  assert.match(found[0].message, /Parse error/);
});

test('a block with no end is not valid', async () => {
  assert.deepEqual(await problems('```mermaid\nflowchart TD\n'), [{ line: 2, message: 'the block has no end' }]);
});

test('the exit code is 1 for a file with a diagram that is not valid', () => {
  const folder = join(root, '.local_assets', 'tests');
  mkdirSync(folder, { recursive: true });
  const run = (name: string, text: string): number | null => {
    const file = join(folder, name);
    writeFileSync(file, text);
    return spawnSync(process.execPath, [join(root, 'src', 'check-diagrams.ts'), file]).status;
  };
  assert.equal(run('good.md', GOOD), 0);
  assert.equal(run('bad.md', BAD), 1);
});
