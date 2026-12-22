import { expect, test } from "vitest";
import { dayField } from "@/lib/fields";

test("only real days are accepted", () => {
  expect(dayField.safeParse("2028-02-29").success).toBe(true);
  for (const day of ["2026-02-30", "2026-13-01", "2026-2-3", "tomorrow", ""]) {
    expect(dayField.safeParse(day).success).toBe(false);
  }
});
