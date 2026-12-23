"use client";
import { useSyncExternalStore } from "react";
import { lightStep, type Report } from "@/lib/analytics";
import { formatDuration, formatTime } from "@/lib/days";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { Scene } from "./Scene";
import { useMarks } from "./useMarks";

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const hourSpan = (hour: number) => `${formatTime(hour * 60)} to ${formatTime((hour + 1) * 60)}`;

/** From dark to bright in flat steps. */
const LIGHT = ["", "opacity-22", "opacity-45", "opacity-72", "opacity-100"];

/** A phone is taller than wide, so there the wall is a tower: days side by side, hours going down. */
const TOWER = "(max-width: 47.99rem)";
function useTower(): boolean {
  return useSyncExternalStore(
    (listener) => {
      const query = window.matchMedia(TOWER);
      query.addEventListener("change", listener);
      return () => query.removeEventListener("change", listener);
    },
    () => window.matchMedia(TOWER).matches,
    () => false,
  );
}

/** When you focus, as a building at night: a floor for each weekday, a window for each hour. */
export function HourWall({ data }: { data: Report["hours"] }) {
  const { hours, minutes, title } = data;
  const tower = useTower();
  const rows = tower ? hours.length : 7;
  const columns = tower ? 7 : hours.length;
  const { root, picked, last, handlers } = useMarks(rows, columns);
  const highest = Math.max(...minutes.flat());
  const placeOf = (mark: number) => {
    const [row, column] = [Math.floor(mark / columns), mark % columns];
    return tower ? { day: column, hour: hours[row] } : { day: row, hour: hours[column] };
  };
  const shown = placeOf(last);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        // People come home hour by hour. Some lights need a second try.
        const evening = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top 70%", once: true } });
        gsap.utils.toArray<HTMLElement>("[data-lamp]").forEach((lamp, i) => {
          const at = (Number(lamp.dataset.lamp) - hours[0]) * (1.1 / hours.length) + ((i * 7919) % 13) * 0.022;
          evening.fromTo(lamp, { opacity: 0 }, { keyframes: { opacity: [0, 1, 0.15, 1], easeEach: "none" }, duration: 0.34 }, at);
        });
      });
    },
    { scope: root, dependencies: [minutes, tower], revertOnUpdate: true },
  );

  const end = "text-sm text-muted-foreground transition-opacity duration-200 motion-reduce:transition-none";
  const ends = cn(end, picked !== null && "opacity-0");
  const [firstHour, lastHour] = [`${hours[0]}:00`, `${hours[hours.length - 1] + 1}:00`];
  return (
    <Scene
      id="hours"
      title={title}
      reads={picked !== null}
      reading={{ value: formatDuration(minutes[shown.day][shown.hour]), label: `${WEEKDAYS[shown.day]}, ${hourSpan(shown.hour)}`, detail: "" }}
    >
      <div className="mt-10 grid flex-1 grid-cols-[auto_1fr] grid-rows-[1fr_auto] gap-x-4 gap-y-3 md:gap-x-6">
        <div className={cn(ends, "flex flex-col justify-between py-1")} aria-hidden>
          <span>{tower ? firstHour : "Mon"}</span>
          <span>{tower ? lastHour : "Sun"}</span>
        </div>
        <div
          ref={root}
          role="group"
          aria-label="Focus time by weekday and hour, use the arrow keys to read each hour"
          className="grid min-h-72 touch-pan-y"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
          {...handlers}
        >
          {Array.from({ length: rows * columns }, (_, mark) => {
            const { day, hour } = placeOf(mark);
            const step = lightStep(minutes[day][hour], highest);
            return (
              <button
                key={`${day}-${hour}`}
                type="button"
                data-mark={mark}
                data-step={step}
                aria-label={`${WEEKDAYS[day]}, ${hourSpan(hour)}: ${formatDuration(minutes[day][hour])}`}
                tabIndex={mark === last ? 0 : -1}
                className="group cursor-default p-[3px] outline-none md:p-[5px]"
              >
                <span
                  className={cn(
                    "relative block size-full overflow-hidden rounded-[3px] bg-white/[0.07] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)] transition-[opacity,scale] duration-200 ease-out motion-reduce:transition-none",
                    picked !== null && (picked === mark ? "scale-116 outline-2 outline-offset-3 outline-foreground" : "opacity-45"),
                  )}
                >
                  {step > 0 && (
                    <span className={cn("absolute inset-0", LIGHT[step])}>
                      <span data-lamp={hour} className="absolute inset-0 bg-foreground" />
                    </span>
                  )}
                  {/* The bars of the window. */}
                  <span className={cn("absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2", step > 0 ? "bg-black/55" : "bg-white/10")} />
                  <span className={cn("absolute inset-x-0 top-[36%] h-[2px]", step > 0 ? "bg-black/55" : "bg-white/10")} />
                </span>
              </button>
            );
          })}
        </div>
        <div className={cn(ends, "col-start-2 flex justify-between")} aria-hidden>
          <span>{tower ? "Mon" : firstHour}</span>
          <span>{tower ? "Sun" : lastHour}</span>
        </div>
      </div>
    </Scene>
  );
}
