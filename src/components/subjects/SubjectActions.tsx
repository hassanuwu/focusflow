"use client";
import { useDialogOpen } from "@/components/tasks/useDialogOpen";
import { SubjectDialog, type SubjectDetails } from "./SubjectDialog";

/** Edit, on the subject's own page. Deleting is inside. */
export function SubjectActions({ subject }: { subject: SubjectDetails }) {
  const [open, setOpen] = useDialogOpen();
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="-mx-3 h-11 rounded-full px-3 text-muted-foreground outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        Edit
      </button>
      <SubjectDialog subject={subject} open={open} onOpenChange={setOpen} />
    </>
  );
}
