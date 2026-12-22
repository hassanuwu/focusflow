"use server";
import { lengthFields, sessionFields, sessionProblem, type Lengths, type Session } from "@/components/focus/session";
import { nowIn } from "@/lib/days";
import { change, UserError } from "./action";
import { db } from "./db";

/** Saves a finished focus phase. Sending the same one twice keeps one row. */
export async function saveFocusSession(input: Session) {
  return change(sessionFields, input, async (user, { startedAt, minutes, completed, taskId, subjectId }) => {
    const problem = sessionProblem({ startedAt, minutes }, Date.now());
    if (problem) throw new UserError(problem);

    // The time was really spent, so it is saved even when its task or subject was deleted meanwhile.
    const task = taskId ? await db.task.findFirst({ where: { id: taskId, userId: user.id }, select: { id: true, subjectId: true } }) : null;
    const subject = subjectId ? await db.subject.findFirst({ where: { id: subjectId, userId: user.id }, select: { id: true } }) : null;
    const start = new Date(startedAt);
    await db.focusSession.createMany({
      data: {
        userId: user.id, day: nowIn(user.timezone, start).day, startedAt: start, minutes, completed,
        taskId: task?.id ?? null, subjectId: task ? task.subjectId : (subject?.id ?? null),
      },
      skipDuplicates: true,
    });
  });
}

export async function saveLengths(input: Lengths) {
  return change(lengthFields, input, async (user, data) => {
    await db.user.update({ where: { id: user.id }, data });
  });
}
