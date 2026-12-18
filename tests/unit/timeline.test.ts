import { expect, test } from 'vitest';
import { timelineRows } from '../../src/lib/timeline';

test('timelineRows', () => {
  const rows = timelineRows([
    { date: 'TODO', title: 'skip me', description: '', location: 'TH', link: '' },
    { date: '2025-12', title: 'A', description: 'a', location: 'TH', link: 'pub' },
    { date: '2025', title: 'B', description: 'b', location: 'JP', link: 'draft' },
    { date: '2024-12', title: 'C', description: 'c', location: 'INTL', link: 'https://example.org/x' },
  ], new Set(['pub']));
  expect(rows.map((r) => [r.year, r.title, r.href])).toEqual([
    ['2025', 'A', '/en/work/pub/'], ['2025', 'B', null], ['2024', 'C', 'https://example.org/x'],
  ]);
});
