// Everything about days and times of day. A day is "YYYY-MM-DD", a time is minutes after midnight.

export type Day = string;

const DAY_MS = 86_400_000;

function toUtc(day: Day): Date {
  const date = new Date(`${day}T00:00:00Z`);
  // JavaScript reads "2026-02-30" as March 2, so compare with what was asked for.
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== day) throw new Error(`Not a day: ${day}`);
  return date;
}

export function addDays(day: Day, count: number): Day {
  return new Date(toUtc(day).getTime() + count * DAY_MS).toISOString().slice(0, 10);
}

/** Days from a to b. Positive when b is later. */
export function daysBetween(a: Day, b: Day): number {
  return Math.round((toUtc(b).getTime() - toUtc(a).getTime()) / DAY_MS);
}

/** 0 is Sunday, 6 is Saturday. */
export function weekdayOf(day: Day): number {
  return toUtc(day).getUTCDay();
}

/** The Monday of the week that holds this day. */
export function startOfWeek(day: Day): Day {
  return addDays(day, -((weekdayOf(day) + 6) % 7));
}

export function daysFrom(start: Day, count: number): Day[] {
  return Array.from({ length: count }, (_, i) => addDays(start, i));
}

/** Which day and minute it is right now for someone in this time zone. */
export function nowIn(timezone: string, now: Date = new Date()): { day: Day; minute: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  return {
    day: `${parts.year}-${parts.month}-${parts.day}`,
    minute: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

export function formatDay(day: Day, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(toUtc(day));
}

/** "Today", "Tomorrow", "Friday", "Mar 4": how a person would say it. */
export function relativeDay(day: Day, today: Day): string {
  const distance = daysBetween(today, day);
  if (distance === 0) return "Today";
  if (distance === 1) return "Tomorrow";
  if (distance === -1) return "Yesterday";
  if (distance > 1 && distance < 7) return formatDay(day, { weekday: "long" });
  return formatDay(day, { month: "short", day: "numeric" });
}

/** 570 becomes "9:30". 24-hour clock. */
export function formatTime(minute: number): string {
  return `${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, "0")}`;
}

/** The value of an <input type="time"> ("09:30") as minutes. */
export function parseTime(value: string): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) throw new Error(`Not a time: ${value}`);
  return Number(match[1]) * 60 + Number(match[2]);
}

export function toTimeInput(minute: number): string {
  return formatTime(minute).padStart(5, "0");
}

/** 95 becomes "1h 35m". */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}
