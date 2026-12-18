import fs from 'node:fs';
import path from 'node:path';
import type { AstroIntegration } from 'astro';
import { load } from 'js-yaml';

const IMAGES = 'src/assets/images';
const PICTURE = /\.(jpe?g|png|webp|avif)$/i;

/**
 * Messages for pictures the site would silently ignore: one under videos/ whose name is no video
 * id, or one under work/<name>/ where <name> is no case study (drafts count). `files` are paths
 * relative to src/assets/images.
 */
export function strayImages(files: string[], videoIds: string[], slugs: string[]): string[] {
  const out: string[] = [];
  for (const file of [...files].sort()) {
    if (!PICTURE.test(file)) continue;
    const [folder, name, ...rest] = file.split('/');
    if (folder === 'videos' && rest.length === 0) {
      const id = name.replace(PICTURE, '');
      if (!videoIds.includes(id))
        out.push(`${IMAGES}/${file}: no video in content/data/videos.yaml has the id "${id}". Rename the picture to <video id>.jpg, using the id of the video it belongs to, or remove it.`);
    } else if (folder === 'work' && rest.length > 0 && !slugs.includes(name)) {
      out.push(`${IMAGES}/${file}: no case study in content/work/en/ is called "${name}". Rename the folder to the slug of the case study it belongs to, or remove it.`);
    }
  }
  return out;
}

/** Reads the picture folders, the video ids and the case-study file names from disk and checks them. */
export function checkImageFolders(root = process.cwd()): string[] {
  const dir = path.join(root, IMAGES);
  const files = fs.existsSync(dir)
    ? fs.readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((e) => e.isFile())
        .map((e) => path.relative(dir, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
    : [];
  const videos = (load(fs.readFileSync(path.join(root, 'content/data/videos.yaml'), 'utf8')) as { videos?: { id: unknown }[] } | null)?.videos ?? [];
  const work = path.join(root, 'content/work/en');
  const slugs = fs.existsSync(work) ? fs.readdirSync(work).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, '')) : [];
  return strayImages(files, videos.map((v) => String(v.id)), slugs);
}

/** Stops the build when a picture sits where the site would not find it. */
export default function imageFolders(): AstroIntegration {
  return {
    name: 'check-image-folders',
    hooks: {
      'astro:config:setup': () => {
        const problems = checkImageFolders();
        if (problems.length) throw new Error(problems.join('\n'));
      },
    },
  };
}
