import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { expectNoAxeViolations, publishedSlugs, transferKB } from './helpers';

const site = load(readFileSync('content/site.yaml', 'utf8')) as { name: string; latestVideo: string; social: { label: string }[] };
const socials = site.social.map((s) => s.label);
const named = (label: string) => (socials.includes(label) ? [label] : []);
const others = socials.filter((l) => !['TikTok', 'Instagram', 'LinkedIn'].includes(l));

test('buttons', async ({ page }) => {
  await page.goto('/en/links/');
  const buttons = page.locator('main li a');
  const labels = (await buttons.allTextContents()).map((l) => l.trim());
  const work = publishedSlugs().length ? ['Work'] : [];
  const latest = site.latestVideo ? ['Latest video'] : [];
  expect(labels).toEqual([...latest, ...named('TikTok'), 'Creator', ...work, ...named('Instagram'), ...named('LinkedIn'), ...others, 'Contact']);
  if (!site.latestVideo) expect(labels).not.toContain('Latest video');
  for (const b of await buttons.all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
});

test('no header and no footer', async ({ page }) => {
  await page.goto('/en/links/');
  await expect(page.locator('header')).toHaveCount(0);
  await expect(page.locator('footer')).toHaveCount(0);
  await expect(page.locator('h1')).toHaveText(site.name);
});

test('links images are optimised', async ({ page }) => {
  const types: string[] = [];
  page.on('response', (r) => {
    if (r.request().resourceType() === 'image') types.push(`${r.headers()['content-type']} ${r.url()}`);
  });
  await page.goto('/en/links/', { waitUntil: 'networkidle' });
  expect(types.length).toBeGreaterThan(0);
  for (const t of types) expect(t).toMatch(/^image\/(avif|webp) /);
  for (const img of await page.locator('img').all()) {
    await expect(img).toHaveAttribute('width', /^\d+$/);
    await expect(img).toHaveAttribute('height', /^\d+$/);
  }
});

test('links transfers at most 150 KB on a phone', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone');
  const kb = await transferKB(page, '/en/links/');
  expect(kb).toBeLessThanOrEqual(150);
});

test('no axe violations on Links', async ({ page }) => {
  await page.goto('/en/links/');
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
  await expectNoAxeViolations(page);
});
