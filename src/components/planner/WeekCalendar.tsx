"use client";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { daysFrom, formatDay, formatTime, weekdayOf, type Day } from "@/lib/days";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import type { Interval } from "@/lib/study-plan";
import { cn } from "@/lib/utils";
import { blockAt, doneShare, fullness, layoutDay, shareOf, visibleHours } from "@/lib/week-layout";
import { updateStudyBlock } from "@/server/planner";
import { AllDayExam, ClassBlock, ExamBlock, examInterval, StudyBlock } from "./blocks";
import { LiftedPane } from "./LiftedPane";
import { PhoneDays } from "./PhoneDays";
import type { ClassData, DialogContents, ExamData, StudyBlockData, SubjectOption } from "./types";
import { useBlockDrag } from "./useBlockDrag";

/** Only these hours always show. The others come with the hour lines. */
const SHOWN_EVERY = 180;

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
  const isThisWeek = days.includes(now.day);
  const timedExams = exams.filter((exam): exam is ExamData & { startMinute: number } => exam.startMinute !== null);
  const allDayExams = exams.filter((exam) => exam.startMinute === null);
  const hours = visibleHours(dayHours, [...classes, ...blocks, ...timedExams.map(examInterval)]);
  const hourMarks = Array.from({ length: (hours.endMinute - hours.startMinute) / 60 }, (_, i) => hours.startMinute + i * 60);
  const subjectOf = (id: string | null) => subjects.find((subject) => subject.id === id);
  const itemsOf = (day: Day) => ({
    classes: classes.filter((item) => item.weekday === weekdayOf(day)),
    blocks: blocks.filter((block) => block.day === day),
    exams: timedExams.filter((exam) => exam.day === day),
  });

  const { air, lifted, preview, begin } = useBlockDrag({
    hours,
    onDrop: (moved) =>
      startSaving(async () => {
        showMoved(moved);
        const result = await updateStudyBlock(moved);
        if (!result.ok) toast.error(result.error);
      }),
  });

  const root = useRef<HTMLDivElement>(null);
  const turned = useRef(0);
  const turnTo = (index: number) => {
    turned.current = Math.sign(index - phoneDay);
    onPhoneDay(index);
  };

  // The panes settle into the week, day after day.
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
        const add = (found: Element[], from: gsap.TweenVars, at: number) => {
          if (found.length > 0) timeline.from(found, from, at);
        };
        gsap.utils.toArray<HTMLElement>("[data-column]", root.current).forEach((column, i) =>
          add(gsap.utils.toArray("[data-pane]", column), { y: -44, autoAlpha: 0, duration: 0.7, stagger: 0.07, clearProps: "transform,opacity,visibility" }, i * 0.09),
        );
        add(gsap.utils.toArray("[data-fill]", root.current), { scaleY: 0, duration: 0.7, stagger: 0.06, clearProps: "transform" }, 0);
        add(gsap.utils.toArray("[data-testid=now]", root.current), { scaleX: 0, duration: 0.8, ease: "power3.inOut", clearProps: "transform" }, 0.5);
      });
    },
    { scope: root },
  );

  // On a phone the next day comes in from its side.
  useGSAP(
    () => {
      if (turned.current === 0 || !window.matchMedia(MOTION_OK).matches) return;
      gsap.fromTo(`[data-column="${phoneDay}"]`, { x: turned.current * 48, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, ease: "power3.out", clearProps: "transform,opacity" });
      turned.current = 0;
    },
    { scope: root, dependencies: [phoneDay] },
  );

  return (
    <div ref={root}>
      <PhoneDays
        days={days.map((day) => {
          const { classes, blocks, exams } = itemsOf(day);
          return { day, full: fullness([...classes, ...blocks, ...exams.map(examInterval)]) };
        })}
        today={now.day}
        selected={phoneDay}
        dropDay={preview?.day}
        onSelect={turnTo}
      />
      <div
        data-dragging={preview ? "" : undefined}
        className={cn(
          "group/week grid grid-cols-[2rem_minmax(0,1fr)] grid-rows-[auto_auto_var(--tall)] select-none md:grid-cols-[2rem_repeat(7,minmax(0,1fr))] md:gap-x-1",
          "[--tall:calc(var(--hours)*3.5rem)] md:[--tall:max(calc(var(--hours)*2.625rem),calc(100dvh-20rem))]",
          preview && "[&_*]:cursor-grabbing!",
        )}
        style={{ "--hours": hourMarks.length } as React.CSSProperties}
      >
        <div className="relative col-start-1 row-start-3" aria-hidden>
          {hourMarks.map((minute) => (
            <span
              key={minute}
              className={cn(
                "absolute left-0 -translate-y-1/2 text-[0.8125rem] leading-4 text-muted-foreground tabular-nums transition-opacity duration-300",
                minute % SHOWN_EVERY !== 0 && "opacity-0 group-has-data-ghost/week:opacity-100 group-data-dragging/week:opacity-100",
              )}
              style={{ top: `${shareOf(minute, hours)}%` }}
            >
              {minute / 60}
            </span>
          ))}
        </div>
        <div className="pointer-events-none relative col-start-2 -col-end-1 row-start-3 opacity-0 transition-opacity duration-300 group-has-data-ghost/week:opacity-100 group-data-dragging/week:opacity-100" aria-hidden>
          {hourMarks.map((minute) => (
            <span key={minute} className="absolute inset-x-0 h-px bg-white/7" style={{ top: `${shareOf(minute, hours)}%` }} />
          ))}
        </div>

        {days.map((day, i) => {
          const own = itemsOf(day);
          const places = layoutDay([...own.classes, ...own.blocks, ...own.exams.map(examInterval)]);
          const isToday = day === now.day;
          const inDay = (id: string, item: Interval) => ({ hours, place: places.get(id)!, done: doneShare(item, day, now) });
          // The other days lie in the dark until you reach for them.
          const dim = isThisWeek && !isToday && "md:opacity-70 md:group-hover/day:opacity-100 md:group-focus-within/day:opacity-100";
          return (
            <div
              key={day}
              data-column={i}
              className={cn(
                "group/day row-span-3 row-start-1 grid grid-rows-subgrid rounded-[1.25rem] max-md:col-start-2 md:col-start-(--column) md:px-1.5 md:transition-colors md:duration-300",
                isToday ? "md:bg-white/7 md:shadow-[inset_0_1px_0_rgb(255_255_255/0.24)]" : "md:hover:bg-white/3",
                i !== phoneDay && "max-md:hidden",
              )}
              style={{ "--column": i + 2 } as React.CSSProperties}
            >
              <p aria-current={isToday ? "date" : undefined} className={cn("row-start-1 px-2.5 pt-3 pb-3 text-[0.8125rem] leading-4 transition-opacity duration-300 max-md:hidden", dim)}>
                {isToday ? "Today" : `${formatDay(day, { weekday: "short" })} ${Number(day.slice(8))}`}
              </p>
              <div className={cn("row-start-2 space-y-1 transition-opacity duration-300 not-empty:pb-3", dim)}>
                {allDayExams.filter((exam) => exam.day === day).map((exam) => (
                  <AllDayExam key={exam.id} exam={exam} subject={subjectOf(exam.subjectId)} over={day < now.day} onOpen={(from) => onOpen({ kind: "exam", draft: exam }, from)} />
                ))}
              </div>
              <DayHours
                day={day}
                hours={hours}
                nowMinute={isToday ? now.minute : null}
                className={cn("transition-opacity duration-300 group-data-dragging/week:opacity-40!", dim)}
                onAdd={(minute) => onOpen({ kind: "block", draft: { title: "", subjectId: null, taskId: null, day, ...blockAt(minute) } })}
              >
                {own.classes.map((item) => (
                  <ClassBlock key={item.id} {...inDay(item.id, item)} item={item} subject={subjectOf(item.subjectId)!} onOpen={(from) => onOpen({ kind: "class", draft: item }, from)} />
                ))}
                {own.blocks.map((block) => (
                  <StudyBlock
                    key={block.id}
                    {...inDay(block.id, block)}
                    block={block}
                    subject={subjectOf(block.subjectId)}
                    lifted={preview?.id === block.id}
                    onOpen={(from) => onOpen({ kind: "block", draft: block }, from)}
                    onGrab={(event, mode) => begin(event, block, mode)}
                  />
                ))}
                {own.exams.map((exam) => (
                  <ExamBlock key={exam.id} {...inDay(exam.id, examInterval(exam))} exam={exam} subject={subjectOf(exam.subjectId)} onOpen={(from) => onOpen({ kind: "exam", draft: exam }, from)} />
                ))}
              </DayHours>
            </div>
          );
        })}

        <div ref={air} className="pointer-events-none relative z-30 col-start-2 -col-end-1 row-start-3">
          {preview && <LiftedPane ref={lifted} block={preview} hours={hours} />}
        </div>
      </div>
    </div>
  );
}

/** The empty night of one day. A click on it plans an hour. */
function DayHours({ day, hours, nowMinute, className, onAdd, children }: {
  day: Day; hours: Interval; nowMinute: number | null; className?: string; onAdd: (minute: number) => void; children: React.ReactNode;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const minuteAt = (event: React.MouseEvent) => {
    const { top, height } = event.currentTarget.getBoundingClientRect();
    return hours.startMinute + ((event.clientY - top) / height) * (hours.endMinute - hours.startMinute);
  };
  const ghost = hovered === null ? null : blockAt(hovered);
  const showNow = nowMinute !== null && nowMinute >= hours.startMinute && nowMinute <= hours.endMinute;

  return (
    <div
      data-day={day}
      data-testid={`day-${day}`}
      onClick={(event) => event.target === event.currentTarget && onAdd(minuteAt(event))}
      onPointerMove={(event) => setHovered(event.pointerType === "mouse" && event.buttons === 0 && event.target === event.currentTarget ? minuteAt(event) : null)}
      onPointerLeave={() => setHovered(null)}
      className={cn("relative row-start-3 cursor-pointer", className)}
    >
      {ghost && (
        <div
          data-ghost
          className="pointer-events-none absolute inset-x-0 flex items-center rounded-[0.625rem] px-2.5 text-[0.8125rem] leading-4 tabular-nums ring-1 ring-white/40 ring-inset"
          style={{ top: `${shareOf(ghost.startMinute, hours)}%`, height: `${shareOf(hours.startMinute + 60, hours)}%` }}
          aria-hidden
        >
          {formatTime(ghost.startMinute)}
        </div>
      )}
      {children}
      {showNow && (
        <div data-testid="now" className="pointer-events-none absolute inset-x-0 z-10 h-0.5 -translate-y-1/2 rounded-full bg-foreground md:-inset-x-2.5" style={{ top: `${shareOf(nowMinute, hours)}%` }} aria-hidden />
      )}
    </div>
  );
}
