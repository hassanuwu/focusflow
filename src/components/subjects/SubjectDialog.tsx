"use client";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSubject, updateSubject, type SubjectInput } from "@/server/subjects";

export type SubjectDetails = { id: string; name: string; teacher: string | null };

type Props = {
  /** The subject to edit, or null to add a new one. */
  subject: SubjectDetails | null;
};

export function SubjectDialog({ open, onOpenChange, ...props }: Props & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:max-w-md">
        <DialogTitle>{props.subject ? "Edit subject" : "New subject"}</DialogTitle>
        <SubjectForm {...props} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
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

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        save(new FormData(event.currentTarget));
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-name`}>Name</Label>
        <Input
          id={`${id}-name`} name="name" defaultValue={subject?.name} required maxLength={60} autoFocus autoComplete="off"
          aria-invalid={error !== null} aria-describedby={error ? `${id}-error` : undefined} onChange={() => setError(null)} className="h-10"
        />
        {error && <p id={`${id}-error`} role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-teacher`}>Teacher</Label>
        <Input id={`${id}-teacher`} name="teacher" defaultValue={subject?.teacher ?? ""} maxLength={80} autoComplete="off" className="h-10" />
      </div>
      <Button type="submit" className="mt-1 ml-auto h-10 px-4" disabled={saving}>
        {saving ? "Saving" : subject ? "Save changes" : "Add subject"}
      </Button>
    </form>
  );
}
