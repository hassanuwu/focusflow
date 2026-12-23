"use client";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { ConfirmDelete } from "@/components/tasks/ConfirmDelete";
import { Answer, BigLine, GlassDialog, PLAIN_FIELD } from "@/components/tasks/GlassDialog";
import { Button } from "@/components/ui/button";
import { createSubject, deleteSubject, updateSubject, type SubjectInput } from "@/server/subjects";

export type SubjectDetails = { id: string; name: string; teacher: string | null };

type Props = {
  /** The subject to edit, or null to add a new one. */
  subject: SubjectDetails | null;
};

export function SubjectDialog({ open, onOpenChange, ...props }: Props & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <GlassDialog title={props.subject ? "Edit subject" : "New subject"} open={open} onOpenChange={onOpenChange}>
      <SubjectForm {...props} onClose={() => onOpenChange(false)} />
    </GlassDialog>
  );
}

function SubjectForm({ subject, onClose }: Props & { onClose: () => void }) {
  const id = useId();
  const [saving, startSaving] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const save = (form: FormData) =>
    startSaving(async () => {
      const input: SubjectInput = {
        name: String(form.get("name")),
        teacher: String(form.get("teacher")),
      };
      const result = subject ? await updateSubject({ ...input, id: subject.id }) : await createSubject(input);
      if (!result.ok) {
        setError(result.error);
        document.getElementById(`${id}-name`)?.focus();
        return;
      }
      onClose();
    });

  const remove = (deleted: SubjectDetails) =>
    startSaving(async () => {
      const result = await deleteSubject({ id: deleted.id });
      if (result && !result.ok) toast.error(result.error);
    });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save(new FormData(event.currentTarget));
      }}
    >
      <div className="pr-10">
        <BigLine
          id={`${id}-name`} name="name" aria-label="Name" placeholder="Chemistry" defaultValue={subject?.name} required maxLength={60}
          aria-invalid={error !== null} aria-describedby={error ? `${id}-error` : undefined} onChange={() => setError(null)}
        />
      </div>
      {error && <p id={`${id}-error`} role="alert" className="mt-2 text-destructive">{error}</p>}
      <div className="mt-7">
        <Answer label="Teacher" htmlFor={`${id}-teacher`}>
          <input id={`${id}-teacher`} name="teacher" defaultValue={subject?.teacher ?? ""} maxLength={80} autoComplete="off" className={PLAIN_FIELD} />
        </Answer>
      </div>
      <div className="mt-7 flex items-center gap-2">
        {subject && (
          <ConfirmDelete
            label="Delete subject"
            title={`Delete ${subject.name}?`}
            text="Its tasks, notes, exams and focus time stay, without a subject. Its classes are removed from your timetable."
            disabled={saving}
            onConfirm={() => remove(subject)}
          />
        )}
        <Button type="submit" className="ml-auto h-12 rounded-full px-7 text-base transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]" disabled={saving}>
          {saving ? "Saving" : subject ? "Save changes" : "Add subject"}
        </Button>
      </div>
    </form>
  );
}
