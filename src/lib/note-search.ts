// What the notes list shows: a readable piece of the note, and where the search words are in it.

const EXCERPT_LENGTH = 140;

/** "suez pound" finds notes that hold both words, in any order. */
export function searchTerms(query: string): string[] {
  return [...new Set(query.trim().toLowerCase().split(/\s+/).filter(Boolean))];
}

/** Markdown as one line of plain words. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/^\s*(```|~~~).*$/gm, "")
    .replace(/^\s*\|?[\s:|-]*-{3,}[\s:|-]*$/gm, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^[ \t]*(#{1,6}[ \t]+|>[ \t]?|[-*+][ \t]+(\[[ xX]\][ \t]+)?|\d+[.)][ \t]+)/gm, "")
    .replace(/(\*\*|__|~~|`)/g, "")
    .replace(/(^|\W)[*_](\S(?:[^*_\n]*\S)?)[*_](?=\W|$)/gm, "$1$2")
    .replace(/[ \t]*\|[ \t]*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matcher(terms: string[]): RegExp | null {
  if (terms.length === 0) return null;
  const longestFirst = [...terms].sort((a, b) => b.length - a.length);
  return new RegExp(longestFirst.map((term) => term.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")).join("|"), "giu");
}

/** A short piece of the note around the first match. Without a match it is the beginning. */
export function excerpt(markdown: string, terms: string[], length = EXCERPT_LENGTH): string {
  const text = plainText(markdown);
  if (text.length <= length) return text;
  const match = matcher(terms)?.exec(text)?.index ?? 0;

  let start = Math.max(0, Math.min(match - Math.floor(length / 4), text.length - length));
  let end = Math.min(text.length, start + length);
  // Cut between words, but never into the match.
  if (start > 0) {
    const space = text.indexOf(" ", start);
    if (space !== -1 && space < match) start = space + 1;
  }
  if (end < text.length) {
    const space = text.lastIndexOf(" ", end);
    if (space > match) end = space;
  }
  return `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
}

export type Piece = { text: string; match: boolean };

/** Splits text so the matching pieces can be marked. */
export function markMatches(text: string, terms: string[]): Piece[] {
  const pattern = matcher(terms);
  if (!pattern) return text ? [{ text, match: false }] : [];
  const pieces: Piece[] = [];
  let last = 0;
  for (const found of text.matchAll(pattern)) {
    if (found.index > last) pieces.push({ text: text.slice(last, found.index), match: false });
    pieces.push({ text: found[0], match: true });
    last = found.index + found[0].length;
  }
  if (last < text.length) pieces.push({ text: text.slice(last), match: false });
  return pieces;
}
