import fs from 'node:fs';
import { getCollection, type CollectionEntry } from 'astro:content';
import { unclosedNoteMessage } from './notes';
import { isVisible, showDrafts, slugMismatch, sortWork } from './work';

const fileOf = (e: CollectionEntry<'work'>) => e.filePath ?? `content/work/en/${e.id}.md`;

/**
 * The case studies the current build may show, in display order. Stops the build when any case
 * study's file name and slug differ, or when one this build shows has a note left open.
 */
export async function visibleWork(): Promise<CollectionEntry<'work'>[]> {
  const drafts = showDrafts(process.env);
  const all = await getCollection('work');
  for (const e of all) {
    const message = slugMismatch(fileOf(e), e.data.slug);
    if (message) throw new Error(message);
  }
  const entries = all.filter((e) => isVisible(e.data.status, drafts));
  for (const e of entries) {
    const message = unclosedNoteMessage(fileOf(e), fs.readFileSync(fileOf(e), 'utf8'));
    if (message) throw new Error(message);
  }
  return sortWork(entries);
}
