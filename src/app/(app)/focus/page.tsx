import type { Metadata } from "next";
import { FocusTimer } from "@/components/focus/FocusTimer";
import { TodaySessions } from "@/components/focus/TodaySessions";
import { nowIn } from "@/lib/days";
import { db } from "@/server/db";
import { getToday } from "@/server/user";

export const metadata: Metadata = { title: "Focus" };

export default async function Page({ searchParams }: PageProps<"/focus">) {
  const { user, day } = await getToday();
  const { task: wanted } = await searchParams;
  const subject = { select: { name: true, color: true } };
  const [tasks, subjects, sessions] = await Promise.all([
    db.task.findMany({
      where: { userId: user.id, completedOn: null },
      select: { id: true, title: true, subject },
      orderBy: [{ dueOn: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }, { title: "asc" }],
    }),
    db.subject.findMany({ where: { userId: user.id }, select: { id: true, name: true, color: true }, orderBy: { name: "asc" } }),
    db.focusSession.findMany({
      where: { userId: user.id, day },
      select: { id: true, startedAt: true, minutes: true, completed: true, task: { select: { title: true } }, subject },
      orderBy: { startedAt: "desc" },
    }),
  ]);

  return (
    <>
      <FocusTimer
        lengths={{
          focusMinutes: user.focusMinutes, breakMinutes: user.breakMinutes,
          longBreakMinutes: user.longBreakMinutes, longBreakEvery: user.longBreakEvery,
        }}
        tasks={tasks}
        subjects={subjects}
        timezone={user.timezone}
        openTaskId={tasks.find((task) => task.id === wanted)?.id ?? null}
      />
      <TodaySessions
        goalMinutes={user.dailyGoalMinutes}
        sessions={sessions.map(({ startedAt, task, ...session }) => ({
          ...session, task: task?.title ?? null, startMinute: nowIn(user.timezone, startedAt).minute,
        }))}
      />
    </>
  );
}
