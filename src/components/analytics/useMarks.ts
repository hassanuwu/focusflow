"use client";
import { useEffect, useRef, useState } from "react";
import { nextMark } from "@/lib/analytics";

/** One mark of a graph at a time: point at it, tap it, slide a finger over it, or walk there with the arrow keys.
 *  Every mark is a button with its number in data-mark. */
export function useMarks(rows: number, columns: number) {
  const root = useRef<HTMLDivElement>(null);
  const count = rows * columns;
  const [picked, setPicked] = useState<number | null>(null);
  // Stays when the pointer leaves, so the text can fade out and Tab comes back to the same place.
  const [last, setLast] = useState(count - 1);

  const pick = (mark: Element | null | undefined) => {
    if (!(mark instanceof HTMLElement) || !root.current?.contains(mark)) return;
    setPicked(Number(mark.dataset.mark));
    setLast(Number(mark.dataset.mark));
  };

  // After a tap the answer stays until you tap somewhere else.
  useEffect(() => {
    if (picked === null) return;
    const clear = (event: PointerEvent) => !root.current?.contains(event.target as Node) && setPicked(null);
    document.addEventListener("pointerdown", clear);
    return () => document.removeEventListener("pointerdown", clear);
  }, [picked]);

  const point = (event: React.PointerEvent) => pick(document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-mark]"));

  return {
    root,
    picked: picked !== null && picked < count ? picked : null,
    last: Math.min(last, count - 1),
    handlers: {
      onPointerDown: point,
      onPointerMove: point,
      onPointerLeave: (event: React.PointerEvent) => event.pointerType === "mouse" && setPicked(null),
      onFocus: (event: React.FocusEvent) => pick(event.target.closest("[data-mark]")),
      onBlur: (event: React.FocusEvent) => !root.current?.contains(event.relatedTarget) && setPicked(null),
      onKeyDown: (event: React.KeyboardEvent) => {
        const next = nextMark(event.key, Number((event.target as HTMLElement).dataset.mark), rows, columns);
        if (next === null) return;
        event.preventDefault();
        root.current?.querySelector<HTMLElement>(`[data-mark="${next}"]`)?.focus();
      },
    },
  };
}
