"use client";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Day } from "@/lib/days";
import { setHabitCheck } from "@/server/habits";
import "./habits.css";
import { HabitDialog } from "./HabitDialog";
import type { Habit } from "./history";
import { HistoryList } from "./HistoryList";
import { TodayList } from "./TodayList";

export type Toggle = (habit: Habit, day: Day) => void;

function flipCheck(habits: Habit[], { habitId, day }: { habitId: string; day: Day }): Habit[] {
  return habits.map((habit) => {
    if (habit.id !== habitId) return habit;
    const checks = habit.checks.includes(day) ? habit.checks.filter((other) => other !== day) : [...habit.checks, day];
    return { ...habit, checks };
  });
}

export function HabitsView({ habits: saved, today }: { habits: Habit[]; today: Day }) {
  const [habits, showFlip] = useOptimistic(saved, flipCheck);
  const [, startSaving] = useTransition();
  const [dialog, setDialog] = useState<{ open: boolean; habit: Habit | null }>({ open: false, habit: null });

  const toggle: Toggle = (habit, day) =>
    startSaving(async () => {
      showFlip({ habitId: habit.id, day });
      const result = await setHabitCheck({ habitId: habit.id, day, done: !habit.checks.includes(day) });
      if (!result.ok) toast.error(result.error);
    });

  const add = () => setDialog({ open: true, habit: null });

  return (
    <>
      <h1 className="sr-only">Habits</h1>
      {habits.length === 0 ? (
        <div className="flex min-h-[70svh] flex-col items-center justify-center text-center">
          <p className="text-[clamp(2.25rem,6vw,4.25rem)] leading-[1.05] font-extralight tracking-[-0.035em]">No habits yet</p>
          <Button onClick={add} className="mt-8 h-14 rounded-full px-10 text-lg transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]">Add habit</Button>
        </div>
      ) : (
        <>
          <TodayList habits={habits} today={today} onToggle={toggle}>
            <Button variant="ghost" onClick={add} className="-mr-4 h-11 rounded-full px-4 text-base font-normal">Add habit</Button>
          </TodayList>
          <HistoryList habits={habits} today={today} onToggle={toggle} onEdit={(habit) => setDialog({ open: true, habit })} />
        </>
      )}
      <HabitDialog open={dialog.open} habit={dialog.habit} onClose={() => setDialog({ ...dialog, open: false })} />
    </>
  );
}
