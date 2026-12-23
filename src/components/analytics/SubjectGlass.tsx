"use client";
import type { Report } from "@/lib/analytics";
import { formatDuration } from "@/lib/days";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { Scene } from "./Scene";
import { useMarks } from "./useMarks";

/** Focus time by subject: one long sheet of glass, cut in proportion. The piece you choose makes room for itself. */
export function SubjectGlass({ data }: { data: Report["subjects"] }) {
  const { totals, title } = data;
  const { root, picked, last, handlers } = useMarks(1, totals.length);
  const all = totals.reduce((sum, subject) => sum + subject.minutes, 0);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const cut = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top 70%", once: true } });
        cut
          .from("[data-sheet]", { clipPath: "inset(0% 100% 0% 0% round 2rem)", duration: 1, ease: "power3.inOut" })
          .from("[data-piece]", { borderRadius: 0, margin: 0, duration: 0.7, ease: "back.out(3)", stagger: 0.06 }, 0.75)
          .from("[data-words]", { yPercent: 60, opacity: 0, duration: 0.5, stagger: 0.06 }, 0.9);
      });
    },
    { scope: root, dependencies: [totals], revertOnUpdate: true },
  );

  return (
    <Scene id="subjects" title={title}>
      <div
        ref={root}
        role="group"
        aria-label="Focus time by subject, use the arrow keys to read each one"
        className="mt-10 flex min-h-96 flex-1 touch-pan-y md:mt-auto md:mb-8 md:h-[clamp(11rem,32svh,20rem)] md:min-h-0 md:flex-none"
        {...handlers}
      >
        <div data-sheet className="glass flex min-w-0 flex-1 overflow-hidden rounded-[2rem] max-md:flex-col">
          {totals.map((subject, i) => {
            // The answer to the sentence is lit until you choose another one.
            const lit = picked === null ? i === 0 : picked === i;
            const share = subject.minutes / all;
            return (
              <button
                key={subject.name}
                type="button"
                data-mark={i}
                aria-label={`${subject.name}: ${formatDuration(subject.minutes)}`}
                tabIndex={i === last ? 0 : -1}
                style={{ flexGrow: picked === i ? Math.max(share * 1.5, 0.45) : share }}
                className="flex min-h-10 min-w-3 basis-0 cursor-default outline-none transition-[flex-grow] duration-700 ease-[cubic-bezier(0.3,1.35,0.4,1)] motion-reduce:transition-none"
              >
                <span
                  data-piece
                  className={cn(
                    "@container m-0.5 flex min-w-0 flex-1 flex-col justify-end overflow-hidden rounded-md text-left transition-[background-color,color] duration-400 motion-reduce:transition-none",
                    lit ? "bg-foreground text-background" : "bg-white/12 text-foreground",
                  )}
                >
                  <span data-words className="block px-5 py-2.5 max-md:flex max-md:items-baseline max-md:justify-between md:px-6 md:py-5 @max-[4.5rem]:px-2">
                    <span className="block truncate text-base md:text-lg">{subject.name}</span>
                    <span
                      className={cn(
                        "block shrink-0 overflow-hidden text-[2.5rem] leading-none font-extralight tracking-[-0.04em] whitespace-nowrap tabular-nums transition-[max-height,opacity] duration-500 md:text-[clamp(3rem,6vw,5.5rem)] motion-reduce:transition-none",
                        picked === i ? "max-h-28 opacity-100" : "max-h-0 opacity-0",
                      )}
                    >
                      {formatDuration(subject.minutes)}
                    </span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </Scene>
  );
}
