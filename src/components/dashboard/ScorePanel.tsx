"use client";
import { useRef } from "react";
import { Digits } from "@/components/common/Digits";
import { formatDuration } from "@/lib/days";
import type { FocusScore } from "@/lib/focus-score";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const WINDOWS = 20;

/** The focus score as a building: one lit window for every five points. */
export function ScorePanel({
  score, focusMinutes, goalMinutes, tasksDone, tasksExpected,
}: {
  score: FocusScore;
  focusMinutes: number;
  goalMinutes: number;
  tasksDone: number;
  tasksExpected: number;
}) {
  const root = useRef<HTMLElement>(null);
  const lit = Math.round(score.total / (100 / WINDOWS));

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const windows = gsap.utils.toArray("[data-lit=true]", root.current);
        if (windows.length > 0) gsap.from(windows, { opacity: 0.12, duration: 0.25, stagger: { each: 0.07, from: "random" }, delay: 0.3 });
      });
    },
    { scope: root, dependencies: [lit], revertOnUpdate: true },
  );

  return (
    <section aria-labelledby="score-title" ref={root} className="flex items-end gap-6">
      <div className="grid grid-cols-5 gap-1.5" aria-hidden>
        {Array.from({ length: WINDOWS }, (_, i) => {
          // Lit from the bottom row up.
          const on = WINDOWS - 5 * (Math.floor(i / 5) + 1) + (i % 5) < lit;
          return <span key={i} data-lit={on} className={cn("h-5 w-3.5 rounded-[3px]", on ? "bg-foreground" : "bg-pane")} />;
        })}
      </div>
      <div>
        <h2 id="score-title" className="text-sm text-muted-foreground">Focus score</h2>
        <p className="text-6xl leading-none font-extralight tracking-[-0.04em]">
          <Digits value={String(score.total)} />
          <span className="sr-only"> of 100</span>
        </p>
        <p className="mt-2 text-sm text-muted-foreground tabular-nums">
          {formatDuration(focusMinutes)} of {formatDuration(goalMinutes)} focus
          {tasksExpected > 0 && <>, {tasksDone} of {tasksExpected} done</>}
        </p>
      </div>
    </section>
  );
}
