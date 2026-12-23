import { formatDay, formatDuration, type Day } from "@/lib/days";

/** Focus time from Monday to Sunday as seven thin bars. */
export function FocusWeek({ week, today }: { week: { day: Day; minutes: number }[]; today: Day }) {
  const total = week.reduce((sum, { minutes }) => sum + minutes, 0);
  const longest = Math.max(...week.map(({ minutes }) => minutes), 1);
  return (
    <>
      <p className="text-2xl font-medium tracking-tight tabular-nums">{formatDuration(total)}</p>
      <ol className="mt-4 grid grid-cols-7 gap-2">
        {week.map(({ day, minutes }) => (
          <li key={day} className="grid gap-2 text-center text-xs text-muted-foreground">
            <span className="flex h-14 items-end border-b" aria-hidden>
              <span className="w-full rounded-t-sm bg-foreground" style={{ height: `${(minutes / longest) * 100}%` }} />
            </span>
            <span aria-hidden className={day === today ? "font-medium text-foreground" : undefined}>{formatDay(day, { weekday: "narrow" })}</span>
            <span className="sr-only">{formatDay(day, { weekday: "long" })}, {formatDuration(minutes)}</span>
          </li>
        ))}
      </ol>
    </>
  );
}
