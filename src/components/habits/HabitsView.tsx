"use client";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import type { Day } from "@/lib/days";
import { setHabitCheck } from "@/server/habits";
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
      <PageHeader title="Habits">
        {habits.length > 0 && <Button onClick={add} className="h-10 px-4">Add habit</Button>}
      </PageHeader>
      {habits.length === 0 ? (
        <EmptyState title="No habits yet" text="Pick something small you want to do on set days, like reading 20 pages. Tick it here and the days add up.">
          <Button onClick={add} className="h-10 px-4">Add habit</Button>
        </EmptyState>
      ) : (
        <>
          <TodayList habits={habits} today={today} onToggle={toggle} />
          <HistoryList habits={habits} today={today} onToggle={toggle} onEdit={(habit) => setDialog({ open: true, habit })} />
        </>
      )}
      <HabitDialog open={dialog.open} habit={dialog.habit} onClose={() => setDialog({ ...dialog, open: false })} />
    </>
  );
}
