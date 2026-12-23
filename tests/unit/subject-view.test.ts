import { expect, it } from "vitest";
import { countdown, daysLeft, litPanes, weekMinutes, weekRange } from "@/lib/subject-view";

const today = "2026-12-27"; // a Sunday

it("says how far away an exam is", () => {
  expect(["2026-12-27", "2026-12-28", "2027-01-02"].map((day) => countdown(day, today))).toEqual(["today", "tomorrow", "in 6 days"]);
  expect(["2026-12-27", "2026-12-28", "2027-01-02"].map((day) => daysLeft(day, today))).toEqual(["Today", "1 day", "6 days"]);
});

it("lights one window for every session, and never none for a short one", () => {
  expect([0, 8, 25, 50, 100].map(litPanes)).toEqual([0, 1, 1, 2, 4]);
});

it("adds up focus minutes for each day from Monday to Sunday", () => {
  const week = weekMinutes([{ day: "2026-12-21", minutes: 25 }, { day: "2026-12-21", minutes: 50 }, { day: "2026-12-20", minutes: 99 }], today);
  expect(week).toHaveLength(7);
  expect(week[0]).toEqual({ day: "2026-12-21", minutes: 75 });
  expect(week[6]).toEqual({ day: today, minutes: 0 });
  expect(weekRange(today)).toEqual({ gte: "2026-12-21", lt: "2026-12-28" });
});
