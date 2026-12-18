import fs from 'node:fs';
import path from 'node:path';
import { load } from 'js-yaml';

export type Status = 'placeholder' | 'draft' | 'published';

export interface WorkLink {
  title: string;
  href: string;
}

/** Drafts show only in a local build that sets SHOW_DRAFTS=1. */
export function showDrafts(env: Record<string, string | undefined>): boolean {
  return env.SHOW_DRAFTS === '1';
}

/** A case study is public only when published; drafts also show when `drafts` is on. */
export function isVisible(status: Status, drafts: boolean): boolean {
  return status === 'published' || (drafts && status === 'draft');
}

/**
 * The build-stopping message when a case study's file name and its `slug:` line differ, or null.
 * Links between case studies use the file name and the page address uses the slug, so they must agree.
 */
export function slugMismatch(file: string, slug: string): string | null {
  const name = file.split(/[\\/]/).at(-1)!.replace(/\.md$/, '');
  return name === slug
    ? null
    : `${file}: the slug: line says "${slug}", but it must be the file name without ".md", "${name}". Change one of them so they match.`;
}

/** Featured first, then newest period start. Returns a new array. */
export function sortWork<T extends { data: { featured: boolean; period: { start: string } } }>(entries: T[]): T[] {
  return [...entries].sort((a, b) => {
    if (a.data.featured !== b.data.featured) return a.data.featured ? -1 : 1;
    return b.data.period.start.localeCompare(a.data.period.start);
  });
}

/** Visible case studies in `dir`, keyed by slug (the file name), read straight from frontmatter. */
export function workLinks(dir: string, drafts: boolean, base: string): Record<string, WorkLink> {
  const out: Record<string, WorkLink> = {};
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
    const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(fs.readFileSync(path.join(dir, file), 'utf8'));
    if (!match) continue;
    const data = load(match[1]) as { title?: string; status?: Status } | null;
    if (!data?.status || !isVisible(data.status, drafts)) continue;
    const slug = file.replace(/\.md$/, '');
    out[slug] = { title: String(data.title ?? slug), href: `${base}/en/work/${slug}/` };
  }
  return out;
}

const TYPES: Record<string, string> = {
  research: 'Research',
  policy: 'Policy',
  edtech: 'EdTech',
  'learning-design': 'Learning design',
  interpreting: 'Interpreting',
  media: 'Media',
};

/** The display name of a case-study type, e.g. "learning-design" → "Learning design". */
export function typeLabel(type: string): string {
  return TYPES[type] ?? type;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** A period as words: "2023-05" to "2023-09" → "May to Sep 2023"; "2022-07" to "present" → "Jul 2022 to present". */
export function periodLabel({ start, end }: { start: string; end: string }): string {
  const parse = (s: string) => {
    const m = /^(\d{4})(?:-(\d{2}))?$/.exec(s);
    return m ? { year: m[1], month: m[2] ? MONTHS[Number(m[2]) - 1] : '' } : null;
  };
  const words = (s: string) => {
    const p = parse(s);
    return p ? [p.month, p.year].filter(Boolean).join(' ') : s;
  };
  if (start === end) return words(start);
  const a = parse(start);
  const b = parse(end);
  if (a && b && a.year === b.year) return a.month && b.month ? `${a.month} to ${b.month} ${a.year}` : a.year;
  return `${words(start)} to ${words(end)}`;
}
