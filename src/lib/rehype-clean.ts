import type { Element, Root, RootContent } from 'hast';

type Links = Record<string, { title: string; href: string }>;
type Node = Root | Element;

const COMMENT = /<!--[\s\S]*?-->/g;
const SLUG = /^[a-z0-9-]+$/;

const isElement = (n: RootContent): n is Element => n.type === 'element';
const isBlank = (n: RootContent) => n.type === 'text' && n.value.trim() === '';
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

/** Pass 2: link or remove list items that start with a slug in inline code; drop lists left empty. */
function relink(node: Node, links: Links): void {
  const kids = node.children as RootContent[];
  const kept: RootContent[] = [];
  for (const child of kids) {
    if (!isElement(child)) {
      kept.push(child);
      continue;
    }
    if (child.tagName === 'li') {
      const first = child.children.find((c) => !isBlank(c));
      if (first && isElement(first) && first.tagName === 'code' && first.children.length === 1) {
        const text = first.children[0];
        if (text.type === 'text' && SLUG.test(text.value)) {
          const link = links[text.value];
          if (!link) continue;
          child.children[child.children.indexOf(first)] = {
            type: 'element',
            tagName: 'a',
            properties: { href: link.href },
            children: [{ type: 'text', value: link.title }],
          };
        }
      }
    }
    relink(child, links);
    const isList = child.tagName === 'ul' || child.tagName === 'ol';
    if (isList && !child.children.some(isElement)) continue;
    kept.push(child);
  }
  node.children = kept as Node['children'];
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

/** Strips owner comments, links or removes Related items, and drops headings left empty. */
export default function rehypeClean(options: { links: Links }) {
  return (tree: Root): void => {
    stripComments(tree);
    relink(tree, options.links);
    dropEmptyHeadings(tree);
  };
}
