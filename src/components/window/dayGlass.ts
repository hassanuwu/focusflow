"use client";
import { useEffect, useSyncExternalStore } from "react";

// How much of today's focus goal is done, 0 to 1. The Today page sets it and the window shows it.
let share = 0;
const listeners = new Set<() => void>();
function set(next: number) {
  share = next;
  listeners.forEach((listener) => listener());
}

export function useDayShare(): number {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => share,
    () => 0,
  );
}

const FOG_AFTER = 120;

/** On the page that knows: clears the glass as far as today's goal is reached.
 *  Scrolling down fogs it again, so text never lies on lit windows. */
export function DayGlass({ done }: { done: number }) {
  useEffect(() => {
    const update = () => {
      const next = window.scrollY > FOG_AFTER ? 0 : done;
      if (next !== share) set(next);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      set(0);
    };
  }, [done]);
  return null;
}
