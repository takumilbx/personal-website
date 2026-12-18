import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';

const TEXT = /\.(html|css|xml|json|js|mjs|svg|txt|webmanifest)$/;

/** Every file under `dir`, as absolute paths. */
function files(dir: string): string[] {
  return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => path.join(e.parentPath, e.name));
}

/**
 * The files in `<outDir>/_astro` whose name appears in no emitted text file. Matching is by file
 * name, so absolute, relative and base-path addresses all count as a use. Repeats until nothing
 * changes, so a file used only by a file that is itself unused goes too.
 */
export function unusedAssets(outDir: string): string[] {
  const assets = path.join(outDir, '_astro');
  if (!fs.existsSync(assets)) return [];
  const all = files(outDir);
  const unused = new Set<string>();
  for (let changed = true; changed; ) {
    changed = false;
    const text = all.filter((f) => TEXT.test(f) && !unused.has(f)).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    for (const f of all) {
      if (unused.has(f) || path.dirname(f) !== assets) continue;
      if (!text.includes(path.basename(f))) {
        unused.add(f);
        changed = true;
      }
    }
  }
  return [...unused].sort();
}

/**
 * Deletes built assets no page uses. Every photograph under src/assets/images is imported, so Vite
 * emits each one, including the photographs of case studies this build does not show.
 */
export default function pruneAssets(): AstroIntegration {
  return {
    name: 'prune-unused-assets',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const unused = unusedAssets(fileURLToPath(dir));
        for (const f of unused) fs.rmSync(f);
        if (unused.length) logger.info(`removed ${unused.length} unused file(s) from _astro`);
      },
    },
  };
}
