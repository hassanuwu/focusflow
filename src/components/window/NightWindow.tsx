"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { msLeft, statusOf, useSecondsLeft, useTimer, type Timer } from "@/lib/timer";
import { useDayShare } from "./dayGlass";
import { playRain, useRainSound } from "./rainSound";
import { openWindow } from "./scene";

/** Frost means not done yet. A focus session clears the glass, and the break slowly fogs it again. */
function clearAt(timer: Timer | undefined, now: number): number {
  if (!timer) return 0;
  if (statusOf(timer) === "ready") return timer.phase === "focus" ? 0 : 1;
  const left = msLeft(timer, now) / (timer.minutes * 60_000);
  return timer.phase === "focus" ? 1 - left : left;
}

const OPEN_AFTER_MS = 350;

/** The view behind every page. It stays open while you move around the app. */
export function NightWindow() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<ReturnType<typeof openWindow>>(null);
  const [isOpen, setOpen] = useState(false);
  const placed = useRef<string>(null);
  const pathname = usePathname();
  const timer = useTimer();
  const seconds = useSecondsLeft();
  const dayShare = useDayShare();

  useEffect(() => {
    // The page comes first. The window opens in the first quiet moment after it.
    const open = () => {
      view.current = openWindow(canvas.current!, { still: !window.matchMedia(MOTION_OK).matches });
      setOpen(true);
    };
    const wait = setTimeout(open, OPEN_AFTER_MS);
    return () => {
      clearTimeout(wait);
      view.current?.close();
    };
  }, []);

  const sound = useRainSound();
  const raining = timer !== undefined && timer.phase === "focus" && statusOf(timer) === "running";
  useEffect(() => (sound && raining ? playRain() : undefined), [sound, raining]);

  useEffect(() => {
    const open = view.current;
    if (!open) return;
    const status = timer ? statusOf(timer) : "ready";
    const studying = status === "running" && timer?.phase === "focus";
    const welcome = pathname === "/";
    const mood = {
      // It starts to rain when you start to focus.
      rain: studying ? 1 : status === "paused" ? 0.1 : 0.22,
      light: welcome || pathname === "/focus" ? 1 : pathname === "/dashboard" ? 0.75 : 0.5,
    };
    // Only Focus shows the running session. Pages with text on them stay frosted, so they can be read.
    const inFocus = pathname === "/focus";
    const clear = (now: number) => (welcome ? 0.22 : inFocus ? clearAt(timer, now) : dayShare * 0.42);
    if (!window.matchMedia(MOTION_OK).matches) {
      Object.assign(open.mood, mood, { clear: clear(Date.now()) });
      open.paint();
      return;
    }
    gsap.to(open.mood, { ...mood, duration: 1.8, ease: "power2.inOut", overwrite: "auto" });
    // While the clock runs, aim one second ahead: the edge glides and never drifts from the time.
    if (inFocus && status === "running" && placed.current === pathname) gsap.to(open.mood, { clear: clear(Date.now() + 1000), duration: 1, ease: "none", overwrite: "auto" });
    else gsap.to(open.mood, { clear: clear(Date.now()), duration: inFocus && status === "running" ? 0.95 : 2.4, ease: "power3.inOut", overwrite: "auto" });
    placed.current = pathname;
  }, [isOpen, pathname, timer, seconds, dayShare]);

  return <canvas ref={canvas} aria-hidden data-testid="window" className={`fixed inset-0 -z-10 size-full bg-background transition-opacity duration-1000 motion-reduce:transition-none ${isOpen ? "opacity-100" : "opacity-0"}`} />;
}
