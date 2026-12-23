"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createNote } from "@/server/notes";

export function NewNoteButton() {
  const [creating, startCreating] = useTransition();
  return (
    <Button
      className="h-11 rounded-full px-5 transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]"
      disabled={creating}
      onClick={() =>
        startCreating(async () => {
          // On success the server opens the new note.
          const result = await createNote();
          if (result && !result.ok) toast.error(result.error);
        })
      }
    >
      New note
    </Button>
  );
}
