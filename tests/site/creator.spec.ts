import { expect, test } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';
import { contentYaml, expectNoAxeViolations } from './helpers';

const ROUTE = '/en/creator/';

// Everything these tests expect is read from the content files, so fresh figures, a new video or
// one still fewer keep them valid.
const { videos } = contentYaml<{ videos: { id: string; title: string; likes: string; genre: string; url: string }[] }>('data/videos.yaml');
const { genres, stills } = contentYaml<{ genres: { name: string }[]; stills: { src: string; alt: string }[] }>('pages/en/creator.yaml');
const { asOf, overview } = contentYaml<{ asOf: string; overview: Record<string, unknown> }>('data/creator-stats.yaml');

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const asOfLabel = `As of ${MONTHS[Number(asOf.split('-')[1]) - 1]} ${asOf.split('-')[0]}`;
const filled = (v: unknown) => (v === null || v === undefined ? '' : String(v).trim());
/** The figures the page should show: the four it reads, less any left empty. */
const figures = [
  { label: 'Followers', value: filled(overview.followers) },
  { label: 'Likes', value: filled(overview.likes) },
  { label: 'Videos', value: filled(overview.videosCount) },
  { label: 'Format', value: filled(overview.formatLength) },
].filter((f) => f.value !== '');
const videosOf = (genre: string) => videos.filter((v) => v.genre === genre);
/** The ids that have a thumbnail picture, in any type the site loads. */
const thumbnails = existsSync('src/assets/images/videos')
  ? readdirSync('src/assets/images/videos').filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f)).map((f) => f.replace(/\.[^.]+$/, ''))
  : [];

test('figures carry their date and come from the data file', async ({ page }) => {
  await page.goto(ROUTE);
  const figuresRow = page.locator('[data-figures]');
  await expect(figuresRow.locator('dt')).toHaveText(figures.map((f) => f.label));
  await expect(figuresRow.locator('dd')).toHaveText(figures.map((f) => f.value));
  await expect(figuresRow).toContainText(asOfLabel);
  await expect(figuresRow).not.toContainText('null');
  await expect(figuresRow).not.toContainText('undefined');
});

test('no figure in running text', async ({ page }) => {
  await page.goto(ROUTE);
  const intro = page.locator('[data-intro]');
  await expect(intro).toHaveCount(1);
  const text = await intro.innerText();
  for (const f of figures.filter((f) => f.label === 'Followers' || f.label === 'Likes')) expect(text).not.toContain(f.value);
});

test('videos are grouped under the genres', async ({ page }) => {
  await page.goto(ROUTE);
  const groups = page.locator('[data-genre]');
  await expect(groups.locator('h3')).toHaveText(genres.map((g) => g.name));
  const counts = await groups.evaluateAll((gs) => gs.map((g) => g.querySelectorAll('[data-video]').length));
  expect(counts).toEqual(genres.map((g) => videosOf(g.name).length));
});

test('every video card links to its TikTok address in a new tab', async ({ page }) => {
  await page.goto(ROUTE);
  const links = page.locator('[data-video] a');
  await expect(links).toHaveCount(genres.reduce((n, g) => n + videosOf(g.name).length, 0));
  for (const a of await links.all()) {
    await expect(a).toHaveAttribute('href', /^https:\/\/www\.tiktok\.com\/@takumyi\/video\/\d+$/);
    await expect(a).toHaveAttribute('target', '_blank');
    await expect(a).toHaveAttribute('rel', 'noopener');
  }
});

test('a video without a thumbnail is a text card', async ({ page }) => {
  await page.goto(ROUTE);
  for (const v of genres.flatMap((g) => videosOf(g.name))) {
    const card = page.locator(`[data-video="${v.id}"]`);
    await expect(card, v.id).toHaveCount(1);
    await expect(card.locator('img'), v.id).toHaveCount(thumbnails.includes(v.id) ? 1 : 0);
    await expect(card, v.id).toContainText(v.title);
    await expect(card, v.id).toContainText(v.likes);
    await expect(card.locator('a'), v.id).toHaveAttribute('href', v.url);
  }
});

test('nothing is fetched from TikTok', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.goto(ROUTE, { waitUntil: 'networkidle' });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForLoadState('networkidle');
  expect(requests.filter((u) => /(^|\.)tiktok(cdn)?\.com$/.test(new URL(u).hostname))).toEqual([]);
  expect(await page.locator('link[rel="preconnect"], link[rel="dns-prefetch"], iframe').count()).toBe(0);
});

test('every production still, lazy, with alt text', async ({ page }) => {
  await page.goto(ROUTE);
  const imgs = page.locator('[data-stills] img');
  await expect(imgs).toHaveCount(stills.length);
  expect(await imgs.evaluateAll((els) => els.map((el) => el.getAttribute('alt')))).toEqual(stills.map((s) => s.alt));
  for (const img of await imgs.all()) await expect(img).toHaveAttribute('loading', 'lazy');
});

test('one visual system', async ({ page }) => {
  await page.goto(ROUTE);
  const offenders = await page.locator('main, main *').evaluateAll((els) =>
    els.flatMap((el) => {
      const s = getComputedStyle(el);
      const family = s.fontFamily.toLowerCase().replace(/sans-serif/g, '');
      const bad = [];
      if (family.includes('serif') || family.includes('mono')) bad.push(`font ${s.fontFamily}`);
      for (const c of [s.color, s.backgroundColor, s.borderTopColor, s.borderBottomColor])
        if (c.replace(/\s/g, '').startsWith('rgb(200,160,106') || c.replace(/\s/g, '').startsWith('rgba(200,160,106')) bad.push(`colour ${c}`);
      return bad.map((b) => `${el.tagName.toLowerCase()}: ${b}`);
    }),
  );
  expect(offenders).toEqual([]);
});

test('no em-dash on the page', async ({ page }) => {
  await page.goto(ROUTE);
  expect(await page.locator('main').innerText()).not.toContain('—');
  expect(await page.title()).not.toContain('—');
});

test('no script ships and no axe violations', async ({ page }) => {
  await page.goto(ROUTE);
  await expect(page.locator('script:not([type="application/ld+json"])')).toHaveCount(0);
  await expect(page.locator('astro-island')).toHaveCount(0);
  await expectNoAxeViolations(page);
});

test('a link to Contact', async ({ page }) => {
  await page.goto(ROUTE);
  await expect(page.locator('main a', { hasText: 'Contact' })).toHaveAttribute('href', '/en/contact/');
});

test('no sideways scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(ROUTE);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const widest = await page.evaluate(() =>
    Math.max(...[...document.querySelectorAll('body *')].map((el) => el.getBoundingClientRect().right)),
  );
  expect(widest).toBeLessThanOrEqual(320);
});
