"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import { ConfirmSheet } from "@/components/settings/ConfirmSheet";
import { deleteNote } from "@/server/notes";

export function DeleteNote({ id, title, query, className }: { id: string; title: string; query: string; className: string }) {
  const [deleting, startDeleting] = useTransition();
  const remove = () =>
    startDeleting(async () => {
      // On success the server goes back to the list.
      const result = await deleteNote({ id, query });
      if (result && !result.ok) toast.error(result.error);
    });

  return (
    <ConfirmSheet
      title="Delete this note?"
      text={`${title ? `“${title}” is deleted for good.` : "The note is deleted for good."} You cannot get it back.`}
      cancel="Keep it"
      action="Delete note"
      destructive
      onConfirm={remove}
    >
      <button type="button" aria-label="Delete note" disabled={deleting} className={className}>
        Delete
      </button>
    </ConfirmSheet>
  );
}
