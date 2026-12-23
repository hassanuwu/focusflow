import Link from "next/link";
import type { Report } from "@/lib/analytics";
import { DataTable } from "./DataTable";

/** One bar split in three. The list under it names the parts and has the numbers. */
export function DeadlineSection({ data, range, asTable }: { data: Report["deadlines"]; range: Report["range"]; asTable: boolean }) {
  const parts = [
    { name: "On time", count: data.onTime, color: "var(--foreground)" },
    { name: "Finished late", count: data.late, color: "color-mix(in oklab, var(--foreground) 55%, var(--background))" },
    { name: "Overdue", count: data.overdue, color: "var(--destructive)" },
  ];
  const hasTasks = parts.some((part) => part.count > 0);
  return (
    <section aria-labelledby="deadline-title" className="min-w-0">
      <h2 id="deadline-title" className="mb-5 text-lg font-medium tracking-tight">{data.title}</h2>
      {!hasTasks ? null : asTable ? (
        <DataTable caption={`Tasks due in the last ${range} days`} head={["Result", "Tasks"]} rows={parts.map((part) => [part.name, part.count])} />
      ) : (
        <>
          <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
            {parts.filter((part) => part.count > 0).map((part) => (
              <div key={part.name} style={{ flexGrow: part.count, flexBasis: 0, background: part.color }} />
            ))}
          </div>
          <ul className="mt-4 divide-y text-sm">
            {parts.map((part) => (
              <li key={part.name} className="flex items-center gap-2 py-2.5">
                <span className="size-2.5 rounded-[3px]" style={{ background: part.color }} aria-hidden />
                {part.name}
                <span className="ml-auto tabular-nums">{part.count}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {data.dueToday > 0 && (
        <p className="mt-3 text-sm text-muted-foreground">
          {data.dueToday === 1 ? "1 task due today is" : `${data.dueToday} tasks due today are`} still open and not counted.{" "}
          <Link href="/tasks" className="inline-block py-1 text-foreground underline underline-offset-4">See tasks</Link>
        </p>
      )}
    </section>
  );
}
