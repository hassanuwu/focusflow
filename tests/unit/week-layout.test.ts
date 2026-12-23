import { describe, expect, it } from "vitest";
import { blockAt, doneShare, fullness, layoutDay, moveTo, resizeTo, shareOf, visibleHours } from "@/lib/week-layout";

const item = (id: string, startMinute: number, endMinute: number) => ({ id, startMinute, endMinute });
const places = (...items: ReturnType<typeof item>[]) => Object.fromEntries(layoutDay(items));

describe("layoutDay", () => {
  it("returns nothing for an empty day", () => {
    expect(places()).toEqual({});
  });

  it("gives items that only touch the full width", () => {
    expect(places(item("a", 540, 600), item("b", 600, 660))).toEqual({
      a: { column: 0, columns: 1 },
      b: { column: 0, columns: 1 },
    });
  });

  it("puts two overlapping items side by side, whatever order they come in", () => {
    const expected = { a: { column: 0, columns: 2 }, b: { column: 1, columns: 2 } };
    expect(places(item("a", 540, 600), item("b", 570, 630))).toEqual(expected);
    expect(places(item("b", 570, 630), item("a", 540, 600))).toEqual(expected);
  });

  it("puts the longer item first when both start together", () => {
    expect(places(item("short", 540, 570), item("long", 540, 660)).long.column).toBe(0);
  });

  it("reuses a column that is free again inside a chain of overlaps", () => {
    expect(places(item("a", 540, 660), item("b", 550, 600), item("c", 610, 700))).toEqual({
      a: { column: 0, columns: 2 },
      b: { column: 1, columns: 2 },
      c: { column: 1, columns: 2 },
    });
  });

  it("starts fresh after a gap, so one busy hour does not narrow the whole day", () => {
    const result = places(item("a", 540, 600), item("b", 540, 600), item("c", 540, 600), item("later", 700, 760));
    expect(result.a.columns).toBe(3);
    expect(result.later).toEqual({ column: 0, columns: 1 });
  });

  it("keeps an item apart from a very short one that is drawn taller than it lasts", () => {
    expect(places(item("short", 540, 550), item("next", 555, 600)).next).toEqual({ column: 1, columns: 2 });
  });
});

describe("visibleHours", () => {
  const day = { startMinute: 480, endMinute: 1320 };
  it("uses whole hours", () => {
    expect(visibleHours({ startMinute: 450, endMinute: 1290 }, [])).toEqual({ startMinute: 420, endMinute: 1320 });
  });
  it("stretches for early and late items, never past midnight", () => {
    expect(visibleHours(day, [item("a", 390, 420), item("b", 1380, 1440)])).toEqual({ startMinute: 360, endMinute: 1440 });
  });
});

describe("moving and resizing", () => {
  const hours = { startMinute: 480, endMinute: 1320 };
  it("snaps to 15 minutes and keeps the length", () => {
    expect(moveTo(item("a", 600, 650), 694, hours)).toEqual({ startMinute: 690, endMinute: 740 });
  });
  it("stays inside the visible hours", () => {
    expect(moveTo(item("a", 600, 660), 100, hours)).toEqual({ startMinute: 480, endMinute: 540 });
    expect(moveTo(item("a", 600, 660), 1400, hours)).toEqual({ startMinute: 1260, endMinute: 1320 });
  });
  it("never makes a block shorter than one step", () => {
    expect(resizeTo(item("a", 600, 660), 500, hours)).toEqual({ startMinute: 600, endMinute: 615 });
    expect(resizeTo(item("a", 600, 660), 713, hours)).toEqual({ startMinute: 600, endMinute: 720 });
  });
  it("adds an hour from the quarter that was clicked", () => {
    expect(blockAt(614)).toEqual({ startMinute: 600, endMinute: 660 });
    expect(blockAt(1430)).toEqual({ startMinute: 1380, endMinute: 1440 });
  });
});

describe("what the panes show", () => {
  it("places a minute between the first and the last hour", () => {
    expect(shareOf(900, { startMinute: 480, endMinute: 1320 })).toBe(50);
  });
  it("counts overlapping time once, and is full after eight hours", () => {
    expect(fullness([])).toBe(0);
    expect(fullness([item("a", 600, 720), item("b", 660, 840), item("c", 660, 690)])).toBe(0.5);
    expect(fullness([item("a", 480, 1200)])).toBe(1);
  });
  it("clears an item while its time passes", () => {
    const now = { day: "2026-12-23", minute: 630 };
    const lesson = item("a", 600, 660);
    expect(doneShare(lesson, "2026-12-22", now)).toBe(1);
    expect(doneShare(lesson, "2026-12-23", now)).toBe(0.5);
    expect(doneShare(lesson, "2026-12-24", now)).toBe(0);
    expect(doneShare(item("b", 700, 760), "2026-12-23", now)).toBe(0);
    expect(doneShare(item("c", 500, 560), "2026-12-23", now)).toBe(1);
  });
});
