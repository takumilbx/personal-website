import { expect, test, type Page } from '@playwright/test';
import { contentYaml, expectNoAxeViolations, publishedSlugs, transferKB } from './helpers';

const { name } = contentYaml<{ name: string }>('site.yaml');

const intersects = (a: { x: number; y: number; width: number; height: number }, b: typeof a) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** Load a page and record the content type of every image the browser fetched. */
async function imageTypes(page: Page, url: string): Promise<string[]> {
  const types: string[] = [];
  page.on('response', (r) => {
    if (r.request().resourceType() === 'image') types.push(`${r.headers()['content-type']} ${r.url()}`);
  });
  await page.goto(url, { waitUntil: 'networkidle' });
  return types;
}

test('the name is static text and fully visible', async ({ page }) => {
  await page.goto('/en/');
  const h1 = page.locator('h1');
  await expect(h1).toHaveText(name);
  const box = await h1.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test('the doors match what exists', async ({ page }) => {
  await page.goto('/en/');
  const doors = page.locator('[data-doors] a');
  const labels = await doors.locator('[data-door-label]').allTextContents();
  expect(labels.map((l) => l.trim())).toEqual(publishedSlugs().length ? ['Work', 'Creator', 'About'] : ['Creator', 'About']);
  for (let i = 0; i < labels.length; i++) {
    const lines = doors.nth(i).locator('[data-door-line]');
    await expect(lines).toHaveCount(1);
    expect((await lines.textContent())?.trim().length).toBeGreaterThan(0);
  }
});

test('desktop: the whole page fits one screen', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop');
  await page.goto('/en/');
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(900);
});

test('desktop: the whole page fits one screen with three doors', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop');
  await page.goto('http://localhost:4323/en/');
  await expect(page.locator('[data-doors] a')).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(900);
});

test('phone: the hero photo fills the first screen', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone');
  await page.goto('/en/');
  const box = await page.locator('[data-hero-photo]').boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(390);
  expect(box!.height).toBeGreaterThanOrEqual(600);
});

test('the identity lines do not overlap the portrait on a phone', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone');
  await page.goto('/en/');
  const lines = await page.locator('[data-lines]').boundingBox();
  const portrait = await page.locator('[data-portrait]').boundingBox();
  expect(intersects(lines!, portrait!)).toBe(false);
});

test('images are optimised', async ({ page }) => {
  const types = await imageTypes(page, '/en/');
  expect(types.length).toBeGreaterThan(0);
  for (const t of types) expect(t).toMatch(/^image\/(avif|webp) /);
  for (const img of await page.locator('img').all()) {
    await expect(img).toHaveAttribute('width', /^\d+$/);
    await expect(img).toHaveAttribute('height', /^\d+$/);
  }
});

test('no script ships', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('script[src]')).toHaveCount(0);
  await expect(page.locator('astro-island')).toHaveCount(0);
});

test('home transfers at most 500 KB on a phone', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone');
  const kb = await transferKB(page, '/en/');
  expect(kb).toBeLessThanOrEqual(500);
});

test('no axe violations on Home', async ({ page }) => {
  await page.goto('/en/');
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
  await expectNoAxeViolations(page);
});

test.describe('with JavaScript off', () => {
  test.use({ javaScriptEnabled: false });
  test('the hero and the doors are fully visible once the one fade-up ends', async ({ page }) => {
    await page.goto('/en/');
    await page.waitForTimeout(1000);
    const faint = await page.locator('h1, [data-lines] li, [data-portrait], [data-doors] a').evaluateAll((els) =>
      els
        .map((el) => {
          let opacity = 1;
          for (let n: Element | null = el; n; n = n.parentElement) opacity *= Number(getComputedStyle(n).opacity);
          return { text: (el.textContent ?? el.tagName).trim().slice(0, 40), opacity };
        })
        .filter((x) => x.opacity < 1),
    );
    expect(faint).toEqual([]);
  });
});

test.describe('under reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('no animation runs on Home', async ({ page }) => {
    await page.goto('/en/');
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  });
});
