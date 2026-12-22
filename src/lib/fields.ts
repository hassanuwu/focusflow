// Shared input checks for server actions.
import { z } from "zod";

export const idField = z.uuid();
export const optionalId = z.uuid().nullable();
export const dayField = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a day").refine(
  (day) => {
    // JavaScript reads February 30 as March 2, so check that the day survives the trip.
    const date = new Date(`${day}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day);
  },
  "Pick a real day",
);
export const minuteField = z.number().int().min(0).max(1440);
export const titleField = z.string().trim().min(1, "Give it a name").max(160, "Keep the name under 160 characters");
export const optionalText = z
  .string()
  .trim()
  .max(2000, "Keep it under 2,000 characters")
  .nullable()
  .transform((text) => text || null);
