"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { idField } from "@/lib/fields";
import { SUBJECT_COLORS } from "@/lib/subject-colors";
import { change, UserError } from "./action";
import { db } from "./db";

const subjectFields = z.object({
  name: z.string().trim().min(1, "Give it a name").max(60, "Keep the name under 60 characters"),
  teacher: z.string().trim().max(80, "Keep the teacher under 80 characters").transform((teacher) => teacher || null),
  color: z.enum(SUBJECT_COLORS, "Pick a color"),
});
export type SubjectInput = z.input<typeof subjectFields>;

/** "biology" and "Biology" would be the same subject to a person, so upper and lower case count as equal. */
async function assertNameFree(userId: string, name: string, exceptId?: string) {
  const taken = await db.subject.findFirst({
    where: { userId, name: { equals: name, mode: "insensitive" }, id: { not: exceptId } },
    select: { name: true },
  });
  if (taken) throw new UserError(`You already have ${taken.name}. Pick another name.`);
}

export async function createSubject(input: SubjectInput) {
  return change(subjectFields, input, async (user, data) => {
    await assertNameFree(user.id, data.name);
    await db.subject.create({ data: { ...data, userId: user.id } });
  });
}

export async function updateSubject(input: SubjectInput & { id: string }) {
  return change(subjectFields.extend({ id: idField }), input, async (user, { id, ...data }) => {
    await assertNameFree(user.id, data.name, id);
    const { count } = await db.subject.updateMany({ where: { id, userId: user.id }, data });
    if (count === 0) throw new UserError("That subject no longer exists");
  });
}

/** Leaves for the list, because the subject's own page is gone. */
export async function deleteSubject(input: { id: string }) {
  return change(z.object({ id: idField }), input, async (user, { id }) => {
    await db.subject.deleteMany({ where: { id, userId: user.id } });
    redirect("/subjects");
  });
}
