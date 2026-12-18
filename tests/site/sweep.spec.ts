import { expect, test, type Page } from '@playwright/test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { ALWAYS, allSlugs, draftsBuildSlugs, expectNoAxeViolations, htmlFiles, publishedSlugs } from './helpers';

// The whole-site sweep: one check on every route, the way a visitor could meet it.
const PUBLIC = 'http://localhost:4321';
const DRAFTS = 'http://localhost:4323';
const BASE = '/personal-website/';

const ROUTES: { name: string; url: string }[] = [
  ...ALWAYS.map((r) => ({ name: r, url: `${PUBLIC}${r}` })),
  { name: '404', url: `${PUBLIC}/en/nope/` },
  { name: 'drafts /en/', url: `${DRAFTS}/en/` },
  { name: 'drafts /en/work/', url: `${DRAFTS}/en/work/` },
  ...draftsBuildSlugs().map((s) => ({ name: `drafts /en/work/${s}/`, url: `${DRAFTS}/en/work/${s}/` })),
];

// ---- search files -------------------------------------------------------------------------------

function sitemapUrls(dir: string): string[] {
  const index = readFileSync(`${dir}/sitemap-index.xml`, 'utf8');
  const urls: string[] = [];
  for (const [, loc] of index.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const file = `${dir}/${new URL(loc).pathname.split('/').at(-1)}`;
    for (const [, u] of readFileSync(file, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) urls.push(u);
  }
  return urls;
}

test('sitemap lists the public pages', () => {
  test.skip(test.info().project.name !== 'desktop');
  expect(existsSync('dist/sitemap-index.xml')).toBe(true);
  const paths = sitemapUrls('dist').map((u) => new URL(u).pathname);
  for (const route of ALWAYS) expect(paths, route).toContain(route);
  expect(paths).not.toContain('/'); // the root only forwards to /en/
  expect(paths.some((p) => p.includes('404'))).toBe(false);
  expect(paths.some((p) => p.startsWith('/en/work/'))).toBe(publishedSlugs().length > 0);
  for (const slug of allSlugs()) expect(paths.includes(`/en/work/${slug}/`), slug).toBe(publishedSlugs().includes(slug));
});

test('the sitemap of the Pages build sits under its base', () => {
  test.skip(test.info().project.name !== 'desktop');
  const urls = sitemapUrls('dist-base');
  expect(urls.length).toBeGreaterThanOrEqual(ALWAYS.length);
  for (const u of urls) expect(u.startsWith(`https://takumilbx.github.io${BASE}`), u).toBe(true);
  expect(urls).not.toContain(`https://takumilbx.github.io${BASE}`);
});

test('robots.txt blocks the preview and allows a real domain', () => {
  test.skip(test.info().project.name !== 'desktop');
  const preview = readFileSync('dist-base/robots.txt', 'utf8');
  expect(preview).toContain('Disallow: /');
  expect(preview).not.toContain('Allow: /');
  expect(preview).not.toContain('Sitemap:');
  const real = readFileSync('dist/robots.txt', 'utf8');
  expect(real).toContain('Allow: /');
  expect(real).not.toContain('Disallow');
  expect(real).toContain('Sitemap: http://localhost:4321/sitemap-index.xml');
});

// ---- base path ----------------------------------------------------------------------------------

/** Absolute-path addresses in one html or css source, with the place they were found. */
function rootAddresses(source: string): string[] {
  const found: string[] = [];
  const attr = /\s(href|src|srcset|imagesrcset|content)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi;
  for (const m of source.matchAll(attr)) {
    const name = m[1].toLowerCase();
    const value = (m[2] ?? m[3] ?? m[4]).trim();
    if (name === 'srcset' || name === 'imagesrcset') {
      for (const candidate of value.split(',')) found.push(candidate.trim().split(/\s+/)[0]);
    } else if (name === 'content') {
      const refresh = /url=\s*(\S+)/i.exec(value);
      found.push(refresh ? refresh[1] : value);
    } else {
      found.push(value);
    }
  }
  for (const m of source.matchAll(/url\(\s*["']?([^"')\s]+)/g)) found.push(m[1]);
  return found.filter((a) => a.startsWith('/') && !a.startsWith('//'));
}

test('the Pages build keeps every path under its base', () => {
  test.skip(test.info().project.name !== 'desktop');
  const files = htmlFiles('dist-base');
  expect(files.length).toBeGreaterThan(0);
  let checked = 0;
  for (const f of files) {
    for (const address of rootAddresses(readFileSync(f, 'utf8'))) {
      expect(address.startsWith(BASE), `${f}: ${address}`).toBe(true);
      checked++;
    }
  }
  expect(checked).toBeGreaterThan(20);
});

test('the Pages build keeps every address in its CSS under its base', () => {
  test.skip(test.info().project.name !== 'desktop');
  const css = readdirSync('dist-base/_astro').filter((f) => f.endsWith('.css'));
  expect(css.length).toBeGreaterThan(0);
  let checked = 0;
  for (const f of css) {
    const source = readFileSync(`dist-base/_astro/${f}`, 'utf8');
    for (const m of source.matchAll(/url\(\s*["']?([^"')\s]+)/g)) {
      if (m[1].startsWith('data:')) continue;
      expect(m[1].startsWith(BASE), `${f}: ${m[1]}`).toBe(true);
      checked++;
    }
  }
  expect(checked, 'the font files are referenced from CSS').toBeGreaterThan(0);
});

test('the Pages build is noindex', () => {
  test.skip(test.info().project.name !== 'desktop');
  for (const f of htmlFiles('dist-base'))
    expect(readFileSync(f, 'utf8'), f).toMatch(/<meta name="?robots"? content="?noindex"?/);
});

test('the public build is not noindex except the root redirect', () => {
  test.skip(test.info().project.name !== 'desktop');
  for (const f of htmlFiles('dist').filter((f) => f !== 'dist/index.html'))
    expect(readFileSync(f, 'utf8'), f).not.toMatch(/noindex/);
});

test('no page ships a script file', () => {
  test.skip(test.info().project.name !== 'desktop');
  for (const dir of ['dist', 'dist-base', 'dist-drafts']) {
    const files = readdirSync(`${dir}/_astro`, { recursive: true }).map(String);
    expect(files.filter((f) => f.endsWith('.js') || f.endsWith('.mjs')), dir).toEqual([]);
    // Structured data (type="application/ld+json") is not code; any other script is.
    for (const f of htmlFiles(dir))
      expect(readFileSync(f, 'utf8').replace(/<script type="application\/ld\+json">[^<]*<\/script>/g, ''), f).not.toMatch(/<script|\sclient:/i);
  }
});

// ---- layout and motion, on every route ----------------------------------------------------------

async function expectNoSidewaysScroll(page: Page, label: string, width: number) {
  const { scroll, client, widest } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
    // The body clips sideways overflow, so also check that nothing reaches past the right edge.
    widest: Math.max(...[...document.querySelectorAll('body *')].map((el) => el.getBoundingClientRect().right)),
  }));
  expect(scroll, `${label} scrollWidth at ${width}`).toBeLessThanOrEqual(client);
  expect(widest, `${label} widest element at ${width}`).toBeLessThanOrEqual(client);
}

test.describe('no page scrolls sideways at 390 or 320 px', () => {
  for (const { name, url } of ROUTES)
    test(name, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== 'phone');
      for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(url);
        await expectNoSidewaysScroll(page, name, width);
      }
    });
});

test.describe('text is visible with JavaScript off, on every route', () => {
  test.use({ javaScriptEnabled: false });
  for (const { name, url } of ROUTES)
    test(name, async ({ page }) => {
      await page.goto(url);
      await page.waitForTimeout(1200); // past the one fade-up
      const faint = await page.locator('h1, h2, h3, p, li, a, dt, dd').evaluateAll((els) =>
        els
          .filter((el) => (el.textContent ?? '').trim() !== '')
          .map((el) => {
            let opacity = 1;
            for (let n: Element | null = el; n; n = n.parentElement) opacity *= Number(getComputedStyle(n).opacity);
            return { text: (el.textContent ?? '').trim().slice(0, 40), opacity };
          })
          .filter((x) => x.opacity < 1),
      );
      expect(faint).toEqual([]);
    });
});

test.describe('no animation under reduced motion, on every route', () => {
  test.use({ reducedMotion: 'reduce' });
  for (const { name, url } of ROUTES)
    test(name, async ({ page }) => {
      await page.goto(url);
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    });
});

test.describe('no axe violations, on every route and every case study', () => {
  for (const { name, url } of ROUTES)
    test(name, async ({ page }) => {
      await page.goto(url);
      await expectNoAxeViolations(page);
    });

  // The root page forwards to /en/ at once, so scan its markup with the refresh taken out.
  test('/ (root redirect, refresh neutralised)', async ({ page }) => {
    const html = readFileSync('dist/index.html', 'utf8').replace(/<meta http-equiv="?refresh"?[^>]*>/i, '');
    expect(html).not.toContain('http-equiv');
    await page.setContent(html);
    await expectNoAxeViolations(page);
  });
});
