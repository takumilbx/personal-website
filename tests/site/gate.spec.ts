import { expect, test } from '@playwright/test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { ALWAYS, allSlugs, draftsBuildSlugs, htmlFiles, publishedSlugs } from './helpers';

/** Every HTML, CSS, XML and JSON file under `dir`, read as one string. */
function emittedText(dir: string): string {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && /\.(html|css|xml|json)$/.test(e.name))
    .map((e) => readFileSync(path.join(e.parentPath, e.name), 'utf8'))
    .join('\n');
}

test('every built asset is used by a page', () => {
  test.skip(test.info().project.name !== 'desktop');
  for (const dir of ['dist', 'dist-base']) {
    const text = emittedText(dir);
    const unused = readdirSync(`${dir}/_astro`).filter((f) => !text.includes(f));
    expect(unused, `${dir}/_astro holds files no page uses`).toEqual([]);
  }
});

/** Every `_astro/...` address in the HTML attributes and CSS `url(...)` of a build. */
function assetAddresses(dir: string): string[] {
  const found: string[] = [];
  for (const e of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!e.isFile() || !/\.(html|css)$/.test(e.name)) continue;
    const source = readFileSync(path.join(e.parentPath, e.name), 'utf8');
    const values: string[] = [];
    for (const m of source.matchAll(/\s(?:src|srcset|href|content)\s*=\s*"([^"]*)"/gi)) values.push(...m[1].split(','));
    for (const m of source.matchAll(/url\(\s*["']?([^"')]+)/g)) values.push(m[1]);
    for (const v of values) {
      const address = v.trim().split(/\s+/)[0];
      if (address.includes('/_astro/')) found.push(address);
    }
  }
  return found;
}

test('every built asset a page names exists', () => {
  test.skip(test.info().project.name !== 'desktop');
  for (const dir of ['dist', 'dist-base']) {
    const addresses = assetAddresses(dir);
    expect(addresses.length, `${dir}: addresses found`).toBeGreaterThan(0);
    const missing = addresses.filter((a) => {
      const file = decodeURIComponent(new URL(a, 'http://x/').pathname).replace(/^.*?\/_astro\//, '');
      return !existsSync(path.join(dir, '_astro', file));
    });
    expect(missing, `${dir}: addresses with no file`).toEqual([]);
  }
});

test('only published case studies are built', () => {
  for (const dir of ['dist', 'dist-base']) {
    for (const slug of allSlugs())
      expect(existsSync(`${dir}/en/work/${slug}/index.html`), `${dir} ${slug}`).toBe(publishedSlugs().includes(slug));
    expect(existsSync(`${dir}/en/work/index.html`), dir).toBe(publishedSlugs().length > 0);
  }
});

/** A note's marks in any form a page could carry them: as a comment, escaped as text, or a bare end. */
const NOTE_MARKS = ['<!--', '&lt;!--', '&#x3C;!--', '&#60;!--', '-->', '--&gt;'];

test('no owner note and no comment in any public page', () => {
  for (const dir of ['dist', 'dist-base']) {
    for (const f of htmlFiles(dir)) {
      const html = readFileSync(f, 'utf8');
      expect(html, f).not.toContain('TODO');
      for (const mark of NOTE_MARKS) expect(html, `${f}: ${mark}`).not.toContain(mark);
      expect(html.toLowerCase(), f).not.toContain('awaiting the owner');
      expect(html, f).not.toMatch(/<code>[a-z0-9-]+<\/code>:/); // no raw slug left from a Related list
    }
  }
});

test('the drafts build cleans every case study it shows, and builds no placeholder', () => {
  for (const slug of allSlugs())
    expect(existsSync(`dist-drafts/en/work/${slug}/index.html`), slug).toBe(draftsBuildSlugs().includes(slug));
  for (const slug of draftsBuildSlugs()) {
    const html = readFileSync(`dist-drafts/en/work/${slug}/index.html`, 'utf8');
    expect(html, slug).not.toContain('TODO');
    for (const mark of NOTE_MARKS) expect(html, `${slug}: ${mark}`).not.toContain(mark);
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
