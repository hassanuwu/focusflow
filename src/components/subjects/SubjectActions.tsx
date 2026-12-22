"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import { ConfirmDelete } from "@/components/tasks/ConfirmDelete";
import { useDialogOpen } from "@/components/tasks/useDialogOpen";
import { Button } from "@/components/ui/button";
import { SUBJECT_COLORS } from "@/lib/subject-colors";
import { deleteSubject } from "@/server/subjects";
import { SubjectDialog, type SubjectDetails } from "./SubjectDialog";

/** Edit and delete, on the subject's own page. */
export function SubjectActions({ subject }: { subject: SubjectDetails }) {
  const [open, setOpen] = useDialogOpen();
  const [deleting, startDeleting] = useTransition();

  const remove = () =>
    startDeleting(async () => {
      const result = await deleteSubject({ id: subject.id });
      if (result && !result.ok) toast.error(result.error);
    });

  return (
    <div className="flex items-center gap-1">
      <ConfirmDelete
        label="Delete"
        title={`Delete ${subject.name}?`}
        text="Its tasks, notes, exams and focus time stay, without a subject. Its classes are removed from your timetable."
        disabled={deleting}
        onConfirm={remove}
      />
      <Button variant="outline" className="h-10 px-3 md:h-9" onClick={() => setOpen(true)}>Edit</Button>
      <SubjectDialog subject={subject} newColor={SUBJECT_COLORS[0]} open={open} onOpenChange={setOpen} />
    </div>
  );
}
