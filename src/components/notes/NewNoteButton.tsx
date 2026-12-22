"use client";
import { Plus } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createNote } from "@/server/notes";

export function NewNoteButton() {
  const [creating, startCreating] = useTransition();
  return (
    <Button
      className="h-10 px-3 md:h-9"
      disabled={creating}
      onClick={() =>
        startCreating(async () => {
          // On success the server opens the new note.
          const result = await createNote();
          if (result && !result.ok) toast.error(result.error);
        })
      }
    >
      <Plus aria-hidden />
      New note
    </Button>
  );
}
