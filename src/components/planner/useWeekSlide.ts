"use client";
import { useRef } from "react";
import { daysBetween, type Day } from "@/lib/days";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

const WAY = 90;

/** The week leaves to one side as soon as you ask for another, and that one comes in from the other side. */
export function useWeekSlide(monday: Day) {
  const week = useRef<HTMLDivElement>(null);
  const shown = useRef(monday);

  useGSAP(
    () => {
      const direction = Math.sign(daysBetween(shown.current, monday));
      shown.current = monday;
      if (direction === 0 || !window.matchMedia(MOTION_OK).matches) return;
      gsap.fromTo(week.current, { x: direction * WAY, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: "power3.out", overwrite: true, clearProps: "transform,opacity" });
    },
    { dependencies: [monday] },
  );

  const leaveFor = (next: Day) => {
    const direction = Math.sign(daysBetween(monday, next));
    if (direction === 0 || !window.matchMedia(MOTION_OK).matches) return;
    gsap.to(week.current, { x: -direction * WAY, opacity: 0.25, duration: 0.3, ease: "power2.in", overwrite: true });
  };

  return { week, leaveFor };
}
