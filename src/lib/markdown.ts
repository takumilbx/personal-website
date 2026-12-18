import remarkStripNotes from './notes';
import rehypeClean from './rehype-clean';

type Links = Record<string, { title: string; href: string }>;

/**
 * The case-study Markdown pipeline, shared by astro.config.mjs and the unit tests. Smart
 * punctuation is off: it turns a typed "--" into an em-dash, which the copy rules forbid.
 */
export function markdownPipeline(links: Links) {
  return {
    smartypants: false,
    remarkPlugins: [remarkStripNotes],
    rehypePlugins: [[rehypeClean, { links }]] as [typeof rehypeClean, { links: Links }][],
  };
}
