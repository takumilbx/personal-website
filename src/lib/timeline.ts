export interface TimelineEntry { date: string; title: string; description: string; location: string; link: string }
export interface TimelineRow { year: string; title: string; description: string; location: string; href: string | null }

/** Rows for the About timeline, in file order. Entries without a real date are skipped. */
export function timelineRows(entries: TimelineEntry[], visibleSlugs: Set<string>): TimelineRow[] {
  return entries.flatMap((e) => {
    if (!/^\d{4}(-\d{2})?$/.test(e.date)) return [];
    const href = e.link.startsWith('http') ? e.link : visibleSlugs.has(e.link) ? `/en/work/${e.link}/` : null;
    return [{ year: e.date.slice(0, 4), title: e.title, description: e.description, location: e.location, href }];
  });
}
