"use client";
import { useEffect, useRef } from "react";
import { formatDay, formatTime } from "@/lib/days";
import type { Interval } from "@/lib/study-plan";
import { cn } from "@/lib/utils";
import { SHORTEST_DRAWN, shareOf, type Place } from "@/lib/week-layout";
import type { ClassData, ExamData, StudyBlockData, SubjectOption } from "./types";

/** Exams have no end time. They are drawn this long. */
export const EXAM_LENGTH = 60;

const span = (item: Interval) => `${formatTime(item.startMinute)} to ${formatTime(item.endMinute)}`;

/** What every block needs from the week: the hours that are drawn, its place among its neighbors, and how much of it is over. */
type InWeek = { hours: Interval; place: Place; done: number; onOpen: (from: HTMLElement) => void };

function boxStyle({ startMinute, endMinute }: Interval, hours: Interval, place: Place): React.CSSProperties {
  const top = shareOf(startMinute, hours);
  return {
    top: `calc(${top}% + 1px)`,
    height: `calc(${shareOf(Math.max(endMinute, startMinute + SHORTEST_DRAWN), hours) - top}% - 2px)`,
    left: `${(place.column / place.columns) * 100}%`,
    width: `calc(${100 / place.columns}% - ${place.column + 1 < place.columns ? 3 : 0}px)`,
  };
}

/** One pane of glass in a day: its name and when it starts. It opens up under the mouse and shows the rest. */
function Pane({ id, item, hours, place, done, look, title, note, more, label, lifted, onOpen, buttonProps, children }: InWeek & {
  id: string;
  item: Interval;
  look: "class" | "study" | "exam";
  title: string;
  /** Stands before the start time. */
  note?: string;
  more?: string | null;
  label: string;
  lifted?: boolean;
  buttonProps?: React.ComponentProps<"button">;
  children?: React.ReactNode;
}) {
  const over = done >= 1;
  const solid = look === "exam" && !over;
  return (
    <div
      data-pane={id}
      className={cn("group/pane absolute [container-type:size] hover:z-20 has-focus-visible:z-20", lifted && "opacity-30")}
      style={boxStyle(item, hours, place)}
    >
      <div className="relative grid h-full min-h-full grid-rows-[minmax(0,1fr)] group-hover/pane:h-auto group-hover/pane:grid-rows-[auto] group-has-focus-visible/pane:h-auto group-has-focus-visible/pane:grid-rows-[auto]">
        <button
          type="button"
          onClick={(event) => onOpen(event.currentTarget)}
          aria-label={label}
          {...buttonProps}
          className={cn(
            "relative flex min-w-0 flex-col justify-center overflow-hidden rounded-[0.625rem] px-2.5 text-left text-base leading-[1.125rem] outline-none transition-[background-color,box-shadow] duration-200 *:shrink-0 [@container(max-width:6rem)]:px-1.5 md:text-[0.8125rem] md:leading-4 focus-visible:ring-2 focus-visible:ring-ring",
            "[@container(min-height:3.5rem)]:justify-start [@container(min-height:3.5rem)]:py-2 group-hover/pane:py-1.5 group-has-focus-visible/pane:py-1.5",
            solid
              ? "bg-foreground text-background"
              : "ring-1 ring-inset group-hover/pane:bg-[#3a3a3e] group-hover/pane:text-foreground group-has-focus-visible/pane:bg-[#3a3a3e] group-has-focus-visible/pane:text-foreground",
            !solid && (look === "study" ? "ring-white/35" : "ring-white/14"),
            over ? "text-muted-foreground" : "shadow-[inset_0_1px_0_rgb(255_255_255/0.3)]",
            buttonProps?.className,
          )}
        >
          {/* The frost clears from the top while the time passes. */}
          {!over && !solid && <span aria-hidden className={cn("absolute inset-x-0 bottom-0", look === "study" ? "bg-white/28" : "bg-white/13")} style={{ top: `${done * 100}%` }} />}
          <span className="relative truncate [@container(min-height:4.5rem)]:line-clamp-2 [@container(min-height:4.5rem)]:whitespace-normal group-hover/pane:line-clamp-none group-hover/pane:whitespace-normal group-has-focus-visible/pane:line-clamp-none group-has-focus-visible/pane:whitespace-normal">{title}</span>
          <span className="relative hidden whitespace-nowrap tabular-nums [@container(min-height:2.25rem)]:block group-hover/pane:whitespace-normal group-has-focus-visible/pane:whitespace-normal group-hover/pane:block group-has-focus-visible/pane:block">
            {note && `${note} `}
            {/* Beside another block there is only room for the word. */}
            <span className={cn(note && "[@container(max-width:5.5rem)]:hidden group-hover/pane:inline! group-has-focus-visible/pane:inline!")}>{formatTime(item.startMinute)}</span>
            {look !== "exam" && <span className="hidden group-hover/pane:inline group-has-focus-visible/pane:inline"> to {formatTime(item.endMinute)}</span>}
          </span>
          {more && <span className="relative hidden group-hover/pane:block group-has-focus-visible/pane:block">{more}</span>}
        </button>
        {children}
      </div>
    </div>
  );
}

export function ClassBlock({ item, subject, ...week }: InWeek & { item: ClassData; subject: SubjectOption }) {
  return (
    <Pane {...week} id={item.id} item={item} look="class" title={subject.name} more={item.room} label={`Class, ${subject.name}, ${span(item)}${item.room ? `, ${item.room}` : ""}`} />
  );
}

/** Lighter glass than a class, because it is yours to move. */
export function StudyBlock({ block, subject, lifted, onGrab, ...week }: InWeek & {
  block: StudyBlockData;
  subject: SubjectOption | undefined;
  lifted: boolean;
  onGrab: (event: React.PointerEvent, mode: "move" | "resize") => void;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const isLifted = useRef(false);
  useEffect(() => {
    isLifted.current = lifted;
  }, [lifted]);

  // A browser only lets go of the page scroll through a listener that is not passive, and React's are.
  useEffect(() => {
    const element = button.current!;
    const holdPage = (event: TouchEvent) => {
      if (isLifted.current) event.preventDefault();
    };
    element.addEventListener("touchmove", holdPage, { passive: false });
    return () => element.removeEventListener("touchmove", holdPage);
  }, []);

  return (
    <Pane
      {...week}
      id={block.id}
      item={block}
      look="study"
      title={block.title}
      more={subject && subject.name !== block.title ? subject.name : null}
      lifted={lifted}
      label={`Study block, ${block.title}, ${subject ? `${subject.name}, ` : ""}${formatDay(block.day, { weekday: "long" })}, ${span(block)}`}
      buttonProps={{
        ref: button,
        onPointerDown: (event) => onGrab(event, "move"),
        onContextMenu: (event) => lifted && event.preventDefault(),
        className: "cursor-grab touch-manipulation [-webkit-touch-callout:none]",
      }}
    >
      <div
        data-resize={block.id}
        onPointerDown={(event) => onGrab(event, "resize")}
        className="absolute inset-x-0 -bottom-1 flex h-3 cursor-ns-resize touch-none items-center justify-center max-md:-bottom-2.5 max-md:h-6"
        aria-hidden
      >
        <span className="h-0.5 w-6 rounded-full bg-foreground opacity-0 transition-opacity duration-200 group-hover/pane:opacity-100 max-md:opacity-60" />
      </div>
    </Pane>
  );
}

type TimedExam = ExamData & { startMinute: number };
export const examInterval = ({ id, startMinute }: TimedExam) => ({ id, startMinute, endMinute: Math.min(1440, startMinute + EXAM_LENGTH) });

/** The one solid thing in the week. */
export function ExamBlock({ exam, subject, ...week }: InWeek & { exam: TimedExam; subject: SubjectOption | undefined }) {
  return <Pane {...week} id={exam.id} item={examInterval(exam)} look="exam" title={exam.title} note="Exam" more={exam.room} label={examLabel(exam, subject)} />;
}

/** An exam without a start time lies above the hours. */
export function AllDayExam({ exam, subject, over, onOpen }: { exam: ExamData; subject: SubjectOption | undefined; over: boolean; onOpen: (from: HTMLElement) => void }) {
  return (
    <button
      type="button"
      data-pane={exam.id}
      onClick={(event) => onOpen(event.currentTarget)}
      aria-label={examLabel(exam, subject)}
      className={cn(
        "block w-full truncate rounded-[0.625rem] px-2.5 py-1.5 text-left text-[0.8125rem] leading-4 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background max-md:py-3 max-md:text-base",
        over ? "text-muted-foreground ring-1 ring-white/14 ring-inset" : "bg-foreground text-background",
      )}
    >
      Exam, {exam.title}
    </button>
  );
}

function examLabel(exam: ExamData, subject: SubjectOption | undefined) {
  const parts = ["Exam", exam.title, subject?.name, formatDay(exam.day, { weekday: "long" }), exam.startMinute !== null && formatTime(exam.startMinute), exam.room];
  return parts.filter(Boolean).join(", ");
}
