import { addDays, daysBetween, formatDay, type Day } from "@/lib/days";

/** "21 to 27 December" or "28 December to 3 January". The year only shows when it is another one. */
export function weekName(monday: Day, today: Day): string {
  const sunday = addDays(monday, 6);
  const month = (day: Day) => formatDay(day, { month: "long" });
  const date = (day: Day) => Number(day.slice(8));
  const first = month(monday) === month(sunday) ? `${date(monday)}` : `${date(monday)} ${month(monday)}`;
  const year = monday.slice(0, 4) === today.slice(0, 4) ? "" : ` ${sunday.slice(0, 4)}`;
  return `${first} to ${date(sunday)} ${month(sunday)}${year}`;
}

/** "today", "tomorrow" or "in 6 days". */
export function daysAway(day: Day, today: Day): string {
  const left = daysBetween(today, day);
  return left === 0 ? "today" : left === 1 ? "tomorrow" : `in ${left} days`;
}
