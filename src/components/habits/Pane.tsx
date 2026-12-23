"use client";
import { useRef, useState } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const BARS = (
  <>
    <span className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-black/40" />
    <span className="absolute inset-x-0 top-[36%] h-[2px] bg-black/40" />
  </>
);

/** A frosted pane that is wiped clear when something is done. The wipe has a slanted edge, like a hand across wet glass.
 *  It is a window with bars, or has a day name in it. The name is drawn twice so that it turns dark exactly where the light arrives. */
export function Pane({ done, text, className }: { done: boolean; text?: string; className?: string }) {
  const root = useRef<HTMLSpanElement>(null);
  // GSAP moves the edge after the first picture, so React must not write it again.
  const [start] = useState(done ? 1 : 0);
  const was = useRef(done);

  useGSAP(
    () => {
      if (was.current === done) return;
      was.current = done;
      if (!window.matchMedia(MOTION_OK).matches) {
        gsap.set(root.current, { "--wipe": done ? 1 : 0 });
        return;
      }
      if (done) {
        gsap.to(root.current, { "--wipe": 1, duration: 0.65, ease: "power2.inOut", overwrite: true });
        gsap.fromTo(root.current, { scale: 0.92 }, { scale: 1, duration: 0.9, ease: "elastic.out(1.1, 0.45)" });
      } else {
        gsap.to(root.current, { "--wipe": 0, scale: 1, duration: 0.4, ease: "power2.inOut", overwrite: true });
      }
    },
    { dependencies: [done] },
  );

  return (
    <span ref={root} aria-hidden style={{ "--wipe": start } as React.CSSProperties} className={cn("relative block overflow-hidden rounded-[5px] bg-white/12 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.16),inset_0_1px_0_rgb(255_255_255/0.3)]", className)}>
      {text && <span className="absolute inset-0 grid place-items-center">{text}</span>}
      <span className="pane-clear absolute inset-0 grid place-items-center bg-foreground text-background">{text}</span>
      {!text && BARS}
    </span>
  );
}
