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
  focusMinutes: whole(1, 180, "minutes"),
  breakMinutes: whole(1, 60, "minutes"),
  longBreakMinutes: whole(1, 90, "minutes"),
  longBreakEvery: whole(1, 12, "rounds"),
});

/** Minutes for an <input type="time">. Midnight at the end of the day shows as 00:00. */
export function endTimeInput(minute: number): string {
  return toTimeInput(minute % MIDNIGHT);
}

/** Checks what was typed and takes out what is wrong, so one bad field does not keep the others from being saved. */
export function keepValid<V extends Record<string, string>>(schema: z.ZodType<unknown, V>, saved: V, edits: Partial<V>) {
  const good: Partial<V> = { ...edits };
  const errors: Partial<Record<keyof V, string>> = {};
  for (;;) {
    const values: V = { ...saved, ...good };
    const checked = schema.safeParse(values);
    if (checked.success) return { values, errors };
    const wrong = checked.error.issues.map((issue) => {
      const key = issue.path[0] as keyof V;
      errors[key] ??= issue.message;
      return key;
    });
    // What is wrong was not typed just now: two saved and typed values do not fit together.
    if (!wrong.some((key) => key in good)) return { values: saved, errors };
    for (const key of wrong) delete good[key];
  }
}
