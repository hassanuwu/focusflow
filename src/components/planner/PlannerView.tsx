"use client";
import { ChevronLeft, ChevronRight, Plus, Printer } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { addDays, daysBetween, formatDay, weekdayOf, type Day } from "@/lib/days";
import type { Interval } from "@/lib/study-plan";
import { cn } from "@/lib/utils";
import { ClassDialog } from "./ClassDialog";
import { ExamCountdown, type CountdownExam } from "./ExamCountdown";
import { ExamDialog } from "./ExamDialog";
import { StudyBlockDialog } from "./StudyBlockDialog";
import { TimetableView } from "./TimetableView";
import type { ClassData, DialogContents, ExamData, StudyBlockData, SubjectOption, TaskOption } from "./types";
import { useNow } from "./useNow";
import { WeekCalendar } from "./WeekCalendar";

const FIRST_EXAMS = 3;
const NEW_TIMES = { startMinute: 960, endMinute: 1020 };

export type PlannerData = {
  view: "week" | "timetable";
  monday: Day;
  timezone: string;
  now: { day: Day; minute: number };
  dayHours: Interval;
  subjects: SubjectOption[];
  tasks: TaskOption[];
  classes: ClassData[];
  blocks: StudyBlockData[];
  exams: ExamData[];
  upcoming: CountdownExam[];
};

export function PlannerView({ view, monday, timezone, now: serverNow, dayHours, subjects, tasks, classes, blocks, exams, upcoming }: PlannerData) {
  const now = useNow(timezone, serverNow);
  const todayIndex = (weekdayOf(now.day) + 6) % 7;
  const isThisWeek = daysBetween(monday, now.day) === todayIndex;
  const [phoneDay, setPhoneDay] = useState(isThisWeek ? todayIndex : 0);
  const [allExams, setAllExams] = useState(false);

  // The dialog stays mounted while it closes. Its key makes every opening start fresh.
  const [dialog, setDialog] = useState<{ contents: DialogContents; open: boolean; key: number } | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const openedFrom = useRef<HTMLElement>(null);
  const openDialog = (contents: DialogContents, from?: HTMLElement) => {
    openedFrom.current = from ?? null;
    setDialog((last) => ({ contents, open: true, key: (last?.key ?? 0) + 1 }));
  };

  const newDay = isThisWeek && phoneDay < todayIndex ? now.day : addDays(monday, phoneDay);
  const addBlock = () => openDialog({ kind: "block", draft: { title: "", subjectId: null, taskId: null, day: newDay, ...NEW_TIMES } });
  const addClass = () => openDialog({ kind: "class", draft: { subjectId: null, weekday: weekdayOf(newDay), startMinute: 540, endMinute: 600, room: null } });
  const addExam = () => openDialog({ kind: "exam", draft: { title: "", subjectId: null, day: addDays(now.day, 7), startMinute: null, room: null } });

  const nothingYet = classes.length === 0 && blocks.length === 0 && exams.length === 0 && upcoming.length === 0;
  const address = (week: Day, nextView: PlannerData["view"]) => `/planner?week=${week}${nextView === "timetable" ? "&view=timetable" : ""}`;
  const dialogProps = {
    open: dialog?.open ?? false,
    onClose: () => setDialog((last) => last && { ...last, open: false }),
    onClosed: () => (openedFrom.current?.isConnected ? openedFrom.current : addButton.current)?.focus(),
  };

  return (
    <>
      <div className="relative">
        <PageHeader title={view === "week" ? "Planner" : "Timetable"} note={view === "week" ? weekLabel(monday) : "Your classes, every week"}>
          <div className="contents print:hidden">
            <nav aria-label="View" className="flex gap-1 md:mr-2">
              <ViewLink href={address(monday, "week")} active={view === "week"}>Week</ViewLink>
              <ViewLink href={address(monday, "timetable")} active={view === "timetable"}>Timetable</ViewLink>
            </nav>
            {view === "week" ? (
              <div className="flex items-center gap-1 md:mr-2">
                <Button asChild variant="ghost" className="size-10">
                  <Link href={address(addDays(monday, -7), "week")} scroll={false} aria-label="Previous week">
                    <ChevronLeft aria-hidden />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-10 px-3">
                  <Link href="/planner" scroll={false} onClick={() => setPhoneDay(todayIndex)}>This week</Link>
                </Button>
                <Button asChild variant="ghost" className="size-10">
                  <Link href={address(addDays(monday, 7), "week")} scroll={false} aria-label="Next week">
                    <ChevronRight aria-hidden />
                  </Link>
                </Button>
              </div>
            ) : (
              classes.length > 0 && (
                <Button variant="outline" className="h-10 px-3" onClick={() => window.print()}>
                  <Printer aria-hidden />
                  Print
                </Button>
              )
            )}
            {view === "week" ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button ref={addButton} className="h-10 px-3 max-md:absolute max-md:top-0 max-md:right-0">
                    <Plus aria-hidden />
                    Add
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-40 *:min-h-10 md:*:min-h-8">
                  <DropdownMenuItem onSelect={addBlock}>Study block</DropdownMenuItem>
                  <DropdownMenuItem onSelect={addClass}>Class</DropdownMenuItem>
                  <DropdownMenuItem onSelect={addExam}>Exam</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button ref={addButton} className="h-10 px-3 max-md:absolute max-md:top-0 max-md:right-0" onClick={addClass}>
                <Plus aria-hidden />
                Add class
              </Button>
            )}
          </div>
        </PageHeader>
      </div>

      {view === "timetable" ? (
        classes.length > 0 ? (
          <TimetableView classes={classes} subjects={subjects} onOpen={(item, from) => openDialog({ kind: "class", draft: item }, from)} />
        ) : (
          <EmptyState title="No classes yet" text="Add each class once. It shows up here and in every week of the planner." />
        )
      ) : (
        <div className="flex flex-col max-md:-mt-4">
          {nothingYet && (
            <div className="-mt-6 -mb-2 md:-mt-10">
              <EmptyState title="Nothing planned yet" text="Add your classes once and they repeat every week. Then pick a free hour to plan study time around them.">
                <Button variant="outline" className="h-10 px-3" onClick={addClass}>Add a class</Button>
              </EmptyState>
            </div>
          )}
          {/* On phones the day itself comes first. */}
          {upcoming.length > 0 && (
            <div className="max-md:order-last max-md:mt-8 md:-mt-3 md:mb-5">
              <ExamCountdown exams={allExams ? upcoming : upcoming.slice(0, FIRST_EXAMS)} today={now.day} />
              {upcoming.length > FIRST_EXAMS && (
                <Button variant="ghost" className="-ml-2.5 h-10 text-muted-foreground md:h-8" onClick={() => setAllExams(!allExams)}>
                  {allExams ? "Show fewer exams" : `Show all ${upcoming.length} exams`}
                </Button>
              )}
            </div>
          )}
          <WeekCalendar
            monday={monday}
            now={now}
            dayHours={dayHours}
            subjects={subjects}
            classes={classes}
            blocks={blocks}
            exams={exams}
            phoneDay={phoneDay}
            onPhoneDay={setPhoneDay}
            onOpen={openDialog}
          />
          <p className="mt-4 text-sm text-muted-foreground">
            <span className="md:hidden">Tap a free time to plan study. Hold a study block to move it, or pull its lower edge.</span>
            <span className="max-md:hidden">Click a free time to plan study. Drag a study block to move it, or pull its lower edge to change how long it lasts.</span>
          </p>
        </div>
      )}

      {dialog?.contents.kind === "block" && <StudyBlockDialog key={dialog.key} {...dialogProps} draft={dialog.contents.draft} subjects={subjects} tasks={tasks} />}
      {dialog?.contents.kind === "class" && <ClassDialog key={dialog.key} {...dialogProps} draft={dialog.contents.draft} subjects={subjects} />}
      {dialog?.contents.kind === "exam" && <ExamDialog key={dialog.key} {...dialogProps} draft={dialog.contents.draft} subjects={subjects} />}
    </>
  );
}

function ViewLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-10 items-center rounded-lg px-3 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
        active ? "bg-muted font-medium" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}

/** "Dec 21 to 27, 2026" or "Dec 28 to Jan 3, 2027". */
function weekLabel(monday: Day): string {
  const sunday = addDays(monday, 6);
  const sameMonth = monday.slice(0, 7) === sunday.slice(0, 7);
  const last = formatDay(sunday, sameMonth ? { day: "numeric" } : { month: "short", day: "numeric" });
  return `${formatDay(monday, { month: "short", day: "numeric" })} to ${last}, ${sunday.slice(0, 4)}`;
}
