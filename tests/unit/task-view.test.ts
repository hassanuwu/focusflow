import { describe, expect, it } from "vitest";
import { ALL_TASKS, groupByTime, isNarrowed, readFilters, tasksHref } from "@/lib/task-view";

describe("groupByTime", () => {
  const today = "2026-12-23"; // a Wednesday
  const task = (dueOn: string | null) => ({ dueOn });

  it("puts each task in its group, in order, without empty groups", () => {
    const tasks = [null, "2026-12-28", "2026-12-27", "2026-12-24", "2026-12-23", "2026-12-22"].map(task);
    expect(groupByTime(tasks, today)).toEqual([
      { title: "Overdue", tasks: [task("2026-12-22")] },
      { title: "Today", tasks: [task("2026-12-23")] },
      { title: "This week", tasks: [task("2026-12-27"), task("2026-12-24")] },
      { title: "Later", tasks: [task("2026-12-28")] },
      { title: "No date", tasks: [task(null)] },
    ]);
    expect(groupByTime([], today)).toEqual([]);
  });

  it("treats Monday as later when today is Sunday", () => {
    expect(groupByTime([task("2026-12-28")], "2026-12-27")[0].title).toBe("Later");
  });
});

describe("filters in the address", () => {
  it("reads and writes the same filters", () => {
    const filters = { view: "done", subject: "abc", priority: "HIGH", q: "lab & notes" } as const;
    const href = tasksHref(filters);
    expect(readFilters(Object.fromEntries(new URL(href, "http://x").searchParams))).toEqual(filters);
  });

  it("keeps a plain address without filters and ignores unknown values", () => {
    const none = readFilters({ view: "x", priority: "urgent", q: ["a", "b"] });
    expect(none).toEqual({ view: "open", subject: null, priority: null, q: "" });
    expect(tasksHref(none)).toBe("/tasks");
  });

  it("knows when the list leaves something out", () => {
    expect(isNarrowed(ALL_TASKS)).toBe(false);
    expect(isNarrowed({ ...ALL_TASKS, view: "done", q: "  " })).toBe(false);
    expect(isNarrowed({ ...ALL_TASKS, priority: "LOW" })).toBe(true);
    expect(isNarrowed({ ...ALL_TASKS, q: "lab" })).toBe(true);
  });
});
