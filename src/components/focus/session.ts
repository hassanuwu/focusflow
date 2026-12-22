// What a saved focus session looks like, and the limits the browser and the server share.
import { z } from "zod";

const MINUTE = 60_000;
const CLOCK_DRIFT = 2 * MINUTE;
const OLDEST = 30 * 24 * 60 * MINUTE;

const whole = (name: string, min: number, max: number) => {
  const text = `${name} must be a whole number from ${min} to ${max}`;
  return z.number(text).int(text).min(min, text).max(max, text);
};

export const lengthFields = z.object({
  focusMinutes: whole("Focus", 1, 180),
  breakMinutes: whole("Break", 1, 60),
  longBreakMinutes: whole("Long break", 1, 90),
  longBreakEvery: whole("Sessions before a long break", 1, 12),
});
export type Lengths = z.output<typeof lengthFields>;

export const sessionFields = z.object({
  startedAt: z.number().int(),
  minutes: z.number().int(),
  completed: z.boolean(),
  taskId: z.uuid().nullable(),
  subjectId: z.uuid().nullable(),
});
export type Session = z.output<typeof sessionFields>;

/** The numbers come from the browser. Nobody can focus longer than the time that has passed since the start. */
export function sessionProblem({ startedAt, minutes }: Pick<Session, "startedAt" | "minutes">, now: number): string | null {
  if (minutes < 1) return "Sessions under a minute are not saved";
  if (minutes > lengthFields.shape.focusMinutes.maxValue!) return "That session is too long to save";
  if (now - startedAt > OLDEST) return "That session is too old to save";
  if (startedAt + minutes * MINUTE > now + CLOCK_DRIFT) return "That session has not finished yet. Check the clock on this device";
  return null;
}
