import { expect, it } from "vitest";
import { canTick, markOf, olderWeeks, openDays, weekdaysText } from "@/components/habits/history";

const today = "2026-12-23"; // a Wednesday
const habit = { id: "h", name: "Run", weekdays: [1, 3], createdOn: "2026-12-07", checks: ["2026-12-14", "2026-12-15"] };

it("marks each day as done, missed, open or not planned", () => {
  const mark = (day: string) => markOf(habit, day, today);
  expect(mark("2026-12-14")).toBe("done");
  expect(mark("2026-12-15")).toBe("done"); // an extra day still counts
  expect(mark("2026-12-16")).toBe("missed");
  expect(mark("2026-12-17")).toBe("unplanned");
  expect(mark("2026-12-02")).toBe("unplanned"); // before the habit existed
  expect(mark(today)).toBe("open");
});

it("lets only today and the six days before it change", () => {
  expect(["2026-12-24", today, "2026-12-17", "2026-12-16"].map((day) => canTick(day, today))).toEqual([false, true, true, false]);
  expect(openDays(today).every((day) => canTick(day, today))).toBe(true);
});

it("shows eight weeks without a gap or a double day", () => {
  const days = [...olderWeeks(today).flat(), ...openDays(today)];
  expect(new Set(days).size).toBe(56);
  expect(days[0]).toBe("2026-10-29");
  expect(days.at(-1)).toBe(today);
});

it("says the weekdays in words", () => {
  expect([[0, 1, 2, 3, 4, 5, 6], [5, 4, 3, 2, 1], [0, 6], [4, 2], [0]].map(weekdaysText)).toEqual(["Every day", "Weekdays", "Weekends", "Tue and Thu", "Sun"]);
});
