import { expect, test } from 'vitest';
import { loadSite, navItems } from '../../src/lib/site';

test('navItems hides Work when there is none', () => {
  const site = loadSite();
  expect(navItems(site, false).map((n) => n.key)).toEqual(['creator', 'about', 'contact']);
  expect(navItems(site, true).map((n) => n.key)).toEqual(['work', 'creator', 'about', 'contact']);
});

test('site.yaml ships with no email', () => {
  expect(loadSite().contact.email).toBe('');
});
