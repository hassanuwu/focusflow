import { describe, expect, it } from "vitest";
import { daysAway, weekName } from "@/components/planner/names";

describe("weekName", () => {
  it("says the month once when it can", () => {
    expect(weekName("2026-12-21", "2026-12-23")).toBe("21 to 27 December");
    expect(weekName("2026-12-28", "2026-12-23")).toBe("28 December to 3 January");
  });
  it("adds the year when it is another one", () => {
    expect(weekName("2027-01-04", "2026-12-23")).toBe("4 to 10 January 2027");
  });
});

describe("daysAway", () => {
  it("talks like a person", () => {
    expect(daysAway("2026-12-23", "2026-12-23")).toBe("today");
    expect(daysAway("2026-12-24", "2026-12-23")).toBe("tomorrow");
    expect(daysAway("2026-12-29", "2026-12-23")).toBe("in 6 days");
  });
});
