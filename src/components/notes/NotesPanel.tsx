import { NewNoteButton } from "./NewNoteButton";
import { NoteList, type NoteListItem } from "./NoteList";
import { NoteSearch } from "./NoteSearch";

/** Search and every note, on its own page or on the sheet beside an open note. */
export function NotesPanel({ items, openId, query, onPick }: {
  items: NoteListItem[];
  openId: string | null;
  query: string;
  onPick?: (id: string) => void;
}) {
  return (
    <div className="@container">
      <div className="mb-8 flex items-center gap-4 md:mb-10">
        <NoteSearch query={query} />
        <NewNoteButton />
      </div>
      <NoteList items={items} openId={openId} query={query} onPick={onPick} />
      {items.length === 0 && query && <p className="text-muted-foreground">No note has “{query.trim()}” in it. Try fewer words.</p>}
    </div>
  );
}
