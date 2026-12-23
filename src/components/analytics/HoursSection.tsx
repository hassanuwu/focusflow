"use client";
import { useState } from "react";
import type { Report } from "@/lib/analytics";
import { formatDuration, formatTime } from "@/lib/days";
import { cn } from "@/lib/utils";
import { DataTable } from "./DataTable";

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MOVES: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

const hourSpan = (hour: number) => `${formatTime(hour * 60)} to ${formatTime((hour + 1) * 60)}`;
/** Mint gets stronger with time. Even a short time stays visible next to an empty hour. */
const shade = (share: number) =>
  share === 0 ? "var(--muted)" : `color-mix(in oklab, var(--foreground) ${Math.round(20 + share * 80)}%, var(--muted))`;

export function HoursSection({ data, asTable }: { data: Report["hours"]; asTable: boolean }) {
  const used = data.hours.filter((hour) => data.minutes.some((day) => day[hour] > 0));
  return (
    <section aria-labelledby="hours-title" className="min-w-0">
      <h2 id="hours-title" className="text-lg font-medium tracking-tight">{data.title}</h2>
      {used.length === 0 ? null : (
        <>
          <p className="mt-1 mb-5 text-sm text-muted-foreground">Focus time by weekday and hour.</p>
          {asTable ? (
            <DataTable
              caption="Focus time by hour and weekday"
              head={["Hour", ...WEEKDAYS.map((name) => name.slice(0, 3))]}
              rows={used.map((hour) => [hourSpan(hour), ...data.minutes.map((day) => (day[hour] === 0 ? "0" : formatDuration(day[hour])))])}
            />
          ) : (
            <HeatGrid hours={data.hours} minutes={data.minutes} />
          )}
        </>
      )}
    </section>
  );
}

function HeatGrid({ hours, minutes }: { hours: number[]; minutes: number[][] }) {
  const [picked, setPicked] = useState<{ day: number; column: number } | null>(null);
  const highest = Math.max(...minutes.flat());

  function move(event: React.KeyboardEvent) {
    const step = MOVES[event.key];
    if (!step) return;
    event.preventDefault();
    setPicked((now) =>
      now === null
        ? { day: 0, column: 0 }
        : {
            day: Math.min(6, Math.max(0, now.day + step[0])),
            column: Math.min(hours.length - 1, Math.max(0, now.column + step[1])),
          },
    );
  }

  return (
    <>
      <div
        role="application"
        aria-label="Focus time by weekday and hour, use the arrow keys to read each hour"
        aria-describedby="hours-readout"
        tabIndex={0}
        onKeyDown={move}
        onBlur={() => setPicked(null)}
        // After a tap the finger leaves at once, but the answer should stay.
        onPointerLeave={(event) => event.pointerType === "mouse" && setPicked(null)}
        className="grid gap-0.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        style={{ gridTemplateColumns: `2.5rem repeat(${hours.length}, minmax(0, 1fr))` }}
      >
        {WEEKDAYS.map((name, day) => [
          <span key={name} className="self-center text-xs text-muted-foreground">{name.slice(0, 3)}</span>,
          ...hours.map((hour, column) => (
            <span
              key={hour}
              data-minutes={minutes[day][hour]}
              onPointerEnter={() => setPicked({ day, column })}
              className={cn(
                "h-7 rounded-[3px]",
                picked?.day === day && picked.column === column && "outline-2 outline-offset-1 outline-foreground",
              )}
              style={{ background: shade(minutes[day][hour] / highest) }}
            />
          )),
        ])}
        <span />
        {hours.map((hour, column) => (
          <span key={hour} className="mt-1 text-center text-xs whitespace-nowrap text-muted-foreground tabular-nums">
            {column % 3 === 0 ? hour : ""}
          </span>
        ))}
      </div>
      <div className="mt-3 flex min-h-5 flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-muted-foreground">
        <p id="hours-readout" aria-live="polite">
          {picked ? (
            <>
              <span className="text-sm font-medium text-foreground tabular-nums">{formatDuration(minutes[picked.day][hours[picked.column]])}</span>{" "}
              {WEEKDAYS[picked.day]}, {hourSpan(hours[picked.column])}
            </>
          ) : (
            "Pick an hour to see its time."
          )}
        </p>
        <p className="flex items-center gap-1">
          <span className="mr-1">0m</span>
          {[0, 0.25, 0.5, 0.75, 1].map((share) => (
            <span key={share} className="size-3 rounded-[3px]" style={{ background: shade(share) }} aria-hidden />
          ))}
          <span className="ml-1 tabular-nums">{formatDuration(highest)}</span>
        </p>
      </div>
    </>
  );
}
