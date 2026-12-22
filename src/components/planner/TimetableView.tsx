"use client";
import { SubjectDot } from "@/components/common/SubjectDot";
import { formatTime } from "@/lib/days";
import type { ClassData, SubjectOption } from "./types";
import { WEEKDAYS } from "./weekdays";
import "./print.css";

type Props = { classes: ClassData[]; subjects: SubjectOption[]; onOpen: (item: ClassData, from: HTMLElement) => void };

/** The weekly classes only: a table on wide screens and paper, a list by day on phones. */
export function TimetableView({ classes, subjects, onOpen }: Props) {
  const subjectOf = (id: string) => subjects.find((subject) => subject.id === id)!;
  const hasClass = (weekday: number) => classes.some((item) => item.weekday === weekday);
  // School days always show, the weekend only when it is used.
  const days = WEEKDAYS.filter(({ weekday }) => (weekday >= 1 && weekday <= 5) || hasClass(weekday));
  const starts = [...new Set(classes.map((item) => item.startMinute))].sort((a, b) => a - b);

  const entry = (item: ClassData) => (
    <button
      key={item.id}
      type="button"
      onClick={(event) => onOpen(item, event.currentTarget)}
      className="-mx-2 block w-[calc(100%+1rem)] rounded-lg px-2 py-1.5 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="flex items-baseline gap-1.5 font-medium">
        <SubjectDot color={subjectOf(item.subjectId).color} className="[print-color-adjust:exact]" />
        {subjectOf(item.subjectId).name}
      </span>
      <span className="block text-muted-foreground tabular-nums">
        {formatTime(item.startMinute)} to {formatTime(item.endMinute)}
      </span>
      {item.room && <span className="block text-muted-foreground">{item.room}</span>}
    </button>
  );

  return (
    <>
      <table className="hidden w-full table-fixed border-collapse text-left md:table print:table">
        <caption className="sr-only">Weekly timetable</caption>
        <thead>
          <tr className="border-b border-input text-sm">
            <th scope="col" className="w-16 pb-2 font-normal text-muted-foreground">
              Start
            </th>
            {days.map((day) => (
              <th key={day.weekday} scope="col" className="px-3 pb-2 font-medium">
                {day.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {starts.map((start) => (
            <tr key={start} className="break-inside-avoid border-b align-top">
              <th scope="row" className="py-3.5 text-sm font-normal text-muted-foreground tabular-nums">
                {formatTime(start)}
              </th>
              {days.map((day) => (
                <td key={day.weekday} className="px-3 py-2">
                  {classes.filter((item) => item.weekday === day.weekday && item.startMinute === start).map(entry)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="divide-y border-t md:hidden print:hidden">
        {days.filter((day) => hasClass(day.weekday)).map((day) => (
          <section key={day.weekday} className="grid grid-cols-[6.5rem_1fr] py-3">
            <h2 className="py-1.5 text-sm font-medium">{day.name}</h2>
            <div>{classes.filter((item) => item.weekday === day.weekday).map(entry)}</div>
          </section>
        ))}
      </div>
    </>
  );
}
