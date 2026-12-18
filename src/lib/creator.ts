const STATS = 'content/data/creator-stats.yaml';

// Month names are spelled here so the result never depends on the build machine's locale.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-04" reads "As of April 2026". Anything else stops the build with a message the owner can act on. */
export function asOfLabel(asOf: unknown): string {
  const m = /^(\d{4})-(\d{2})$/.exec(String(asOf ?? '').trim());
  const month = m ? Number(m[2]) : 0;
  if (!m || month < 1 || month > 12)
    throw new Error(`${STATS}: asOf is "${asOf ?? ''}", but it must be the year and month the figures were read, written "YYYY-MM" in quotes, for example asOf: "2026-12".`);
  return `As of ${MONTHS[month - 1]} ${m[1]}`;
}

export interface Figure { label: string; value: string }

/** The four figures the Creator page reads from `overview`, less any left empty. */
export function figures(overview: Record<string, unknown>): Figure[] {
  const text = (v: unknown) => (v === null || v === undefined ? '' : String(v).trim());
  return [
    { label: 'Followers', value: text(overview.followers) },
    { label: 'Likes', value: text(overview.likes) },
    { label: 'Videos', value: text(overview.videosCount) },
    { label: 'Format', value: text(overview.formatLength) },
  ].filter((f) => f.value !== '');
}
