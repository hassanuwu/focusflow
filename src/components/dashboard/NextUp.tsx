"use client";
import { useRouter } from "next/navigation";
import type { Lengths } from "@/components/focus/session";
import { Button } from "@/components/ui/button";
import { prepareWork, skipBreak, statusOf, toggle, updateTimer } from "@/lib/timer";

/** The one thing to do now, and the button that starts it. */
export function NextUp({ task, reason, lengths }: { task: { id: string; title: string } | null; reason: string; lengths: Lengths }) {
  const router = useRouter();
  const start = () => {
    updateTimer((timer) => {
      if (statusOf(timer) !== "ready") return timer;
      const ready = timer.phase === "focus" ? timer : skipBreak(timer);
      return toggle(prepareWork(ready, { taskId: task?.id ?? null, subjectId: null }), lengths, Date.now());
    });
    router.push("/focus");
  };
  return (
    <section aria-label="Next up" className="flex flex-col items-center text-center">
      <p className="text-muted-foreground">{reason}</p>
      <p className="mt-3 max-w-[20ch] text-[clamp(2.25rem,6vw,4.25rem)] leading-[1.05] font-extralight tracking-[-0.035em] text-balance">
        {task ? task.title : "Nothing has to be done right now"}
      </p>
      <Button onClick={start} className="mt-8 h-14 min-w-44 rounded-full px-10 text-lg transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]">
        Start
      </Button>
    </section>
  );
}
