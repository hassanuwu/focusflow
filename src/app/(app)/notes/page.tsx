import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/common/EmptyState";
import { NewNoteButton } from "@/components/notes/NewNoteButton";
import { NoteEditor } from "@/components/notes/NoteEditor";
import type { NoteListItem } from "@/components/notes/NoteList";
import { NotesDrawer } from "@/components/notes/NotesDrawer";
import { NotesPanel } from "@/components/notes/NotesPanel";
import { ResumeDrafts } from "@/components/notes/ResumeDrafts";
import { Button } from "@/components/ui/button";
import { nowIn, relativeDay } from "@/lib/days";
import { notesAddress } from "@/lib/note-address";
import { excerpt, markMatches, searchTerms } from "@/lib/note-search";
import { db } from "@/server/db";
import { getToday } from "@/server/user";

export const metadata: Metadata = { title: "Notes" };

const noteFields = {
  id: true, title: true, body: true, pinned: true, updatedAt: true, subjectId: true,
  subject: { select: { name: true } },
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
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const items: NoteListItem[] = notes.map((note) => ({
    id: note.id,
    title: markMatches(note.title || "Untitled", terms),
    excerpt: markMatches(excerpt(note.body, terms), terms),
    pinned: note.pinned,
    edited: relativeDay(nowIn(user.timezone, note.updatedAt).day, day),
    subject: note.subject,
  }));

  return (
    <>
      <ResumeDrafts />
      <h1 className="sr-only">Notes</h1>
      {!askedId && (items.length > 0 || query) && (
        <section aria-label="All notes">
          <NotesPanel items={items} openId={null} query={query} />
        </section>
      )}
      {!askedId && items.length === 0 && !query && (
        <EmptyState title="No notes yet" text="A formula, a summary, a question for class.">
          <NewNoteButton />
        </EmptyState>
      )}
      {asked && (
        // One tall sheet that goes past the bottom of the window. The glass is a layer of its own, so the text does not move or fade with it.
        <section aria-label="Open note" className="relative isolate -mx-3 -mt-4 -mb-32 min-h-[calc(100dvh-1rem)] max-w-[46rem] px-5 pt-4 pb-40 md:mx-auto md:mt-0 md:-mb-36 md:min-h-[calc(100dvh-6rem)] md:px-16">
          <div className="glass absolute inset-0 -z-10 rounded-t-[1.75rem] animate-in fade-in-0 slide-in-from-bottom-10 duration-700 ease-out motion-reduce:animate-none" aria-hidden />
          <NotesDrawer items={items} openId={asked.id} query={query} />
          <NoteEditor
            key={asked.id}
            note={{
              id: asked.id,
              title: asked.title,
              body: asked.body,
              updatedAt: asked.updatedAt.getTime(),
              pinned: asked.pinned,
              subjectId: asked.subjectId,
            }}
            subjects={subjects}
            query={query}
          />
        </section>
      )}
      {askedId && !asked && (
        <EmptyState title="This note is gone" text="It was deleted, or the link belongs to another workspace.">
          <Button asChild className="h-11 rounded-full px-5">
            <Link href={notesAddress(null, query)}>See all notes</Link>
          </Button>
        </EmptyState>
      )}
    </>
  );
}
