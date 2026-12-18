import { expect, test } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { ALWAYS, allSlugs, htmlFiles, publishedSlugs } from './helpers';

// Astro closes every island with this marker. It goes away when React is removed in Task 8.
const withoutIslandMarkers = (html: string) => html.replaceAll('<!--astro:end-->', '');

test('only published case studies are built', () => {
  for (const slug of allSlugs())
    expect(existsSync(`dist/en/work/${slug}/index.html`), slug).toBe(publishedSlugs().includes(slug));
  expect(existsSync('dist/en/work/index.html')).toBe(publishedSlugs().length > 0);
});

test('no owner note and no comment in any public page', () => {
  for (const dir of ['dist', 'dist-base']) {
    for (const f of htmlFiles(dir)) {
      const html = readFileSync(f, 'utf8');
      expect(html, f).not.toContain('TODO');
      expect(withoutIslandMarkers(html), f).not.toContain('<!--');
      expect(html.toLowerCase(), f).not.toContain('awaiting the owner');
    }
  }
});

test('the drafts build cleans all eleven case studies', () => {
  for (const slug of allSlugs()) {
    const html = readFileSync(`dist-drafts/en/work/${slug}/index.html`, 'utf8');
    expect(html, slug).not.toContain('TODO');
    expect(withoutIslandMarkers(html), slug).not.toContain('<!--');
    expect(html, slug).not.toMatch(/<h2[^>]*>[^<]*<\/h2>\s*(<h2|<\/div>)/); // no heading left empty
    expect(html, slug).not.toMatch(/<code>[a-z0-9-]+<\/code>:/); // no raw slug in Related
  }
});

test('no link to Work when nothing is published', async ({ page }) => {
  test.skip(publishedSlugs().length > 0);
  for (const route of ALWAYS) {
    await page.goto(route);
    expect(await page.locator('a[href*="/en/work"]').count(), route).toBe(0);
  }
});

test('every internal link resolves', async ({ page, request }) => {
  const seen = new Set<string>();
  const queue = ['/en/', ...ALWAYS];
  while (queue.length) {
    const url = queue.shift()!;
    if (seen.has(url)) continue;
    seen.add(url);
    const response = await request.get(url);
    expect(response.status(), url).toBe(200);
    if (!(response.headers()['content-type'] ?? '').includes('text/html')) continue;
    await page.goto(url);
    const hrefs = await page.locator('a[href]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
    for (const href of hrefs) {
      const u = new URL(href);
      if (u.origin !== new URL(page.url()).origin) continue;
      queue.push(u.pathname);
    }
  }
  expect(seen.size).toBeGreaterThanOrEqual(5);
});
