"use client";
import { useState } from "react";
import type { SubjectOption } from "@/components/common/SubjectSelect";
import type { Day } from "@/lib/days";
import type { TaskGroup } from "@/lib/task-view";
import { cn } from "@/lib/utils";
import { FlipRows } from "./FlipRows";
import { TaskDialog } from "./TaskDialog";
import { TaskRow } from "./TaskRow";
import type { TaskDetails } from "./taskSelect";
import { useDialogOpen } from "./useDialogOpen";

/** Tasks under the name of their time. The names are the big thing on the page, or small in the margin. */
export function TaskList({ groups, today, subjects, names }: {
  groups: TaskGroup<TaskDetails>[];
  today: Day;
  subjects: SubjectOption[];
  names: "big" | "margin";
}) {
  const [task, setTask] = useState<TaskDetails | null>(null);
  const [open, setOpen] = useDialogOpen();
  const big = names === "big";

  return (
    <>
      <FlipRows>
        {groups.map((group) => (
          <section
            key={group.title}
            aria-label={group.title}
            className={big ? "mb-14 md:mb-16" : "mb-8 md:mb-4 md:grid md:grid-cols-[8rem_minmax(0,1fr)]"}
          >
            <h2 data-flip-id={`group-${group.title}`} className={cn("self-start", big ? "mb-4 text-5xl leading-none font-extralight tracking-[-0.04em] md:text-6xl" : "text-muted-foreground md:pt-3")}>
              <span data-clear={big ? "frost" : ""} className="block">{group.title}</span>
            </h2>
            <ul>
              {group.tasks.map((item) => (
                <li key={item.id} data-flip-id={item.id}>
                  <div data-clear>
                    <TaskRow task={item} today={today} onOpen={() => { setTask(item); setOpen(true); }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </FlipRows>
      <TaskDialog task={task} subjects={subjects} newSubjectId={null} open={open} onOpenChange={setOpen} />
    </>
  );
}
