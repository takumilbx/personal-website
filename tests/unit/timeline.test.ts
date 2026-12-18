import { expect, test } from 'vitest';
import { timelineRows, type TimelineEntry } from '../../src/lib/timeline';

const entry = (date: unknown, title: string, link: unknown = ''): TimelineEntry =>
  ({ date, title, description: '', location: 'TH', link }) as unknown as TimelineEntry;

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

test('a year written without quotes is read as a year', () => {
  expect(timelineRows([entry(2026, 'A')], new Set()).map((r) => r.year)).toEqual(['2026']);
});

test('a full date is read by its year', () => {
  expect(timelineRows([entry('2026-03-14', 'A')], new Set()).map((r) => r.year)).toEqual(['2026']);
});

test('a link left blank or left out gives no link', () => {
  const rows = timelineRows([entry('2026', 'A', null), entry('2026', 'B', undefined), entry('2026', 'C', '')], new Set());
  expect(rows.map((r) => r.href)).toEqual([null, null, null]);
});

test('an entry with no date or another shape is skipped', () => {
  expect(timelineRows([entry(null, 'A'), entry(undefined, 'B'), entry('March 2026', 'C'), entry('26-03', 'D')], new Set())).toEqual([]);
});

test('rows are newest first, keeping file order among equal dates', () => {
  const rows = timelineRows([
    entry('2019', 'old'),
    entry('2025-03', 'b1'),
    entry('2025-10', 'newest'),
    entry('2025-03', 'b2'),
    entry('2025', 'year only'),
    entry('2025-03-01', 'b3'),
  ], new Set());
  expect(rows.map((r) => r.title)).toEqual(['newest', 'b1', 'b2', 'b3', 'year only', 'old']);
});
