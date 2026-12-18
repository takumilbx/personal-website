# Site Rebuild Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put the whole site on one branch, stop drafts and owner notes from being public, and rebuild every page on one small visual system with no client-side JavaScript.

**Architecture:** A static Astro site that reads Markdown and YAML from `content/`. Pure TypeScript helpers in `src/lib/` decide what is public (the publishing gate), what the navigation holds and which image a path names; pages are plain `.astro` files on one shared frame. Three builds are tested: the public build (`dist`), the same build under the GitHub Pages base path (`dist-base`, the one that is deployed), and a drafts build (`dist-drafts`) that exists only to prove the Markdown clean-up on all eleven real case studies.

**Tech Stack:** Astro 7, Tailwind CSS 4, TypeScript, js-yaml, `@astrojs/sitemap`, Fontsource variable fonts, Vitest (unit), Playwright with `@axe-core/playwright` (site). React, Framer Motion and Lucide are removed.

**Spec:** `docs/superpowers/specs/2026-12-18-site-rebuild-design.md`. Read it first. Copy rules: `docs/copy-style.md`.

## Global Constraints

- Working branch: `claude/admiring-babbage-yiyhwg`. If the plan runs on another branch, use that name wherever this one appears.
- A case study is public only with `status: published`. `SHOW_DRAFTS=1` is for local builds and must never appear in `.github/workflows/`.
- No client-side JavaScript in the finished site: no `<script>` that ships code, no `client:` directive.
- Colours: ink `#0C0C0C`, cream `#efeee9`, secondary text is cream at 65% over ink. No other colour, no serif, no monospace.
- Fonts: Hanken Grotesk and Noto Sans Thai, self-hosted, used at weights 400 and 500. No request to `fonts.googleapis.com` or `fonts.gstatic.com`.
- Every internal link goes through `withBase()`; every image through `image()` and `astro:assets`.
- Budgets, measured as the sum of response body sizes at 390 by 844, device scale 2: Home at most 500 KB, Links at most 150 KB.
- Zero axe-core violations on every built page.
- The name is written "Takumi Oshiyama". No em-dash in any copy.
- Text the owner wrote is moved, never reworded. Lines the builder writes are marked `# default` in YAML.
- Do not open a pull request, delete a branch or rewrite history unless the owner asks.
- In this cloud environment tiktok.com is unreachable and Playwright must use the installed browser: run site tests with `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium` and never run `playwright install` here.

## Review Focus

Conditions the spec implies and a visitor or the owner will meet. Each has its test in the task named.

1. A case study is published while it still holds an owner note or an unwritten section. Nothing of the note appears and no heading is left empty. (Task 2 unit tests; Task 3 drafts-build test.)
2. No case study is published at all, which is today's state. No Work link, door, button or route exists, and no link anywhere leads to a 404. (Task 3.)
3. A case study has no images and a selected video has no thumbnail. The page shows text only, with no broken image and no empty box. (Task 7, Task 8.)
4. A long Thai or English title on a 320 px screen. No page scrolls sideways. (Task 9 sweep, including the drafts build.)
5. The visitor has JavaScript off or asks for reduced motion. All text is visible; no animation runs under reduced motion. (Task 4, extended in Task 9.)

## File Structure

```
content/site.yaml                    name, nav, social, contact.email, latestVideo
content/pages/en/home.yaml           title, description, name, lines, hero, doors
content/pages/en/about.yaml          opening paragraph, work heading and items
content/pages/en/creator.yaml        intro, genres, stills
scripts/serve-dist.mjs               static file server for tests
src/lib/url.ts                       withBase (exists, unchanged)
src/lib/content.ts                   readYaml only
src/lib/site.ts                      Site types, loadSite, navItems
src/lib/work.ts                      pure gate helpers, workLinks
src/lib/work-entries.ts              visibleWork (reads the collection)
src/lib/rehype-clean.ts              strips comments, links Related, drops empty headings
src/lib/timeline.ts                  timelineRows
src/lib/images.ts                    pick, image, optionalImage
src/assets/images/**                 all photographs (moved from public/images)
src/styles/global.css                tokens, base type, motion, prose
src/layouts/Base.astro               document head
src/layouts/Page.astro               header, main, footer
src/components/Header.astro, Footer.astro
src/pages/index.astro, 404.astro, robots.txt.ts
src/pages/en/index.astro, about.astro, contact.astro, creator.astro, links.astro
src/pages/en/work/index.astro, work/[slug].astro
tests/unit/*.test.ts                 Vitest
tests/site/helpers.ts, *.spec.ts     Playwright
vitest.config.ts, playwright.config.ts
```

Deleted by the end: `src/components/home/`, `src/components/ui/`, `src/components/creator/`, `src/pages/en/{research,writing,cv,now}.astro`, `public/images/` except `icon.png` and `social.jpg`, `public/placeholders/`, `public/_redirects`.

---

### Task 1: One branch

**Files:**
- Modify: `.github/workflows/deploy.yml`
- Everything else arrives by merge.

**Interfaces:**
- Produces: the September site on the working branch, building cleanly, with the phone image fix from the second branch.

- [ ] **Step 1: Merge the deployed branch**

```bash
git fetch origin claude/portfolio-website-structure-0mf4ns claude/nice-hypatia-c4tfg4
git merge --no-edit origin/claude/portfolio-website-structure-0mf4ns
```

Expected: a merge commit, no conflicts.

- [ ] **Step 2: Merge the second branch, keeping the deployed branch's side of the four conflicts**

```bash
git merge origin/claude/nice-hypatia-c4tfg4
git checkout --ours -- content/pages/en/home.yaml docs/checklist.md public/images/home/portrait.png src/components/home/Hero.astro
git add content/pages/en/home.yaml docs/checklist.md public/images/home/portrait.png src/components/home/Hero.astro
git commit --no-edit
```

Expected conflicts: exactly those four files. `docs/roadmap.md` and `src/styles/global.css` merge on their own.

- [ ] **Step 3: Confirm the fix arrived**

Run: `grep -n "height: auto" src/styles/global.css`
Expected: no output.

- [ ] **Step 4: Limit the deploy trigger**

In `.github/workflows/deploy.yml` set `on.push.branches` to `[main, 'claude/admiring-babbage-yiyhwg']`. Keep `workflow_dispatch`.

- [ ] **Step 5: Build**

Run: `npm ci && npm run build && npm run check`
Expected: "22 page(s) built", 0 errors.

- [ ] **Step 6: Commit**

```bash
git add .github/workflows/deploy.yml
git commit -m "Deploy from main and the working branch only"
```

---

### Task 2: Test harness and the gate's pure parts

**Files:**
- Create: `vitest.config.ts`, `playwright.config.ts`, `scripts/serve-dist.mjs`, `tests/site/helpers.ts`
- Create: `src/lib/work.ts`, `src/lib/rehype-clean.ts`
- Test: `tests/unit/work.test.ts`, `tests/unit/rehype-clean.test.ts`
- Modify: `package.json`, `.gitignore`

**Interfaces:**
- Produces, in `src/lib/work.ts`:
  - `type Status = 'placeholder' | 'draft' | 'published'`
  - `showDrafts(env: Record<string, string | undefined>): boolean` is true only when `env.SHOW_DRAFTS === '1'`
  - `isVisible(status: Status, drafts: boolean): boolean`
  - `sortWork<T extends { data: { featured: boolean; period: { start: string } } }>(entries: T[]): T[]` puts featured first, then `period.start` descending; returns a new array
  - `workLinks(dir: string, drafts: boolean, base: string): Record<string, { title: string; href: string }>` reads the frontmatter of every `*.md` in `dir` with js-yaml and returns the visible ones keyed by slug, `href` being `${base}/en/work/${slug}/`
- Produces, in `src/lib/rehype-clean.ts`:
  - `default function rehypeClean(options: { links: Record<string, { title: string; href: string }> }): (tree: import('hast').Root) => void`
- Produces, in `tests/site/helpers.ts`:
  - `ALWAYS: string[]` = `['/en/', '/en/creator/', '/en/about/', '/en/contact/', '/en/links/']`
  - `publishedSlugs(): string[]` and `allSlugs(): string[]`, read from `content/work/en/*.md`
  - `htmlFiles(dir: string): string[]`, every `.html` file under `dir`
  - `expectNoAxeViolations(page: Page): Promise<void>`
  - `transferKB(page: Page, url: string): Promise<number>`, the sum of response body bytes for one navigation, divided by 1024
- Produces npm scripts: `test` (`vitest run`), `build:base` (`SITE_URL=https://takumilbx.github.io SITE_BASE=/personal-website astro build --outDir dist-base`), `build:drafts` (`SHOW_DRAFTS=1 astro build --outDir dist-drafts`), `test:site` (`playwright test --trace off`)
- Produces `scripts/serve-dist.mjs`: `node scripts/serve-dist.mjs <dir> <port>` serves `<dir>` with Node's `http`, maps `/x/` to `/x/index.html`, sends a `Content-Type` by file extension (html, css, js, json, xml, txt, svg, png, jpg, webp, avif, woff2), and answers an unknown path with `<dir>/404.html` and status 404 (plain "Not found" when that file is missing).

- [ ] **Step 1: Install the tools**

```bash
npm i -D vitest @playwright/test @axe-core/playwright @types/hast
```

Add `dist-base/`, `dist-drafts/`, `test-results/`, `playwright-report/` to `.gitignore`. Add the four scripts above to `package.json`.

- [ ] **Step 2: Write the failing unit tests for the gate**

`tests/unit/work.test.ts`:

```ts
test('showDrafts is true only for "1"', () => {
  expect(showDrafts({})).toBe(false);
  expect(showDrafts({ SHOW_DRAFTS: 'true' })).toBe(false);
  expect(showDrafts({ SHOW_DRAFTS: '1' })).toBe(true);
});
test('isVisible', () => {
  expect(isVisible('published', false)).toBe(true);
  expect(isVisible('draft', false)).toBe(false);
  expect(isVisible('draft', true)).toBe(true);
  expect(isVisible('placeholder', true)).toBe(false);
});
test('sortWork: featured first, then newest', () => {
  const e = (slug: string, featured: boolean, start: string) => ({ slug, data: { featured, period: { start } } });
  const out = sortWork([e('a', false, '2025-05'), e('b', true, '2023-05'), e('c', true, '2024-12')]);
  expect(out.map((x) => x.slug)).toEqual(['c', 'b', 'a']);
});
test('workLinks lists only visible case studies', () => {
  // write two files into a temp dir: one status published (slug "p", title "P"), one draft (slug "d")
  expect(workLinks(dir, false, '/x')).toEqual({ p: { title: 'P', href: '/x/en/work/p/' } });
  expect(Object.keys(workLinks(dir, true, '')).sort()).toEqual(['d', 'p']);
});
test('the deploy workflow never shows drafts', () => {
  expect(readFileSync('.github/workflows/deploy.yml', 'utf8')).not.toContain('SHOW_DRAFTS');
});
```

- [ ] **Step 3: Write the failing unit tests for the Markdown clean-up**

`tests/unit/rehype-clean.test.ts`. Build hast trees by hand with a small `h(tag, ...children)` helper and compare after running `rehypeClean({ links: { p: { title: 'P', href: '/en/work/p/' } } })`:

```ts
test('removes comment nodes', ...);            // {type:'comment'} between two paragraphs is gone
test('removes raw nodes that are HTML comments', ...);
  // {type:'raw', value:'<!-- TODO owner: x -->'} is gone; a raw node 'a<!-- x -->b' keeps value 'ab'
test('drops a heading with nothing under it', ...);
  // h2 "A", p, h2 "B", (comment), h2 "C", p   ->   h2 "A", p, h2 "C", p
test('drops an empty heading at the end', ...); // h2 "A", p, h2 "B"  ->  h2 "A", p
test('keeps an h2 whose only content is an h3 section with text', ...);
test('links a Related item to a visible case study', ...);
  // ul > li > [code "p", text ": why"]  ->  li > [a href="/en/work/p/" "P", text ": why"]
test('removes a Related item that is not visible, then the empty list and its heading', ...);
  // h2 "Related", ul > li > [code "d", text ": why"]  ->  (nothing)
test('leaves inline code alone outside the first position of a list item', ...);
```

- [ ] **Step 4: Run them and watch them fail**

Run: `npm test`
Expected: FAIL, the modules do not exist.

- [ ] **Step 5: Implement `src/lib/work.ts` and `src/lib/rehype-clean.ts`**

`rehypeClean` works in three passes over the root's children, in this order: remove comments (both node kinds, at any depth); rewrite or remove list items whose first child is a `code` element holding only `[a-z0-9-]+`, then remove lists left with no items; remove headings that have no content before the next heading of the same or a higher level, repeating until nothing changes. Whitespace-only text nodes do not count as content.

- [ ] **Step 6: Run them and watch them pass**

Run: `npm test`
Expected: PASS, 13 tests.

- [ ] **Step 7: Write the site-test plumbing**

`playwright.config.ts`: `testDir: 'tests/site'`; `webServer.command: 'npm run build && npm run build:base && npm run build:drafts && node scripts/serve-dist.mjs dist 4321'`, `url: 'http://localhost:4321/en/'`, `timeout: 180000`, `reuseExistingServer: false`; `use.baseURL: 'http://localhost:4321'`; `use.launchOptions.executablePath: process.env.PW_CHROMIUM_PATH || undefined`; two projects, `phone` (`viewport` 390 by 844, `deviceScaleFactor` 2, `isMobile` true) and `desktop` (1440 by 900). Write `scripts/serve-dist.mjs` and `tests/site/helpers.ts` to the interfaces above.

- [ ] **Step 8: Commit**

```bash
git add package.json package-lock.json .gitignore vitest.config.ts playwright.config.ts scripts tests src/lib/work.ts src/lib/rehype-clean.ts
git commit -m "Add the test harness and the publishing gate helpers"
```

---

### Task 3: Close the gate on the live site

After this task the preview shows no draft, no owner note and no Work link. Push it as soon as it is green.

**Files:**
- Create: `content/site.yaml`, `src/lib/site.ts`, `src/lib/work-entries.ts`
- Test: `tests/unit/site.test.ts`, `tests/site/gate.spec.ts`
- Modify: `astro.config.mjs`, `src/pages/en/work/index.astro`, `src/pages/en/work/[slug].astro`, `src/pages/en/index.astro`, `src/pages/en/links.astro`, `src/layouts/Page.astro`, `src/components/home/HeroChrome.tsx` (props only), `.github/workflows/deploy.yml`

**Interfaces:**
- Consumes: Task 2's `work.ts`, `rehype-clean.ts`, helpers.
- Produces, in `src/lib/site.ts`:
  - `interface Link { label: string; href: string }`
  - `interface NavItem extends Link { key: 'work' | 'creator' | 'about' | 'contact' }`
  - `interface Site { name: string; nav: NavItem[]; social: Link[]; contact: { email: string }; latestVideo: string }`
  - `loadSite(): Site` reads `content/site.yaml`
  - `navItems(site: Site, hasWork: boolean): NavItem[]` drops the `work` item when `hasWork` is false
- Produces, in `src/lib/work-entries.ts`: `visibleWork(): Promise<CollectionEntry<'work'>[]>`, the collection filtered with `isVisible(status, showDrafts(process.env))` and ordered with `sortWork`.
- Produces `content/site.yaml`:

```yaml
name: "Takumi Oshiyama"
nav:
  - { key: work, label: "Work", href: "/en/work/" }
  - { key: creator, label: "Creator", href: "/en/creator/" }
  - { key: about, label: "About", href: "/en/about/" }
  - { key: contact, label: "Contact", href: "/en/contact/" }
social:
  - { label: "TikTok", href: "https://www.tiktok.com/@takumyi" }
  - { label: "Instagram", href: "https://www.instagram.com/takumyi" }
  - { label: "LinkedIn", href: "https://linkedin.com/in/takumioshiyama" }
contact:
  email: ""          # owner decision: leave empty until he says yes
latestVideo: ""      # a TikTok video address; empty hides the button on /links
```

- [ ] **Step 1: Write the failing unit test**

`tests/unit/site.test.ts`:

```ts
test('navItems hides Work when there is none', () => {
  const site = loadSite();
  expect(navItems(site, false).map((n) => n.key)).toEqual(['creator', 'about', 'contact']);
  expect(navItems(site, true).map((n) => n.key)).toEqual(['work', 'creator', 'about', 'contact']);
});
test('site.yaml ships with no email', () => { expect(loadSite().contact.email).toBe(''); });
```

- [ ] **Step 2: Write the failing site tests**

`tests/site/gate.spec.ts` (file-system tests; no page needed except where noted):

```ts
test('only published case studies are built', () => {
  for (const slug of allSlugs())
    expect(existsSync(`dist/en/work/${slug}/index.html`)).toBe(publishedSlugs().includes(slug));
  expect(existsSync('dist/en/work/index.html')).toBe(publishedSlugs().length > 0);
});
test('no owner note and no comment in any public page', () => {
  for (const f of htmlFiles('dist')) {
    const html = readFileSync(f, 'utf8');
    expect(html, f).not.toContain('TODO');
    expect(html, f).not.toContain('<!--');
    expect(html.toLowerCase(), f).not.toContain('awaiting the owner');
  }
});
test('the drafts build cleans all eleven case studies', () => {
  for (const slug of allSlugs()) {
    const html = readFileSync(`dist-drafts/en/work/${slug}/index.html`, 'utf8');
    expect(html).not.toContain('TODO');
    expect(html).not.toContain('<!--');
    expect(html).not.toMatch(/<h2[^>]*>[^<]*<\/h2>\s*(<h2|<\/div>)/);   // no heading left empty
    expect(html).not.toMatch(/<code>[a-z0-9-]+<\/code>:/);              // no raw slug in Related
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
  // crawl from /en/, follow same-origin hrefs, expect status 200 for each; expect at least 5 pages seen
});
```

- [ ] **Step 3: Run them and watch them fail**

Run: `npm test && PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:site`
Expected: FAIL. Eleven draft pages exist in `dist`, and pages contain `TODO`.

- [ ] **Step 4: Apply the gate**

- `astro.config.mjs`: add `markdown: { rehypePlugins: [[rehypeClean, { links: workLinks('content/work/en', showDrafts(process.env), base) }]] }`, where `base` is `(process.env.SITE_BASE || '').replace(/\/+$/, '')`.
- `work/[slug].astro` and `work/index.astro`: take their entries from `visibleWork()`. Remove both "draft" labels. When `visibleWork()` is empty, `work/index.astro` must produce no page: move it to `src/pages/en/work/[...index].astro` with `getStaticPaths` returning `[{ params: { index: undefined } }]` when there is work and `[]` when there is none.
- `en/index.astro`: build the project cards from `visibleWork()`; render the `Projects` section only when at least one card exists; a slug in `home.yaml` that is not visible is skipped, not an error.
- `Page.astro`, `en/index.astro`, `links.astro`: navigation and the Work button come from `navItems(loadSite(), work.length > 0)`. Pass the list to `HeroChrome` through its existing `nav` prop.

- [ ] **Step 5: Run everything and watch it pass**

Run: `npm test && PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:site`
Expected: PASS.

- [ ] **Step 6: Make the deploy depend on the tests and ship the tested build**

In `.github/workflows/deploy.yml`, replace the build step with: `npm ci`, `npm test`, `npx playwright install --with-deps chromium`, `npm run test:site`. Upload `dist-base` as the Pages artifact (it was built with `SITE_URL` and `SITE_BASE` by `build:base`). Remove the `env` block from the old build step.

- [ ] **Step 7: Commit and push**

```bash
git add -A content/site.yaml src tests astro.config.mjs .github/workflows/deploy.yml
git commit -m "Build only published case studies and strip owner notes"
git push -u origin claude/admiring-babbage-yiyhwg
```

Then confirm on the live preview that `/en/work/edsy-japan-market-entry/` answers 404.

---

### Task 4: Visual system, shared frame, Contact, 404, removed routes

**Files:**
- Create: `src/components/Header.astro`, `src/components/Footer.astro`, `src/pages/404.astro`
- Rewrite: `src/styles/global.css`, `src/layouts/Base.astro`, `src/layouts/Page.astro`, `src/pages/en/contact.astro`, `src/pages/index.astro`
- Delete: `src/pages/en/research.astro`, `writing.astro`, `cv.astro`, `now.astro`, `public/_redirects`
- Test: `tests/site/frame.spec.ts`
- Modify: `package.json`, `astro.config.mjs`, `src/pages/en/creator.astro` (its `maxWidth="max-w-6xl"` becomes `width="wide"`; nothing else)

**Interfaces:**
- Consumes: `loadSite`, `navItems`, `visibleWork`, `withBase`.
- Produces:
  - `Base.astro` props: `{ title: string; description: string; image?: string }`. It renders the head only: charset, viewport, title, description, canonical (`new URL(Astro.url.pathname, Astro.site)`), noindex when the site address contains `github.io`, icons, Open Graph and Twitter tags, and imports `global.css`.
  - `Page.astro` props: `{ title: string; description: string; heading?: string | false; width?: 'reading' | 'wide'; frame?: boolean }`. `title` becomes `${title} · Takumi Oshiyama` except when it already equals the site name. `width` maps to `max-w-3xl` and `max-w-6xl`. `frame={false}` omits header and footer. It renders `<Header />`, `<main>` with one `<h1>` (`heading ?? title`), a slot, `<Footer />`. With `heading={false}` it renders no `h1` and the page supplies its own.
  - CSS classes for all pages: `.label` (12 px uppercase secondary), `.rule` (hairline), `.prose` (rendered Markdown), `.fade-up` (the one entrance animation).
  - Tailwind theme tokens: `--color-ink`, `--color-cream`, `--color-muted` (the solid colour equal to cream at 65% over ink), `--color-rule` (cream at 15%).

- [ ] **Step 1: Write the failing site tests**

`tests/site/frame.spec.ts`, run for `/en/contact/`, `/en/about/` and a missing address:

```ts
test('one main, one h1, canonical, description', ...);
test('header shows the name and the nav from site.yaml', async ({ page }) => {
  await page.goto('/en/contact/');
  await expect(page.locator('header a').first()).toHaveText('Takumi Oshiyama');
  const labels = await page.locator('header nav a').allTextContents();
  expect(labels).toEqual(publishedSlugs().length ? ['Work', 'Creator', 'About', 'Contact'] : ['Creator', 'About', 'Contact']);
});
test('no menu button', ...);                    // page.locator('button') count is 0
test('footer shows the name, the build year and three social links', ...);
test('fonts are self-hosted', ...);             // no request whose URL contains "fonts.googleapis" or "fonts.gstatic"; document.fonts has a face named "Hanken Grotesk Variable"
test('links show a visible focus ring', ...);   // Tab once; outline-style solid, outline-width 2px
test('contact shows no email link while site.yaml has none', ...);  // a[href^="mailto:"] count is 0
test('removed routes are gone', ...);           // /en/research/, /en/writing/, /en/cv/, /en/now/ answer 404
test('the 404 page uses the frame', ...);       // GET /en/nope/ -> status 404, h1 "Page not found", a link to /en/
test('the root redirects with no delay', ...);  // dist/index.html contains 'http-equiv="refresh" content="0;'
test('text is visible with JavaScript off', ...);
  // context with javaScriptEnabled false; after 1 s every h1, h2, p, li and a with text has an effective opacity of at least 0.6
test('no animation runs under reduced motion', ...); // reducedMotion 'reduce'; document.getAnimations().length is 0
test('no axe violations', ...);                 // expectNoAxeViolations on /en/contact/ and the 404 page
```

- [ ] **Step 2: Run them and watch them fail**

Run: `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:site -- frame`
Expected: FAIL.

- [ ] **Step 3: Install the fonts and rewrite `global.css`**

```bash
npm i @fontsource-variable/hanken-grotesk @fontsource-variable/noto-sans-thai
```

Import both packages at the top of `global.css`. `--font-sans: "Hanken Grotesk Variable", "Noto Sans Thai Variable", "Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", system-ui, sans-serif`. Body 17 px, line height 1.7, weight 400. `a:focus-visible { outline: 2px solid var(--color-cream); outline-offset: 3px }`. `.fade-up` is 600 ms, `both`, and is wrapped in `@media (prefers-reduced-motion: no-preference)`. Add `@view-transition { navigation: auto; }` inside the same media query. Remove the grain, the marquee and every other keyframe.

- [ ] **Step 4: Write the frame and the three small pages**

- `Header.astro`: the name linking to `/en/`; `<nav aria-label="Site">` from `navItems`. Below 640 px the nav is a second row under the name.
- `Footer.astro`: `${site.name}, ${new Date().getFullYear()}` and the social links (`target="_blank" rel="noopener"`).
- `contact.astro` copy, marked `default` where it is read from YAML is not needed here, keep it in the page: "Research collaboration, speaking, or brand work. The quickest route is a direct message on Instagram or TikTok, or a note on LinkedIn." Then the social links. When `site.contact.email` is set, add a `mailto:` link showing the address.
- `404.astro`: `<Page title="Page not found" description="This page does not exist.">` with one link, "Back to the start", to `/en/`.
- `src/pages/index.astro`: a bare document with `<meta http-equiv="refresh" content="0;url=...">` pointing at `withBase('/en/')`, a canonical link to it, noindex, and a plain link in the body. Set `i18n.routing.redirectToDefaultLocale` to `false` in `astro.config.mjs` so Astro does not generate its own two-second redirect.
- `astro.config.mjs`: set `site` to `process.env.SITE_URL || 'http://localhost:4321'`, so the canonical link always has an origin to build on.

- [ ] **Step 5: Run them and watch them pass**

Run: `npm run check && PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:site`
Expected: PASS. The home page and the Creator page still use their old components and must still build.

- [ ] **Step 6: Commit**

```bash
git add -A src public package.json package-lock.json astro.config.mjs tests
git commit -m "Add the shared frame, self-hosted fonts, Contact and 404; remove stub pages"
```

Do not push between this commit and the end of Task 6. The old home page has lost its styles and would deploy looking broken.

---

### Task 5: About

**Files:**
- Create: `content/pages/en/about.yaml`, `src/lib/timeline.ts`
- Rewrite: `src/pages/en/about.astro`
- Test: `tests/unit/timeline.test.ts`, `tests/site/about.spec.ts`

**Interfaces:**
- Consumes: `Page.astro`, `readYaml`, `visibleWork`, `withBase`.
- Produces, in `src/lib/timeline.ts`:
  - `interface TimelineEntry { date: string; title: string; description: string; location: string; link: string }`
  - `interface TimelineRow { year: string; title: string; description: string; location: string; href: string | null }`
  - `timelineRows(entries: TimelineEntry[], visibleSlugs: Set<string>): TimelineRow[]` keeps file order; skips an entry whose `date` does not match `/^\d{4}(-\d{2})?$/`; `year` is the first four characters; `href` is the link itself when it starts with `http`, `/en/work/<slug>/` when the link is a visible slug, otherwise `null`.
- Produces `content/pages/en/about.yaml` with keys `opening` (string), `work.heading` (string), `work.items` (list of `{ name, description }`). Copy the values character for character from `about.paragraph`, `services.heading` and `services.items` in `content/pages/en/home.yaml`. Do not remove them from `home.yaml` yet; Task 6 does.

- [ ] **Step 1: Write the failing unit test**

```ts
test('timelineRows', () => {
  const rows = timelineRows([
    { date: 'TODO', title: 'skip me', description: '', location: 'TH', link: '' },
    { date: '2025-12', title: 'A', description: 'a', location: 'TH', link: 'pub' },
    { date: '2025', title: 'B', description: 'b', location: 'JP', link: 'draft' },
    { date: '2024-12', title: 'C', description: 'c', location: 'INTL', link: 'https://example.org/x' },
  ], new Set(['pub']));
  expect(rows.map((r) => [r.year, r.title, r.href])).toEqual([
    ['2025', 'A', '/en/work/pub/'], ['2025', 'B', null], ['2024', 'C', 'https://example.org/x'],
  ]);
});
```

- [ ] **Step 2: Write the failing site test**

```ts
test('About shows the opening, the work items and the timeline', async ({ page }) => {
  await page.goto('/en/about/');
  await expect(page.locator('main')).toContainText('Education is my main focus, and I work on it from many aspects.');
  await expect(page.getByRole('heading', { name: 'งาน 仕事 Work' })).toBeVisible();
  await expect(page.locator('main')).toContainText('Business development');
  await expect(page.locator('main')).toContainText('Begins MA at the University of Tokyo');
  await expect(page.locator('main')).not.toContainText('Being written');
  await expect(page.locator('main')).not.toContainText('TODO');
});
test('About carries Person structured data', ...);
  // one script[type="application/ld+json"]; parsed: "@type" "Person", name "Takumi Oshiyama", sameAs has the three social addresses
test('no axe violations on About', ...);
```

- [ ] **Step 3: Run them and watch them fail**

Run: `npm test && PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:site -- about`

- [ ] **Step 4: Implement `timeline.ts` and `about.astro`**

Sections in order: the opening paragraph; `<h2>` with `work.heading`, each word wrapped in a `<span>` with `lang="th"` or `lang="ja"` when it is in that script; the three items; `<h2>Timeline</h2>` and a list with year, location, title (a link when `href` is set) and description; links to LinkedIn and Contact. The JSON-LD script is data, not code, and is allowed.

- [ ] **Step 5: Run them and watch them pass**

Run: `npm test && PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:site`

- [ ] **Step 6: Commit**

```bash
git add content/pages/en/about.yaml src/lib/timeline.ts src/pages/en/about.astro tests
git commit -m "Build the About page from the owner's paragraph, work items and timeline"
```

---

### Task 6: Image pipeline, Home, Links

**Files:**
- Create: `src/lib/images.ts`
- Move: `public/images/{home,media,work}/**` to `src/assets/images/{home,media,work}/**` with `git mv`
- Create: `content/pages/en/creator.yaml` with one key, `stills`: the 18 `{ src, alt }` pairs of the `media` list in the old `home.yaml`, alt text unchanged, `src` rewritten from `/images/media/01.jpg` to `media/01.jpg`. Task 8 adds the other keys.
- Rewrite: `content/pages/en/home.yaml`, `src/pages/en/index.astro`, `src/pages/en/links.astro`, `src/lib/content.ts`
- Delete: `src/components/home/`, `src/components/ui/`, `public/placeholders/`
- Test: `tests/unit/images.test.ts`, `tests/site/home.spec.ts`, `tests/site/links.spec.ts`

**Interfaces:**
- Consumes: `Page.astro`, `Base.astro`, `loadSite`, `navItems`, `visibleWork`.
- Produces, in `src/lib/images.ts`:
  - `pick<T>(map: Record<string, T>, path: string): T` throws `Error("Image not found: src/assets/images/" + path)` when the key is missing
  - `image(path: string): ImageMetadata` and `optionalImage(path: string): ImageMetadata | null`. `path` is relative to `src/assets/images`, for example `home/portrait.png`. Both read one eager `import.meta.glob` over `../assets/images/**/*.{jpg,jpeg,png,webp,avif}`.
- Produces `content/pages/en/home.yaml`:

```yaml
title: "Takumi Oshiyama"
description: "Takumi Oshiyama: education researcher working between Thailand and Japan, and the creator behind @takumyi."
lines:                                   # default: the September footer lines
  - "Education researcher"
  - "Creator behind @takumyi"
  - "Between Bangkok and Tokyo"
  - "Master's student, The University of Tokyo"
hero:
  background: "home/hero-background.jpg"
  portrait: "home/portrait.png"
  portraitAlt: "Portrait of Takumi Oshiyama"
doors:
  - { key: work, line: "Case studies from policy, research and EdTech." }                        # default
  - { key: creator, line: "I want to make hard facts about Japan accessible to Thai people." }   # his sentence
  - { key: about, line: "Education is my main focus, and I work on it from many aspects." }      # his sentence
```

- `src/lib/content.ts` keeps `readYaml` only; `HomeContent`, `mapHomeUrls` and its `Link` type go.

- [ ] **Step 1: Write the failing unit test**

```ts
test('pick returns the entry or names the missing file', () => {
  expect(pick({ 'a/b.jpg': 1 }, 'a/b.jpg')).toBe(1);
  expect(() => pick({}, 'a/typo.jpg')).toThrow('Image not found: src/assets/images/a/typo.jpg');
});
```

- [ ] **Step 2: Write the failing site tests**

`tests/site/home.spec.ts`:

```ts
test('the name is static text and fully visible', async ({ page }) => {
  await page.goto('/en/');
  const h1 = page.locator('h1');
  await expect(h1).toHaveText('Takumi Oshiyama');
  const box = await h1.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
});
test('the doors match what exists', ...);
  // links inside [data-doors] have labels ['Creator','About'], plus 'Work' first when something is published; each has one line of text under it
test('desktop: the whole page fits one screen', ...);   // desktop project only: document.documentElement.scrollHeight <= 900
test('phone: the hero photo fills the first screen', ...);
  // phone project only: the box of [data-hero-photo] is at least 390 wide and 600 tall
test('the identity lines do not overlap the portrait on a phone', ...);
  // phone only: bounding boxes of [data-lines] and [data-portrait] do not intersect
test('images are optimised', ...);
  // every <img> has width and height attributes; every image response is image/avif or image/webp
test('no script ships', ...);                           // no <script> with a src; no astro-island element
test('home transfers at most 500 KB on a phone', ...);  // phone only: expect(await transferKB(page, '/en/')).toBeLessThanOrEqual(500)
test('no axe violations on Home', ...);
```

`tests/site/links.spec.ts`:

```ts
test('buttons', ...);
  // labels in order: 'TikTok', 'Creator', ('Work' when published), 'Instagram', 'LinkedIn', 'Contact'; no 'Latest video' while site.yaml has none; every button at least 48 px tall
test('no header and no footer', ...);
test('links transfers at most 150 KB on a phone', ...);
test('no axe violations on Links', ...);
```

- [ ] **Step 3: Run them and watch them fail**

Run: `npm test && PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:site -- home links`

- [ ] **Step 4: Move the images and implement**

- `git mv` the three image folders. `public/images/icon.png` and `public/images/social.jpg` stay where they are.
- Home: `<Page title="Takumi Oshiyama" description=... width="wide" heading={false}>`; the page renders the name as its own `h1` inside the hero. Portrait and background use `<Picture>` from `astro:assets` with `formats={['avif', 'webp']}`, `loading="eager"`, `fetchpriority="high"`; background widths `[800, 1280, 1920, 2560]`, portrait widths `[480, 800, 1200]`. Mark the background photo `data-hero-photo`, the lines block `data-lines`, the portrait `data-portrait`, the doors block `data-doors`. Door labels and addresses come from `navItems` by `key`; a door whose key is not in the navigation is not rendered.
- Links: `<Page frame={false} heading={false} ...>` with the name as its own `h1`; avatar from the portrait at widths `[192, 384]`, displayed at 96 px; the line under the name is `home.lines[0] · home.lines[1]`.
- Delete the old home and ui components.

- [ ] **Step 5: Run them and watch them pass**

Run: `npm run check && npm test && PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:site`

- [ ] **Step 6: Look at it**

Take screenshots of `/en/` and `/en/links/` at 390 by 844 and 1440 by 900 and read them. The name, portrait and lines must be legible over the photo; if the lines are hard to read on the photo, darken the photo's overlay, do not shrink the text.

- [ ] **Step 7: Commit**

```bash
git add -A src public content tests
git commit -m "Rebuild Home and Links on the image pipeline; remove the old home components"
```

---

### Task 7: Work index and case study

**Files:**
- Rewrite: `src/pages/en/work/[...index].astro`, `src/pages/en/work/[slug].astro`
- Test: `tests/site/work.spec.ts`

**Interfaces:**
- Consumes: `visibleWork`, `optionalImage`, `Page.astro`.
- Produces: case-study images are read by convention from `src/assets/images/work/<slug>/1.jpg`, `2.jpg`, `3.jpg`; each is optional.

- [ ] **Step 1: Write the failing site tests**

These run against the drafts build so they exercise real content. Add a second server to `playwright.config.ts` (`node scripts/serve-dist.mjs dist-drafts 4323`) and use absolute addresses on port 4323.

```ts
test('index lists all eleven, featured first', ...);
  // 11 list items; the first three hrefs are the featured slugs; an item with images shows a cover <img>, one without shows none
test('a case study with images shows three', ...);       // /en/work/bangkok-education-policy-map/: 3 <img> in main, each with a non-empty alt
test('a case study without images shows none and no empty box', ...);
  // /en/work/hin-lad-nai/: 0 <img> in main; no <figure> and no element with data-gallery
test('Related items are links with titles', ...);
  // on bangkok-education-policy-map: a link whose text is "A national scholarship database that showed who gets left out" pointing at /en/work/scholarship-database-eef/
test('no draft label', ...);                              // main does not contain "draft"
test('no axe violations', ...);                           // index and two case studies
```

- [ ] **Step 2: Run them and watch them fail**

Run: `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:site -- work`

- [ ] **Step 3: Implement**

Index entry: cover (image 1 at widths `[320, 640]`, lazy) when it exists; `.label` line with type, organisation and period; title as the link; headline number. Case study: `.label` meta line; `h1` title; headline number at `clamp(3rem, 9vw, 7.5rem)`; summary; a gallery wrapper only when at least one image exists, images at widths `[640, 1024, 1600]`, lazy, alt text `${title}, photo ${n}`; `<div class="prose"><Content /></div>`; external links; "All work".

- [ ] **Step 4: Run them and watch them pass**

Run: `npm run check && PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:site`

- [ ] **Step 5: Commit**

```bash
git add -A src tests playwright.config.ts
git commit -m "Rebuild the Work index and case-study pages"
```

---

### Task 8: Creator, and removing React

**Files:**
- Modify: `content/pages/en/creator.yaml` (Task 6 created it with `stills`)
- Rewrite: `src/pages/en/creator.astro`
- Delete: `src/components/creator/`
- Test: `tests/site/creator.spec.ts`
- Modify: `astro.config.mjs`, `package.json`, `tsconfig.json`, `content/README.md`

**Interfaces:**
- Consumes: `readYaml`, `optionalImage`, `image`, `Page.astro`.
- Adds to `content/pages/en/creator.yaml` the keys:
  - `intro`: the paragraph now in `creator.astro`, his words. Two edits only: each em-dash becomes a comma, and the sentence "66.9K followers and 1.9M likes." is removed. Add the comment `# owner's paragraph; punctuation edits only, 2026-12-18`.
  - `genres`: three items `{ name, description }`, the names exactly `J-Music`, `Anime`, `Japanese Studies` (they must equal the `genre` values in `videos.yaml`); descriptions moved from the "Pillars" cards with em-dashes turned into commas.
  - `production`: the sentence "Over 10 years of visual storytelling for international organizations, tech startups, and youth initiatives."
- Produces: a video thumbnail is read by convention from `src/assets/images/videos/<video id>.jpg` and is optional. Document this in `content/README.md` under "How to add things".

- [ ] **Step 1: Write the failing site tests**

```ts
test('figures carry their date and come from the data file', async ({ page }) => {
  await page.goto('/en/creator/');
  const figures = page.locator('[data-figures]');
  await expect(figures).toContainText('66.9K');
  await expect(figures).toContainText('1.9M');
  await expect(figures).toContainText('As of April 2026');
});
test('no figure in running text', ...);       // [data-intro] contains neither "66.9K" nor "1.9M"
test('videos are grouped under the three genres', ...);
  // three h3 headings in order J-Music, Anime, Japanese Studies with 5, 2 and 3 cards
test('every video card links to its TikTok address in a new tab', ...);
  // 10 links matching https://www.tiktok.com/@takumyi/video/\d+ with target _blank and rel noopener
test('a video without a thumbnail is a text card', ...);
  // for each card: an <img> exists only if src/assets/images/videos/<id>.jpg exists; the card always shows title and likes
test('nothing is fetched from TikTok', ...);  // no request to a tiktok.com host while loading the page
test('18 production stills, lazy, with alt text', ...);
test('one visual system', ...);
  // no element in main has a computed font-family containing "serif" (other than sans-serif) or "mono"; no computed colour equals rgb(200, 160, 106)
test('no em-dash on the page', ...);          // main's text does not contain "—"
test('no script ships and no axe violations', ...);
```

- [ ] **Step 2: Run them and watch them fail**

Run: `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:site -- creator`

- [ ] **Step 3: Implement the page**

Sections in order: `h1` "@takumyi" and the bio line from `creator-stats.yaml`; the intro (`data-intro`); the figures row (`data-figures`): followers, likes, video count, format length, then "As of " plus `asOf` formatted as month and year; `<h2>Selected videos</h2>` with one `<h3>` per genre and its cards (thumbnail when present at widths `[240, 480]`, title, tag, likes); `<h2>Collaborations</h2>`, the `production` sentence, the list from `collabs.yaml` (brand, campaign, date, deliverables, result, link when `url` is set), then the stills grid at widths `[320, 640]`; a link to Contact reading "Contact". No carousel, no filter, no auto-scroll.

- [ ] **Step 4: Remove React**

```bash
npm rm react react-dom @astrojs/react framer-motion lucide-react @types/react @types/react-dom
```

Remove the `react()` integration from `astro.config.mjs` and the `jsx` and `jsxImportSource` lines from `tsconfig.json`. Delete `src/components/creator/`.

- [ ] **Step 5: Run everything and watch it pass**

Run: `npm run check && npm test && PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:site`
Expected: PASS. `ls dist/_astro/*.js` finds nothing.

- [ ] **Step 6: Commit**

```bash
git add -A src content tests package.json package-lock.json astro.config.mjs tsconfig.json
git commit -m "Rebuild the Creator page from data and remove React"
```

---

### Task 9: Search files, base path, whole-site sweep

**Files:**
- Create: `src/pages/robots.txt.ts`
- Test: `tests/site/sweep.spec.ts`
- Modify: `astro.config.mjs`, `package.json`

**Interfaces:**
- Consumes: all pages, the three builds.

- [ ] **Step 1: Write the failing tests**

```ts
test('sitemap lists the public pages', ...);
  // dist/sitemap-index.xml exists; the sitemap it names holds every ALWAYS route and no /en/work/ address unless one is published
test('robots.txt blocks the preview and allows a real domain', ...);
  // dist-base/robots.txt contains "Disallow: /"; dist/robots.txt (no SITE_URL) contains "Allow: /"
test('the Pages build keeps every path under its base', ...);
  // for every html file in dist-base: each href, src and srcset address that starts with "/" starts with "/personal-website/"
test('the Pages build is noindex', ...);       // every html file in dist-base has <meta name="robots" content="noindex">
test('no page scrolls sideways at 390 or 320 px', ...);
  // every ALWAYS route on port 4321 and every case study on port 4323: scrollWidth <= clientWidth at both widths
test('text is visible with JavaScript off, on every route', ...);
test('no animation under reduced motion, on every route', ...);
test('no axe violations, on every route and every case study', ...);
test('no page ships a script file', ...);      // no .js file under dist/_astro
```

- [ ] **Step 2: Run them and watch them fail**

Run: `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:site -- sweep`

- [ ] **Step 3: Implement**

`npm i @astrojs/sitemap`; add `sitemap()` to the integrations (`site` already has a value from Task 4, so the sitemap generates without a domain). `robots.txt.ts` is a static endpoint: when `import.meta.env.SITE` contains `github.io` it returns `User-agent: *\nDisallow: /\n`, otherwise `User-agent: *\nAllow: /\nSitemap: <site>/sitemap-index.xml\n`. Fix whatever the sweep finds in the pages themselves.

- [ ] **Step 4: Run everything and watch it pass**

Run: `npm run check && npm test && PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:site`

- [ ] **Step 5: Run Lighthouse by hand**

```bash
node scripts/serve-dist.mjs dist 4321 &
npx lighthouse http://localhost:4321/en/ --form-factor=mobile --only-categories=performance,accessibility --chrome-flags="--headless --no-sandbox" --quiet --output=json --output-path=/tmp/lh-home.json
npx lighthouse http://localhost:4321/en/links/ --form-factor=mobile --only-categories=performance,accessibility --chrome-flags="--headless --no-sandbox" --quiet --output=json --output-path=/tmp/lh-links.json
```

Set `CHROME_PATH` to the installed Chromium first. Expected: performance 90 or above on both. September's figures were 74 and 77. If either is under 90, fix the largest image first, then re-run. Stop the server by its process id afterwards.

- [ ] **Step 6: Commit and push**

```bash
git add -A src tests package.json package-lock.json astro.config.mjs
git commit -m "Add sitemap and robots, and sweep every page for layout and accessibility"
git push
```

---

### Task 10: Documents and handover

**Files:**
- Rewrite: `README.md`, `docs/checklist.md`, `docs/roadmap.md`, `content/README.md`
- Modify: `docs/site-structure.md`, `docs/landing-page-brief.md`

- [ ] **Step 1: Update the documents**

- `README.md`: the stack without React; the commands including `npm test`, `npm run test:site` and `SHOW_DRAFTS=1 npm run dev`; where things are; how a case study becomes public (set `status: published`).
- `content/README.md`: the new files (`site.yaml`, `about.yaml`, `creator.yaml`), the image folders under `src/assets/images/`, the thumbnail convention, the publishing rule.
- `docs/checklist.md`: replace with the owner's list from section 8 of the spec, in that order, as tick boxes, each with the file to edit.
- `docs/roadmap.md`: a short status dated today, what the rebuild changed, what remains (the spec's non-goals).
- `docs/site-structure.md`: add rows to the decision log for 2026-12-18 (design B chosen by the owner; no client-side JavaScript, Work hidden until something is published, deploy trigger narrowed: builder's calls). Add one line at the top of `docs/landing-page-brief.md`: "Superseded on 2026-12-18 by `docs/superpowers/specs/2026-12-18-site-rebuild-design.md`."

- [ ] **Step 2: Final check**

Run: `npm run check && npm test && PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:site`
Expected: PASS.

- [ ] **Step 3: Commit and push**

```bash
git add README.md content/README.md docs
git commit -m "Bring the documents up to date with the rebuild"
git push
```

- [ ] **Step 4: Check the live preview**

After the deploy finishes, open the preview on a 390 px viewport and confirm: Home, Creator, About, Contact and Links load; `/en/work/` answers 404 while nothing is published; the page source of Home contains no `TODO`.

- [ ] **Step 5: Hand over to the owner**

Tell him what is live, list the seven owner decisions from the spec, and ask whether to open the pull request into `main`. Open it only on a yes.
