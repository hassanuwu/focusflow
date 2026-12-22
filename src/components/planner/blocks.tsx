"use client";
import { useEffect, useRef } from "react";
import { SubjectDot } from "@/components/common/SubjectDot";
import { formatDay, formatTime } from "@/lib/days";
import { subjectColor } from "@/lib/subject-colors";
import { cn } from "@/lib/utils";
import { SHORTEST_DRAWN, type Place } from "@/lib/week-layout";
import type { ClassData, ExamData, StudyBlockData, SubjectOption } from "./types";

/** Exams have no end time. They are drawn this long. */
export const EXAM_LENGTH = 60;

const span = (item: { startMinute: number; endMinute: number }) => `${formatTime(item.startMinute)} to ${formatTime(item.endMinute)}`;
const button = "flex size-full flex-col overflow-hidden rounded-md px-2 text-left text-xs leading-4 outline-none *:shrink-0 focus-visible:ring-3 focus-visible:ring-ring/60";

/** How many lines of text fit. Lines that do not fit are left out, not cut in half. */
const linesIn = (item: { startMinute: number; endMinute: number }) => Math.floor((item.endMinute - item.startMinute - 8) / 16);
const padding = (item: { startMinute: number; endMinute: number }) => (linesIn(item) < 2 ? "py-0.5" : "py-1");

type BoxProps = { startMinute: number; endMinute: number; firstMinute: number; place: Place };

function boxStyle({ startMinute, endMinute, firstMinute, place }: BoxProps): React.CSSProperties {
  return {
    top: startMinute - firstMinute + 1,
    height: Math.max(endMinute - startMinute, SHORTEST_DRAWN) - 2,
    left: `calc(${(place.column / place.columns) * 100}% + 2px)`,
    width: `calc(${100 / place.columns}% - 4px)`,
  };
}

/** Quiet and solid: it is there every week. */
export function ClassBlock({ item, subject, firstMinute, place, onOpen }: {
  item: ClassData; subject: SubjectOption; firstMinute: number; place: Place; onOpen: (from: HTMLElement) => void;
}) {
  return (
    <div className="absolute" style={boxStyle({ ...item, firstMinute, place })}>
      <button
        type="button"
        onClick={(event) => onOpen(event.currentTarget)}
        aria-label={`Class, ${subject.name}, ${span(item)}${item.room ? `, ${item.room}` : ""}`}
        className={cn(button, padding(item), "transition-[filter] hover:brightness-97 dark:hover:brightness-115")}
        style={{ background: `color-mix(in oklab, ${subjectColor(subject.color)} 20%, var(--card))` }}
      >
        <span className="truncate font-medium">{subject.name}</span>
        {linesIn(item) >= 2 && <span className="truncate tabular-nums">{place.columns > 1 ? formatTime(item.startMinute) : span(item)}</span>}
        {item.room && linesIn(item) >= 3 && <span className="truncate">{item.room}</span>}
      </button>
    </div>
  );
}

function StudyText({ block, subject, narrow }: { block: StudyBlockData; subject: SubjectOption | undefined; narrow: boolean }) {
  const lines = linesIn(block);
  return (
    <>
      <span className={cn("font-medium", lines >= 3 ? "line-clamp-2" : "truncate")}>
        <SubjectDot color={subject?.color} className="mr-1.5 mb-px" />
        {block.title}
      </span>
      {lines >= 2 && <span className="truncate tabular-nums">{narrow ? formatTime(block.startMinute) : span(block)}</span>}
    </>
  );
}

const studyLook = "border border-dashed border-lavender/70 bg-lavender-soft";

/** Planned, not fixed: a dashed edge, and it can be dragged. */
export function StudyBlock({ block, subject, firstMinute, place, lifted, onOpen, onGrab }: {
  block: StudyBlockData;
  subject: SubjectOption | undefined;
  firstMinute: number;
  place: Place;
  lifted: boolean;
  onOpen: (from: HTMLElement) => void;
  onGrab: (event: React.PointerEvent, mode: "move" | "resize") => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const isLifted = useRef(false);
  useEffect(() => {
    isLifted.current = lifted;
  }, [lifted]);

  // A browser only lets go of the page scroll through a listener that is not passive, and React's are.
  useEffect(() => {
    const element = box.current!;
    const holdPage = (event: TouchEvent) => {
      if (isLifted.current) event.preventDefault();
    };
    element.addEventListener("touchmove", holdPage, { passive: false });
    return () => element.removeEventListener("touchmove", holdPage);
  }, []);

  return (
    <div ref={box} className={cn("group absolute", lifted && "opacity-40")} style={boxStyle({ ...block, firstMinute, place })}>
      <button
        type="button"
        data-block={block.id}
        onClick={(event) => onOpen(event.currentTarget)}
        onPointerDown={(event) => onGrab(event, "move")}
        onContextMenu={(event) => lifted && event.preventDefault()}
        aria-label={`Study block, ${block.title}, ${subject ? `${subject.name}, ` : ""}${formatDay(block.day, { weekday: "long" })}, ${span(block)}`}
        className={cn(button, padding(block), studyLook, "cursor-grab touch-manipulation [-webkit-touch-callout:none] hover:border-lavender")}
      >
        <StudyText block={block} subject={subject} narrow={place.columns > 1} />
      </button>
      <div
        data-resize={block.id}
        onPointerDown={(event) => onGrab(event, "resize")}
        className="absolute inset-x-0 -bottom-1 flex h-3 cursor-ns-resize touch-none items-center justify-center max-md:-bottom-2 max-md:h-5"
        aria-hidden
      >
        <span className="h-0.5 w-5 rounded-full bg-lavender opacity-0 transition-opacity group-hover:opacity-100 max-md:opacity-70" />
      </div>
    </div>
  );
}

/** Where a dragged block will land. */
export function StudyPreview({ block, subject, firstMinute }: { block: StudyBlockData; subject: SubjectOption | undefined; firstMinute: number }) {
  return (
    <div className="pointer-events-none absolute z-10" style={boxStyle({ ...block, firstMinute, place: { column: 0, columns: 1 } })}>
      <div className={cn(button, padding(block), studyLook, "border-solid border-lavender shadow-lg")}>
        <StudyText block={block} subject={subject} narrow={false} />
      </div>
    </div>
  );
}

const examLook = "bg-foreground text-background transition-opacity hover:opacity-90";

/** The strongest thing in the week. */
export function ExamBlock({ exam, subject, firstMinute, place, onOpen }: {
  exam: ExamData & { startMinute: number }; subject: SubjectOption | undefined; firstMinute: number; place: Place; onOpen: (from: HTMLElement) => void;
}) {
  return (
    <div className="absolute" style={boxStyle({ startMinute: exam.startMinute, endMinute: exam.startMinute + EXAM_LENGTH, firstMinute, place })}>
      <button type="button" onClick={(event) => onOpen(event.currentTarget)} aria-label={examLabel(exam, subject)} className={cn(button, "py-1", examLook)}>
        <span className="line-clamp-2 font-medium">Exam: {exam.title}</span>
        <span className="truncate tabular-nums">{[formatTime(exam.startMinute), exam.room].filter(Boolean).join(", ")}</span>
      </button>
    </div>
  );
}

/** An exam without a start time sits above the hours. */
export function AllDayExam({ exam, subject, onOpen }: { exam: ExamData; subject: SubjectOption | undefined; onOpen: (from: HTMLElement) => void }) {
  return (
    <button type="button" onClick={(event) => onOpen(event.currentTarget)} aria-label={examLabel(exam, subject)} className={cn(button, examLook, "h-auto py-1 max-md:py-3")}>
      <span className="truncate font-medium">Exam: {exam.title}</span>
    </button>
  );
}

function examLabel(exam: ExamData, subject: SubjectOption | undefined) {
  const parts = ["Exam", exam.title, subject?.name, formatDay(exam.day, { weekday: "long" }), exam.startMinute !== null && formatTime(exam.startMinute), exam.room];
  return parts.filter(Boolean).join(", ");
}
