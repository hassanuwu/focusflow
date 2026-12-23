import { addDays, startOfWeek, type Day } from "./days";

export type Priority = "LOW" | "MEDIUM" | "HIGH";
export const PRIORITIES: { value: Priority; label: string }[] = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
];

export const NO_SUBJECT = "none";

/** What the tasks page shows. It lives in the address, so a filtered list can be bookmarked. */
export type TaskFilters = {
  view: "open" | "done";
  /** A subject id, or NO_SUBJECT. */
  subject: string | null;
  priority: Priority | null;
  q: string;
};

export const ALL_TASKS: TaskFilters = { view: "open", subject: null, priority: null, q: "" };

/** True when the list leaves something out. */
export function isNarrowed({ subject, priority, q }: TaskFilters): boolean {
  return subject !== null || priority !== null || q.trim() !== "";
}

type Query = Record<string, string | string[] | undefined>;

export function readFilters(query: Query): TaskFilters {
  const text = (key: string) => {
    const value = query[key];
    return typeof value === "string" ? value.trim() : "";
  };
  return {
    view: text("view") === "done" ? "done" : "open",
    subject: text("subject") || null,
    priority: PRIORITIES.find(({ value }) => value === text("priority").toUpperCase())?.value ?? null,
    q: text("q"),
  };
}

export function tasksHref({ view, subject, priority, q }: TaskFilters): string {
  const query = new URLSearchParams();
  if (view === "done") query.set("view", "done");
  if (subject) query.set("subject", subject);
  if (priority) query.set("priority", priority.toLowerCase());
  if (q.trim()) query.set("q", q.trim());
  return query.size > 0 ? `/tasks?${query}` : "/tasks";
}

export type TaskGroup<Task> = { title: string; tasks: Task[] };

/** Splits open tasks by when they are due and leaves out empty groups. The week ends on Sunday. */
export function groupByTime<Task extends { dueOn: Day | null }>(tasks: Task[], today: Day): TaskGroup<Task>[] {
  const sunday = addDays(startOfWeek(today), 6);
  const titleFor = (due: Day | null) => {
    if (due === null) return "No date";
    if (due < today) return "Overdue";
    if (due === today) return "Today";
    return due <= sunday ? "This week" : "Later";
  };
  return ["Overdue", "Today", "This week", "Later", "No date"]
    .map((title) => ({ title, tasks: tasks.filter((task) => titleFor(task.dueOn) === title) }))
    .filter((group) => group.tasks.length > 0);
}
