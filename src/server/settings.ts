"use server";
import { cookies } from "next/headers";
import type { z } from "zod";
import { profileFields, studyDayFields, themeFields, timerFields } from "@/lib/settings-fields";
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

/** The theme belongs to this browser, not to the workspace. The root layout reads the cookie. */
export async function saveTheme(input: z.input<typeof themeFields>) {
  return change(themeFields, input, async (_user, { theme }) => {
    const store = await cookies();
    if (theme === "system") store.delete("theme");
    else {
      store.set("theme", theme, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 365,
        path: "/",
      });
    }
  });
}
