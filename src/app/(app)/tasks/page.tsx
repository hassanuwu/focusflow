import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { NewTaskButton } from "@/components/tasks/NewTaskButton";
import { TaskFilterBar } from "@/components/tasks/TaskFilterBar";
import { TaskList } from "@/components/tasks/TaskList";
import { taskSelect } from "@/components/tasks/taskSelect";
import { Button } from "@/components/ui/button";
import type { Prisma } from "@/generated/prisma/client";
import { groupByTime, NO_SUBJECT, readFilters, tasksHref, type TaskFilters } from "@/lib/task-view";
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
    db.subject.findMany({ where: { userId: user.id }, select: { id: true, name: true, color: true }, orderBy: { name: "asc" } }),
    db.task.findMany({
      where: whereFor(user.id, filters),
      select: taskSelect,
      orderBy: done ? NEWEST_FIRST : MOST_URGENT_FIRST,
      take: done ? DONE_LIMIT : undefined,
    }),
  ]);
  const newSubjectId = subjects.some((subject) => subject.id === filters.subject) ? filters.subject : null;

  return (
    <>
      <PageHeader title="Tasks">
        <NewTaskButton subjects={subjects} subjectId={newSubjectId} variant="default" />
      </PageHeader>
      <TaskFilterBar filters={filters} subjects={subjects} />
      {tasks.length === 0 ? (
        <NoTasks filters={filters} />
      ) : (
        <TaskList groups={done ? [{ title: "Finished", tasks }] : groupByTime(tasks, day)} today={day} subjects={subjects} />
      )}
      {done && tasks.length === DONE_LIMIT && (
        <p className="border-t py-4 text-sm text-muted-foreground">These are the latest {DONE_LIMIT}. Search to find older ones.</p>
      )}
    </>
  );
}

function NoTasks({ filters }: { filters: TaskFilters }) {
  if (filters.q || filters.subject || filters.priority) {
    return (
      <EmptyState title="No tasks match" text="Try another word, or look through all of them.">
        <Button variant="outline" className="h-10 px-3 md:h-9" asChild>
          <Link href={tasksHref({ view: filters.view, subject: null, priority: null, q: "" })} replace>Clear filters</Link>
        </Button>
      </EmptyState>
    );
  }
  return filters.view === "done" ? (
    <EmptyState title="Nothing finished yet" text="Tick a task and it moves here." />
  ) : (
    <EmptyState title="No open tasks" text="Add homework, reading or anything else you need to get done. With a due date it lands in the right week." />
  );
}
