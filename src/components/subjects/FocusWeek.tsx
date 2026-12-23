"use client";
import { useRef, useState } from "react";
import { formatDay, formatDuration, type Day } from "@/lib/days";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { litPanes } from "@/lib/subject-view";
import { cn } from "@/lib/utils";

const FLOORS = 4;

/** Focus time from Monday to Sunday: every session is a window with its light on. */
export function FocusWeek({ week, today }: { week: { day: Day; minutes: number }[]; today: Day }) {
  const root = useRef<HTMLDivElement>(null);
  const [reached, setReached] = useState<number | null>(null);
  const [stop, setStop] = useState(week.findIndex(({ day }) => day === today));
  const total = week.reduce((sum, { minutes }) => sum + minutes, 0);
  const floors = Math.max(FLOORS, ...week.map(({ minutes }) => litPanes(minutes)));
  const shown = reached === null ? null : week[reached];

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const lit = gsap.utils.toArray("[data-lit=true]", root.current);
        if (lit.length > 0) gsap.from(lit, { opacity: 0.12, duration: 0.3, stagger: { each: 0.12, from: "random" }, delay: 0.5 });
      });
    },
    { scope: root },
  );

  const walk = (event: React.KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    root.current?.querySelectorAll("button")[Math.min(6, Math.max(0, stop + step))].focus();
  };

  return (
    <section aria-label="Focus this week" ref={root} onKeyDown={walk}>
      <div className="flex w-fit" onPointerLeave={() => setReached(null)}>
        {week.map(({ day, minutes }, i) => (
          <button
            key={day}
            type="button"
            tabIndex={i === stop ? 0 : -1}
            aria-label={`${formatDay(day, { weekday: "long" })}, ${formatDuration(minutes)}`}
            aria-current={day === today ? "date" : undefined}
            onPointerEnter={() => setReached(i)}
            onFocus={() => { setReached(i); setStop(i); }}
            onBlur={() => setReached(null)}
            className={cn(
              "flex min-w-10 flex-col-reverse items-center gap-1.5 rounded-lg py-1.5 outline-none transition-opacity duration-200 focus-visible:ring-2 focus-visible:ring-ring",
              i === 0 && "-ml-3",
              reached !== null && reached !== i && "opacity-40",
            )}
          >
            {Array.from({ length: floors }, (_, floor) => (
              <span key={floor} data-lit={floor < litPanes(minutes)} className={cn("h-5 w-3.5 rounded-[3px]", floor < litPanes(minutes) ? "bg-foreground" : "bg-pane")} />
            ))}
          </button>
        ))}
      </div>
      <p className="mt-3 text-muted-foreground tabular-nums" aria-hidden={shown !== null}>
        {shown ? `${shown.minutes === 0 ? "No focus" : formatDuration(shown.minutes)} on ${formatDay(shown.day, { weekday: "long" })}` : `${formatDuration(total)} this week`}
      </p>
    </section>
  );
}
