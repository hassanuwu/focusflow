"use client";
import { useEffect } from "react";

const IDLE_MS = 2600;

/** While on, everything marked "quiet" fades out until you move, touch or press a key. */
export function useQuiet(on: boolean) {
  useEffect(() => {
    const page = document.documentElement;
    if (!on) return;
    let timeout: ReturnType<typeof setTimeout>;
    const hide = () => {
      page.dataset.quiet = "";
    };
    const wake = () => {
      delete page.dataset.quiet;
      clearTimeout(timeout);
      timeout = setTimeout(hide, IDLE_MS);
    };
    // Give the controls a moment before they leave.
    timeout = setTimeout(hide, IDLE_MS / 2);
    const events = ["pointermove", "pointerdown", "keydown", "wheel"] as const;
    for (const event of events) window.addEventListener(event, wake, { passive: true });
    return () => {
      clearTimeout(timeout);
      delete page.dataset.quiet;
      for (const event of events) window.removeEventListener(event, wake);
    };
  }, [on]);
}
