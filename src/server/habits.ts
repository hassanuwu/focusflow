"use server";
import { z } from "zod";
import { canTick } from "@/components/habits/history";
import { nowIn } from "@/lib/days";
import { dayField, idField, titleField } from "@/lib/fields";
import { change, UserError } from "./action";
import { db } from "./db";

const habitFields = z.object({
  name: titleField,
  weekdays: z
    .array(z.number().int().min(0).max(6))
    .min(1, "Pick at least one day")
    .transform((days) => [...new Set(days)].sort()),
});
export type HabitInput = z.input<typeof habitFields>;

export async function createHabit(input: HabitInput) {
  return change(habitFields, input, async (user, data) => {
    await db.habit.create({ data: { ...data, userId: user.id, createdOn: nowIn(user.timezone).day } });
  });
}

export async function updateHabit(input: HabitInput & { id: string }) {
  return change(habitFields.extend({ id: idField }), input, async (user, { id, ...data }) => {
    const { count } = await db.habit.updateMany({ where: { id, userId: user.id }, data });
    if (count === 0) throw new UserError("That habit no longer exists");
  });
}

export async function deleteHabit(input: { id: string }) {
  return change(z.object({ id: idField }), input, async (user, { id }) => {
    await db.habit.deleteMany({ where: { id, userId: user.id } });
  });
}

export async function setHabitCheck(input: { habitId: string; day: string; done: boolean }) {
  return change(z.object({ habitId: idField, day: dayField, done: z.boolean() }), input, async (user, { habitId, day, done }) => {
    if (!canTick(day, nowIn(user.timezone).day)) throw new UserError("Only today and the six days before it can be ticked");
    if ((await db.habit.count({ where: { id: habitId, userId: user.id } })) === 0) throw new UserError("That habit no longer exists");
    if (done) await db.habitCheck.createMany({ data: { habitId, day }, skipDuplicates: true });
    else await db.habitCheck.deleteMany({ where: { habitId, day } });
  });
}
