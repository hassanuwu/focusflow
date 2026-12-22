"use client";
import { Plus } from "lucide-react";
import { useDialogOpen } from "@/components/tasks/useDialogOpen";
import { Button } from "@/components/ui/button";
import type { SubjectColor } from "@/lib/subject-colors";
import { SubjectDialog } from "./SubjectDialog";

export function NewSubjectButton({ newColor }: { newColor: SubjectColor }) {
  const [open, setOpen] = useDialogOpen();
  return (
    <>
      <Button className="h-10 px-3 md:h-9" onClick={() => setOpen(true)}>
        <Plus aria-hidden />
        New subject
      </Button>
      <SubjectDialog subject={null} newColor={newColor} open={open} onOpenChange={setOpen} />
    </>
  );
}
