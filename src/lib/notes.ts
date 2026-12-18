// Owner notes are HTML comments in a case study's Markdown, such as <!-- TODO owner: ... -->.
// They are cut from the source before Markdown reads it, so no Markdown shape (an indented code
// block, a note opened mid-line, a blank line inside a note) can turn one into visible text.

const NOTE = /<!--[\s\S]*?-->/g;

/** The Markdown source with every closed note removed. */
export function stripNotes(source: string): string {
  return source.replace(NOTE, '');
}

/**
 * The line (counted from 1) of the first note that is not closed, or null when every note is.
 * A note is not closed when no "-->" follows it, or when another "<!--" opens before its "-->"
 * (a mistyped ending such as "->" would otherwise run on to the next note's end).
 */
export function unclosedNoteLine(source: string): number | null {
  for (let at = source.indexOf('<!--'); at !== -1; at = source.indexOf('<!--', at + 4)) {
    const close = source.indexOf('-->', at + 4);
    const next = source.indexOf('<!--', at + 4);
    if (close === -1 || (next !== -1 && next < close)) return source.slice(0, at).split('\n').length;
  }
  return null;
}

/** The build-stopping message for an unclosed note in `file`, or null when there is none. */
export function unclosedNoteMessage(file: string, source: string): string | null {
  const line = unclosedNoteLine(source);
  return line === null ? null : `${file}: the note that starts on line ${line} has no closing "-->". Add "-->" where the note ends.`;
}

/** Remark plugin: removes notes from the source before it is parsed. */
export default function remarkStripNotes(this: { parser?: (doc: string, file: unknown) => unknown }): void {
  const parse = this.parser;
  if (!parse) throw new Error('remarkStripNotes must come after the Markdown parser');
  this.parser = (doc: string, file: unknown) => parse(stripNotes(String(doc)), file);
}
