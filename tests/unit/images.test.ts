import { expect, test } from 'vitest';
import { findImage, optionalImage, pick } from '../../src/lib/images';
import { strayImages } from '../../src/lib/image-folders';

test('pick returns the entry or names the missing file', () => {
  expect(pick({ 'a/b.jpg': 1 }, 'a/b.jpg')).toBe(1);
  expect(() => pick({}, 'a/typo.jpg')).toThrow('Image not found: src/assets/images/a/typo.jpg');
});

test('findImage tries every extension the site loads, in either case', () => {
  for (const file of ['v/1.jpg', 'v/1.jpeg', 'v/1.png', 'v/1.webp', 'v/1.avif', 'v/1.JPG', 'v/1.JPEG', 'v/1.PNG'])
    expect(findImage({ [file]: 'found' }, 'v/1'), file).toBe('found');
  expect(findImage({ 'v/1.jpg': 'jpg', 'v/1.png': 'png' }, 'v/1')).toBe('jpg');
  expect(findImage({ 'v/2.jpg': 'x' }, 'v/1')).toBeNull();
  expect(findImage({ 'v/1.gif': 'x' }, 'v/1')).toBeNull();
  expect(findImage({ 'v/1.jpg': 'x' }, '')).toBeNull();
});

test('optionalImage finds a real photograph by its path without the extension, or gives null', () => {
  expect(optionalImage('home/portrait')).not.toBeNull();
  expect(optionalImage('home/no-such-picture')).toBeNull();
  expect(optionalImage('')).toBeNull();
});

test('strayImages names a picture that matches no video or no case study', () => {
  const files = [
    'home/portrait.png',
    'videos/123.jpg',
    'videos/124.PNG',
    'videos/999.jpg',
    'work/known/1.jpg',
    'work/drafted/2.webp',
    'work/typo-slug/1.jpg',
  ];
  expect(strayImages(files, ['123', '124'], ['known', 'drafted'])).toEqual([
    'src/assets/images/videos/999.jpg: no video in content/data/videos.yaml has the id "999". Rename the picture to <video id>.jpg, using the id of the video it belongs to, or remove it.',
    'src/assets/images/work/typo-slug/1.jpg: no case study in content/work/en/ is called "typo-slug". Rename the folder to the slug of the case study it belongs to, or remove it.',
  ]);
});

test('strayImages ignores files that are not pictures', () => {
  expect(strayImages(['videos/.gitkeep', 'videos/notes.txt', 'work/.DS_Store'], [], [])).toEqual([]);
});
