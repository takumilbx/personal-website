import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { draftsBuildSlugs, expectNoAxeViolations, frontmatter, photoCount } from './helpers';

// Every case study is a draft today, so these run against the drafts build, served on its own port.
// Which studies they use is read from content/, so adding, removing or editing one keeps them valid.
const DRAFTS = 'http://localhost:4323';
const INDEX = `${DRAFTS}/en/work/`;
const caseStudy = (slug: string) => `${DRAFTS}/en/work/${slug}/`;

const shown = draftsBuildSlugs();
const withPictures = shown.find((s) => photoCount(s) > 0);
const withoutPictures = shown.find((s) => photoCount(s) === 0);

/** The first Related item in any shown study that points at another shown study. */
function relatedPair(): { from: string; to: string } | undefined {
  for (const from of shown) {
    const body = readFileSync(`content/work/en/${from}.md`, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    const section = /^## Related\s*$([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(body)?.[1] ?? '';
    for (const [, to] of section.matchAll(/^\s*[-*] `([a-z0-9-]+)`/gm)) if (shown.includes(to)) return { from, to };
  }
  return undefined;
}

test('index lists every case study the build shows, featured first', async ({ page }) => {
  await page.goto(INDEX);
  const items = page.locator('main li');
  await expect(items).toHaveCount(shown.length);

  const featured = shown.filter((s) => frontmatter(s).featured).sort();
  const hrefs = await page.locator('main li h2 a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(hrefs.slice(0, featured.length).map((h) => h!.split('/').at(-2)).sort()).toEqual(featured);

  const item = (slug: string) => items.filter({ has: page.locator(`a[href$="/en/work/${slug}/"]`) });
  for (const slug of shown) await expect(item(slug).locator('img'), slug).toHaveCount(photoCount(slug) > 0 ? 1 : 0);
});

test('a case study with pictures shows each one with alt text', async ({ page }) => {
  test.skip(!withPictures, 'no case study has pictures');
  await page.goto(caseStudy(withPictures!));
  const imgs = page.locator('main img');
  await expect(imgs).toHaveCount(photoCount(withPictures!));
  for (const alt of await imgs.evaluateAll((els) => els.map((el) => el.getAttribute('alt'))))
    expect(alt?.trim().length).toBeGreaterThan(0);
});

test('a case study without pictures shows none and no empty box', async ({ page }) => {
  test.skip(!withoutPictures, 'every case study has pictures');
  await page.goto(caseStudy(withoutPictures!));
  await expect(page.locator('main img')).toHaveCount(0);
  await expect(page.locator('main figure')).toHaveCount(0);
  await expect(page.locator('main [data-gallery]')).toHaveCount(0);
});

test('Related items are links with titles', async ({ page }) => {
  const pair = relatedPair();
  test.skip(!pair, 'no Related item points at a case study the build shows');
  await page.goto(caseStudy(pair!.from));
  const link = page.locator('main .prose a', { hasText: String(frontmatter(pair!.to).title) });
  await expect(link).toHaveCount(1);
  expect(new URL(await link.evaluate((a) => (a as HTMLAnchorElement).href)).pathname).toBe(`/en/work/${pair!.to}/`);
});

test('no status label', async ({ page }) => {
  // The status is never printed. A case study's own text may use the word "draft", so only the labels are checked.
  for (const url of [INDEX, ...shown.map(caseStudy)]) {
    await page.goto(url);
    for (const label of await page.locator('main .label').allInnerTexts()) expect(label.toLowerCase(), url).not.toMatch(/\b(draft|published|placeholder)\b/);
  }
});

test('external links open in a new tab, and All work leads back', async ({ page }) => {
  const slug = shown.find((s) => (frontmatter(s).links ?? []).length > 0);
  test.skip(!slug, 'no case study has links');
  await page.goto(caseStudy(slug!));
  for (const { url } of frontmatter(slug!).links) {
    const a = page.locator(`main a[href="${url}"]`);
    await expect(a).toHaveAttribute('target', '_blank');
    await expect(a).toHaveAttribute('rel', 'noopener');
  }
  await page.getByRole('link', { name: 'All work' }).click();
  await expect(page).toHaveURL(INDEX);
});

test('the Work nav item is the page on the index and the section on a case study', async ({ page }) => {
  await page.goto(INDEX);
  await expect(page.locator('header nav a', { hasText: 'Work' })).toHaveAttribute('aria-current', 'page');
  await page.goto(caseStudy(shown[0]));
  await expect(page.locator('header nav a', { hasText: 'Work' })).toHaveAttribute('aria-current', 'true');
});

test('no sideways scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const longest = shown.reduce((a, b) => (String(frontmatter(b).title).length > String(frontmatter(a).title).length ? b : a));
  for (const url of [INDEX, caseStudy(longest), ...(withPictures ? [caseStudy(withPictures)] : [])]) {
    await page.goto(url);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBeLessThanOrEqual(320);
    // The body clips sideways overflow, so also check that nothing reaches past the right edge.
    const widest = await page.evaluate(() =>
      Math.max(...[...document.querySelectorAll('body *')].map((el) => el.getBoundingClientRect().right)),
    );
    expect(widest, url).toBeLessThanOrEqual(320);
  }
});

test('no axe violations', async ({ page }) => {
  for (const url of [INDEX, ...[withPictures, withoutPictures].filter((s) => s !== undefined).map(caseStudy)]) {
    await page.goto(url);
    await expectNoAxeViolations(page);
  }
});
