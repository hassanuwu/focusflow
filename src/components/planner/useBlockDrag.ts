"use client";
import { useRef, useState } from "react";
import type { Interval } from "@/lib/study-plan";
import { moveTo, resizeTo } from "@/lib/week-layout";
import type { StudyBlockData } from "./types";

const HOLD_MS = 300;
const MOUSE_SLACK = 4;
const FINGER_SLACK = 10;

/** Moves and resizes study blocks with a mouse, pen or finger.
 *  A finger has to rest on a block first, so swiping over it still scrolls the page.
 *  Anything with data-day is a place to drop. */
export function useBlockDrag({ hours, onDrop }: { hours: Interval; onDrop: (block: StudyBlockData) => void }) {
  const grid = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<StudyBlockData | null>(null);

  const begin = (event: React.PointerEvent, block: StudyBlockData, mode: "move" | "resize") => {
    if (event.button !== 0) return;
    const { pointerId, clientX, clientY, pointerType } = event;
    const minuteAt = (y: number) => hours.startMinute + y - grid.current!.getBoundingClientRect().top;
    const grabbed = minuteAt(clientY) - (mode === "move" ? block.startMinute : block.endMinute);
    const needsHold = pointerType === "touch" && mode === "move";
    let active = false;
    let cancelled = false;
    let current = block;

    const activate = () => {
      active = true;
      setPreview(block);
    };
    const hold = needsHold ? window.setTimeout(activate, HOLD_MS) : undefined;

    const onMove = (move: PointerEvent) => {
      if (move.pointerId !== pointerId || cancelled) return;
      if (!active) {
        const slack = pointerType === "touch" ? FINGER_SLACK : MOUSE_SLACK;
        if (Math.hypot(move.clientX - clientX, move.clientY - clientY) < slack) return;
        if (needsHold) return stop();
        activate();
      }
      const minute = minuteAt(move.clientY) - grabbed;
      if (mode === "resize") {
        current = { ...block, ...resizeTo(block, minute, hours) };
      } else {
        const place = document.elementFromPoint(move.clientX, move.clientY)?.closest<HTMLElement>("[data-day]");
        const onDayButton = place?.tagName === "BUTTON";
        current = {
          ...current,
          ...(onDayButton ? { startMinute: block.startMinute, endMinute: block.endMinute } : moveTo(block, minute, hours)),
          day: place?.dataset.day ?? current.day,
        };
      }
      setPreview(current);
    };

    const onUp = (up: PointerEvent) => {
      if (up.pointerId !== pointerId) return;
      stop();
      if (!active) return;
      swallowNextClick();
      if (cancelled) return;
      if (current.day !== block.day || current.startMinute !== block.startMinute || current.endMinute !== block.endMinute) onDrop(current);
    };
    const onKey = (key: KeyboardEvent) => {
      if (key.key !== "Escape" || !active) return;
      cancelled = true;
      setPreview(null);
    };

    const stop = () => {
      window.clearTimeout(hold);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("keydown", onKey);
      setPreview(null);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("keydown", onKey);
  };

  return { grid, preview, begin };
}

/** The browser sends a click after a drag. It would open a dialog. */
function swallowNextClick() {
  const swallow = (event: MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
  };
  window.addEventListener("click", swallow, { capture: true, once: true });
  setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0);
}
