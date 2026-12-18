import type { ImageMetadata } from 'astro';

const PREFIX = '../assets/images/';

/** The picture types the site loads, tried in this order when a path names no extension. */
export const EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'avif'];

// Every photograph under src/assets/images, keyed by its path below that folder, e.g. "home/portrait.png".
// The extensions are listed in both cases because a phone or camera often saves ".JPG".
const modules = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/images/**/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}',
  { eager: true },
);
const images: Record<string, ImageMetadata> = Object.fromEntries(
  Object.entries(modules).map(([file, mod]) => [file.slice(PREFIX.length), mod.default]),
);

/** The entry for `path`, or an error that names the missing file. */
export function pick<T>(map: Record<string, T>, path: string): T {
  if (!Object.hasOwn(map, path)) throw new Error(`Image not found: src/assets/images/${path}`);
  return map[path];
}

/** The image at `path` (relative to src/assets/images). Fails the build when it does not exist. */
export function image(path: string): ImageMetadata {
  return pick(images, path);
}

/** The entry for `stem` with the first extension that exists, in lower or upper case, or null. */
export function findImage<T>(map: Record<string, T>, stem: string): T | null {
  if (!stem) return null;
  for (const ext of EXTENSIONS)
    for (const name of [`${stem}.${ext}`, `${stem}.${ext.toUpperCase()}`]) if (Object.hasOwn(map, name)) return map[name];
  return null;
}

/**
 * The image at `stem`, a path relative to src/assets/images without its extension (for example
 * "videos/7231" for videos/7231.png), or null when there is none.
 */
export function optionalImage(stem: string): ImageMetadata | null {
  return findImage(images, stem);
}
