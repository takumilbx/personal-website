# Site rebuild: design

Date: 2026-12-18
Owner: Takumi Oshiyama
Status: approach and design approved by the owner in chat on 2026-12-18 ("Use your proposal"). Everything marked "builder's call" below was decided by the builder and is the owner's to overrule.
Source of the findings: the audit of 2026-12-18 (Notion, Documents, "Personal website audit (18 Dec 2026)").

## 1. Intent

The site has one job, unchanged from `docs/site-structure.md`: a stranger understands who Takumi is in thirty seconds, then goes deeper in the direction they came for. Most visitors arrive on a phone from the TikTok or Instagram bio.

The September build does not do that job yet. The audit found:

- The code lives on two unmerged branches; `main` is empty.
- The public preview ships 45 owner TODO notes in its HTML and all 11 case studies as drafts, before the confidentiality checks are answered.
- The phone home page is broken (hero photo, overlapping cards) and weighs 3.6 MB.
- Five of ten section pages are one-line stubs.
- Three visual styles coexist.

The rebuild keeps the content and replaces the presentation.

## 2. Goals

1. One branch holds everything. It reaches `main` through a pull request.
2. Nothing unreviewed is public: no draft case study is built, no TODO note reaches the HTML.
3. One visual system on every page.
4. Phone first: the home page transfers at most 500 KB on a 390 px phone, the links page at most 150 KB, and Lighthouse mobile performance is 90 or above on both.
5. Every page in the navigation is real. No "Being written".
6. All text is readable with JavaScript switched off.
7. No WCAG AA contrast failures and no axe-core violations on any page.

## 3. Non-goals

- Thai and Japanese pages. The `/en/` prefix, the i18n config and the placeholder files stay so they can be added later without changing addresses.
- Research, Writing, CV and Now pages. Their content shells stay in `content/`; the routes are removed until there is content.
- A contact form, analytics, a custom domain, a host change. These stay owner decisions for after the rebuild.
- Filters on the Work index. There are at most 11 entries.
- A media-kit PDF, a CV PDF.
- Rewriting the case studies. Their text is the owner's to review.

## 4. Anti-goals

The rebuild has failed, even if it works, if any of these is true:

- Copy reads as AI. `docs/copy-style.md` governs every line: his own sentences, plain words, no aphorisms, no em-dashes, translation never a lead role.
- A draft or an owner note becomes public again.
- The home page needs scrolling through animation to find out who he is.
- A number is shown without its date, or estimated.

## 5. Constraints

- Stack stays Astro 7, Tailwind CSS 4, TypeScript, static output. Content stays Markdown and YAML in `content/`.
- The preview stays on GitHub Pages under the base path `/personal-website`, marked noindex. The same build must work at a domain root. Every internal link and asset goes through `withBase()` or Astro's asset pipeline.
- The repository is public. Anything committed is published.
- The build environment cannot reach tiktok.com.
- Colours: ink `#0C0C0C` and cream `#efeee9`. Type: Hanken Grotesk for Latin, Noto Sans Thai for Thai.

## 6. Approaches considered

**A. Fix and finish.** Merge the branches, repair the phone bugs, optimise the images, build the missing pages in the current design. Cheapest. Keeps the long animated home page, the React and Framer Motion weight, and the split between three styles. The phone problems come from that design, so they would need continuous tuning.

**B. Keep the content, replace the design (chosen).** Merge the branches, keep `content/`, the assets and the copy guide, and rebuild every page on one small visual system with no client-side JavaScript. More build work than A, far less to maintain, and it meets the phone budget by construction.

**C. Start from an empty repository.** Loses the content model, the decision log and eleven drafted case studies for no gain. Rejected.

The owner picked B.

## 7. The design

### 7.1 Repository

- The working branch merges `claude/portfolio-website-structure-0mf4ns` and then `claude/nice-hypatia-c4tfg4`.
- The deploy workflow runs on `main`, on the working branch by name, and by manual dispatch. It no longer runs on every `claude/**` branch. (Builder's call: one address should have one source.)
- After the pull request merges, the two old branches can be deleted. That is the owner's step.

### 7.2 What gets built

| Route | Built when |
|---|---|
| `/` | always; redirects to `/en/` with no delay |
| `/en/` | always |
| `/en/creator/` | always |
| `/en/about/` | always |
| `/en/contact/` | always |
| `/en/links/` | always |
| `/en/work/` | at least one case study is `published` |
| `/en/work/<slug>/` | that case study is `published` |
| `/404.html` | always |

Removed routes: `/en/research/`, `/en/writing/`, `/en/cv/`, `/en/now/`.

### 7.3 The publishing gate

- A case study is public only when its frontmatter says `status: published`. `draft` and `placeholder` are never built by a deploy.
- All eleven are `draft` today. Until the owner publishes one, the site has no Work section: no route, no navigation item, no door on the home page, no button on the links page. (Builder's call. It follows from "only case studies you've cleared get built".)
- HTML comments are stripped from rendered Markdown, so a forgotten TODO cannot leak.
- A heading with nothing under it is dropped. "What I would do differently" stays hidden until it is written.
- In a case study's Related list, each slug becomes a link titled with that case study's title when it is published. An item that points at an unpublished one is left out, and a list left empty disappears with its heading.
- Setting `SHOW_DRAFTS=1` for a local build includes drafts, for the owner's review. The deploy workflow must never set it.
- The build output is tested: no `TODO` and no HTML comment in any page.

### 7.4 Visual system

One system, every page. (Builder's calls throughout.)

- Two colours, ink background and cream text. One secondary text colour, cream at 65% over ink, which passes AA at small sizes. Nothing lighter is used for text. No accent colour, no serif, no monospace.
- Type scale: page title `clamp(2.25rem, 6.5vw, 5rem)`, weight 500, tracking -0.03em. Body 17 px, line height 1.7, weight 400. Labels 12 px, uppercase, wide tracking, secondary colour.
- Fonts are self-hosted from npm packages and used at weights 400 and 500 only. No Japanese web font: the two Japanese characters on the About page use the visitor's system font.
- Layout: one centred column, `max-w-3xl` for reading pages and `max-w-6xl` for the home page and the Creator page. Hairline rules (`cream` at 15%) separate items.
- Motion: one fade-up of 600 ms when a page loads, and opacity on hover. A cross-document view transition gives a crossfade between pages where the browser supports it. All of it is off under `prefers-reduced-motion`. Removed: the name marquee, the cursor-following portrait, scroll-linked rows, word-by-word reveals, sticky stacked cards, the grain overlay.
- No client-side JavaScript. React, Framer Motion and Lucide are removed.
- Focus: a 2 px cream outline with 3 px offset on every link.
- Images go through Astro's image pipeline: AVIF and WebP, responsive widths, width and height set, lazy below the fold.

### 7.5 Shared frame

- Header: "Takumi Oshiyama" on the left, linking home. Navigation on the right: Work (when it exists), Creator, About, Contact. On a phone the navigation sits on its own row under the name. No menu button, no drawer.
- Footer: "Takumi Oshiyama, 2026" (the year comes from the build date), then TikTok, Instagram, LinkedIn.
- The links page has neither.
- Every page has one `main` landmark, one `h1`, a title, a description, a canonical link, and Open Graph tags.

### 7.6 Pages

**Home.** One screen. The name "Takumi Oshiyama" as static text, large. The portrait cutout over the Fuji photo. The identity lines from `home.yaml`. Then the doors: Work (when it exists), Creator, About. Each door is a large link with one line under it. At 1440 by 900 everything fits without scrolling. On a phone the name, portrait and lines fill the first screen and the doors follow directly.

```
Takumi Oshiyama                    Work  Creator  About  Contact

Takumi Oshiyama                                   [ portrait ]
Education researcher                              [  over    ]
Creator behind @takumyi                           [  photo   ]
Between Bangkok and Tokyo
Master's student, The University of Tokyo
────────────────────────────────────────────────────────────
Work →               Creator →             About →
one line             one line              one line
```

**Work index.** A list. Each entry: cover image when one exists, type, organisation, period, title, headline number. Newest first, featured entries first.

**Case study.** Meta line, title, headline number, summary, up to three images, the body (its Related list linked as in 7.3), external links, a link back to the index.

**Creator.** Heading "@takumyi" and the bio line. The intro paragraph. A row of figures with "As of April 2026" next to them, read from `creator-stats.yaml`; no figure appears in running text. Selected videos grouped under the three genres; each card links to the video on TikTok and shows a locally stored thumbnail when one exists, otherwise title, tag and likes as text. Collaborations as a list. The 18 production stills as a grid. A link to Contact.

**About.** The opening paragraph and the three "งาน 仕事 Work" items, both moved here from the home page unchanged. The timeline from `timeline.yaml`, newest first; an entry whose date is not a date is skipped, and an entry links to its case study only when that case study is published. Links to LinkedIn and Contact. Person structured data.

**Contact.** One paragraph, the three social links, and an email link only when `content/site.yaml` has an address.

**Links.** Portrait avatar served at 192 px, name, one line, buttons: TikTok, Creator, Work (when it exists), Instagram, LinkedIn, Contact. A "Latest video" button appears only when `content/site.yaml` gives a video address.

**404.** The shared frame, "Page not found", a link home.

### 7.7 Content files

- New `content/site.yaml`: brand name, navigation, social links, `contact.email` (empty), `latestVideo` (empty).
- `content/pages/en/home.yaml` shrinks to: title, description, name, identity lines, hero images and alt text, door lines.
- New `content/pages/en/about.yaml`: the opening paragraph and the work items, moved from `home.yaml`.
- New `content/pages/en/creator.yaml`: the intro paragraph and the three genre descriptions, moved out of `creator.astro`.
- Images move from `public/images/` to `src/assets/images/`, same sub-paths, so the pipeline can process them. `public/placeholders/` is deleted.

### 7.8 Copy

- The name is written "Takumi Oshiyama" everywhere. The em-dash form is retired.
- Text the owner wrote is moved, not rewritten. The Creator intro keeps his words; only the two em-dashes become commas, and the sentence that repeats the follower figures is removed because the figures row now carries them.
- New lines the builder had to write (the three door lines, the contact paragraph, the 404 line) are marked `default` in the YAML, as the September defaults were, and wait for the owner.

Door lines, as defaults:

- Work: "Case studies from policy, research and EdTech."
- Creator: "I want to make hard facts about Japan accessible to Thai people." (his sentence)
- About: "Education is my main focus, and I work on it from many aspects." (his sentence)

### 7.9 Search and sharing

- `sitemap.xml` and `robots.txt` are generated. While the site address contains `github.io`, pages stay noindex and `robots.txt` disallows everything.
- The social image and icon stay as they are.

### 7.10 Testing

- Unit tests (Vitest) for the publishing gate, navigation, timeline and Markdown clean-up.
- Site tests (Playwright with axe-core) against the built output: routes present and absent, no TODO and no comment in any page, no horizontal scroll at 390 px, text visible with JavaScript off, zero axe violations, transfer budgets, every internal link resolves, correct paths when built under `/personal-website`.
- Lighthouse is run by hand at the end; the target is 90 or above for mobile performance on Home and Links.

## 8. Owner decisions the rebuild does not make

None of these blocks the build. Each blocks the thing named.

1. Which case studies to publish, and the confidentiality answers for Edsy and the 2025 Bangkok work. Blocks the whole Work section.
2. The `default` lines: door lines, identity lines, contact paragraph.
3. A public email address, yes or no. The Gmail address already sits in `content/data/cv.yaml` in the public repository and its history; removing it from history is a separate, destructive step that needs his explicit go-ahead.
4. Video thumbnails: someone with access to TikTok saves one image per selected video.
5. Fresh Creator figures; the current ones are from April 2026.
6. Domain, hosting, analytics, YouTube and X links.
7. Deleting the two old branches after the merge.

## 9. Left to the builder

Exact spacing, breakpoints between 390 and 1440 px, image widths in each `srcset`, class names, and how the home hero arranges name and portrait on a phone, within the rules above.
