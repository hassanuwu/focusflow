import { spanLabel, type Report } from "@/lib/analytics";
import { formatDay, formatDuration } from "@/lib/days";
import { DataTable } from "./DataTable";
import { hourSpan, WEEKDAYS } from "./HourWall";
import { DeadlineNote } from "./LastWords";

/** The same answers with their numbers, for people who would rather read than look. */
export function ReportTables({ report }: { report: Report }) {
  const { study, subjects, deadlines, hours, goal } = report;
  const weekly = report.range === 90;
  const used = hours.hours.filter((hour) => hours.minutes.some((day) => day[hour] > 0));
  return (
    <div className="mx-auto max-w-4xl space-y-20 pt-28 pb-36">
      <Answer id="time" title={study.title}>
        {study.note && <p className="mt-3 text-sm text-muted-foreground">{study.note}</p>}
        <DataTable
          caption={weekly ? "Focus time per week" : "Focus time per day"}
          head={[weekly ? "Week" : "Day", "Focus time", "By subject"]}
          lastIsText
          rows={study.buckets.map((bucket) => [
            weekly ? spanLabel(bucket) : formatDay(bucket.start, { weekday: "short", month: "short", day: "numeric" }),
            formatDuration(bucket.minutes),
            bucket.subjects.map((subject) => `${subject.name} ${formatDuration(subject.minutes)}`).join(", ") || "None",
          ])}
        />
      </Answer>
      {used.length > 0 && (
        <Answer id="hours" title={hours.title}>
          <DataTable
            caption="Focus time by hour and weekday"
            head={["Hour", ...WEEKDAYS.map((name) => name.slice(0, 3))]}
            rows={used.map((hour) => [hourSpan(hour), ...hours.minutes.map((day) => (day[hour] === 0 ? "0" : formatDuration(day[hour])))])}
          />
        </Answer>
      )}
      {subjects.totals.length > 0 && (
        <Answer id="subjects" title={subjects.title}>
          <DataTable
            caption="Focus time by subject"
            head={["Subject", "Focus time"]}
            rows={subjects.totals.map((subject) => [subject.name, formatDuration(subject.minutes)])}
          />
        </Answer>
      )}
      <Answer id="deadlines" title={deadlines.title}>
        <DeadlineNote data={deadlines} />
        <DataTable
          caption={`Tasks due in the last ${report.range} days`}
          head={["Result", "Tasks"]}
          rows={[["On time", deadlines.onTime], ["Finished late", deadlines.late], ["Overdue", deadlines.overdue]]}
        />
      </Answer>
      <Answer id="goal" title={goal.title}>
        <DataTable
          caption={`Average focus time per day against a goal of ${formatDuration(report.goalMinutes)}`}
          head={["Week", "Per day", "Goal reached"]}
          rows={goal.weeks.map((week) => [spanLabel(week), formatDuration(week.average), `${week.reached} of ${week.days}`])}
        />
      </Answer>
    </div>
  );
}

function Answer({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="text-3xl leading-tight font-light tracking-tight wrap-anywhere">{title}</h2>
      {children}
    </section>
  );
}
