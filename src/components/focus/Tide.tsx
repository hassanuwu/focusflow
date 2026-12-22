"use client";
import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { msLeft, statusOf, type Timer } from "@/lib/timer";
import { cn } from "@/lib/utils";

/** How much of the line is covered. Focus fills it, the finished session leaves it full, and the break lets it run out. */
function fillAt(timer: Timer, now: number): number {
  if (statusOf(timer) === "ready") return timer.phase === "focus" ? 0 : 1;
  const left = msLeft(timer, now) / (timer.minutes * 60_000);
  return timer.phase === "focus" ? 1 - left : left;
}

/** One line across the whole screen, with the water below it. */
export function Tide({ timer, seconds, children }: { timer: Timer | undefined; seconds: number | null; children: React.ReactNode }) {
  const water = useRef<HTMLDivElement>(null);
  const placed = useRef(false);

  useGSAP(
    () => {
      if (!timer) return;
      const running = statusOf(timer) === "running";
      if (!placed.current || !window.matchMedia(MOTION_OK).matches) {
        gsap.set(water.current, { scaleX: fillAt(timer, Date.now()) });
        placed.current = true;
      } else if (running) {
        // Aim one second ahead and correct on every second, so it glides and cannot drift from the clock.
        gsap.to(water.current, { scaleX: fillAt(timer, Date.now() + 1000), duration: 1, ease: "none", overwrite: true });
      } else {
        gsap.to(water.current, { scaleX: fillAt(timer, Date.now()), duration: 0.45, ease: "power2.inOut", overwrite: true });
      }
    },
    { dependencies: [timer, seconds] },
  );

  return (
    <div className="relative grow">
      <div className="absolute inset-x-0 top-0 h-[3px] bg-white/15" aria-hidden />
      <div
        ref={water}
        data-testid="tide"
        aria-hidden
        className={cn(
          "absolute inset-0 origin-left border-t-[3px] transition-colors duration-450 motion-reduce:transition-none",
          timer === undefined || timer.phase === "focus" ? "border-lavender bg-lavender/20" : "border-mint bg-mint/20",
        )}
        style={{ transform: "scaleX(0)" }}
      />
      <div className="relative h-full">{children}</div>
    </div>
  );
}
