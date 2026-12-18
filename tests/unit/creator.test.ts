import { expect, test } from 'vitest';
import { asOfLabel, figures } from '../../src/lib/creator';

test('asOfLabel reads a year and month', () => {
  expect(asOfLabel('2026-04')).toBe('As of April 2026');
  expect(asOfLabel('2026-12')).toBe('As of December 2026');
});

test('asOfLabel stops the build on any other shape, naming the file', () => {
  for (const bad of ['', null, undefined, '2026', '2026-4', '2026-13', 'April 2026', '2026-04-01', new Date('2026-04-01')])
    expect(() => asOfLabel(bad), String(bad)).toThrow(/content\/data\/creator-stats\.yaml: asOf is .* "YYYY-MM"/);
});

test('figures leaves out a figure whose value is empty', () => {
  expect(figures({ followers: '66.9K', likes: '1.9M', videosCount: 156, formatLength: '1–2 min' }).map((f) => f.value))
    .toEqual(['66.9K', '1.9M', '156', '1–2 min']);
  expect(figures({ followers: '', likes: null, videosCount: undefined, formatLength: '1–2 min' }))
    .toEqual([{ label: 'Format', value: '1–2 min' }]);
  expect(figures({ followers: '66.9K', likes: '  ', videosCount: 0 }).map((f) => f.label)).toEqual(['Followers', 'Videos']);
});
