"use client";
import { Plus } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { SubjectDot } from "@/components/common/SubjectDot";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatDuration, relativeDay, type Day } from "@/lib/days";
import { parseCapture } from "@/lib/quick-capture";
import { createTask } from "@/server/tasks";

const OPEN_EVENT = "focusflow:capture";
export function openQuickCapture() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function QuickCaptureButton() {
  return (
    <button
      type="button"
      onClick={openQuickCapture}
      className="flex h-9 items-center gap-3 rounded-lg border border-white/15 px-3 text-sm outline-none transition-colors hover:bg-navy-raised focus-visible:ring-2 focus-visible:ring-[#b5a9fb]"
    >
      <Plus className="size-4" aria-hidden />
      Add task
      <kbd className="ml-auto font-sans text-xs text-navy-muted">C</kbd>
    </button>
  );
}

type Subject = { id: string; name: string; color: string };

/** Press C anywhere, type one line, press Enter. */
export function QuickCapture({ today, subjects }: { today: Day; subjects: Subject[] }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [saving, startSaving] = useTransition();

  useEffect(() => {
    const show = () => setOpen(true);
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const typing = target.closest("input, textarea, select, [contenteditable=true], [role=dialog], [role=menu], [role=listbox]");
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

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="top-[22%] translate-y-0 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add a task</DialogTitle>
          <DialogDescription>Add a day, #subject, !high or 45m anywhere in the line.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (task.title && !saving) save();
          }}
        >
          <Input
            autoFocus
            value={text}
            onChange={(event) => setText(event.target.value)}
            aria-label="Task"
            placeholder="Lab report friday #biology !high 45m"
            className="h-11 text-base"
          />
          <div className="mt-3 flex min-h-9 flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground" aria-live="polite">
            <span>{task.dueOn ? relativeDay(task.dueOn, today) : "No due date"}</span>
            {subject && (
              <span className="flex items-center gap-1.5">
                <SubjectDot color={subject.color} />
                {subject.name}
              </span>
            )}
            <span>{{ LOW: "Low", MEDIUM: "Medium", HIGH: "High" }[task.priority]} priority</span>
            <span>{formatDuration(task.estimateMinutes)}</span>
            <Button type="submit" size="lg" className="ml-auto" disabled={!task.title || saving}>
              {saving ? "Adding" : "Add task"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
