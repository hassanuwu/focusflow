import "server-only";
import { refresh } from "next/cache";
import type { z } from "zod";
import { db } from "./db";
import { getUser } from "./user";

export type ActionResult = { ok: true } | { ok: false; error: string };

type User = Awaited<ReturnType<typeof getUser>>;

/** Runs one change: find the user, check the input, save, then refresh the page on screen.
 *  Wrong input comes back as a sentence for the form. Real failures throw. */
export async function change<Schema extends z.ZodType>(
  schema: Schema,
  input: unknown,
  save: (user: User, data: z.output<Schema>) => Promise<void>,
): Promise<ActionResult> {
  const user = await getUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  try {
    await save(user, parsed.data);
  } catch (error) {
    if (error instanceof UserError) return { ok: false, error: error.message };
    throw error;
  }
  refresh();
  return { ok: true };
}

/** A problem the user can fix. Its message is shown to them. */
export class UserError extends Error {}

/** Ids come from the browser, so check that they point at this user's own things. */
export async function assertOwnSubject(userId: string, subjectId: string | null | undefined) {
  if (!subjectId) return;
  if ((await db.subject.count({ where: { id: subjectId, userId } })) === 0) {
    throw new UserError("That subject no longer exists");
  }
}

export async function assertOwnTask(userId: string, taskId: string | null | undefined) {
  if (!taskId) return;
  if ((await db.task.count({ where: { id: taskId, userId } })) === 0) {
    throw new UserError("That task no longer exists");
  }
}
