"use client";
import { useEffect, useRef } from "react";
import { MOTION_OK } from "@/lib/gsap";

const STEPS: Record<string, number> = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 };
const OWN_KEYS = "input, textarea, select, [role=dialog], [role=menu]";

/** Up and down go to the graph before or after. A graph that needs the key itself gets it first. */
export function useScenes(active: boolean) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      const step = STEPS[event.key];
      if (!step || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || (event.target as HTMLElement).closest(OWN_KEYS)) return;
      const scenes = [...root.current!.querySelectorAll<HTMLElement>("[data-scene]")];
      const middle = window.innerHeight / 2;
      const now = scenes.findIndex((scene) => scene.getBoundingClientRect().bottom > middle);
      const next = scenes[now + step];
      if (!next) return;
      event.preventDefault();
      next.scrollIntoView({ behavior: window.matchMedia(MOTION_OK).matches ? "smooth" : "instant" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);
  return root;
}
