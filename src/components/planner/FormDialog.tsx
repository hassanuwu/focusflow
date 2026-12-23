"use client";
import { startTransition, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toTimeInput } from "@/lib/days";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/server/action";

/** What every planner dialog gets from the page. */
export type DialogProps = { open: boolean; onClose: () => void; onClosed: () => void };

/** One sheet of glass, dark enough to write on. */
export const SHEET = "rounded-3xl bg-black/70 p-6 text-base ring-0 backdrop-blur-2xl shadow-[inset_0_1px_0_rgb(255_255_255/0.26),inset_0_0_0_1px_rgb(255_255_255/0.09),0_24px_48px_rgb(0_0_0/0.4)]";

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
        className={cn(SHEET, "max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-[27rem] sm:p-8")}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onClosed();
        }}
      >
        {/* The button at the end says the same. */}
        <DialogHeader className="sr-only">
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!saving) submit();
          }}
          className="grid grid-cols-[minmax(0,1fr)] gap-5 selection:bg-white/30 [&_*]:selection:bg-white/30"
        >
          {children}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="mt-2 flex items-center gap-2">
            {remove && (
              <Button variant="ghost" className="-ml-4 h-12 rounded-full px-4 text-base font-normal text-destructive hover:text-destructive" disabled={saving} type="button" onClick={() => removeWithUndo(remove)}>
                Delete
              </Button>
            )}
            <Button type="submit" className="ml-auto h-12 rounded-full px-6 text-base transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]" disabled={saving}>
              {saving ? "Saving" : saveLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const SMALL =
  "[&_input]:h-11 [&_input]:rounded-xl [&_input]:border-transparent [&_input]:bg-pane [&_input]:px-3 [&_input]:text-base [&_[data-slot=select-trigger]]:h-11! [&_[data-slot=select-trigger]]:rounded-xl [&_[data-slot=select-trigger]]:border-transparent [&_[data-slot=select-trigger]]:bg-pane [&_[data-slot=select-trigger]]:pl-3 [&_[data-slot=select-trigger]]:text-base";
const BIG =
  "[&_input]:h-14 [&_input]:rounded-none [&_input]:border-0 [&_input]:border-b [&_input]:border-white/25 [&_input]:bg-transparent [&_input]:px-0 [&_input]:text-[1.75rem] [&_input]:font-extralight [&_input]:tracking-[-0.02em] [&_input:focus-visible]:border-white [&_input:focus-visible]:ring-0 [&_[data-slot=select-trigger]]:h-14! [&_[data-slot=select-trigger]]:rounded-none [&_[data-slot=select-trigger]]:border-0 [&_[data-slot=select-trigger]]:border-b [&_[data-slot=select-trigger]]:border-white/25 [&_[data-slot=select-trigger]]:bg-transparent [&_[data-slot=select-trigger]]:px-0 [&_[data-slot=select-trigger]]:text-[1.75rem] [&_[data-slot=select-trigger]]:font-extralight [&_[data-slot=select-trigger]]:tracking-[-0.02em] [&_[data-slot=select-trigger]:focus-visible]:border-white [&_[data-slot=select-trigger]:focus-visible]:ring-0";

/** One field with its label. The big one is what the form is about: its label is only read aloud. */
export function Field({ id, label, big, className, children }: { id: string; label: string; big?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn(big ? BIG : SMALL, className)}>
      <Label htmlFor={id} className={big ? "sr-only" : "mb-2 font-normal text-muted-foreground"}>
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
