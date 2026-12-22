"use server";
import { z } from "zod";
import { dayField, idField, minuteField, optionalId, optionalText, titleField } from "@/lib/fields";
import { assertOwnSubject, assertOwnTask, change, UserError } from "./action";
import { db } from "./db";

const endsAfterStart = (item: { startMinute: number; endMinute: number }) => item.endMinute > item.startMinute;
const BAD_TIMES = "The end must be after the start";

const blockFields = z.object({
  title: titleField,
  subjectId: optionalId,
  taskId: optionalId,
  day: dayField,
  startMinute: minuteField,
  endMinute: minuteField,
});
export type StudyBlockInput = z.input<typeof blockFields>;

/** Adds several blocks in one go: all of them or none. */
export async function createStudyBlocks(blocks: StudyBlockInput[]) {
  const schema = z.array(blockFields.refine(endsAfterStart, BAD_TIMES)).min(1, "Pick at least one block").max(50, "Add at most 50 blocks at once");
  return change(schema, blocks, async (user, data) => {
    for (const subjectId of new Set(data.map((block) => block.subjectId))) await assertOwnSubject(user.id, subjectId);
    for (const taskId of new Set(data.map((block) => block.taskId))) await assertOwnTask(user.id, taskId);
    await db.studyBlock.createMany({ data: data.map((block) => ({ ...block, userId: user.id })) });
  });
}

export async function createStudyBlock(input: StudyBlockInput) {
  return createStudyBlocks([input]);
}

export async function updateStudyBlock(input: StudyBlockInput & { id: string }) {
  const schema = blockFields.extend({ id: idField }).refine(endsAfterStart, BAD_TIMES);
  return change(schema, input, async (user, { id, ...data }) => {
    await assertOwnSubject(user.id, data.subjectId);
    await assertOwnTask(user.id, data.taskId);
    const { count } = await db.studyBlock.updateMany({ where: { id, userId: user.id }, data });
    if (count === 0) throw new UserError("That study block no longer exists");
  });
}

export async function deleteStudyBlock(input: { id: string }) {
  return change(z.object({ id: idField }), input, async (user, { id }) => {
    await db.studyBlock.deleteMany({ where: { id, userId: user.id } });
  });
}

const classFields = z.object({
  subjectId: z.uuid("Pick a subject"),
  weekday: z.number().int().min(0).max(6),
  startMinute: minuteField,
  endMinute: minuteField,
  room: optionalText,
});
export type ClassInput = z.input<typeof classFields>;

export async function createClass(input: ClassInput) {
  return change(classFields.refine(endsAfterStart, BAD_TIMES), input, async (user, data) => {
    await assertOwnSubject(user.id, data.subjectId);
    await db.classSlot.create({ data: { ...data, userId: user.id } });
  });
}

export async function updateClass(input: ClassInput & { id: string }) {
  const schema = classFields.extend({ id: idField }).refine(endsAfterStart, BAD_TIMES);
  return change(schema, input, async (user, { id, ...data }) => {
    await assertOwnSubject(user.id, data.subjectId);
    const { count } = await db.classSlot.updateMany({ where: { id, userId: user.id }, data });
    if (count === 0) throw new UserError("That class no longer exists");
  });
}

export async function deleteClass(input: { id: string }) {
  return change(z.object({ id: idField }), input, async (user, { id }) => {
    await db.classSlot.deleteMany({ where: { id, userId: user.id } });
  });
}
