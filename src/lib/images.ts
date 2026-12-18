import type { ImageMetadata } from 'astro';

const PREFIX = '../assets/images/';

// Every photograph under src/assets/images, keyed by its path below that folder, e.g. "home/portrait.png".
const modules = import.meta.glob<{ default: ImageMetadata }>('../assets/images/**/*.{jpg,jpeg,png,webp,avif}', { eager: true });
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

/** The image at `path`, or null when the path is empty or names no file. */
export function optionalImage(path: string): ImageMetadata | null {
  return path && Object.hasOwn(images, path) ? images[path] : null;
}
