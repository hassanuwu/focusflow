"use client";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { formatDuration, relativeDay, type Day } from "@/lib/days";
import { MOTION_OK } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { setTaskDone } from "@/server/tasks";

export type TaskRowData = {
  id: string;
  title: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  dueOn: Day | null;
  estimateMinutes: number;
  completedOn: Day | null;
  subject: { name: string } | null;
};

/** Long enough to see the pane wiped and the line drawn before the row leaves its list. */
const TICK_MS = 700;

/** One task: tick it, or open it when onOpen is given. */
export function TaskRow({ task, today, onOpen }: { task: TaskRowData; today: Day; onOpen?: () => void }) {
  const [, startSaving] = useTransition();
  const [done, showDone] = useOptimistic(task.completedOn !== null);
  const high = task.priority === "HIGH" && !done;

  const toggle = () =>
    startSaving(async () => {
      showDone(!done);
      const [result] = await Promise.all([
        setTaskDone({ id: task.id, done: !done }),
        new Promise((resolve) => setTimeout(resolve, window.matchMedia(MOTION_OK).matches ? TICK_MS : 0)),
      ]);
      if (!result.ok) toast.error(result.error);
    });

  const text = (
    <span className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5">
      <span className={cn("min-w-0 text-[1.375rem] leading-[1.3] tracking-[-0.015em] break-words transition-colors duration-500", done ? "font-light text-muted-foreground" : high ? "font-normal" : "font-light text-foreground/85")}>
        {/* The line is a background, because only a background can be drawn from left to right over several lines.
            In a list where everything is finished (data-finished) it would only be in the way. */}
        <span
          className={cn(
            "bg-[linear-gradient(currentColor,currentColor)] in-data-finished:bg-none bg-[position:0_56%] bg-no-repeat transition-[background-size] ease-out motion-reduce:transition-none",
            done ? "bg-[length:100%_1px] delay-200 duration-500" : "bg-[length:0%_1px] duration-300",
          )}
        >
          {task.title}
        </span>
      </span>
      <span className="flex flex-wrap gap-x-3 text-sm text-muted-foreground max-md:w-full">
        <When task={task} today={today} />
        {task.subject && <span>{task.subject.name}</span>}
        <span className="flex gap-x-3 transition-opacity duration-200 max-md:sr-only md:opacity-0 md:group-hover/task:opacity-100 md:group-has-focus-visible/task:opacity-100">
          <span>{formatDuration(task.estimateMinutes)}</span>
          {high && <span>High priority</span>}
        </span>
      </span>
    </span>
  );

  return (
    <div className="group/task flex items-start gap-1.5" data-task={task.id}>
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={task.title}
        onClick={toggle}
        className="group/tick -ml-3.5 grid size-11 shrink-0 place-items-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {/* A pane of the window: frosted while there is work, wiped clear when it is done. */}
        <span className="relative h-5.5 w-3.5 overflow-hidden rounded-[4px] bg-pane inset-ring inset-ring-foreground/45 transition duration-200 group-hover/tick:scale-115 group-hover/tick:bg-white/25 group-active/tick:scale-90">
          <span
            className={cn(
              "absolute inset-0 bg-foreground transition-[clip-path] duration-300 ease-out motion-reduce:transition-none",
              done ? "[clip-path:inset(0_0_0_0)]" : "[clip-path:inset(0_100%_0_0)]",
            )}
          />
        </span>
      </button>
      {onOpen ? (
        <button type="button" onClick={onOpen} className="min-w-0 flex-1 rounded-xl py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {text}
        </button>
      ) : (
        <div className="min-w-0 flex-1 py-2">{text}</div>
      )}
    </div>
  );
}

/** The day, unless it is today: lists of today's work already say so above. The day it was finished only matters in the list of finished work. */
function When({ task, today }: { task: TaskRowData; today: Day }) {
  // "yesterday" inside a sentence, but "Mar 4" keeps its capital.
  const inSentence = (day: Day) => relativeDay(day, today).replace(/^(Today|Yesterday)$/, (word) => word.toLowerCase());
  if (task.completedOn) {
    return (
      <span className="not-in-data-finished:sr-only">
        <span className="sr-only">Finished </span>
        <span className="inline-block first-letter:uppercase">{inSentence(task.completedOn)}</span>
      </span>
    );
  }
  if (!task.dueOn || task.dueOn === today) return null;
  if (task.dueOn < today) return <span className="text-foreground">Was due {inSentence(task.dueOn)}</span>;
  return <span>{relativeDay(task.dueOn, today)}</span>;
}
