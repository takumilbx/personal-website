# Content

Everything the site says lives in this folder, as Markdown and YAML. No code here. Change a file, commit it, and the next deploy shows the change.

## Layout

```
content/
├── README.md              this file
├── site.yaml              name, navigation, social links, contact email, latest video
├── _templates/            copy one of these to start a new entry
├── pages/en/              the copy of each page the site shows (see the table below)
├── pages/{th,ja}/         Thai and Japanese placeholders, not built
├── work/en/               one Markdown file per case study
├── work/{th,ja}/          empty, for later translations
├── writing/{en,th,ja}/    empty, for later posts (the site has no Writing page now)
├── data/                  shared structured data (YAML), not translated
└── i18n/                  interface strings per language (not used by the site yet)
```

## What reads what

| File | Used by | What it holds |
|---|---|---|
| `site.yaml` | every page | `name`; `nav` (the navigation); `social` (TikTok, Instagram, LinkedIn; any other link you add shows on Links after these); `contact.email` and `contact.intro` (the Contact paragraph); `latestVideo`; `notFound.line` (the 404 page's line); `descriptions` (the search-result line of Contact, Links, 404 and Work) |
| `pages/en/home.yaml` | Home, Links | `title`, `description`, the identity `lines`, `hero` (images and alt text), the `doors` lines |
| `pages/en/about.yaml` | About | the `description` (search-result line), the `opening` paragraph and the three "งาน 仕事 Work" items |
| `pages/en/creator.yaml` | Creator | the `description` (search-result line), the `intro` paragraph, the three `genres` with descriptions, and the 18 production `stills` |
| `data/videos.yaml` | Creator | the selected videos, grouped by `genre` |
| `data/collabs.yaml` | Creator | collaborations |
| `data/creator-stats.yaml` | Creator | the figures and their `asOf` date |
| `data/timeline.yaml` | About | the timeline |
| `work/en/*.md` | Work index and case-study pages, and About (timeline links) | case studies |

The site does not read these at present: `pages/en/*.md` (the old page outlines, `home.md`, `cv.md`, `now.md`, `research.md`, `writing.md` and the rest), `data/cv.yaml`, `data/publications.yaml`, `data/talks.yaml`, `i18n/`, and everything in `th/` and `ja/`. They stay for later.

## Rules

1. **English is the source.** Thai and Japanese are placeholders until translated. The `/en/` address prefix stays so they can be added later without changing addresses.
2. **Lines marked `# default` in a YAML file** were written by the builder, not by you. They wait for your decision (`docs/checklist.md`, item 2). Text you wrote is moved, not reworded.
3. **Only `status: published` case studies are public.** A deploy never builds `draft` or `placeholder` ones.

| status | meaning |
|---|---|
| `placeholder` | the file holds the slot; the body is not real content |
| `draft` | real content, not ready to publish; not built |
| `published` | public: its page, and the Work link, Home door and Links button that lead to it |

While no case study is `published`, there is no Work page, no Work link, no Work door and no Work button. To read drafts on your own computer, run `SHOW_DRAFTS=1 npm run dev` and open http://localhost:4321/en/work/.

## What the site does to a case study

- HTML comments such as `<!-- TODO owner: ... -->` are removed from the page. They never show, so you can leave them while you work.
- A heading with nothing under it is left out. "What I would do differently" stays hidden until you write it.
- In the Related list, write each item as the slug in backticks, for example ``- `hin-lad-nai`: why it relates``. A published slug becomes a link titled with that case study's title. An item that points at an unpublished one is left out, and an empty list disappears with its heading.
- The file name and the `slug:` line must be the same word (`hin-lad-nai.md` has `slug: hin-lad-nai`). If they differ, the build stops with a message naming the file.
- A note left open, a `<!--` with no `-->` after it, stops the build with a message naming the file and line, if the build shows that case study.
- Two hyphens typed as `--` stay two hyphens; the site never turns them into a dash.

## How to add things

- **A case study:** copy `_templates/case-study.md` to `work/en/<slug>.md`. Keep the six sections. Fill the frontmatter, then set `status: published` when you are ready. `_templates/page.md` and `_templates/post.md` are for pages and posts the site does not build yet.
- **A case study's pictures:** save up to three as `src/assets/images/work/<slug>/1.jpg`, `2.jpg` and `3.jpg` (PNG, WebP and AVIF work too, as `1.png` and so on). Each is optional. `1` is also the cover on the Work index. Without pictures the page shows text only. The `cover:` line in the frontmatter is not used. A folder under `work/` whose name is not a case study's slug stops the build with a message naming it.
- **A video thumbnail:** save it as `src/assets/images/videos/<video id>.jpg` (or `.png`, `.webp`, `.avif`), where the id is the video's `id` in `data/videos.yaml` (the number at the end of its TikTok address). It is optional: a video without one shows as a text card on the Creator page. A picture in `videos/` whose name is no video's id stops the build with a message naming it.
- **A timeline event:** add an entry to `data/timeline.yaml`, anywhere in the list: the About page sorts the timeline newest first. The date is `"YYYY"` or `"YYYY-MM"` (a full `"YYYY-MM-DD"` also works and shows its year); an entry with any other date is skipped. An entry links to a case study only when `link:` is that case study's slug and it is published, or a full web address. Leave `link: ""` for none.
- **A video or collaboration:** add an entry to `data/videos.yaml` or `data/collabs.yaml`.
- **Creator statistics:** paste the figures from a TikTok analytics export into `data/creator-stats.yaml` and set `asOf`. Leave a field empty rather than estimate it.
- **Home page copy:** edit `pages/en/home.yaml`. **About copy:** `pages/en/about.yaml`. **Creator copy:** `pages/en/creator.yaml`.
- **A public email address, or the latest-video button:** set `contact.email` or `latestVideo` in `site.yaml`. Empty means the email link on Contact and the "Latest video" button on Links are hidden.

## Naming

- Slugs: lowercase letters, digits and hyphens, no dates. `broadband-school`, not `2024-broadband-school`.
- Dates: `YYYY-MM` (or `YYYY` when the month is not known), in quotes. Timeline dates may also be `YYYY-MM-DD`. Ongoing work: `end: present`.
- Images: JPG, PNG, WebP or AVIF (`.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`, in lower or upper case), under `src/assets/images/`. Other types, such as HEIC or GIF, are not read. The build checks them and resizes them; a path that names no file stops the build for required images and is skipped for optional ones.
