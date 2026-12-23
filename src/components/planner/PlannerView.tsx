"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { Digits } from "@/components/common/Digits";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { addDays, daysBetween, startOfWeek, weekdayOf, type Day } from "@/lib/days";
import type { Interval } from "@/lib/study-plan";
import { cn } from "@/lib/utils";
import { ClassDialog } from "./ClassDialog";
import { ExamDialog } from "./ExamDialog";
import { weekName } from "./names";
import { StudyBlockDialog } from "./StudyBlockDialog";
import { TimetableView } from "./TimetableView";
import type { ClassData, DialogContents, ExamData, StudyBlockData, SubjectOption, TaskOption } from "./types";
import { UpcomingExams, type UpcomingExam } from "./UpcomingExams";
import { useNow } from "./useNow";
import { useWeekSlide } from "./useWeekSlide";
import { WeekCalendar } from "./WeekCalendar";

const NEW_TIMES = { startMinute: 960, endMinute: 1020 };

/** Everything you can press in the header is a word or an arrow. */
const word = "grid h-11 place-items-center rounded-full px-2 text-muted-foreground outline-none transition-[color,background-color,scale] duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:scale-95 aria-expanded:text-foreground md:px-4";
const arrow = cn(word, "w-11 px-0 hover:bg-white/10 md:px-0");
const inline = "rounded-sm text-foreground underline decoration-white/40 underline-offset-4 outline-none transition-colors hover:decoration-white focus-visible:ring-2 focus-visible:ring-ring";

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
  upcoming: UpcomingExam[];
};

export function PlannerView({ view, monday, timezone, now: serverNow, dayHours, subjects, tasks, classes, blocks, exams, upcoming }: PlannerData) {
  const now = useNow(timezone, serverNow);
  const todayIndex = (weekdayOf(now.day) + 6) % 7;
  const isThisWeek = daysBetween(monday, now.day) === todayIndex;
  const [phoneDay, setPhoneDay] = useState(isThisWeek ? todayIndex : 0);
  const { week, leaveFor } = useWeekSlide(monday);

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
    // The week needs more room than a page of text.
    <div className="md:mx-[calc(50%-min(39rem,50vw-2.5rem))] print:mx-0">
      <header className="mb-7 md:mb-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <h1 className="text-[2.5rem] leading-none font-extralight tracking-[-0.04em] max-md:w-full md:text-6xl">
            {view === "week" ? (
              <>
                <span className="sr-only">Planner, </span>
                <Digits value={weekName(monday, now.day)} />
              </>
            ) : (
              "Timetable"
            )}
          </h1>
          {view === "week" ? (
            <>
              <div className="flex max-md:-ml-3">
                <Link href={address(addDays(monday, -7), "week")} scroll={false} onNavigate={() => leaveFor(addDays(monday, -7))} aria-label="Previous week" className={arrow}>
                  <ChevronLeft className="size-5" strokeWidth={1.5} aria-hidden />
                </Link>
                <Link href={address(addDays(monday, 7), "week")} scroll={false} onNavigate={() => leaveFor(addDays(monday, 7))} aria-label="Next week" className={arrow}>
                  <ChevronRight className="size-5" strokeWidth={1.5} aria-hidden />
                </Link>
                {!isThisWeek && (
                  <Link
                    href="/planner"
                    scroll={false}
                    onNavigate={() => {
                      setPhoneDay(todayIndex);
                      leaveFor(startOfWeek(now.day));
                    }}
                    className={word}
                  >
                    This week
                  </Link>
                )}
              </div>
              <div className="-mr-2 ml-auto flex md:-mr-4">
                <Link href={address(monday, "timetable")} className={word}>Timetable</Link>
                <DropdownMenu>
                  <DropdownMenuTrigger ref={addButton} className={word}>Add</DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44 rounded-2xl p-1.5 *:min-h-11 *:rounded-xl *:px-3 *:text-base">
                    <DropdownMenuItem onSelect={addBlock}>Study block</DropdownMenuItem>
                    <DropdownMenuItem onSelect={addClass}>Class</DropdownMenuItem>
                    <DropdownMenuItem onSelect={addExam}>Exam</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </>
          ) : (
            <div className="flex max-md:-ml-2 md:-mr-4 md:ml-auto print:hidden">
              <Link href={address(monday, "week")} className={word}>Week</Link>
              {classes.length > 0 && <button type="button" onClick={() => window.print()} className={word}>Print</button>}
              <button ref={addButton} type="button" onClick={addClass} className={word}>Add class</button>
            </div>
          )}
        </div>
        {view === "week" && upcoming.length > 0 && <UpcomingExams exams={upcoming} today={now.day} />}
        {view === "week" && nothingYet && (
          <p className="mt-2 text-muted-foreground">
            Nothing planned yet. Pick a free hour below, or <button type="button" onClick={addClass} className={inline}>add a class</button> that comes back every week.
          </p>
        )}
        {view === "timetable" && classes.length === 0 && (
          <p className="mt-4 text-muted-foreground">
            No classes yet. <button type="button" onClick={addClass} className={inline}>Add your first one</button> and it shows up in every week.
          </p>
        )}
      </header>

      {view === "timetable" ? (
        <TimetableView classes={classes} subjects={subjects} today={weekdayOf(now.day)} onOpen={(item, from) => openDialog({ kind: "class", draft: item }, from)} />
      ) : (
        <div className="max-md:-mx-5 max-md:px-5 max-md:[overflow-x:clip]">
          <div ref={week}>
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
          </div>
        </div>
      )}

      {dialog?.contents.kind === "block" && <StudyBlockDialog key={dialog.key} {...dialogProps} draft={dialog.contents.draft} subjects={subjects} tasks={tasks} />}
      {dialog?.contents.kind === "class" && <ClassDialog key={dialog.key} {...dialogProps} draft={dialog.contents.draft} subjects={subjects} />}
      {dialog?.contents.kind === "exam" && <ExamDialog key={dialog.key} {...dialogProps} draft={dialog.contents.draft} subjects={subjects} />}
    </div>
  );
}
