import { describe, expect, it } from "vitest";
import { keepValid, studyDayFields, timerFields } from "@/lib/settings-fields";

const day = { dayStartMinute: "08:00", dayEndMinute: "22:00", dailyGoalMinutes: "120" };
const timer = { focusMinutes: "25", breakMinutes: "5", longBreakMinutes: "15", longBreakEvery: "4" };

describe("keepValid", () => {
  it("takes what is right", () => {
    expect(keepValid(timerFields, timer, { focusMinutes: "50" })).toEqual({ values: { ...timer, focusMinutes: "50" }, errors: {} });
  });

  it("leaves out what is wrong and keeps the rest", () => {
    const { values, errors } = keepValid(timerFields, timer, { focusMinutes: "0", breakMinutes: "10" });
    expect(values).toEqual({ ...timer, breakMinutes: "10" });
    expect(errors).toEqual({ focusMinutes: "Enter 1 to 180 minutes" });
  });

  it("saves nothing when a new start does not fit the saved end", () => {
    const { values, errors } = keepValid(studyDayFields, day, { dayStartMinute: "20:00" });
    expect(values).toEqual(day);
    expect(errors).toEqual({ dayEndMinute: "End at least 4 hours after the start" });
  });

  it("saves both once they fit, with midnight as the end", () => {
    const edits = { dayStartMinute: "20:00", dayEndMinute: "00:00" };
    expect(keepValid(studyDayFields, day, edits)).toEqual({ values: { ...day, ...edits }, errors: {} });
  });

  it("finds the clash of two times behind another mistake", () => {
    const { values, errors } = keepValid(studyDayFields, day, { dayEndMinute: "09:00", dailyGoalMinutes: "5" });
    expect(values).toEqual(day);
    expect(Object.keys(errors).sort()).toEqual(["dailyGoalMinutes", "dayEndMinute"]);
  });
});
