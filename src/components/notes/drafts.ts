// Holds the text being written, outside React, so it survives switching notes and page refreshes.
// Every keystroke is also kept in this browser until the database has it, so a reload loses nothing.
import { compareWithSaved, sameText, type Draft, type NoteText, type NoteVersion } from "@/lib/note-draft";
import { saveNote } from "@/server/notes";

const SAVE_AFTER_MS = 800;
const PREFIX = "focusflow:note:";

type DraftState =
  | { state: "unsaved" | "saving" | "saved" | "gone" }
  | { state: "failed"; problem: string | null }
  | { state: "conflict"; other: NoteVersion };
export type LiveDraft = Draft & DraftState;

const drafts = new Map<string, LiveDraft>();
const timers = new Map<string, number>();
const listeners = new Set<() => void>();

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function getDraft(id: string): LiveDraft | undefined {
  return drafts.get(id);
}

function put(id: string, draft: LiveDraft) {
  drafts.set(id, draft);
  if (draft.state === "saved" || draft.state === "gone") localStorage.removeItem(PREFIX + id);
  else {
    const { title, body, base, sent } = draft;
    localStorage.setItem(PREFIX + id, JSON.stringify({ title, body, base, sent } satisfies Draft));
  }
  listeners.forEach((listener) => listener());
}

/** What the editor shows: the draft, unless the server has something newer and nothing is waiting to be saved. */
export function newest(note: NoteVersion, draft: LiveDraft | undefined): NoteText & { base: number } {
  if (draft && (draft.state !== "saved" || draft.base >= note.updatedAt)) return draft;
  return { title: note.title, body: note.body, base: note.updatedAt };
}

export function editNote(id: string, note: NoteVersion, change: Partial<NoteText>) {
  const draft = drafts.get(id);
  const { title, body, base } = newest(note, draft);
  const text = { title, body, base, ...change };
  // A running save or an open question keeps its state. The new text waits for it.
  if (draft?.state === "saving" || draft?.state === "conflict") put(id, { ...draft, ...text });
  else put(id, { ...text, sent: draft?.sent ?? null, state: "unsaved" });
  window.clearTimeout(timers.get(id));
  timers.set(id, window.setTimeout(() => void flushNote(id), SAVE_AFTER_MS));
}

/** Saves now. One save per note at a time, so they arrive in order. */
export async function flushNote(id: string): Promise<void> {
  window.clearTimeout(timers.get(id));
  const draft = drafts.get(id);
  if (draft?.state !== "unsaved" && draft?.state !== "failed") return;

  const sent = { title: draft.title, body: draft.body };
  put(id, { ...sent, base: draft.base, sent, state: "saving" });
  // A lost connection rejects. The text stays here and the editor offers to try again.
  const result = await saveNote({ id, base: draft.base, ...sent }).catch(() => null);

  const now = drafts.get(id)!;
  const text = { title: now.title, body: now.body, base: now.base, sent };
  if (!result) return put(id, { ...text, state: "failed", problem: null });
  if (result.status === "refused") return put(id, { ...text, state: "failed", problem: result.error });
  if (result.status === "gone") return put(id, { ...text, state: "gone" });
  if (result.status === "saved") {
    if (sameText(now, sent)) return put(id, { ...text, base: result.updatedAt, state: "saved" });
    put(id, { ...text, base: result.updatedAt, state: "unsaved" });
    return flushNote(id);
  }
  const verdict = compareWithSaved({ ...text, sent: draft.sent }, result.current);
  if (verdict === "conflict") return put(id, { ...text, state: "conflict", other: result.current });
  put(id, { ...text, base: result.current.updatedAt, state: verdict === "saved" ? "saved" : "unsaved" });
  return flushNote(id);
}

export function flushAll() {
  for (const id of drafts.keys()) void flushNote(id);
}

/** Saves what an earlier visit left behind, for example after closing the tab right after typing. */
export function resumeDrafts() {
  for (const key of Object.keys(localStorage).filter((name) => name.startsWith(PREFIX))) {
    const id = key.slice(PREFIX.length);
    if (!drafts.has(id)) put(id, { ...(JSON.parse(localStorage.getItem(key)!) as Draft), state: "unsaved" });
  }
  flushAll();
}

export function keepMine(id: string) {
  const draft = drafts.get(id);
  if (draft?.state !== "conflict") return;
  const { title, body, other } = draft;
  put(id, { title, body, base: other.updatedAt, sent: null, state: "unsaved" });
  void flushNote(id);
}

export function takeOther(id: string) {
  const draft = drafts.get(id);
  if (draft?.state !== "conflict") return;
  const { title, body, updatedAt } = draft.other;
  put(id, { title, body, base: updatedAt, sent: null, state: "saved" });
}
