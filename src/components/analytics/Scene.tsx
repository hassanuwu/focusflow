"use client";
import { useRef } from "react";
import { Digits } from "@/components/common/Digits";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

export const SENTENCE = "text-[clamp(2.125rem,5.4vw,4.5rem)] leading-[1.04] font-extralight tracking-[-0.035em]";

export type Reading = { value: string; label: string; detail: string };

/** One graph with the whole screen to itself. The sentence is the answer. While you point at a mark, its numbers take the same place. */
export function Scene({
  id, title, note, reading, reads, children,
}: {
  id: string;
  title: string;
  note?: React.ReactNode;
  /** The mark you point at, or the last one. */
  reading?: Reading;
  reads?: boolean;
  children?: React.ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  // It dims as it leaves, so only one graph is ever lit.
  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.to(stage.current, { opacity: 0, ease: "none", scrollTrigger: { trigger: root.current, start: "bottom 97%", end: "bottom 62%", scrub: true } });
    });
  });

  return (
    <section ref={root} id={id} data-scene aria-labelledby={`${id}-title`} className="flex min-h-svh flex-col pt-20 pb-28 md:pt-28 md:pb-30">
      <div ref={stage} className="flex flex-1 flex-col">
        <div className="relative">
          <div className={cn("transition-opacity duration-200 motion-reduce:transition-none", reads && "opacity-0")}>
            <h2 id={`${id}-title`} className={cn(SENTENCE, "max-w-[24ch] wrap-anywhere")}>{title}</h2>
            {note && <p className="mt-4 text-sm text-muted-foreground">{note}</p>}
          </div>
          {reading && (
            // The marks have the same words in their labels.
            <div aria-hidden data-reading className={cn("pointer-events-none absolute inset-x-0 top-0 transition-opacity duration-200 motion-reduce:transition-none", !reads && "opacity-0")}>
              <p className="-ml-[0.05em] text-[clamp(4rem,10vw,8rem)] leading-[0.9] font-extralight tracking-[-0.05em] whitespace-nowrap">
                <Digits value={reading.value} />
              </p>
              <p className="mt-3 text-sm md:text-base">
                {reading.label}
                <span className="ml-3 text-muted-foreground max-md:mt-0.5 max-md:ml-0 max-md:line-clamp-1">{reading.detail}</span>
              </p>
            </div>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}
