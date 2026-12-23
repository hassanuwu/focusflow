import type { Metadata } from "next";
import Link from "next/link";
import type { SubjectOption } from "@/components/common/SubjectSelect";
import { ClearIn } from "@/components/tasks/ClearIn";
import { NewTaskButton } from "@/components/tasks/NewTaskButton";
import { TaskFilterBar } from "@/components/tasks/TaskFilterBar";
import { TaskList } from "@/components/tasks/TaskList";
import { taskSelect } from "@/components/tasks/taskSelect";
import { Button } from "@/components/ui/button";
import type { Prisma } from "@/generated/prisma/client";
import { ALL_TASKS, groupByTime, isNarrowed, NO_SUBJECT, readFilters, tasksHref, type TaskFilters } from "@/lib/task-view";
import { db } from "@/server/db";
import { getToday } from "@/server/user";

export const metadata: Metadata = { title: "Tasks" };

const DONE_LIMIT = 100;
const NEWEST_FIRST: Prisma.TaskOrderByWithRelationInput[] = [{ completedAt: "desc" }];
const MOST_URGENT_FIRST: Prisma.TaskOrderByWithRelationInput[] = [
  { dueOn: { sort: "asc", nulls: "last" } },
  { priority: "desc" },
  { createdAt: "asc" },
];

function whereFor(userId: string, { view, subject, priority, q }: TaskFilters): Prisma.TaskWhereInput {
  return {
    userId,
    completedOn: view === "done" ? { not: null } : null,
    ...(subject && { subjectId: subject === NO_SUBJECT ? null : subject }),
    ...(priority && { priority }),
    ...(q && { OR: [{ title: { contains: q, mode: "insensitive" } }, { details: { contains: q, mode: "insensitive" } }] }),
  };
}

export default async function TasksPage({ searchParams }: PageProps<"/tasks">) {
  const { user, day } = await getToday();
  const filters = readFilters(await searchParams);
  const done = filters.view === "done";
  const [subjects, tasks] = await Promise.all([
    db.subject.findMany({ where: { userId: user.id }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.task.findMany({
      where: whereFor(user.id, filters),
      select: taskSelect,
      orderBy: done ? NEWEST_FIRST : MOST_URGENT_FIRST,
      take: done ? DONE_LIMIT : undefined,
    }),
  ]);

  return (
    <>
      <h1 className="sr-only">Tasks</h1>
      <TaskFilterBar filters={filters} subjects={subjects} />
      {tasks.length === 0 ? (
        <NoTasks filters={filters} subjects={subjects} />
      ) : (
        <ClearIn key={filters.view}>
          <div data-finished={done || undefined}>
            <TaskList groups={done ? [{ title: "Done", tasks }] : groupByTime(tasks, day)} today={day} subjects={subjects} names="big" />
          </div>
        </ClearIn>
      )}
      {done && tasks.length === DONE_LIMIT && (
        <p className="text-muted-foreground">These are the latest {DONE_LIMIT}. Search to find older ones.</p>
      )}
    </>
  );
}

function NoTasks({ filters, subjects }: { filters: TaskFilters; subjects: SubjectOption[] }) {
  if (isNarrowed(filters)) {
    return (
      <Empty text="No tasks match">
        <Button variant="ghost" className="glass h-11 rounded-full px-5 text-base font-normal" asChild>
          <Link href={tasksHref({ ...ALL_TASKS, view: filters.view })} replace>Clear filters</Link>
        </Button>
      </Empty>
    );
  }
  if (filters.view === "done") return <Empty text="Nothing done yet" />;
  return (
    <Empty text="No open tasks">
      <NewTaskButton subjects={subjects} subjectId={null} />
    </Empty>
  );
}

function Empty({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <div className="grid justify-items-start gap-8">
      <p className="max-w-[calc(100%-7.5rem)] text-5xl leading-none font-extralight tracking-[-0.04em] text-balance md:text-6xl">{text}</p>
      {children}
    </div>
  );
}
