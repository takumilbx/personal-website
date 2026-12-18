export interface TimelineEntry { date: string; title: string; description: string; location: string; link: string }
export interface TimelineRow { year: string; title: string; description: string; location: string; href: string | null }

const DATE = /^(\d{4})(?:-(\d{2}))?(?:-\d{2})?$/;

/**
 * Rows for the About timeline, newest first; entries with the same date keep their file order.
 * A date is `YYYY`, `YYYY-MM` or `YYYY-MM-DD` (read to its month), quoted or not; an entry with any
 * other date, or none, is skipped. A blank or missing link gives no link.
 */
export function timelineRows(entries: TimelineEntry[], visibleSlugs: Set<string>): TimelineRow[] {
  return entries
    .flatMap((e) => {
      const m = DATE.exec(String(e.date ?? '').trim());
      if (!m) return [];
      const link = String(e.link ?? '').trim();
      const href = link.startsWith('http') ? link : visibleSlugs.has(link) ? `/en/work/${link}/` : null;
      // A year alone sorts after every month of that year.
      const key = m[2] ? `${m[1]}-${m[2]}` : m[1];
      return [{ key, row: { year: m[1], title: e.title, description: e.description, location: e.location, href } }];
    })
    .sort((a, b) => (a.key === b.key ? 0 : a.key < b.key ? 1 : -1))
    .map((x) => x.row);
}
