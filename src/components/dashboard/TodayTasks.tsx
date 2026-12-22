"use client";
import { useState } from "react";
import type { SubjectOption } from "@/components/common/SubjectSelect";
import { TaskDialog } from "@/components/tasks/TaskDialog";
import { TaskRow } from "@/components/tasks/TaskRow";
import type { TaskDetails } from "@/components/tasks/taskSelect";
import { useDialogOpen } from "@/components/tasks/useDialogOpen";
import type { Day } from "@/lib/days";

/** A short task list for the dashboard. Opening a row edits the task. */
export function TodayTasks({ tasks, today, subjects }: { tasks: TaskDetails[]; today: Day; subjects: SubjectOption[] }) {
  const [task, setTask] = useState<TaskDetails | null>(null);
  const [open, setOpen] = useDialogOpen();
  return (
    <>
      <ul className="mt-2 divide-y">
        {tasks.map((item) => (
          <li key={item.id}>
            <TaskRow task={item} today={today} onOpen={() => { setTask(item); setOpen(true); }} />
          </li>
        ))}
      </ul>
      <TaskDialog task={task} subjects={subjects} newSubjectId={null} open={open} onOpenChange={setOpen} />
    </>
  );
}
