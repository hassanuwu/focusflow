"use client";
import { useRef } from "react";
import { formatTime } from "@/lib/days";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { subjectColor } from "@/lib/subject-colors";
import { cn } from "@/lib/utils";

export type DayItem = {
  id: string;
  kind: "class" | "study" | "exam";
  title: string;
  color: string | null;
  startMinute: number;
  endMinute: number;
};
export type FocusMark = { startMinute: number; endMinute: number };

/** Today as one line: classes and planned study on it, finished focus time in mint under it. */
export function DayLine({
  items, focus, nowMinute, startMinute, endMinute,
}: {
  items: DayItem[];
  focus: FocusMark[];
  nowMinute: number;
  startMinute: number;
  endMinute: number;
}) {
  const root = useRef<HTMLDivElement>(null);
  const span = endMinute - startMinute;
  const at = (minute: number) => `${(Math.min(Math.max(minute - startMinute, 0), span) / span) * 100}%`;
  const width = (from: number, to: number) => `${((Math.min(to, endMinute) - Math.max(from, startMinute)) / span) * 100}%`;
  const hours: number[] = [];
  for (let minute = Math.ceil(startMinute / 120) * 120; minute <= endMinute; minute += 120) hours.push(minute);

  const current = items.find((item) => item.startMinute <= nowMinute && nowMinute < item.endMinute);
  const next = items.find((item) => item.startMinute > nowMinute);
  const isNowShown = nowMinute >= startMinute && nowMinute <= endMinute;

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.from("[data-past]", { scaleX: 0, transformOrigin: "left", duration: 0.9, ease: "power3.inOut" });
        const marks = gsap.utils.toArray("[data-focus]", root.current);
        if (marks.length > 0) gsap.from(marks, { scaleX: 0, transformOrigin: "left", duration: 0.4, stagger: 0.05, delay: 0.4 });
      });
    },
    { scope: root },
  );

  return (
    <section aria-label="Your day" ref={root}>
      <p className="text-sm">
        {current ? (
          <>Now: {current.title}, until {formatTime(current.endMinute)}. </>
        ) : null}
        {next ? (
          <>Next: {next.title} at {formatTime(next.startMinute)}.</>
        ) : current ? null : (
          <span className="text-muted-foreground">Nothing else is planned today.</span>
        )}
      </p>
      <div className="relative mt-4 h-24 md:h-28">
        <div className="absolute inset-x-0 top-[4.25rem] h-1 rounded-full bg-border md:top-20" />
        <div data-past className="absolute left-0 top-[4.25rem] h-1 rounded-full bg-muted-foreground/45 md:top-20" style={{ width: at(nowMinute) }} />
        <ol>
          {items.map((item) => (
            <li
              key={`${item.kind}-${item.id}`}
              className={cn(
                "absolute top-3 flex h-12 flex-col justify-center overflow-hidden rounded-lg text-xs leading-tight md:h-14 md:px-2.5",
                item.kind === "study" && (item.endMinute <= nowMinute ? "bg-lavender-soft/50" : "bg-lavender-soft"),
                item.kind === "exam" && (item.endMinute <= nowMinute ? "bg-muted" : "bg-foreground text-background"),
                item.endMinute <= nowMinute && "text-muted-foreground",
              )}
              style={{
                left: at(item.startMinute),
                width: `calc(${width(item.startMinute, item.endMinute)} - 2px)`,
                background: item.kind === "class" ? `color-mix(in oklab, ${subjectColor(item.color)} ${item.endMinute <= nowMinute ? 9 : 24}%, var(--card))` : undefined,
              }}
              title={`${item.title}, ${formatTime(item.startMinute)} to ${formatTime(item.endMinute)}`}
            >
              <span className="truncate font-medium max-md:sr-only">{item.title}</span>
              <span className="truncate max-md:sr-only">
                {formatTime(item.startMinute)}
                <span className="sr-only"> to {formatTime(item.endMinute)}</span>
              </span>
            </li>
          ))}
        </ol>
        {focus.map((mark) => (
          <span
            key={mark.startMinute}
            data-focus
            className="absolute top-[4.25rem] h-1 rounded-full bg-mint md:top-20"
            style={{ left: at(mark.startMinute), width: width(mark.startMinute, mark.endMinute) }}
            aria-hidden
          />
        ))}
        {isNowShown && (
          <span className="absolute top-0 bottom-4 w-0.5 -translate-x-1/2 rounded-full bg-foreground md:bottom-5" style={{ left: at(nowMinute) }} aria-hidden />
        )}
        {hours.map((minute, i) => (
          <span
            key={minute}
            className={cn("absolute bottom-0 -translate-x-1/2 text-xs text-muted-foreground tabular-nums first-of-type:translate-x-0", i % 2 === 1 && "max-md:hidden", minute === startMinute && "translate-x-0", minute === endMinute && "-translate-x-full")}
            style={{ left: at(minute) }}
            aria-hidden
          >
            {formatTime(minute)}
          </span>
        ))}
      </div>
    </section>
  );
}
