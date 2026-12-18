import { expect, test } from '@playwright/test';
import { contentYaml, expectNoAxeViolations } from './helpers';

// What About shows is read from the content files, so the owner's own paragraph, a changed item
// or a new social link keeps these tests valid.
const about = contentYaml<{ opening: string; work: { heading: string; items: { name: string; description: string }[] } }>('pages/en/about.yaml');
const { timeline } = contentYaml<{ timeline: { date: unknown; title: string }[] }>('data/timeline.yaml');
const site = contentYaml<{ name: string; social: { label: string; href: string }[] }>('site.yaml');
const dated = timeline.filter((e) => /^\d{4}(-\d{2}){0,2}$/.test(String(e.date ?? '')));

test('About shows the opening, the work items and the timeline', async ({ page }) => {
  await page.goto('/en/about/');
  const main = page.locator('main');
  await expect(main).toContainText(about.opening);
  await expect(page.getByRole('heading', { level: 2, name: about.work.heading, exact: true })).toBeVisible();
  await expect(main.locator('h3')).toHaveText(about.work.items.map((i) => i.name));
  for (const e of dated) await expect(main, e.title).toContainText(e.title);
  await expect(main).not.toContainText('Being written');
  await expect(main).not.toContainText('TODO');
});

test('About tags each script in the work heading', async ({ page }) => {
  await page.goto('/en/about/');
  const h = page.locator('main h2').first();
  for (const word of about.work.heading.split(' ')) {
    const lang = /[\u0E00-\u0E7F]/.test(word) ? 'th' : /[\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF]/.test(word) ? 'ja' : null;
    if (lang) await expect(h.locator(`[lang="${lang}"]`, { hasText: word }), word).toHaveCount(1);
  }
});

test('About carries Person structured data', async ({ page }) => {
  await page.goto('/en/about/');
  const scripts = page.locator('script');
  await expect(scripts).toHaveCount(1);
  await expect(scripts.first()).toHaveAttribute('type', 'application/ld+json');
  const data = JSON.parse((await scripts.first().textContent()) ?? '');
  expect(data['@type']).toBe('Person');
  expect(data.name).toBe(site.name);
  expect(data.sameAs).toEqual(site.social.map((s) => s.href));
});

test('no axe violations on About', async ({ page }) => {
  await page.goto('/en/about/');
  await expectNoAxeViolations(page);
});
