"use server";
import { redirect, RedirectType } from "next/navigation";
import { z } from "zod";
import { idField, optionalId } from "@/lib/fields";
import type { NoteVersion } from "@/lib/note-draft";
import { assertOwnSubject, change, UserError } from "./action";
import { db } from "./db";

export async function createNote() {
  return change(z.undefined(), undefined, async (user) => {
    const { id } = await db.note.create({ data: { userId: user.id, title: "" }, select: { id: true } });
    redirect(`/notes?note=${id}`);
  });
}

const noteText = z.object({
  id: idField,
  title: z.string().max(160, "Keep the title under 160 characters"),
  body: z.string().max(100_000, "Keep a note under 100,000 characters"),
  base: z.number().int(),
});

export type SaveResult =
  | { status: "saved"; updatedAt: number }
  | { status: "changed"; current: NoteVersion }
  | { status: "gone" }
  | { status: "refused"; error: string };

/** Saves only on top of the version the writer started from, so an old or slow save can never replace newer text. */
export async function saveNote(input: z.input<typeof noteText>): Promise<SaveResult> {
  let saved: SaveResult = { status: "gone" };
  const result = await change(noteText, input, async (user, { id, base, title, body }) => {
    const updatedAt = new Date();
    const { count } = await db.note.updateMany({
      where: { id, userId: user.id, updatedAt: new Date(base) },
      data: { title, body, updatedAt },
    });
    if (count === 1) {
      saved = { status: "saved", updatedAt: updatedAt.getTime() };
      return;
    }
    const current = await db.note.findFirst({
      where: { id, userId: user.id },
      select: { title: true, body: true, updatedAt: true },
    });
    if (current) saved = { status: "changed", current: { ...current, updatedAt: current.updatedAt.getTime() } };
  });
  return result.ok ? saved : { status: "refused", error: result.error };
}

// Pin and subject are written with SQL because Prisma would also move updatedAt,
// which marks a new version of the text.
export async function setNotePinned(input: { id: string; pinned: boolean }) {
  return change(z.object({ id: idField, pinned: z.boolean() }), input, async (user, { id, pinned }) => {
    const count = await db.$executeRaw`UPDATE "Note" SET "pinned" = ${pinned} WHERE "id" = ${id} AND "userId" = ${user.id}`;
    if (count === 0) throw new UserError("That note no longer exists");
  });
}

export async function setNoteSubject(input: { id: string; subjectId: string | null }) {
  return change(z.object({ id: idField, subjectId: optionalId }), input, async (user, { id, subjectId }) => {
    await assertOwnSubject(user.id, subjectId);
    const count = await db.$executeRaw`UPDATE "Note" SET "subjectId" = ${subjectId} WHERE "id" = ${id} AND "userId" = ${user.id}`;
    if (count === 0) throw new UserError("That note no longer exists");
  });
}

/** Deletes the note and goes back to the list, with the search still in place. */
export async function deleteNote(input: { id: string; query: string }) {
  return change(z.object({ id: idField, query: z.string() }), input, async (user, { id, query }) => {
    await db.note.deleteMany({ where: { id, userId: user.id } });
    redirect(query ? `/notes?${new URLSearchParams({ q: query })}` : "/notes", RedirectType.replace);
  });
}
