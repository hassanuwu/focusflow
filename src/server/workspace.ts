"use server";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { change } from "./action";
import { db } from "./db";
import { addSampleData } from "./sample";
import { findUser, SESSION_COOKIE } from "./user";

const timezoneField = z.string().refine((zone) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}, "Unknown time zone");

// The sample term is several hundred rows. A busy server needs longer than the usual 5 seconds.
const SETUP_LIMIT = { timeout: 20_000, maxWait: 10_000 };

const startFields = z.object({ timezone: timezoneField, sample: z.boolean() });

/** Makes a private workspace for this browser and opens it. */
export async function startWorkspace(input: z.input<typeof startFields>) {
  const { timezone, sample } = startFields.parse(input);
  if (!(await findUser())) {
    const sessionToken = randomBytes(32).toString("base64url");
    await db.$transaction(async (tx) => {
      const user = await tx.user.create({ data: { sessionToken, timezone } });
      if (sample) await addSampleData(tx, user.id, timezone);
    }, SETUP_LIMIT);
    (await cookies()).set(SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
    });
  }
  redirect("/dashboard");
}

/** Empties the workspace. With sample: true it is filled with the sample term again. */
export async function resetWorkspace(input: { sample: boolean }) {
  return change(z.object({ sample: z.boolean() }), input, async (user, { sample }) => {
    await db.$transaction(async (tx) => {
      const mine = { where: { userId: user.id } };
      await tx.studyBlock.deleteMany(mine);
      await tx.focusSession.deleteMany(mine);
      await tx.task.deleteMany(mine);
      await tx.habit.deleteMany(mine);
      await tx.exam.deleteMany(mine);
      await tx.note.deleteMany(mine);
      await tx.subject.deleteMany(mine);
      if (sample) await addSampleData(tx, user.id, user.timezone);
    }, SETUP_LIMIT);
  });
}
