"use client";
import { CartesianGrid, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { spanLabel, timeTicks, type GoalWeek, type Report } from "@/lib/analytics";
import { formatDay, formatDuration } from "@/lib/days";
import { AXIS, axisTime, GRID, goalLine, GROW, VALUE_LABEL } from "./chart-style";
import { ChartTooltip } from "./ChartTooltip";
import { DataTable } from "./DataTable";

export function GoalSection({ data, goalMinutes, asTable }: { data: Report["goal"]; goalMinutes: number; asTable: boolean }) {
  return (
    <section aria-labelledby="goal-title" className="min-w-0">
      <h2 id="goal-title" className="text-lg font-medium tracking-tight">{data.title}</h2>
      <p className="mt-1 mb-5 text-sm text-muted-foreground">Average focus time per day, week by week.</p>
      {asTable ? (
        <DataTable
          caption={`Average focus time per day against a goal of ${formatDuration(goalMinutes)}`}
          head={["Week", "Per day", "Goal reached"]}
          rows={data.weeks.map((week) => [spanLabel(week), formatDuration(week.average), `${week.reached} of ${week.days}`])}
        />
      ) : (
        <GoalChart weeks={data.weeks} goalMinutes={goalMinutes} />
      )}
    </section>
  );
}

function GoalChart({ weeks, goalMinutes }: { weeks: GoalWeek[]; goalMinutes: number }) {
  const ticks = timeTicks(Math.max(goalMinutes, ...weeks.map((week) => week.average)));
  return (
    <div className="h-60">
      <ResponsiveContainer>
        <LineChart data={weeks} margin={{ top: 20, right: 40, bottom: 0, left: 0 }} title="Average focus time per day, use the arrow keys to read each week">
          <CartesianGrid {...GRID} />
          <XAxis
            dataKey="start" {...AXIS} interval="equidistantPreserveStart" minTickGap={12} tickMargin={8} padding={{ left: 12, right: 12 }}
            tickFormatter={(day) => formatDay(day, { month: "short", day: "numeric" })}
          />
          <YAxis {...AXIS} width={52} ticks={ticks} domain={[0, ticks[ticks.length - 1]]} tickFormatter={axisTime} />
          <ReferenceLine {...goalLine(goalMinutes)} />
          <Tooltip
            cursor={{ stroke: "var(--input)" }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const week = payload[0].payload as GoalWeek;
              return (
                <ChartTooltip
                  value={`${formatDuration(week.average)} a day`}
                  label={`${spanLabel(week)}, goal reached on ${week.reached} of ${week.days}`}
                />
              );
            }}
          />
          <Line
            dataKey="average" stroke="var(--foreground)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
            dot={{ r: 4, fill: "var(--foreground)", stroke: "var(--background)", strokeWidth: 2 }}
            activeDot={{ r: 5, fill: "var(--foreground)", stroke: "var(--background)", strokeWidth: 2 }}
            {...GROW}
          >
            <LabelList
              content={({ x, y, index }) =>
                index === weeks.length - 1 ? (
                  <text x={Number(x)} y={Number(y) - 12} textAnchor="middle" {...VALUE_LABEL}>{formatDuration(weeks[index].average)}</text>
                ) : null
              }
            />
          </Line>
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
