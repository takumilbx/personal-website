# Site redo: design

Date: 2026-12-23
Owner: Takumi Oshiyama
Status: approved by the owner in chat on 2026-12-23 ("Yes, I approve this design."), with one change he asked for in the same exchange: the home graphics should be fancier, with depth and more appearing on scroll ("right now it's just a dot and it's like 2D"). Section 5's graphics column describes the flat version he saw first; a 3D mockup was shown to him afterwards and section 11 item 5 tracks his answer. Nothing here is built yet. Lines marked "builder's call" were decided by the builder and are the owner's to overrule.
Replaces: the look and the home page of `docs/superpowers/specs/2026-12-18-site-rebuild-design.md`. That document's content gate, image pipeline and deploy rules stay in force.

## 1. Intent

The owner rejected the December site as a whole on 22 Dec 2026 and asked for a redo with new ideas. Over five throwaway mockups he settled the direction in his own words:

- "make it premium motion graphic included html like ascrollytelling"
- "make it more professional in the sense of no joke"
- "home is just a page that should show the visual scrolling of who I am, nt a specific work i do"
- Bangkok and Tokyo, and his languages, are not to be highlighted on the home page.
- "I want you to start it from the scratch, like not using any of my previous input. So that it came out as fresh."
- On the fifth mockup (new wording, new graphics): "Yeah, this one is better."

So the job is: a home page that tells who he is as a scroll-driven story with motion graphics, in a professional tone, and one visual system built from it for every other page.

## 2. Goals

1. The home page is the scroll story in section 5, matching the approved mockup scene for scene.
2. Every page uses the visual system in section 4. No page keeps the December ink-and-cream look.
3. All home text is in the HTML and readable with JavaScript off and with reduced motion on.
4. Light and dark both work, following the visitor's system setting.
5. Phone first: no sideways scroll at 390 px; the story is comfortable to read on a phone.
6. No axe-core violations and no WCAG AA contrast failures on any page, in both colour modes.
7. The existing content gate still holds: no draft case study and no owner note reaches the public build.

## 3. Non-goals and anti-goals

Non-goals (not in this build):

- Rewriting the copy of Creator, About, Contact or Links. They get the new look only. Fresh copy for them is a later piece of work, done page by page with the owner.
- A Research page. It does not exist yet and needs content from the owner.
- Thai and Japanese versions, a custom domain, analytics.

Anti-goals (the build has failed if any of these is true):

- Anything playful or jokey: mascots, manga lines, the "started as a joke" line.
- The home page highlights Bangkok and Tokyo as places, or his languages.
- The home page names a specific project or a project figure.
- The home page reuses his older sentences (About page, Creator intro, September lines).
- His photographs appear on the home page.
- A visitor has to wait for motion to finish before they can read, or scrolling feels trapped.
- Text that exists only inside the canvas.

## 4. Visual system

One system, every page.

- Colour, light: background `#f2f3f5`, text `#0d0f14`, muted text `#586072`, accent `#2445e6`, text on accent `#f2f3f5`, hairline `rgba(13,15,20,.16)`.
- Colour, dark (`prefers-color-scheme: dark`): background `#0c0e13`, text `#eceef2`, muted `#9aa2b3`, accent `#7f95ff`, text on accent `#0c0e13`.
- One accent, used the same way everywhere: the primary button, and the highlighted part of a graphic.
- Type: Geist (variable), self-hosted through Fontsource. Headings weight 600 with tight tracking; body 400. The existing Thai and Japanese fallbacks stay in the font stack because About still shows those scripts. No serif, no monospace.
- Shape: buttons and inputs 8 px radius. No cards, no shadows.
- Links: text links carry a 1.5 px underline in the hairline colour that darkens on hover (hover styles only for `hover: hover` and `pointer: fine`).
- Motion: `cubic-bezier(0.23, 1, 0.32, 1)` for entrances; only `transform` and `opacity` animate in the DOM.
- No em dashes or en dashes in new text (the home page, the header and the footer). The existing copy on the other pages contains some en dashes, including in sentences the owner wrote; it is left as it is and listed in the pull request. Builder's call.

## 5. The home page

One pinned stage, seven scenes, one field of dots that takes a new shape for each scene as the visitor scrolls. The reference is `docs/superpowers/specs/2026-12-23-home-story-mockup.src.html` (the mockup's source; its `@@F:` and `@@JS:` placeholders were inlined by a throwaway build script). The mockup is the specification for layout, timing and the shape of each graphic. It is not production code.

Copy, exactly as approved in the mockup (builder's wording, shown to the owner, who answered "this one is better"). It lives in `content/pages/en/home.yaml`.

| # | Heading | Supporting line | Link | Graphic |
|---|---|---|---|---|
| 1 | Takumi Oshiyama | I work on how people learn and who gets the chance to. | none | A loose cloud of dots. |
| 2 | A lot of good teaching never reaches the people it was made for. | none | none | A wide even field of dim dots with one small patch in the accent colour. |
| 3 | My work is helping it get there. | none | none | The same field; the accent spreads outward from the patch until it covers the field. |
| 4 | In classrooms, I study how teachers really use technology. | My master's research at the University of Tokyo compares experienced teachers in Japan and Bangkok. | Read the research | Thirty seats in a 6 by 5 grid, each a small disc with an accent square beside it. |
| 5 | On a phone screen, I explain Japan to Thai viewers. | As @takumyi I make videos about Japanese music, anime, language and society. | See the videos | An upright phone outline with an accent play triangle. |
| 6 | In business, I help learning tools reach schools in new countries. | I work on the commercial side of education technology, where a product meets a real school system. | See the work | One accent disc on the left with lines running to a grid of small discs. |
| 7 | If you are working on the same problem, I would like to hear from you. | none | Contact (button), LinkedIn, Instagram, TikTok | The loose cloud again. |

Rules:

- Scene 1's heading is the page's only `h1`; scenes 2 to 7 are `h2`.
- A scene's link is rendered only when its target page exists in this build. Today that means: "See the videos" goes to Creator; "See the work" appears only when at least one case study is published; "Read the research" does not appear until a Research page exists.
- Layout alternates as in the mockup: scenes 2, 3 and 6 put text above a wide graphic; scene 4 text left, graphic right; scene 5 graphic left, text right. On a phone every scene is text above, graphic below.
- The graphics are schematic. No caption claims a count.
- The header stays visible over the story. Its links are the real navigation (section 6).

Behaviour:

- With motion: the story container is tall, the stage is `position: sticky` at `100svh`, and one timeline scrubbed by scroll position drives the text and the dots. Smooth scrolling is allowed; scroll snapping is not.
- Heading words rise from behind a mask; the full sentence stays available to screen readers as one string.
- The canvas is decorative (`aria-hidden`). It follows the colour mode, including a live switch.
- Without JavaScript, or with `prefers-reduced-motion: reduce`: no pinned stage and no canvas. The seven scenes are ordinary stacked sections, as in the mockup's fallback.
- Keyboard: focus never lands on something invisible. Tabbing to a link inside a later scene brings that scene into view.
- The dots redraw only when something changed, and the canvas pixel ratio is capped at 2.

## 6. The other pages

- Header: the owner's name on the left as the home link; on the right the pages that exist (Creator, About, Contact, and Work once a case study is published). On a phone the header shows the name and Contact only, as in the mockup, and the footer carries the full list. Builder's call.
- Footer: the same page list and the three social links.
- Creator, About, Contact, Links, 404, the Work index and case-study pages keep their current structure, copy and pictures. They change typeface, colours, spacing, buttons and links to section 4. No page-specific accent colours.
- These pages ship no script, as today.
- Social preview image: a new 1200 by 630 image in the new look (name and the scene 1 line on the light background). The current one uses the old look. Builder's call.

## 7. Approaches considered

How to make the scroll story:

1. **Pinned stage, one canvas of dots, one scroll-scrubbed timeline (GSAP ScrollTrigger, Lenis for smoothing).** Chosen. The mockup already proves it on desktop and phone in light and dark, the text stays real HTML, and one engine draws every graphic. Cost: the home page ships script for the first time (about 50 KB compressed, builder's estimate).
2. **CSS scroll-driven animations only, no script.** Lighter, but it cannot morph thousands of dots, and browser support for scroll-driven animation is still uneven. The story would lose its graphics.
3. **A pre-rendered video scrubbed by scroll.** Looks identical everywhere, but the file is heavy, text inside it is not real text, and light and dark would need two videos.

Where to build it:

1. **Inside the existing Astro project.** Chosen. The content files, the draft gate, the tests and the deploy already work; only the presentation changes.
2. **A new project.** Would throw away the gate and tests that keep unreviewed drafts off the public site.

The owner approved the result of approach 1 as shown in the mockup. He left the "how" to the builder; both choices above are builder's calls.

## 8. Constraints

- Astro static build, Tailwind 4, TypeScript, deployed by the existing workflow to GitHub Pages under `/personal-website/`. All internal links go through the base-path helper.
- GSAP, ScrollTrigger and Lenis are installed from npm and bundled; nothing loads from a CDN. The story script loads on the home page only.
- The rule "no page ships a script" changes to: the home page ships the story script from the site's own origin; every other page ships none (structured data aside). The tests that enforce the old rule are rewritten to enforce the new one.
- Home page budgets, 390 px phone: at most 500 KB transferred; Lighthouse mobile performance 90 or above. If the script makes 90 unreachable, report the number rather than cutting scenes.
- Unit tests and site tests keep running before every deploy and on every pull request.
- The work is done on branch `claude/admiring-babbage-yiyhwg` and reaches `main` only through a pull request the owner asks for.

## 9. Left to the builder

- File layout for the story (suggested: pure functions that compute each formation, unit-tested for dot count and for staying inside the stage at 1440 by 900 and 390 by 844; one script that draws and wires the timeline).
- The number of dots (the mockup uses 9,000; fewer on small or slow devices is fine if the graphics still read).
- Total scroll length of the story, between 700 and 1000 viewport heights.
- How Tailwind tokens are named, and how the old tokens are removed.
- Which existing tests are rewritten or retired. Each retired test needs a one-line reason in the pull request.

## 10. Checks before it is called done

- Home: the seven headings and lines match `home.yaml`; no dash characters; links only to pages that exist.
- Home with JavaScript off and with reduced motion: all seven scenes readable, no canvas, no sideways scroll.
- Home with motion at 1440 by 900 and 390 by 844, light and dark: no page errors, no sideways scroll, each scene's text fully visible at its resting point.
- Every page: axe clean in light and dark; one `main`, one `h1`.
- Only the home page ships a script.
- The draft gate tests still pass unchanged.
- Checked in Chromium by the test suite. Safari, Firefox and a real phone are checked by hand before the pull request is opened, and the result is reported either way.

## 11. Open with the owner

1. The wording of scenes 1 to 7 is the builder's. "Better" is not sign-off on every line.
2. Scene 4's supporting line still names Japan and Bangkok as the two places the research compares.
3. Whether a Research page should be written next, so scene 4's link has somewhere to go.
4. Whether his photographs should also leave Creator, About and Links, or only the home page.
5. Whether the 3D mockup is the right level of motion. It keeps the seven scenes and the copy, and changes the graphics: the dots sit in a 3D space that turns with scroll (a landscape with a wave of colour, a classroom seen from the back, a globe), and solid objects pop in as the reader scrolls (a device on each desk, a phone with videos leaving it, routes across the globe). He answered "Push it further", and a second 3D mockup added: the crowd of dots swirls apart and re-forms between scenes with short trails, faint dust drifts past on scroll, lines run from the teacher to each device, the phone screen has moving sound bars and a passing highlight, points travel along the globe's routes, and headings flip up word by word. On that one he said the animation is good but the look is not premium (he named the blue colour scheme and the design), and that he wants it immersive: flat one moment, then becoming 3D. A third 3D mockup answers that: a monochrome dark look with no blue, lit solid objects drawn with WebGL (three.js) in place of dots, and scenes that open as a flat drawing before the camera moves into them. If he accepts it, sections 4 (colours), 5 (graphics) and 7 (approach and script size, since three.js is far larger than the estimate there) are rewritten to match, and its source replaces `2026-12-23-home-story-mockup.src.html` and section 5's graphics column is rewritten to match before the plan is written.
