"use client";
import { useDialogOpen } from "@/components/tasks/useDialogOpen";
import { SubjectDialog } from "./SubjectDialog";

export function NewSubjectButton() {
  const [open, setOpen] = useDialogOpen();
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="-ml-3 h-11 rounded-full px-3 text-muted-foreground outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        New subject
      </button>
      <SubjectDialog subject={null} open={open} onOpenChange={setOpen} />
    </>
  );
}
