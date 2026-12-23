import { describe, expect, it } from "vitest";
import {
  buildReport, deadlines, deadlineSentence, focusSentence, goalSentence, goalText, goalWeeks, heatMap, hoursSentence, lightStep, nextMark, parseRange,
  periodOf, spanLabel, startNote, studyTime, subjectSentence, subjectTotals, tubeLevels, weeksBetween, type Session,
} from "@/lib/analytics";

const today = "2026-12-23"; // Wednesday
const subjects = [{ id: "bio", name: "Biology" }, { id: "cal", name: "Calculus" }];
const session = (day: string, minutes: number, subjectId: string | null = "bio", time = "15:00"): Session => ({
  day, minutes, subjectId, startedAt: new Date(`${day}T${time}:00Z`),
});

describe("period", () => {
  it("reads the range from the address", () => {
    expect([parseRange("7"), parseRange("90"), parseRange(undefined), parseRange("12"), parseRange(["7", "90"]), parseRange("")])
      .toEqual([7, 90, 30, 30, 30, 30]);
  });

  it("includes today and has an equally long time before", () => {
    expect(periodOf(today, 7)).toEqual({ range: 7, from: "2026-12-17", to: today, previousFrom: "2026-12-10" });
  });

  it("cuts the first and last week to the days asked for", () => {
    expect(weeksBetween("2026-12-10", today)).toEqual([
      { start: "2026-12-10", end: "2026-12-13" }, { start: "2026-12-14", end: "2026-12-20" }, { start: "2026-12-21", end: today },
    ]);
    expect(weeksBetween(today, today)).toEqual([{ start: today, end: today }]);
  });
});

describe("study time", () => {
  it("has a bar for every day, also the empty ones", () => {
    const buckets = studyTime([session(today, 25), session(today, 50, "cal"), session("2026-12-17", 10)], subjects, periodOf(today, 7));
    expect(buckets.map((bucket) => bucket.minutes)).toEqual([10, 0, 0, 0, 0, 0, 75]);
    expect(buckets[6].subjects.map((subject) => subject.name)).toEqual(["Calculus", "Biology"]);
  });

  it("uses weeks for 90 days and loses no minute", () => {
    const period = periodOf(today, 90);
    const sessions = Array.from({ length: 90 }, (_, i) => session(new Date(Date.parse(period.from) + i * 86_400_000).toISOString().slice(0, 10), i));
    const buckets = studyTime(sessions, subjects, period);
    expect(buckets.length).toBeLessThanOrEqual(14);
    expect(buckets.reduce((total, bucket) => total + bucket.minutes, 0)).toBe((89 * 90) / 2);
  });

  it("sorts subjects by time and keeps time without one", () => {
    expect(subjectTotals([session(today, 25), session(today, 30, null), session(today, 10)], subjects)).toEqual([
      { name: "Biology", known: true, minutes: 35 }, { name: "No subject", known: false, minutes: 30 },
    ]);
  });
});

describe("deadlines", () => {
  it("sorts due tasks into on time, late, overdue and still possible", () => {
    const tasks = [
      { dueOn: "2026-12-20", completedOn: "2026-12-20" }, { dueOn: "2026-12-20", completedOn: "2026-12-01" },
      { dueOn: "2026-12-20", completedOn: "2026-12-21" }, { dueOn: "2026-12-22", completedOn: null },
      { dueOn: today, completedOn: null }, { dueOn: today, completedOn: today },
      // Outside the period, or without a date:
      { dueOn: "2026-12-16", completedOn: null }, { dueOn: "2026-12-24", completedOn: null }, { dueOn: null, completedOn: today },
    ];
    expect(deadlines(tasks, periodOf(today, 7))).toEqual({ onTime: 3, late: 1, overdue: 1, dueToday: 1 });
  });
});

describe("hours of the day", () => {
  it("uses the time zone of the user, also over midnight", () => {
    const late = [session(today, 60, "bio", "23:30")];
    const utc = heatMap(late, "UTC").minutes;
    expect([utc[2][23], utc[3][0]]).toEqual([30, 30]);
    expect(heatMap(late, "Asia/Kolkata").minutes[3][5]).toBe(60); // Thursday 5:00
    expect(heatMap(late, "America/New_York").minutes[2].slice(18, 20)).toEqual([30, 30]);
  });

  it("goes from Sunday back to Monday", () => {
    const { minutes } = heatMap([session("2026-12-27", 20, "bio", "23:50")], "UTC");
    expect([minutes[6][23], minutes[0][0]]).toEqual([10, 10]);
  });

  it("shows at least twelve hours and always the ones with focus", () => {
    expect(heatMap([], "UTC").hours).toHaveLength(12);
    expect(heatMap([session(today, 10, "bio", "00:10")], "UTC").hours).toEqual(Array.from({ length: 12 }, (_, i) => i));
    expect(heatMap([session(today, 10, "bio", "23:10")], "UTC").hours.at(-1)).toBe(23);
    expect(heatMap([session(today, 10, "bio", "01:00"), session(today, 10, "bio", "22:00")], "UTC").hours).toHaveLength(22);
  });

  it("names the best two hours", () => {
    expect(hoursSentence(heatMap([session(today, 50, "bio", "09:00"), session(today, 90, "bio", "15:00")], "UTC")))
      .toBe("You focus most between 15:00 and 17:00");
    expect(hoursSentence(heatMap([session(today, 50, "bio", "23:00")], "UTC"))).toBe("You focus most between 22:00 and 24:00");
    expect(hoursSentence(heatMap([], "UTC"))).toBe("No focus time to place in the day");
  });
});

describe("goal by week", () => {
  it("averages over the days of a cut week", () => {
    const weeks = goalWeeks([session("2026-12-21", 120), session("2026-12-22", 60), session("2026-12-22", 59)], "2026-12-20", today, 120);
    expect(weeks.map(({ days, average, reached }) => [days, average, reached])).toEqual([[1, 0, 0], [3, 80, 1]]);
    expect(goalSentence(weeks, 120)).toBe("You reached your 2h goal on 1 of 4 days");
  });
});

describe("graphs", () => {
  const bucket = (start: string, end: string, minutes: number) => ({ start, end, minutes, subjects: [] });

  it("fills the tubes in proportion and marks the goal", () => {
    const [low, high] = tubeLevels([bucket(today, today, 60), bucket(today, today, 240)], 120);
    expect(high.fill / low.fill).toBeCloseTo(4);
    expect([low.notch, high.fill]).toEqual([expect.closeTo(high.fill / 2), expect.closeTo(1 / 1.06)]);
    expect([low.reached, high.reached]).toEqual([false, true]);
  });

  it("measures a week against the goal of all its days, also a cut one", () => {
    const [full, cut] = tubeLevels([bucket("2026-12-14", "2026-12-20", 839), bucket("2026-12-21", today, 360)], 120);
    expect([full.reached, cut.reached]).toEqual([false, true]);
    expect(full.notch / cut.notch).toBeCloseTo(7 / 3);
  });

  it("stays inside the glass without any focus time", () => {
    expect(tubeLevels([bucket(today, today, 0)], 120)[0]).toMatchObject({ fill: 0, reached: false });
  });

  it("says what a day or week means for the goal", () => {
    expect([150, 90, 120, 0].map((minutes) => goalText(bucket(today, today, minutes), 120)))
      .toEqual(["30m over your goal", "30m short of your goal", "Exactly your goal", "2h short of your goal"]);
    expect(goalText(bucket("2026-12-14", "2026-12-20", 700), 120)).toBe("1h 40m a day");
  });

  it("gives every window with focus some light", () => {
    expect([0, 1, 25, 26, 75, 99, 100].map((minutes) => lightStep(minutes, 100))).toEqual([0, 1, 1, 2, 3, 4, 4]);
  });

  it("walks with the arrow keys and lets go at the edge", () => {
    const walk = (key: string, from: number) => nextMark(key, from, 2, 3);
    expect([walk("ArrowRight", 0), walk("ArrowDown", 1), walk("ArrowUp", 4), walk("Home", 5), walk("End", 0)]).toEqual([1, 4, 1, 0, 5]);
    expect([walk("ArrowRight", 2), walk("ArrowLeft", 3), walk("ArrowUp", 1), walk("ArrowDown", 4), walk("a", 0)]).toEqual([null, null, null, null, null]);
  });

  it("names days and weeks", () => {
    expect(spanLabel({ start: today, end: today })).toBe("Dec 23");
    expect(spanLabel({ start: "2026-12-14", end: "2026-12-20" })).toBe("Dec 14 to 20");
    expect(spanLabel({ start: "2026-11-30", end: "2026-12-06" })).toBe("Nov 30 to Dec 6");
  });
});

describe("sentences", () => {
  it("compares only with a time that has data", () => {
    expect(focusSentence(760, 640, 30)).toBe("You focused 12h 40m, 2h more than the 30 days before");
    expect(focusSentence(60, 90, 7)).toBe("You focused 1h, 30m less than the 7 days before");
    expect(focusSentence(60, 60, 7)).toBe("You focused 1h, the same as the 7 days before");
    expect(focusSentence(60, 0, 90)).toBe("You focused 1h in the last 90 days");
    expect(focusSentence(0, 60, 7)).toBe("No focus time in the last 7 days");
  });

  it("says when the record is shorter than the comparison", () => {
    const period = periodOf(today, 7);
    expect(startNote("2026-12-10", period)).toBeNull();
    expect(startNote("2026-12-12", period)).toBe("Your first session was on Dec 12, so the 7 days before are not complete.");
    expect(startNote("2026-12-20", period)).toBe("Your first session was on Dec 20.");
    expect(startNote(null, period)).toBeNull();
  });

  it("names the biggest subject", () => {
    const [bio, cal] = [{ name: "Biology", known: true, minutes: 60 }, { name: "Calculus", known: true, minutes: 60 }];
    const none = { name: "No subject", known: false, minutes: 90 };
    expect(subjectSentence([])).toBe("No focus time to split by subject");
    expect(subjectSentence([none])).toBe("None of your focus time has a subject");
    expect(subjectSentence([bio])).toBe("All your focus time went to Biology");
    expect(subjectSentence([none, bio])).toBe("Biology leads your subjects with 1h");
    expect(subjectSentence([bio, cal])).toBe("Biology and Calculus lead your subjects with 1h each");
  });

  it("counts deadlines in words", () => {
    const text = (onTime: number, late: number, overdue: number) => deadlineSentence({ onTime, late, overdue, dueToday: 2 }, 30);
    expect(text(0, 0, 0)).toBe("No deadlines passed in the last 30 days");
    expect(text(1, 0, 0)).toBe("The one due task was finished on time");
    expect(text(0, 0, 1)).toBe("The one due task missed its day");
    expect(text(4, 0, 0)).toBe("All 4 due tasks were finished on time");
    expect(text(4, 1, 1)).toBe("4 of 6 due tasks were finished on time");
  });
});

describe("the whole report", () => {
  it("keeps the time before out of the charts and starts the goal at the first session", () => {
    const report = buildReport({
      sessions: [session("2026-12-16", 30), session("2026-12-21", 45)], tasks: [], subjects, period: periodOf(today, 7),
      timezone: "UTC", goalMinutes: 40, firstDay: "2026-12-16",
    });
    expect(report.study.title).toBe("You focused 45m, 15m more than the 7 days before");
    expect(report.subjects.totals[0].minutes).toBe(45);
    expect(report.goal.title).toBe("You reached your 40m goal on 1 of 7 days");

    const fresh = buildReport({
      sessions: [session(today, 45)], tasks: [], subjects, period: periodOf(today, 30), timezone: "UTC", goalMinutes: 40, firstDay: today,
    });
    expect(fresh.goal.title).toBe("You reached your 40m goal on 1 of 1 day");
  });
});
