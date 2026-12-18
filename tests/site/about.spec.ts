import { expect, test } from '@playwright/test';
import { expectNoAxeViolations } from './helpers';

test('About shows the opening, the work items and the timeline', async ({ page }) => {
  await page.goto('/en/about/');
  await expect(page.locator('main')).toContainText('Education is my main focus, and I work on it from many aspects.');
  await expect(page.getByRole('heading', { name: 'งาน 仕事 Work' })).toBeVisible();
  await expect(page.locator('main')).toContainText('Business development');
  await expect(page.locator('main')).toContainText('Begins MA at the University of Tokyo');
  await expect(page.locator('main')).not.toContainText('Being written');
  await expect(page.locator('main')).not.toContainText('TODO');
});

test('About tags each script in the work heading', async ({ page }) => {
  await page.goto('/en/about/');
  const h = page.locator('main h2').first();
  await expect(h.locator('[lang="th"]')).toHaveText('งาน');
  await expect(h.locator('[lang="ja"]')).toHaveText('仕事');
});

test('About carries Person structured data', async ({ page }) => {
  await page.goto('/en/about/');
  const scripts = page.locator('script');
  await expect(scripts).toHaveCount(1);
  await expect(scripts.first()).toHaveAttribute('type', 'application/ld+json');
  const data = JSON.parse((await scripts.first().textContent()) ?? '');
  expect(data['@type']).toBe('Person');
  expect(data.name).toBe('Takumi Oshiyama');
  expect(data.sameAs).toEqual([
    'https://www.tiktok.com/@takumyi',
    'https://www.instagram.com/takumyi',
    'https://linkedin.com/in/takumioshiyama',
  ]);
});

test('no axe violations on About', async ({ page }) => {
  await page.goto('/en/about/');
  await expectNoAxeViolations(page);
});
