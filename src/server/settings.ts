"use server";
import type { z } from "zod";
import { profileFields, studyDayFields, timerFields } from "@/lib/settings-fields";
import { change } from "./action";
import { db } from "./db";

export async function saveProfile(input: z.input<typeof profileFields>) {
  return change(profileFields, input, async (user, data) => {
    await db.user.update({ where: { id: user.id }, data });
  });
}

export async function saveStudyDay(input: z.input<typeof studyDayFields>) {
  return change(studyDayFields, input, async (user, data) => {
    await db.user.update({ where: { id: user.id }, data });
  });
}

export async function saveTimer(input: z.input<typeof timerFields>) {
  return change(timerFields, input, async (user, data) => {
    await db.user.update({ where: { id: user.id }, data });
  });
}
