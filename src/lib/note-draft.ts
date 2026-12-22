// Decides what may be saved when a note was changed in more than one place.

export type NoteText = { title: string; body: string };
export type NoteVersion = NoteText & { updatedAt: number };

/** Text being written. base is the saved version it started from, sent is what the last save tried to store. */
export type Draft = NoteText & { base: number; sent: NoteText | null };

export function sameText(a: NoteText, b: NoteText): boolean {
  return a.title === b.title && a.body === b.body;
}

/** The database holds another version than the draft started from.
 *  "saved": it already has this text. "save": it is our own earlier save, so go on.
 *  "conflict": someone else wrote it, for example another tab. */
export function compareWithSaved(draft: Draft, current: NoteText): "saved" | "save" | "conflict" {
  if (sameText(draft, current)) return "saved";
  if (draft.sent && sameText(draft.sent, current)) return "save";
  return "conflict";
}
