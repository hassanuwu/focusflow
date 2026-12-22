import type { SubjectTotal } from "@/lib/analytics";
import { formatDuration } from "@/lib/days";
import { subjectColor } from "@/lib/subject-colors";

/** The value first, then what it belongs to, then its parts. */
export function ChartTooltip({ value, label, subjects = [] }: { value: string; label: string; subjects?: SubjectTotal[] }) {
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-sm">
      <p className="text-sm font-medium tabular-nums">{value}</p>
      <p className="text-muted-foreground">{label}</p>
      {subjects.length > 0 && (
        <ul className="mt-2 space-y-1 border-t pt-2">
          {subjects.map((subject) => (
            <li key={subject.name} className="flex items-center gap-2">
              <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: subjectColor(subject.color) }} aria-hidden />
              <span className="max-w-40 truncate text-muted-foreground">{subject.name}</span>
              <span className="ml-auto pl-3 tabular-nums">{formatDuration(subject.minutes)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
