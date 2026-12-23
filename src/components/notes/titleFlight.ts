"use client";
import { gsap, MOTION_OK } from "@/lib/gsap";

// A note's title is one thing, in the list and on its own page. It travels between the two.
type Place = { left: number; top: number; size: number };
const places = new Map<string, Place>();

function placeOf(title: HTMLElement): Place {
  const { left, top } = title.getBoundingClientRect();
  return { left, top, size: parseFloat(getComputedStyle(title).fontSize) };
}

/** Call it when a note is picked in a list that stays on screen. */
export function departFrom(id: string, title: HTMLElement) {
  places.set(id, placeOf(title));
}

/** Call it when a title leaves the screen. The page that replaces it comes in the same moment, so the place is kept only until then. */
export function leaveTitle(id: string, title: HTMLElement) {
  if (places.has(id)) return;
  places.set(id, placeOf(title));
  queueMicrotask(() => places.delete(id));
}

/** Lets a title that just appeared travel from where it was before. Returns false when it was nowhere. */
export function landTitle(id: string, title: HTMLElement): boolean {
  const from = places.get(id);
  if (!from) return false;
  queueMicrotask(() => places.delete(id));
  if (!window.matchMedia(MOTION_OK).matches) return false;
  const to = placeOf(title);
  // One scale for both directions: letters keep their shape even when the line breaks somewhere else.
  gsap.from(title, {
    x: from.left - to.left,
    y: from.top - to.top,
    scale: from.size / to.size,
    transformOrigin: "0 0",
    duration: 0.85,
    ease: "power3.inOut",
    clearProps: "transform",
  });
  return true;
}
