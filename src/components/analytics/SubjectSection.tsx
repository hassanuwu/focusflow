"use client";
import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Report, SubjectTotal } from "@/lib/analytics";
import { formatDuration } from "@/lib/days";
import { subjectColor } from "@/lib/subject-colors";
import { BAR_CURSOR, GROW, labelTime, VALUE_LABEL } from "./chart-style";
import { ChartTooltip } from "./ChartTooltip";
import { DataTable } from "./DataTable";

const ROW = 40;
const NAME_WIDTH = 148;

export function SubjectSection({ data, asTable }: { data: Report["subjects"]; asTable: boolean }) {
  return (
    <section aria-labelledby="subject-title" className="min-w-0">
      <h2 id="subject-title" className="mb-5 text-lg font-medium tracking-tight wrap-anywhere">{data.title}</h2>
      {data.totals.length === 0 ? null : asTable ? (
        <DataTable
          caption="Focus time by subject"
          head={["Subject", "Focus time"]}
          rows={data.totals.map((subject) => [subject.name, formatDuration(subject.minutes)])}
        />
      ) : (
        <SubjectChart totals={data.totals} />
      )}
    </section>
  );
}

function SubjectChart({ totals }: { totals: SubjectTotal[] }) {
  const rows = totals.map((subject) => ({ ...subject, fill: subjectColor(subject.color) }));
  return (
    <div style={{ height: rows.length * ROW }}>
      <ResponsiveContainer>
        <BarChart layout="vertical" data={rows} margin={{ top: 0, right: 60, bottom: 0, left: 0 }} title="Focus time by subject, use the arrow keys to read each bar">
          <XAxis type="number" hide domain={[0, "dataMax"]} />
          <YAxis
            type="category" dataKey="name" width={NAME_WIDTH} axisLine={false} tickLine={false} interval={0}
            tick={({ y, index }) => <SubjectName subject={rows[index]} y={Number(y)} />}
          />
          <Tooltip
            cursor={BAR_CURSOR}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const subject = payload[0].payload as SubjectTotal;
              return <ChartTooltip value={formatDuration(subject.minutes)} label={subject.name} />;
            }}
          />
          <Bar dataKey="minutes" barSize={14} radius={[0, 4, 4, 0]} {...GROW}>
            <LabelList dataKey="minutes" position="right" offset={8} formatter={(value) => labelTime(Number(value))} {...VALUE_LABEL} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function SubjectName({ subject, y }: { subject: SubjectTotal; y: number }) {
  const name = subject.name.length > 18 ? `${subject.name.slice(0, 17)}…` : subject.name;
  return (
    <g>
      <circle cx={4} cy={y} r={4} fill={subjectColor(subject.color)} />
      <text x={16} y={y} dy="0.35em" fontSize={14} fill="var(--foreground)">{name}</text>
    </g>
  );
}
