"use server";
import { z } from "zod";
import { dayField, idField, optionalId, optionalText, titleField } from "@/lib/fields";
import { nowIn } from "@/lib/days";
import { assertOwnSubject, change, UserError } from "./action";
import { db } from "./db";

const taskFields = z.object({
  title: titleField,
  details: optionalText,
  subjectId: optionalId,
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
  dueOn: dayField.nullable(),
  estimateMinutes: z.number().int().min(5, "Plan at least 5 minutes").max(600, "Split work longer than 10 hours"),
});
export type TaskInput = z.input<typeof taskFields>;

export async function createTask(input: TaskInput) {
  return change(taskFields, input, async (user, data) => {
    await assertOwnSubject(user.id, data.subjectId);
    await db.task.create({ data: { ...data, userId: user.id } });
  });
}

export async function updateTask(input: TaskInput & { id: string }) {
  return change(taskFields.extend({ id: idField }), input, async (user, { id, ...data }) => {
    await assertOwnSubject(user.id, data.subjectId);
    const { count } = await db.task.updateMany({ where: { id, userId: user.id }, data });
    if (count === 0) throw new UserError("That task no longer exists");
  });
}

export async function setTaskDone(input: { id: string; done: boolean }) {
  return change(z.object({ id: idField, done: z.boolean() }), input, async (user, { id, done }) => {
    const { count } = await db.task.updateMany({
      where: { id, userId: user.id },
      data: done
        ? { completedAt: new Date(), completedOn: nowIn(user.timezone).day }
        : { completedAt: null, completedOn: null },
    });
    if (count === 0) throw new UserError("That task no longer exists");
  });
}

export async function deleteTask(input: { id: string }) {
  return change(z.object({ id: idField }), input, async (user, { id }) => {
    await db.task.deleteMany({ where: { id, userId: user.id } });
  });
}
