"use client";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { SubjectSelect, type SubjectOption } from "@/components/common/SubjectSelect";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PRIORITIES } from "@/lib/task-view";
import { createTask, deleteTask, updateTask, type TaskInput } from "@/server/tasks";
import { ConfirmDelete } from "./ConfirmDelete";
import type { TaskDetails } from "./taskSelect";

type Props = {
  /** The task to edit, or null to add a new one. */
  task: TaskDetails | null;
  subjects: SubjectOption[];
  /** The subject a new task starts with. */
  newSubjectId: string | null;
};

export function TaskDialog({ open, onOpenChange, ...props }: Props & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:max-w-lg">
        <DialogTitle>{props.task ? "Edit task" : "New task"}</DialogTitle>
        <TaskForm {...props} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function TaskForm({ task, subjects, newSubjectId, onClose }: Props & { onClose: () => void }) {
  const id = useId();
  const [saving, startSaving] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [subjectId, setSubjectId] = useState(task ? task.subjectId : newSubjectId);

  const save = (form: FormData) =>
    startSaving(async () => {
      const input: TaskInput = {
        title: String(form.get("title")),
        details: String(form.get("details")),
        subjectId,
        priority: form.get("priority") as TaskInput["priority"],
        dueOn: String(form.get("dueOn")) || null,
        estimateMinutes: Number(form.get("estimate")),
      };
      const result = task ? await updateTask({ ...input, id: task.id }) : await createTask(input);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onClose();
    });

  const remove = (deleted: TaskDetails) =>
    startSaving(async () => {
      const result = await deleteTask({ id: deleted.id });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success(`Deleted “${deleted.title}”`);
      onClose();
    });

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        save(new FormData(event.currentTarget));
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-title`}>Title</Label>
        <Input id={`${id}-title`} name="title" defaultValue={task?.title} required maxLength={160} autoFocus autoComplete="off" className="h-10" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid min-w-0 gap-1.5 *:data-[slot=select-trigger]:h-10">
          <Label htmlFor={`${id}-subject`}>Subject</Label>
          <SubjectSelect id={`${id}-subject`} subjects={subjects} value={subjectId} onChange={setSubjectId} />
        </div>
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor={`${id}-due`}>Due date</Label>
          <Input id={`${id}-due`} name="dueOn" type="date" defaultValue={task?.dueOn ?? ""} className="h-10" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset className="min-w-0">
          <legend className="mb-1.5 text-sm leading-none font-medium">Priority</legend>
          <div className="flex h-10 gap-0.5 rounded-lg bg-muted p-0.5">
            {PRIORITIES.map(({ value, label }) => (
              <label
                key={value}
                className="relative grid flex-1 cursor-pointer place-items-center rounded-md text-muted-foreground transition-colors has-checked:bg-card has-checked:text-foreground has-checked:shadow-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50 dark:has-checked:bg-input"
              >
                <input type="radio" name="priority" value={value} defaultChecked={value === (task?.priority ?? "MEDIUM")} className="sr-only" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-estimate`}>Minutes needed</Label>
          <Input
            id={`${id}-estimate`} name="estimate" type="number" inputMode="numeric" required min={5} max={600}
            defaultValue={task?.estimateMinutes ?? 30} className="h-10 tabular-nums"
          />
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-details`}>Details</Label>
        <Textarea id={`${id}-details`} name="details" defaultValue={task?.details ?? ""} maxLength={2000} className="max-h-48 min-h-20" />
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <div className="mt-1 flex items-center gap-2">
        {task && (
          <div className="-ml-3">
            <ConfirmDelete
              label="Delete task"
              title={`Delete “${task.title}”?`}
              text="Study time planned for it is removed too. Focus time you already logged stays."
              disabled={saving}
              onConfirm={() => remove(task)}
            />
          </div>
        )}
        <Button type="submit" className="ml-auto h-10 px-4" disabled={saving}>
          {saving ? "Saving" : task ? "Save changes" : "Add task"}
        </Button>
      </div>
    </form>
  );
}
