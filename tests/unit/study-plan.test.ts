import { describe, expect, it } from "vitest";
import { freeGaps, suggestPlan, urgency, type Interval, type PlanTask } from "@/lib/study-plan";

const today = "2026-12-23";
const noExams = new Map<string, string>();

function task(id: string, changes: Partial<PlanTask> = {}): PlanTask {
  return { id, title: id, subjectId: null, priority: "MEDIUM", dueOn: null, minutesLeft: 30, ...changes };
}

function plan(tasks: PlanTask[], changes: Partial<Parameters<typeof suggestPlan>[0]> = {}) {
  return suggestPlan({
    tasks, busy: [], today, nowMinute: 0, dayStartMinute: 480, dayEndMinute: 1320, nextExam: noExams, budgetMinutes: 600, ...changes,
  });
}

const total = (slots: Interval[]) => slots.reduce((sum, slot) => sum + slot.endMinute - slot.startMinute, 0);

describe("free gaps", () => {
  it("is the whole day when nothing is planned", () => {
    expect(freeGaps(480, 600, [])).toEqual([{ startMinute: 480, endMinute: 600 }]);
  });

  it("handles unsorted, overlapping and nested busy times", () => {
    const busy = [
      { startMinute: 700, endMinute: 760 }, { startMinute: 500, endMinute: 640 },
      { startMinute: 520, endMinute: 560 }, { startMinute: 620, endMinute: 660 },
    ];
    expect(freeGaps(480, 800, busy)).toEqual([
      { startMinute: 480, endMinute: 500 }, { startMinute: 660, endMinute: 700 }, { startMinute: 760, endMinute: 800 },
    ]);
  });

  it("ignores busy times outside the window and gaps too short to use", () => {
    expect(freeGaps(480, 600, [{ startMinute: 300, endMinute: 400 }, { startMinute: 700, endMinute: 800 }])).toEqual([
      { startMinute: 480, endMinute: 600 },
    ]);
    expect(freeGaps(480, 600, [{ startMinute: 494, endMinute: 586 }])).toEqual([]);
    expect(freeGaps(480, 600, [{ startMinute: 400, endMinute: 700 }])).toEqual([]);
  });

  it("is empty when the day is over", () => {
    expect(freeGaps(1330, 1320, [])).toEqual([]);
    expect(freeGaps(1330, 1320, [{ startMinute: 1340, endMinute: 1400 }])).toEqual([]);
  });
});

describe("urgency", () => {
  it("puts overdue first, then nearer deadlines, then none", () => {
    const points = ["2026-12-20", "2026-12-23", "2026-12-24", "2026-12-28", null].map((dueOn) => urgency(task("a", { dueOn }), today, noExams));
    expect(points).toEqual([...points].sort((a, b) => b - a));
    expect(new Set(points).size).toBe(points.length);
  });

  it("raises work for a subject with an exam soon", () => {
    const biology = task("a", { subjectId: "bio" });
    expect(urgency(biology, today, new Map([["bio", "2026-12-25"]]))).toBeGreaterThan(urgency(biology, today, noExams));
    expect(urgency(biology, today, new Map([["bio", "2027-02-25"]]))).toBe(urgency(biology, today, noExams));
  });
});

describe("the plan", () => {
  it("does overdue work first and says why", () => {
    const slots = plan([
      task("later", { dueOn: "2026-12-27" }), task("none"), task("late", { dueOn: "2026-12-22" }),
      task("tomorrow", { dueOn: "2026-12-24" }), task("now", { dueOn: today }),
    ]);
    expect(slots.map((slot) => [slot.taskId, slot.reason])).toEqual([
      ["late", "Overdue"], ["now", "Due today"], ["tomorrow", "Due tomorrow"], ["later", "Due in 4 days"], ["none", "Good time to start"],
    ]);
  });

  it("names the exam as the reason", () => {
    const reason = (exam: string) => plan([task("a", { subjectId: "bio" })], { nextExam: new Map([["bio", exam]]) })[0].reason;
    expect(reason(today)).toBe("Exam today");
    expect(reason("2026-12-24")).toBe("Exam in 1 day");
    expect(reason("2026-12-26")).toBe("Exam in 3 days");
    expect(reason("2027-02-26")).toBe("Good time to start");
  });

  it("splits long work into 50 minute slots with a rest between", () => {
    const slots = plan([task("essay", { minutesLeft: 120 })]);
    expect(slots.map((slot) => [slot.startMinute, slot.endMinute])).toEqual([[480, 530], [540, 590], [600, 620]]);
  });

  it("starts from now, on a round five minutes, never in the past", () => {
    expect(plan([task("a")], { nowMinute: 601 })[0].startMinute).toBe(605);
    expect(plan([task("a")], { nowMinute: 605 })[0].startMinute).toBe(605);
    expect(plan([task("a")], { nowMinute: 100 })[0].startMinute).toBe(480);
  });

  it("is empty with no time, no work or no budget", () => {
    expect(plan([task("a")], { nowMinute: 1310 })).toEqual([]);
    expect(plan([task("a")], { nowMinute: 1439 })).toEqual([]);
    expect(plan([])).toEqual([]);
    expect(plan([task("a", { minutesLeft: 0 }), task("b", { minutesLeft: -20 })])).toEqual([]);
    expect(plan([task("a")], { budgetMinutes: 0 })).toEqual([]);
    expect(plan([task("a")], { budgetMinutes: 14 })).toEqual([]);
  });

  it("does not change the tasks it was given", () => {
    const tasks = [task("a", { minutesLeft: 90 })];
    plan(tasks);
    expect(tasks[0].minutesLeft).toBe(90);
  });

  it("keeps every promise on many random days", () => {
    let seed = 7;
    const random = (max: number) => (seed = (seed * 16807) % 2147483647) % max;
    for (let round = 0; round < 500; round++) {
      const busy = Array.from({ length: random(6) }, () => {
        const startMinute = 400 + random(900);
        return { startMinute, endMinute: startMinute + 5 + random(150) };
      });
      const tasks = Array.from({ length: random(8) }, (_, i) =>
        task(`t${i}`, { minutesLeft: random(200), dueOn: random(3) ? `2026-12-${20 + random(11)}` : null }));
      const nowMinute = random(1440);
      const budgetMinutes = random(400);
      const slots = plan(tasks, { busy, nowMinute, budgetMinutes });

      expect(total(slots)).toBeLessThanOrEqual(budgetMinutes);
      slots.forEach((slot, i) => {
        expect(slot.startMinute).toBeGreaterThanOrEqual(Math.max(480, nowMinute));
        expect(slot.endMinute).toBeLessThanOrEqual(1320);
        expect(slot.endMinute - slot.startMinute).toBeGreaterThanOrEqual(15);
        expect(slot.endMinute - slot.startMinute).toBeLessThanOrEqual(50);
        for (const item of busy) expect(slot.endMinute <= item.startMinute || slot.startMinute >= item.endMinute).toBe(true);
        const before = slots[i - 1];
        if (!before) return;
        const busyBetween = busy.some((item) => item.startMinute >= before.endMinute && item.endMinute <= slot.startMinute);
        expect(slot.startMinute - before.endMinute).toBeGreaterThanOrEqual(busyBetween ? 5 : 10);
      });
      for (const item of tasks) {
        const planned = total(slots.filter((slot) => slot.taskId === item.id));
        expect(planned).toBeLessThan(Math.max(item.minutesLeft, 0) + 15);
      }
    }
  });
});
