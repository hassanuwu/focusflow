"use client";
import { Check } from "lucide-react";
import { useRef } from "react";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { cn } from "@/lib/utils";

/** The round mark for one habit on one day. */
export function DayTick({ label, done, faint, onToggle }: { label: string; done: boolean; faint?: boolean; onToggle: () => void }) {
  const mark = useRef<HTMLSpanElement>(null);

  const press = () => {
    if (!done && window.matchMedia(MOTION_OK).matches) {
      gsap.fromTo(mark.current, { scale: 0.7 }, { scale: 1, duration: 0.45, ease: "back.out(3)" });
    }
    onToggle();
  };

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={label}
      onClick={press}
      className="group grid size-10 shrink-0 place-items-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span
        ref={mark}
        className={cn(
          "grid size-5 place-items-center rounded-full border-[1.5px] transition-colors",
          done ? "border-foreground bg-foreground text-background" : "group-hover:border-foreground",
          !done && (faint ? "border-input" : "border-muted-foreground/60"),
        )}
      >
        {done && <Check className="size-3" strokeWidth={3} aria-hidden />}
      </span>
    </button>
  );
}
