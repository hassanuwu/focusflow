"use client";
import { useEffect, useEffectEvent, useRef, useTransition } from "react";
import { toast } from "sonner";
import type { SubjectOption } from "@/components/common/SubjectSelect";
import { Digits } from "@/components/common/Digits";
import { Button } from "@/components/ui/button";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import {
  endEarly, formatClock, NEW_TIMER, phaseMinutes, prepareWork, skipBreak, statusOf, toggle, updateTimer, useSecondsLeft, useTimer,
} from "@/lib/timer";
import { cn } from "@/lib/utils";
import { setTaskDone } from "@/server/tasks";
import { LengthsPopover } from "./LengthsPopover";
import { PHASE_NAMES } from "./names";
import type { Lengths } from "./session";
import { SessionPanes } from "./SessionPanes";
import { useQuiet } from "./useQuiet";
import { WorkSelect, type WorkTask } from "./WorkSelect";

const TYPING = "input, textarea, select, button, a, [contenteditable=true], [role=dialog], [role=menu], [role=listbox], [role=combobox], [role=switch]";

export function FocusTimer({ lengths, tasks, subjects, openTaskId }: {
  lengths: Lengths;
  tasks: WorkTask[];
  subjects: SubjectOption[];
  /** From /focus?task=<id>. */
  openTaskId: string | null;
}) {
  const stored = useTimer();
  const seconds = useSecondsLeft();
  const timer = stored ?? NEW_TIMER;
  const status = statusOf(timer);
  const minutes = status === "ready" ? phaseMinutes(timer.phase, lengths) : timer.minutes;
  const inFocus = timer.phase === "focus";

  const press = () => updateTimer((current) => toggle(current, lengths, Date.now()));

  const onSpace = useEffectEvent((event: KeyboardEvent) => {
    if (event.code !== "Space" || event.repeat || (event.target as HTMLElement).closest(TYPING)) return;
    event.preventDefault();
    press();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onSpace(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  useEffect(() => {
    if (!openTaskId) return;
    updateTimer((current) => {
      if (statusOf(current) !== "ready" && current.taskId !== openTaskId) {
        toast("The timer is already on. You can change what it is for");
      }
      return prepareWork(current, { taskId: openTaskId, subjectId: null });
    });
    // The link did its job. A reload must not choose the task again.
    window.history.replaceState(null, "", "/focus");
  }, [openTaskId]);

  const underAMinute = seconds !== null && timer.minutes * 60 - seconds < 60;
  const studying = status === "running" && inFocus;
  useQuiet(studying);

  // Pressing Start is the moment: the numbers come out of the dark while the rain begins.
  const digits = useRef<HTMLParagraphElement>(null);
  const wasStudying = useRef(true);
  useGSAP(
    () => {
      if (studying && !wasStudying.current && window.matchMedia(MOTION_OK).matches) {
        gsap.fromTo(digits.current, { scale: 0.86, opacity: 0.2 }, { scale: 1, opacity: 1, duration: 1.4, ease: "expo.out", clearProps: "scale,opacity" });
      }
      if (stored) wasStudying.current = studying;
    },
    { dependencies: [studying, stored !== undefined] },
  );

  return (
    <section aria-label="Timer" className="@container relative flex min-h-[calc(100dvh-2rem)] flex-col items-center justify-center pb-24 text-center md:-mt-16">
      <h1 className={inFocus ? "sr-only" : "mb-2 text-lg text-muted-foreground"}>{PHASE_NAMES[timer.phase]}</h1>
      <div className="flex min-h-11 max-w-full flex-wrap items-center justify-center gap-x-4 gap-y-2 text-lg">
        {inFocus ? (
          <WorkSelect tasks={tasks} subjects={subjects} work={timer} onChange={(work) => updateTimer((current) => ({ ...current, ...work }))} />
        ) : (
          timer.last && <SessionDone minutes={timer.last.minutes} task={tasks.find((task) => task.id === timer.last?.taskId)} />
        )}
      </div>
      <p
        // The letters are taller than their line, so they would catch clicks meant for the select above.
        role="timer"
        ref={digits}
        className={cn(
          "pointer-events-none py-[0.08em] leading-none font-extralight tracking-[-0.055em] whitespace-nowrap transition-opacity duration-700",
          minutes < 100 ? "text-[min(38cqw,17rem,42dvh)]" : "text-[min(31cqw,15rem,38dvh)]",
          // The server cannot know the time left, so it shows nothing rather than a wrong number.
          stored ? "opacity-100" : "opacity-0",
        )}
      >
        <Digits value={formatClock(seconds ?? minutes * 60)} />
      </p>
      <div className="quiet flex flex-col items-center gap-7">
        <SessionPanes done={timer.round} total={lengths.longBreakEvery} current={inFocus} />
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button onClick={press} disabled={!stored} className="h-13 min-w-40 rounded-full px-8 text-base transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]">
            {status === "running" ? "Pause" : status === "paused" ? "Resume" : inFocus ? "Start focus" : `Start ${minutes} minute break`}
          </Button>
          {inFocus && status !== "ready" && (
            <Button variant="ghost" onClick={() => updateTimer((current) => endEarly(current, Date.now()))} className="h-13 rounded-full px-6 text-base">
              {underAMinute ? "Cancel" : "End early"}
            </Button>
          )}
          {!inFocus && (
            <Button variant="ghost" onClick={() => updateTimer(skipBreak)} className="h-13 rounded-full px-6 text-base">
              Skip break
            </Button>
          )}
          <LengthsPopover lengths={lengths} />
        </div>
      </div>
      <p className="sr-only" role="status">
        {stored && `${PHASE_NAMES[timer.phase]}, ${{ ready: "ready to start", running: "running", paused: "paused" }[status]}`}
      </p>
    </section>
  );
}

/** Shown through the break: what was just finished, and whether its task is finished too. */
function SessionDone({ minutes, task }: { minutes: number; task: WorkTask | undefined }) {
  const [saving, startSaving] = useTransition();
  const markDone = (id: string) =>
    startSaving(async () => {
      const result = await setTaskDone({ id, done: true });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      updateTimer((timer) => (timer.taskId === id ? { ...timer, taskId: null } : timer));
      toast.success("Task done");
    });

  return (
    <>
      <p>
        <span className="text-foreground tabular-nums">{minutes === 1 ? "1 minute" : `${minutes} minutes`} done</span>
        {task && <> on {task.title}</>}
      </p>
      {task && (
        <Button variant="outline" disabled={saving} onClick={() => markDone(task.id)} className="h-10 border-input bg-transparent px-3 hover:bg-white/10">
          Mark task done
        </Button>
      )}
    </>
  );
}
