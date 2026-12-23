"use client";
import { Bar, BarChart, CartesianGrid, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { spanLabel, timeTicks, type Report, type StudyBucket } from "@/lib/analytics";
import { formatDay, formatDuration, weekdayOf } from "@/lib/days";
import { AXIS, axisTime, BAR_CURSOR, GRID, goalLine, GROW, VALUE_LABEL } from "./chart-style";
import { ChartTooltip } from "./ChartTooltip";
import { DataTable } from "./DataTable";

const fullLabel = (bucket: StudyBucket) =>
  bucket.start === bucket.end ? formatDay(bucket.start, { weekday: "short", month: "short", day: "numeric" }) : spanLabel(bucket);

export function StudySection({
  report, asTable, withGoal, children,
}: {
  report: Report;
  asTable: boolean;
  /** Say how often the goal was reached, when no other section does. */
  withGoal: boolean;
  children: React.ReactNode;
}) {
  const { title, note, buckets } = report.study;
  const weekly = report.range === 90;
  return (
    <section aria-labelledby="study-title">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-x-8 gap-y-2">
        <div className="max-w-2xl">
          <h2 id="study-title" className="text-xl font-medium tracking-tight">{title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {weekly ? "Focus time per week." : "Focus time per day."} {withGoal && `${report.goal.title}.`} {note}
          </p>
        </div>
        {children}
      </div>
      {asTable ? (
        <DataTable
          caption={weekly ? "Focus time per week" : "Focus time per day"}
          head={[weekly ? "Week" : "Day", "Focus time", "By subject"]}
          lastIsText
          rows={buckets.map((bucket) => [
            fullLabel(bucket),
            formatDuration(bucket.minutes),
            bucket.subjects.map((subject) => `${subject.name} ${formatDuration(subject.minutes)}`).join(", ") || "None",
          ])}
        />
      ) : (
        <StudyChart buckets={buckets} range={report.range} goalMinutes={report.goalMinutes} />
      )}
    </section>
  );
}

function StudyChart({ buckets, range, goalMinutes }: { buckets: StudyBucket[]; range: Report["range"]; goalMinutes: number }) {
  const weekly = range === 90;
  const highest = Math.max(...buckets.map((bucket) => bucket.minutes));
  const best = buckets.findIndex((bucket) => bucket.minutes === highest);
  const ticks = timeTicks(weekly ? highest : Math.max(highest, goalMinutes));
  // 30 dates do not fit side by side: name the Mondays.
  const named = buckets.map((bucket) => bucket.start).filter((day) => range !== 30 || weekdayOf(day) === 1);
  return (
    <div className="h-72 md:h-80">
      <ResponsiveContainer>
        <BarChart data={buckets} margin={{ top: 24, right: weekly ? 0 : 36, bottom: 0, left: 0 }} title="Focus time, use the arrow keys to read each bar">
          <CartesianGrid {...GRID} />
          <XAxis
            dataKey="start" {...AXIS} ticks={named} interval="equidistantPreserveStart" minTickGap={12} tickMargin={8}
            tickFormatter={(day) => formatDay(day, range === 7 ? { weekday: "short" } : { month: "short", day: "numeric" })}
          />
          <YAxis {...AXIS} width={44} ticks={ticks} domain={[0, ticks[ticks.length - 1]]} tickFormatter={axisTime} />
          <Tooltip
            cursor={BAR_CURSOR}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const bucket = payload[0].payload as StudyBucket;
              return <ChartTooltip value={formatDuration(bucket.minutes)} label={fullLabel(bucket)} subjects={bucket.subjects} />;
            }}
          />
          <Bar dataKey="minutes" fill="var(--foreground)" maxBarSize={range === 30 ? 18 : 24} radius={[4, 4, 0, 0]} {...GROW}>
            <LabelList
              content={({ x, y, width, index }) =>
                index === best && highest > 0 ? (
                  <text x={Number(x) + Number(width) / 2} y={Number(y) - 8} textAnchor="middle" {...VALUE_LABEL}>{formatDuration(highest)}</text>
                ) : null
              }
            />
          </Bar>
          {!weekly && <ReferenceLine {...goalLine(goalMinutes)} />}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
