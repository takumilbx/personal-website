import { getCollection, type CollectionEntry } from 'astro:content';
import { isVisible, showDrafts, sortWork } from './work';

/** The case studies the current build may show, in display order. */
export async function visibleWork(): Promise<CollectionEntry<'work'>[]> {
  const drafts = showDrafts(process.env);
  return sortWork(await getCollection('work', (e) => isVisible(e.data.status, drafts)));
}
