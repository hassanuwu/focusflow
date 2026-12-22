"use server";
import { z } from "zod";
import { dayField, idField, minuteField, optionalId, optionalText, titleField } from "@/lib/fields";
import { assertOwnSubject, change, UserError } from "./action";
import { db } from "./db";

const examFields = z.object({
  title: titleField,
  subjectId: optionalId,
  day: dayField,
  startMinute: minuteField.max(1439).nullable(),
  room: optionalText,
});
export type ExamInput = z.input<typeof examFields>;

export async function createExam(input: ExamInput) {
  return change(examFields, input, async (user, data) => {
    await assertOwnSubject(user.id, data.subjectId);
    await db.exam.create({ data: { ...data, userId: user.id } });
  });
}

export async function updateExam(input: ExamInput & { id: string }) {
  return change(examFields.extend({ id: idField }), input, async (user, { id, ...data }) => {
    await assertOwnSubject(user.id, data.subjectId);
    const { count } = await db.exam.updateMany({ where: { id, userId: user.id }, data });
    if (count === 0) throw new UserError("That exam no longer exists");
  });
}

export async function deleteExam(input: { id: string }) {
  return change(z.object({ id: idField }), input, async (user, { id }) => {
    await db.exam.deleteMany({ where: { id, userId: user.id } });
  });
}
