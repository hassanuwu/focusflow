// Where things sit in the week calendar. One minute is one pixel tall.
import type { Interval } from "./study-plan";

export const SNAP = 15;
/** Shorter items are drawn this tall, so their name stays readable. */
export const SHORTEST_DRAWN = 24;
const DAY_END = 1440;

export type Place = { column: number; columns: number };

/** Items that overlap share the width: each gets a column, and every group is as wide as its busiest moment. */
export function layoutDay(items: (Interval & { id: string })[]): Map<string, Place> {
  const places = new Map<string, Place>();
  let group: { id: string; column: number }[] = [];
  let columnEnds: number[] = [];

  const closeGroup = () => {
    for (const { id, column } of group) places.set(id, { column, columns: columnEnds.length });
    group = [];
    columnEnds = [];
  };

  const sorted = [...items].sort((a, b) => a.startMinute - b.startMinute || b.endMinute - a.endMinute);
  for (const { id, startMinute, endMinute } of sorted) {
    if (columnEnds.every((end) => end <= startMinute)) closeGroup();
    const free = columnEnds.findIndex((end) => end <= startMinute);
    const column = free === -1 ? columnEnds.length : free;
    columnEnds[column] = Math.max(endMinute, startMinute + SHORTEST_DRAWN);
    group.push({ id, column });
  }
  closeGroup();
  return places;
}

/** The hours to draw: the user's day in whole hours, stretched when something lies outside it. */
export function visibleHours(day: Interval, items: Interval[]): Interval {
  const start = Math.min(day.startMinute, ...items.map((item) => item.startMinute));
  const end = Math.max(day.endMinute, ...items.map((item) => item.endMinute));
  return { startMinute: Math.floor(start / 60) * 60, endMinute: Math.min(DAY_END, Math.ceil(end / 60) * 60) };
}

function snapInside(minute: number, from: number, to: number): number {
  return Math.min(to, Math.max(from, Math.round(minute / SNAP) * SNAP));
}

/** The same length at a new start, kept inside the visible hours. */
export function moveTo(item: Interval, startMinute: number, hours: Interval): Interval {
  const length = item.endMinute - item.startMinute;
  const start = snapInside(startMinute, hours.startMinute, hours.endMinute - length);
  return { startMinute: start, endMinute: start + length };
}

/** The same start with a new end, at least one step long. */
export function resizeTo(item: Interval, endMinute: number, hours: Interval): Interval {
  return { startMinute: item.startMinute, endMinute: snapInside(endMinute, item.startMinute + SNAP, hours.endMinute) };
}

/** A new hour-long block where someone clicked. */
export function blockAt(minute: number): Interval {
  const start = Math.min(DAY_END - 60, Math.floor(minute / SNAP) * SNAP);
  return { startMinute: start, endMinute: start + 60 };
}
