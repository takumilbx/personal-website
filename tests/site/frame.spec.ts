import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { expectNoAxeViolations, publishedSlugs } from './helpers';

const site = load(readFileSync('content/site.yaml', 'utf8')) as {
  name: string;
  social: { label: string; href: string }[];
  contact: { email?: string | null };
};

const FRAMED = ['/en/contact/', '/en/about/', '/en/nope/'];

for (const route of FRAMED) {
  test(`one main, one h1, canonical, description on ${route}`, async ({ page }) => {
    await page.goto(route);
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveCount(1);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toMatch(/^https?:\/\//);
    if (route !== '/en/nope/') expect(new URL(canonical!).pathname).toBe(route);
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description?.trim().length).toBeGreaterThan(0);
    await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
  });
}

test('header shows the name and the nav from site.yaml', async ({ page }) => {
  await page.goto('/en/contact/');
  await expect(page.locator('header a').first()).toHaveText(site.name);
  const labels = await page.locator('header nav a').allTextContents();
  expect(labels.map((l) => l.trim())).toEqual(
    publishedSlugs().length ? ['Work', 'Creator', 'About', 'Contact'] : ['Creator', 'About', 'Contact'],
  );
});

test('no menu button', async ({ page }) => {
  await page.goto('/en/contact/');
  await expect(page.locator('button')).toHaveCount(0);
});

test('footer shows the name, the build year and every social link', async ({ page }) => {
  await page.goto('/en/contact/');
  const footer = page.locator('footer');
  await expect(footer).toContainText(`${site.name}, ${new Date().getFullYear()}`);
  const links = footer.locator('a');
  await expect(links).toHaveCount(site.social.length);
  expect(await links.allTextContents()).toEqual(site.social.map((s) => s.label));
  for (const [i, s] of site.social.entries()) {
    await expect(links.nth(i)).toHaveAttribute('href', s.href);
    await expect(links.nth(i)).toHaveAttribute('target', '_blank');
    await expect(links.nth(i)).toHaveAttribute('rel', 'noopener');
  }
});

test('fonts are self-hosted', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.goto('/en/contact/', { waitUntil: 'networkidle' });
  expect(requests.filter((u) => u.includes('fonts.googleapis') || u.includes('fonts.gstatic'))).toEqual([]);
  const families = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].map((f) => f.family.replace(/["']/g, ''));
  });
  expect(families).toContain('Hanken Grotesk Variable');
});

test('links show a visible focus ring', async ({ page }) => {
  await page.goto('/en/contact/');
  await page.keyboard.press('Tab');
  const outline = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const s = getComputedStyle(el);
    return { tag: el.tagName, style: s.outlineStyle, width: s.outlineWidth };
  });
  expect(outline).toEqual({ tag: 'A', style: 'solid', width: '2px' });
});

for (const route of ['/en/', '/en/about/', '/en/creator/', '/en/contact/']) {
  test(`header and footer links are easy to tap on ${route}`, async ({ page }) => {
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    // A finger needs about 44px. Each link must be that tall, and the top and bottom of its box must
    // really belong to it, so no neighbour or later section takes the tap.
    const links = await page.locator('header a, footer a').evaluateAll((els) => els.map((el) => {
      el.scrollIntoView({ block: 'center' });
      const b = el.getBoundingClientRect();
      const owns = (y: number) => el.contains(document.elementFromPoint(b.left + b.width / 2, y));
      return { text: el.textContent!.trim(), height: Math.round(b.height), top: owns(b.top + 2), bottom: owns(b.bottom - 2) };
    }));
    expect(links.length).toBeGreaterThan(3);
    for (const l of links) {
      expect(l.height, l.text).toBeGreaterThanOrEqual(44);
      expect({ top: l.top, bottom: l.bottom }, l.text).toEqual({ top: true, bottom: true });
    }
  });
}

test('a pressed link answers at once', async ({ page }) => {
  await page.goto('/en/contact/');
  // The browser's own tap flash is turned off, so the styles must dim a link while it is held down.
  const pressed = await page.evaluate(() => {
    const found: string[] = [];
    const walk = (rules: CSSRuleList) => {
      for (const r of rules) {
        if (r instanceof CSSStyleRule && /(^|,)\s*a:active/.test(r.selectorText) && Number(r.style.opacity) < 1) found.push(r.selectorText);
        if ('cssRules' in r) walk((r as CSSGroupingRule).cssRules);
      }
    };
    for (const sheet of document.styleSheets) walk(sheet.cssRules);
    return found;
  });
  expect(pressed.length).toBeGreaterThan(0);
});

test('headings balance their lines and paragraphs avoid a lone last word', async ({ page }) => {
  await page.goto('/en/about/');
  const wraps = (sel: string) => page.locator(sel).evaluateAll((els) => els.map((el) => getComputedStyle(el).textWrap));
  for (const sel of ['main h1', 'main h2', 'main h3']) {
    const got = await wraps(sel);
    expect(got.length, sel).toBeGreaterThan(0);
    for (const w of got) expect(w, sel).toContain('balance');
  }
  const paragraphs = await wraps('main p');
  expect(paragraphs.length).toBeGreaterThan(5);
  for (const w of paragraphs) expect(w).toContain('pretty');
});

test('contact shows an email link exactly when site.yaml has an address', async ({ page }) => {
  const email = (site.contact?.email ?? '').trim();
  await page.goto('/en/contact/');
  const mail = page.locator('a[href^="mailto:"]');
  if (!email) {
    await expect(mail).toHaveCount(0);
    return;
  }
  await expect(mail).toHaveCount(1);
  await expect(mail).toHaveAttribute('href', `mailto:${email}`);
  await expect(mail).toContainText(email);
});

test('removed routes are gone', async ({ request }) => {
  for (const route of ['/en/research/', '/en/writing/', '/en/cv/', '/en/now/']) {
    expect((await request.get(route)).status(), route).toBe(404);
  }
});

test('the 404 page uses the frame', async ({ page }) => {
  const response = await page.goto('/en/nope/');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Page not found');
  await expect(page.locator('header')).toHaveCount(1);
  await expect(page.locator('footer')).toHaveCount(1);
  await expect(page.locator('main a[href="/en/"]')).toHaveCount(1);
});

test('the root redirects with no delay', () => {
  for (const dir of ['dist', 'dist-base']) {
    const html = readFileSync(`${dir}/index.html`, 'utf8');
    expect(html, dir).toContain('http-equiv="refresh" content="0;');
  }
  expect(readFileSync('dist-base/index.html', 'utf8')).toContain('url=/personal-website/en/');
});

test.describe('with JavaScript off', () => {
  test.use({ javaScriptEnabled: false });
  test('text is visible with JavaScript off', async ({ page }) => {
    for (const route of FRAMED) {
      await page.goto(route);
      await page.waitForTimeout(1000);
      const faint = await page.locator('h1, h2, p, li, a').evaluateAll((els) =>
        els
          .filter((el) => (el.textContent ?? '').trim() !== '')
          .map((el) => {
            let opacity = 1;
            for (let n: Element | null = el; n; n = n.parentElement) opacity *= Number(getComputedStyle(n).opacity);
            return { text: (el.textContent ?? '').trim().slice(0, 40), opacity };
          })
          .filter((x) => x.opacity < 0.6),
      );
      expect(faint, route).toEqual([]);
    }
  });
});

test.describe('under reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('no animation runs under reduced motion', async ({ page }) => {
    for (const route of FRAMED) {
      await page.goto(route);
      expect(await page.evaluate(() => document.getAnimations().length), route).toBe(0);
    }
  });
});

test('no axe violations', async ({ page }) => {
  for (const route of ['/en/contact/', '/en/nope/']) {
    await page.goto(route);
    await expectNoAxeViolations(page);
  }
});
