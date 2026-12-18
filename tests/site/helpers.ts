import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { load } from 'js-yaml';

export const ALWAYS = ['/en/', '/en/creator/', '/en/about/', '/en/contact/', '/en/links/'];

const WORK_DIR = path.resolve('content/work/en');

function slugs(onlyPublished: boolean): string[] {
  if (!fs.existsSync(WORK_DIR)) return [];
  return fs
    .readdirSync(WORK_DIR)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .filter((f) => {
      if (!onlyPublished) return true;
      const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(fs.readFileSync(path.join(WORK_DIR, f), 'utf8'));
      return (load(match?.[1] ?? '') as { status?: string } | null)?.status === 'published';
    })
    .map((f) => f.replace(/\.md$/, ''));
}

export const publishedSlugs = (): string[] => slugs(true);
export const allSlugs = (): string[] => slugs(false);

/** Every .html file under `dir`. */
export function htmlFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.html'))
    .map((e) => path.join(e.parentPath, e.name));
}

export async function expectNoAxeViolations(page: Page): Promise<void> {
  // Scan what a reader sees: let the entrance fade and the page crossfade finish first.
  // A cancelled animation rejects its promise; that also counts as finished.
  await page.waitForFunction(() =>
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))).then(() => true),
  );
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations, violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`).join('\n')).toEqual([]);
}

/** Sum of response body bytes for one navigation, in KB. */
export async function transferKB(page: Page, url: string): Promise<number> {
  const pending: Promise<number>[] = [];
  page.on('response', (response) => {
    pending.push(response.body().then((b) => b.length, () => 0));
  });
  await page.goto(url, { waitUntil: 'networkidle' });
  const sizes = await Promise.all(pending);
  return sizes.reduce((a, b) => a + b, 0) / 1024;
}
