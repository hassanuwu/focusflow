"use client";
import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

const CURVE = "M0 115C110 115 150 62 270 62S430 138 560 138 720 72 850 72 1010 128 1110 128 1240 92 1300 92";

// along: how far down the line the moment sits, 0 to 1.
const MOMENTS = [
  { along: 0.2, time: "9:00", text: "Calculus", above: true },
  { along: 0.43, time: "13:00", text: "History", above: false },
  { along: 0.66, time: "16:00", text: "Practice integrals", above: true },
  { along: 0.86, time: "19:30", text: "Read chapter 11", above: false },
];

/** A school day as one line. It runs once: planned lavender turns into finished mint. */
export function DayCurve() {
  const root = useRef<SVGSVGElement>(null);
  const done = useRef<SVGPathElement>(null);
  const now = useRef<SVGCircleElement>(null);

  useGSAP(
    () => {
      const path = done.current!;
      const length = path.getTotalLength();
      const labels = gsap.utils.toArray<SVGGElement>("[data-moment]", root.current);
      const place = (progress: number) => {
        const point = path.getPointAtLength(length * progress);
        now.current!.setAttribute("cx", String(point.x));
        now.current!.setAttribute("cy", String(point.y));
        path.style.strokeDashoffset = String(1 - progress);
        labels.forEach((label, i) => label.classList.toggle("is-done", progress >= MOMENTS[i].along));
      };
      labels.forEach((label, i) => {
        const point = path.getPointAtLength(length * MOMENTS[i].along);
        label.setAttribute("transform", `translate(${point.x} ${point.y})`);
        label.style.visibility = "visible";
      });

      place(0.66);
      gsap.matchMedia().add(MOTION_OK, () => {
        const day = { progress: 0 };
        gsap.to(day, { progress: 0.66, duration: 3.2, ease: "power2.inOut", onUpdate: () => place(day.progress) });
      });
    },
    { scope: root },
  );

  return (
    <svg ref={root} viewBox="0 0 1300 205" className="block w-full min-w-[56rem] overflow-visible max-md:-translate-x-[21rem]" aria-hidden>
      <path d={CURVE} fill="none" stroke="#b5a9fb" strokeWidth="5" strokeLinecap="round" />
      <path ref={done} d={CURVE} pathLength={1} fill="none" stroke="#7fdcb8" strokeWidth="5" strokeDasharray="1" strokeDashoffset="1" />
      {MOMENTS.map(({ time, text, above }) => (
        <g key={time} data-moment className="invisible fill-[#a3abc9] transition-[fill] duration-500 [&.is-done]:fill-[#eceefa]">
          <circle r="5" className="fill-navy stroke-[#eceefa]" strokeWidth="2.5" />
          <text y={above ? -44 : 40} textAnchor="middle" fontSize="19" fontWeight="500">{text}</text>
          <text y={above ? -22 : 62} textAnchor="middle" fontSize="16" className="tabular-nums">{time}</text>
        </g>
      ))}
      <circle ref={now} r="11" fill="#eceefa" />
    </svg>
  );
}
