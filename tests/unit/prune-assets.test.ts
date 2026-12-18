import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { unusedAssets } from '../../src/lib/prune-assets';

const SCRATCH = '/tmp/claude-0/s/672120102862/scratchpad';
let dir: string;
beforeEach(() => {
  mkdirSync(SCRATCH, { recursive: true });
  dir = mkdtempSync(join(SCRATCH, 'prune-'));
  mkdirSync(join(dir, '_astro'));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

test('a name with a space or Thai letters counts as used when a page writes it URL-encoded', () => {
  const names = ['Screenshot 2026-12-18.Ab1.png', 'ภาพนิ่ง.Cd2.jpg', 'Screenshot two.Ef3.webp', 'ภาพที่สอง.Gh4.avif', 'unused.Zz9.jpg'];
  for (const n of names) writeFileSync(join(dir, '_astro', n), 'x');
  writeFileSync(
    join(dir, 'index.html'),
    [
      `<img src="/_astro/${encodeURI(names[0])}">`,
      `<img src="/_astro/${encodeURI(names[1])}">`,
      `<img srcset="/base/_astro/${encodeURIComponent(names[2])} 1x">`,
      `<link href="../_astro/${encodeURIComponent(names[3])}">`,
    ].join('\n'),
  );
  expect(unusedAssets(dir)).toEqual([join(dir, '_astro', 'unused.Zz9.jpg')]);
});
