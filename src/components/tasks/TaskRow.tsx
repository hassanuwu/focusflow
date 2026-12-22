"use client";
import { Check } from "lucide-react";
import { useOptimistic, useRef, useTransition } from "react";
import { toast } from "sonner";
import { SubjectDot } from "@/components/common/SubjectDot";
import { daysBetween, formatDuration, relativeDay, type Day } from "@/lib/days";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { setTaskDone } from "@/server/tasks";

export type TaskRowData = {
  id: string;
  title: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  dueOn: Day | null;
  estimateMinutes: number;
  completedOn: Day | null;
  subject: { name: string; color: string } | null;
};

/** Long enough to see the tick and the line through the title before the row leaves its list. */
const TICK_MS = 400;

/** One task: tick it, or open it when onOpen is given. */
export function TaskRow({ task, today, onOpen }: { task: TaskRowData; today: Day; onOpen?: () => void }) {
  const [, startSaving] = useTransition();
  const [done, showDone] = useOptimistic(task.completedOn !== null);
  const box = useRef<HTMLSpanElement>(null);
  const overdue = !done && task.dueOn !== null && daysBetween(today, task.dueOn) < 0;

  const toggle = () => {
    const animated = !done && window.matchMedia(MOTION_OK).matches;
    if (animated) {
      gsap.fromTo(box.current, { scale: 0.7 }, { scale: 1, duration: 0.45, ease: "back.out(3)" });
    }
    startSaving(async () => {
      showDone(!done);
      const [result] = await Promise.all([
        setTaskDone({ id: task.id, done: !done }),
        new Promise((resolve) => setTimeout(resolve, animated ? TICK_MS : 0)),
      ]);
      if (!result.ok) toast.error(result.error);
    });
  };

  const text = (
    <>
      <span
        className={cn(
          "bg-[linear-gradient(currentColor,currentColor)] bg-[position:0_55%] bg-no-repeat transition-[background-size,color] duration-300 motion-reduce:transition-none",
          done ? "bg-[length:100%_1px] text-muted-foreground" : "bg-[length:0%_1px]",
        )}
      >
        {task.title}
      </span>
      <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
        {task.subject && (
          <span className="flex items-center gap-1.5">
            <SubjectDot color={task.subject.color} />
            {task.subject.name}
          </span>
        )}
        <When task={task} today={today} overdue={overdue} />
        <span>{formatDuration(task.estimateMinutes)}</span>
        {task.priority === "HIGH" && !done && <span className="text-foreground">High priority</span>}
      </span>
    </>
  );

  return (
    <div className="flex items-start gap-1" data-task={task.id}>
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={task.title}
        onClick={toggle}
        className="group -ml-3 grid size-11 shrink-0 place-items-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span
          ref={box}
          className={cn(
            "grid size-5 place-items-center rounded-full border-[1.5px] transition-colors",
            done ? "border-mint bg-mint text-card" : "border-muted-foreground/50 group-hover:border-mint",
          )}
        >
          {done && <Check className="size-3" strokeWidth={3} aria-hidden />}
        </span>
      </button>
      {onOpen ? (
        <button type="button" onClick={onOpen} className="min-w-0 flex-1 rounded-lg py-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          {text}
        </button>
      ) : (
        <div className="min-w-0 flex-1 py-2.5">{text}</div>
      )}
    </div>
  );
}

function When({ task, today, overdue }: { task: TaskRowData; today: Day; overdue: boolean }) {
  // "yesterday" inside a sentence, but "Mar 4" keeps its capital.
  const inSentence = (day: Day) => relativeDay(day, today).replace(/^(Today|Yesterday)$/, (word) => word.toLowerCase());
  if (task.completedOn) return <span>Finished {inSentence(task.completedOn)}</span>;
  if (!task.dueOn) return null;
  if (overdue) return <span className="text-destructive">Was due {inSentence(task.dueOn)}</span>;
  return <span>{relativeDay(task.dueOn, today)}</span>;
}
