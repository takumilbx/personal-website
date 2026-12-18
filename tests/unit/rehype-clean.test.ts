import type { Root } from 'hast';
import { expect, test } from 'vitest';
import rehypeClean from '../../src/lib/rehype-clean';

type N = any;
const t = (value: string): N => ({ type: 'text', value });
const h = (tagName: string, ...children: (N | string)[]): N => ({
  type: 'element',
  tagName,
  properties: {},
  children: children.map((c) => (typeof c === 'string' ? t(c) : c)),
});
const comment = (value = ' x '): N => ({ type: 'comment', value });
const raw = (value: string): N => ({ type: 'raw', value });
const root = (...children: N[]): Root => ({ type: 'root', children }) as Root;

const links = { p: { title: 'P', href: '/en/work/p/' } };
const run = (tree: Root) => {
  rehypeClean({ links })(tree);
  return tree;
};

test('removes comment nodes', () => {
  const tree = run(root(h('p', 'one'), comment(), h('p', 'two')));
  expect(tree).toEqual(root(h('p', 'one'), h('p', 'two')));
});

test('removes raw nodes that are HTML comments', () => {
  const tree = run(root(h('p', 'one'), raw('<!-- TODO owner: x -->'), raw('a<!-- x -->b')));
  expect(tree.children).toEqual([h('p', 'one'), raw('ab')]);
});

test('drops a heading with nothing under it', () => {
  const tree = run(root(h('h2', 'A'), h('p', 'a'), h('h2', 'B'), comment(), h('h2', 'C'), h('p', 'c')));
  expect(tree).toEqual(root(h('h2', 'A'), h('p', 'a'), h('h2', 'C'), h('p', 'c')));
});

test('drops an empty heading at the end', () => {
  const tree = run(root(h('h2', 'A'), h('p', 'a'), h('h2', 'B')));
  expect(tree).toEqual(root(h('h2', 'A'), h('p', 'a')));
});

test('keeps an h2 whose only content is an h3 section with text', () => {
  const tree = run(root(h('h2', 'A'), t('\n'), h('h3', 'B'), h('p', 'b')));
  expect(tree.children.filter((c: N) => c.type === 'element').map((c: N) => c.tagName)).toEqual(['h2', 'h3', 'p']);
});

test('links a Related item to a visible case study', () => {
  const tree = run(root(h('h2', 'Related'), h('ul', h('li', h('code', 'p'), ': why'))));
  const a = { ...h('a', 'P'), properties: { href: '/en/work/p/' } };
  expect(tree).toEqual(root(h('h2', 'Related'), h('ul', h('li', a, t(': why')))));
});

test('removes a Related item that is not visible, then the empty list and its heading', () => {
  const tree = run(root(h('h2', 'Related'), h('ul', h('li', h('code', 'd'), ': why'))));
  expect(tree.children).toEqual([]);
});

test('leaves inline code alone outside the first position of a list item', () => {
  const tree = run(root(h('ul', h('li', 'see ', h('code', 'd'))), h('p', h('code', 'p'), ' x')));
  expect(tree).toEqual(root(h('ul', h('li', 'see ', h('code', 'd'))), h('p', h('code', 'p'), ' x')));
});

test('links an item in a loose Related list (li > p > code)', () => {
  const tree = run(root(h('h2', 'Related'), h('ul', h('li', h('p', h('code', 'p'), ': why')), h('li', h('p', h('code', 'd'), ': hidden')))));
  const a = { ...h('a', 'P'), properties: { href: '/en/work/p/' } };
  expect(tree).toEqual(root(h('h2', 'Related'), h('ul', h('li', h('p', a, t(': why'))))));
});

test('leaves a list under any other heading alone', () => {
  const list = () => h('ul', h('li', h('code', 'd'), ': a term, not a slug'));
  const tree = run(root(h('h2', 'What I did'), list()));
  expect(tree).toEqual(root(h('h2', 'What I did'), list()));
});

test('treats a raw node holding only whitespace as blank', () => {
  const tree = run(root(h('h2', 'A'), h('p', 'a'), h('h2', 'B'), raw('\n  \n'), h('h2', 'C'), h('p', 'c')));
  expect(tree.children.filter((c: N) => c.type === 'element').map((c: N) => c.children[0].value)).toEqual(['A', 'a', 'C', 'c']);
});
