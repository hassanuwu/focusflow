import { describe, expect, it } from "vitest";
import { sessionProblem, type Lengths } from "@/components/focus/session";
import {
  changeLengths, endEarly, finishIfDue, forgetSaved, formatClock, NEW_TIMER, pause, prepareWork, resume, secondsLeft, skipBreak, start,
  statusOf, toggle, type Timer,
} from "@/lib/timer";

const MIN = 60_000;
const T = 1_800_000_000_000;
const lengths: Lengths = { focusMinutes: 25, breakMinutes: 5, longBreakMinutes: 15, longBreakEvery: 2 };
const running = start({ ...NEW_TIMER, taskId: "task" }, lengths, T);

describe("the clock", () => {
  it("counts down from the clock, not from ticks", () => {
    expect(secondsLeft(NEW_TIMER, T)).toBeNull();
    expect(secondsLeft(running, T)).toBe(1500);
    expect(secondsLeft(running, T + 10 * MIN)).toBe(900);
    expect(secondsLeft(running, T + 99 * MIN)).toBe(0);
  });

  it("stands still while paused and goes on from there", () => {
    const paused = pause(running, T + 10 * MIN);
    expect(statusOf(paused)).toBe("paused");
    expect(secondsLeft(paused, T + 60 * MIN)).toBe(900);
    const again = resume(paused, T + 60 * MIN);
    expect(secondsLeft(again, T + 61 * MIN)).toBe(840);
    expect(again.startedAt).toBe(T);
  });

  it("cannot be paused once the time is up", () => {
    expect(pause(running, T + 25 * MIN)).toBe(running);
  });

  it("toggles through start, pause and resume", () => {
    const states = [T, T + MIN, T + 2 * MIN].reduce<Timer[]>((all, now) => [...all, toggle(all.at(-1)!, lengths, now)], [NEW_TIMER]);
    expect(states.map(statusOf)).toEqual(["ready", "running", "paused", "running"]);
  });

  it("does not start twice", () => {
    expect(start(running, lengths, T + MIN)).toBe(running);
  });

  it("writes minutes and seconds", () => {
    expect([1500, 61, 9, 0, 7200].map(formatClock)).toEqual(["25:00", "1:01", "0:09", "0:00", "120:00"]);
  });
});

describe("ending a phase", () => {
  it("waits until the time is up", () => {
    expect(finishIfDue(running, T + 25 * MIN - 1)).toBe(running);
  });

  it("queues one full session and offers a break, also when noticed late", () => {
    const done = finishIfDue(running, T + 300 * MIN);
    expect(done).toMatchObject({ phase: "break", round: 1, startedAt: null, endsAt: null });
    expect(done.unsaved).toEqual([{ startedAt: T, minutes: 25, completed: true, taskId: "task", subjectId: null }]);
    expect(done.last).toEqual(done.unsaved[0]);
    expect(finishIfDue(done, T + 301 * MIN)).toBe(done);
  });

  it("gives a long break after the set and then starts a new set", () => {
    let timer = finishIfDue(running, T + 25 * MIN);
    timer = skipBreak(timer);
    expect(timer).toMatchObject({ phase: "focus", round: 1, last: null });
    timer = finishIfDue(start(timer, lengths, T + 30 * MIN), T + 55 * MIN);
    expect(timer).toMatchObject({ phase: "longBreak", round: 2 });
    timer = start(timer, lengths, T + 55 * MIN);
    expect(secondsLeft(timer, T + 55 * MIN)).toBe(900);
    timer = finishIfDue(timer, T + 70 * MIN);
    expect(timer).toMatchObject({ phase: "focus", round: 0 });
    expect(timer.unsaved).toHaveLength(2);
  });

  it("saves only focused minutes when ended early", () => {
    const paused = pause(running, T + 7.5 * MIN);
    const ended = endEarly(paused, T + 90 * MIN);
    expect(ended.unsaved).toMatchObject([{ minutes: 7, completed: false }]);
    expect(ended).toMatchObject({ phase: "break", round: 0 });
  });

  it("saves nothing under a minute", () => {
    const ended = endEarly(running, T + 59_000);
    expect(ended).toMatchObject({ phase: "focus", unsaved: [], startedAt: null });
    expect(statusOf(ended)).toBe("ready");
  });

  it("counts as complete when ended in the same moment the time is up", () => {
    expect(endEarly(running, T + 25 * MIN).last).toMatchObject({ minutes: 25, completed: true });
  });

  it("drops a session from the queue once it is saved", () => {
    expect(forgetSaved(finishIfDue(running, T + 25 * MIN), T).unsaved).toEqual([]);
  });
});

describe("changing things on the way", () => {
  it("moves the end when the length changes", () => {
    const longer = changeLengths(running, { ...lengths, focusMinutes: 40 }, T + 5 * MIN);
    expect(secondsLeft(longer, T + 5 * MIN)).toBe(35 * 60);
    const paused = changeLengths(pause(running, T + 5 * MIN), { ...lengths, focusMinutes: 10 }, T + 50 * MIN);
    expect(secondsLeft(paused, T + 50 * MIN)).toBe(5 * 60);
  });

  it("never cuts off time already spent", () => {
    const short = changeLengths(running, { ...lengths, focusMinutes: 10 }, T + 20 * MIN);
    expect(secondsLeft(short, T + 20 * MIN)).toBe(0);
    expect(finishIfDue(short, T + 20 * MIN).last).toMatchObject({ minutes: 20 });
  });

  it("chooses a task only when nothing is on the clock", () => {
    const work = { taskId: "other", subjectId: null };
    expect(prepareWork(running, work)).toBe(running);
    expect(prepareWork(finishIfDue(running, T + 25 * MIN), work)).toMatchObject({ phase: "focus", taskId: "other" });
  });
});

describe("what the server accepts", () => {
  const now = T + 25 * MIN;
  it("accepts a session that fits in the time since its start", () => {
    expect(sessionProblem({ startedAt: T, minutes: 25 }, now)).toBeNull();
    expect(sessionProblem({ startedAt: T + MIN, minutes: 25 }, now)).toBeNull();
  });
  it("refuses the rest", () => {
    for (const session of [
      { startedAt: T + 10 * MIN, minutes: 25 }, { startedAt: now + 60 * MIN, minutes: 1 }, { startedAt: T, minutes: 0 },
      { startedAt: T - 9999 * MIN, minutes: 181 }, { startedAt: T - 40 * 24 * 60 * MIN, minutes: 25 },
    ]) expect(sessionProblem(session, now), JSON.stringify(session)).toBeTypeOf("string");
  });
});
