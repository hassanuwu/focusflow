"use client";
import { useRef, useState } from "react";
import { formatDay, weekdayOf, type Day } from "@/lib/days";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { currentStreak, longestStreak } from "@/lib/streaks";
import { cn } from "@/lib/utils";
import type { Toggle } from "./HabitsView";
import { daysInARow, HISTORY_WEEKS, MARK_WORDS, markOf, olderWeeks, openDays, weekdaysText, type Habit } from "./history";
import { Pane } from "./Pane";

/** Every habit as one row of windows. The ones close to today are larger and can still be changed. */
export function HistoryList({ habits, today, onToggle, onEdit }: {
  habits: Habit[];
  today: Day;
  onToggle: Toggle;
  onEdit: (habit: Habit) => void;
}) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        for (const row of gsap.utils.toArray<HTMLElement>("[data-row]")) {
          const lit = row.querySelectorAll("[data-lit]");
          if (lit.length > 0) gsap.from(lit, { opacity: 0.1, duration: 0.3, stagger: { amount: 1 }, scrollTrigger: { trigger: row, start: "top 92%", once: true } });
        }
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="habits-history" className="mt-24 md:mt-32">
      <h2 id="habits-history" className="text-lg">Last {HISTORY_WEEKS} weeks</h2>
      <ul className="mt-8 space-y-10">
        {habits.map((habit) => <HabitRow key={habit.id} habit={habit} today={today} onToggle={onToggle} onEdit={() => onEdit(habit)} />)}
      </ul>
    </section>
  );
}

function HabitRow({ habit, today, onToggle, onEdit }: { habit: Habit; today: Day; onToggle: Toggle; onEdit: () => void }) {
  const [pointed, setPointed] = useState<Day | null>(null);
  const older = olderWeeks(today).flat();
  // Today has its own list above.
  const recent = openDays(today).slice(0, -1);
  const point = (event: React.PointerEvent) => setPointed((event.target as HTMLElement).closest<HTMLElement>("[data-day]")?.dataset.day ?? null);

  return (
    <li data-row>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${habit.name}`}
          className="-mx-2 min-h-10 max-w-full rounded-lg px-2 text-left break-words underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          {habit.name}
        </button>
        <p className="text-sm text-muted-foreground tabular-nums">
          {pointed ? (
            <span className="text-foreground">{formatDay(pointed, { weekday: "long", month: "long", day: "numeric" })}, {MARK_WORDS[markOf(habit, pointed, today)]}</span>
          ) : (
            <HabitFacts habit={habit} today={today} />
          )}
        </p>
      </div>
      <div
        onPointerOver={point}
        onPointerDown={point}
        onPointerLeave={(event) => event.pointerType === "mouse" && setPointed(null)}
        className="mt-2 flex flex-col gap-3 md:flex-row md:items-end md:gap-4"
      >
        <ol aria-label={`${habit.name}, earlier days`} className="flex min-w-0 flex-1">
          {older.map((day) => {
            const mark = markOf(habit, day, today);
            return (
              <li key={day} data-day={mark === "unplanned" ? undefined : day} className="h-7 min-w-0 flex-1 px-px md:h-9 md:px-[2px]">
                {mark !== "unplanned" && (
                  <span
                    aria-hidden
                    data-lit={mark === "done" ? true : undefined}
                    className={cn("block size-full rounded-[2px] transition-[scale] duration-150 motion-reduce:transition-none", mark === "done" ? "bg-foreground" : "bg-white/14", pointed === day && "scale-y-125")}
                  />
                )}
                <span className="sr-only">{formatDay(day, { weekday: "short", month: "short", day: "numeric" })}, {MARK_WORDS[mark]}</span>
              </li>
            );
          })}
        </ol>
        <div role="group" aria-label={`${habit.name}, the six days before today`} className="flex max-md:justify-between">
          {recent.map((day) => {
            const mark = markOf(habit, day, today);
            const label = `${habit.name}, ${formatDay(day, { weekday: "long", month: "long", day: "numeric" })}`;
            if (mark !== "done" && !habit.weekdays.includes(weekdayOf(day))) {
              return <span key={day} className="w-11"><span className="sr-only">{label}, not planned</span></span>;
            }
            return (
              <button
                key={day}
                type="button"
                role="checkbox"
                aria-checked={mark === "done"}
                aria-label={label}
                data-day={day}
                onClick={() => onToggle(habit, day)}
                className="group w-11 rounded-lg px-[3px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Pane
                  done={mark === "done"}
                  text={formatDay(day, { weekday: "short" })}
                  className="h-13 text-xs transition-[translate] duration-200 group-hover:-translate-y-0.5 group-active:translate-y-0 motion-reduce:transition-none"
                />
              </button>
            );
          })}
        </div>
      </div>
    </li>
  );
}

function HabitFacts({ habit, today }: { habit: Habit; today: Day }) {
  const checked = new Set(habit.checks);
  const streak = currentStreak(habit.weekdays, checked, today, habit.createdOn);
  const longest = longestStreak(habit.weekdays, checked, today);
  // For the habits of today the list above has the number.
  const isAbove = habit.weekdays.includes(weekdayOf(today));
  return (
    <>
      <span>{weekdaysText(habit.weekdays)}</span>
      {!isAbove && streak > 0 && <span className="ml-4">{daysInARow(streak)}</span>}
      {longest > 0 && <span className="ml-4">Longest {longest}</span>}
    </>
  );
}
