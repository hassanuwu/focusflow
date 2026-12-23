// Turns focus sessions and tasks into the data and the sentences on the analytics page.
import { addDays, daysBetween, daysFrom, formatDay, formatDuration, nowIn, startOfWeek, weekdayOf, type Day } from "./days";

export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];

/** The ?range= value from the address. Anything unknown shows 30 days. */
export function parseRange(value: string | string[] | undefined): Range {
  return RANGES.find((range) => String(range) === value) ?? 30;
}

export type Period = { range: Range; from: Day; to: Day; previousFrom: Day };

/** The last days up to and including today, and where the equally long time before starts. */
export function periodOf(today: Day, range: Range): Period {
  const from = addDays(today, 1 - range);
  return { range, from, to: today, previousFrom: addDays(from, -range) };
}

export type Session = { day: Day; startedAt: Date; minutes: number; subjectId: string | null };
export type SubjectInfo = { id: string; name: string };
/** known is false for time without a subject. */
export type SubjectTotal = { name: string; known: boolean; minutes: number };
export type Span = { start: Day; end: Day };

const sum = (sessions: { minutes: number }[]) => sessions.reduce((total, session) => total + session.minutes, 0);

/** Time per subject, most first. */
export function subjectTotals(sessions: Session[], subjects: SubjectInfo[]): SubjectTotal[] {
  const minutes = new Map<string | null, number>();
  for (const session of sessions) minutes.set(session.subjectId, (minutes.get(session.subjectId) ?? 0) + session.minutes);
  return [...minutes]
    .map(([id, total]) => {
      const subject = subjects.find((item) => item.id === id);
      return { name: subject?.name ?? "No subject", known: subject !== undefined, minutes: total };
    })
    .sort((a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name));
}

/** Monday to Sunday weeks. The first and last are cut to the days asked for. */
export function weeksBetween(from: Day, to: Day): Span[] {
  const weeks: Span[] = [];
  for (let monday = startOfWeek(from); monday <= to; monday = addDays(monday, 7)) {
    const sunday = addDays(monday, 6);
    weeks.push({ start: monday < from ? from : monday, end: sunday > to ? to : sunday });
  }
  return weeks;
}

export type StudyBucket = Span & { minutes: number; subjects: SubjectTotal[] };

/** One entry per day, or per week when 90 days would be too many bars. Days without focus stay in as 0. */
export function studyTime(sessions: Session[], subjects: SubjectInfo[], period: Period): StudyBucket[] {
  const spans =
    period.range === 90
      ? weeksBetween(period.from, period.to)
      : daysFrom(period.from, period.range).map((day) => ({ start: day, end: day }));
  return spans.map((span) => {
    const inside = sessions.filter((session) => session.day >= span.start && session.day <= span.end);
    return { ...span, minutes: sum(inside), subjects: subjectTotals(inside, subjects) };
  });
}

export type Deadlines = { onTime: number; late: number; overdue: number; dueToday: number };

/** What happened to the tasks that were due in the period. Open tasks due today can still make it. */
export function deadlines(tasks: { dueOn: Day | null; completedOn: Day | null }[], period: Period): Deadlines {
  const result: Deadlines = { onTime: 0, late: 0, overdue: 0, dueToday: 0 };
  for (const { dueOn, completedOn } of tasks) {
    if (dueOn === null || dueOn < period.from || dueOn > period.to) continue;
    if (completedOn !== null) result[completedOn <= dueOn ? "onTime" : "late"] += 1;
    else result[dueOn === period.to ? "dueToday" : "overdue"] += 1;
  }
  return result;
}

export type HeatMap = { hours: number[]; /** Minutes per weekday (Monday first), then per hour of the day. */ minutes: number[][] };

const FEWEST_HOURS = 12;

/** When focus happens in the user's own time zone. A session over several hours is shared out between them. */
export function heatMap(sessions: Session[], timezone: string): HeatMap {
  const minutes = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  for (const session of sessions) {
    let left = session.minutes;
    let at = session.startedAt.getTime();
    while (left > 0) {
      const local = nowIn(timezone, new Date(at));
      const part = Math.min(left, 60 - (local.minute % 60));
      minutes[(weekdayOf(local.day) + 6) % 7][Math.floor(local.minute / 60)] += part;
      left -= part;
      at += part * 60_000;
    }
  }
  const used = Array.from({ length: 24 }, (_, hour) => hour).filter((hour) => minutes.some((day) => day[hour] > 0));
  let first = used[0] ?? 8;
  let last = used.at(-1) ?? 19;
  while (last - first + 1 < FEWEST_HOURS) {
    if (first > 0) first -= 1;
    if (last < 23 && last - first + 1 < FEWEST_HOURS) last += 1;
  }
  return { hours: Array.from({ length: last - first + 1 }, (_, i) => first + i), minutes };
}

export type GoalWeek = Span & { days: number; average: number; reached: number };

/** Average focus per day for each week, and on how many of its days the goal was reached. */
export function goalWeeks(sessions: Session[], from: Day, to: Day, goalMinutes: number): GoalWeek[] {
  const perDay = new Map<Day, number>();
  for (const session of sessions) perDay.set(session.day, (perDay.get(session.day) ?? 0) + session.minutes);
  return weeksBetween(from, to).map(({ start, end }) => {
    const days = daysBetween(start, end) + 1;
    const minutes = daysFrom(start, days).map((day) => perDay.get(day) ?? 0);
    return {
      start, end, days,
      average: Math.round(minutes.reduce((a, b) => a + b, 0) / days),
      reached: minutes.filter((value) => value >= goalMinutes).length,
    };
  });
}

const daysIn = ({ start, end }: Span) => daysBetween(start, end) + 1;

/** How full the tube of a day or a week is, from 0 to 1. The fullest one keeps a little air on top. */
export function tubeLevels(buckets: StudyBucket[], goalMinutes: number): { fill: number; notch: number; reached: boolean }[] {
  const goals = buckets.map((bucket) => goalMinutes * daysIn(bucket));
  const full = Math.max(...goals, ...buckets.map((bucket) => bucket.minutes)) * 1.06;
  return buckets.map(({ minutes }, i) => ({ fill: minutes / full, notch: goals[i] / full, reached: minutes >= goals[i] }));
}

/** What a day or a week means for the daily goal. */
export function goalText(bucket: StudyBucket, goalMinutes: number): string {
  const days = daysIn(bucket);
  if (days > 1) return `${formatDuration(Math.round(bucket.minutes / days))} a day`;
  const over = bucket.minutes - goalMinutes;
  if (over === 0) return "Exactly your goal";
  return over > 0 ? `${formatDuration(over)} over your goal` : `${formatDuration(-over)} short of your goal`;
}

/** Focus time as light in a window: 0 is dark, 4 is the brightest. Any focus at all gives some light. */
export function lightStep(minutes: number, highest: number): number {
  return minutes === 0 ? 0 : Math.ceil((minutes / highest) * 4);
}

const MOVES: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

/** Where a key leads in rows of marks. Null when the key does nothing here or leads out of the graph. */
export function nextMark(key: string, from: number, rows: number, columns: number): number | null {
  if (key === "Home") return 0;
  if (key === "End") return rows * columns - 1;
  if (!(key in MOVES)) return null;
  const row = Math.floor(from / columns) + MOVES[key][0];
  const column = (from % columns) + MOVES[key][1];
  return row < 0 || row >= rows || column < 0 || column >= columns ? null : row * columns + column;
}

/** "Dec 21", or "Dec 21 to 27" for a week. */
export function spanLabel({ start, end }: Span): string {
  const first = formatDay(start, { month: "short", day: "numeric" });
  if (start === end) return first;
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  return `${first} to ${formatDay(end, sameMonth ? { day: "numeric" } : { month: "short", day: "numeric" })}`;
}

export function focusSentence(minutes: number, previousMinutes: number, range: Range): string {
  if (minutes === 0) return `No focus time in the last ${range} days`;
  const focused = `You focused ${formatDuration(minutes)}`;
  if (previousMinutes === 0) return `${focused} in the last ${range} days`;
  const change = minutes - previousMinutes;
  if (change === 0) return `${focused}, the same as the ${range} days before`;
  return `${focused}, ${formatDuration(Math.abs(change))} ${change > 0 ? "more" : "less"} than the ${range} days before`;
}

/** Says so when the record is shorter than the time it is measured against. */
export function startNote(firstDay: Day | null, period: Period): string | null {
  if (firstDay === null || firstDay <= period.previousFrom) return null;
  const day = formatDay(firstDay, { month: "short", day: "numeric" });
  if (firstDay >= period.from) return `Your first session was on ${day}.`;
  return `Your first session was on ${day}, so the ${period.range} days before are not complete.`;
}

export function subjectSentence(totals: SubjectTotal[]): string {
  const [first, second] = totals.filter((total) => total.known);
  if (totals.length === 0) return "No focus time to split by subject";
  if (!first) return "None of your focus time has a subject";
  if (totals.length === 1) return `All your focus time went to ${first.name}`;
  if (second?.minutes === first.minutes) {
    return `${first.name} and ${second.name} lead your subjects with ${formatDuration(first.minutes)} each`;
  }
  return `${first.name} leads your subjects with ${formatDuration(first.minutes)}`;
}

export function deadlineSentence({ onTime, late, overdue }: Deadlines, range: Range): string {
  const total = onTime + late + overdue;
  if (total === 0) return `No deadlines passed in the last ${range} days`;
  if (total === 1) return onTime === 1 ? "The one due task was finished on time" : "The one due task missed its day";
  if (onTime === total) return `All ${total} due tasks were finished on time`;
  return `${onTime} of ${total} due tasks were finished on time`;
}

/** The two hours in a row with the most focus. */
export function hoursSentence({ minutes }: HeatMap): string {
  const perHour = Array.from({ length: 24 }, (_, hour) => minutes.reduce((total, day) => total + day[hour], 0));
  let best = 0;
  for (let hour = 1; hour < 23; hour++) {
    if (perHour[hour] + perHour[hour + 1] > perHour[best] + perHour[best + 1]) best = hour;
  }
  if (perHour[best] + perHour[best + 1] === 0) return "No focus time to place in the day";
  return `You focus most between ${best}:00 and ${best + 2}:00`;
}

export function goalSentence(weeks: GoalWeek[], goalMinutes: number): string {
  const reached = weeks.reduce((total, week) => total + week.reached, 0);
  const days = weeks.reduce((total, week) => total + week.days, 0);
  return `You reached your ${formatDuration(goalMinutes)} goal on ${reached} of ${days} ${days === 1 ? "day" : "days"}`;
}

/** Everything the page shows, as plain data for the browser. */
export function buildReport(input: {
  /** From period.previousFrom on. */
  sessions: Session[];
  tasks: { dueOn: Day | null; completedOn: Day | null }[];
  subjects: SubjectInfo[];
  period: Period;
  timezone: string;
  goalMinutes: number;
  firstDay: Day | null;
}) {
  const { period, subjects, goalMinutes, firstDay } = input;
  const current = input.sessions.filter((session) => session.day >= period.from && session.day <= period.to);
  const previous = input.sessions.filter((session) => session.day >= period.previousFrom && session.day < period.from);
  const totals = subjectTotals(current, subjects);
  const due = deadlines(input.tasks, period);
  const heat = heatMap(current, input.timezone);
  // Days before the first session are not missed goals.
  const goalFrom = firstDay !== null && firstDay > period.from ? firstDay : period.from;
  const weeks = goalWeeks(current, goalFrom, period.to, goalMinutes);
  return {
    range: period.range,
    goalMinutes,
    study: { title: focusSentence(sum(current), sum(previous), period.range), note: startNote(firstDay, period), buckets: studyTime(current, subjects, period) },
    subjects: { title: subjectSentence(totals), totals },
    deadlines: { title: deadlineSentence(due, period.range), ...due },
    hours: { title: hoursSentence(heat), ...heat },
    goal: { title: goalSentence(weeks, goalMinutes), weeks },
  };
}

export type Report = ReturnType<typeof buildReport>;
