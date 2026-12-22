"use client";
import { useEffect, useEffectEvent, useTransition } from "react";
import { toast } from "sonner";
import type { SubjectOption } from "@/components/common/SubjectSelect";
import { Button } from "@/components/ui/button";
import { formatTime, nowIn } from "@/lib/days";
import {
  endEarly, formatClock, NEW_TIMER, phaseMinutes, prepareWork, skipBreak, statusOf, toggle, updateTimer, useSecondsLeft, useTimer,
} from "@/lib/timer";
import { cn } from "@/lib/utils";
import { setTaskDone } from "@/server/tasks";
import { LengthsPopover } from "./LengthsPopover";
import { PHASE_NAMES } from "./names";
import { ON_NAVY } from "./navy";
import type { Lengths } from "./session";
import { Tide } from "./Tide";
import { WorkSelect, type WorkTask } from "./WorkSelect";

const TYPING = "input, textarea, select, button, a, [contenteditable=true], [role=dialog], [role=menu], [role=listbox], [role=combobox], [role=switch]";

export function FocusTimer({ lengths, tasks, subjects, timezone, openTaskId }: {
  lengths: Lengths;
  tasks: WorkTask[];
  subjects: SubjectOption[];
  timezone: string;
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

  const clockTime = (at: number) => formatTime(nowIn(timezone, new Date(at)).minute);
  const underAMinute = seconds !== null && timer.minutes * 60 - seconds < 60;

  return (
    <section aria-label="Timer" className="-mx-4 -mt-6 overflow-hidden bg-navy md:mx-0 md:mt-0 md:rounded-2xl">
      <div style={ON_NAVY} className="@container flex min-h-[34rem] flex-col text-foreground md:min-h-[38rem]">
        <div className="flex items-start justify-between gap-4 px-5 pt-5 md:px-8 md:pt-7">
          <div className="pt-1.5">
            <h1 className="text-xl font-medium tracking-tight">{PHASE_NAMES[timer.phase]}</h1>
            <p className="mt-0.5 text-sm text-muted-foreground tabular-nums">
              {inFocus ? `Session ${timer.round + 1} of ${lengths.longBreakEvery}` : `${timer.round} of ${lengths.longBreakEvery} sessions done`}
            </p>
          </div>
          <LengthsPopover lengths={lengths} />
        </div>

        <div className="mt-auto px-5 pt-14 md:px-8">
          <div className="flex min-h-10 flex-wrap items-center gap-x-4 gap-y-2">
            {inFocus ? (
              <WorkSelect tasks={tasks} subjects={subjects} work={timer} onChange={(work) => updateTimer((current) => ({ ...current, ...work }))} />
            ) : (
              timer.last && <SessionDone minutes={timer.last.minutes} task={tasks.find((task) => task.id === timer.last?.taskId)} />
            )}
          </div>
          <p
            // The letters are taller than their line, so they would catch clicks meant for the select above.
            role="timer"
            className={cn(
              "pointer-events-none -ml-[0.05em] pt-6 font-medium tracking-[-0.05em] tabular-nums transition-opacity",
              minutes < 100 ? "text-[30cqw]" : "text-[25cqw]",
              "leading-[0.74]",
              // The server cannot know the time left, so it shows nothing rather than a wrong number.
              stored ? "opacity-100" : "opacity-0",
            )}
          >
            {formatClock(seconds ?? minutes * 60)}
          </p>
        </div>

        <Tide timer={stored} seconds={seconds}>
          <div className="flex h-full flex-col justify-between gap-8 px-5 pt-4 pb-6 md:px-8 md:pb-8">
            <div className="flex min-h-5 justify-between text-sm text-foreground/80 tabular-nums">
              {timer.startedAt !== null && <span>{clockTime(timer.startedAt)}</span>}
              {timer.endsAt !== null && <span>{clockTime(timer.endsAt)}</span>}
              {status === "paused" && <span>Paused</span>}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={press} disabled={!stored} className="h-12 min-w-32 px-6 text-base">
                {status === "running" ? "Pause" : status === "paused" ? "Resume" : inFocus ? "Start focus" : `Start ${minutes} minute break`}
              </Button>
              {inFocus && status !== "ready" && (
                <Button variant="ghost" onClick={() => updateTimer((current) => endEarly(current, Date.now()))} className="h-12 px-5 text-base hover:bg-white/10">
                  {underAMinute ? "Cancel" : "End early"}
                </Button>
              )}
              {!inFocus && (
                <Button variant="ghost" onClick={() => updateTimer(skipBreak)} className="h-12 px-5 text-base hover:bg-white/10">
                  Skip break
                </Button>
              )}
              <span className="ml-auto hidden text-sm text-foreground/80 md:block">Space starts and pauses</span>
            </div>
          </div>
        </Tide>
        <p className="sr-only" role="status">
          {stored && `${PHASE_NAMES[timer.phase]}, ${{ ready: "ready to start", running: "running", paused: "paused" }[status]}`}
        </p>
      </div>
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
        <span className="text-mint tabular-nums">{minutes === 1 ? "1 minute" : `${minutes} minutes`} done</span>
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
