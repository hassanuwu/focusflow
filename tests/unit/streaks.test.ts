import { describe, expect, it } from "vitest";
import { currentStreak, longestStreak } from "@/lib/streaks";

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const WORKDAYS = [1, 2, 3, 4, 5];
const today = "2026-12-23"; // Wednesday
const created = "2026-12-01";
const days = (...list: number[]) => new Set(list.map((day) => `2026-12-${String(day).padStart(2, "0")}`));

describe("current streak", () => {
  it("counts back from a checked today", () => {
    expect(currentStreak(EVERY_DAY, days(21, 22, 23), today, created)).toBe(3);
  });

  it("is not broken by a today that is still open", () => {
    expect(currentStreak(EVERY_DAY, days(21, 22), today, created)).toBe(2);
  });

  it("is broken by a missed yesterday", () => {
    expect(currentStreak(EVERY_DAY, days(20, 21), today, created)).toBe(0);
    expect(currentStreak(EVERY_DAY, days(20, 21, 23), today, created)).toBe(1);
  });

  it("skips days the habit is not planned for", () => {
    // Friday 18, weekend off, Monday 21, Tuesday 22
    expect(currentStreak(WORKDAYS, days(18, 21, 22), today, created)).toBe(3);
    expect(currentStreak([1, 4], days(14, 17, 21), today, created)).toBe(3);
  });

  it("counts a check on an unplanned day", () => {
    expect(currentStreak(WORKDAYS, days(18, 19, 21, 22), today, created)).toBe(4);
  });

  it("stops at the first day without counting the time before", () => {
    expect(currentStreak(EVERY_DAY, days(22, 23), today, "2026-12-22")).toBe(2);
    expect(currentStreak(EVERY_DAY, days(23), today, today)).toBe(1);
    expect(currentStreak(EVERY_DAY, days(), today, today)).toBe(0);
  });

  it("counts checks from before the habit was made", () => {
    expect(currentStreak(EVERY_DAY, days(20, 21, 22, 23), today, "2026-12-22")).toBe(4);
  });

  it("runs across a month and a leap day", () => {
    const checked = new Set(["2028-02-28", "2028-02-29", "2028-03-01"]);
    expect(currentStreak(EVERY_DAY, checked, "2028-03-01", "2028-02-01")).toBe(3);
  });

  it("is 0 for a habit planned on no day", () => {
    expect(currentStreak([], days(22, 23), today, created)).toBe(0);
  });
});

describe("longest streak", () => {
  it("finds the best run in the past", () => {
    expect(longestStreak(EVERY_DAY, days(3, 4, 5, 6, 10, 11, 23), today)).toBe(4);
  });

  it("runs over unplanned days and an open today", () => {
    expect(longestStreak(WORKDAYS, days(17, 18, 21, 22), today)).toBe(4);
  });

  it("is never shorter than the current one", () => {
    for (const checked of [days(20, 21, 22), days(18, 22, 23), days(1, 2, 23)]) {
      expect(longestStreak(WORKDAYS, checked, today)).toBeGreaterThanOrEqual(currentStreak(WORKDAYS, checked, today, created));
    }
  });

  it("is 0 without checks", () => {
    expect(longestStreak(EVERY_DAY, days(), today)).toBe(0);
  });
});
