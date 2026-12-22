// The focus score: 0 to 100 for one day. 60 points for focus time against the daily goal,
// 40 points for finishing what was due. A day with nothing due is scored on focus time alone.

export type FocusScore = {
  total: number;
  focusPoints: number;
  focusMax: number;
  taskPoints: number;
  taskMax: number;
};

export function focusScore(input: {
  focusMinutes: number;
  goalMinutes: number;
  tasksDone: number;
  /** Tasks finished on the day plus tasks that were due and are still open. */
  tasksExpected: number;
}): FocusScore {
  if (input.goalMinutes <= 0) throw new Error("The daily goal must be above zero");
  const taskMax = input.tasksExpected > 0 ? 40 : 0;
  const focusMax = 100 - taskMax;
  const focusPoints = Math.round(focusMax * Math.min(1, input.focusMinutes / input.goalMinutes));
  const taskPoints = taskMax === 0 ? 0 : Math.round(taskMax * Math.min(1, input.tasksDone / input.tasksExpected));
  return { total: focusPoints + taskPoints, focusPoints, focusMax, taskPoints, taskMax };
}
