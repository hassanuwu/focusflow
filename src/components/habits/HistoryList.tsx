"use client";
import { formatDay, weekdayOf, type Day } from "@/lib/days";
import { currentStreak, longestStreak } from "@/lib/streaks";
import { cn } from "@/lib/utils";
import { DayTick } from "./DayTick";
import type { Toggle } from "./HabitsView";
import { HISTORY_WEEKS, MARK_WORDS, markOf, olderWeeks, openDays, weekdaysText, type Habit, type Mark } from "./history";

const ROW = "xl:grid xl:grid-cols-[minmax(0,1fr)_auto_auto] xl:items-center xl:gap-x-8";

/** Every habit as one line of days that ends today. The last seven can still be changed. */
export function HistoryList({ habits, today, onToggle, onEdit }: {
  habits: Habit[];
  today: Day;
  onToggle: Toggle;
  onEdit: (habit: Habit) => void;
}) {
  const older = olderWeeks(today);
  const recent = openDays(today);

  return (
    <section aria-labelledby="habits-history" className="mt-12">
      <div className={cn("border-b pb-2", ROW)}>
        <h2 id="habits-history" className="text-lg font-medium">Last {HISTORY_WEEKS} weeks</h2>
        <OlderDates weeks={older} />
        <RecentDates days={recent} today={today} className="hidden xl:flex" />
      </div>
      <ul className="divide-y">
        {habits.map((habit) => (
          <li key={habit.id} className={cn("py-5 xl:py-4", ROW)}>
            <HabitName habit={habit} today={today} onEdit={() => onEdit(habit)} />
            <OlderMarks habit={habit} weeks={older} today={today} />
            <div className="mt-3 w-fit xl:mt-0">
              <RecentDates days={recent} today={today} className="flex xl:hidden" />
              <div role="group" aria-label={`${habit.name}, last seven days`} className="flex">
                {recent.map((day) => {
                  const done = markOf(habit, day, today) === "done";
                  const label = `${habit.name}, ${formatDay(day, { weekday: "long", month: "long", day: "numeric" })}`;
                  return done || habit.weekdays.includes(weekdayOf(day)) ? (
                    <DayTick key={day} label={label} done={done} faint={day < habit.createdOn} onToggle={() => onToggle(habit, day)} />
                  ) : (
                    <span key={day} className="size-10"><span className="sr-only">{label}, not planned</span></span>
                  );
                })}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Legend />
    </section>
  );
}

function HabitName({ habit, today, onEdit }: { habit: Habit; today: Day; onEdit: () => void }) {
  const checked = new Set(habit.checks);
  return (
    <div className="min-w-0">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit ${habit.name}`}
        className="-mx-2 min-h-10 max-w-full rounded-lg px-2 text-left font-medium break-words underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 xl:min-h-8"
      >
        {habit.name}
      </button>
      <p className="text-sm text-muted-foreground">{weekdaysText(habit.weekdays)}</p>
      <p className="text-sm text-muted-foreground tabular-nums">
        Streak <span className="text-foreground">{currentStreak(habit.weekdays, checked, today, habit.createdOn)}</span>, longest{" "}
        {longestStreak(habit.weekdays, checked, today)}
      </p>
    </div>
  );
}

function OlderMarks({ habit, weeks, today }: { habit: Habit; weeks: Day[][]; today: Day }) {
  return (
    <div role="group" aria-label={`${habit.name}, earlier days`} className="mt-3 flex w-fit gap-[7px] border-b border-input xl:mt-0 xl:gap-2">
      {weeks.map((week) => (
        <ol key={week[0]} className="flex gap-[3px] xl:gap-1">
          {week.map((day) => {
            const mark = markOf(habit, day, today);
            return (
              <li key={day} className="flex h-6 w-[3px] items-end xl:w-1">
                <MarkBar mark={mark} />
                <span className="sr-only">{formatDay(day, { weekday: "short", month: "short", day: "numeric" })}, {MARK_WORDS[mark]}</span>
              </li>
            );
          })}
        </ol>
      ))}
    </div>
  );
}

/** Done is a tall bar, missed a short stub, so the two differ without color too. */
function MarkBar({ mark }: { mark: Mark }) {
  if (mark === "unplanned") return null;
  return <span aria-hidden className={cn("w-full rounded-[1px]", mark === "done" ? "h-full bg-foreground" : "h-1 bg-muted-foreground/60")} />;
}

function OlderDates({ weeks }: { weeks: Day[][] }) {
  return (
    <div aria-hidden className="hidden text-xs text-muted-foreground tabular-nums xl:flex">
      {weeks.map(([first], i) => (
        <span key={first} className="w-[3.75rem] whitespace-nowrap">{i % 2 === 0 && formatDay(first, { month: "short", day: "numeric" })}</span>
      ))}
    </div>
  );
}

function RecentDates({ days, today, className }: { days: Day[]; today: Day; className: string }) {
  return (
    <div aria-hidden className={cn("text-center text-xs text-muted-foreground", className)}>
      {days.map((day) => (
        <span key={day} className={cn("w-10", day === today && "font-medium text-foreground")}>
          {day === today ? "Today" : formatDay(day, { weekday: "short" })}
        </span>
      ))}
    </div>
  );
}

function Legend() {
  return (
    <p aria-hidden className="mt-4 flex flex-wrap items-end gap-x-5 gap-y-2 text-sm text-muted-foreground">
      <span className="flex items-end gap-2"><span className="flex h-5 w-1"><MarkBar mark="done" /></span>Done</span>
      <span className="flex items-end gap-2"><span className="flex h-5 w-1 items-end pb-1"><MarkBar mark="missed" /></span>Missed</span>
      <span>Gaps are days you did not plan</span>
    </p>
  );
}
