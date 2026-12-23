"use client";
import { useEffect } from "react";

const IDLE_MS = 2600;

/** For things around the text. They leave while you write or read, and come back when you move or tab to them. */
export const AROUND_TEXT =
  "transition-opacity duration-500 [html[data-quiet]_&:not(:has(:focus-visible,[data-state=open]))]:opacity-0";

/** Typing hides everything around the text at once, resting hides it after a moment. */
export function useStill() {
  useEffect(() => {
    const page = document.documentElement;
    let timeout: number;
    const rest = () => {
      window.clearTimeout(timeout);
      page.dataset.quiet = "";
    };
    const wake = () => {
      window.clearTimeout(timeout);
      delete page.dataset.quiet;
      timeout = window.setTimeout(rest, IDLE_MS);
    };
    const onKey = (event: KeyboardEvent) => {
      const writing = (event.target as HTMLElement).matches("textarea") && event.key !== "Tab" && event.key !== "Escape";
      if (writing) rest();
      else wake();
    };
    wake();
    const moves = ["pointermove", "pointerdown", "wheel"] as const;
    for (const move of moves) window.addEventListener(move, wake, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timeout);
      delete page.dataset.quiet;
      for (const move of moves) window.removeEventListener(move, wake);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
}
