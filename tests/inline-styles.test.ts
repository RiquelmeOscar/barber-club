import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

// COMPONENT_LIBRARY.md, rule 3: no inline styles except values that come from the data, which are
// the owner's color (--shop) and the width of the progress bar.
const src = fileURLToPath(new URL('../apps/web/src', import.meta.url));
const files = (readdirSync(src, { recursive: true }) as string[]).filter((f) => f.endsWith('.tsx'));
const DYNAMIC = [/'--shop'/, /width: `\$\{goal\.percent\}%`/];

it('keeps inline styles only for values that come from the data', () => {
  const fixed = files.flatMap((file) =>
    readFileSync(join(src, file), 'utf8')
      .split('\n')
      .map((line, i) => ({ where: `${file}:${i + 1}`, line }))
      .filter(({ line }) => line.includes('style=') && !DYNAMIC.some((allowed) => allowed.test(line)))
      .map(({ where }) => where),
  );
  expect(fixed).toEqual([]);
});
