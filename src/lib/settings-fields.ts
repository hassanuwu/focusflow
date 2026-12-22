// The checks for the settings forms. The browser uses them to show a message next to the field,
// the server uses the same ones before saving. Fields hold what the person typed, so everything starts as text.
import { z } from "zod";
import { parseTime, toTimeInput } from "./days";

const MIDNIGHT = 1440;
const SHORTEST_DAY = 240;

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a time").transform(parseTime);

function whole(min: number, max: number, unit: string) {
  const message = `Enter ${min} to ${max} ${unit}`;
  return z.string().trim().regex(/^\d{1,4}$/, message).transform(Number).pipe(z.number().min(min, message).max(max, message));
}

export function isTimezone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

export const profileFields = z.object({
  name: z.string().trim().max(60, "Keep your name under 60 characters"),
  timezone: z.string().refine(isTimezone, "Pick a time zone from the list"),
});

export const studyDayFields = z
  .object({
    dayStartMinute: time,
    // A day that ends at 00:00 ends at midnight, not at its beginning.
    dayEndMinute: time.transform((minute) => (minute === 0 ? MIDNIGHT : minute)),
    dailyGoalMinutes: whole(10, 960, "minutes"),
  })
  .refine((day) => day.dayEndMinute - day.dayStartMinute >= SHORTEST_DAY, {
    path: ["dayEndMinute"],
    message: "End at least 4 hours after the start",
  });

export const timerFields = z.object({
  focusMinutes: whole(5, 180, "minutes"),
  breakMinutes: whole(1, 60, "minutes"),
  longBreakMinutes: whole(1, 120, "minutes"),
  longBreakEvery: whole(2, 12, "rounds"),
});

export const themeFields = z.object({ theme: z.enum(["system", "light", "dark"]) });
export type Theme = z.infer<typeof themeFields>["theme"];

/** Minutes for an <input type="time">. Midnight at the end of the day shows as 00:00. */
export function endTimeInput(minute: number): string {
  return toTimeInput(minute % MIDNIGHT);
}
