# Roadmap

Status: 2026-12-18. The rebuild is finished and tested. This file says what changed and what remains. The owner's list is `docs/checklist.md`; the design is `docs/superpowers/specs/2026-12-18-site-rebuild-design.md`.

## What the rebuild changed

- **One branch.** The two earlier branches were merged into one working branch, and that branch was merged into `main` on 18 December 2026. The site now builds and deploys from `main` only.
- **A publishing gate.** A case study is public only with `status: published`. All eleven are `draft`, so the site has no Work section yet. Owner notes (HTML comments) never reach the page, and a heading with nothing under it is left out.
- **One visual system.** Ink and cream, one secondary text colour, Hanken Grotesk and Noto Sans Thai at two weights, one centred column. The marquee, cursor portrait, scroll effects and grain overlay are gone.
- **No client-side JavaScript.** React, Framer Motion and Lucide are removed. All text shows with JavaScript off, and motion stops under reduced motion.
- **An image pipeline.** Every photograph is in `src/assets/images/` and goes through Astro, which writes AVIF and WebP at several widths with dimensions set.
- **Real pages.** Home, Creator, About, Contact and Links are built from `content/`. The Research, Writing, CV and Now routes are removed until there is content for them.
- **Tests run before every deploy.** `.github/workflows/deploy.yml` runs the unit tests and the site tests, and publishes the base-path build only if both pass. It runs on `main`, on the working branch and by hand.
- **Sitemap and robots.** `sitemap-index.xml` and `robots.txt` are generated. While the address contains `github.io`, every page is `noindex` and `robots.txt` disallows everything.

## Measured

The tests enforce these on every run (390 by 844 phone, device scale 2): Home transfers at most 500 KB and Links at most 150 KB. Every built page has zero axe-core accessibility violations. No page scrolls sideways at 390 px. Lighthouse was run on 18 December 2026, mobile, on the built site: performance 100 on Home, Links, Creator and About (the design's target is 90 or above).

## What remains

Not built, by decision (design section 3):

- Thai and Japanese pages. The `/en/` prefix and the placeholder files stay so they can be added without changing addresses.
- Research, Writing, CV and Now pages. Their shells stay in `content/`.
- A contact form, analytics, a custom domain, a change of host.
- Filters on the Work index (at most eleven entries).
- A media-kit PDF and a CV PDF.
- Rewriting the case studies. Their text is the owner's to review.

Owner decisions, each with its file in `docs/checklist.md`: which case studies to publish; the `default` lines; a public email address; video thumbnails; fresh Creator figures; domain, hosting, analytics and the YouTube and X links; deleting the two old branches after the merge.

Later work for a developer, once the owner decides: wire the domain (edit the `build:base` script in `package.json`: set `SITE_URL` to the domain, remove `SITE_BASE`), run Lighthouse on Home and Links, add `th` and `ja` to `src/content.config.ts` when their first file is published.
