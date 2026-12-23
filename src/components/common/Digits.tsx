"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Numbers that roll when they change. Only the digits that differ move. After "Animate Digits" on 21st.dev. */
export function Digits({ value, className }: { value: string; className?: string }) {
  const [shown, setShown] = useState({ now: value, old: value });
  if (value !== shown.now) setShown({ now: value, old: shown.now });
  const { now, old } = shown;
  return (
    <span className={cn("tabular-nums", className)}>
      {now.split("").map((char, i) => {
        // Counted from the right, so 10:00 turning into 9:59 lines up.
        const place = now.length - i;
        const before = old[old.length - place];
        const changed = before !== undefined && before !== char && /\d/.test(char);
        return (
          <span key={`${place}-${char}`} data-old={changed ? before : undefined} className={changed ? "roll" : undefined}>
            {char}
          </span>
        );
      })}
    </span>
  );
}
