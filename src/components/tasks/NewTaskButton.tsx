"use client";
import type { SubjectOption } from "@/components/common/SubjectSelect";
import { Button } from "@/components/ui/button";
import { TaskDialog } from "./TaskDialog";
import { useDialogOpen } from "./useDialogOpen";

export function NewTaskButton({ subjects, subjectId }: { subjects: SubjectOption[]; subjectId: string | null }) {
  const [open, setOpen] = useDialogOpen();
  return (
    <>
      <Button variant="ghost" className="glass h-11 rounded-full px-5 text-base font-normal transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]" onClick={() => setOpen(true)}>
        New task
      </Button>
      <TaskDialog task={null} subjects={subjects} newSubjectId={subjectId} open={open} onOpenChange={setOpen} />
    </>
  );
}
