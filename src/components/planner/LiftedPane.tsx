"use client";
import { useRef } from "react";
import { Digits } from "@/components/common/Digits";
import { formatTime } from "@/lib/days";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import type { Interval } from "@/lib/study-plan";
import { shareOf, SHORTEST_DRAWN } from "@/lib/week-layout";
import type { StudyBlockData } from "./types";

export const LIFTED_SCALE = 1.06;

/** The block in your hand. It glides from one free place to the next, so you always see where it will land. */
export function LiftedPane({ block, hours, ref }: { block: StudyBlockData; hours: Interval; ref: React.RefObject<HTMLDivElement | null> }) {
  const placed = useRef(false);

  useGSAP(
    () => {
      const air = ref.current!.parentElement!.getBoundingClientRect();
      const column = document.querySelector(`div[data-day="${block.day}"]`)!.getBoundingClientRect();
      const moving = window.matchMedia(MOTION_OK).matches;
      // On a phone the other days are hidden. The block waits where it is while you point at one.
      if (column.width === 0) return void gsap.to(ref.current, { opacity: 0.5, duration: moving ? 0.2 : 0 });

      const top = shareOf(block.startMinute, hours);
      const end = shareOf(Math.max(block.endMinute, block.startMinute + SHORTEST_DRAWN), hours);
      const place = { x: column.left - air.left, y: (top / 100) * air.height, width: column.width, height: ((end - top) / 100) * air.height };
      if (placed.current && moving) {
        gsap.to(ref.current, { ...place, opacity: 1, duration: 0.28, ease: "power3.out" });
      } else {
        gsap.set(ref.current, place);
        if (moving) gsap.to(ref.current, { scale: LIFTED_SCALE, duration: 0.25, ease: "back.out(2.5)" });
      }
      placed.current = true;
    },
    { dependencies: [block.day, block.startMinute, block.endMinute] },
  );

  return (
    <div
      ref={ref}
      data-testid="lifted"
      className="absolute top-0 left-0 flex flex-col justify-center overflow-hidden rounded-[0.625rem] bg-white/25 px-2.5 text-[0.8125rem] leading-4 shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.85),0_24px_40px_rgb(0_0_0/0.55)] backdrop-blur-xl"
      aria-hidden
    >
      <span className="truncate">{block.title}</span>
      <span className="truncate">
        <Digits value={formatTime(block.startMinute)} /> to <Digits value={formatTime(block.endMinute)} />
      </span>
    </div>
  );
}
