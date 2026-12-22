"use client";
import { startTransition, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toTimeInput } from "@/lib/days";
import type { ActionResult } from "@/server/action";

/** What every planner dialog gets from the page. */
export type DialogProps = { open: boolean; onClose: () => void; onClosed: () => void };

/** The frame of a planner form: checks, saves, deletes, and says what went wrong. */
export function FormDialog({ open, onClose, onClosed, title, saveLabel, check, save, remove, children }: DialogProps & {
  title: string;
  saveLabel: string;
  /** What is wrong with the form, or null. */
  check: () => string | null;
  save: () => Promise<ActionResult>;
  remove?: { done: string; run: () => Promise<ActionResult>; undo: () => Promise<ActionResult> };
  children: React.ReactNode;
}) {
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  // As a transition it waits for the refreshed page, so the week never shows old times behind a closed dialog.
  const closeWithRefresh = () => startTransition(onClose);

  const submit = () => {
    const problem = check();
    setError(problem);
    if (problem) return;
    startSaving(async () => {
      const result = await save();
      if (result.ok) closeWithRefresh();
      else setError(result.error);
    });
  };

  const removeWithUndo = ({ done, run, undo }: NonNullable<typeof remove>) =>
    startSaving(async () => {
      const result = await run();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      closeWithRefresh();
      toast(done, {
        action: {
          label: "Undo",
          onClick: async () => {
            const restored = await undo();
            if (!restored.ok) toast.error(restored.error);
          },
        },
      });
    });

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:max-w-[30rem]"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onClosed();
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!saving) submit();
          }}
          className="grid grid-cols-[minmax(0,1fr)] gap-4 [&_[data-slot=select-trigger]]:h-10! [&_input]:h-10"
        >
          {children}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="mt-1 flex items-center gap-2">
            {remove && (
              <Button variant="ghost" className="-ml-2.5 h-10 text-destructive hover:text-destructive" disabled={saving} type="button" onClick={() => removeWithUndo(remove)}>
                Delete
              </Button>
            )}
            <Button type="submit" className="ml-auto h-10 px-4" disabled={saving}>
              {saving ? "Saving" : saveLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function Field({ id, label, className, children }: { id: string; label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <Label htmlFor={id} className="mb-2">
        {label}
      </Label>
      {children}
    </div>
  );
}

const MIDNIGHT = 1440;

/** Midnight at the end of a day is "00:00" in a time field. */
export const endToInput = (minute: number) => toTimeInput(minute % MIDNIGHT);
export const endFromMinute = (minute: number) => (minute === 0 ? MIDNIGHT : minute);

/** What is wrong with a start and an end as typed, or null. */
export function checkTimes(start: string, end: string): string | null {
  if (!start) return "Pick a start time";
  if (!end) return "Pick an end time";
  // Midnight as the end means the end of the day.
  if (end !== "00:00" && end <= start) return "The end must be after the start";
  return null;
}
