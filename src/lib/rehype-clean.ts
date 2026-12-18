import type { Element, Root, RootContent } from 'hast';

type Links = Record<string, { title: string; href: string }>;
type Node = Root | Element;

const COMMENT = /<!--[\s\S]*?-->/g;
const SLUG = /^[a-z0-9-]+$/;

const isElement = (n: RootContent): n is Element => n.type === 'element';
// A raw node holds HTML that Markdown passed through; one left with only whitespace is blank too.
const isBlank = (n: RootContent) =>
  (n.type === 'text' || (n as { type: string }).type === 'raw') && (n as { value: string }).value.trim() === '';
const headingLevel = (n: RootContent) => (isElement(n) && /^h[1-6]$/.test(n.tagName) ? Number(n.tagName[1]) : 0);
const hasContent = (n: RootContent) => !isBlank(n) && n.type !== 'comment';

/** Pass 1: remove comment nodes and HTML comments inside raw nodes, at any depth. */
function stripComments(node: Node): void {
  node.children = (node.children as RootContent[]).flatMap((child) => {
    if (child.type === 'comment') return [];
    if ((child as { type: string }).type === 'raw') {
      const raw = child as unknown as { value: string };
      raw.value = raw.value.replace(COMMENT, '');
      return raw.value === '' ? [] : [child];
    }
    if (isElement(child)) stripComments(child);
    return [child];
  }) as Node['children'];
}

/** The plain text of a node and its descendants. */
const textOf = (n: RootContent): string =>
  n.type === 'text' ? n.value : isElement(n) ? n.children.map(textOf).join('') : '';

/**
 * The slug a Related item starts with, as inline code, and the node that holds it. A tight list
 * gives `li > code`; a list with blank lines between items gives `li > p > code`.
 */
function leadingSlug(li: Element): { holder: Element; code: Element; slug: string } | null {
  let holder = li;
  let first = holder.children.find((c) => !isBlank(c));
  if (first && isElement(first) && first.tagName === 'p') {
    holder = first;
    first = holder.children.find((c) => !isBlank(c));
  }
  if (!first || !isElement(first) || first.tagName !== 'code' || first.children.length !== 1) return null;
  const text = first.children[0];
  return text.type === 'text' && SLUG.test(text.value) ? { holder, code: first, slug: text.value } : null;
}

/**
 * Pass 2: in the list under the "Related" heading, link items that start with a visible slug in
 * inline code and remove items that start with any other slug; drop the list if it is left empty.
 */
function relink(root: Root, links: Links): void {
  const kept: RootContent[] = [];
  let section = '';
  for (const child of root.children as RootContent[]) {
    if (headingLevel(child)) section = textOf(child).trim();
    const isList = isElement(child) && (child.tagName === 'ul' || child.tagName === 'ol');
    if (!isList || section !== 'Related') {
      kept.push(child);
      continue;
    }
    child.children = child.children.filter((li) => {
      if (!isElement(li) || li.tagName !== 'li') return true;
      const found = leadingSlug(li);
      if (!found) return true;
      const link = links[found.slug];
      if (!link) return false;
      found.holder.children[found.holder.children.indexOf(found.code)] = {
        type: 'element',
        tagName: 'a',
        properties: { href: link.href },
        children: [{ type: 'text', value: link.title }],
      };
      return true;
    });
    if (child.children.some(isElement)) kept.push(child);
  }
  root.children = kept as Root['children'];
}

/** Pass 3: remove headings with no content before the next heading of the same or higher level. */
function dropEmptyHeadings(root: Root): void {
  let changed = true;
  while (changed) {
    changed = false;
    const kids = root.children as RootContent[];
    for (let i = 0; i < kids.length; i++) {
      const level = headingLevel(kids[i]);
      if (!level) continue;
      let j = i + 1;
      while (j < kids.length && !(headingLevel(kids[j]) && headingLevel(kids[j]) <= level)) j++;
      if (!kids.slice(i + 1, j).some(hasContent)) {
        kids.splice(i, 1);
        changed = true;
        break;
      }
    }
  }
}

/**
 * Strips owner comments, links or removes Related items, and drops headings left empty. Notes are
 * already cut from the Markdown source (see notes.ts); pass 1 stays as a second line of defence.
 */
export default function rehypeClean(options: { links: Links }) {
  return (tree: Root): void => {
    stripComments(tree);
    relink(tree, options.links);
    dropEmptyHeadings(tree);
  };
}
