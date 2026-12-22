import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { EmptyState } from "@/components/common/EmptyState";
import { SubjectDot } from "@/components/common/SubjectDot";
import { FocusWeek } from "@/components/subjects/FocusWeek";
import { SubjectActions } from "@/components/subjects/SubjectActions";
import { NewTaskButton } from "@/components/tasks/NewTaskButton";
import { TaskList } from "@/components/tasks/TaskList";
import { taskSelect } from "@/components/tasks/taskSelect";
import { formatDay, formatTime, nowIn, relativeDay } from "@/lib/days";
import { countdown, weekMinutes, weekRange } from "@/lib/subject-view";
import { groupByTime } from "@/lib/task-view";
import { db } from "@/server/db";
import { getToday, getUser } from "@/server/user";

type Props = PageProps<"/subjects/[id]">;

const findSubject = cache(async (id: string) => {
  const user = await getUser();
  return db.subject.findFirst({ where: { id, userId: user.id }, select: { id: true, name: true, color: true, teacher: true } });
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const subject = await findSubject((await params).id);
  return { title: subject?.name ?? "Subject not found" };
}

export default async function SubjectPage({ params }: Props) {
  const { user, day } = await getToday();
  const subject = await findSubject((await params).id);
  if (!subject) notFound();

  const own = { userId: user.id, subjectId: subject.id };
  const [subjects, tasks, exams, classes, notes, sessions] = await Promise.all([
    db.subject.findMany({ where: { userId: user.id }, select: { id: true, name: true, color: true }, orderBy: { name: "asc" } }),
    db.task.findMany({
      where: { ...own, completedOn: null },
      select: taskSelect,
      orderBy: [{ dueOn: { sort: "asc", nulls: "last" } }, { priority: "desc" }, { createdAt: "asc" }],
    }),
    db.exam.findMany({
      where: { ...own, day: { gte: day } },
      select: { id: true, title: true, day: true, startMinute: true, room: true },
      orderBy: [{ day: "asc" }, { startMinute: "asc" }],
    }),
    db.classSlot.findMany({ where: own, select: { id: true, weekday: true, startMinute: true, endMinute: true, room: true }, orderBy: { startMinute: "asc" } }),
    db.note.findMany({ where: own, select: { id: true, title: true, updatedAt: true }, orderBy: { updatedAt: "desc" }, take: 5 }),
    db.focusSession.findMany({ where: { ...own, day: weekRange(day) }, select: { day: true, minutes: true } }),
  ]);
  const week = weekMinutes(sessions, day);
  // The whole page is about this subject, so the rows do not repeat its name.
  const groups = groupByTime(tasks.map((task) => ({ ...task, subject: null })), day);

  return (
    <>
      <Link
        href="/subjects"
        className="mb-3 -ml-1.5 inline-flex h-10 items-center gap-1 rounded-lg pr-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Subjects
      </Link>
      <header className="mb-10 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="flex items-baseline gap-3 text-2xl font-medium tracking-tight">
            <SubjectDot color={subject.color} className="size-3" />
            <span className="min-w-0 break-words">{subject.name}</span>
          </h1>
          {subject.teacher && <p className="mt-1 pl-6 text-sm break-words text-muted-foreground">{subject.teacher}</p>}
        </div>
        <SubjectActions subject={subject} />
      </header>

      <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-lg font-medium">Open tasks</h2>
            <NewTaskButton subjects={subjects} subjectId={subject.id} variant="outline" />
          </div>
          {groups.length === 0 ? (
            <EmptyState title="No open tasks" text={`Nothing left to do for ${subject.name}.`} />
          ) : (
            <TaskList groups={groups} today={day} subjects={subjects} />
          )}
        </div>

        <div className="grid content-start gap-10 sm:max-lg:grid-cols-2">
          <Part title="Focus this week">
            <FocusWeek week={week} today={day} />
          </Part>
          <Part title="Upcoming exams">
            {exams.length === 0 ? (
              <Nothing>No exam planned. Add one in the <TextLink href="/planner">planner</TextLink>.</Nothing>
            ) : (
              <ul className="grid gap-4">
                {exams.map((exam) => (
                  <li key={exam.id} className="text-sm">
                    <p className="flex justify-between gap-4">
                      <span className="min-w-0 break-words">{exam.title}</span>
                      <span className="shrink-0 tabular-nums">{countdown(exam.day, day)}</span>
                    </p>
                    <p className="mt-0.5 text-muted-foreground tabular-nums">
                      {formatDay(exam.day, { weekday: "short", month: "short", day: "numeric" })}
                      {exam.startMinute !== null && ` at ${formatTime(exam.startMinute)}`}
                      {exam.room && `, ${exam.room}`}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Part>
          <Part title="Classes">
            {classes.length === 0 ? (
              <Nothing>No class times yet. Add them in the <TextLink href="/planner">planner</TextLink>.</Nothing>
            ) : (
              <ul className="grid gap-2 text-sm">
                {[...classes].sort((a, b) => ((a.weekday + 6) % 7) - ((b.weekday + 6) % 7)).map((slot) => (
                  <li key={slot.id} className="grid grid-cols-[2.75rem_6.5rem_minmax(0,1fr)] tabular-nums">
                    <span>{WEEKDAYS[slot.weekday]}</span>
                    <span>{formatTime(slot.startMinute)} to {formatTime(slot.endMinute)}</span>
                    <span className="break-words text-muted-foreground">{slot.room}</span>
                  </li>
                ))}
              </ul>
            )}
          </Part>
          <Part title="Recent notes">
            {notes.length === 0 ? (
              <Nothing>No notes yet. Write one in <TextLink href="/notes">notes</TextLink>.</Nothing>
            ) : (
              <ul className="-my-2">
                {notes.map((note) => (
                  <li key={note.id}>
                    <Link href={`/notes?note=${note.id}`} className="group flex min-h-10 items-center justify-between gap-4 rounded-lg text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                      <span className="min-w-0 truncate underline-offset-4 group-hover:underline">{note.title || "Untitled"}</span>
                      <span className="shrink-0 text-muted-foreground tabular-nums">{relativeDay(nowIn(user.timezone, note.updatedAt).day, day)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Part>
        </div>
      </div>
    </>
  );
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 border-b pb-2 text-sm font-medium">{title}</h2>
      {children}
    </section>
  );
}

function Nothing({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="text-foreground underline underline-offset-4">{children}</Link>;
}
