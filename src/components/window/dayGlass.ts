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

/** On the page that knows: clears the glass as far as today's goal is reached. */
export function DayGlass({ done }: { done: number }) {
  useEffect(() => {
    set(done);
    return () => set(0);
  }, [done]);
  return null;
}
