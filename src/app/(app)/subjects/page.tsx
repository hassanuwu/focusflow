import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { SubjectDot } from "@/components/common/SubjectDot";
import { NewSubjectButton } from "@/components/subjects/NewSubjectButton";
import { formatDuration } from "@/lib/days";
import { SUBJECT_COLORS } from "@/lib/subject-colors";
import { countdown, weekRange } from "@/lib/subject-view";
import { cn } from "@/lib/utils";
import { db } from "@/server/db";
import { getToday } from "@/server/user";

export const metadata: Metadata = { title: "Subjects" };

export default async function SubjectsPage() {
  const { user, day } = await getToday();
  const [subjects, focus] = await Promise.all([
    db.subject.findMany({
      where: { userId: user.id },
      select: {
        id: true, name: true, color: true, teacher: true,
        _count: { select: { tasks: { where: { completedOn: null } } } },
        exams: { where: { day: { gte: day } }, orderBy: [{ day: "asc" }, { startMinute: "asc" }], take: 1, select: { title: true, day: true } },
      },
      orderBy: { name: "asc" },
    }),
    db.focusSession.groupBy({ by: ["subjectId"], where: { userId: user.id, day: weekRange(day) }, _sum: { minutes: true } }),
  ]);
  const minutes = new Map(focus.map((row) => [row.subjectId, row._sum.minutes ?? 0]));
  const newColor = SUBJECT_COLORS.find((color) => !subjects.some((subject) => subject.color === color)) ?? SUBJECT_COLORS[0];

  return (
    <>
      <PageHeader title="Subjects">
        <NewSubjectButton newColor={newColor} />
      </PageHeader>
      {subjects.length === 0 ? (
        <EmptyState title="No subjects yet" text="Add one for each class you take. Tasks, notes, exams and focus time can then be sorted by subject." />
      ) : (
        <ul className="divide-y border-y">
          {subjects.map((subject) => {
            const exam = subject.exams[0];
            const open = subject._count.tasks;
            const focused = minutes.get(subject.id);
            return (
              <li key={subject.id}>
                <Link
                  href={`/subjects/${subject.id}`}
                  className="group grid gap-x-6 gap-y-1 rounded-lg py-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:grid-cols-[minmax(0,1.3fr)_8rem_10rem_minmax(0,1.2fr)] md:items-baseline"
                >
                  <span className="min-w-0">
                    <span className="flex items-baseline gap-2.5 font-medium">
                      <SubjectDot color={subject.color} className="size-2.5" />
                      <span className="min-w-0 break-words underline-offset-4 group-hover:underline">{subject.name}</span>
                    </span>
                    {subject.teacher && <span className="mt-0.5 block pl-5 text-sm break-words text-muted-foreground">{subject.teacher}</span>}
                  </span>
                  <span className="flex flex-wrap gap-x-4 pl-5 text-sm tabular-nums md:contents">
                    <span>{open === 0 ? <Quiet>No open tasks</Quiet> : `${open} open ${open === 1 ? "task" : "tasks"}`}</span>
                    <span>{focused ? `${formatDuration(focused)} this week` : <Quiet>No focus this week</Quiet>}</span>
                  </span>
                  <span className={cn("min-w-0 pl-5 text-sm break-words md:pl-0", !exam && "max-md:hidden")}>
                    {exam ? <>{exam.title} <Quiet>{countdown(exam.day, day)}</Quiet></> : <Quiet>No exam planned</Quiet>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function Quiet({ children }: { children: React.ReactNode }) {
  return <span className="text-muted-foreground">{children}</span>;
}
