"use client";
import { Digits } from "@/components/common/Digits";
import { currentStreak } from "@/lib/streaks";
import { weekdayOf, type Day } from "@/lib/days";
import { cn } from "@/lib/utils";
import type { Toggle } from "./HabitsView";
import type { Habit } from "./history";
import { Pane } from "./Pane";

/** Today's habits as large lines. The whole line is the checkbox. */
export function TodayList({ habits, today, onToggle, children }: { habits: Habit[]; today: Day; onToggle: Toggle; children: React.ReactNode }) {
  const planned = habits.filter((habit) => habit.weekdays.includes(weekdayOf(today)));
  const done = planned.filter((habit) => habit.checks.includes(today)).length;

  return (
    <section aria-labelledby="habits-today">
      <div className="mb-6 flex min-h-11 items-center gap-4 md:mb-10">
        <h2 id="habits-today" className="text-lg">Today</h2>
        {planned.length > 0 && <p className="text-muted-foreground tabular-nums">{done} of {planned.length} done</p>}
        <div className="ml-auto">{children}</div>
      </div>
      {planned.length === 0 ? (
        <p className="text-[clamp(2rem,5vw,3.5rem)] leading-[1.05] font-extralight tracking-[-0.035em]">Nothing planned today</p>
      ) : (
        <ul className="space-y-2 md:space-y-4">
          {planned.map((habit) => {
            const isDone = habit.checks.includes(today);
            const streak = currentStreak(habit.weekdays, new Set(habit.checks), today, habit.createdOn);
            return (
              <li key={habit.id} className="flex items-center gap-4 text-[clamp(1.75rem,4.6vw,3.5rem)] leading-[1.08] font-extralight tracking-[-0.035em]">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isDone}
                  aria-label={habit.name}
                  onClick={() => onToggle(habit, today)}
                  className="group flex min-w-0 flex-1 items-center gap-5 rounded-2xl py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring md:gap-8"
                >
                  <Pane done={isDone} className="h-[1.55em] w-[1.1em] shrink-0 transition-[translate] duration-200 group-hover:-translate-y-1 group-active:translate-y-0 motion-reduce:transition-none" />
                  <span className={cn("min-w-0 wrap-anywhere transition-colors duration-700 motion-reduce:transition-none", isDone ? "text-foreground" : "text-muted-foreground group-hover:text-foreground")}>
                    {habit.name}
                  </span>
                </button>
                {streak > 0 && (
                  <p title={streak === 1 ? "1 day in a row" : `${streak} days in a row`} className={cn("shrink-0 transition-colors duration-700 motion-reduce:transition-none", isDone ? "text-foreground" : "text-muted-foreground")}>
                    <Digits value={String(streak)} />
                    <span className="ml-2 text-sm font-normal tracking-normal text-muted-foreground"> {streak === 1 ? "day" : "days"}<span className="sr-only"> in a row</span></span>
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
