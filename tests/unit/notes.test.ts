import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { expect, test } from 'vitest';
import { markdownPipeline } from '../../src/lib/markdown';
import { stripNotes, unclosedNoteLine, unclosedNoteMessage } from '../../src/lib/notes';

const links = { p: { title: 'Published study', href: '/en/work/p/' } };

/** Render case-study Markdown the way the site does. */
async function render(md: string): Promise<string> {
  const processor = await createMarkdownProcessor({ syntaxHighlight: false, ...markdownPipeline(links) });
  return (await processor.render(md)).code;
}

/** Nothing of a note may reach the page, in any escaped form. */
function expectNoNote(html: string, words: string[]) {
  for (const w of words) expect(html).not.toContain(w);
  for (const mark of ['<!--', '&lt;!--', '&#x3C;!--', '-->', '--&gt;']) expect(html).not.toContain(mark);
}

test('a note indented four spaces does not become a code block', async () => {
  const html = await render('## What I did\n\nI read all 47 policies.\n\n    <!-- note to self: check Gakken clearance before this goes out -->\n\n## Next\n\nText.\n');
  expectNoNote(html, ['Gakken', 'note to self']);
  expect(html).not.toContain('<pre');
  expect(html).toContain('I read all 47 policies.');
});

test('a note opened mid-line with a blank line inside it is removed', async () => {
  const html = await render('The pilot ran in 8 schools. <!-- ask Edsy about the pilot list\n\nbefore publishing -->\n\nThe next paragraph.\n');
  expectNoNote(html, ['ask Edsy', 'pilot list', 'before publishing']);
  expect(html).toContain('The pilot ran in 8 schools.');
  expect(html).toContain('The next paragraph.');
});

test('a Related list with blank lines between items links what is visible and drops the rest', async () => {
  const html = await render('## Related\n\n- `p`: the published one.\n\n- `secret-draft`: a sentence about the draft.\n');
  expect(html).toContain('<a href="/en/work/p/">Published study</a>');
  expect(html).not.toContain('secret-draft');
  expect(html).not.toContain('a sentence about the draft');
  expect(html).not.toMatch(/<code>[a-z0-9-]+<\/code>:/);
});

test('a Related list whose items are all hidden goes with its heading, loose or tight', async () => {
  for (const md of ['## Related\n\n- `d1`: one.\n\n- `d2`: two.\n', '## Related\n\n- `d1`: one.\n- `d2`: two.\n']) {
    const html = await render(`## What I did\n\nText.\n\n${md}`);
    expect(html).not.toContain('Related');
    expect(html).not.toContain('d1');
  }
});

test('an ordinary note on its own line and a section left with only a note are removed', async () => {
  const html = await render('## What I would do differently\n\n<!-- TODO owner: one honest paragraph. -->\n\n## Related\n\n- `p`: why.\n');
  expectNoNote(html, ['TODO', 'honest paragraph']);
  expect(html).not.toContain('What I would do differently');
});

test('stripNotes removes every closed note and keeps the rest', () => {
  expect(stripNotes('a <!-- x --> b <!--\ny\n--> c')).toBe('a  b  c');
  expect(stripNotes('no notes')).toBe('no notes');
});

test('unclosedNoteLine finds a note with no end, or one that runs into the next note', () => {
  expect(unclosedNoteLine('a\n<!-- ok -->\nb')).toBeNull();
  expect(unclosedNoteLine('a\nb\n<!-- never closed\nc')).toBe(3);
  expect(unclosedNoteLine('a\n<!-- typo ->\n## The problem\n<!-- next -->')).toBe(2);
});

test('unclosedNoteMessage names the file and the line and says what to do', () => {
  expect(unclosedNoteMessage('content/work/en/foo.md', 'x\n<!-- open')).toBe(
    'content/work/en/foo.md: the note that starts on line 2 has no closing "-->". Add "-->" where the note ends.',
  );
  expect(unclosedNoteMessage('content/work/en/foo.md', 'x')).toBeNull();
});

test('a typed "--" stays two hyphens, never an em-dash', async () => {
  const html = await render('Bangkok -- Tokyo.\n');
  expect(html).not.toContain('—');
  expect(html).toContain('Bangkok -- Tokyo.');
});
