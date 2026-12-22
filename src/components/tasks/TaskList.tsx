"use client";
import { useState } from "react";
import type { SubjectOption } from "@/components/common/SubjectSelect";
import type { Day } from "@/lib/days";
import type { TaskGroup } from "@/lib/task-view";
import { FlipRows } from "./FlipRows";
import { TaskDialog } from "./TaskDialog";
import { TaskRow } from "./TaskRow";
import type { TaskDetails } from "./taskSelect";
import { useDialogOpen } from "./useDialogOpen";

/** Groups of tasks with the group name in the margin. Opening a row edits it. */
export function TaskList({ groups, today, subjects }: { groups: TaskGroup<TaskDetails>[]; today: Day; subjects: SubjectOption[] }) {
  const [task, setTask] = useState<TaskDetails | null>(null);
  const [open, setOpen] = useDialogOpen();

  return (
    <>
      <FlipRows>
        {groups.map((group) => (
          <section key={group.title} aria-label={group.title} className="mb-8 md:mb-0 md:grid md:grid-cols-[9rem_minmax(0,1fr)] md:border-t md:py-3">
            <h2 data-flip-id={`group-${group.title}`} className="flex items-baseline gap-2 pb-2 text-sm font-medium md:self-start md:pt-3">
              {group.title}
              <span className="font-normal text-muted-foreground tabular-nums">{group.tasks.length}</span>
            </h2>
            <TaskRows tasks={group.tasks} today={today} onOpen={(next) => { setTask(next); setOpen(true); }} />
          </section>
        ))}
      </FlipRows>
      <TaskDialog task={task} subjects={subjects} newSubjectId={null} open={open} onOpenChange={setOpen} />
    </>
  );
}

function TaskRows({ tasks, today, onOpen }: { tasks: TaskDetails[]; today: Day; onOpen: (task: TaskDetails) => void }) {
  return (
    <ul className="divide-y border-t md:border-t-0">
      {tasks.map((task) => (
        <li key={task.id} data-flip-id={task.id} className="py-1">
          <TaskRow task={task} today={today} onOpen={() => onOpen(task)} />
        </li>
      ))}
    </ul>
  );
}
