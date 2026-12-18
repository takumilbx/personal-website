import { expect, test } from 'vitest';
import { pick } from '../../src/lib/images';

test('pick returns the entry or names the missing file', () => {
  expect(pick({ 'a/b.jpg': 1 }, 'a/b.jpg')).toBe(1);
  expect(() => pick({}, 'a/typo.jpg')).toThrow('Image not found: src/assets/images/a/typo.jpg');
});
