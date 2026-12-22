"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/server/action";
import { createHabit, deleteHabit, updateHabit } from "@/server/habits";
import { WEEK_ORDER, weekdayName, type Habit } from "./history";

/** Adds a habit, or edits the one it is given. */
export function HabitDialog({ habit, open, onClose }: { habit: Habit | null; open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent aria-describedby={undefined} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{habit ? "Edit habit" : "Add a habit"}</DialogTitle>
        </DialogHeader>
        <HabitForm habit={habit} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
}

function HabitForm({ habit, onClose }: { habit: Habit | null; onClose: () => void }) {
  const [name, setName] = useState(habit?.name ?? "");
  const [weekdays, setWeekdays] = useState(habit?.weekdays ?? WEEK_ORDER);
  const [saving, startSaving] = useTransition();

  const run = (action: () => Promise<ActionResult>) =>
    startSaving(async () => {
      const result = await action();
      if (result.ok) onClose();
      else toast.error(result.error);
    });

  const flip = (day: number) => setWeekdays(weekdays.includes(day) ? weekdays.filter((other) => other !== day) : [...weekdays, day]);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        run(() => (habit ? updateHabit({ id: habit.id, name, weekdays }) : createHabit({ name, weekdays })));
      }}
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="habit-name">Name</Label>
        <Input id="habit-name" value={name} onChange={(event) => setName(event.target.value)} autoFocus autoComplete="off" placeholder="Read 20 pages" className="h-10" />
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Days</legend>
        <div className="grid grid-cols-7 gap-1.5">
          {WEEK_ORDER.map((day) => {
            const on = weekdays.includes(day);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={on}
                aria-label={weekdayName(day, "long")}
                onClick={() => flip(day)}
                className={cn(
                  "h-10 rounded-lg border text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                  on ? "border-lavender bg-lavender-soft font-medium text-foreground" : "border-border text-muted-foreground hover:border-input",
                )}
              >
                {weekdayName(day, "short").slice(0, 2)}
              </button>
            );
          })}
        </div>
      </fieldset>
      <div className="flex items-center justify-between gap-2">
        {habit && <DeleteButton habit={habit} disabled={saving} onDelete={() => run(() => deleteHabit({ id: habit.id }))} />}
        <Button type="submit" className="ml-auto h-10 px-4" disabled={saving || name.trim() === "" || weekdays.length === 0}>
          {habit ? "Save changes" : "Add habit"}
        </Button>
      </div>
    </form>
  );
}

function DeleteButton({ habit, disabled, onDelete }: { habit: Habit; disabled: boolean; onDelete: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="ghost" className="-ml-2 h-10 px-3 text-destructive hover:text-destructive" disabled={disabled}>Delete habit</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{habit.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            {habit.checks.length === 0 ? "This cannot be undone." : `Its history of ${habit.checks.length} ticked ${habit.checks.length === 1 ? "day" : "days"} goes too. This cannot be undone.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-10">Keep it</AlertDialogCancel>
          <AlertDialogAction variant="destructive" className="h-10" onClick={onDelete}>Delete habit</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
