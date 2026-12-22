import { describe, expect, it } from "vitest";
import { focusScore } from "@/lib/focus-score";

const day = { focusMinutes: 0, goalMinutes: 120, tasksDone: 0, tasksExpected: 0 };

describe("focus score", () => {
  it("is 0 on an untouched day", () => {
    expect(focusScore(day).total).toBe(0);
    expect(focusScore({ ...day, tasksExpected: 3 }).total).toBe(0);
  });

  it("counts focus time alone when nothing was due", () => {
    expect(focusScore({ ...day, focusMinutes: 60 })).toEqual({ total: 50, focusPoints: 50, focusMax: 100, taskPoints: 0, taskMax: 0 });
  });

  it("splits 60 and 40 when tasks were due", () => {
    expect(focusScore({ ...day, focusMinutes: 60, tasksDone: 1, tasksExpected: 4 })).toEqual({
      total: 40, focusPoints: 30, focusMax: 60, taskPoints: 10, taskMax: 40,
    });
  });

  it("never goes above 100", () => {
    expect(focusScore({ ...day, focusMinutes: 900, tasksDone: 9, tasksExpected: 3 }).total).toBe(100);
    expect(focusScore({ ...day, focusMinutes: 900 }).total).toBe(100);
  });

  it("never drops when you do more", () => {
    let last = 0;
    for (let focusMinutes = 0; focusMinutes <= 200; focusMinutes++) {
      const { total } = focusScore({ ...day, focusMinutes, tasksDone: 1, tasksExpected: 3 });
      expect(total).toBeGreaterThanOrEqual(last);
      last = total;
    }
  });

  it("refuses a goal of zero", () => {
    expect(() => focusScore({ ...day, goalMinutes: 0 })).toThrow("above zero");
  });
});
