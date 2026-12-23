import "server-only";
import { startOfWeek, weekdayOf } from "@/lib/days";
import { focusScore } from "@/lib/focus-score";
import { nowIn } from "@/lib/days";
import { suggestPlan } from "@/lib/study-plan";
import { db } from "./db";
import { getToday } from "./user";

const subjectFields = { select: { name: true } } as const;

/** Everything the dashboard shows. budget: minutes of study to plan, or null for what is left of the daily goal. */
export async function loadToday(budget: number | null) {
  const { user, day, minute } = await getToday();
  const mine = { userId: user.id };

  const [openTasks, doneTasks, classes, blocks, exams, sessions, week, subjects] = await Promise.all([
    db.task.findMany({
      where: { ...mine, completedOn: null },
      include: { subject: subjectFields, sessions: { select: { minutes: true } }, studyBlocks: { where: { day: { gte: day } } } },
      orderBy: [{ dueOn: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
    }),
    db.task.findMany({ where: { ...mine, completedOn: day }, include: { subject: subjectFields }, orderBy: { completedAt: "asc" } }),
    db.classSlot.findMany({ where: { ...mine, weekday: weekdayOf(day) }, include: { subject: subjectFields } }),
    db.studyBlock.findMany({ where: { ...mine, day }, include: { subject: subjectFields } }),
    db.exam.findMany({ where: { ...mine, day: { gte: day } }, include: { subject: subjectFields }, orderBy: [{ day: "asc" }, { startMinute: "asc" }] }),
    db.focusSession.findMany({ where: { ...mine, day }, orderBy: { startedAt: "asc" } }),
    db.focusSession.aggregate({ where: { ...mine, day: { gte: startOfWeek(day), lte: day } }, _sum: { minutes: true } }),
    db.subject.findMany({ where: mine, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  const items = [
    ...classes.map((slot) => ({ id: slot.id, kind: "class" as const, title: slot.subject.name, startMinute: slot.startMinute, endMinute: slot.endMinute })),
    ...blocks.map((block) => ({ id: block.id, kind: "study" as const, title: block.title, startMinute: block.startMinute, endMinute: block.endMinute })),
    ...exams.flatMap((exam) =>
      exam.day === day && exam.startMinute !== null
        ? [{ id: exam.id, kind: "exam" as const, title: exam.title, startMinute: exam.startMinute, endMinute: Math.min(exam.startMinute + 90, 1440) }]
        : [],
    ),
  ].sort((a, b) => a.startMinute - b.startMinute);

  const focus = sessions.map((session) => {
    const start = nowIn(user.timezone, session.startedAt).minute;
    return { startMinute: start, endMinute: Math.min(start + session.minutes, 1440) };
  });
  const focusMinutes = sessions.reduce((sum, session) => sum + session.minutes, 0);

  const nextExam = new Map<string, string>();
  for (const exam of exams) if (exam.subjectId && !nextExam.has(exam.subjectId)) nextExam.set(exam.subjectId, exam.day);

  const plannedAhead = blocks.reduce((sum, block) => sum + Math.max(0, block.endMinute - Math.max(block.startMinute, minute)), 0);
  const goalLeft = Math.max(60, Math.round((user.dailyGoalMinutes - focusMinutes - plannedAhead) / 30) * 30);
  const budgetMinutes = budget ?? goalLeft;

  const plan = suggestPlan({
    tasks: openTasks.map((task) => {
      const spent = task.sessions.reduce((sum, session) => sum + session.minutes, 0);
      const planned = task.studyBlocks.reduce((sum, block) => sum + block.endMinute - block.startMinute, 0);
      // Work that took longer than planned still needs time, unless it is already planned.
      const left = Math.max(task.estimateMinutes - spent, 15) - planned;
      return { id: task.id, title: task.title, subjectId: task.subjectId, priority: task.priority, dueOn: task.dueOn, minutesLeft: Math.max(0, left) };
    }),
    busy: items,
    today: day,
    nowMinute: minute,
    dayStartMinute: user.dayStartMinute,
    dayEndMinute: user.dayEndMinute,
    nextExam,
    budgetMinutes,
  });

  const toRow = (task: (typeof doneTasks)[number]) => ({
    id: task.id, title: task.title, details: task.details, subjectId: task.subjectId, priority: task.priority, dueOn: task.dueOn,
    estimateMinutes: task.estimateMinutes, completedOn: task.completedOn, subject: task.subject,
  });
  const dueNow = openTasks.filter((task) => task.dueOn !== null && task.dueOn <= day);
  const tasksExpected = doneTasks.length + dueNow.length;

  return {
    name: user.name, day, minute, items, focus, focusMinutes, plan, budgetMinutes,
    goalMinutes: user.dailyGoalMinutes, dayStartMinute: user.dayStartMinute, dayEndMinute: user.dayEndMinute,
    weekMinutes: week._sum.minutes ?? 0,
    todayTasks: [...dueNow, ...doneTasks].map(toRow),
    upcoming: openTasks.filter((task) => task.dueOn !== null && task.dueOn > day).slice(0, 5).map(toRow),
    subjects,
    lengths: {
      focusMinutes: user.focusMinutes, breakMinutes: user.breakMinutes,
      longBreakMinutes: user.longBreakMinutes, longBreakEvery: user.longBreakEvery,
    },
    openCount: openTasks.length,
    tasksDone: doneTasks.length,
    tasksExpected,
    score: focusScore({ focusMinutes, goalMinutes: user.dailyGoalMinutes, tasksDone: doneTasks.length, tasksExpected }),
    exams: exams.slice(0, 3).map(({ id, title, day: examDay, startMinute, room, subject }) => ({ id, title, day: examDay, startMinute, room, subject })),
  };
}
