# personal-website

Personal site for Takumi Oshiyama: education research and Thailand and Japan work on one side, the @takumyi channel on the other.

It is a static site. Astro 7 builds it, Tailwind CSS 4 styles it, TypeScript holds the logic. Content is Markdown and YAML in `content/`. The finished site sends no JavaScript to the visitor. Fonts (Hanken Grotesk and Noto Sans Thai) are served from the site itself. Tests: Vitest for the logic, Playwright with axe-core for the built pages.

## Running it

Install once, then use these commands from the repository folder.

```
npm install
npm run dev             # edit and see changes at http://localhost:4321/en/
npm run build           # the public site, written to dist/
npm run preview         # serve what is in dist/
npm run check           # type-check
npm test                # unit tests (Vitest), a few seconds
npm run test:site       # builds three versions of the site and tests the pages (Playwright), a few minutes
SHOW_DRAFTS=1 npm run dev     # include draft case studies, for your own review
```

`npm run test:site` needs a browser. If it fails to start one, run `npx playwright install chromium` once on your own computer. In the cloud workspace a browser is already installed: run `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:site`. It serves the built site on ports 4321 and 4323, so it will not start while `npm run dev` (which also uses 4321) is running: stop that first.

`SHOW_DRAFTS=1` works only on your own computer. Never set it in `.github/workflows/`. It would put unreviewed case studies on the public site.

## How a case study becomes public

A case study in `content/work/en/` is public only when its frontmatter (the block between the two `---` lines at the top of the file) says `status: published`. `draft` and `placeholder` are never built by a deploy. All eleven are `draft` today, so the site has no Work section yet. When the first one is published, the Work page, the Work link in the navigation, the Work door on Home and the Work button on Links all appear by themselves. HTML comments in a case study (the `TODO owner` notes) are removed from the page, and a heading with nothing under it is left out. A note left open (a `<!--` with no `-->`) in a case study the build shows stops the build with a message naming the file and line. See [`content/README.md`](content/README.md).

## Deploying

`.github/workflows/deploy.yml` runs on a push to `main` and by hand from the Actions tab. It runs `npm test` and `npm run test:site`, and only if both pass does it publish the base-path build (`dist-base`) to GitHub Pages at https://takumilbx.github.io/personal-website/. That address is a preview: every page carries `noindex` and `robots.txt` disallows everything while the address contains `github.io`.

`.github/workflows/test.yml` runs on every pull request into `main`. It runs `npm run check`, `npm test` and `npm run test:site` and publishes nothing, so a problem shows on the pull request before it is merged.

The address is not set in the workflow. The `build:base` script in `package.json` sets both `SITE_URL` (`https://takumilbx.github.io`) and `SITE_BASE` (`/personal-website`) and writes the build to `dist-base`. `npm run test:site` runs that script (through `playwright.config.ts`), and the workflow uploads the `dist-base` folder it produces. Moving to a custom domain means editing that script: set `SITE_URL` to the domain and remove `SITE_BASE`. Once the address no longer contains `github.io`, the pages stop carrying `noindex` and `robots.txt` allows indexing and names the sitemap. The root page (`/`) keeps `noindex` always: it only forwards to `/en/`. The tests also pin the preview address, so the same change means updating them: `BASE` and the `https://takumilbx.github.io` lines in `tests/site/sweep.spec.ts`, and the `/personal-website/en/` line in `tests/site/frame.spec.ts`. Pages must be enabled once in the repository settings with "GitHub Actions" as the source.

## Where things are

- `content/` is everything the site says, as Markdown and YAML. Start with [`content/README.md`](content/README.md). Site-wide settings are in `content/site.yaml`; each page's copy is in `content/pages/en/`; case studies are `content/work/en/*.md`.
- `src/` is the code. `src/pages/` has the routes, `src/layouts/` and `src/components/` the shared frame, `src/lib/` the small helpers (publishing gate, navigation, images, timeline), `src/styles/global.css` the colours, type and motion, and `src/assets/images/` every photograph.
- `public/` holds only the favicon, the app icon and the social preview image.
- `tests/unit/` holds the Vitest tests and `tests/site/` the Playwright tests.
- `docs/`:
  - [`checklist.md`](docs/checklist.md): the owner's list of decisions and files, with tick boxes.
  - [`roadmap.md`](docs/roadmap.md): status, what the rebuild changed, what remains.
  - [`site-structure.md`](docs/site-structure.md): audiences, content model, hosting, decision log.
  - [`copy-style.md`](docs/copy-style.md): how the site's copy is written.
  - [`landing-page-brief.md`](docs/landing-page-brief.md): the September home page brief, now superseded.
  - [`case-study-candidates.md`](docs/case-study-candidates.md): the eleven case studies and what each needs.
  - [`design-directions.md`](docs/design-directions.md), [`design-preview.html`](docs/design-preview.html) and [`design-exploration/`](docs/design-exploration/README.md): design research from September.
  - `superpowers/`: the rebuild's design and plan, in `superpowers/specs/2026-12-18-site-rebuild-design.md`.
- `.claude/skills/` holds vendored third-party skills used by the coding assistant; see [its README](.claude/skills/README.md).
