import type { Metadata } from "next";
import { minutesPlannedBefore } from "@/components/planner/examPrep";
import { PlannerView } from "@/components/planner/PlannerView";
import { addDays, startOfWeek } from "@/lib/days";
import { dayField } from "@/lib/fields";
import { db } from "@/server/db";
import { getToday } from "@/server/user";

export const metadata: Metadata = { title: "Planner" };

const blockFields = { id: true, title: true, subjectId: true, taskId: true, day: true, startMinute: true, endMinute: true } as const;

export default async function Page({ searchParams }: PageProps<"/planner">) {
  const { week, view } = await searchParams;
  const { user, day: today, minute } = await getToday();
  // Any day in the address works. It opens the week that holds it.
  const asked = dayField.safeParse(week);
  const monday = startOfWeek(asked.success ? asked.data : today);
  const sunday = addDays(monday, 6);
  const inWeek = { gte: monday, lte: sunday };

  const [subjects, tasks, classes, blocks, exams, upcoming, ahead] = await Promise.all([
    db.subject.findMany({ where: { userId: user.id }, select: { id: true, name: true, color: true }, orderBy: { name: "asc" } }),
    db.task.findMany({
      // Open tasks, plus finished ones that a block on screen belongs to.
      where: { userId: user.id, OR: [{ completedAt: null }, { studyBlocks: { some: { day: inWeek } } }] },
      select: { id: true, title: true, subjectId: true },
      orderBy: [{ dueOn: { sort: "asc", nulls: "last" } }, { title: "asc" }],
    }),
    db.classSlot.findMany({
      where: { userId: user.id },
      select: { id: true, subjectId: true, weekday: true, startMinute: true, endMinute: true, room: true },
      orderBy: { startMinute: "asc" },
    }),
    db.studyBlock.findMany({ where: { userId: user.id, day: inWeek }, select: blockFields, orderBy: { startMinute: "asc" } }),
    db.exam.findMany({
      where: { userId: user.id, day: inWeek },
      select: { id: true, title: true, subjectId: true, day: true, startMinute: true, room: true },
    }),
    db.exam.findMany({
      where: { userId: user.id, day: { gte: today } },
      select: { id: true, title: true, subjectId: true, day: true, startMinute: true, room: true, subject: { select: { name: true, color: true } } },
      orderBy: [{ day: "asc" }, { startMinute: "asc" }],
    }),
    db.studyBlock.findMany({ where: { userId: user.id, day: { gte: today }, subjectId: { not: null } }, select: blockFields }),
  ]);

  return (
    <PlannerView
      view={view === "timetable" ? "timetable" : "week"}
      monday={monday}
      timezone={user.timezone}
      now={{ day: today, minute }}
      dayHours={{ startMinute: user.dayStartMinute, endMinute: user.dayEndMinute }}
      subjects={subjects}
      tasks={tasks}
      classes={classes}
      blocks={blocks}
      exams={exams}
      upcoming={upcoming.map(({ subjectId, ...exam }) => ({
        ...exam,
        plannedMinutes: minutesPlannedBefore({ ...exam, subjectId }, ahead, { day: today, minute }),
      }))}
    />
  );
}
