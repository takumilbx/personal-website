import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { isVisible, periodLabel, showDrafts, slugMismatch, sortWork, typeLabel, workLinks } from '../../src/lib/work';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'work-'));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

test('showDrafts is true only for "1"', () => {
  expect(showDrafts({})).toBe(false);
  expect(showDrafts({ SHOW_DRAFTS: 'true' })).toBe(false);
  expect(showDrafts({ SHOW_DRAFTS: '1' })).toBe(true);
});

test('isVisible', () => {
  expect(isVisible('published', false)).toBe(true);
  expect(isVisible('draft', false)).toBe(false);
  expect(isVisible('draft', true)).toBe(true);
  expect(isVisible('placeholder', true)).toBe(false);
});

test('sortWork: featured first, then newest', () => {
  const e = (slug: string, featured: boolean, start: string) => ({ slug, data: { featured, period: { start } } });
  const out = sortWork([e('a', false, '2025-05'), e('b', true, '2023-05'), e('c', true, '2024-12')]);
  expect(out.map((x) => x.slug)).toEqual(['c', 'b', 'a']);
});

test('workLinks lists only visible case studies', () => {
  writeFileSync(join(dir, 'p.md'), '---\ntitle: "P"\nstatus: published\n---\n\nBody\n');
  writeFileSync(join(dir, 'd.md'), '---\ntitle: "D"\nstatus: draft\n---\n\nBody\n');
  expect(workLinks(dir, false, '/x')).toEqual({ p: { title: 'P', href: '/x/en/work/p/' } });
  expect(Object.keys(workLinks(dir, true, '')).sort()).toEqual(['d', 'p']);
});

test('no workflow sets SHOW_DRAFTS', () => {
  const files = readdirSync('.github/workflows').filter((f) => /\.ya?ml$/.test(f));
  expect(files.length).toBeGreaterThan(0);
  for (const f of files) expect(readFileSync(join('.github/workflows', f), 'utf8'), f).not.toContain('SHOW_DRAFTS');
});

test('slugMismatch names the file when its name and slug differ', () => {
  expect(slugMismatch('content/work/en/hin-lad-nai.md', 'hin-lad-nai')).toBeNull();
  expect(slugMismatch('content/work/en/hin-lad-nai.md', 'hin-lad-nai-camp')).toBe(
    'content/work/en/hin-lad-nai.md: the slug: line says "hin-lad-nai-camp", but it must be the file name without ".md", "hin-lad-nai". Change one of them so they match.',
  );
});

test('typeLabel', () => {
  expect(typeLabel('learning-design')).toBe('Learning design');
  expect(typeLabel('edtech')).toBe('EdTech');
});

test('periodLabel', () => {
  expect(periodLabel({ start: '2023-05', end: '2023-09' })).toBe('May to Sep 2023');
  expect(periodLabel({ start: '2024-12', end: '2025-08' })).toBe('Dec 2024 to Aug 2025');
  expect(periodLabel({ start: '2022-07', end: 'present' })).toBe('Jul 2022 to present');
  expect(periodLabel({ start: '2023', end: '2024' })).toBe('2023 to 2024');
  expect(periodLabel({ start: '2024', end: '2024' })).toBe('2024');
  expect(periodLabel({ start: '2024-09', end: '2024-09' })).toBe('Sep 2024');
});
