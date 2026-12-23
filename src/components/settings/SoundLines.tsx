"use client";
import { useId, useState } from "react";
import { setSound, useSound } from "@/components/focus/sound";
import { setRainSound, useRainSound } from "@/components/window/rainSound";
import { cn } from "@/lib/utils";
import { lineText, valueText } from "./Line";
import { outOfFrost } from "./looks";

/** Kept in this browser, because a phone and a laptop want different sounds. */
export function SoundLines() {
  return (
    <section aria-label="Sound" className={`${outOfFrost} delay-400`}>
      <SoundLine label="Rain while you focus" on={useRainSound()} onChange={setRainSound} />
      <SoundLine label="Soft sound at the end" on={useSound()} onChange={setSound} />
    </section>
  );
}

function SoundLine({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  const id = useId();
  const [turned, setTurned] = useState(false);
  return (
    <div data-line className={cn("group/line flex min-h-13 items-baseline justify-between gap-4 md:min-h-16", lineText)}>
      <label htmlFor={id} className="cursor-pointer py-1.5 text-muted-foreground transition-colors duration-300 group-focus-within/line:text-foreground group-hover/line:text-foreground">
        {label}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => {
          setTurned(true);
          onChange(!on);
        }}
        className={cn(valueText, "min-w-11 active:scale-95")}
      >
        <span key={String(on)} data-old={on ? "Off" : "On"} className={turned ? "roll" : undefined}>
          {on ? "On" : "Off"}
        </span>
      </button>
    </div>
  );
}
