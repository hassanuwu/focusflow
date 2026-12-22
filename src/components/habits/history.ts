import { addDays, daysFrom, formatDay, weekdayOf, type Day } from "@/lib/days";

/** Days back from today that can still be ticked, today included. */
export const OPEN_DAYS = 7;
export const HISTORY_WEEKS = 8;
/** Monday first. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export type Habit = { id: string; name: string; weekdays: number[]; createdOn: Day; checks: Day[] };
export type Mark = "done" | "missed" | "open" | "unplanned";

/** Today is open until it is over. Days before the habit existed were never planned. */
export function markOf(habit: Habit, day: Day, today: Day): Mark {
  if (habit.checks.includes(day)) return "done";
  if (day < habit.createdOn || !habit.weekdays.includes(weekdayOf(day))) return "unplanned";
  return day === today ? "open" : "missed";
}

export const MARK_WORDS: Record<Mark, string> = { done: "done", missed: "missed", open: "not done yet", unplanned: "not planned" };

export function canTick(day: Day, today: Day): boolean {
  return day <= today && day > addDays(today, -OPEN_DAYS);
}

/** The older days in groups of seven, ending the day before the days that can still be ticked. */
export function olderWeeks(today: Day): Day[][] {
  const weeks = HISTORY_WEEKS - 1;
  const first = addDays(today, 1 - HISTORY_WEEKS * 7);
  return Array.from({ length: weeks }, (_, i) => daysFrom(addDays(first, i * 7), 7));
}

export function openDays(today: Day): Day[] {
  return daysFrom(addDays(today, 1 - OPEN_DAYS), OPEN_DAYS);
}

/** [1, 2, 3, 4, 5] becomes "Weekdays", [2, 4] becomes "Tue and Thu". */
export function weekdaysText(weekdays: number[]): string {
  const days = WEEK_ORDER.filter((day) => weekdays.includes(day));
  if (days.length === 7) return "Every day";
  if (days.join() === "1,2,3,4,5") return "Weekdays";
  if (days.join() === "6,0") return "Weekends";
  return new Intl.ListFormat("en", { type: "conjunction" }).format(days.map((day) => weekdayName(day, "short")));
}

export function weekdayName(weekday: number, length: "short" | "long" | "narrow"): string {
  // 2024-01-07 was a Sunday.
  return formatDay(addDays("2024-01-07", weekday), { weekday: length });
}

export function daysInARow(count: number): string {
  return count === 1 ? "1 day in a row" : `${count} days in a row`;
}
