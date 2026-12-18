import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { allSlugs, expectNoAxeViolations } from './helpers';

// Every case study is a draft today, so these run against the drafts build, served on its own port.
const DRAFTS = 'http://localhost:4323';
const INDEX = `${DRAFTS}/en/work/`;
const caseStudy = (slug: string) => `${DRAFTS}/en/work/${slug}/`;

function frontmatter(slug: string): { featured?: boolean; title: string; links?: { url: string }[] } {
  const md = readFileSync(`content/work/en/${slug}.md`, 'utf8');
  return load(/^---\r?\n([\s\S]*?)\r?\n---/.exec(md)![1]) as ReturnType<typeof frontmatter>;
}

test('index lists all eleven, featured first', async ({ page }) => {
  await page.goto(INDEX);
  const items = page.locator('main li');
  await expect(items).toHaveCount(allSlugs().length);
  expect(allSlugs()).toHaveLength(11);

  const featured = allSlugs().filter((s) => frontmatter(s).featured).sort();
  const hrefs = await page.locator('main li h2 a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(hrefs.slice(0, featured.length).map((h) => h!.split('/').at(-2)).sort()).toEqual(featured);

  const item = (slug: string) => items.filter({ has: page.locator(`a[href$="/en/work/${slug}/"]`) });
  await expect(item('bangkok-education-policy-map').locator('img')).toHaveCount(1);
  await expect(item('hin-lad-nai').locator('img')).toHaveCount(0);
});

test('a case study with images shows three', async ({ page }) => {
  await page.goto(caseStudy('bangkok-education-policy-map'));
  const imgs = page.locator('main img');
  await expect(imgs).toHaveCount(3);
  for (const alt of await imgs.evaluateAll((els) => els.map((el) => el.getAttribute('alt'))))
    expect(alt?.trim().length).toBeGreaterThan(0);
});

test('a case study without images shows none and no empty box', async ({ page }) => {
  await page.goto(caseStudy('hin-lad-nai'));
  await expect(page.locator('main img')).toHaveCount(0);
  await expect(page.locator('main figure')).toHaveCount(0);
  await expect(page.locator('main [data-gallery]')).toHaveCount(0);
});

test('Related items are links with titles', async ({ page }) => {
  await page.goto(caseStudy('bangkok-education-policy-map'));
  const link = page.locator('main a', { hasText: 'A national scholarship database that showed who gets left out' });
  await expect(link).toHaveCount(1);
  expect(new URL(await link.evaluate((a) => (a as HTMLAnchorElement).href)).pathname).toBe('/en/work/scholarship-database-eef/');
});

test('no draft label', async ({ page }) => {
  for (const url of [INDEX, ...allSlugs().map(caseStudy)]) {
    await page.goto(url);
    expect((await page.locator('main').innerText()).toLowerCase(), url).not.toContain('draft');
  }
});

test('external links open in a new tab, and All work leads back', async ({ page }) => {
  const slug = allSlugs().find((s) => (frontmatter(s).links ?? []).length > 0)!;
  await page.goto(caseStudy(slug));
  for (const { url } of frontmatter(slug).links!) {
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
  await page.goto(caseStudy('hin-lad-nai'));
  await expect(page.locator('header nav a', { hasText: 'Work' })).toHaveAttribute('aria-current', 'true');
});

test('no sideways scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const longest = allSlugs().reduce((a, b) => (frontmatter(b).title.length > frontmatter(a).title.length ? b : a));
  for (const url of [INDEX, caseStudy(longest), caseStudy('bangkok-education-policy-map')]) {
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
  for (const url of [INDEX, caseStudy('bangkok-education-policy-map'), caseStudy('hin-lad-nai')]) {
    await page.goto(url);
    // Let the entrance fade and the page crossfade finish, so axe sees the colours a reader sees.
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
    await expectNoAxeViolations(page);
  }
});
