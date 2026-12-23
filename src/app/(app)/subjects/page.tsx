import type { Metadata } from "next";
import { NewSubjectButton } from "@/components/subjects/NewSubjectButton";
import { SubjectNames } from "@/components/subjects/SubjectNames";
import { ClearIn } from "@/components/tasks/ClearIn";
import { formatDuration } from "@/lib/days";
import { countdown, weekRange } from "@/lib/subject-view";
import { db } from "@/server/db";
import { getToday } from "@/server/user";

export const metadata: Metadata = { title: "Subjects" };

export default async function SubjectsPage() {
  const { user, day } = await getToday();
  const [subjects, focus] = await Promise.all([
    db.subject.findMany({
      where: { userId: user.id },
      select: {
        id: true, name: true,
        _count: { select: { tasks: { where: { completedOn: null } } } },
        exams: { where: { day: { gte: day } }, orderBy: [{ day: "asc" }, { startMinute: "asc" }], take: 1, select: { title: true, day: true } },
      },
      orderBy: { name: "asc" },
    }),
    db.focusSession.groupBy({ by: ["subjectId"], where: { userId: user.id, day: weekRange(day) }, _sum: { minutes: true } }),
  ]);
  const minutes = new Map(focus.map((row) => [row.subjectId, row._sum.minutes ?? 0]));

  const names = subjects.map(({ id, name, exams: [exam], _count }) => {
    const focused = minutes.get(id);
    const tasks = _count.tasks === 0 ? "No open tasks" : `${_count.tasks} open ${_count.tasks === 1 ? "task" : "tasks"}`;
    return {
      id, name,
      exam: exam ? `${exam.title} ${countdown(exam.day, day)}` : null,
      work: focused ? `${tasks}, ${formatDuration(focused)} this week` : tasks,
    };
  });

  return (
    <ClearIn className="grid gap-6 md:min-h-[calc(100dvh-16rem)] md:content-center">
      <h1 className="sr-only">Subjects</h1>
      {names.length === 0 ? (
        <p data-clear="frost" className="text-5xl leading-none font-extralight tracking-[-0.04em] md:text-6xl">No subjects yet</p>
      ) : (
        <SubjectNames subjects={names} />
      )}
      <div data-clear>
        <NewSubjectButton />
      </div>
    </ClearIn>
  );
}
