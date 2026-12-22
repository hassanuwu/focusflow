import { db } from "@/server/db";
import { getToday } from "@/server/user";

const own = { omit: { userId: true } } as const;

/** Everything in this workspace as one file. The session token is the key to the workspace, so it stays out. */
export async function GET() {
  const { user, day } = await getToday();
  const data = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: {
      name: true, timezone: true, dayStartMinute: true, dayEndMinute: true, dailyGoalMinutes: true,
      focusMinutes: true, breakMinutes: true, longBreakMinutes: true, longBreakEvery: true, createdAt: true,
      subjects: own, tasks: own, classes: own, studyBlocks: own, sessions: own, exams: own, notes: own,
      habits: { omit: { userId: true }, include: { checks: { select: { day: true } } } },
    },
  });
  const { subjects, tasks, classes, studyBlocks, sessions, exams, habits, notes, ...settings } = data;
  const file = { exportedOn: day, settings, subjects, tasks, classes, studyBlocks, focusSessions: sessions, exams, habits, notes };
  return new Response(JSON.stringify(file, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="focusflow-${day}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
