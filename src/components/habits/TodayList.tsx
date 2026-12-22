"use client";
import { currentStreak } from "@/lib/streaks";
import { weekdayOf, type Day } from "@/lib/days";
import { DayTick } from "./DayTick";
import type { Toggle } from "./HabitsView";
import { daysInARow, type Habit } from "./history";

export function TodayList({ habits, today, onToggle }: { habits: Habit[]; today: Day; onToggle: Toggle }) {
  const planned = habits.filter((habit) => habit.weekdays.includes(weekdayOf(today)));
  const done = planned.filter((habit) => habit.checks.includes(today)).length;

  return (
    <section aria-labelledby="habits-today">
      <div className="flex items-baseline justify-between gap-4 border-b pb-3">
        <h2 id="habits-today" className="text-lg font-medium">Today</h2>
        {planned.length > 0 && <p className="text-sm text-muted-foreground tabular-nums">{done} of {planned.length} done</p>}
      </div>
      {planned.length === 0 ? (
        <p className="py-5 text-sm text-muted-foreground">No habits are planned for today.</p>
      ) : (
        <ul className="divide-y">
          {planned.map((habit) => {
            const streak = currentStreak(habit.weekdays, new Set(habit.checks), today, habit.createdOn);
            return (
              <li key={habit.id} className="flex items-center gap-1 py-1.5">
                <span className="-ml-2.5">
                  <DayTick label={habit.name} done={habit.checks.includes(today)} onToggle={() => onToggle(habit, today)} />
                </span>
                <span className="min-w-0 flex-1 break-words">{habit.name}</span>
                {streak > 0 && <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{daysInARow(streak)}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
