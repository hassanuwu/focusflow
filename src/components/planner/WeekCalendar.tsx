"use client";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { daysBetween, daysFrom, formatDay, formatTime, weekdayOf, type Day } from "@/lib/days";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import type { Interval } from "@/lib/study-plan";
import { cn } from "@/lib/utils";
import { blockAt, layoutDay, visibleHours } from "@/lib/week-layout";
import { updateStudyBlock } from "@/server/planner";
import { AllDayExam, ClassBlock, EXAM_LENGTH, ExamBlock, StudyBlock, StudyPreview } from "./blocks";
import type { ClassData, DialogContents, ExamData, StudyBlockData, SubjectOption } from "./types";
import { useBlockDrag } from "./useBlockDrag";

const COLUMNS = "grid grid-cols-[2.75rem_minmax(0,1fr)] md:grid-cols-[2.75rem_repeat(7,minmax(0,1fr))]";

export type OpenDialog = (contents: DialogContents, from?: HTMLElement) => void;

type WeekProps = {
  monday: Day;
  now: { day: Day; minute: number };
  dayHours: Interval;
  subjects: SubjectOption[];
  classes: ClassData[];
  blocks: StudyBlockData[];
  exams: ExamData[];
  /** The one day that phones show. */
  phoneDay: number;
  onPhoneDay: (index: number) => void;
  onOpen: OpenDialog;
};

export function WeekCalendar({ monday, now, dayHours, subjects, classes, blocks: savedBlocks, exams, phoneDay, onPhoneDay, onOpen }: WeekProps) {
  const [, startSaving] = useTransition();
  const [blocks, showMoved] = useOptimistic(savedBlocks, (all, moved: StudyBlockData) => all.map((block) => (block.id === moved.id ? moved : block)));
  const days = daysFrom(monday, 7);
  const timedExams = exams.filter((exam): exam is ExamData & { startMinute: number } => exam.startMinute !== null);
  const allDayExams = exams.filter((exam) => exam.startMinute === null);
  const hours = visibleHours(dayHours, [...classes, ...blocks, ...timedExams.map(examInterval)]);
  const hourMarks = Array.from({ length: (hours.endMinute - hours.startMinute) / 60 }, (_, i) => hours.startMinute + i * 60);
  const subjectOf = (id: string | null) => subjects.find((subject) => subject.id === id);

  const { grid, preview, begin } = useBlockDrag({
    hours,
    onDrop: (moved) =>
      startSaving(async () => {
        showMoved(moved);
        const result = await updateStudyBlock(moved);
        if (!result.ok) toast.error(result.error);
      }),
  });

  // The new week slides in from the side it lies on.
  const week = useRef<HTMLDivElement>(null);
  const shownMonday = useRef(monday);
  useGSAP(
    () => {
      const direction = Math.sign(daysBetween(shownMonday.current, monday));
      shownMonday.current = monday;
      if (direction === 0 || !window.matchMedia(MOTION_OK).matches) return;
      gsap.fromTo(week.current, { x: direction * 56, opacity: 0 }, { x: 0, opacity: 1, duration: 0.3, clearProps: "transform,opacity" });
    },
    { dependencies: [monday] },
  );

  return (
    <div className="overflow-x-clip">
      <div ref={week}>
        <div className="sticky top-0 z-20 border-b bg-background">
          <PhoneDays days={days} today={now.day} selected={phoneDay} dropDay={preview?.day} onSelect={onPhoneDay} />
          <div className={cn(COLUMNS, "max-md:hidden")}>
            <span />
            {days.map((day) => (
              <p key={day} aria-current={day === now.day ? "date" : undefined} className={cn("flex items-baseline gap-1.5 px-2 pt-1 pb-2 text-sm", day === now.day ? "font-medium" : "text-muted-foreground")}>
                {formatDay(day, { weekday: "short" })}
                <span className="tabular-nums">{formatDay(day, { day: "numeric" })}</span>
                {day === now.day && <span className="ml-auto text-xs font-normal">Today</span>}
              </p>
            ))}
          </div>
          {allDayExams.length > 0 && (
            <div className={COLUMNS}>
              <span />
              {days.map((day, i) => (
                <div key={day} className={cn("space-y-0.5 px-0.5 pb-1", i !== phoneDay && "max-md:hidden")}>
                  {allDayExams.filter((exam) => exam.day === day).map((exam) => (
                    <AllDayExam key={exam.id} exam={exam} subject={subjectOf(exam.subjectId)} onOpen={(from) => onOpen({ kind: "exam", draft: exam }, from)} />
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        <div ref={grid} className={cn(COLUMNS, "relative select-none", preview && "[&_*]:cursor-grabbing!")} style={{ height: hours.endMinute - hours.startMinute }}>
          <div className="relative" aria-hidden>
            {hourMarks.map((minute, i) => (
              <span key={minute} className={cn("absolute right-2 text-xs text-muted-foreground tabular-nums", i > 0 && "-translate-y-1/2")} style={{ top: minute - hours.startMinute }}>
                {formatTime(minute)}
              </span>
            ))}
          </div>
          {days.map((day, i) => {
            const own = {
              classes: classes.filter((item) => item.weekday === weekdayOf(day)),
              blocks: blocks.filter((block) => block.day === day),
              exams: timedExams.filter((exam) => exam.day === day),
            };
            const places = layoutDay([...own.classes, ...own.blocks, ...own.exams.map(examInterval)]);
            return (
              <DayColumn
                key={day}
                day={day}
                hours={hours}
                nowMinute={day === now.day ? now.minute : null}
                className={cn(i !== phoneDay && "max-md:hidden")}
                onAdd={(minute) => onOpen({ kind: "block", draft: { title: "", subjectId: null, taskId: null, day, ...blockAt(minute) } })}
              >
                {own.classes.map((item) => (
                  <ClassBlock key={item.id} item={item} subject={subjectOf(item.subjectId)!} firstMinute={hours.startMinute} place={places.get(item.id)!} onOpen={(from) => onOpen({ kind: "class", draft: item }, from)} />
                ))}
                {own.blocks.map((block) => (
                  <StudyBlock
                    key={block.id}
                    block={block}
                    subject={subjectOf(block.subjectId)}
                    firstMinute={hours.startMinute}
                    place={places.get(block.id)!}
                    lifted={preview?.id === block.id}
                    onOpen={(from) => onOpen({ kind: "block", draft: block }, from)}
                    onGrab={(event, mode) => begin(event, block, mode)}
                  />
                ))}
                {own.exams.map((exam) => (
                  <ExamBlock key={exam.id} exam={exam} subject={subjectOf(exam.subjectId)} firstMinute={hours.startMinute} place={places.get(exam.id)!} onOpen={(from) => onOpen({ kind: "exam", draft: exam }, from)} />
                ))}
                {preview?.day === day && <StudyPreview block={preview} subject={subjectOf(preview.subjectId)} firstMinute={hours.startMinute} />}
              </DayColumn>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function examInterval(exam: ExamData & { startMinute: number }) {
  return { id: exam.id, startMinute: exam.startMinute, endMinute: Math.min(1440, exam.startMinute + EXAM_LENGTH) };
}

/** Seven day buttons. A block can also be dropped on one of them. */
function PhoneDays({ days, today, selected, dropDay, onSelect }: { days: Day[]; today: Day; selected: number; dropDay: Day | undefined; onSelect: (index: number) => void }) {
  return (
    <div role="group" aria-label="Day" className="grid grid-cols-7 py-1.5 md:hidden">
      {days.map((day, i) => (
        <button
          key={day}
          type="button"
          data-day={day}
          aria-pressed={i === selected}
          aria-label={formatDay(day, { weekday: "long", month: "long", day: "numeric" }) + (day === today ? ", today" : "")}
          onClick={() => onSelect(i)}
          className={cn(
            "flex h-13 flex-col items-center justify-center gap-0.5 rounded-lg text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            i === selected ? "bg-foreground text-background" : "text-muted-foreground",
            dropDay === day && i !== selected && "bg-lavender-soft text-foreground",
          )}
        >
          {formatDay(day, { weekday: "short" })}
          <span className={cn("text-base leading-5 tabular-nums", (i === selected || day === today) && "font-medium", day === today && "underline underline-offset-4", i !== selected && "text-foreground")}>
            {formatDay(day, { day: "numeric" })}
          </span>
        </button>
      ))}
    </div>
  );
}

function DayColumn({ day, hours, nowMinute, className, onAdd, children }: {
  day: Day; hours: Interval; nowMinute: number | null; className?: string; onAdd: (minute: number) => void; children: React.ReactNode;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const minuteAt = (event: React.MouseEvent) => hours.startMinute + event.clientY - event.currentTarget.getBoundingClientRect().top;
  const ghost = hovered === null ? null : blockAt(hovered);
  const showNow = nowMinute !== null && nowMinute >= hours.startMinute && nowMinute <= hours.endMinute;

  return (
    <div
      data-day={day}
      data-testid={`day-${day}`}
      onClick={(event) => event.target === event.currentTarget && onAdd(minuteAt(event))}
      onPointerMove={(event) => setHovered(event.pointerType === "mouse" && event.buttons === 0 && event.target === event.currentTarget ? minuteAt(event) : null)}
      onPointerLeave={() => setHovered(null)}
      className={cn("relative border-l", nowMinute !== null && "md:bg-card", className)}
      style={{ backgroundImage: "linear-gradient(var(--border) 1px, transparent 1px)", backgroundSize: "100% 60px" }}
    >
      {ghost && (
        <div
          className="pointer-events-none absolute inset-x-0.5 rounded-md border border-dashed border-input px-2 py-1 text-xs leading-4 text-muted-foreground tabular-nums"
          style={{ top: ghost.startMinute - hours.startMinute + 1, height: 58 }}
          aria-hidden
        >
          {formatTime(ghost.startMinute)}
        </div>
      )}
      {children}
      {showNow && (
        <div data-testid="now" className="pointer-events-none absolute inset-x-0 z-10 h-px bg-foreground" style={{ top: nowMinute - hours.startMinute }} aria-hidden>
          <span className="absolute -top-[3px] -left-1 size-[7px] rounded-full bg-foreground" />
        </div>
      )}
    </div>
  );
}
