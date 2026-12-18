# Owner checklist

Seven decisions the rebuild leaves to you, in order. Each says which file to edit and what to put there. None of them stops the site from building; each stops the thing it names. Tick a box by editing this file on GitHub (pencil icon) or tell the assistant and it will tick it.

Source: section 8 of `docs/superpowers/specs/2026-12-18-site-rebuild-design.md`.

## 1. Which case studies to publish

Blocks: the whole Work section. Until one is published there is no Work page, no Work link, no Work door on Home and no Work button on Links.

- [ ] Answer the confidentiality questions for the Edsy work (`content/work/en/edsy-japan-market-entry.md`) and the 2025 Bangkok work (`content/work/en/bma-act-public-feedback.md` and `content/work/en/bma-teacher-student-ratio-map.md`): what may be public.
- [ ] In each case study you want public, answer or delete the `<!-- TODO owner: ... -->` notes, then change `status: draft` to `status: published` in the top block of the file.
- [ ] The photographs of the draft case studies (`src/assets/images/work/`) are no longer in the built site, but the repository is public, so anyone can still see them there. Should they stay in the repository before the confidentiality questions above are answered?
- [ ] The About page and its timeline already mention the Edsy work and the 2025 Bangkok work (`content/pages/en/about.yaml` and `content/data/timeline.yaml`). Are those lines cleared to be public?

## 2. The lines the builder wrote (marked `default`)

Blocks: nothing, but they are the builder's words, not yours.

- [ ] `content/pages/en/home.yaml`: the four identity lines under `lines:`, and the Work door line under `doors:`. The Creator and About door lines are your own sentences.
- [ ] The contact paragraph: `intro:` under `contact:` in `content/site.yaml`, the sentence that begins "Research collaboration, speaking, or brand work."
- [ ] The 404 line: `line:` under `notFound:` in `content/site.yaml`, "This page does not exist."
- [ ] The search-result lines (what Google and link previews show under a page's title): `description:` in `content/pages/en/about.yaml` and `content/pages/en/creator.yaml`, and the four lines under `descriptions:` in `content/site.yaml` (Contact, Links, the 404 page and Work).

## 3. A public email address, yes or no

Blocks: the email link on Contact.

- [ ] Yes: put the address in `content/site.yaml` under `contact:` as `email: "..."`. An email link then appears on Contact. No: leave it empty.
- [ ] An email address already sits in `content/data/cv.yaml`, and so in the public repository and its history. Removing it from the history is a separate, destructive step. Do it only if you say so explicitly.

## 4. Video thumbnails

Blocks: pictures on the Creator page. Without them each video shows as a text card.

- [ ] Someone with access to TikTok saves one image per selected video as `src/assets/images/videos/<video id>.jpg`. The video id is the `id` of that video in `content/data/videos.yaml` (the number at the end of its TikTok address). Portrait pictures (9 to 16) fit best.

## 5. Fresh Creator figures

Blocks: the figures row on Creator. The current ones are from April 2026.

- [ ] Export TikTok analytics, then update `content/data/creator-stats.yaml`: under `overview:`, the four keys the page reads, `followers`, `likes`, `videosCount` and `formatLength`; and `asOf:`, the month you read them, written `"YYYY-MM"` (for example `"2026-12"`). The look-alike keys (`followersCount`, `likesCount`, everything under `platforms:`) are not read, so changing them changes nothing on the page. Leave a figure empty rather than estimate it: the page then leaves that figure out. An `asOf` in any other shape stops the build with a message saying so.
- [ ] The like count on each video card in `content/data/videos.yaml` is shown without a date. When were those counts read? Tell the assistant the month, so the page can say it, or say they can stay undated.

## 6. Domain, hosting, analytics, YouTube and X

Blocks: launch on your own address.

- [ ] Domain: check `takumyi.com`, then `takumyi.me`, at a registrar and register one.
- [ ] Hosting: Cloudflare Pages, or keep GitHub Pages with the domain.
- [ ] Analytics: pick Plausible or Umami and create the account.
- [ ] YouTube and X: say yes with the links (they go into `social:` in `content/site.yaml`), or say no.

## 7. Delete the two old branches after the merge

Blocks: nothing. Tidy-up.

- [ ] After the pull request into `main` is merged, delete `claude/portfolio-website-structure-0mf4ns` and `claude/nice-hypatia-c4tfg4` on GitHub (Branches page, bin icon).

## How to publish a case study

1. Open the file in `content/work/en/`, for example `content/work/en/hin-lad-nai.md`.
2. In the block between the two `---` lines at the top, change `status: draft` to `status: published`.
3. Commit it. The deploy then builds:
   - the case study page, at `/en/work/<slug>/` (the slug is in the file's `slug:` line);
   - the Work link in the navigation;
   - the Work door on Home;
   - the Work button on Links;
   - the Work index page at `/en/work/`.
