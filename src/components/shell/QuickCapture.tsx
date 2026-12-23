"use client";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { BigLine, GlassDialog } from "@/components/tasks/GlassDialog";
import { Button } from "@/components/ui/button";
import { formatDuration, relativeDay, type Day } from "@/lib/days";
import { parseCapture } from "@/lib/quick-capture";
import { createTask } from "@/server/tasks";

const OPEN_EVENT = "focusflow:capture";
export function openQuickCapture() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

type Subject = { id: string; name: string };

/** Press C anywhere, type one line, press Enter. */
export function QuickCapture({ today, subjects }: { today: Day; subjects: Subject[] }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [saving, startSaving] = useTransition();

  useEffect(() => {
    const show = () => setOpen(true);
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const typing = target.closest("input, textarea, select, [contenteditable=true], [role=dialog], [role=alertdialog], [role=menu], [role=listbox]");
      if (event.key.toLowerCase() !== "c" || typing || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      show();
    };
    window.addEventListener(OPEN_EVENT, show);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, show);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const task = parseCapture(text, today, subjects);
  const subject = subjects.find((s) => s.id === task.subjectId);

  const save = () =>
    startSaving(async () => {
      const result = await createTask({ ...task, details: null });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`Added “${task.title}”`);
      setText("");
      setOpen(false);
    });

  // Only what the line says, so nothing you did not ask for looks chosen. The time is always there, because a plan needs it.
  const understood = [
    task.dueOn && relativeDay(task.dueOn, today),
    subject?.name,
    task.priority !== "MEDIUM" && `${task.priority === "HIGH" ? "High" : "Low"} priority`,
    task.title ? formatDuration(task.estimateMinutes) : null,
  ].filter((part) => typeof part === "string");

  return (
    <GlassDialog title="Add a task" open={open} onOpenChange={setOpen} className="top-[24%] translate-y-0 sm:max-w-2xl">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (task.title && !saving) save();
        }}
      >
        <div className="pr-10">
          <BigLine
            value={text}
            onChange={(event) => setText(event.target.value)}
            aria-label="Task"
            aria-describedby="capture-hint"
            placeholder="Lab report friday"
          />
        </div>
        <p id="capture-hint" className={text ? "sr-only" : "mt-5 text-muted-foreground"}>Add a day, #subject, !high or 45m.</p>
        <div className={text ? "mt-5 flex min-h-12 flex-wrap items-center gap-x-5 gap-y-2" : "sr-only"}>
          <p className="flex flex-wrap gap-x-5 text-lg" aria-live="polite">
            {understood.map((part) => (
              <span key={part} className="animate-in fade-in slide-in-from-top-3 duration-300 ease-out motion-reduce:animate-none">{part}</span>
            ))}
          </p>
          {task.title && (
            <Button type="submit" className="ml-auto h-12 rounded-full px-7 text-base transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]" disabled={saving}>
              {saving ? "Adding" : "Add task"}
            </Button>
          )}
        </div>
      </form>
    </GlassDialog>
  );
}
