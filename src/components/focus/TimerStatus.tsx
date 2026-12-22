"use client";
import Link from "next/link";
import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { formatClock, statusOf, useSecondsLeft, useTimer } from "@/lib/timer";
import { PHASE_NAMES } from "./names";
import { ON_NAVY } from "./navy";
import { useTimerWatcher } from "./useTimerWatcher";

/** The running focus timer, shown at the bottom of the sidebar. The sidebar is on every page, so the timer is watched from here. */
export function TimerStatus() {
  const timer = useTimer();
  const seconds = useSecondsLeft();
  const line = useRef<HTMLSpanElement>(null);
  const placed = useRef<HTMLSpanElement>(null);
  useTimerWatcher(timer, seconds);

  const shown = timer !== undefined && seconds !== null;
  const left = shown ? seconds / (timer.minutes * 60) : 0;
  const fill = timer?.phase === "focus" ? 1 - left : left;

  useGSAP(
    () => {
      if (!line.current) return;
      if (placed.current === line.current && window.matchMedia(MOTION_OK).matches) gsap.to(line.current, { scaleX: fill, duration: 1, ease: "none", overwrite: true });
      else gsap.set(line.current, { scaleX: fill });
      placed.current = line.current;
    },
    { dependencies: [fill, shown] },
  );

  if (!shown) return null;
  return (
    <Link
      style={ON_NAVY}
      href="/focus"
      className="block rounded-lg px-3 pt-2 pb-3 outline-none transition-colors hover:bg-navy-raised focus-visible:ring-2 focus-visible:ring-lavender"
    >
      <span className="flex items-baseline justify-between text-sm">
        <span className="text-navy-muted">{statusOf(timer) === "paused" ? `${PHASE_NAMES[timer.phase]}, paused` : PHASE_NAMES[timer.phase]}</span>
        <span className="font-medium tabular-nums">{formatClock(seconds)}</span>
      </span>
      <span className="mt-2 block h-0.5 bg-white/15" aria-hidden>
        <span ref={line} className={`block h-full origin-left ${timer.phase === "focus" ? "bg-lavender" : "bg-mint"}`} style={{ transform: "scaleX(0)" }} />
      </span>
    </Link>
  );
}
