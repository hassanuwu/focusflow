"use client";
import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { SubjectDot } from "@/components/common/SubjectDot";
import type { SubjectOption } from "@/components/common/SubjectSelect";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NO_SUBJECT, PRIORITIES, tasksHref, type Priority, type TaskFilters } from "@/lib/task-view";
import { cn } from "@/lib/utils";

const ALL = "all";
const TYPING_PAUSE = 200;

/** Open or done, search, subject and priority. Every choice goes into the address and the server answers. */
export function TaskFilterBar({ filters, subjects }: { filters: TaskFilters; subjects: SubjectOption[] }) {
  const router = useRouter();
  const [, startLoading] = useTransition();
  const [shown, show] = useOptimistic(filters);
  const [text, setText] = useSearchText(filters.q);
  const typing = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(typing.current), []);

  // Written out here, because Select itself only knows its label once the page is running.
  const subject = subjects.find(({ id }) => id === shown.subject);
  const priority = PRIORITIES.find(({ value }) => value === shown.priority);

  const apply = (next: TaskFilters) => {
    window.clearTimeout(typing.current);
    startLoading(() => {
      show(next);
      router.replace(tasksHref(next), { scroll: false });
    });
  };

  const type = (q: string) => {
    setText(q);
    window.clearTimeout(typing.current);
    typing.current = window.setTimeout(() => apply({ ...shown, q }), TYPING_PAUSE);
  };

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      <nav aria-label="View" className="mr-auto flex gap-5 max-md:w-full">
        {(["open", "done"] as const).map((view) => (
          <Link
            key={view}
            href={tasksHref({ ...shown, q: text, view })}
            replace
            scroll={false}
            onClick={() => window.clearTimeout(typing.current)}
            aria-current={shown.view === view ? "true" : undefined}
            className={cn(
              "flex h-10 items-center border-b-2 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 md:h-9",
              shown.view === view ? "border-foreground font-medium" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {view === "open" ? "Open" : "Done"}
          </Link>
        ))}
      </nav>
      <div className="relative max-md:w-full md:w-56">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input type="search" value={text} onChange={(event) => type(event.target.value)} aria-label="Search tasks" placeholder="Search" className="h-10 pl-9 md:h-9" />
      </div>
      <Select value={shown.subject ?? ALL} onValueChange={(value) => apply({ ...shown, q: text, subject: value === ALL ? null : value })}>
        <SelectTrigger aria-label="Subject" className="min-w-0 max-md:flex-1 max-md:data-[size=default]:h-10 md:w-44 md:data-[size=default]:h-9">
          <SelectValue>
            {subject && <SubjectDot color={subject.color} />}
            {subject?.name ?? (shown.subject === NO_SUBJECT ? "No subject" : "All subjects")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All subjects</SelectItem>
          {subjects.map((subject) => (
            <SelectItem key={subject.id} value={subject.id}>
              <SubjectDot color={subject.color} />
              {subject.name}
            </SelectItem>
          ))}
          <SelectItem value={NO_SUBJECT}>No subject</SelectItem>
        </SelectContent>
      </Select>
      <Select
        value={shown.priority ?? ALL}
        onValueChange={(value) => apply({ ...shown, q: text, priority: value === ALL ? null : (value as Priority) })}
      >
        <SelectTrigger aria-label="Priority" className="min-w-0 max-md:flex-1 max-md:data-[size=default]:h-10 md:w-36 md:data-[size=default]:h-9">
          <SelectValue>{priority ? `${priority.label} priority` : "Any priority"}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Any priority</SelectItem>
          {PRIORITIES.map(({ value, label }) => (
            <SelectItem key={value} value={value}>{label} priority</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** The typed text. It follows the address when that changes from outside, for example by "Clear filters",
 *  but not when the address only catches up with what was typed. */
function useSearchText(q: string) {
  const [text, setText] = useState(q);
  const [seen, setSeen] = useState(q);
  const [typed, setTyped] = useState(false);
  if (q !== seen) {
    setSeen(q);
    if (!typed) setText(q);
  }
  if (typed && q === text.trim()) setTyped(false);
  return [text, (next: string) => { setText(next); setTyped(true); }] as const;
}
