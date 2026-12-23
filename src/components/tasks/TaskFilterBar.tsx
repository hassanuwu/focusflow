"use client";
import { Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import type { SubjectOption } from "@/components/common/SubjectSelect";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ALL_TASKS, isNarrowed, NO_SUBJECT, PRIORITIES, tasksHref, type Priority, type TaskFilters } from "@/lib/task-view";
import { cn } from "@/lib/utils";

const ALL = "all";
const TYPING_PAUSE = 200;
const CHOICE = "h-11! max-w-full min-w-0 rounded-full border-transparent px-4 text-base hover:bg-white/10 dark:bg-transparent dark:hover:bg-white/10";

/** A glass to search with and the way to the other list. Every choice goes into the address and the server answers. */
export function TaskFilterBar({ filters, subjects }: { filters: TaskFilters; subjects: SubjectOption[] }) {
  const router = useRouter();
  const [, startLoading] = useTransition();
  const [shown, show] = useOptimistic(filters);
  const [text, setText] = useSearchText(filters.q);
  const [opened, setOpened] = useState(false);
  const line = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const typing = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(typing.current), []);
  useEffect(() => {
    if (opened) line.current?.focus({ preventScroll: true });
  }, [opened]);

  // A list that hides something always shows what is hiding it.
  const open = opened || isNarrowed(shown);
  // Written out here, because Select itself only knows its label once the page is running.
  const subject = subjects.find(({ id }) => id === shown.subject);
  const priority = PRIORITIES.find(({ value }) => value === shown.priority);
  const other = shown.view === "open" ? "done" : "open";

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

  const close = () => {
    setOpened(false);
    setText("");
    apply({ ...ALL_TASKS, view: shown.view });
    opener.current?.focus();
  };

  return (
    <search className="relative z-10 block" onKeyDown={(event) => event.key === "Escape" && open && close()}>
      <div className="absolute top-0 right-0 flex items-center md:top-2">
        <button
          ref={opener}
          type="button"
          onClick={() => (open ? close() : setOpened(true))}
          aria-expanded={open}
          aria-label={open ? "Stop searching" : "Search and filter"}
          className="grid size-11 place-items-center rounded-full text-muted-foreground outline-none transition duration-200 hover:scale-110 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:scale-95"
        >
          {open ? <X className="size-5" strokeWidth={1.5} aria-hidden /> : <Search className="size-5" strokeWidth={1.5} aria-hidden />}
        </button>
        <nav aria-label="View">
          <Link
            href={tasksHref({ ...shown, q: text, view: other })}
            replace
            scroll={false}
            onClick={() => window.clearTimeout(typing.current)}
            className="-mr-3 flex h-11 items-center rounded-full px-3 text-muted-foreground outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {other === "open" ? "Open" : "Done"}
          </Link>
        </nav>
      </div>
      <div
        inert={!open}
        className={cn(
          "grid duration-400 ease-out motion-reduce:transition-none",
          // It hides only after it has closed, but shows at once, because the line takes the focus right away.
          open ? "grid-rows-[1fr] transition-[grid-template-rows,opacity]" : "invisible grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity,visibility]",
        )}
      >
        <div className="overflow-hidden">
          <input
            ref={line}
            type="search"
            value={text}
            onChange={(event) => type(event.target.value)}
            aria-label="Search tasks"
            placeholder="Search"
            autoComplete="off"
            className="block w-[calc(100%-7.5rem)] border-b border-input bg-transparent pb-2 text-3xl leading-tight font-extralight tracking-[-0.03em] outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-foreground md:text-4xl [&::-webkit-search-cancel-button]:hidden"
          />
          {/* The room at the sides keeps the light around a chosen field from being cut off. */}
          <div className="-ml-4 flex flex-wrap p-1 pt-3 pb-14">
            <Select value={shown.subject ?? ALL} onValueChange={(value) => apply({ ...shown, q: text, subject: value === ALL ? null : value })}>
              <SelectTrigger aria-label="Subject" className={cn(CHOICE, !shown.subject && "text-muted-foreground")}>
                <SelectValue>
                  {subject?.name ?? (shown.subject === NO_SUBJECT ? "No subject" : "All subjects")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                <SelectItem value={ALL} className="min-h-9">All subjects</SelectItem>
                {subjects.map((subject) => (
                  <SelectItem key={subject.id} value={subject.id} className="min-h-9">
                    {subject.name}
                  </SelectItem>
                ))}
                <SelectItem value={NO_SUBJECT} className="min-h-9">No subject</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={shown.priority ?? ALL}
              onValueChange={(value) => apply({ ...shown, q: text, priority: value === ALL ? null : (value as Priority) })}
            >
              <SelectTrigger aria-label="Priority" className={cn(CHOICE, !shown.priority && "text-muted-foreground")}>
                <SelectValue>{priority ? `${priority.label} priority` : "Any priority"}</SelectValue>
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                <SelectItem value={ALL} className="min-h-9">Any priority</SelectItem>
                {PRIORITIES.map(({ value, label }) => (
                  <SelectItem key={value} value={value} className="min-h-9">{label} priority</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </search>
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
