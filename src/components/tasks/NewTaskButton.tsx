"use client";
import { Plus } from "lucide-react";
import type { SubjectOption } from "@/components/common/SubjectSelect";
import { Button } from "@/components/ui/button";
import { TaskDialog } from "./TaskDialog";
import { useDialogOpen } from "./useDialogOpen";

export function NewTaskButton({ subjects, subjectId, variant }: { subjects: SubjectOption[]; subjectId: string | null; variant: "default" | "outline" }) {
  const [open, setOpen] = useDialogOpen();
  return (
    <>
      <Button variant={variant} className="h-10 px-3 md:h-9" onClick={() => setOpen(true)}>
        <Plus aria-hidden />
        New task
      </Button>
      <TaskDialog task={null} subjects={subjects} newSubjectId={subjectId} open={open} onOpenChange={setOpen} />
    </>
  );
}
