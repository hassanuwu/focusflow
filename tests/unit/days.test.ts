import { describe, expect, it } from "vitest";
import {
  addDays, daysBetween, daysFrom, formatDay, formatDuration, formatTime, nowIn, parseTime, relativeDay, startOfWeek, toTimeInput, weekdayOf,
} from "@/lib/days";

describe("adding and counting days", () => {
  it("crosses month and year ends", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  });

  it("knows leap years", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2028-02-29", 365)).toBe("2029-02-28");
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
    expect(addDays("2100-02-28", 1)).toBe("2100-03-01");
    expect(daysBetween("2028-01-01", "2029-01-01")).toBe(366);
  });

  it("is not moved by summer time changes", () => {
    expect(addDays("2026-03-28", 2)).toBe("2026-03-30");
    expect(daysBetween("2026-10-24", "2026-10-26")).toBe(2);
  });

  it("counts backwards as negative", () => {
    expect(daysBetween("2026-05-10", "2026-05-07")).toBe(-3);
    expect(daysBetween("2026-05-10", "2026-05-10")).toBe(0);
  });

  it("lists days in order", () => {
    expect(daysFrom("2026-02-27", 3)).toEqual(["2026-02-27", "2026-02-28", "2026-03-01"]);
    expect(daysFrom("2026-02-27", 0)).toEqual([]);
  });

  it.each(["", "soon", "2026-13-01", "2026-02-30", "2026-04-31", "2027-02-29"])("refuses %j", (day) => {
    expect(() => addDays(day, 1)).toThrow("Not a day");
  });
});

describe("weeks", () => {
  it("start on Monday", () => {
    expect(startOfWeek("2026-12-21")).toBe("2026-12-21"); // Monday
    expect(startOfWeek("2026-12-23")).toBe("2026-12-21");
    expect(startOfWeek("2026-12-27")).toBe("2026-12-21"); // Sunday
    expect(startOfWeek("2026-12-28")).toBe("2026-12-28");
  });

  it("can start in the year before", () => {
    expect(startOfWeek("2027-01-01")).toBe("2026-12-28");
  });

  it("number Sunday as 0", () => {
    expect(weekdayOf("2026-12-27")).toBe(0);
    expect(weekdayOf("2026-12-26")).toBe(6);
  });
});

describe("now in a time zone", () => {
  it("gives a different day on each side of midnight", () => {
    const now = new Date("2026-12-31T23:30:00Z");
    expect(nowIn("UTC", now)).toEqual({ day: "2026-12-31", minute: 23 * 60 + 30 });
    expect(nowIn("Asia/Tokyo", now)).toEqual({ day: "2027-01-01", minute: 8 * 60 + 30 });
    expect(nowIn("America/Los_Angeles", now)).toEqual({ day: "2026-12-31", minute: 15 * 60 + 30 });
  });

  it("calls midnight minute 0 of the new day", () => {
    expect(nowIn("UTC", new Date("2026-03-01T00:00:00Z"))).toEqual({ day: "2026-03-01", minute: 0 });
    expect(nowIn("Asia/Kolkata", new Date("2026-02-28T18:30:00Z"))).toEqual({ day: "2026-03-01", minute: 0 });
  });

  it("follows summer time", () => {
    expect(nowIn("Europe/London", new Date("2026-03-29T00:59:00Z")).minute).toBe(59);
    expect(nowIn("Europe/London", new Date("2026-03-29T01:00:00Z")).minute).toBe(120);
  });
});

describe("how days and times are written", () => {
  const today = "2026-12-23"; // Wednesday
  it.each([
    ["2026-12-23", "Today"], ["2026-12-24", "Tomorrow"], ["2026-12-22", "Yesterday"], ["2026-12-25", "Friday"],
    ["2026-12-29", "Tuesday"], ["2026-12-30", "Dec 30"], ["2026-12-21", "Dec 21"], ["2027-01-04", "Jan 4"],
  ])("%s is %s", (day, text) => expect(relativeDay(day, today)).toBe(text));

  it("formats the day itself, not the one before it", () => {
    expect(formatDay("2026-03-01", { month: "short", day: "numeric" })).toBe("Mar 1");
  });

  it.each([[0, "0:00"], [5, "0:05"], [570, "9:30"], [1439, "23:59"], [1440, "24:00"]])("minute %i is %s", (minute, text) =>
    expect(formatTime(minute)).toBe(text));

  it("reads back what it writes into a time field", () => {
    for (const minute of [0, 9, 570, 1439]) expect(parseTime(toTimeInput(minute))).toBe(minute);
  });

  it.each(["", "9:30", "09:30:00", "ab:cd", "99:99", "12:60"])("refuses the time %j", (value) => {
    expect(() => parseTime(value)).toThrow("Not a time");
  });

  it.each([[0, "0m"], [45, "45m"], [60, "1h"], [95, "1h 35m"], [1500, "25h"]])("%i minutes is %s", (minutes, text) =>
    expect(formatDuration(minutes)).toBe(text));
});
