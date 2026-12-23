"use client";
import { useRef, useState } from "react";
import { goalText, spanLabel, tubeLevels, type Report, type StudyBucket } from "@/lib/analytics";
import { formatDay, formatDuration } from "@/lib/days";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { Scene } from "./Scene";
import { useMarks } from "./useMarks";

/** The most tubes any range needs. All of them are always there, so a new range can move them instead of drawing again. */
const SLOTS = 30;
/** Just under the bottom, so an empty tube shows no surface. */
const EMPTY = -0.06;

export const bucketName = (bucket: StudyBucket) =>
  bucket.start === bucket.end ? formatDay(bucket.start, { weekday: "long", month: "long", day: "numeric" }) : spanLabel(bucket);

/** Study time as a row of glass tubes. The light in each one stands as high as its minutes, the notch is the goal. */
export function StudyTubes({ report }: { report: Report }) {
  const { buckets, title, note } = report.study;
  const levels = tubeLevels(buckets, report.goalMinutes);
  const { root, picked, last, handlers } = useMarks(1, buckets.length);
  // GSAP moves the tubes after the first picture, so React must not write these again.
  const [first] = useState(() => slotsOf(levels));
  const drawn = useRef(false);

  useGSAP(
    () => {
      const slots = gsap.utils.toArray<HTMLElement>("[data-slot]");
      const lights = gsap.utils.toArray<HTMLElement>("[data-light]");
      const next = slotsOf(levels);
      const shown = next.filter((slot) => slot.grow === 1).length;
      const order = (i: number) => Math.max(0, i - (SLOTS - shown));

      if (!window.matchMedia(MOTION_OK).matches) {
        gsap.set(slots, { flexGrow: (i) => next[i].grow });
        gsap.set(lights, { "--level": (i: number) => next[i].level, "--tilt": 0 });
        return;
      }
      const pour = !drawn.current;
      if (pour) gsap.set(lights, { "--level": EMPTY });
      drawn.current = true;
      const step = 0.75 / shown;
      const wait = pour ? 0.25 : 0.1;
      gsap.to(slots, { flexGrow: (i) => next[i].grow, duration: 0.9, ease: "power3.inOut", overwrite: true });
      gsap.to(lights, { "--level": (i: number) => next[i].level, duration: 1.5, ease: "elastic.out(1, 0.62)", delay: (i: number) => wait + order(i) * step, overwrite: true });
      // The surface leans into the movement and comes to rest.
      gsap.fromTo(lights, { "--tilt": -16 }, { "--tilt": 0, duration: 1.9, ease: "elastic.out(1.2, 0.3)", delay: (i: number) => wait + order(i) * step });
      return () => {
        drawn.current = false;
      };
    },
    { scope: root, dependencies: [report] },
  );

  const shown = buckets[last];
  const goal = goalText(shown, report.goalMinutes);
  const split = shown.subjects.map((subject) => `${subject.name} ${formatDuration(subject.minutes)}`).join(", ");
  return (
    <Scene
      id="time"
      title={title}
      note={note}
      reads={picked !== null}
      reading={{ value: formatDuration(shown.minutes), label: `${bucketName(shown)}, ${goal.charAt(0).toLowerCase()}${goal.slice(1)}`, detail: split }}
    >
      <div
        ref={root}
        role="group"
        aria-label={`Focus time per ${report.range === 90 ? "week" : "day"}, use the arrow keys to read each one`}
        className="mt-10 mb-8 flex min-h-60 flex-1 touch-pan-y"
        {...handlers}
      >
        {first.map((slot, i) => {
          const mark = i - (SLOTS - buckets.length);
          const bucket = buckets[mark];
          const level = levels[mark];
          const isEnd = mark === 0 || mark === buckets.length - 1;
          return (
            <button
              key={i}
              type="button"
              data-slot
              data-mark={bucket && mark}
              disabled={!bucket}
              aria-hidden={!bucket}
              aria-label={bucket && `${bucketName(bucket)}: ${formatDuration(bucket.minutes)}, ${goalText(bucket, report.goalMinutes)}`}
              tabIndex={mark === last ? 0 : -1}
              style={{ flexGrow: slot.grow }}
              className="group relative min-w-0 basis-0 cursor-default outline-none"
            >
              <span
                className={cn(
                  "@container absolute inset-y-0 left-1/2 w-[70%] max-w-18 -translate-x-1/2 transition-[opacity,translate,scale] duration-300 ease-out motion-reduce:transition-none",
                  !bucket && "opacity-0",
                  picked !== null && (picked === mark ? "z-10 -translate-y-3 scale-x-112 scale-y-103" : "opacity-35"),
                )}
              >
                <Tube start={slot.level} notch={level?.notch} reached={level?.reached ?? false} />
                {bucket && isEnd && (
                  <span
                    className={cn(
                      "absolute top-full mt-3 text-sm whitespace-nowrap text-muted-foreground transition-opacity duration-200 motion-reduce:transition-none",
                      mark === 0 ? "left-0" : "right-0",
                      picked !== null && "opacity-0",
                    )}
                  >
                    {mark === 0 ? spanLabel({ start: bucket.start, end: bucket.start }) : report.range === 90 ? "This week" : "Today"}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </Scene>
  );
}

/** The newest day is always in the last slot. */
function slotsOf(levels: { fill: number }[]) {
  return Array.from({ length: SLOTS }, (_, i) => {
    const level = levels[i - (SLOTS - levels.length)];
    return { grow: level ? 1 : 0, level: level && level.fill > 0 ? level.fill : EMPTY };
  });
}

function Tube({ start, notch, reached }: { start: number; notch?: number; reached: boolean }) {
  return (
    <>
      <span className="tube absolute inset-0 overflow-hidden bg-white/[0.07]">
        <span
          data-light
          style={{ "--level": start, "--tilt": 0 } as React.CSSProperties}
          className={cn("tube-light absolute inset-0 transition-[color] duration-700", reached ? "text-foreground" : "text-white/38")}
        >
          <span className="absolute inset-x-0 top-0 h-[120%] bg-current" />
          <span className={cn("tube-surface absolute -inset-x-[4%]", reached ? "bg-white" : "bg-white/50")} />
        </span>
        <span className="absolute top-[14cqw] bottom-[45cqw] left-[14%] w-[7%] rounded-full bg-white/22" />
      </span>
      <span className="tube absolute inset-0 border border-white/22" />
      <span className="tube-rim absolute inset-x-0 top-0 border border-white/45" />
      {notch !== undefined && (
        <span className="absolute inset-x-0 h-0.5" style={{ bottom: `${notch * 100}%` }}>
          <span className={cn("absolute left-0 h-full w-[18%]", reached ? "bg-background/70" : "bg-white/60")} />
          <span className={cn("absolute right-0 h-full w-[18%]", reached ? "bg-background/70" : "bg-white/60")} />
        </span>
      )}
    </>
  );
}
