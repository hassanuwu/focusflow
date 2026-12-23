import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { FocusWeek } from "@/components/subjects/FocusWeek";
import { SubjectActions } from "@/components/subjects/SubjectActions";
import { ClearIn } from "@/components/tasks/ClearIn";
import { NewTaskButton } from "@/components/tasks/NewTaskButton";
import { TaskList } from "@/components/tasks/TaskList";
import { taskSelect } from "@/components/tasks/taskSelect";
import { formatDay, formatTime, nowIn, relativeDay, type Day } from "@/lib/days";
import { daysLeft, weekMinutes, weekRange } from "@/lib/subject-view";
import { groupByTime } from "@/lib/task-view";
import { db } from "@/server/db";
import { getToday, getUser } from "@/server/user";

type Props = PageProps<"/subjects/[id]">;

const findSubject = cache(async (id: string) => {
  const user = await getUser();
  return db.subject.findFirst({ where: { id, userId: user.id }, select: { id: true, name: true, teacher: true } });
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
    db.subject.findMany({ where: { userId: user.id }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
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

  const [nextExam, ...laterExams] = exams;

  return (
    <ClearIn>
      <header>
        <h1 data-clear="frost" className="text-[clamp(3.25rem,12vw,7rem)] leading-[0.95] font-extralight tracking-[-0.05em] break-words">{subject.name}</h1>
        <div data-clear className="mt-4 flex flex-wrap items-center gap-x-6">
          {subject.teacher && <p className="min-w-0 break-words text-muted-foreground">{subject.teacher}</p>}
          <SubjectActions subject={subject} />
        </div>
      </header>

      <div className="mt-14 grid gap-x-16 gap-y-12 md:mt-20 md:grid-cols-2 md:items-end">
        <section aria-label="Exams" data-clear>
          {nextExam ? (
            <>
              <p className="text-6xl leading-none font-extralight tracking-[-0.04em]">{daysLeft(nextExam.day, day)}</p>
              <p className="mt-3 break-words">{nextExam.title}</p>
              <p className="break-words text-muted-foreground tabular-nums">{examPlace(nextExam)}</p>
              {laterExams.length > 0 && (
                <ul className="mt-4 text-muted-foreground tabular-nums">
                  {laterExams.map((exam) => (
                    <li key={exam.id} className="break-words">{exam.title}, {examPlace(exam)}</li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <QuietLink href="/planner">Plan an exam</QuietLink>
          )}
        </section>
        <div data-clear>
          <FocusWeek week={week} today={day} />
        </div>
      </div>

      <section aria-labelledby="subject-tasks" className="mt-16 md:mt-20">
        <h2 id="subject-tasks" className="sr-only">Open tasks</h2>
        {groups.length === 0 ? (
          <p data-clear className="text-[1.375rem] font-light">No open tasks</p>
        ) : (
          <TaskList groups={groups} today={day} subjects={subjects} names="margin" />
        )}
        <div className="mt-6 md:ml-32">
          <NewTaskButton subjects={subjects} subjectId={subject.id} />
        </div>
      </section>

      <div className="mt-16 grid gap-x-16 gap-y-12 md:mt-20 md:grid-cols-2">
        <section aria-labelledby="subject-notes">
          <h2 id="subject-notes" className="mb-2 text-muted-foreground">Notes</h2>
          {notes.length === 0 ? (
            <QuietLink href="/notes">Write a note</QuietLink>
          ) : (
            <ul>
              {notes.map((note) => (
                <li key={note.id}>
                  <Link
                    href={`/notes?note=${note.id}`}
                    className="group/note flex min-h-11 items-center gap-4 rounded-xl text-[1.375rem] font-light tracking-[-0.015em] outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="min-w-0 truncate transition-transform duration-300 ease-out motion-safe:group-hover/note:translate-x-2">{note.title || "Untitled"}</span>
                    <span className="shrink-0 text-sm font-normal tracking-normal text-muted-foreground transition-opacity duration-200 md:opacity-0 md:group-hover/note:opacity-100 md:group-focus-visible/note:opacity-100">
                      {relativeDay(nowIn(user.timezone, note.updatedAt).day, day)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section aria-labelledby="subject-classes">
          <h2 id="subject-classes" className="mb-2 text-muted-foreground">Classes</h2>
          {classes.length === 0 ? (
            <QuietLink href="/planner?view=timetable">Add class times</QuietLink>
          ) : (
            <ul>
              {[...classes].sort((a, b) => ((a.weekday + 6) % 7) - ((b.weekday + 6) % 7)).map((slot) => (
                <li key={slot.id} className="flex min-h-11 flex-wrap items-center gap-x-4 tabular-nums">
                  <span className="text-[1.375rem] font-light tracking-[-0.015em]">{WEEKDAYS[slot.weekday]} {formatTime(slot.startMinute)}</span>
                  <span className="text-sm break-words text-muted-foreground">to {formatTime(slot.endMinute)}{slot.room && `, ${slot.room}`}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </ClearIn>
  );
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "Tue, Dec 29 at 10:00, Hall 1" */
function examPlace({ day, startMinute, room }: { day: Day; startMinute: number | null; room: string | null }): string {
  const date = formatDay(day, { weekday: "short", month: "short", day: "numeric" });
  return [startMinute === null ? date : `${date} at ${formatTime(startMinute)}`, room].filter(Boolean).join(", ");
}

function QuietLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="-ml-3 inline-flex h-11 items-center rounded-full px-3 text-muted-foreground outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
      {children}
    </Link>
  );
}
