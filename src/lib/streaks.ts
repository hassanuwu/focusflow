import { addDays, weekdayOf, type Day } from "./days";

/** Habit days in a row up to today. Days the habit is not planned for are skipped,
 *  and today only counts once it is checked: an open today does not break the streak. */
export function currentStreak(weekdays: number[], checked: Set<Day>, today: Day, createdOn: Day): number {
  if (weekdays.length === 0) return 0;
  let streak = 0;
  let day = today;
  if (!checked.has(day)) day = addDays(day, -1);
  const earliest = [createdOn, ...checked].sort()[0];
  while (day >= earliest) {
    if (checked.has(day)) streak += 1;
    else if (weekdays.includes(weekdayOf(day))) break;
    day = addDays(day, -1);
  }
  return streak;
}

export function longestStreak(weekdays: number[], checked: Set<Day>, today: Day): number {
  const first = [...checked].sort()[0];
  if (!first) return 0;
  let best = 0;
  let run = 0;
  for (let day = first; day <= today; day = addDays(day, 1)) {
    if (checked.has(day)) run += 1;
    else if (weekdays.includes(weekdayOf(day)) && day !== today) run = 0;
    best = Math.max(best, run);
  }
  return best;
}
