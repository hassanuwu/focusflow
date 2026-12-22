// Small writing help for the note editor. Each function says what to change, the editor applies it.

/** Replace from..to with insert, then select this range. */
export type TextEdit = { from: number; to: number; insert: string; select: [number, number] };

/** Ctrl+B and Ctrl+I: puts the mark around the selection, or takes it away again. */
export function toggleMark(text: string, start: number, end: number, mark: "**" | "_"): TextEdit {
  // "word " would become "**word **", which Markdown does not read as bold.
  while (start < end && /\s/.test(text[start])) start++;
  while (end > start && /\s/.test(text[end - 1])) end--;

  const selected = text.slice(start, end);
  const size = mark.length;
  if (text.slice(start - size, start) === mark && text.slice(end, end + size) === mark && start >= size) {
    return { from: start - size, to: end + size, insert: selected, select: [start - size, end - size] };
  }
  if (selected.length > size * 2 && selected.startsWith(mark) && selected.endsWith(mark)) {
    return { from: start, to: end, insert: selected.slice(size, -size), select: [start, end - size * 2] };
  }
  return { from: start, to: end, insert: mark + selected + mark, select: [start + size, end + size] };
}

const LIST_ITEM = /^([ \t]*)(?:([-*+])|(\d+)([.)])|(>))[ \t]+(\[[ xX]\][ \t]+)?/;

/** Enter in a list starts the next item. Enter on an empty item ends the list. Null means a normal Enter. */
export function continueList(text: string, caret: number): TextEdit | null {
  const lineStart = text.lastIndexOf("\n", caret - 1) + 1;
  const lineEnd = text.indexOf("\n", caret) === -1 ? text.length : text.indexOf("\n", caret);
  const line = text.slice(lineStart, lineEnd);
  const item = LIST_ITEM.exec(line);
  if (!item || caret < lineStart + item[0].length) return null;
  if (line.slice(item[0].length).trim() === "") {
    return { from: lineStart, to: lineEnd, insert: "", select: [lineStart, lineStart] };
  }
  const [, indent, bullet, number, dot, quote, task] = item;
  const marker = number ? `${Number(number) + 1}${dot}` : (bullet ?? quote);
  const insert = `\n${indent}${marker} ${task ? "[ ] " : ""}`;
  return { from: caret, to: caret, insert, select: [caret + insert.length, caret + insert.length] };
}

/** Ticks or unticks the task whose list item starts at this place in the text. */
export function toggleTask(text: string, itemStart: number): string {
  const box = /\[([ xX])\]/.exec(text.slice(itemStart));
  if (!box) throw new Error("No task at this place in the note");
  const at = itemStart + box.index + 1;
  return text.slice(0, at) + (box[1] === " " ? "x" : " ") + text.slice(at + 1);
}
