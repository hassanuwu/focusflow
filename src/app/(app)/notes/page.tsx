import type { Metadata } from "next";
import { EmptyState } from "@/components/common/EmptyState";
import { NewNoteButton } from "@/components/notes/NewNoteButton";
import { NoteEditor } from "@/components/notes/NoteEditor";
import { NoteList, type NoteListItem } from "@/components/notes/NoteList";
import { NoteSearch } from "@/components/notes/NoteSearch";
import { ResumeDrafts } from "@/components/notes/ResumeDrafts";
import { nowIn, relativeDay } from "@/lib/days";
import { excerpt, markMatches, searchTerms } from "@/lib/note-search";
import { cn } from "@/lib/utils";
import { db } from "@/server/db";
import { getToday } from "@/server/user";

export const metadata: Metadata = { title: "Notes" };

const noteFields = {
  id: true, title: true, body: true, pinned: true, updatedAt: true, subjectId: true,
  subject: { select: { name: true, color: true } },
} as const;

/** A search for "100%" means the percent sign, not "anything". */
const literal = (term: string) => term.replace(/[\\%_]/g, "\\$&");

export default async function NotesPage({ searchParams }: PageProps<"/notes">) {
  const [{ user, day }, params] = await Promise.all([getToday(), searchParams]);
  const query = typeof params.q === "string" ? params.q.slice(0, 200) : "";
  const askedId = typeof params.note === "string" ? params.note : null;
  const terms = searchTerms(query);

  const [notes, asked, subjects] = await Promise.all([
    db.note.findMany({
      where: {
        userId: user.id,
        AND: terms.map((term) => ({
          OR: [
            { title: { contains: literal(term), mode: "insensitive" as const } },
            { body: { contains: literal(term), mode: "insensitive" as const } },
          ],
        })),
      },
      select: noteFields,
      orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
    }),
    askedId ? db.note.findFirst({ where: { id: askedId, userId: user.id }, select: noteFields }) : null,
    db.subject.findMany({
      where: { userId: user.id },
      select: { id: true, name: true, color: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // Wide screens always show a note. Phones show the list until one is picked.
  const open = askedId ? asked : (notes[0] ?? null);
  const items: NoteListItem[] = notes.map((note) => ({
    id: note.id,
    title: markMatches(note.title || "Untitled", terms),
    excerpt: markMatches(excerpt(note.body, terms), terms),
    pinned: note.pinned,
    edited: relativeDay(nowIn(user.timezone, note.updatedAt).day, day),
    subject: note.subject,
  }));
  const isEmpty = items.length === 0 && !query && !askedId;

  return (
    <div className="md:grid md:grid-cols-[17rem_minmax(0,1fr)] md:gap-10">
      <ResumeDrafts />
      <section
        aria-label="All notes"
        className={cn("md:sticky md:top-9 md:flex md:max-h-[calc(100dvh-4.5rem)] md:flex-col", askedId && "max-md:hidden")}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h1 className="text-2xl font-medium tracking-tight">Notes</h1>
          {!isEmpty && <NewNoteButton />}
        </div>
        {!isEmpty && <NoteSearch query={query} />}
        {items.length > 0 && <NoteList items={items} openId={open?.id ?? null} picked={askedId !== null} query={query} />}
        {items.length === 0 && query && (
          <p className="py-6 text-sm text-muted-foreground">No note has “{query.trim()}” in it. Try fewer words.</p>
        )}
        {isEmpty && (
          <EmptyState title="No notes yet" text="Keep what you want to find again: a formula, a summary of a reading, a question for class.">
            <NewNoteButton />
          </EmptyState>
        )}
      </section>

      <section aria-label="Open note" className={cn("min-w-0 md:min-h-[calc(100dvh-6.25rem)] md:border-l md:pl-10", !askedId && "max-md:hidden", isEmpty && "md:border-transparent")}>
        {open && (
          <NoteEditor
            key={open.id}
            note={{
              id: open.id,
              title: open.title,
              body: open.body,
              updatedAt: open.updatedAt.getTime(),
              pinned: open.pinned,
              subjectId: open.subjectId,
            }}
            subjects={subjects}
            query={query}
            picked={askedId !== null}
          />
        )}
        {askedId && !asked && (
          <EmptyState title="This note is gone" text="It was deleted, or the link belongs to another workspace.">
            <NewNoteButton />
          </EmptyState>
        )}
      </section>
    </div>
  );
}
