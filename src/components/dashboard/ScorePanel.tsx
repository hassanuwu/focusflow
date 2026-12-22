"use client";
import { useRef } from "react";
import { formatDuration } from "@/lib/days";
import type { FocusScore } from "@/lib/focus-score";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

/** The focus score and exactly where its points come from. */
export function ScorePanel({
  score, focusMinutes, goalMinutes, tasksDone, tasksExpected, weekMinutes,
}: {
  score: FocusScore;
  focusMinutes: number;
  goalMinutes: number;
  tasksDone: number;
  tasksExpected: number;
  weekMinutes: number;
}) {
  const root = useRef<HTMLElement>(null);
  const shown = useRef(0);
  const number = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const counter = { value: shown.current };
        gsap.to(counter, {
          value: score.total,
          duration: 0.7,
          onUpdate: () => {
            if (number.current) number.current.textContent = String(Math.round(counter.value));
          },
        });
        shown.current = score.total;
      });
    },
    { scope: root, dependencies: [score.total] },
  );

  const bar = (label: string, detail: string, points: number, max: number) => (
    <div>
      <div className="flex justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="text-muted-foreground tabular-nums">{detail}</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-border" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={points}>
        <div className="h-full origin-left rounded-full bg-mint transition-transform duration-500 motion-reduce:transition-none" style={{ transform: `scaleX(${points / max})` }} />
      </div>
    </div>
  );

  return (
    <section aria-labelledby="score-title" ref={root}>
      <h2 id="score-title" className="text-lg font-medium">Focus score</h2>
      <p className="mt-1 flex items-baseline gap-2">
        <span className="sr-only">{score.total} of 100</span>
        <span ref={number} className="text-6xl font-medium tracking-tight tabular-nums" aria-hidden>{score.total}</span>
        <span className="text-sm text-muted-foreground" aria-hidden>of 100</span>
      </p>
      <div className="mt-4 space-y-4">
        {bar("Focus time", `${formatDuration(focusMinutes)} of ${formatDuration(goalMinutes)}`, score.focusPoints, score.focusMax)}
        {score.taskMax > 0 && bar("Tasks due", `${tasksDone} of ${tasksExpected} done`, score.taskPoints, score.taskMax)}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">{formatDuration(weekMinutes)} of focus this week</p>
    </section>
  );
}
