import { daysBetween, type Day } from "./days";

export type PlanTask = {
  id: string;
  title: string;
  subjectId: string | null;
  priority: "LOW" | "MEDIUM" | "HIGH";
  dueOn: Day | null;
  /** Work left: the estimate minus focus time already spent and time already planned. */
  minutesLeft: number;
};

export type Interval = { startMinute: number; endMinute: number };

export type PlannedSlot = Interval & {
  taskId: string;
  title: string;
  subjectId: string | null;
  reason: string;
};

const LONGEST_SLOT = 50;
const SHORTEST_SLOT = 15;
const REST = 10;
const PRIORITY_POINTS = { LOW: 0, MEDIUM: 8, HIGH: 20 };

/** Higher means sooner. Deadlines count most, then priority, then an exam in the same subject. */
export function urgency(task: PlanTask, today: Day, nextExam: Map<string, Day>): number {
  let points = PRIORITY_POINTS[task.priority];
  if (task.dueOn) {
    const daysLeft = daysBetween(today, task.dueOn);
    points += daysLeft < 0 ? 110 : Math.max(0, 100 - daysLeft * 14);
  }
  const exam = task.subjectId ? nextExam.get(task.subjectId) : undefined;
  if (exam) points += Math.max(0, 30 - daysBetween(today, exam) * 3);
  return points;
}

function reasonFor(task: PlanTask, today: Day, nextExam: Map<string, Day>): string {
  if (task.dueOn) {
    const daysLeft = daysBetween(today, task.dueOn);
    if (daysLeft < 0) return "Overdue";
    if (daysLeft === 0) return "Due today";
    if (daysLeft === 1) return "Due tomorrow";
    if (daysLeft <= 7) return `Due in ${daysLeft} days`;
  }
  const exam = task.subjectId ? nextExam.get(task.subjectId) : undefined;
  if (exam) {
    const daysLeft = daysBetween(today, exam);
    if (daysLeft <= 10) return daysLeft === 0 ? "Exam today" : `Exam in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}`;
  }
  return task.priority === "HIGH" ? "High priority" : "Good time to start";
}

/** The free gaps between busy times. */
export function freeGaps(from: number, to: number, busy: Interval[]): Interval[] {
  const gaps: Interval[] = [];
  let cursor = from;
  for (const item of [...busy].sort((a, b) => a.startMinute - b.startMinute)) {
    if (item.startMinute > cursor) {
      gaps.push({ startMinute: cursor, endMinute: Math.min(item.startMinute, to) });
    }
    cursor = Math.max(cursor, item.endMinute);
    if (cursor >= to) break;
  }
  if (cursor < to) gaps.push({ startMinute: cursor, endMinute: to });
  return gaps.filter((gap) => gap.endMinute - gap.startMinute >= SHORTEST_SLOT);
}

/** Fills today's free time with the most urgent work, in slots of at most 50 minutes with rests between. */
export function suggestPlan(input: {
  tasks: PlanTask[];
  busy: Interval[];
  today: Day;
  nowMinute: number;
  dayStartMinute: number;
  dayEndMinute: number;
  nextExam: Map<string, Day>;
  /** Stop once this much study time is planned. */
  budgetMinutes: number;
}): PlannedSlot[] {
  const queue = input.tasks
    .filter((task) => task.minutesLeft > 0)
    .map((task) => ({ ...task, points: urgency(task, input.today, input.nextExam) }))
    .sort((a, b) => b.points - a.points || a.minutesLeft - b.minutesLeft || a.title.localeCompare(b.title));

  const start = Math.max(input.dayStartMinute, Math.ceil(input.nowMinute / 5) * 5);
  const slots: PlannedSlot[] = [];
  let budget = input.budgetMinutes;

  for (const gap of freeGaps(start, input.dayEndMinute, input.busy)) {
    let cursor = gap.startMinute;
    while (queue.length > 0 && budget >= SHORTEST_SLOT) {
      const room = Math.min(gap.endMinute - cursor, LONGEST_SLOT, budget);
      if (room < SHORTEST_SLOT) break;
      const task = queue[0];
      const length = Math.min(room, Math.max(task.minutesLeft, SHORTEST_SLOT));
      slots.push({
        taskId: task.id,
        title: task.title,
        subjectId: task.subjectId,
        startMinute: cursor,
        endMinute: cursor + length,
        reason: reasonFor(task, input.today, input.nextExam),
      });
      task.minutesLeft -= length;
      budget -= length;
      cursor += length + REST;
      if (task.minutesLeft <= 0) queue.shift();
    }
  }
  return slots;
}
