// The focus timer. It is a small record in localStorage, and the time left always comes from the clock,
// so a background tab, a reload or another page cannot make it wrong.
import { useSyncExternalStore } from "react";
import type { Lengths, Session } from "@/components/focus/session";

export type Phase = "focus" | "break" | "longBreak";
export type Status = "ready" | "running" | "paused";
export type Work = { taskId: string | null; subjectId: string | null };

export type Timer = Work & {
  phase: Phase;
  /** Full focus sessions finished since the last long break. */
  round: number;
  /** Set while a phase is running or paused. */
  startedAt: number | null;
  minutes: number;
  longBreakEvery: number;
  /** Set while running. */
  endsAt: number | null;
  /** Milliseconds, set while paused. */
  pausedLeft: number | null;
  /** The session that just ended. Kept through the break. */
  last: Session | null;
  /** Ended sessions the server has not confirmed yet. */
  unsaved: Session[];
};

const MINUTE = 60_000;

export const NEW_TIMER: Timer = {
  phase: "focus", round: 0, taskId: null, subjectId: null,
  startedAt: null, minutes: 0, longBreakEvery: 0, endsAt: null, pausedLeft: null, last: null, unsaved: [],
};
const STOPPED = { startedAt: null, endsAt: null, pausedLeft: null };

export function statusOf(timer: Timer): Status {
  if (timer.endsAt !== null) return "running";
  return timer.pausedLeft !== null ? "paused" : "ready";
}

export function phaseMinutes(phase: Phase, lengths: Lengths): number {
  return { focus: lengths.focusMinutes, break: lengths.breakMinutes, longBreak: lengths.longBreakMinutes }[phase];
}

/** Milliseconds left in a started phase. */
export function msLeft(timer: Timer, now: number): number {
  if (timer.endsAt !== null) return Math.max(0, timer.endsAt - now);
  if (timer.pausedLeft !== null) return timer.pausedLeft;
  throw new Error("The timer has not started");
}

/** Focused time in the current phase, without pauses. */
function msDone(timer: Timer, now: number): number {
  return timer.minutes * MINUTE - msLeft(timer, now);
}

export function start(timer: Timer, lengths: Lengths, now: number): Timer {
  if (statusOf(timer) !== "ready") return timer;
  const minutes = phaseMinutes(timer.phase, lengths);
  return {
    ...timer, minutes, longBreakEvery: lengths.longBreakEvery, startedAt: now, endsAt: now + minutes * MINUTE,
    last: timer.phase === "focus" ? null : timer.last,
  };
}

export function pause(timer: Timer, now: number): Timer {
  if (timer.endsAt === null || timer.endsAt <= now) return timer;
  return { ...timer, endsAt: null, pausedLeft: timer.endsAt - now };
}

export function resume(timer: Timer, now: number): Timer {
  if (timer.pausedLeft === null) return timer;
  return { ...timer, endsAt: now + timer.pausedLeft, pausedLeft: null };
}

/** Space and the main button: start, pause or resume. */
export function toggle(timer: Timer, lengths: Lengths, now: number): Timer {
  return { ready: start(timer, lengths, now), running: pause(timer, now), paused: resume(timer, now) }[statusOf(timer)];
}

/** Moves on when the time is up. Before that it returns the same timer. */
export function finishIfDue(timer: Timer, now: number): Timer {
  if (timer.endsAt === null || timer.endsAt > now) return timer;
  return timer.phase === "focus" ? endFocus(timer, timer.minutes, true) : backToFocus(timer);
}

/** Stops a focus phase. From one minute on it counts, below that it is as if it never started. */
export function endEarly(timer: Timer, now: number): Timer {
  if (timer.phase !== "focus" || statusOf(timer) === "ready") return timer;
  const minutes = Math.floor(msDone(timer, now) / MINUTE);
  if (minutes >= timer.minutes) return endFocus(timer, timer.minutes, true);
  return minutes < 1 ? { ...timer, ...STOPPED } : endFocus(timer, minutes, false);
}

export function skipBreak(timer: Timer): Timer {
  return timer.phase === "focus" ? timer : backToFocus(timer);
}

function endFocus(timer: Timer, minutes: number, completed: boolean): Timer {
  if (timer.startedAt === null) throw new Error("The timer has not started");
  const session: Session = { startedAt: timer.startedAt, minutes, completed, taskId: timer.taskId, subjectId: timer.subjectId };
  const round = completed ? timer.round + 1 : timer.round;
  return {
    ...timer, ...STOPPED, round, last: session, unsaved: [...timer.unsaved, session],
    phase: completed && round >= timer.longBreakEvery ? "longBreak" : "break",
  };
}

function backToFocus(timer: Timer): Timer {
  return { ...timer, ...STOPPED, phase: "focus", round: timer.phase === "longBreak" ? 0 : timer.round, last: null };
}

/** New lengths also apply to the phase on the clock, but never cut off time that was already spent. */
export function changeLengths(timer: Timer, lengths: Lengths, now: number): Timer {
  if (statusOf(timer) === "ready") return timer;
  const minutes = Math.max(phaseMinutes(timer.phase, lengths), Math.ceil(msDone(timer, now) / MINUTE));
  const shift = (minutes - timer.minutes) * MINUTE;
  return {
    ...timer, minutes, longBreakEvery: lengths.longBreakEvery,
    endsAt: timer.endsAt === null ? null : timer.endsAt + shift,
    pausedLeft: timer.pausedLeft === null ? null : timer.pausedLeft + shift,
  };
}

/** Opening the timer for a task. A phase that is already on the clock keeps its own work. */
export function prepareWork(timer: Timer, work: Work): Timer {
  return statusOf(timer) === "ready" ? { ...backToFocus(timer), ...work } : timer;
}

export function forgetSaved(timer: Timer, startedAt: number): Timer {
  return { ...timer, unsaved: timer.unsaved.filter((session) => session.startedAt !== startedAt) };
}

/** Whole seconds left, or null when nothing is on the clock. */
export function secondsLeft(timer: Timer, now: number): number | null {
  return statusOf(timer) === "ready" ? null : Math.ceil(msLeft(timer, now) / 1000);
}

/** 1500 becomes "25:00". */
export function formatClock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// The store: every tab reads and writes the same record.

const KEY = "focusflow:timer";
const listeners = new Set<() => void>();
let cached: { raw: string | null; timer: Timer } = { raw: null, timer: NEW_TIMER };

export function readTimer(): Timer {
  const raw = localStorage.getItem(KEY);
  if (raw !== cached.raw) cached = { raw, timer: raw === null ? NEW_TIMER : (JSON.parse(raw) as Timer) };
  return cached.timer;
}

/** Always changes what is stored now, not what was on screen, so two tabs cannot undo each other. */
export function updateTimer(change: (timer: Timer) => Timer): void {
  const before = readTimer();
  const after = change(before);
  if (after === before) return;
  localStorage.setItem(KEY, JSON.stringify(after));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function subscribeToClock(listener: () => void) {
  const stop = subscribe(listener);
  const clock = setInterval(listener, 200);
  document.addEventListener("visibilitychange", listener);
  return () => {
    stop();
    clearInterval(clock);
    document.removeEventListener("visibilitychange", listener);
  };
}

/** undefined until the browser has taken over: the server cannot know the timer. */
export function useTimer(): Timer | undefined {
  return useSyncExternalStore<Timer | undefined>(subscribe, readTimer, () => undefined);
}

export function useSecondsLeft(): number | null {
  return useSyncExternalStore(subscribeToClock, () => secondsLeft(readTimer(), Date.now()), () => null);
}
