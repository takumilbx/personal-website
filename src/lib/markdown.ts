import remarkStripNotes from './notes';
import rehypeClean from './rehype-clean';

type Links = Record<string, { title: string; href: string }>;

/** The case-study Markdown pipeline, shared by astro.config.mjs and the unit tests. */
export function markdownPipeline(links: Links) {
  return {
    remarkPlugins: [remarkStripNotes],
    rehypePlugins: [[rehypeClean, { links }]] as [typeof rehypeClean, { links: Links }][],
  };
}
