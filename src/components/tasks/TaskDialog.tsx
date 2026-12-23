"use client";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { SubjectSelect, type SubjectOption } from "@/components/common/SubjectSelect";
import { Button } from "@/components/ui/button";
import { PRIORITIES } from "@/lib/task-view";
import { cn } from "@/lib/utils";
import { createTask, deleteTask, updateTask, type TaskInput } from "@/server/tasks";
import { ConfirmDelete } from "./ConfirmDelete";
import { Answer, BigLine, GlassDialog, PLAIN_FIELD } from "./GlassDialog";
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
    <GlassDialog title={props.task ? "Edit task" : "New task"} open={open} onOpenChange={onOpenChange}>
      <TaskForm {...props} onClose={() => onOpenChange(false)} />
    </GlassDialog>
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
      onSubmit={(event) => {
        event.preventDefault();
        save(new FormData(event.currentTarget));
      }}
    >
      <div className="pr-10">
        <BigLine name="title" aria-label="Title" placeholder="What needs doing?" defaultValue={task?.title} required maxLength={160} />
      </div>

      <div className="mt-7 grid gap-1">
        <Answer label="Due" htmlFor={`${id}-due`}>
          <input id={`${id}-due`} name="dueOn" type="date" defaultValue={task?.dueOn ?? ""} className={cn(PLAIN_FIELD, "w-fit")} />
        </Answer>
        <Answer label="Subject" htmlFor={`${id}-subject`}>
          <div className="*:data-[slot=select-trigger]:h-11 *:data-[slot=select-trigger]:w-fit *:data-[slot=select-trigger]:max-w-full *:data-[slot=select-trigger]:rounded-xl *:data-[slot=select-trigger]:border-0 *:data-[slot=select-trigger]:bg-transparent *:data-[slot=select-trigger]:px-3 *:data-[slot=select-trigger]:text-base *:data-[slot=select-trigger]:hover:bg-white/8">
            <SubjectSelect id={`${id}-subject`} subjects={subjects} value={subjectId} onChange={setSubjectId} />
          </div>
        </Answer>
        <Answer label="Minutes" htmlFor={`${id}-estimate`}>
          <input
            id={`${id}-estimate`} name="estimate" type="number" inputMode="numeric" required min={5} max={600}
            defaultValue={task?.estimateMinutes ?? 30} className={cn(PLAIN_FIELD, "w-24 tabular-nums")}
          />
        </Answer>
        <fieldset className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center">
          <legend className="float-left py-2.5 text-muted-foreground">Priority</legend>
          <div className="flex">
            {PRIORITIES.map(({ value, label }) => (
              <label
                key={value}
                className="grid h-11 cursor-pointer place-items-center rounded-full px-3 text-muted-foreground transition-colors duration-200 hover:text-foreground has-checked:bg-white/12 has-checked:px-4 has-checked:text-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring"
              >
                <input type="radio" name="priority" value={value} defaultChecked={value === (task?.priority ?? "MEDIUM")} className="sr-only" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <Answer label="Details" htmlFor={`${id}-details`}>
          <textarea
            id={`${id}-details`} name="details" defaultValue={task?.details ?? ""} maxLength={2000}
            className={cn(PLAIN_FIELD, "field-sizing-content max-h-48 w-full resize-none py-2.5")}
          />
        </Answer>
      </div>

      {error && <p role="alert" className="mt-4 text-destructive">{error}</p>}

      <div className="mt-7 flex items-center gap-2">
        {task && (
          <ConfirmDelete
            label="Delete task"
            title={`Delete “${task.title}”?`}
            text="Study time planned for it is removed too. Focus time you already logged stays."
            disabled={saving}
            onConfirm={() => remove(task)}
          />
        )}
        <Button type="submit" className="ml-auto h-12 rounded-full px-7 text-base transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]" disabled={saving}>
          {saving ? "Saving" : task ? "Save changes" : "Add task"}
        </Button>
      </div>
    </form>
  );
}
