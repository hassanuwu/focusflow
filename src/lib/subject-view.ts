import { addDays, daysBetween, daysFrom, startOfWeek, type Day } from "./days";

/** How far away an exam is: "today", "tomorrow", "in 6 days". */
export function countdown(day: Day, today: Day): string {
  const distance = daysBetween(today, day);
  if (distance === 0) return "today";
  if (distance === 1) return "tomorrow";
  return `in ${distance} days`;
}

/** The same as the big thing on a page: "Today", "1 day", "6 days". */
export function daysLeft(day: Day, today: Day): string {
  const distance = daysBetween(today, day);
  if (distance === 0) return "Today";
  return distance === 1 ? "1 day" : `${distance} days`;
}

/** One lit window for every 25 minutes. A short session still gets one. */
export function litPanes(minutes: number): number {
  return minutes === 0 ? 0 : Math.max(1, Math.round(minutes / 25));
}

/** Focus minutes for each day of this week, Monday first. */
export function weekMinutes(sessions: { day: Day; minutes: number }[], today: Day): { day: Day; minutes: number }[] {
  return daysFrom(startOfWeek(today), 7).map((day) => ({
    day,
    minutes: sessions.filter((session) => session.day === day).reduce((sum, session) => sum + session.minutes, 0),
  }));
}

/** The first day of the week and the first day after it, for queries. */
export function weekRange(today: Day): { gte: Day; lt: Day } {
  const monday = startOfWeek(today);
  return { gte: monday, lt: addDays(monday, 7) };
}
