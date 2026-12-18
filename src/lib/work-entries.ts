import fs from 'node:fs';
import { getCollection, type CollectionEntry } from 'astro:content';
import { unclosedNoteMessage } from './notes';
import { isVisible, showDrafts, sortWork } from './work';

/** The case studies the current build may show, in display order. Stops the build on a note left open. */
export async function visibleWork(): Promise<CollectionEntry<'work'>[]> {
  const drafts = showDrafts(process.env);
  const entries = await getCollection('work', (e) => isVisible(e.data.status, drafts));
  for (const e of entries) {
    const file = e.filePath ?? `content/work/en/${e.id}.md`;
    const message = unclosedNoteMessage(file, fs.readFileSync(file, 'utf8'));
    if (message) throw new Error(message);
  }
  return sortWork(entries);
}
