"use client";
import { useRef } from "react";
import { formatTime } from "@/lib/days";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import type { ClassData, SubjectOption } from "./types";
import { WEEKDAYS } from "./weekdays";
import "./print.css";

/** The weekly classes only, a day beside a day. Made to be read from across the room, and to be printed. */
export function TimetableView({ classes, subjects, today, onOpen }: {
  classes: ClassData[];
  subjects: SubjectOption[];
  /** 0 for Sunday, as in the database. */
  today: number;
  onOpen: (item: ClassData, from: HTMLElement) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const days = WEEKDAYS.map((day) => ({ ...day, classes: classes.filter((item) => item.weekday === day.weekday) })).filter((day) => day.classes.length > 0);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.utils.toArray<HTMLElement>("section", root.current).forEach((day, i) =>
          gsap.from(gsap.utils.toArray("[data-settle]", day), { y: -36, autoAlpha: 0, duration: 0.7, ease: "power3.out", stagger: 0.08, delay: i * 0.09, clearProps: "transform,opacity,visibility" }),
        );
      });
    },
    { scope: root },
  );

  return (
    <div
      ref={root}
      className="grid gap-x-8 gap-y-14 md:mt-16 md:grid-cols-[repeat(var(--days),minmax(0,1fr))] print:mt-10 print:grid-cols-[repeat(var(--days),minmax(0,1fr))]"
      style={{ "--days": days.length } as React.CSSProperties}
    >
      {days.map((day) => (
        <section key={day.weekday} aria-labelledby={`day-${day.weekday}`}>
          <h2 id={`day-${day.weekday}`} data-settle aria-current={day.weekday === today ? "date" : undefined} className={cn(day.weekday !== today && "text-muted-foreground print:text-foreground")}>
            {day.name}
          </h2>
          <ol className="mt-5 space-y-6">
            {day.classes.map((item) => {
              const subject = subjects.find(({ id }) => id === item.subjectId)!;
              return (
                <li key={item.id} data-settle className="break-inside-avoid">
                  <button
                    type="button"
                    onClick={(event) => onOpen(item, event.currentTarget)}
                    className="-mx-3 -my-2 block w-[calc(100%+1.5rem)] rounded-2xl px-3 py-2 text-left outline-none transition-[background-color,scale] duration-200 hover:bg-white/8 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]"
                  >
                    <span className="block text-4xl leading-none font-extralight tracking-[-0.04em] tabular-nums">{formatTime(item.startMinute)}</span>
                    <span className="mt-2 block leading-snug">{subject.name}</span>
                    <span className="block leading-snug text-muted-foreground tabular-nums">
                      {item.room && `${item.room}, `}
                      {item.room ? "until" : "Until"} {formatTime(item.endMinute)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
