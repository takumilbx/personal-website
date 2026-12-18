import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { load } from 'js-yaml';

export const ALWAYS = ['/en/', '/en/creator/', '/en/about/', '/en/contact/', '/en/links/'];

const WORK_DIR = path.resolve('content/work/en');

/** A YAML file under content/, read the way the site reads it. */
export function contentYaml<T = any>(file: string): T {
  return load(fs.readFileSync(path.resolve('content', file), 'utf8')) as T;
}

/** A case study's frontmatter, read straight from its file. */
export function frontmatter(slug: string): Record<string, any> {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(fs.readFileSync(path.join(WORK_DIR, `${slug}.md`), 'utf8'));
  return (load(match?.[1] ?? '') as Record<string, any> | null) ?? {};
}

function slugs(statuses: string[] | null): string[] {
  if (!fs.existsSync(WORK_DIR)) return [];
  return fs
    .readdirSync(WORK_DIR)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => f.replace(/\.md$/, ''))
    .filter((slug) => !statuses || statuses.includes(frontmatter(slug).status));
}

export const publishedSlugs = (): string[] => slugs(['published']);
/** The case studies the drafts build shows: drafts and published ones, not placeholders. */
export const draftsBuildSlugs = (): string[] => slugs(['draft', 'published']);
export const allSlugs = (): string[] => slugs(null);

/** How many photographs a case study has under src/assets/images/work/<slug>/ (slots 1 to 3, any image type). */
export function photoCount(slug: string): number {
  const dir = path.resolve('src/assets/images/work', slug);
  if (!fs.existsSync(dir)) return 0;
  const names = fs.readdirSync(dir).map((f) => f.toLowerCase());
  return [1, 2, 3].filter((n) => names.some((f) => new RegExp(`^${n}\\.(jpe?g|png|webp|avif)$`).test(f))).length;
}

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

/**
 * Fails when the page scrolls sideways or anything reaches past the right edge. Waits for the web
 * fonts first: the fallback font is wider, so measuring before the swap gives random failures.
 */
export async function expectNoSidewaysScroll(page: Page, label: string): Promise<void> {
  const { scroll, client, widest } = await page.evaluate(async () => {
    await document.fonts.ready;
    return {
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
      // The body clips sideways overflow, so also check that nothing reaches past the right edge.
      widest: Math.max(...[...document.querySelectorAll('body *')].map((el) => el.getBoundingClientRect().right)),
    };
  });
  expect(scroll, `${label} scrollWidth at ${client}`).toBeLessThanOrEqual(client);
  expect(widest, `${label} widest element at ${client}`).toBeLessThanOrEqual(client);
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
