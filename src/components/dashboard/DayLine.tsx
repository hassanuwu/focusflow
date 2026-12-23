"use client";
import { useRef } from "react";
import { formatTime } from "@/lib/days";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

export type DayItem = {
  id: string;
  kind: "class" | "study" | "exam";
  title: string;
  startMinute: number;
  endMinute: number;
};
export type FocusMark = { startMinute: number; endMinute: number };

/** Today as one strip of glass. What is ahead is frosted, what is over is clear, focus time is solid light. */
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
  const share = (minute: number) => (Math.min(Math.max(minute - startMinute, 0), span) / span) * 100;
  const place = (from: number, to: number) => ({ left: `${share(from)}%`, width: `${share(to) - share(from)}%` });
  const current = items.find((item) => item.startMinute <= nowMinute && nowMinute < item.endMinute);
  const next = items.find((item) => item.startMinute > nowMinute);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
        const add = (selector: string, from: gsap.TweenVars, at: number) => {
          const found = gsap.utils.toArray(selector, root.current);
          if (found.length > 0) timeline.from(found, from, at);
        };
        add("[data-item]", { yPercent: 60, autoAlpha: 0, duration: 0.6, stagger: 0.07 }, 0.1);
        add("[data-now]", { left: "0%", duration: 1.4, ease: "power3.inOut" }, 0);
        add("[data-focus]", { scaleX: 0, transformOrigin: "left", duration: 0.6, stagger: 0.12 }, 0.9);
      });
    },
    { scope: root },
  );

  return (
    <section aria-label="Your day" ref={root}>
      <div className="glass relative h-20 rounded-[1.25rem]">
        <ol className="absolute inset-x-2 inset-y-2">
          {items.map((item) => (
            <li
              key={`${item.kind}-${item.id}`}
              data-item
              title={`${item.title}, ${formatTime(item.startMinute)} to ${formatTime(item.endMinute)}`}
              className="absolute inset-y-0 px-px"
              style={place(item.startMinute, item.endMinute)}
            >
              <div
                className={cn(
                  "flex h-full flex-col justify-center overflow-hidden rounded-xl text-xs leading-tight sm:px-1.5 lg:px-2",
                  item.endMinute <= nowMinute ? "text-muted-foreground ring-1 ring-white/12 ring-inset" : item.kind === "exam" ? "bg-foreground text-background" : "bg-white/16",
                )}
              >
                <span className="truncate max-sm:sr-only">{item.title}</span>
                <span className="truncate tabular-nums max-sm:sr-only">
                  {formatTime(item.startMinute)}
                  <span className="sr-only"> to {formatTime(item.endMinute)}</span>
                </span>
              </div>
            </li>
          ))}
        </ol>
        <div className="pointer-events-none absolute inset-x-2 inset-y-0" aria-hidden>
          {focus.map((mark) => (
            <span key={mark.startMinute} data-focus className="absolute bottom-0.5 h-1 rounded-full bg-foreground" style={place(mark.startMinute, mark.endMinute)} />
          ))}
          {nowMinute >= startMinute && nowMinute <= endMinute && (
            <span data-now className="absolute -inset-y-2 w-0.5 -translate-x-1/2 rounded-full bg-foreground" style={{ left: `${share(nowMinute)}%` }} />
          )}
        </div>
      </div>
      <p className="mt-4 text-center text-sm">
        {current && <>{current.title} until {formatTime(current.endMinute)}. </>}
        {next ? <>{next.title} at {formatTime(next.startMinute)}.</> : !current && "Nothing else is planned today."}
      </p>
    </section>
  );
}
